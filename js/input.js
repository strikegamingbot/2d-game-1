/**
 * Responsive Keyboard Input Handler
 * Tracks held keys and single-frame press/release edges, prevents page scrolling
 * on game keys, and clears state if the window loses focus.
 */
class InputHandler {
  constructor() {
    this.held = new Set();
    this.justPressed = new Set();
    this.justReleased = new Set();

    this._preventDefaultKeys = new Set([
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
    ]);

    this._onKeyDown = (e) => {
      if (this._preventDefaultKeys.has(e.code)) {
        e.preventDefault();
      }
      if (!this.held.has(e.code)) {
        this.justPressed.add(e.code);
      }
      this.held.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.held.delete(e.code);
      this.justReleased.add(e.code);
    };

    this._onBlur = () => {
      this.held.clear();
      this.justPressed.clear();
      this.justReleased.clear();
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this._onBlur();
    });
  }

  isDown(codes) {
    return codes.some((code) => this.held.has(code));
  }

  wasPressed(codes) {
    return codes.some((code) => this.justPressed.has(code));
  }

  wasReleased(codes) {
    return codes.some((code) => this.justReleased.has(code));
  }

  endFrame() {
    this.justPressed.clear();
    this.justReleased.clear();
  }
}
