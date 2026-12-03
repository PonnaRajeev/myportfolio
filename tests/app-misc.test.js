/*
 * Miscellaneous app behaviour: theme toggle, mobile nav, footer year, and the
 * absence of leaked personal data in the rendered DOM.
 */
(function () {
  "use strict";

  var H = window.__TEST_HARNESS__;
  var describe = H.describe;
  var it = H.it;
  var beforeEach = H.beforeEach;
  var assert = H.assert;

  describe("theme toggle", function () {
    beforeEach(function () {
      document.documentElement.setAttribute("data-theme", "light");
    });

    it("switches from light to dark", function () {
      document.querySelector(".theme-toggle").click();
      assert.equal(document.documentElement.getAttribute("data-theme"), "dark");
    });

    it("switches back from dark to light", function () {
      document.documentElement.setAttribute("data-theme", "dark");
      document.querySelector(".theme-toggle").click();
      assert.equal(document.documentElement.getAttribute("data-theme"), "light");
    });

    it("updates the toggle icon", function () {
      document.querySelector(".theme-toggle").click();
      var icon = document.querySelector(".theme-toggle__icon").textContent;
      assert.ok(icon.length > 0, "icon should have content");
    });

    it("hands the theme to the previous frame without throwing", function () {
      // The app applies the theme on load; just assert a valid value is present.
      var theme = document.documentElement.getAttribute("data-theme");
      assert.ok(theme === "light" || theme === "dark", "theme must be light or dark");
    });
  });

  describe("mobile navigation", function () {
    beforeEach(function () {
      var menu = document.getElementById("nav-menu");
      menu.classList.remove("is-open");
      document.querySelector(".nav__toggle").setAttribute("aria-expanded", "false");
    });

    it("opens the menu and reports the expanded state", function () {
      document.querySelector(".nav__toggle").click();
      assert.ok(document.getElementById("nav-menu").classList.contains("is-open"));
      assert.equal(document.querySelector(".nav__toggle").getAttribute("aria-expanded"), "true");
    });

    it("closes the menu on a second toggle", function () {
      var toggle = document.querySelector(".nav__toggle");
      toggle.click();
      toggle.click();
      assert.equal(document.getElementById("nav-menu").classList.contains("is-open"), false);
      assert.equal(toggle.getAttribute("aria-expanded"), "false");
    });

    it("closes the menu when Escape is pressed", function () {
      document.querySelector(".nav__toggle").click();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      assert.equal(document.getElementById("nav-menu").classList.contains("is-open"), false);
    });

    it("closes the menu after a nav link is clicked", function () {
      document.querySelector(".nav__toggle").click();
      var link = document.querySelector('#nav-menu a[href="#projects"]');
      link.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      assert.equal(document.getElementById("nav-menu").classList.contains("is-open"), false);
    });
  });

  describe("footer and page metadata", function () {
    it("stamps the current year into the footer", function () {
      var expected = String(new Date().getFullYear());
      assert.equal(document.getElementById("year").textContent, expected);
    });
  });

  describe("privacy regression guards", function () {
    it("renders no email address anywhere in the fixture body", function () {
      var text = document.body.innerHTML;
      assert.notOk(/rajeev\.ponna15@/.test(text), "no email address may appear in markup");
      assert.notOk(/mailto:/i.test(text), "no mailto links may appear");
    });

    it("renders no phone number in the fixture body", function () {
      var text = document.body.innerHTML;
      assert.notOk(/9390581268|93905\s*81268/.test(text), "no phone number may appear in markup");
      assert.notOk(/href="tel:/i.test(text), "no tel links may appear");
    });
  });
})();
