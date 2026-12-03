/*
 * validateField() behaviour, driven through the public DOM contract.
 *
 * script.js is an IIFE with no exports, so validateField is not directly callable.
 * It is exercised the way the app exercises it: dispatch `blur` on a field, then
 * read the resulting error element. That makes these integration tests of the
 * real blur -> validate -> setFieldError path rather than unit tests of a copy.
 */
(function () {
  "use strict";

  var H = window.__TEST_HARNESS__;
  var describe = H.describe;
  var it = H.it;
  var assert = H.assert;

  function field(id) {
    return document.getElementById(id);
  }

  function errorFor(id) {
    return document.getElementById(id + "-error");
  }

  function blur(id, value) {
    var input = field(id);
    input.value = value;
    input.dispatchEvent(new Event("blur"));
  }

  describe("validateField: name", function () {
    it("rejects an empty name", function () {
      blur("name", "");
      assert.ok(errorFor("name").hidden === false, "error should be visible");
      assert.equal(errorFor("name").textContent, "Please tell me your name.");
      assert.equal(field("name").getAttribute("aria-invalid"), "true");
    });

    it("treats whitespace-only input as empty", function () {
      blur("name", "   ");
      assert.equal(errorFor("name").textContent, "Please tell me your name.");
      assert.equal(field("name").getAttribute("aria-invalid"), "true");
    });

    it("rejects a single-character name", function () {
      blur("name", "R");
      assert.equal(errorFor("name").textContent, "That name looks a little short.");
      assert.equal(field("name").getAttribute("aria-invalid"), "true");
    });

    it("accepts a two-character name", function () {
      blur("name", "Ra");
      assert.equal(field("name").getAttribute("aria-invalid"), "false");
      assert.ok(errorFor("name").hidden, "error should be hidden");
    });

    it("accepts a normal name", function () {
      blur("name", "Rajeev Ponna");
      assert.equal(field("name").getAttribute("aria-invalid"), "false");
    });
  });

  describe("validateField: email", function () {
    it("rejects an empty email", function () {
      blur("email", "");
      assert.equal(errorFor("email").textContent, "Please enter your email address.");
    });

    it("rejects a missing @", function () {
      blur("email", "rajeev.example.com");
      assert.equal(errorFor("email").textContent, "Please enter a valid email address.");
    });

    it("rejects a missing domain dot", function () {
      blur("email", "rajeev@example");
      assert.equal(errorFor("email").textContent, "Please enter a valid email address.");
    });

    it("rejects a single-character TLD", function () {
      blur("email", "a@b.c");
      assert.equal(errorFor("email").textContent, "Please enter a valid email address.");
    });

    it("rejects embedded whitespace", function () {
      blur("email", "ra jeev@example.com");
      assert.equal(errorFor("email").textContent, "Please enter a valid email address.");
    });

    it("accepts a valid address", function () {
      blur("email", "rajeev.ponna15@gmail.com");
      assert.equal(field("email").getAttribute("aria-invalid"), "false");
      assert.ok(errorFor("email").hidden);
    });

    it("accepts a valid address with a subdomain", function () {
      blur("email", "rajeev@mail.example.co.in");
      assert.equal(field("email").getAttribute("aria-invalid"), "false");
    });
  });

  describe("validateField: message", function () {
    it("rejects an empty message", function () {
      blur("message", "");
      assert.equal(errorFor("message").textContent, "Please add a short message.");
    });

    it("rejects a message under 10 characters", function () {
      blur("message", "short");
      assert.includes(errorFor("message").textContent, "10+ characters");
    });

    it("accepts a message of exactly 10 characters", function () {
      blur("message", "0123456789");
      assert.equal(field("message").getAttribute("aria-invalid"), "false");
    });

    it("accepts a normal message", function () {
      blur("message", "I would like to discuss a platform engineering role.");
      assert.equal(field("message").getAttribute("aria-invalid"), "false");
    });
  });

  describe("validateField: error clearing", function () {
    it("clears the name error once the field becomes valid", function () {
      blur("name", "");
      assert.equal(field("name").getAttribute("aria-invalid"), "true");
      blur("name", "Rajeev");
      assert.equal(field("name").getAttribute("aria-invalid"), "false");
      assert.ok(errorFor("name").hidden, "error should be hidden again");
    });

    it("does not set aria-invalid on the excluded honeypot field", function () {
      var honeypot = document.getElementById("_gotcha");
      honeypot.value = "bot-filled";
      honeypot.dispatchEvent(new Event("blur"));
      assert.equal(honeypot.getAttribute("aria-invalid"), null);
    });
  });
})();
