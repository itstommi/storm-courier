// Keyboard and mouse controls. Keys give direct pitch/bank/throttle; moving
// the mouse away from the centre of the screen steers the same way, so the
// game plays with either hand or both.

export function createInputState(canvas) {
  const input = {
    keys: new Set(),
    mouseSteerX: 0,
    mouseSteerY: 0,
    mouseActive: false,
    pressedOnce: new Set(),
  };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressedOnce.add(key);
    input.keys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseSteerX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseSteerY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseActive = true;
  });
  canvas.addEventListener("mouseleave", () => {
    input.mouseActive = false;
    input.mouseSteerX = 0;
    input.mouseSteerY = 0;
  });
  canvas.addEventListener("click", () => input.pressedOnce.add("click"));
  return input;
}

// Fold keys and mouse into the three axes the flight model understands.
export function readFlightInput(input) {
  const keys = input.keys;
  let pitch = 0;
  let roll = 0;
  if (keys.has("w") || keys.has("arrowup")) pitch += 1;
  if (keys.has("s") || keys.has("arrowdown")) pitch -= 1;
  if (keys.has("a") || keys.has("arrowleft")) roll -= 1;
  if (keys.has("d") || keys.has("arrowright")) roll += 1;

  if (input.mouseActive && Math.abs(input.mouseSteerX) > 0.08) {
    roll += clamp(input.mouseSteerX * 1.5, -1, 1);
  }
  if (input.mouseActive && Math.abs(input.mouseSteerY) > 0.1) {
    pitch += clamp(-input.mouseSteerY * 1.3, -1, 1);
  }

  let throttleDelta = 0;
  if (keys.has("shift") || keys.has("r")) throttleDelta += 1;
  if (keys.has("control") || keys.has("f")) throttleDelta -= 1;

  return {
    pitch: clamp(pitch, -1, 1),
    roll: clamp(roll, -1, 1),
    throttleDelta,
    brake: keys.has("b"),
  };
}

export function consumePress(input, key) {
  if (!input.pressedOnce.has(key)) return false;
  input.pressedOnce.delete(key);
  return true;
}

export function clearPresses(input) {
  input.pressedOnce.clear();
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
