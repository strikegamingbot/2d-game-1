/**
 * Winch Harpoon Bolometer Mechanic
 * - Mouse aiming reticle & sight line in world space
 * - Left-click to fire harpoon; latches onto solid colliders or bolometer sensors
 * - Holding left-click while latched reels the player in with the winch
 * - Hitting a bolometer sensor activates it and emits a thermal pulse ring
 */
class WinchHarpoon {
  constructor(config) {
    this.config = config;
    this.state = 'idle'; // 'idle' | 'firing' | 'latched' | 'retracting'
    this.tipX = 0;
    this.tipY = 0;
    this.dirX = 1;
    this.dirY = 0;
    this.aimWorldX = 0;
    this.aimWorldY = 0;
    this.latchedSensor = null;
  }

  _getOrigin(player) {
    return {
      x: player.x + player.w / 2,
      y: player.y + player.h * 0.4,
    };
  }

  update(dt, input, player, camera, colliders, sensors, winches = []) {
    const origin = this._getOrigin(player);

    // Convert mouse coordinates to world space
    this.aimWorldX = input.mouse.x + camera.x;
    this.aimWorldY = input.mouse.y + camera.y;

    // Decay sensor pulse rings
    for (const s of sensors) {
      if (s.pulse > 0) {
        s.pulse = Math.max(0, s.pulse - dt * 1.6);
      }
    }

    if (this.state === 'idle') {
      if (input.mouse.justPressed) {
        const dx = this.aimWorldX - origin.x;
        const dy = this.aimWorldY - origin.y;
        const dist = Math.hypot(dx, dy) || 1;
        this.dirX = dx / dist;
        this.dirY = dy / dist;
        this.tipX = origin.x;
        this.tipY = origin.y;
        this.latchedSensor = null;
        this.state = 'firing';
        player.facing = this.dirX >= 0 ? 1 : -1;
      }
      return;
    }

    if (this.state === 'firing') {
      this.tipX += this.dirX * this.config.FIRE_SPEED * dt;
      this.tipY += this.dirY * this.config.FIRE_SPEED * dt;

      // Check bolometer sensor activation first
      for (const s of sensors) {
        const dist = Math.hypot(this.tipX - s.x, this.tipY - s.y);
        if (dist <= this.config.SENSOR_HIT_RADIUS) {
          this.tipX = s.x;
          this.tipY = s.y;
          this.state = 'latched';
          this.latchedSensor = s;
          s.active = true;
          s.pulse = 1;
          return;
        }
      }

      // Check interactive winch assembly toggle
      for (const w of winches) {
        const dist = Math.hypot(this.tipX - w.x, this.tipY - w.y);
        if (dist <= w.hitRadius) {
          this.tipX = w.x;
          this.tipY = w.y;
          this.state = 'latched';
          w.toggle();
          return;
        }
      }

      // Check solid collider latch
      for (const box of colliders) {
        if (
          this.tipX >= box.x &&
          this.tipX <= box.x + box.w &&
          this.tipY >= box.y &&
          this.tipY <= box.y + box.h
        ) {
          this.state = 'latched';
          return;
        }
      }

      // Max range check -> retract
      const travel = Math.hypot(this.tipX - origin.x, this.tipY - origin.y);
      if (travel >= this.config.MAX_RANGE) {
        this.state = 'retracting';
      }
      return;
    }

    if (this.state === 'latched') {
      // Hold mouse button to winch-pull the player toward the anchor point
      if (input.mouse.down) {
        const dx = this.tipX - origin.x;
        const dy = this.tipY - origin.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 36) {
          const pull = this.config.WINCH_PULL_SPEED;
          player.vx = (dx / dist) * pull;
          player.vy = (dy / dist) * pull;
          player.isGrounded = false;
        } else {
          this.state = 'retracting';
        }
      } else {
        this.state = 'retracting';
      }
      return;
    }

    if (this.state === 'retracting') {
      const dx = origin.x - this.tipX;
      const dy = origin.y - this.tipY;
      const dist = Math.hypot(dx, dy);
      const step = this.config.RETRACT_SPEED * dt;
      if (dist <= step) {
        this.state = 'idle';
        this.latchedSensor = null;
      } else {
        this.tipX += (dx / dist) * step;
        this.tipY += (dy / dist) * step;
      }
    }
  }

  render(ctx, player) {
    const origin = this._getOrigin(player);

    // Subtle aiming sight line & reticle when idle
    if (this.state === 'idle') {
      const dx = this.aimWorldX - origin.x;
      const dy = this.aimWorldY - origin.y;
      const dist = Math.hypot(dx, dy) || 1;
      const clampedDist = Math.min(dist, this.config.MAX_RANGE);
      const targetX = origin.x + (dx / dist) * clampedDist;
      const targetY = origin.y + (dy / dist) * clampedDist;

      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
      ctx.restore();

      // Aim reticle
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(targetX, targetY, 6, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    // Active winch cable
    ctx.strokeStyle = this.latchedSensor ? '#7ef7e8' : '#e6b865';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(this.tipX, this.tipY);
    ctx.stroke();

    // Harpoon tip
    const angle = Math.atan2(this.tipY - origin.y, this.tipX - origin.x);
    ctx.save();
    ctx.translate(this.tipX, this.tipY);
    ctx.rotate(angle);
    ctx.fillStyle = this.latchedSensor ? '#a8fff3' : '#f2d085';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
