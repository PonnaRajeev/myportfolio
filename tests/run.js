/*
 * Headless runner for the browser test suite, used by CI (.github/workflows/tests.yml).
 *
 * There is no Node/pytest project in this repository — the suite in
 * tests/index.html is a dependency-free browser harness. This script loads that
 * page in jsdom, waits for window.__TEST_RESULTS__, prints a report, writes
 * tests/report.txt, and exits non-zero if anything failed.
 *
 * Local use (requires Node):
 *   npm install --no-save jsdom@24
 *   node tests/run.js
 *
 * No network is used: fetch is stubbed by the harness itself.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const PAGE = path.join(__dirname, "index.html");
const REPORT = path.join(__dirname, "report.txt");
const TIMEOUT_MS = 60000;

// Surface page errors in the CI log, but keep jsdom's noisy "not implemented"
// warnings out of the way.
const virtualConsole = new VirtualConsole();
const pageErrors = [];
virtualConsole.on("jsdomError", (err) => {
  const text = String((err && err.message) || err);
  if (/not implemented/i.test(text)) return;
  pageErrors.push(text);
});
virtualConsole.on("error", (msg) => pageErrors.push(String(msg)));

/*
 * script.js touches browser APIs jsdom does not implement. Provide the minimum
 * shims in beforeParse so the app loads unmodified.
 */
function installShims(window) {
  window.matchMedia = function (query) {
    return {
      matches: false, // deterministic: reduced-motion off, light theme
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return false;
      }
    };
  };

  // Reveal-on-scroll: observe but never fire, so nothing depends on layout.
  class IntersectionObserverStub {
    constructor(callback) {
      this.callback = callback;
      this.elements = [];
    }
    observe(el) {
      this.elements.push(el);
    }
    unobserve(el) {
      this.elements = this.elements.filter((x) => x !== el);
    }
    disconnect() {
      this.elements = [];
    }
    takeRecords() {
      return [];
    }
  }
  window.IntersectionObserver = IntersectionObserverStub;

  window.scrollTo = function () {};
  window.requestAnimationFrame =
    window.requestAnimationFrame || function (cb) { return setTimeout(() => cb(Date.now()), 0); };
  window.cancelAnimationFrame = window.cancelAnimationFrame || clearTimeout;
}

async function main() {
  const dom = await JSDOM.fromFile(PAGE, {
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    // No `url` override: JSDOM.fromFile already sets a file:// URL, so the
    // relative <script src> paths (../script.js, fixtures/..., *.test.js) resolve
    // to the real local files. Overriding it made those resolve as network URLs
    // that fail to load, which left the suite permanently "Running..." .
    virtualConsole,
    beforeParse: installShims
  });

  const { window } = dom;

  const results = await new Promise((resolve, reject) => {
    const started = Date.now();
    (function poll() {
      if (window.__TEST_RESULTS__) return resolve(window.__TEST_RESULTS__);
      if (Date.now() - started > TIMEOUT_MS) {
        return reject(new Error("Timed out waiting for the suite to finish"));
      }
      setTimeout(poll, 50);
    })();
  });

  // Collect per-test lines for the report.
  const lines = [];
  const groups = window.document.querySelectorAll("#results .group");
  groups.forEach((group) => {
    lines.push("");
    lines.push(group.textContent);
    let list = group.nextElementSibling;
    if (list) {
      list.querySelectorAll("li").forEach((li) => {
        const pass = li.querySelector(".passed");
        const fail = li.querySelector(".failed");
        const todo = li.querySelector(".todo");
        const tag = fail ? "[FAIL]" : todo ? "[TODO]" : "[PASS]";
        // The label is the first text node region; detail is in .detail
        const detail = li.querySelector(".detail");
        const label = li.textContent.replace(detail ? detail.textContent : "", "").trim();
        lines.push(`  ${tag} ${label.replace(/^\[(PASS|FAIL|TODO)\]\s*/, "")}`);
        if (detail && detail.textContent) {
          lines.push(`        ${detail.textContent.split("\n").join("\n        ")}`);
        }
      });
    }
  });

  const summary =
    `${results.passed} passed, ${results.failed} failed, ${results.todo} todo ` +
    `(${results.passed + results.failed + results.todo} total)`;

  const report = [
    "Portfolio test suite",
    "=".repeat(60),
    ...lines,
    "",
    "=".repeat(60),
    summary,
    pageErrors.length ? `\nPage errors:\n${pageErrors.join("\n")}` : "",
    results.failed === 0 ? "\nSUITE PASSED" : "\nSUITE FAILED"
  ].join("\n");

  console.log(report);
  fs.writeFileSync(REPORT, report, "utf8");

  dom.window.close();

  if (results.failed > 0) {
    process.exitCode = 1;
    return;
  }
  if (pageErrors.length) {
    console.error("Unexpected page errors during the run.");
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Test runner failed:");
  console.error(err && err.stack ? err.stack : err);
  process.exitCode = 1;
});
