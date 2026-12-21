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
{ id: 'big-mode', label: 'Big mode', cheat: 'big' }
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
if (ids.indexOf(id) === -1) { ids.push(id); save(ids); }
delete pending[id];
renderRows();
return true;
}
function bridge() { return window.LetsSurfAndroid || window.AndroidBridge || window.Android || null; }
function watchAd(id) {
if (isActive(id) || pending[id]) return;
var b = bridge();
var fn = b && (b.showRewardedAd || b.watchRewardedAd || b.showRewardedExtra);
if (!fn) { activate(id); return; }
pending[id] = true;
renderRows();
try {
var result = fn.call(b, id);
if (result && typeof result.then === 'function') {
result.then(function (ok) {
if (ok === false) { delete pending[id]; renderRows(); } else { activate(id); }
}, function () { delete pending[id]; renderRows(); });
} else if (result === true) { activate(id); }
else if (result === false) { delete pending[id]; renderRows(); }
} catch (e) { delete pending[id]; renderRows(); }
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
renderRows();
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
function highVisibilityAnchor() {
var how = howToPlayButton();
var all = document.querySelectorAll('div, span, label');
var high = null;
for (var i = 0; i < all.length; i++) {
if ((all[i].textContent || '').trim() === 'High visibility') { high = all[i]; break; }
}
if (!high || !how) return null;
var ancestors = [];
var node = how;
while (node) { ancestors.push(node); node = node.parentNode; }
node = high;
while (node && ancestors.indexOf(node.parentNode) === -1) node = node.parentNode;
return node && node.parentNode ? node : null;
}
function ensureSection() {
var how = howToPlayButton();
if (!how || !how.parentNode) return null;
var section = document.getElementById('letssurf-extras');
if (section) {
var anchor = highVisibilityAnchor();
if (anchor && section.parentNode !== anchor.parentNode) anchor.parentNode.insertBefore(section, anchor);
else if (!anchor && section.parentNode !== how.parentNode) how.parentNode.insertBefore(section, how);
return section;
}
var style = getComputedStyle(how);
section = document.createElement('div');
section.id = 'letssurf-extras';
['mousedown', 'pointerdown', 'click'].forEach(function (type) { section.addEventListener(type, function (e) { e.stopPropagation(); }); });
section.style.cssText = 'margin:4px 0 10px;';
var heading = document.createElement('button');
heading.type = 'button';
heading.id = 'letssurf-extras-toggle';
heading.setAttribute('aria-haspopup', 'true');
heading.addEventListener('mousedown', function (e) { e.stopPropagation(); });
heading.addEventListener('click', function (e) { e.stopPropagation(); extrasOpen = !extrasOpen; renderRows(); });
heading.style.cssText = 'display:flex;align-items:center;gap:8px;margin:6px 0 4px;';
heading.style.font = style.font;
heading.style.color = '#fff';
heading.style.backgroundColor = '#2b2b2b';
heading.style.border = '1px solid #555';
heading.style.borderRadius = '4px';
heading.style.padding = '6px 10px';
heading.style.width = '100%';
heading.style.boxSizing = 'border-box';
heading.style.cursor = 'pointer';
heading.style.textAlign = 'left';
heading.appendChild(fireIcon());
heading.appendChild(document.createTextNode('Extras'));
var chevron = document.createElement('span');
chevron.id = 'letssurf-extras-chevron';
chevron.style.marginLeft = 'auto';
chevron.textContent = '\u25be';
heading.appendChild(chevron);
var rows = document.createElement('div');
rows.id = 'letssurf-extras-rows';
section.appendChild(heading);
section.appendChild(rows);
var anchor = highVisibilityAnchor();
if (anchor) anchor.parentNode.insertBefore(section, anchor);
else how.parentNode.insertBefore(section, how);
return section;
}
function renderRows() {
var section = ensureSection();
if (!section) return;
var how = howToPlayButton();
var style = how ? getComputedStyle(how) : null;
var rows = section.querySelector('#letssurf-extras-rows');
rows.textContent = '';
var chevronEl = section.querySelector('#letssurf-extras-chevron');
if (chevronEl) chevronEl.textContent = extrasOpen ? '\u25b4' : '\u25be';
if (!extrasOpen) return;
EXTRAS.forEach(function (extra) {
var active = isActive(extra.id);
var row = document.createElement('div');
row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 0;';
var left = document.createElement('div');
var name = document.createElement('div');
if (style) { name.style.font = style.font; name.style.color = 'inherit'; }
name.textContent = (active ? '\u2713 ' : '') + extra.label;
var note = document.createElement('div');
note.style.cssText = 'font-size:12px;opacity:.75;margin-top:2px;';
note.textContent = 'Next run only' + (active ? ' \u00b7 Active' : '');
left.appendChild(name);
left.appendChild(note);
var button = document.createElement('button');
button.type = 'button';
button.textContent = active ? 'Active \u2713' : (pending[extra.id] ? 'Loading ad\u2026' : 'Watch ad');
button.disabled = active || !!pending[extra.id];
button.style.cssText = 'background:#2b2b2b;color:#fff;border:1px solid #555;border-radius:4px;padding:6px 10px;cursor:pointer;white-space:nowrap;';
button.addEventListener('mousedown', function (e) { e.stopPropagation(); });
if (style) { button.style.font = style.font; button.style.color = '#fff'; }
if (button.disabled) button.style.opacity = '.7';
button.addEventListener('click', function (e) { e.stopPropagation(); watchAd(extra.id); });
row.appendChild(left);
row.appendChild(button);
rows.appendChild(row);
});
}
var scheduled = false;
function schedule() {
if (scheduled) return;
scheduled = true;
requestAnimationFrame(function () {
scheduled = false;
if (howToPlayButton() && !document.getElementById('letssurf-extras')) renderRows();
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
if (Math.abs(delta) > 1 && !closes[i].dataset.letssurfAligned) {
closes[i].style.transform = 'translateY(' + delta + 'px)';
closes[i].dataset.letssurfAligned = '1';
}
break;
}
}
function tick() {
styleStartButton();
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
clear: function () { save([]); renderRows(); }
};
})();
