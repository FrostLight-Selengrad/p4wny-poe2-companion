'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { resizeBounds, toggleOverlays, installPanel } = require('../overlay');
const start = { x: 200, y: 120, width: 440, height: 640 };
const area = { x: 0, y: 24, width: 1440, height: 850 };
const min = [340, 300];

test('eight resize handles keep the opposite sides stationary', () => {
  for (const edge of ['n', 'e', 's', 'w', 'nw', 'ne', 'sw', 'se']) {
    const b = resizeBounds(start, edge, 40, -20, min, area);
    assert.equal(b.x, edge.includes('w') ? 240 : 200);
    assert.equal(b.y, edge.includes('n') ? 100 : 120);
    assert.equal(b.x + b.width, edge.includes('e') ? 680 : 640);
    assert.equal(b.y + b.height, edge.includes('s') ? 740 : 760);
  }
});
test('clamp against the working area and minimum size, including a display left of primary', () => {
  assert.deepEqual(resizeBounds(start, 'nw', 999, 999, min, area), { x: 300, y: 460, width: 340, height: 300 });
  assert.deepEqual(resizeBounds(start, 'se', 9999, 9999, min, area), { x: 200, y: 120, width: 1240, height: 754 });
  const other = { ...start, x: -840 };
  assert.deepEqual(resizeBounds(other, 'nw', -9999, -999, min, { ...area, x: -1440 }),
    { x: -1440, y: 24, width: 1040, height: 736 });
});
test('toggle dismisses popup even when tracker hidden, then reopens only tracker', () => {
  for (const initial of [true, false]) {
    let visible = initial, pending = true, stopped = false;
    const tracker = { isVisible: () => visible, hide: () => visible = false, showInactive: () => visible = true };
    const price = { isOpen: () => pending, dismiss: () => pending = false };
    const toggle = () => toggleOverlays(tracker, price, () => stopped = true);
    toggle();
    assert.deepEqual([visible, pending, stopped], [false, false, true]);
    toggle();
    assert.deepEqual([visible, pending], [true, false]);
  }
});
function mockPanel(keepGameCursor = false) {
  const calls = [];
  let bounds = start, focused = !keepGameCursor;
  const ipc = new EventEmitter();
  const webContents = Object.assign(new EventEmitter(), { ipc, send() {}, isDestroyed: () => false });
  const w = Object.assign(new EventEmitter(), {
    webContents, setAlwaysOnTop() {}, setVisibleOnAllWorkspaces() {}, isDestroyed: () => false,
    isVisible: () => true, isFocused: () => focused,
    focus() { focused = true; calls.push('focus'); w.emit('focus'); },
    blur() { focused = false; calls.push('blur'); },
    setFocusable(on) { calls.push(['focusable', on]); }, setIgnoreMouseEvents(...args) { calls.push(args); },
    getMinimumSize: () => min, getBounds: () => bounds, setBounds(b) { bounds = b; }
  });
  const panel = installPanel(w, { getDisplayMatching: () => ({ workArea: area }) }, { keepGameCursor });
  return { w, panel, calls, resize: (phase, x) => ipc.emit('overlay:resize', {}, phase, 'e', x, 90) };
}
test('click-through releases focus without mouse forwarding and cancels in-progress resize', () => {
  const { w, panel, calls, resize } = mockPanel();
  resize('start', 100);
  panel.passThrough(true);
  resize('move', 200);
  panel.passThrough(false);
  resize('move', 300);
  assert.deepEqual(calls, [[true], 'blur', ['focusable', false], [false], ['focusable', true]]);
  assert.deepEqual(w.getBounds(), start);
});
test('game cursor leaves a clickable panel non-key across resize and click-through changes', () => {
  const { w, panel, calls, resize } = mockPanel(true);
  resize('start', 100);
  resize('move', 120);
  resize('end');
  assert.equal(w.getBounds().width, 460);
  panel.passThrough(true);
  w.webContents.ipc.emit('overlay:editing', {}, true);
  panel.passThrough(false);
  assert.deepEqual(calls, [['focusable', false], [true], ['focusable', false], [false], ['focusable', false]]);
  assert.equal(w.isFocused(), false);
});
test('editing temporarily enables keyboard and distinguishes delayed blur from leaving the window', () => {
  const { w, panel, calls } = mockPanel(true);
  const edit = state => w.webContents.ipc.emit('overlay:editing', {}, state);
  edit(true);
  edit(true);
  assert.equal(w.isFocused(), true);
  edit(false);
  w.emit('blur'); // Delivered by AppKit after BrowserWindow.blur returns.
  assert.equal(w.isFocused(), false);
  assert.equal(panel.releasingFocus(), true);
  assert.deepEqual(calls, [['focusable', false], ['focusable', true], 'focus', 'blur', ['focusable', false]]);
  edit(true);
  w.blur();
  w.emit('blur');
  assert.equal(panel.releasingFocus(), false);
  assert.deepEqual(calls.at(-1), ['focusable', false]);
});
test('user can restore normal macOS focus, hidden panels cannot request editing', () => {
  const { w, panel, calls } = mockPanel(true);
  w.isVisible = () => false;
  w.webContents.ipc.emit('overlay:editing', {}, true);
  assert.equal(w.isFocused(), false);
  w.isVisible = () => true;
  panel.setGameCursor(false);
  w.webContents.ipc.emit('overlay:editing', {}, true);
  assert.deepEqual(calls, [['focusable', false], ['focusable', true]]);
  panel.setGameCursor(true);
  assert.deepEqual(calls.at(-1), ['focusable', false]);
});
test('resize is relative to the original frame and stops on end, hide or blur', () => {
  for (const end of ['end', 'blur', 'hide']) {
    const { w, resize } = mockPanel();
    resize('start', 100);
    resize('move', 120);
    resize('move', 150);
    if (end === 'end') resize('end'); else w.emit(end);
    resize('move', 200);
    assert.deepEqual(w.getBounds(), { ...start, width: 490 });
  }
});

test('a release over a listing completes resize before a second gesture on another edge', () => {
  const { readFileSync } = require('node:fs');
  const vm = require('node:vm');
  const calls = [], handles = [];
  class Target extends EventEmitter {
    addEventListener(name, callback) { this.on(name, callback); }
    setAttribute() {}
    setPointerCapture() {}
    hasPointerCapture() { return false; }
    classList = { add() {}, remove() {} };
  }
  const window = Object.assign(new Target(), {
    api: { resizePanel: (...args) => calls.push(args), onResizeCancel() {}, onClickThrough() {}, onCursorMode() {} }
  });
  const document = { body: { append: h => handles.push(h) }, createElement: () => new Target() };
  vm.runInNewContext(readFileSync(require.resolve('../renderer/overlay'), 'utf8'),
    { window, document, requestAnimationFrame: () => 1, cancelAnimationFrame() {} });
  assert.equal(handles.length, 8);
  const event = { pointerId: 1, isPrimary: true, button: 0, screenX: 410, screenY: 210, preventDefault() {} };
  for (const edge of ['e', 'w', 's', 'n']) {
    handles.find(h => h.className.endsWith('edge-' + edge)).emit('pointerdown', event);
    const final = { ...event, screenX: 371, screenY: 201, buttons: 0 };
    window.emit('pointermove', final);
    window.emit('pointerup', final);
    window.emit('pointermove', event);
    assert.deepEqual(calls.splice(0), [['start', edge, 410, 210], ['move', edge, 371, 201], ['end']]);
  }
});

test('offline preview displays a priced item without clipboard, network or live trade IPC', async () => {
  const { readFileSync } = require('node:fs');
  const vm = require('node:vm');
  const cells = new Map(), unexpected = [];
  const document = {
    addEventListener() {},
    querySelector(selector) {
      if (!cells.has(selector)) cells.set(selector, { classList: { add() {}, remove() {}, toggle() {} }, querySelectorAll: () => [] });
      return cells.get(selector);
    }
  };
  const api = new Proxy({ getSettings: () => ({ league: 'Standard' }), onClickThrough() {} }, {
    get(target, key) {
      if (!(key in target)) unexpected.push(key);
      return target[key];
    }
  });
  const sandbox = vm.createContext({ window: { api }, document, URLSearchParams, location: { search: '?mode=sample' },
    ItemParse: require('../renderer/itemparse'), priceSample: require('../renderer/price-sample') });
  await vm.runInContext(readFileSync(require.resolve('../renderer/pricecheck'), 'utf8'), sandbox);
  await cells.get('#go').onclick();
  assert.equal(cells.get('#source').textContent, 'Offline · sample prices');
  assert.equal(cells.get('#est').innerHTML, '5 ex');
  assert.equal(cells.get('#site').disabled, true);
  assert.equal(cells.get('#list').innerHTML.match(/class="age"/g).length, 16);
  assert.deepEqual(unexpected, []);
});
