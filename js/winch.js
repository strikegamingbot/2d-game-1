/**
 * Interactive Winch Assembly & Catenary Cable Mechanics
 * Brass winch reels mounted on the dock that connect via sagging or taut
 * cables to paired anchor pylons / bolometer sensors.
 */
class WinchAssembly {
  constructor(id, x, y, anchorX, anchorY, label, options = {}) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.label = label;

    this.connected = false;
    this.tension = 0; // 0 = slack catenary, 1 = taut cable
    this.gearAngle = 0;
    this.pulse = 0;
    this.hitRadius = 22;
    this.time = 0;

    // Advanced snapping cable options
    this.breakable = Boolean(options.breakable);
    this.overloadTime = options.overloadTime || 6.5; // seconds before snap when locked
    this.overload = 0; // 0..1
    this.snapped = false;
    this.sparks = [];
  }

  toggle() {
    this.connected = !this.connected;
    this.snapped = false;
    this.overload = 0;
    this.pulse = 1;
  }

  _spawnSnapSparks() {
    const midX = (this.x + this.anchorX) / 2;
    const midY = (this.y + this.anchorY) / 2;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 140;
      this.sparks.push({
        x: midX,
        y: midY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  update(dt) {
    this.time += dt;

    const targetTension = this.connected ? 1 : 0;
    this.tension += (targetTension - this.tension) * Math.min(1, 5 * dt);

    if (this.connected) {
      this.gearAngle += (2.4 + this.overload * 5) * dt;
      if (this.breakable) {
        this.overload += dt / this.overloadTime;
        if (this.overload >= 1) {
          this.connected = false;
          this.overload = 0;
          this.snapped = true;
          this.pulse = 1;
          this._spawnSnapSparks();
        }
      }
    } else {
      this.overload = Math.max(0, this.overload - dt * 0.8);
      this.gearAngle += 0.25 * Math.sin(this.time * 1.2) * dt;
    }

    if (this.pulse > 0) {
      this.pulse = Math.max(0, this.pulse - dt * 1.8);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 320 * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
  }

  render(ctx) {
    // Draw cable between winch reel and anchor
    const midX = (this.x + this.anchorX) / 2;
    const midY = (this.y + this.anchorY) / 2;
    const windSway = Math.sin(this.time * 1.8 + this.x * 0.01) * (1 - this.tension) * 8;
    const sag = (1 - this.tension) * 46;

    // Cable shadow
    ctx.strokeStyle = 'rgba(20, 14, 24, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + 3);
    ctx.quadraticCurveTo(midX + windSway, midY + sag + 3, this.anchorX, this.anchorY + 3);
    ctx.stroke();

    // Main brass/energy cable (turns amber/red when overloading)
    const isWarning = this.connected && this.breakable && this.overload > 0.5;
    ctx.strokeStyle = isWarning
      ? '#ff6b57'
      : this.connected
        ? '#7ef7e8'
        : this.snapped
          ? '#d94c4c'
          : '#8c6d53';
    ctx.lineWidth = this.connected ? 3 : 2.5;
    const jitter = isWarning ? (Math.random() - 0.5) * 4 : 0;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.quadraticCurveTo(midX + windSway + jitter, midY + sag + jitter, this.anchorX, this.anchorY);
    ctx.stroke();

    // Animated signal pulse traveling along taut cable
    if (this.connected) {
      const t = (this.time * 0.9) % 1;
      const px = (1 - t) * (1 - t) * this.x + 2 * (1 - t) * t * (midX + windSway) + t * t * this.anchorX;
      const py = (1 - t) * (1 - t) * this.y + 2 * (1 - t) * t * (midY + sag) + t * t * this.anchorY;
      ctx.fillStyle = '#d4fff8';
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden mounting frame
    ctx.fillStyle = '#4a3023';
    ctx.fillRect(this.x - 16, this.y - 4, 6, 24);
    ctx.fillRect(this.x + 10, this.y - 4, 6, 24);
    ctx.fillRect(this.x - 20, this.y + 16, 40, 5);

    // Toggle pulse ring
    if (this.pulse > 0) {
      const r = 16 + (1 - this.pulse) * 32;
      ctx.strokeStyle = `rgba(126, 247, 232, ${this.pulse * 0.85})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rotating brass winch gear
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.gearAngle);
    ctx.fillStyle = this.connected ? '#e6c873' : '#b88f52';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38261c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = '#38261c';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -9, Math.sin(a) * -9);
      ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
      ctx.stroke();
    }
    ctx.restore();

    // Center rivet
    ctx.fillStyle = this.connected ? '#8af7ea' : '#2e221e';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Status label
    ctx.fillStyle = this.snapped
      ? 'rgba(255, 110, 96, 0.95)'
      : this.connected
        ? 'rgba(138, 247, 234, 0.92)'
        : 'rgba(255, 224, 170, 0.72)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const stateText = this.snapped ? 'SNAPPED' : this.connected ? 'LOCKED' : 'SLACK';
    ctx.fillText(`${this.label} [${stateText}]`, this.x, this.y - 16);

    // Tension overload bar for breakable cables
    if (this.breakable && this.connected) {
      const barW = 42;
      const bx = this.x - barW / 2;
      const by = this.y - 31;
      ctx.fillStyle = 'rgba(20, 14, 24, 0.7)';
      ctx.fillRect(bx, by, barW, 4);
      ctx.fillStyle = this.overload > 0.6 ? '#ff5f56' : '#f2c46d';
      ctx.fillRect(bx, by, barW * this.overload, 4);
    }

    // Snap spark particles
    for (const sp of this.sparks) {
      const a = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = `rgba(255, 210, 120, ${a})`;
      ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
    }
  }
}
