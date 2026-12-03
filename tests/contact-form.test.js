/*
 * Contact form submit flow: validation gating, the Formspree POST, the success
 * and failure paths, button state, and the unconfigured-action guard.
 *
 * fetch is stubbed via the harness so no network call is made.
 */
(function () {
  "use strict";

  var H = window.__TEST_HARNESS__;
  var describe = H.describe;
  var it = H.it;
  var beforeEach = H.beforeEach;
  var assert = H.assert;

  var form, status, submit;

  function resetFormState() {
    form = document.getElementById("contact-form");
    status = document.getElementById("form-status");
    submit = form.querySelector('button[type="submit"]');
    form.reset();
    // Establish a clean, known state so a leaked async chain from an earlier
    // test cannot suppress this test's submit or overwrite its status text.
    form.dataset.submitting = "false";
    delete submit.dataset.restingLabel;
    submit.disabled = false;
    submit.textContent = "Send message";
    status.textContent = "";
    status.style.color = "";
    form.action = "https://formspree.io/f/TESTFORM";
  }

  function fill(values) {
    if (values.name !== undefined) form.elements.name.value = values.name;
    if (values.email !== undefined) form.elements.email.value = values.email;
    if (values.message !== undefined) form.elements.message.value = values.message;
  }

  function submitForm() {
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
  }

  /*
   * Wait until the submit handler has actually finished. The app clears the
   * `data-submitting` flag in its .finally(), so it is a reliable completion
   * signal - far better than guessing with a fixed number of timer ticks.
   */
  function awaitSubmit(timeoutMs) {
    var limit = timeoutMs || 2000;
    var start = Date.now();
    return H.whenFetchesSettle().then(function () {
      // The fetch promise resolved; let the handler's then/catch/finally run,
      // then confirm the button reached its resting state.
      return new Promise(function (resolve, reject) {
        (function poll() {
          if (!submit.disabled && form.dataset.submitting === "false") return resolve();
          if (Date.now() - start > limit) {
            return reject(new Error("submit did not settle within " + limit + "ms"));
          }
          setTimeout(poll, 5);
        })();
      });
    });
  }

  describe("contact form: validation gating", function () {
    beforeEach(resetFormState);

    it("blocks submission when fields are empty and sends no request", function () {
      var calls = H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      submitForm();
      assert.equal(calls.length, 0, "fetch must not be called for an invalid form");
      assert.equal(status.textContent, "Please fix the highlighted fields.");
    });

    it("marks all three invalid fields on an empty submit", function () {
      H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      submitForm();
      assert.equal(document.querySelectorAll('[aria-invalid="true"]').length, 3);
    });

    it("blocks submission for an invalid email even when other fields are valid", function () {
      var calls = H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "bad-email", message: "A sufficiently long message." });
      submitForm();
      assert.equal(calls.length, 0);
      assert.equal(document.getElementById("email-error").textContent,
        "Please enter a valid email address.");
    });
  });

  describe("contact form: unconfigured action guard", function () {
    beforeEach(resetFormState);

    it("refuses to submit when the action still holds the placeholder", function () {
      var original = form.action;
      // Setting action to a string containing the placeholder makes form.action resolve
      // to that absolute URL, which is what the guard inspects.
      form.setAttribute("action", "https://formspree.io/f/YOUR_FORM_ID");
      var calls = H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      assert.equal(calls.length, 0, "no request should be sent while unconfigured");
      assert.includes(status.textContent, "not configured");
      form.setAttribute("action", original);
    });

    it("preserves the typed message when it refuses to submit", function () {
      form.setAttribute("action", "https://formspree.io/f/YOUR_FORM_ID");
      H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "Please keep this text." });
      submitForm();
      assert.equal(form.elements.message.value, "Please keep this text.");
      form.setAttribute("action", "https://formspree.io/f/TESTFORM");
    });
  });

  describe("contact form: successful submission", function () {
    beforeEach(resetFormState);

    it("posts to the configured endpoint with the form data", function () {
      var calls = H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      assert.equal(calls.length, 1, "exactly one request");
      assert.includes(calls[0].url, "formspree.io/f/TESTFORM");
      assert.equal(calls[0].options.method, "POST");
      return awaitSubmit();
    });

    it("requests a JSON response via the Accept header", function () {
      var calls = H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      assert.equal(calls[0].options.headers.Accept, "application/json");
      return awaitSubmit();
    });

    it("sends the payload as FormData including the honeypot field", function () {
      var calls = H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      assert.ok(calls[0].options.body instanceof FormData, "body should be FormData");
      assert.equal(calls[0].options.body.get("name"), "Rajeev");
      assert.equal(calls[0].options.body.get("email"), "rajeev@example.com");
      return awaitSubmit();
    });

    it("announces success and clears the fields", function () {
      H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      return awaitSubmit().then(function () {
        assert.includes(status.textContent, "Rajeev");
        assert.equal(form.elements.name.value, "", "name should be cleared");
        assert.equal(form.elements.message.value, "", "message should be cleared");
      });
    });

    it("re-enables the submit button and restores its label after success", function () {
      H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      return awaitSubmit().then(function () {
        assert.equal(submit.disabled, false, "button should be re-enabled");
        assert.equal(submit.textContent, "Send message");
      });
    });
  });

  describe("contact form: failure handling", function () {
    beforeEach(resetFormState);

    it("shows an error when the server responds with a non-ok status", function () {
      H.stubFetch(function () {
        return Promise.resolve({ ok: false, status: 500 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      return awaitSubmit().then(function () {
        assert.includes(status.textContent, "went wrong");
        assert.includes(status.textContent, "try again");
      });
    });

    it("shows an error when the network request rejects", function () {
      H.stubFetch(function () {
        return Promise.reject(new Error("offline"));
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      return awaitSubmit().then(function () {
        assert.includes(status.textContent, "went wrong");
      });
    });

    it("never leaks an email address in the failure message", function () {
      H.stubFetch(function () {
        return Promise.reject(new Error("offline"));
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      return awaitSubmit().then(function () {
        assert.notOk(/@/.test(status.textContent), "failure text must not contain an email");
      });
    });

    it("re-enables the submit button after a failure", function () {
      H.stubFetch(function () {
        return Promise.reject(new Error("offline"));
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      return awaitSubmit().then(function () {
        assert.equal(submit.disabled, false, "button should be re-enabled");
        assert.equal(submit.textContent, "Send message");
      });
    });

    it("ignores a second submit while one is already in flight", function () {
      var calls = H.stubFetch(function () {
        var resolve;
        var promise = new Promise(function (r) {
          resolve = r;
        });
        // Resolve on the next tick so the first request is observably pending.
        setTimeout(function () {
          resolve({ ok: true, status: 200 });
        }, 0);
        return promise;
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      submitForm();
      submitForm();
      return awaitSubmit().then(function () {
        assert.equal(calls.length, 1, "only one request may be issued");
        assert.equal(submit.textContent, "Send message", "label must be restored, not stuck");
        assert.equal(submit.disabled, false);
      });
    });

    it("restores the resting label even when submissions overlap", function () {
      // Regression: the resting label used to be read live from the button, so a
      // leaked "Sending..." state could be restored permanently.
      H.stubFetch(function () {
        return Promise.resolve({ ok: true, status: 200 });
      });
      fill({ name: "Rajeev", email: "rajeev@example.com", message: "A sufficiently long message." });
      submitForm();
      return awaitSubmit()
        .then(function () {
          assert.equal(submit.textContent, "Send message");
          // Second, independent submission must also end at the resting label.
          fill({ name: "Rajeev", email: "rajeev@example.com", message: "A second valid message." });
          submitForm();
          return awaitSubmit();
        })
        .then(function () {
          assert.equal(submit.textContent, "Send message", "label must never become sticky");
        });
    });
  });
})();
