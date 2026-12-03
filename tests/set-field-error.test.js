/*
 * setFieldError() behaviour, observed through the DOM after blur/submit.
 *
 * script.js has no exports, so setFieldError is observed indirectly: every write
 * it makes (aria-invalid, error text, error visibility) is checked against the
 * field's own error element.
 */
(function () {
  "use strict";

  var H = window.__TEST_HARNESS__;
  var describe = H.describe;
  var it = H.it;
  var assert = H.assert;

  var FIELDS = ["name", "email", "message"];

  function field(id) {
    return document.getElementById(id);
  }

  function errorFor(id) {
    return document.getElementById(id + "-error");
  }

  describe("setFieldError: DOM contract", function () {
    it("marks invalid fields with aria-invalid=true on blur", function () {
      FIELDS.forEach(function (id) {
        var input = field(id);
        input.value = "";
        input.dispatchEvent(new Event("blur"));
        assert.equal(input.getAttribute("aria-invalid"), "true", id + " should be invalid");
      });
    });

    it("shows the matching error element for each invalid field", function () {
      FIELDS.forEach(function (id) {
        var input = field(id);
        input.value = "";
        input.dispatchEvent(new Event("blur"));
        assert.ok(!errorFor(id).hidden, id + " error element should be visible");
        assert.ok(errorFor(id).textContent.length > 0, id + " error should have text");
      });
    });

    it("hides error elements for valid fields", function () {
      field("name").value = "Rajeev";
      field("name").dispatchEvent(new Event("blur"));
      assert.ok(errorFor("name").hidden, "name error should be hidden");
    });

    it("keeps every error element wired via role=alert", function () {
      FIELDS.forEach(function (id) {
        assert.equal(errorFor(id).getAttribute("role"), "alert");
      });
    });

    it("does not overwrite an error message with empty text while invalid", function () {
      var input = field("email");
      input.value = "not-an-email";
      input.dispatchEvent(new Event("blur"));
      var first = errorFor("email").textContent;
      // an `input` event while still invalid re-validates and must keep a message
      input.dispatchEvent(new Event("input"));
      assert.equal(errorFor("email").textContent, first);
      assert.ok(errorFor("email").textContent.length > 0);
    });

    it("re-validates on input only after a field has been marked invalid", function () {
      var input = document.getElementById("name");
      // Force a known clean state, then confirm input alone does not start validating.
      input.value = "Rajeev";
      input.dispatchEvent(new Event("blur"));
      assert.notEqual(input.getAttribute("aria-invalid"), "true", "field should be valid first");

      input.value = "";
      input.dispatchEvent(new Event("input"));
      assert.notEqual(
        input.getAttribute("aria-invalid"),
        "true",
        "an input event must not mark a not-yet-blurred field invalid"
      );
      // Blur now marks it invalid as expected.
      input.dispatchEvent(new Event("blur"));
      assert.equal(input.getAttribute("aria-invalid"), "true");
    });
  });
})();
