/**
 * Smooth 2D Camera
 * Follows a target entity with lerp smoothing, directional look-ahead,
 * and world-boundary clamping.
 */
class Camera {
  constructor(viewportWidth, viewportHeight, worldWidth, worldHeight, config) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.config = config;

    this.x = 0;
    this.y = 0;
    this.lookAhead = 0;
  }

  /**
   * Snap camera immediately to the target (used on initial spawn / reset).
   */
  snapTo(target) {
    const desired = this._getDesiredPosition(target, true);
    this.x = desired.x;
    this.y = desired.y;
  }

  update(dt, target) {
    const desired = this._getDesiredPosition(target, false);
    const alpha = 1 - Math.exp(-this.config.SMOOTHING * dt);

    this.x += (desired.x - this.x) * alpha;
    this.y += (desired.y - this.y) * alpha;

    this._clamp();
  }

  _getDesiredPosition(target, snap) {
    const targetLookAhead = target.facing * this.config.LOOK_AHEAD_X;
    if (snap) {
      this.lookAhead = targetLookAhead;
    } else {
      this.lookAhead += (targetLookAhead - this.lookAhead) * 0.08;
    }

    const centerX = target.x + target.w / 2 + this.lookAhead;
    const centerY = target.y + target.h / 2 + this.config.VERTICAL_OFFSET;

    let x = centerX - this.viewportWidth / 2;
    let y = centerY - this.viewportHeight / 2;

    const maxX = Math.max(0, this.worldWidth - this.viewportWidth);
    const maxY = Math.max(0, this.worldHeight - this.viewportHeight);
    x = Math.max(0, Math.min(maxX, x));
    y = Math.max(0, Math.min(maxY, y));

    return { x, y };
  }

  _clamp() {
    const maxX = Math.max(0, this.worldWidth - this.viewportWidth);
    const maxY = Math.max(0, this.worldHeight - this.viewportHeight);
    this.x = Math.max(0, Math.min(maxX, this.x));
    this.y = Math.max(0, Math.min(maxY, this.y));
  }

  apply(ctx) {
    ctx.save();
    ctx.translate(-Math.round(this.x), -Math.round(this.y));
  }

  reset(ctx) {
    ctx.restore();
  }
}
