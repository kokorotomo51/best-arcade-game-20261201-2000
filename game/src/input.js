// Keyboard and mouse, read as edges: the game asks once a frame what is held
// and what was just pressed, so a tap is never eaten by a slow frame and a
// held key never double-fires. Space and the arrow keys never scroll the page.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const HELD_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(canvas) {
  const held = new Set();
  let confirmEdge = false;
  let pauseEdge = false;
  let muteEdge = false;
  let pointerX = 0;
  let pointerY = 0;
  let pointerSeen = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function onKeyDown(event) {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    if (HELD_KEYS.has(event.code)) held.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') confirmEdge = true;
    if (event.code === 'KeyP' || event.code === 'Escape') pauseEdge = true;
    if (event.code === 'KeyM') muteEdge = true;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    const point = canvasPoint(event);
    pointerX = point.x;
    pointerY = point.y;
    pointerSeen = true;
    confirmEdge = true;
  }

  function onPointerMove(event) {
    const point = canvasPoint(event);
    pointerX = point.x;
    pointerY = point.y;
    pointerSeen = true;
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);

  return {
    /** -1, 0 or 1 on each axis, from whatever movement keys are held. */
    direction() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      const up = held.has('KeyW') || held.has('ArrowUp');
      const down = held.has('KeyS') || held.has('ArrowDown');
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The pointer's last position in logical coordinates, when it has moved. */
    pointer() {
      return pointerSeen ? { x: pointerX, y: pointerY } : null;
    },
    /** The pressed-this-frame actions, consumed on read. */
    takeActions() {
      let actions = 0;
      if (confirmEdge) actions |= ACTION_CONFIRM;
      if (pauseEdge) actions |= ACTION_PAUSE;
      if (muteEdge) actions |= ACTION_MUTE;
      confirmEdge = false;
      pauseEdge = false;
      muteEdge = false;
      return actions;
    },
  };
}
