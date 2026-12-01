// CORE DRIFT — input. Keyboard + mouse, read by the game loop each frame.
// Keys are tracked by code so layout differences do not matter; the mouse
// position is converted into the game's 1280x720 logical coordinates.

import { VIEW_H, VIEW_W } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: VIEW_W / 2,
    mouseY: VIEW_H / 2 - 120,
    mouseDown: false,
    pressed: new Set(),
    justClicked: false,
  };

  function updateMouse(event) {
    const rect = canvas.getBoundingClientRect();
    // Clamp into the playfield so aiming past the canvas edge (the
    // letterbox bars of a non-16:9 window) still points the right way.
    input.mouseX = Math.max(0, Math.min(VIEW_W, ((event.clientX - rect.left) / rect.width) * VIEW_W));
    input.mouseY = Math.max(0, Math.min(VIEW_H, ((event.clientY - rect.top) / rect.height) * VIEW_H));
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  // Mouse on the window, not the canvas: in a non-16:9 window the
  // stage is letterboxed, and aim/fire used to freeze whenever the
  // cursor sat over the bars instead of the canvas itself.
  window.addEventListener('mousemove', updateMouse);
  window.addEventListener('mousedown', (event) => {
    updateMouse(event);
    input.mouseDown = true;
    input.justClicked = true;
    if (event.button === 0) event.preventDefault();
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function isDown(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

export function wasPressed(input, ...codes) {
  return codes.some((code) => input.pressed.has(code));
}

export function clearPressed(input) {
  input.pressed.clear();
  input.justClicked = false;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (isDown(input, 'KeyA', 'ArrowLeft')) x -= 1;
  if (isDown(input, 'KeyD', 'ArrowRight')) x += 1;
  if (isDown(input, 'KeyW', 'ArrowUp')) y -= 1;
  if (isDown(input, 'KeyS', 'ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const len = Math.sqrt(2);
    x /= len;
    y /= len;
  }
  return { x, y };
}

export function wantsFire(input) {
  return input.mouseDown || isDown(input, 'Space');
}

export function wantsDash(input) {
  return wasPressed(input, 'ShiftLeft', 'ShiftRight');
}
