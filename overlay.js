// BrowserWindow policy shared by the tracker and price check. A macOS panel
// can accept input without activating the whole app over a full-screen game.
const windowOptions = {
  frame: false, show: false, alwaysOnTop: true, resizable: false,
  ...(process.platform === 'darwin' && { type: 'panel', acceptFirstMouse: true, fullscreenable: false, disableAutoHideCursor: true })
};

function resizeBounds(b, edge, dx, dy, [minW, minH], area) {
  const right = b.x + b.width, bottom = b.y + b.height;
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  // Do not jump on the first movement of a window straddling displays.
  const x = edge.includes('w') ? clamp(b.x + dx, Math.min(area.x, b.x), right - minW) : b.x;
  const y = edge.includes('n') ? clamp(b.y + dy, Math.min(area.y, b.y), bottom - minH) : b.y;
  const width = edge.includes('e') ? clamp(b.width + dx, minW, Math.max(right, area.x + area.width) - x) : right - x;
  const height = edge.includes('s') ? clamp(b.height + dy, minH, Math.max(bottom, area.y + area.height) - y) : bottom - y;
  return { x, y, width, height };
}

function installPanel(win, screen, { isLocked = () => false, keepGameCursor = false } = {}) {
  win.setAlwaysOnTop(true, 'floating');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
  let origin = null, transparent = false, editing = false, releasing = false;
  // A key Chromium view reapplies its own pointer on macOS mouse moves.
  // Leave the panel mouse-interactive, but don't make it key just to click.
  // Only an explicit edit can request the keyboard. No global pointer polling.
  function syncFocus() {
    const allowed = !transparent && (!keepGameCursor || editing);
    if (!allowed && win.isFocused()) {
      // AppKit may deliver blur after blur() returns. Keep the distinction
      // between finishing a field and leaving the panel until the next focus.
      releasing = true;
      win.blur();
    }
    win.setFocusable(allowed);
  }
  function announceMode() {
    win.webContents.send('overlay:cursor-mode', keepGameCursor);
  }
  function finishEditing() {
    if (!editing) return;
    editing = false;
    win.setFocusable(!transparent && !keepGameCursor);
  }
  win.webContents.ipc.on('overlay:editing', (_event, on) => {
    if (!keepGameCursor || transparent || !win.isVisible() || typeof on !== 'boolean') return;
    if (on && isLocked()) return;
    if (editing === on) return;
    editing = on;
    syncFocus();
    if (on && !win.isFocused()) win.focus();
  });
  if (keepGameCursor) syncFocus();
  win.webContents.on('did-finish-load', announceMode);
  win.on('focus', () => { releasing = false; });
  win.on('hide', finishEditing);
  win.on('blur', finishEditing);
  function cancel() {
    origin = null;
    if (!win.isDestroyed() && !win.webContents.isDestroyed()) win.webContents.send('resize:cancel');
  }
  win.on('hide', cancel);
  win.on('blur', cancel);
  win.webContents.on('did-start-loading', () => { origin = null; });
  // Only messages from this local overlay can resize its own window.
  win.webContents.ipc.on('overlay:resize', (_event, phase, edge, x, y) => {
    if (phase === 'end' || transparent || isLocked() || !win.isVisible()) { origin = null; return; }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (phase === 'start' && /^(n|e|s|w|ne|nw|se|sw)$/.test(edge)) {
      const bounds = win.getBounds();
      origin = { bounds, x, y, edge, min: win.getMinimumSize(), area: screen.getDisplayMatching(bounds).workArea };
    } else if (phase === 'move' && origin && edge === origin.edge) {
      const { bounds, min, area } = origin;
      win.setBounds(resizeBounds(bounds, edge, Math.round(x - origin.x), Math.round(y - origin.y), min, area));
    }
  });
  return {
    cancel,
    releasingFocus: () => releasing,
    setGameCursor(on) {
      keepGameCursor = on;
      editing = false;
      syncFocus();
      announceMode();
    },
    passThrough(on) {
      transparent = on;
      cancel();
      // Forwarded mouse moves let Chromium and the game fight over the cursor.
      win.setIgnoreMouseEvents(on);
      editing = false;
      syncFocus();
      win.webContents.send('clickthrough', on);
    }
  };
}

function toggleOverlays(win, price, stopDrag) {
  if (win.isVisible() || price?.isOpen()) {
    stopDrag();
    price?.dismiss();
    win.hide();
  } else {
    win.showInactive();
  }
}

module.exports = { windowOptions, installPanel, resizeBounds, toggleOverlays };
