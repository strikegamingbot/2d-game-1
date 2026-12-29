/**
 * Dynamic Wind Gust System
 * Drives periodic wind gusts with visible air streaks and lightweight
 * collectible sky-tokens that drift and sway with the current.
 */
class WindSystem {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.time = 0;

    // Gust cycle state
    this.baseWind = 18;
    this.currentWind = this.baseWind;
    this.gustTimer = 2.5;
    this.gustDuration = 0;
    this.gustTarget = 0;

    // Visible wind streaks (world space)
    this.streaks = [];
    for (let i = 0; i < 22; i++) {
      this.streaks.push({
        x: Math.random() * worldWidth,
        y: 60 + Math.random() * (worldHeight - 170),
        len: 36 + Math.random() * 64,
        alpha: 0.12 + Math.random() * 0.25,
        speedFactor: 0.8 + Math.random() * 0.6,
      });
    }

    // Lightweight floating tokens affected by wind gusts
    const deckY = worldHeight - 102;
    this.tokens = [
      { id: 't1', homeX: 290, x: 290, y: deckY - 72, vx: 0, collected: false, phase: 0.2 },
      { id: 't2', homeX: 520, x: 520, y: deckY - 94, vx: 0, collected: false, phase: 1.4 },
      { id: 't3', homeX: 740, x: 740, y: deckY - 68, vx: 0, collected: false, phase: 2.3 },
      { id: 't4', homeX: 980, x: 980, y: deckY - 88, vx: 0, collected: false, phase: 3.1 },
      { id: 't5', homeX: 1210, x: 1210, y: deckY - 74, vx: 0, collected: false, phase: 4.0 },
      { id: 't6', homeX: 1430, x: 1430, y: deckY - 92, vx: 0, collected: false, phase: 5.2 },
    ];
  }

  getVelocity() {
    return this.currentWind;
  }

  getCollectedCount() {
    return this.tokens.filter((t) => t.collected).length;
  }

  update(dt, player) {
    this.time += dt;

    // Periodic wind gust scheduler
    if (this.gustDuration > 0) {
      this.gustDuration -= dt;
      if (this.gustDuration <= 0) {
        this.gustTarget = this.baseWind;
        this.gustTimer = 3.5 + Math.random() * 3.5;
      }
    } else {
      this.gustTimer -= dt;
      if (this.gustTimer <= 0) {
        const dir = Math.random() < 0.65 ? 1 : -1;
        this.gustTarget = dir * (95 + Math.random() * 75);
        this.gustDuration = 2.0 + Math.random() * 1.8;
      }
    }

    // Smoothly interpolate wind velocity
    this.currentWind += (this.gustTarget - this.currentWind) * Math.min(1, 2.2 * dt);

    // Update visible wind streaks
    for (const st of this.streaks) {
      st.x += this.currentWind * 2.4 * st.speedFactor * dt;
      if (st.x > this.worldWidth + st.len) st.x = -st.len;
      if (st.x < -st.len) st.x = this.worldWidth + st.len;
    }

    // Update lightweight tokens (pushed by gusts, gently tethered toward home)
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    for (const t of this.tokens) {
      if (t.collected) continue;

      const spring = (t.homeX - t.x) * 2.2;
      const windPush = this.currentWind * 0.65;
      t.vx += (spring + windPush) * dt;
      t.vx *= Math.pow(0.28, dt);
      t.x += t.vx * dt;

      const bobY = t.y + Math.sin(this.time * 2.8 + t.phase) * 7;

      // Collect check
      if (Math.hypot(px - t.x, py - bobY) <= 26) {
        t.collected = true;
      }
    }
  }

  render(ctx) {
    // Wind streaks appear stronger during gusts
    const gustIntensity = Math.min(1, Math.abs(this.currentWind) / 110);
    ctx.strokeStyle = `rgba(255, 244, 224, ${0.08 + gustIntensity * 0.24})`;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const st of this.streaks) {
      const dir = this.currentWind >= 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x + st.len * dir * (0.5 + gustIntensity * 0.7), st.y + Math.sin(this.time * 3 + st.x * 0.02) * 3);
      ctx.stroke();
    }

    // Lightweight floating sky tokens
    for (const t of this.tokens) {
      if (t.collected) continue;
      const bobY = t.y + Math.sin(this.time * 2.8 + t.phase) * 7;

      // Glow
      const grad = ctx.createRadialGradient(t.x, bobY, 2, t.x, bobY, 16);
      grad.addColorStop(0, 'rgba(255, 232, 148, 0.85)');
      grad.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(t.x, bobY, 16, 0, Math.PI * 2);
      ctx.fill();

      // Core orb
      ctx.fillStyle = '#fff0b3';
      ctx.beginPath();
      ctx.arc(t.x, bobY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d99a45';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}
