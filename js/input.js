/**
 * Responsive Keyboard Input Handler
 * Tracks held keys and single-frame press/release edges, prevents page scrolling
 * on game keys, and clears state if the window loses focus.
 */
class InputHandler {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.justPressed = new Set();
    this.justReleased = new Set();

    // Mouse state in canvas coordinates
    this.mouse = {
      x: 0,
      y: 0,
      down: false,
      justPressed: false,
      justReleased: false,
    };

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

    this._updateMousePos = (e) => {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
    };

    this._onMouseMove = (e) => this._updateMousePos(e);

    this._onMouseDown = (e) => {
      if (e.button !== 0) return;
      this._updateMousePos(e);
      if (!this.mouse.down) {
        this.mouse.justPressed = true;
      }
      this.mouse.down = true;
    };

    this._onMouseUp = (e) => {
      if (e.button !== 0) return;
      this._updateMousePos(e);
      this.mouse.down = false;
      this.mouse.justReleased = true;
    };

    this._onBlur = () => {
      this.held.clear();
      this.justPressed.clear();
      this.justReleased.clear();
      this.mouse.down = false;
      this.mouse.justPressed = false;
      this.mouse.justReleased = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this._onMouseMove);
      this.canvas.addEventListener('mousedown', this._onMouseDown);
      window.addEventListener('mouseup', this._onMouseUp);
    }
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
    this.mouse.justPressed = false;
    this.mouse.justReleased = false;
  }
}
