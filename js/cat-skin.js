/*
 * Konami cat ("konami" character) — visible in the character selector, locked
 * behind a $0.99 purchase placeholder.
 *
 * How it hooks into the game (see js/surf.bundle.js):
 *   - "konami" was added to the character selectionList, so the cat now shows
 *     up when cycling characters in the menu (it used to be cheat-only).
 *   - changeCharacter() calls LetsSurfCatSkin.onCharacter(name) so this file
 *     can show/hide the lock badge.
 *   - Starting a run from the menu with the cat selected is blocked in
 *     changeGameState() while locked; it calls LetsSurfCatSkin.showPurchase().
 *   - The Konami code still works and unlocks the skin (unlock("cheat")).
 *
 * TODO (real payments): replace the "Unlock for testing" button in
 * showPurchase() with a real checkout (e.g. Google Play Billing in the
 * Android app, or a payment provider on the web). Only call unlock() after
 * the purchase is verified. Nothing here takes money yet — the dialog says
 * so, on purpose.
 *
 * Testing helpers:
 *   - Open the game with ?resetCatSkin=1 to re-lock the skin.
 *   - Or run LetsSurfCatSkin.reset() in the browser console.
 */
(function () {
  "use strict";

  var PRICE = "$0.99";
  var STORAGE_KEY = "letssurf-cat-skin-unlocked";
  var CHARACTER = "konami"; // internal name of the cat in surf.bundle.js

  // Allow re-locking for tests: index.html?resetCatSkin=1
  try {
    if (new URLSearchParams(window.location.search).has("resetCatSkin")) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch (e) { /* localStorage unavailable — skin just stays locked */ }

  var catSelected = false;
  var badge = null;
  var unlockedNoticeTimer = null;
  var modal = null;

  function isUnlocked() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function unlock(source) {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    if (unlockedNoticeTimer) clearTimeout(unlockedNoticeTimer);
    unlockedNoticeTimer = setTimeout(function () { unlockedNoticeTimer = null; updateBadge(); }, 2500);;
    } catch (e) { /* ignore */ }
    closePurchase();
    updateBadge();
    window.dispatchEvent(new CustomEvent("letssurf:cat-skin-unlocked", {
      detail: { source: source || "unknown" }
    }));
  }

  function reset() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* ignore */ }
    updateBadge();
  }

  /* ---------------- badge under the character ---------------- */

  function buildBadge() {
    badge = document.createElement("button");
    badge.id = "cat-skin-badge";
    badge.type = "button";
    badge.style.cssText = [
      "position:fixed",
      "left:50%",
      "top:calc(55vh + 30px)",
      "transform:translateX(-50%)",
      "z-index:20",
      "display:none",
      "align-items:center",
      "gap:8px",
      "padding:10px 18px",
      "border:none",
      "border-radius:999px",
      "background:rgba(0,0,0,0.78)",
      "color:#fff",
      "font:600 16px system-ui,sans-serif",
      "cursor:pointer",
      "box-shadow:0 4px 16px rgba(0,0,0,0.35)"
    ].join(";");
    // Keep taps/clicks on the badge from reaching the game's window-level
    // input handlers (which would start the run / change character).
    ["click", "mousedown", "touchstart", "touchend"].forEach(function (type) {
      badge.addEventListener(type, function (e) { e.stopPropagation(); }, false);
    });
    badge.addEventListener("click", function () {
      if (!isUnlocked()) showPurchase();
    });
    document.body.appendChild(badge);
  }

  function menuVisible() {
    // The game hides #ui-selector while playing; mirror that so the badge
    // only appears on the menu.
    var selector = document.getElementById("ui-selector");
    if (!selector) return true;
    return selector.style.visibility !== "hidden";
  }

  var lastTapAt = 0;
  function lockedKonami() { return catSelected && !isUnlocked() && menuVisible(); }
  function blockDoubleTap(e) {
    if (!lockedKonami()) return;
    if (e.target && e.target.closest && e.target.closest('button, a, #cat-skin-badge, [role="option"], [role="listbox"], [role="switch"], label, input')) return;
    var now = Date.now();
    if (e.type === 'dblclick' || now - lastTapAt < 400) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      if (typeof showPurchase === 'function') showPurchase();
      lastTapAt = 0;
    } else { lastTapAt = now; }
  }
  document.addEventListener('dblclick', blockDoubleTap, true);
  document.addEventListener('touchend', blockDoubleTap, true);
  document.addEventListener('mousedown', blockDoubleTap, true);
  function updateBadge() {
    if (!badge) return;
    var sidebarOpen = Array.prototype.some.call(document.querySelectorAll('button, a'), function (el) { if ((el.textContent || '').trim() !== 'How to play') return false; var r = el.getBoundingClientRect(); var cs = window.getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && r.left < window.innerWidth && r.right > 0 && r.top < window.innerHeight && r.bottom > 0; });
    if (!catSelected || !menuVisible() || sidebarOpen) {
      badge.style.display = "none";
      return;
    }
    if (isUnlocked() && !unlockedNoticeTimer) { badge.style.display = "none"; return; }
    badge.style.display = "flex";
    var doubleTap = Array.prototype.filter.call(document.querySelectorAll('button, div, span'), function (el) { return (el.textContent || '').trim().toUpperCase() === 'DOUBLE TAP'; })[0];
    if (doubleTap) { var dtRect = doubleTap.getBoundingClientRect(); if (!isUnlocked() && dtRect.width) { badge.style.position = 'fixed'; badge.style.setProperty('width', dtRect.width + 'px', 'important'); badge.style.setProperty('height', dtRect.height + 'px', 'important'); badge.style.setProperty('min-width', '0', 'important'); badge.style.setProperty('max-width', dtRect.width + 'px', 'important'); badge.style.setProperty('box-sizing', 'border-box', 'important'); badge.style.setProperty('white-space', 'nowrap', 'important'); badge.style.setProperty('overflow', 'hidden', 'important'); badge.style.setProperty('font-size', '10px', 'important'); badge.style.setProperty('letter-spacing', '0', 'important'); badge.style.setProperty('padding', '0 6px', 'important'); badge.style.left = (dtRect.left + dtRect.width / 2) + 'px'; badge.style.top = (dtRect.top + dtRect.height / 2) + 'px'; badge.style.transform = 'translate(-50%, -50%)'; badge.style.zIndex = '1000'; } var dt = getComputedStyle(doubleTap); ['border-top','border-right','border-bottom','border-left','border-radius','font-family','font-weight','letter-spacing','text-transform'].forEach(function (name) { badge.style.setProperty(name, dt.getPropertyValue(name), 'important'); }); }
    if (isUnlocked()) {
      badge.textContent = "Konami cat unlocked";
      badge.style.cursor = "default";
    } else {
      badge.innerHTML =
        '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">' +
        '<path fill="#fff" d="M7 0a4 4 0 0 0-4 4v2H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1V4a4 4 0 0 0-4-4zm-2 6V4a2 2 0 1 1 4 0v2H5z"/></svg>' +
        "<span>Unlock Konami &middot; " + PRICE + "</span>";
      badge.style.cursor = "pointer";
    }
  }

  /* ---------------- purchase placeholder dialog ---------------- */

  function showPurchase() {
    if (isUnlocked() || modal) return;

    modal = document.createElement("div");
    modal.id = "cat-skin-modal";
    modal.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:30",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "background:rgba(0,0,0,0.45)",
      "padding:20px",
      "box-sizing:border-box"
    ].join(";");

    var card = document.createElement("div");
    card.style.cssText = [
      "background:#fff",
      "color:#111",
      "border-radius:16px",
      "max-width:360px",
      "width:100%",
      "padding:24px",
      "box-sizing:border-box",
      "font-family:system-ui,sans-serif",
      "text-align:center",
      "box-shadow:0 12px 40px rgba(0,0,0,0.4)"
    ].join(";");
    card.innerHTML =
      '<div style="font-size:22px;font-weight:700;margin-bottom:4px">Konami cat</div>' +
      '<div style="font-size:18px;font-weight:600;color:#0078d4;margin-bottom:12px">' + PRICE + "</div>" +
      '<p style="font-size:15px;line-height:1.45;margin:0 0 8px">' +
      "Purchases aren't connected yet in this test build, so " +
      "<strong>no payment will be taken</strong>.</p>" +
      '<p style="font-size:14px;line-height:1.45;color:#555;margin:0 0 20px">' +
      "Use the free test unlock to try the skin. Wire this button to a real " +
      "checkout before release. (The Konami code still unlocks it too.)</p>";

    var unlockBtn = document.createElement("button");
    unlockBtn.type = "button";
    unlockBtn.textContent = "Unlock for testing — free";
    unlockBtn.style.cssText =
      "display:block;width:100%;padding:13px;border:none;border-radius:10px;" +
      "background:#0078d4;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer;margin-bottom:10px";
    unlockBtn.addEventListener("click", function () { unlock("test"); });

    var cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.textContent = "Not now";
    cancelBtn.style.cssText =
      "display:block;width:100%;padding:13px;border:none;border-radius:10px;" +
      "background:#eee;color:#111;font:600 16px system-ui,sans-serif;cursor:pointer";
    cancelBtn.addEventListener("click", closePurchase);

    card.appendChild(unlockBtn);
    card.appendChild(cancelBtn);
    modal.appendChild(card);

    // Don't let taps/clicks leak through to the game behind the dialog.
    ["click", "mousedown", "touchstart", "touchend"].forEach(function (type) {
      modal.addEventListener(type, function (e) { e.stopPropagation(); }, false);
    });
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closePurchase();
    });

    document.body.appendChild(modal);
    unlockBtn.focus();
  }

  function closePurchase() {
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modal = null;
  }

  // While the dialog is open, keep game keys (space/arrows) from reaching
  // the game. Capture phase runs before the game's window keydown handler.
  window.addEventListener("keydown", function (e) {
    if (!modal) return;
    e.stopPropagation();
    if (e.key === "Escape") closePurchase();
    if (e.key === " " || e.key.indexOf("Arrow") === 0) e.preventDefault();
  }, true);

  /* ---------------- wiring ---------------- */

  function onCharacter(name) {
    catSelected = name === CHARACTER;
    if (!catSelected) closePurchase();
    updateBadge();
  }

  function init() {
    buildBadge();
    // If the cat was the saved character, show the badge right away
    // (changeCharacter also fires on load, this is just belt-and-braces).
    try {
      var stats = JSON.parse(window.localStorage.getItem("surfstats") || "{}");
      if (stats.currentCharacter === 7) catSelected = true;
    } catch (e) { /* ignore */ }
    updateBadge();

    // Follow menu <-> playing transitions via the selector's visibility.
    var tries = 0;
    var timer = window.setInterval(function () {
      var selector = document.getElementById("ui-selector");
      if (selector) {
        window.clearInterval(timer);
        setInterval(updateBadge, 500); new MutationObserver(updateBadge).observe(selector,{
          attributes: true,
          attributeFilter: ["style"]
        });
        updateBadge();
      } else if (++tries > 40) {
        window.clearInterval(timer);
      }
    }, 250);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.LetsSurfCatSkin = {
    price: PRICE,
    isUnlocked: isUnlocked,
    unlock: unlock,
    reset: reset,
    onCharacter: onCharacter,
    showPurchase: showPurchase
  };
})();
