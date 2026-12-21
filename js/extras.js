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
// Watch ad test-unlocks the extra immediately.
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
var extrasOpen = false;
function activeIds() {
try {
var ids = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
return Array.isArray(ids) ? ids.filter(function (id) { return EXTRAS.some(function (e) { return e.id === id; }); }) : [];
} catch (e) { return []; }
}
function save(ids) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ids)); } catch (e) {} }
function isActive(id) { return activeIds().indexOf(id) !== -1; }
function activate(id) {
var ids = activeIds();
save([id]);
delete pending[id];
 
return true;
}
document.addEventListener('click', function (e) { var o = e.target && e.target.closest ? e.target.closest('[role="option"]') : null; if (!o) return; var label = (o.textContent || '').trim(); for (var i = 0; i < EXTRAS.length; i++) { if (label.indexOf(EXTRAS[i].label) === 0) { watchAd(EXTRAS[i].id); break; } } }, true);
function bridge() { return window.LetsSurfAndroid || window.AndroidBridge || window.Android || null; }
function watchAd(id) {
if (pending[id]) return; if (isActive(id)) { activate(id); return; }
var b = bridge();
var fn = b && (b.showRewardedAd || b.watchRewardedAd || b.showRewardedExtra);
if (!fn) { activate(id); return; }
if (pending[id]) return true; pending[id] = true;
 
try {
var result = fn.call(b, id);
if (result && typeof result.then === 'function') {
result.then(function (ok) {
if (ok === false) { delete pending[id];   } else { activate(id); }
}, function () { delete pending[id];   });
} else if (result === true) { activate(id); }
else if (result === false) { delete pending[id];   }
} catch (e) { delete pending[id];   }
}
function onRunStart(game, owner) {
var ids = activeIds();
if (!ids.length) return ids;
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
  var scheduled = false;
function schedule() {
if (scheduled) return;
scheduled = true;
requestAnimationFrame(function () {
scheduled = false;
if (howToPlayButton() && !document.getElementById('letssurf-extras'))  
});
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
function styleStartButton() {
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
styleLikeSelector(start);
start.style.display = 'inline-flex';
start.style.alignItems = 'center';
start.style.justifyContent = 'center';
start.style.boxSizing = 'border-box';
start.style.textDecoration = 'none';
start.style.cursor = 'pointer';
var closes = document.querySelectorAll('button[aria-label="Close"]');
for (var i = 0; i < closes.length; i++) {
var sr = start.getBoundingClientRect();
var cr = closes[i].getBoundingClientRect();
if (Math.abs(cr.top - sr.top) > 80) continue;
var delta = (sr.top + sr.height / 2) - (cr.top + cr.height / 2);
var current = parseFloat((closes[i].style.transform.match(/translateY\(([-\d.]+)px\)/) || [])[1] || 0);
if (Math.abs(delta) > 0.5) {
closes[i].style.transform = 'translate(-8px, ' + (current + delta) + 'px)';
closes[i].dataset.letssurfAligned = '1';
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
if (!document.getElementById('letssurf-extras-note') && label.nextElementSibling) { var note = document.createElement('div'); note.id = 'letssurf-extras-note'; note.textContent = 'One-time \u00b7 Next run only'; note.style.cssText = 'font-size:12px;color:#fff;opacity:1;margin-top:4px;'; label.nextElementSibling.parentNode.insertBefore(note, label.nextElementSibling.nextSibling); }
break;
}
}
function addWatchAdButtons() { var opts = document.querySelectorAll('[role="option"]'); for (var i = 0; i < opts.length; i++) { var opt = opts[i]; if (opt.querySelector('.letssurf-watch-ad-btn')) continue; var text = (opt.textContent || '').trim(); for (var j = 0; j < EXTRAS.length; j++) { if (text.indexOf(EXTRAS[j].label) === 0) { opt.style.display = 'flex'; opt.style.alignItems = 'center'; opt.style.justifyContent = 'space-between'; opt.style.gap = '12px'; var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'letssurf-watch-ad-btn'; btn.textContent = '\u25B6 Watch ad'; btn.style.cssText = 'flex:0 0 auto;margin-left:auto;padding:3px 10px;border:1px solid rgba(255,255,255,.65);border-radius:999px;background:rgba(255,255,255,.14);color:#fff;font-size:12px;font-weight:600;line-height:1.4;cursor:pointer;white-space:nowrap;'; opt.appendChild(btn); break; } } } } function tick() { addWatchAdButtons();
decorateExtras();
styleStartButton();
var catBadge = document.getElementById('cat-skin-badge');
if (catBadge && howToPlayButton()) catBadge.style.display = 'none';
var menu = !!startButton();
if (menu) wasMenu = true;
else if (wasMenu) { wasMenu = false; if (activeIds().length) onRunStart(); }
if (applied.length && menu && Date.now() - appliedAt > 3000) {
applied.forEach(function (extra) { if (window.LetsSurfApplyExtra) window.LetsSurfApplyExtra(extra.cheat, false); });
applied = [];
}
schedule();
}
function init() {
setInterval(tick, 500);
schedule();
if (document.body) new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
}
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
clear: function () { save([]);   }
};
})();
