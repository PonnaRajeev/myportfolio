/*
 * Minimal zero-dependency test harness.
 *
 * Why not a framework: this repository has no Node.js or Python runtime available
 * (verified: `node`/`npm`/`pytest` are not installed, and `python` is a Windows
 * Store stub that fails). A dependency-free browser suite is the only thing that
 * can actually run here, and it needs no install step anywhere.
 *
 * Public API (attached to window.__TEST_HARNESS__):
 *   describe(name, fn)        group tests
 *   it(name, fn)              register a test; fn may be async
 *   beforeEach(fn)            run before each test in the current group
 *   assert.*                  assertions
 *   stubFetch(impl)           replace window.fetch; returns a call recorder
 *   restoreFetch()            restore the original fetch
 *   run()                     execute everything and render results
 */
(function () {
  "use strict";

  var suites = [];
  var current = null;

  function describe(name, fn) {
    current = { name: name, tests: [], beforeEach: [], afterEach: [] };
    suites.push(current);
    fn();
    current = null;
  }

  function it(name, fn) {
    if (!current) {
      throw new Error('it("' + name + '") called outside of describe()');
    }
    current.tests.push({ name: name, fn: fn });
  }

  function beforeEach(fn) {
    if (!current) {
      throw new Error("beforeEach() called outside of describe()");
    }
    current.beforeEach.push(fn);
  }

  function afterEach(fn) {
    if (!current) {
      throw new Error("afterEach() called outside of describe()");
    }
    current.afterEach.push(fn);
  }

  /* ------------------------------------------------------------------ asserts */

  function fail(message, detail) {
    var error = new Error(message);
    error.detail = detail;
    throw error;
  }

  function show(value) {
    try {
      return typeof value === "string" ? '"' + value + '"' : JSON.stringify(value);
    } catch (e) {
      return String(value);
    }
  }

  var assert = {
    ok: function (value, message) {
      if (!value) fail(message || ("expected a truthy value, got " + show(value)));
    },
    notOk: function (value, message) {
      if (value) fail(message || ("expected a falsy value, got " + show(value)));
    },
    equal: function (actual, expected, message) {
      if (actual !== expected) {
        fail(message || ("expected " + show(expected) + " but got " + show(actual)));
      }
    },
    notEqual: function (actual, expected, message) {
      if (actual === expected) {
        fail(message || ("expected a value different from " + show(expected)));
      }
    },
    includes: function (haystack, needle, message) {
      var found = typeof haystack === "string" ? haystack.indexOf(needle) !== -1 : false;
      if (!found) {
        fail(message || ('expected ' + show(haystack) + " to include " + show(needle)));
      }
    },
    match: function (value, regex, message) {
      if (!regex.test(value)) {
        fail(message || (show(value) + " did not match " + regex));
      }
    },
    isArray: function (value, message) {
      if (!Array.isArray(value)) fail(message || ("expected an array, got " + show(value)));
    },
    throws: function (fn, message) {
      var threw = false;
      try {
        fn();
      } catch (e) {
        threw = true;
      }
      if (!threw) fail(message || "expected the function to throw");
    }
  };

  /* -------------------------------------------------------------- fetch stub */

  var originalFetch = window.fetch;
  var fetchCalls = [];
  var pendingPromises = [];

  function stubFetch(impl) {
    fetchCalls = [];
    pendingPromises = [];
    window.fetch = function (url, options) {
      var call = { url: url, options: options || {} };
      fetchCalls.push(call);
      var result =
        typeof impl === "function"
          ? impl(url, options, call)
          : Promise.resolve({ ok: true, status: 200 });
      // Track every returned promise so tests can await true completion rather
      // than guessing at timer ticks (which races with leftover chains).
      pendingPromises.push(Promise.resolve(result));
      return result;
    };
    return fetchCalls;
  }

  /* Resolves once every fetch issued since the last stubFetch has settled. */
  function whenFetchesSettle() {
    return Promise.all(pendingPromises.slice()).catch(function () {
      /* rejections are expected in failure-path tests */
    });
  }

  function restoreFetch() {
    window.fetch = originalFetch;
    fetchCalls = [];
    pendingPromises = [];
  }

  function getFetchCalls() {
    return fetchCalls;
  }

  /*
   * Flush pending microtasks and timers so a submit's promise chain settles
   * before the next assertion or the next test begins. Without this, a
   * late-resolving fetch leaks into subsequent tests.
   */
  function settle(rounds) {
    var remaining = (rounds || 2);
    var promise = Promise.resolve();
    for (var i = 0; i < remaining; i++) {
      promise = promise.then(function () {
        return new Promise(function (resolve) {
          setTimeout(resolve, 0);
        });
      });
    }
    return promise;
  }

  /* ------------------------------------------------------------------ runner */

  function render(groupName, results) {
    var host = document.getElementById("results");
    var heading = document.createElement("div");
    heading.className = "group";
    heading.textContent = groupName;
    host.appendChild(heading);

    var list = document.createElement("ul");
    results.forEach(function (r) {
      var li = document.createElement("li");
      var icon = r.status === "passed" ? "PASS" : r.status === "failed" ? "FAIL" : "TODO";
      var span = document.createElement("span");
      span.className = r.status;
      span.textContent = "[" + icon + "] " + r.name;
      li.appendChild(span);
      if (r.message) {
        var detail = document.createElement("span");
        detail.className = "detail";
        detail.textContent = r.message;
        li.appendChild(detail);
      }
      list.appendChild(li);
    });
    host.appendChild(list);
  }

  function run() {
    var totals = { passed: 0, failed: 0, todo: 0 };
    var chain = Promise.resolve();
    var TEST_TIMEOUT_MS = 5000;

    function withTimeout(promise, name) {
      var timer;
      var timeout = new Promise(function (_resolve, reject) {
        timer = setTimeout(function () {
          reject(new Error('Test "' + name + '" timed out after ' + TEST_TIMEOUT_MS + "ms"));
        }, TEST_TIMEOUT_MS);
      });
      return Promise.race([promise, timeout]).then(
        function (value) {
          clearTimeout(timer);
          return value;
        },
        function (error) {
          clearTimeout(timer);
          throw error;
        }
      );
    }

    suites.forEach(function (suite) {
      var results = [];
      var queue = Promise.resolve();

      suite.tests.forEach(function (test) {
        queue = queue.then(function () {
          var record = { name: test.name, status: "passed", message: "" };
          document.title = "RUN " + suite.name + " :: " + test.name;

          var work = Promise.resolve()
            .then(function () {
              // Drain anything left pending by the previous test before starting.
              return settle();
            })
            .then(function () {
              var pre = Promise.resolve();
              suite.beforeEach.forEach(function (fn) {
                pre = pre.then(function () {
                  return fn();
                });
              });
              return pre;
            })
            .then(function () {
              // And again after beforeEach, in case a hook triggered async work.
              return settle();
            })
            .then(function () {
              return test.fn();
            })
            .then(function () {
              // Always let pending async work settle before the next test.
              return settle();
            });

          return withTimeout(work, test.name)
            .then(function () {
              totals.passed += 1;
            })
            .catch(function (error) {
              if (error && error.name === "TodoError") {
                record.status = "todo";
                record.message = error.message;
                totals.todo += 1;
                return;
              }
              record.status = "failed";
              record.message = (error && error.message) || String(error);
              totals.failed += 1;
            })
            .then(function () {
              return settle();
            })
            .then(function () {
              // Always restore the real fetch so a stub cannot leak into the next test.
              try {
                restoreFetch();
              } catch (e) {
                /* ignore */
              }
              try {
                suite.afterEach.forEach(function (fn) {
                  fn();
                });
              } catch (cleanupError) {
                /* cleanup must not turn a passing test into a failure */
              }
            })
            .then(function () {
              results.push(record);
            });
        });
      });

      chain = chain
        .then(function () {
          return queue;
        })
        .then(function () {
          render(suite.name, results);
        });
    });

    chain.then(function () {
      var summary = document.getElementById("summary");
      summary.classList.add(totals.failed ? "failed" : "passed");
      summary.textContent =
        totals.passed +
        " passed, " +
        totals.failed +
        " failed, " +
        totals.todo +
        " todo \u2014 " +
        (totals.passed + totals.failed + totals.todo) +
        " total";

      var exit = document.getElementById("exit");
      exit.className = totals.failed ? "failed" : "passed";
      exit.textContent = totals.failed
        ? "SUITE FAILED"
        : "SUITE PASSED" + (totals.todo ? " (with " + totals.todo + " todo)" : "");

      // Machine-readable hook for CI / the test runner page.
      window.__TEST_RESULTS__ = {
        passed: totals.passed,
        failed: totals.failed,
        todo: totals.todo,
        ok: totals.failed === 0
      };
      document.title = (totals.failed ? "FAIL" : "PASS") + " \u2014 portfolio tests";
    });
  }

  window.__TEST_HARNESS__ = {
    describe: describe,
    it: it,
    beforeEach: beforeEach,
    afterEach: afterEach,
    assert: assert,
    stubFetch: stubFetch,
    restoreFetch: restoreFetch,
    getFetchCalls: getFetchCalls,
    whenFetchesSettle: whenFetchesSettle,
    settle: settle,
    run: run
  };
})();
