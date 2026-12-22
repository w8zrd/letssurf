/*
 * Konami cat ("konami" character) -- visible in the character selector, locked
 * behind a $0.99 purchase placeholder.
 *
 * How it hooks into the game (see js/surf.bundle.js):
 *   - "konami" was added to the character selectionList, so the cat now shows
 *     up when cycling characters in the menu (it used to be cheat-only).
 *   - changeCharacter() calls LetsSurfCatSkin.onCharacter(name).
 *   - Starting a run from the menu with the cat selected is blocked in
 *     changeGameState() while locked; it calls LetsSurfCatSkin.showPurchase().
 *   - The Konami code still works and unlocks the skin (unlock("cheat")).
 *   - While locked, only the original start prompt text is edited in place:
 *     "DOUBLE TAP" / "DOUBLE CLICK" / "SPACEBAR" becomes "UNLOCK" and
 *     "to start playing" becomes "Konami cat". No overlay element is created;
 *     the original border/no-fill prompt styling is kept, the line stays
 *     centred, and the prompt is hidden during gameplay and restored
 *     whenever the cat is not selected, is unlocked, or settings are open.
 *
 * TODO (real payments): replace the "Unlock for testing" button in
 * showPurchase() with a real checkout (e.g. Google Play Billing in the
 * Android app, or a payment provider on the web). Only call unlock() after
 * the purchase is verified. Nothing here takes money yet -- the dialog says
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
  var PROMPT_LABELS = ["DOUBLE TAP", "DOUBLE CLICK", "SPACEBAR", "UNLOCK"];

  // Allow re-locking for tests: index.html?resetCatSkin=1
  try {
    if (new URLSearchParams(window.location.search).has("resetCatSkin")) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch (e) { /* localStorage unavailable -- skin just stays locked */ }

  var catSelected = false;
  var modal = null;
  var savedPromptText = null;
  var centredEl = null;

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
    } catch (e) { /* ignore */ }
    closePurchase();
    updatePrompt();
    window.dispatchEvent(new CustomEvent("letssurf:cat-skin-unlocked", {
      detail: { source: source || "unknown" }
    }));
  }

  function reset() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* ignore */ }
    updatePrompt();
  }

  /* ---------------- original prompt text only ---------------- */

  function menuVisible() {
    // The game hides #ui-selector while playing; mirror that so the prompt
    // only shows on the menu, never during gameplay.
    var selector = document.getElementById("ui-selector");
    if (!selector) return true;
    return selector.style.visibility !== "hidden";
  }

  function promptElement() {
    // The start prompt box: "DOUBLE TAP" (touch) rotating with
    // "DOUBLE CLICK" / "SPACEBAR" (desktop), or "UNLOCK" once swapped.
    // Pick the smallest centred element whose text is exactly one label.
    var best = null;
    var bestArea = Infinity;
    var els = document.querySelectorAll("button, div, span");
    for (var i = 0; i < els.length; i++) {
      var text = (els[i].textContent || "").trim().toUpperCase();
      if (PROMPT_LABELS.indexOf(text) === -1) continue;
      var r = els[i].getBoundingClientRect();
      if (r.width < 40 || r.height < 10) continue;
      var cx = r.left + r.width / 2;
      if (cx < window.innerWidth * 0.2 || cx > window.innerWidth * 0.8) continue;
      var area = r.width * r.height;
      if (area < bestArea) { best = els[i]; bestArea = area; }
    }
    return best;
  }

  function toStartElement() {
    var best = null;
    var bestArea = Infinity;
    var els = document.querySelectorAll("div, span");
    for (var i = 0; i < els.length; i++) {
      var text = els[i].textContent || "";
      if (text.indexOf("to start playing") === -1 && text.indexOf("Konami cat") === -1) continue;
      var r = els[i].getBoundingClientRect();
      if (r.height === 0 || r.height >= 80) continue;
      var a = r.width * r.height;
      if (a < bestArea) { best = els[i]; bestArea = a; }
    }
    return best;
  }

  function replaceText(el, from, to) {
    if (!el || !from) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue.indexOf(from) !== -1) {
        node.nodeValue = node.nodeValue.replace(from, to);
      }
    }
  }

  function centrePromptRow(prompt, toStart) {
    if (!prompt || !toStart) return;
    var row = prompt.parentElement;
    while (row && !row.contains(toStart)) row = row.parentElement;
    if (!row || row === document.body) return;
    if (row.getBoundingClientRect().height >= 100) return;
    centredEl = row;
    row.style.justifyContent = "center";
    row.style.textAlign = "center";
  }

  function swapPromptText() {
    var prompt = promptElement();
    var toStart = toStartElement();
    if (prompt) {
      var raw = (prompt.textContent || "").trim(); var text = raw.toUpperCase();
      if (text !== "UNLOCK") savedPromptText = raw;
      if (text !== "UNLOCK") { replaceText(prompt, raw, "UNLOCK"); if ((prompt.textContent || "").trim().toUpperCase() !== "UNLOCK") prompt.textContent = "UNLOCK"; }
      prompt.style.cursor = "pointer";
    }
    replaceText(toStart, "to start playing", "Konami cat");
    centrePromptRow(prompt, toStart);
  }

  function restorePromptText() {
    var prompt = promptElement();
    if (prompt) {
      replaceText(prompt, "UNLOCK", savedPromptText || "DOUBLE TAP"); if ((prompt.textContent || "").trim().toUpperCase() === "UNLOCK") prompt.textContent = savedPromptText || "DOUBLE TAP";
      prompt.style.cursor = "";
    }
    replaceText(toStartElement(), "Konami cat", "to start playing");
    if (centredEl) {
      centredEl.style.justifyContent = "";
      centredEl.style.textAlign = "";
      centredEl = null;
    }
  }

  function setPromptHidden(hidden) {
    if(!hidden)document.querySelectorAll("[data-cat-prompt-hidden]").forEach(function(n){n.style.visibility="";n.removeAttribute("data-cat-prompt-hidden");})
    var prompt = promptElement();
    if (prompt) prompt.style.visibility = hidden ? "hidden" : "";if(hidden&&prompt)prompt.setAttribute("data-cat-prompt-hidden","1");
    var els = document.querySelectorAll("div, span");
    for (var i = 0; i < els.length; i++) {
      var text = els[i].textContent || "";
      if (text.indexOf("to start playing") === -1 && text.indexOf("Konami cat") === -1) continue;
      var r = els[i].getBoundingClientRect();
      if (r.height > 0 && r.height < 80 && r.width < 700) {
        els[i].style.visibility = hidden ? "hidden" : "";if(hidden)els[i].setAttribute("data-cat-prompt-hidden","1");
      }
    }
  }

  var lastTapAt = 0;
  function lockedKonami() { return catSelected && !isUnlocked() && menuVisible(); }
  function isUnlockTap(e) { if (!lockedKonami() || modal || sidebarOpen()) return false; var prompt = promptElement(); if (!prompt || (prompt.textContent || '').trim().toUpperCase() !== 'UNLOCK') return false; if (e.target && (prompt === e.target || prompt.contains(e.target))) return true; var x = e.clientX, y = e.clientY; if (e.changedTouches && e.changedTouches[0]) { x = e.changedTouches[0].clientX; y = e.changedTouches[0].clientY; } if (typeof x !== 'number' || typeof y !== 'number') return false; var r = prompt.getBoundingClientRect(); return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12; } function blockDoubleTap(e) { if (sidebarOpen()) { lastTapAt = 0; return; } if (isUnlockTap(e)) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); lastTapAt = 0; showPurchase(); return; }
    if (!lockedKonami()) return;
    if (e.target && e.target.closest && e.target.closest('button, a, [role="option"], [role="listbox"], [role="switch"], label, input')) return;
    var now = Date.now();
    if (e.type === "dblclick" || now - lastTapAt < 400) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      showPurchase();
      lastTapAt = 0;
    } else { lastTapAt = now; }
  }
  document.addEventListener("dblclick", blockDoubleTap, true);
  document.addEventListener("touchend", blockDoubleTap, true);
  document.addEventListener("mousedown", blockDoubleTap, true);

  // Clicking/tapping the UNLOCK prompt itself opens the purchase dialog.
  document.addEventListener("click", function (e) { if (sidebarOpen()) { lastTapAt = 0; return; } if (isUnlockTap(e)) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); lastTapAt = 0; showPurchase(); return; }
    if (!lockedKonami() || modal) return;
    var prompt = promptElement();
    if (prompt && (prompt === e.target || prompt.contains(e.target))) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      showPurchase();
    }
  }, true);

  function sidebarOpen() {
    var els = document.querySelectorAll("button, a");
    for (var i = 0; i < els.length; i++) {
      if ((els[i].textContent || "").trim() !== "How to play") continue;
      var r = els[i].getBoundingClientRect();
      var cs = window.getComputedStyle(els[i]);
      if (r.width > 0 && r.height > 0 && cs.display !== "none" &&
          cs.visibility !== "hidden" && r.left < window.innerWidth &&
          r.right > 0 && r.top < window.innerHeight && r.bottom > 0) return true;
    }
    return false;
  }

  function updatePrompt() {
    if (!menuVisible()) {
      // Gameplay: original text restored and prompt row hidden.
      restorePromptText();
      setPromptHidden(!!promptElement()&&!resumePromptVisible());
      return;
    }
    if (!catSelected || isUnlocked()) { // Keep [UNLOCK] Konami cat during settings open/close; no DOUBLE TAP flash.
      restorePromptText();
      setPromptHidden(false);
      return;
    }
    setPromptHidden(false);
    swapPromptText();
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
    unlockBtn.textContent = "Unlock for testing -- free";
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
    updatePrompt();
  }

  function init() {
    // If the cat was the saved character, swap the prompt right away
    // (changeCharacter also fires on load, this is just belt-and-braces).
    try {
      var stats = JSON.parse(window.localStorage.getItem("surfstats") || "{}");
      if (stats.currentCharacter === 7) catSelected = true;
    } catch (e) { /* ignore */ }
    updatePrompt();

    // Follow menu <-> playing transitions via the selector's visibility.
    var tries = 0;
    var timer = window.setInterval(function () {
      var selector = document.getElementById("ui-selector");
      if (selector) {
        window.clearInterval(timer);
        setInterval(updatePrompt, 500); new MutationObserver(function () { if (lockedKonami()) updatePrompt(); }).observe(document.body, { childList: true, characterData: true, subtree: true });
        new MutationObserver(updatePrompt).observe(selector, {
          attributes: true,
          attributeFilter: ["style"]
        });
        updatePrompt();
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
// The game reuses the start-prompt row for its tap-to-resume prompt
// after a crash (heart loss); it must not stay hidden then.
function resumePromptVisible() {
  var els = document.querySelectorAll("div, span");
  for (var i = 0; i < els.length; i++) {
    var t = (els[i].textContent || "").trim();
    if (t.length < 80 && /resume|continue/i.test(t) &&
        els[i].getClientRects().length > 0 &&
        window.getComputedStyle(els[i]).display !== "none") {
      return true;
    }
  }
  return false;
}
// The resume prompt's wording varies by input/locale, so also treat a
// run whose distance has stopped advancing as paused (tap-to-resume).
var lastRunDistance = null;
var lastRunDistanceAt = 0;
function runPaused() {
  var els = document.querySelectorAll("div, span");
  var dist = null;
  for (var i = 0; i < els.length; i++) {
    var t = (els[i].textContent || "").trim();
    if (/^\d+\s*m$/.test(t)) { dist = t; break; }
  }
  if (!dist) return false;
  var now = Date.now();
  if (dist !== lastRunDistance) {
    lastRunDistance = dist;
    lastRunDistanceAt = now;
    return false;
  }
  return now - lastRunDistanceAt > 1200;
}
var resumeTextVisible = resumePromptVisible;
resumePromptVisible = function () {
  return resumeTextVisible() || runPaused();
};
// Only an actual resume prompt may unhide the prompt row during a run.
// (Paused-distance detection false-positived mid-run and exposed the
// "DOUBLE TAP to start playing" prompt at ~90 m.)
resumePromptVisible = function () {
  var els = document.querySelectorAll("div, span");
  for (var i = 0; i < els.length; i++) {
    var t = (els[i].textContent || "").trim();
    if (t.length < 80 && /to resume/i.test(t) &&
        els[i].getClientRects().length > 0 &&
        window.getComputedStyle(els[i]).display !== "none") {
      return true;
    }
  }
  return false;
};
// Resume prompt nodes are not always div/span; scan common text nodes.
resumePromptVisible = function () {
  var els = document.querySelectorAll("div, span, p, button, a, li, h1, h2, h3");
  for (var i = 0; i < els.length; i++) {
    var t = (els[i].textContent || "").trim();
    if (t.length < 120 && /resume|play again/i.test(t) &&
        els[i].getClientRects().length > 0) {
      return true;
    }
  }
  return false;
};

// Resume guard: after a hit the camera keeps scrolling ~30 m while the
// player is stopped, so the player and prompt leave the screen and the
// run looks dead. Watch the hearts, keep a tap-to-resume prompt up from
// the moment a heart is lost, and steer on tap once the crash timer has
// ended (steering recenters the camera on the player).
(function () {
  var lastHearts = null, hitAt = 0, prompt = null, timer = null;
  function hearts() {
    return document.querySelectorAll('[class*="life-full"]').length;
  }
  function menuVisible() {
    var s = document.querySelector('.ui-selector');
    return !!s && window.getComputedStyle(s).visibility !== 'hidden';
  }
  function steer() {
    ['keydown', 'keyup'].forEach(function (type) {
      window.dispatchEvent(new KeyboardEvent(type, {
        key: 'ArrowDown', code: 'ArrowDown', keyCode: 40, which: 40, bubbles: true
      }));
    });
  }
  function hide() {
    if (prompt) prompt.remove();
    prompt = null;
    if (timer) clearTimeout(timer);
    timer = null;
    hitAt = 0;
  }
  function resume() {
    var wait = Math.max(0, 2700 - (Date.now() - hitAt));
    if (prompt) prompt.textContent = 'Resuming\u2026';
    timer = setTimeout(function () { hide(); steer(); }, wait);
  }
  function show() {
    if (prompt) return;
    prompt = document.createElement('button');
    prompt.type = 'button';
    prompt.textContent = 'Tap to resume';
    prompt.style.cssText = 'position:fixed;left:50%;top:62%;' +
      'transform:translate(-50%,-50%);z-index:99999;' +
      'font:700 22px system-ui,sans-serif;padding:14px 26px;border:0;' +
      'border-radius:999px;background:#fff;color:#123;' +
      'box-shadow:0 4px 24px rgba(0,0,0,.35);cursor:pointer';
    prompt.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      resume();
    });
    document.body.appendChild(prompt);
  }
  window.addEventListener('keydown', function (e) {
    if (prompt && e.isTrusted && Date.now() - hitAt > 2700 &&
        (e.key.indexOf('Arrow') === 0 || e.key === ' ')) hide();
  }, true);
  setInterval(function () {
    var h = hearts();
    if (menuVisible()) { lastHearts = h; hide(); return; }
    if (lastHearts !== null && h < lastHearts && h > 0) {
      hitAt = Date.now();
      show();
    }
    if (h > 0) lastHearts = h;
  }, 200);
})();
