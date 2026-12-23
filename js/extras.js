// Rewarded Extras, shown inside the settings sidebar below the
// Reduced speed separator, above How to play / Game credits / Reset /
// Support Us (which are all kept). Each extra is a cheat unlock
// (lives / boosts / safety / big) for the next run only: it is stored
// until a run starts, applied when the next run starts, then turned off when the menu returns,
// cleared, so it never carries into the run after that.
// Watch ad: if an Android bridge is present
// (window.LetsSurfAndroid / AndroidBridge / Android with
// showRewardedAd(id)) it is called and the extra activates when the
// bridge returns/resolves true or calls
// LetsSurfExtras.onRewardEarned(id). With no bridge (web test build)
// Watch ad does not activate the extra.
(function () {
'use strict';
var STORAGE_KEY = 'letssurf-extras-next-run';
var EXTRAS = [
{ id: 'infinite-lives', label: 'Infinite lives', cheat: 'lives' },
{ id: 'infinite-boosts', label: 'Infinite boosts', cheat: 'boosts' },
{ id: 'safety-shield', label: 'Safety shield', cheat: 'safety' },
{ id: 'big-mode', label: 'Big surfer', cheat: 'big' }
];
var pending = {};
var applied = [];
var appliedAt = 0;
var wasMenu = false;
function activeIds() {
try {
var ids = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
return Array.isArray(ids) ? ids.filter(function (id) { return EXTRAS.some(function (e) { return e.id === id; }); }) : [];
} catch (e) { return []; }
}
function save(ids) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ids)); } catch (e) {} }
function isActive(id) { return activeIds().indexOf(id) !== -1; }
function activate(id) { if (!pending[id]) return false;
save([id]);
delete pending[id];
return true;
}
document.addEventListener('click', function (e) { var o = e.target && e.target.closest ? e.target.closest('[role="option"]') : null; if (!o) return; var label = (o.textContent || '').trim(); for (var i = 0; i < EXTRAS.length; i++) { if (label.indexOf(EXTRAS[i].label) === 0) { watchAd(EXTRAS[i].id); break; } } }, true);
function bridge() { return window.LetsSurfAndroid || window.AndroidBridge || window.Android || null; }
function watchAd(id) {
if (pending[id]) return; if (isActive(id)) { return; }
var b = bridge();
var fn = b && (b.showRewardedAd || b.watchRewardedAd || b.showRewardedExtra);
if (!fn) { return; } // Web: no bridge, never activate. Android bridge only, after rewarded.
pending[id] = true;
try {
var result = fn.call(b, id);
if (result && typeof result.then === 'function') {
result.then(function (ok) {
if (ok === true) { activate(id); } else if (ok === false) { delete pending[id]; }
}, function () { delete pending[id]; });
} else if (result === true) { activate(id); }
else if (result === false) { delete pending[id]; }
} catch (e) { delete pending[id]; }
}
function onRunStart(game) {
var ids = activeIds();
if (!ids.length) return ids; if (!bridge()) { save([]); return []; }
applied = [];
appliedAt = Date.now();
save([]);
ids.forEach(function (id) {
var extra = EXTRAS.filter(function (e) { return e.id === id; })[0];
if (!extra) return;
try {
if (window.LetsSurfApplyExtra) { window.LetsSurfApplyExtra(extra.cheat, true); applied.push(extra); return; }
} catch (e) {}
try {
if (game && game.cheat && typeof game.cheat === 'object') {
game.cheat[extra.cheat] = true;
game.cheat.used = true;
}
} catch (e) {}
});
return ids;
}
function howToPlayButton() {
var buttons = document.querySelectorAll('button, a');
for (var i = 0; i < buttons.length; i++) {
if ((buttons[i].textContent || '').trim() === 'How to play') return buttons[i];
}
return null;
}
function fireIcon() {
var span = document.createElement('span');
span.setAttribute('aria-hidden', 'true');
span.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex:0 0 20px;font-size:20px;line-height:20px;';
span.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3c1 3-2 4.5-2 7a2 2 0 0 0 4 0c0-1-.5-1.8-1-2.5C15 9 17 11 17 14a5 5 0 0 1-10 0c0-4 4-6 5-11z"/></svg>';
return span;
}
function startButton() {
var buttons = document.querySelectorAll('button, a');
for (var i = 0; i < buttons.length; i++) {
var rect = buttons[i].getBoundingClientRect();
if ((buttons[i].textContent || '').trim().indexOf("Let's surf") === 0 && rect.width > 0 && !buttons[i].getAttribute('aria-haspopup') && !howToPlayButton()) return buttons[i];
}
return null;
}
function findButton(text) {
var buttons = document.querySelectorAll('button, a');
for (var i = 0; i < buttons.length; i++) {
if ((buttons[i].textContent || '').trim() === text) return buttons[i];
}
return null;
}
function ensureButtonStyles() { if (document.getElementById('letssurf-button-styles')) return; var style = document.createElement('style'); style.id = 'letssurf-button-styles'; style.textContent = '.letssurf-start-btn,.letssurf-start-btn:hover,.letssurf-start-btn:active,.letssurf-start-btn:focus{text-decoration:none !important;}.letssurf-watch-ad-btn,.letssurf-watch-ad-btn:hover,.letssurf-watch-ad-btn:active,.letssurf-watch-ad-btn:focus{background:transparent !important;border:1px solid currentColor !important;text-decoration:none !important;}'; (document.head || document.documentElement).appendChild(style); } function styleStartButton() { ensureButtonStyles();
var start = findButton('Start new game');
if (!start) return;
var copy = findButton('Copy');
if (copy) {
var cs = getComputedStyle(copy);
start.style.backgroundColor = cs.backgroundColor;
start.style.color = cs.color;
start.style.border = cs.border;
start.style.borderRadius = cs.borderRadius;
start.style.padding = cs.padding;
start.style.font = cs.font;
start.style.minHeight = cs.height;
} else {
start.style.backgroundColor = '#3b3b3b';
start.style.color = '#fff';
start.style.border = '1px solid #3b3b3b';
start.style.borderRadius = '4px';
start.style.padding = '6px 14px';
}
start.style.display = 'inline-flex';
start.style.alignItems = 'center';
start.style.justifyContent = 'center';
start.style.boxSizing = 'border-box';
start.style.setProperty('text-decoration','none','important');start.style.setProperty('border-bottom','none','important');start.style.setProperty('box-shadow','none','important');[start].concat(Array.prototype.slice.call(start.querySelectorAll('*'))).concat(start.shadowRoot?Array.prototype.slice.call(start.shadowRoot.querySelectorAll('*')):[]).forEach(function(el){if(el.style){el.style.setProperty('text-decoration','none','important');el.style.setProperty('border-bottom','none','important');el.style.setProperty('box-shadow','none','important');}});
start.style.cursor = 'pointer'; start.classList.add('letssurf-start-btn');document.querySelectorAll('button,a,[role="button"]').forEach(function(b){if((b.textContent||'').trim()==='Start new game'){b.classList.add('letssurf-start-btn');[b].concat(Array.prototype.slice.call(b.querySelectorAll('*'))).forEach(function(el){if(el.style){el.style.setProperty('text-decoration','none','important');el.style.setProperty('border-bottom','none','important');el.style.setProperty('box-shadow','none','important');el.style.setProperty('background-image','none','important');}});}});var ns=document.getElementById('letssurf-start-no-underline');if(!ns){ns=document.createElement('style');ns.id='letssurf-start-no-underline';document.head.appendChild(ns);}ns.textContent='.letssurf-start-btn,.letssurf-start-btn:hover,.letssurf-start-btn:focus,.letssurf-start-btn:active,.letssurf-start-btn *,.letssurf-start-btn:hover *,.letssurf-start-btn:focus *,.letssurf-start-btn:active *{text-decoration:none!important;border-bottom:none!important;box-shadow:none!important;background-image:none!important}.letssurf-start-btn::before,.letssurf-start-btn *::before,.letssurf-start-btn::after,.letssurf-start-btn *::after{content:none!important;border-bottom:none!important;box-shadow:none!important;background-image:none!important}.letssurf-start-btn::part(control){text-decoration:none!important;border-bottom:none!important;box-shadow:none!important;background-image:none!important}'; start.style.setProperty('text-decoration', 'none', 'important');
var closes = document.querySelectorAll('button[aria-label="Close"]');
for (var i = 0; i < closes.length; i++) {
var sr = start.getBoundingClientRect();
var cr = closes[i].getBoundingClientRect();
if (Math.abs(cr.top - sr.top) > 80) continue;
var panel = start.parentElement;
while (panel && !panel.contains(closes[i])) panel = panel.parentElement;
if (!panel || panel === document.body) break;
var pr = panel.getBoundingClientRect();
if (pr.width < 50) break;
var leftGap = sr.left - pr.left;
var dx = (pr.right - leftGap) - cr.right;
var dy = (sr.top + sr.height / 2) - (cr.top + cr.height / 2);
var m = closes[i].style.transform.match(/translate\(([\-\d.]+)px,\s*([\-\d.]+)px\)/);
var curX = m ? parseFloat(m[1]) : 0;
var curY = m ? parseFloat(m[2]) : 0;
if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
closes[i].style.transform = 'translate(' + (curX + dx) + 'px, ' + (curY + dy) + 'px)';
}
break;
}
}
function decorateExtras() {
var labels = document.querySelectorAll('div, span, label');
for (var i = 0; i < labels.length; i++) {
if ((labels[i].textContent || '').trim() !== 'Extras') continue;
var label = labels[i];
if (!label.querySelector('.letssurf-extras-flame')) { var flame = document.createElement('span'); flame.className = 'letssurf-extras-flame'; flame.innerHTML = fireIcon().innerHTML; flame.style.cssText = 'display:inline-flex;width:20px;height:20px;vertical-align:-4px;margin-right:6px;'; label.insertBefore(flame, label.firstChild); }
if (!document.getElementById('letssurf-extras-note') && label.nextElementSibling) { var note = document.createElement('div'); note.id = 'letssurf-extras-note'; note.textContent = 'One-time \u00b7 Next run only'; note.style.cssText = 'font-size:12px;color:#444;opacity:1;margin-top:4px;'; label.nextElementSibling.parentNode.insertBefore(note, label.nextElementSibling.nextSibling); }
break;
}
}
function addWatchAdButtons() { ensureButtonStyles();
var opts = document.querySelectorAll('[role="option"]');
for (var i = 0; i < opts.length; i++) {
var opt = opts[i];
var existingBtn = opt.querySelector('.letssurf-watch-ad-btn'); if (existingBtn) { existingBtn.style.backgroundColor = 'transparent'; existingBtn.style.border = '1px solid currentColor'; continue; }
var text = (opt.textContent || '').trim();
for (var j = 0; j < EXTRAS.length; j++) {
if (text.indexOf(EXTRAS[j].label) !== 0) continue;
opt.style.display = 'flex';
opt.style.alignItems = 'center';
opt.style.justifyContent = 'space-between';
opt.style.gap = '12px';
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'letssurf-watch-ad-btn';
btn.textContent = '\u25B6 Watch ad';
btn.style.cssText = 'flex:0 0 auto;margin-left:auto;cursor:pointer;white-space:nowrap;'; var copy = findButton('Copy'); if (copy) { var cs = getComputedStyle(copy); btn.style.backgroundColor = 'transparent'; btn.style.color = cs.color; btn.style.border = '1px solid currentColor'; btn.style.borderRadius = cs.borderRadius; btn.style.padding = cs.padding; btn.style.font = cs.font; btn.style.minHeight = cs.height; } else { btn.style.backgroundColor = 'transparent'; btn.style.color = 'inherit'; btn.style.border = '1px solid currentColor'; btn.style.borderRadius = '4px'; btn.style.padding = '6px 14px'; }
btn.addEventListener('click', function (e) { e.stopPropagation(); });
opt.appendChild(btn);
break;
}
}
}
function isShown(el) {
  if (!el) return false;
  var s = getComputedStyle(el);
  if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
  var r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
}
// The Start button exists in the hidden settings dropdown at all times, so
// its existence is not a menu signal: it made menu permanently true, the
// run-start transition never fired, and an activated cheat was never
// applied or consumed (it said Active forever). Use elements that are
// actually on screen on home / pause / game-over instead.
function menuShown() {
  return isShown(document.getElementById('ui-title')) ||
    isShown(document.getElementById('ui-selector')) ||
    isShown(document.getElementById('ui-share'));
}
// Keep every cheat button in step with stored state, so a cheat consumed
// at run start stops saying Active instead of staying Active forever.
function syncExtraButtons() {
  var active = activeIds();
  var btns = document.querySelectorAll('[data-extra-id]');
  Array.prototype.forEach.call(btns, function (btn) {
    var id = btn.getAttribute('data-extra-id');
    var label = pending[id] ? 'Loading ad...' : (active.indexOf(id) !== -1 ? 'Active' : 'Watch ad');
    if (btn.textContent !== label) btn.textContent = label;
    btn.disabled = label !== 'Watch ad';
  });
}
function tick() {
  syncExtraButtons();
addWatchAdButtons();
decorateExtras();
styleStartButton();
var menu = menuShown();
if (menu) wasMenu = true;
else if (wasMenu) { wasMenu = false; if (activeIds().length) onRunStart(); }
if (applied.length && menu && Date.now() - appliedAt > 3000) {
applied.forEach(function (extra) { if (window.LetsSurfApplyExtra) window.LetsSurfApplyExtra(extra.cheat, false); });
applied = [];
}
}
function watchDropdown() { new MutationObserver(function (muts) { for (var i = 0; i < muts.length; i++) { var nodes = muts[i].addedNodes; for (var j = 0; j < nodes.length; j++) { var n = nodes[j]; if (n.nodeType === 1) { styleStartButton(); if ((n.matches && n.matches('[role="option"]')) || (n.querySelector && n.querySelector('[role="option"]'))) { addWatchAdButtons(); return; } } } } }).observe(document.documentElement, { childList: true, subtree: true }); } function init() { watchDropdown(); setInterval(tick, 500); tick(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
window.LetsSurfExtras = {
EXTRAS: EXTRAS,
activeIds: activeIds,
isActive: isActive,
activate: activate,
watchAd: watchAd,
onRewardEarned: activate,
onRunStart: onRunStart,
clear: function () { save([]); }
};
})();

// Extras: no dropdown. One box with four rows, each with its own Watch ad button.
(function () {
  var api = window.LetsSurfExtras;
  if (!api) return;
  function renderExtrasBox() {
    var labels = document.querySelectorAll('div, span, label');
    var label = null;
    var dropdown = null;
    for (var i = 0; i < labels.length; i++) {
      var text = (labels[i].textContent || '').trim();
      if (text.indexOf('Extras') !== 0 || text.length > 20 || !labels[i].nextElementSibling) continue;
      var siblingText = (labels[i].nextElementSibling.textContent || '').trim();
      var isDropdown = api.EXTRAS.some(function (extra) { return siblingText.indexOf(extra.label) !== -1; });
      if (isDropdown) { label = labels[i]; dropdown = labels[i].nextElementSibling; break; }
    }
    if (!label || !dropdown) return;
    dropdown.style.display = 'none'; for (var p = dropdown.parentNode, d = 0; p && p.style && d < 6; p = p.parentNode, d++) { p.style.flexShrink = '0'; p.style.height = 'auto'; p.style.maxHeight = 'none'; if (d > 2) p.style.overflowY = 'auto'; }
    var box = document.getElementById('letssurf-extras-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'letssurf-extras-box';
      box.style.cssText = 'overflow:hidden;color:inherit;';
      api.EXTRAS.forEach(function (extra, index) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 10px;' + (index ? 'border-top:1px solid rgba(128,128,128,0.35);' : '');
        var name = document.createElement('span');
        name.textContent = extra.label;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'letssurf-watch-ad-btn';
        btn.dataset.extraId = extra.id;
        btn.textContent = '\u25B6 Watch ad';
        btn.style.cssText = 'flex:0 0 auto;margin-left:auto;padding:3px 10px;font:inherit;font-size:12px;line-height:18px;color:inherit;background:transparent;border:1px solid currentColor;border-radius:4px;cursor:pointer;white-space:nowrap;';
        btn.addEventListener('click', function (e) { e.stopPropagation(); api.watchAd(extra.id); });
        row.appendChild(name);
        row.appendChild(btn);
        box.appendChild(row);
      });
      dropdown.parentNode.insertBefore(box, dropdown.nextSibling);
    }
    box.style.color = window.getComputedStyle(label).color; var note = document.getElementById('letssurf-extras-note'); if (note) note.style.color = box.style.color;
    if (note && box.nextSibling !== note) box.parentNode.insertBefore(note, box.nextSibling);
    var active = api.activeIds();
    box.querySelectorAll('.letssurf-watch-ad-btn').forEach(function (btn) {
      var isActive = active.indexOf(btn.dataset.extraId) !== -1;
      btn.textContent = isActive ? '\u2713 Active' : '\u25B6 Watch ad';
      btn.disabled = isActive;
      btn.style.opacity = isActive ? '0.6' : '';
      btn.style.cursor = isActive ? 'default' : 'pointer';
    });
  }
  renderExtrasBox();
  setInterval(renderExtrasBox, 250);
})();
