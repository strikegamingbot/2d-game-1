/**
 * Atmospheric Visual Effects
 * Adds subtle twilight darkness vignette, rolling cloud-dock fog banks,
 * mysterious light shafts, and warm dynamic player aura.
 */
class AtmosphereFX {
  constructor(viewportWidth, viewportHeight) {
    this.width = viewportWidth;
    this.height = viewportHeight;
    this.time = 0;
    this.enabled = true;

    this.fogBands = [
      { x: 0, y: viewportHeight - 92, w: 420, h: 90, speed: 14, alpha: 0.14 },
      { x: 340, y: viewportHeight - 78, w: 500, h: 86, speed: 9, alpha: 0.18 },
      { x: 720, y: viewportHeight - 100, w: 460, h: 96, speed: 18, alpha: 0.12 },
    ];
  }

  toggle() {
    this.enabled = !this.enabled;
  }

  update(dt, windVelocity = 0) {
    this.time += dt;
    const windBoost = windVelocity * 0.25;
    for (const f of this.fogBands) {
      f.x += (f.speed + windBoost) * dt;
      if (f.x - f.w > this.width) f.x = -f.w * 0.6;
      if (f.x + f.w < 0) f.x = this.width + f.w * 0.4;
    }
  }

  render(ctx, camera, player) {
    if (!this.enabled) return;

    // 1. Mysterious diagonal volumetric light shafts from upper sky
    ctx.save();
    const shaftPositions = [180, 520, 820];
    for (let i = 0; i < shaftPositions.length; i++) {
      const sx = shaftPositions[i] + Math.sin(this.time * 0.35 + i * 2) * 28;
      const grad = ctx.createLinearGradient(sx, 0, sx - 120, this.height);
      grad.addColorStop(0, 'rgba(205, 224, 255, 0.08)');
      grad.addColorStop(0.55, 'rgba(180, 210, 245, 0.035)');
      grad.addColorStop(1, 'rgba(180, 210, 245, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sx - 28, 0);
      ctx.lineTo(sx + 52, 0);
      ctx.lineTo(sx - 88, this.height);
      ctx.lineTo(sx - 188, this.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Rolling low-altitude fog banks
    for (const f of this.fogBands) {
      const grad = ctx.createRadialGradient(
        f.x,
        f.y + f.h * 0.4,
        20,
        f.x,
        f.y + f.h * 0.4,
        f.w * 0.55
      );
      grad.addColorStop(0, `rgba(220, 214, 238, ${f.alpha})`);
      grad.addColorStop(1, 'rgba(140, 130, 172, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + f.h * 0.4, f.w * 0.55, f.h * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Soft warm personal light around player (in screen space)
    const px = player.x + player.w / 2 - camera.x;
    const py = player.y + player.h * 0.45 - camera.y;
    const flicker = 0.92 + 0.08 * Math.sin(this.time * 6.5);
    const aura = ctx.createRadialGradient(px, py, 10, px, py, 115 * flicker);
    aura.addColorStop(0, 'rgba(255, 224, 158, 0.14)');
    aura.addColorStop(0.5, 'rgba(255, 190, 120, 0.05)');
    aura.addColorStop(1, 'rgba(255, 180, 110, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(px, py, 115 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // 4. Deep twilight darkness vignette framing edges
    const vig = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.width * 0.28,
      this.width / 2,
      this.height / 2,
      this.width * 0.72
    );
    vig.addColorStop(0, 'rgba(10, 12, 26, 0)');
    vig.addColorStop(1, 'rgba(8, 10, 22, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
