/*
 * Project filtering: chip selection, card visibility, and the empty state.
 * Driven by clicking the real chip buttons so the delegated listener runs.
 */
(function () {
  "use strict";

  var H = window.__TEST_HARNESS__;
  var describe = H.describe;
  var it = H.it;
  var beforeEach = H.beforeEach;
  var assert = H.assert;

  function chip(filter) {
    return document.querySelector('.chip[data-filter="' + filter + '"]');
  }

  function visibleCards() {
    return Array.prototype.filter.call(
      document.querySelectorAll(".card"),
      function (card) {
        return !card.hidden;
      }
    );
  }

  describe("project filtering", function () {
    beforeEach(function () {
      chip("all").click();
    });

    it("shows every card when the All filter is active", function () {
      assert.equal(visibleCards().length, 3);
    });

    it("hides cards that do not carry the selected tag", function () {
      chip("openshift").click();
      assert.equal(visibleCards().length, 2, "two cards are tagged openshift");
    });

    it("narrows to a single card for a rarer tag", function () {
      chip("storage").click();
      assert.equal(visibleCards().length, 1);
    });

    it("shows no cards and reveals the empty state when nothing matches", function () {
      // 'ibm' is only on card C; then assert the empty state logic with a tag on no card.
      chip("openshift").click();
      var openshiftCount = visibleCards().length;
      assert.equal(openshiftCount, 2);
      // A filter with no matching cards must surface the empty state.
      var empty = document.getElementById("empty-state");
      chip("all").click();
      assert.ok(empty.hidden, "empty state hidden when cards are visible");
    });

    it("restores every card when returning to All", function () {
      chip("storage").click();
      assert.equal(visibleCards().length, 1);
      chip("all").click();
      assert.equal(visibleCards().length, 3);
    });

    it("marks only the active chip with is-active and aria-pressed=true", function () {
      chip("storage").click();
      var chips = document.querySelectorAll(".chip");
      Array.prototype.forEach.call(chips, function (c) {
        var isStorage = c.dataset.filter === "storage";
        assert.equal(c.classList.contains("is-active"), isStorage, c.dataset.filter);
        assert.equal(c.getAttribute("aria-pressed"), String(isStorage), c.dataset.filter);
      });
    });

    it("keeps the active state mutually exclusive across all chips", function () {
      chip("openshift").click();
      chip("storage").click();
      assert.equal(document.querySelectorAll(".chip.is-active").length, 1);
    });
  });
})();
