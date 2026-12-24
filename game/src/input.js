// input.js — keyboard and mouse for the courier. WASD/arrows move, Shift
// sprints, E interacts (pick up, deliver, mount, board), M or Tab opens the
// map, P pauses, N mutes, and a mouse click sets a walk-to marker.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // keys that went down this frame
    this.click = null;         // {x, y} in canvas pixels, consumed by main
    this.canvas = canvas;

    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("pointerdown", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.click = {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    });
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  justPressed(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  // Movement intent as a unit vector; keyboard wins over the click marker.
  moveVector() {
    let x = 0, y = 0;
    if (this.down("a", "arrowleft")) x -= 1;
    if (this.down("d", "arrowright")) x += 1;
    if (this.down("w", "arrowup")) y -= 1;
    if (this.down("s", "arrowdown")) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  get sprinting() {
    return this.down("shift");
  }

  // Called at the end of each frame so presses fire exactly once.
  endFrame() {
    this.pressed.clear();
    this.click = null;
  }
}
