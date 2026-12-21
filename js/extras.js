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
renderRows();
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
function ensureSection() { return null; // Extras dropdown is the copied Game mode component in surf.bundle.js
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
function selectorButton() {
var buttons = document.querySelectorAll('button[aria-haspopup]');
for (var i = 0; i < buttons.length; i++) {
if (buttons[i].id === 'letssurf-extras-toggle') continue;
var rect = buttons[i].getBoundingClientRect();
if (rect.width > 80 && rect.height > 20) return buttons[i];
}
return null;
}
function styleLikeSelector(el) {
var selector = selectorButton();
var cs = selector ? getComputedStyle(selector) : null;
var props = {
'background-color': cs ? cs.backgroundColor : '#2b2b2b',
'color': '#fff',
'border-top': cs ? cs.borderTop : '1px solid #555',
'border-right': cs ? cs.borderRight : '1px solid #555',
'border-bottom': cs ? cs.borderBottom : '1px solid #555',
'border-left': cs ? cs.borderLeft : '1px solid #555',
'border-radius': cs ? cs.borderRadius : '4px',
'padding': cs ? cs.padding : '6px 10px',
'font-family': cs ? cs.fontFamily : 'inherit',
'font-size': cs ? cs.fontSize : '14px',
'font-weight': cs ? cs.fontWeight : '400',
'line-height': cs ? cs.lineHeight : '20px',
'min-height': cs ? cs.height : '32px',
'box-shadow': cs ? cs.boxShadow : 'none'
};
Object.keys(props).forEach(function (name) { el.style.setProperty(name, props[name], 'important'); });
el.querySelectorAll('*').forEach(function (child) { child.style.setProperty('color', '#fff', 'important'); });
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
section.style.position = 'relative';
var toggle = section.querySelector('#letssurf-extras-toggle');
if (toggle) { styleLikeSelector(toggle); toggle.style.setProperty('display', 'flex', 'important'); toggle.style.setProperty('align-items', 'center', 'important'); toggle.style.setProperty('width', '100%', 'important'); }
rows.style.cssText = 'position:absolute;left:0;right:0;top:calc(100% + 2px);z-index:1000;background:#252526;color:#fff;border:1px solid #555;border-radius:4px;box-shadow:0 8px 24px rgba(0,0,0,.5);padding:4px;box-sizing:border-box;';
if (!extrasOpen) { rows.style.display = 'none'; return; }
rows.style.display = 'block';
EXTRAS.forEach(function (extra) {
var active = isActive(extra.id);
var row = document.createElement('div');
row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px;color:#fff;border-radius:2px;';
var left = document.createElement('div');
var name = document.createElement('div');
if (style) { name.style.font = style.font; name.style.setProperty('color', '#fff', 'important'); }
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
styleLikeSelector(button);
button.addEventListener('mousedown', function (e) { e.stopPropagation(); });
if (style) { button.style.font = style.font; button.style.setProperty('color', '#fff', 'important'); }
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
clear: function () { save([]); renderRows(); }
};
})();
