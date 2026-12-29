/**
 * Player Character
 * Handles keyboard movement, jumping, procedural animation states
 * (idle, run, jump, fall), and AABB collision detection against environment colliders.
 */
class Player {
  constructor(config, worldWidth, worldHeight) {
    this.config = config;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;

    this.w = config.WIDTH;
    this.h = config.HEIGHT;
    this.reset();
  }

  reset() {
    this.x = this.config.SPAWN_X;
    this.y = this.config.SPAWN_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.isGrounded = false;
    this.state = 'idle';
    this.animTime = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.scaleX = 1;
    this.scaleY = 1;
  }

  update(dt, input, colliders) {
    const leftCodes = ['ArrowLeft', 'KeyA'];
    const rightCodes = ['ArrowRight', 'KeyD'];
    const jumpCodes = ['ArrowUp', 'KeyW', 'Space'];

    const moveLeft = input.isDown(leftCodes);
    const moveRight = input.isDown(rightCodes);
    const jumpPressed = input.wasPressed(jumpCodes);
    const jumpReleased = input.wasReleased(jumpCodes);

    // Coyote time & jump buffer timers
    if (this.isGrounded) {
      this.coyoteTimer = this.config.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (jumpPressed) {
      this.jumpBufferTimer = this.config.JUMP_BUFFER_TIME;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Horizontal acceleration & friction (snappier on ground, smoother in air)
    const accel = this.isGrounded
      ? this.config.ACCELERATION
      : this.config.AIR_ACCELERATION;
    const friction = this.isGrounded
      ? this.config.FRICTION
      : this.config.AIR_FRICTION;

    const targetDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    if (targetDir !== 0) {
      this.vx += targetDir * accel * dt;
      if (Math.abs(this.vx) > this.config.MOVE_SPEED) {
        this.vx = Math.sign(this.vx) * this.config.MOVE_SPEED;
      }
      this.facing = targetDir;
    } else {
      const decel = friction * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Buffered jump with coyote time
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -this.config.JUMP_FORCE;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.scaleX = 0.84;
      this.scaleY = 1.18;
    }

    // Variable jump height when jump key is released early
    if (jumpReleased && this.vy < 0) {
      this.vy *= this.config.JUMP_CUT_MULTIPLIER;
    }

    // Gravity (heavier when falling for crisp platforming feel)
    const gravMultiplier =
      this.vy > 0 ? this.config.FALL_GRAVITY_MULTIPLIER : 1;
    this.vy = Math.min(
      this.vy + this.config.GRAVITY * gravMultiplier * dt,
      this.config.MAX_FALL_SPEED
    );

    // Horizontal move & collision resolution
    this.x += this.vx * dt;
    for (const box of colliders) {
      if (this._overlaps(box)) {
        if (this.vx > 0) {
          this.x = box.x - this.w;
        } else if (this.vx < 0) {
          this.x = box.x + box.w;
        }
        this.vx = 0;
      }
    }

    // Clamp to horizontal world bounds
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    } else if (this.x + this.w > this.worldWidth) {
      this.x = this.worldWidth - this.w;
      this.vx = 0;
    }

    // Vertical move & collision resolution
    const wasGrounded = this.isGrounded;
    this.y += this.vy * dt;
    this.isGrounded = false;
    for (const box of colliders) {
      if (this._overlaps(box)) {
        if (this.vy > 0) {
          this.y = box.y - this.h;
          this.vy = 0;
          this.isGrounded = true;
        } else if (this.vy < 0) {
          this.y = box.y + box.h;
          this.vy = 0;
        }
      }
    }

    // Landing squash feedback
    if (!wasGrounded && this.isGrounded) {
      this.scaleX = 1.18;
      this.scaleY = 0.84;
    }

    // Relax squash & stretch smoothly back to 1,1
    const relax = Math.min(1, 14 * dt);
    this.scaleX += (1 - this.scaleX) * relax;
    this.scaleY += (1 - this.scaleY) * relax;

    // Respawn on the dock if player falls off the cloud edge
    if (this.y > this.worldHeight + 80) {
      this.reset();
    }

    // Update animation state
    this.animTime += dt;
    if (!this.isGrounded) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(this.vx) > 12) {
      this.state = 'run';
    } else {
      this.state = 'idle';
    }
  }

  _overlaps(box) {
    return (
      this.x < box.x + box.w &&
      this.x + this.w > box.x &&
      this.y < box.y + box.h &&
      this.y + this.h > box.y
    );
  }

  render(ctx) {
    const cx = this.x + this.w / 2;
    const footY = this.y + this.h;

    const isRunning = this.state === 'run';
    const isAirborne = this.state === 'jump' || this.state === 'fall';
    const stride = isRunning ? Math.sin(this.animTime * 14) : 0;
    const bob =
      this.state === 'idle'
        ? Math.sin(this.animTime * 3.2) * 1.6
        : isRunning
          ? Math.abs(Math.cos(this.animTime * 14)) * -2.5
          : 0;

    ctx.save();
    ctx.translate(cx, footY);
    ctx.scale(this.facing * this.scaleX, this.scaleY);

    // Subtle ground contact shadow
    if (this.isGrounded) {
      ctx.fillStyle = 'rgba(20, 12, 24, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing scarf behind the character
    const scarfWave = Math.sin(this.animTime * (isRunning ? 14 : 4)) * (isRunning ? 5 : 2.5);
    ctx.strokeStyle = '#e06d53';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -31 + bob);
    ctx.quadraticCurveTo(
      -12 - (isRunning ? 6 : 2),
      -29 + bob + scarfWave,
      -20 - (isRunning ? 8 : 2),
      -22 + bob + scarfWave * 1.4
    );
    ctx.stroke();

    // Legs / boots
    ctx.strokeStyle = '#2a222c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const leftLegAngle = isAirborne ? -5 : stride * 8;
    const rightLegAngle = isAirborne ? 6 : -stride * 8;

    ctx.beginPath();
    ctx.moveTo(-3, -14 + bob);
    ctx.lineTo(-3 + leftLegAngle, -2);
    ctx.moveTo(3, -14 + bob);
    ctx.lineTo(3 + rightLegAngle, -2);
    ctx.stroke();

    // Explorer coat / torso
    ctx.fillStyle = '#384c6e';
    ctx.beginPath();
    ctx.roundRect(-9, -32 + bob, 18, 20, 5);
    ctx.fill();

    // Coat belt & brass buckle
    ctx.fillStyle = '#4a3023';
    ctx.fillRect(-9, -19 + bob, 18, 3);
    ctx.fillStyle = '#e6b865';
    ctx.fillRect(0, -20 + bob, 4, 5);

    // Front swinging arm
    ctx.strokeStyle = '#4d658c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2, -28 + bob);
    ctx.lineTo(
      isAirborne ? 8 : 2 - stride * 7,
      isAirborne ? -36 : -17 + bob
    );
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f2cfb6';
    ctx.beginPath();
    ctx.arc(0, -39 + bob, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Aviator cap
    ctx.fillStyle = '#5c3c2e';
    ctx.beginPath();
    ctx.arc(0, -41 + bob, 8.8, Math.PI, 0);
    ctx.fill();

    // Brass goggles strap + lens
    ctx.fillStyle = '#e6b865';
    ctx.beginPath();
    ctx.arc(4, -42 + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9be2f2';
    ctx.beginPath();
    ctx.arc(4, -42 + bob, 2, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#241c24';
    ctx.beginPath();
    ctx.arc(4, -38 + bob, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
