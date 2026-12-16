'use strict';
// The same eight elements define both the cursor and the pointer hit area.
// Capture keeps a resize going when the pointer leaves the moving edge.
(() => {
  let drag = null, frame = 0, gameCursor = false;
  window.api.onCursorMode(on => {
    gameCursor = on;
    document.body.classList.toggle('game-cursor', on);
  });
  // An unfocused panel receives mouse events. Ask for the keyboard only
  // on an editable control (the read-only hotkey recorder needs it too).
  const editor = 'input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit]),textarea,select,[contenteditable=true]';
  const isEditor = target => !!target?.closest?.(editor);
  window.addEventListener('pointerdown', e => {
    if (gameCursor && e.button === 0 && isEditor(e.target)) window.api.panelEditing(true);
  }, true);
  window.addEventListener('focusout', e => {
    if (gameCursor && isEditor(e.target) && !isEditor(e.relatedTarget)) window.api.panelEditing(false);
  });
  window.addEventListener('click', e => {
    if (gameCursor && !isEditor(e.target)) window.api.panelEditing(false);
  });
  function move() {
    frame = 0;
    if (drag) window.api.resizePanel('move', drag.edge, drag.x, drag.y);
  }
  function stop() {
    if (!drag) return;
    const { handle, id } = drag;
    drag = null;
    cancelAnimationFrame(frame);
    frame = 0;
    handle.classList.remove('dragging');
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
    window.api.resizePanel('end');
  }
  for (const edge of ['n', 'e', 's', 'w', 'nw', 'ne', 'sw', 'se']) {
    const handle = document.createElement('div');
    handle.className = 'resize-edge edge-' + edge;
    handle.setAttribute('aria-hidden', 'true');
    handle.addEventListener('pointerdown', e => {
      if (drag || e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('dragging');
      drag = { handle, edge, id: e.pointerId };
      window.api.resizePanel('start', edge, e.screenX, e.screenY);
    });
    handle.addEventListener('lostpointercapture', stop);
    document.body.append(handle);
  }
  // macOS may retarget a drag to a child under the pointer. The window
  // still receives the final coordinates, even when buttons is zero.
  window.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    drag.x = e.screenX;
    drag.y = e.screenY;
    if (!frame) frame = requestAnimationFrame(move);
  });
  window.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    window.api.resizePanel('move', drag.edge, e.screenX, e.screenY);
    stop();
  });
  window.addEventListener('pointercancel', stop);
  window.addEventListener('blur', stop);
  window.api.onResizeCancel(stop);
  window.api.onClickThrough(on => document.body.classList.toggle('ct', on));
})();
