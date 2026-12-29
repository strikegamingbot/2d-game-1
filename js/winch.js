/**
 * Interactive Winch Assembly & Catenary Cable Mechanics
 * Brass winch reels mounted on the dock that connect via sagging or taut
 * cables to paired anchor pylons / bolometer sensors.
 */
class WinchAssembly {
  constructor(id, x, y, anchorX, anchorY, label) {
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
  }

  toggle() {
    this.connected = !this.connected;
    this.pulse = 1;
  }

  update(dt) {
    this.time += dt;

    const targetTension = this.connected ? 1 : 0;
    this.tension += (targetTension - this.tension) * Math.min(1, 5 * dt);

    if (this.connected) {
      this.gearAngle += 2.4 * dt;
    } else {
      this.gearAngle += 0.25 * Math.sin(this.time * 1.2) * dt;
    }

    if (this.pulse > 0) {
      this.pulse = Math.max(0, this.pulse - dt * 1.8);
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

    // Main brass/energy cable
    ctx.strokeStyle = this.connected ? '#7ef7e8' : '#8c6d53';
    ctx.lineWidth = this.connected ? 3 : 2.5;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.quadraticCurveTo(midX + windSway, midY + sag, this.anchorX, this.anchorY);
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
    ctx.fillStyle = this.connected ? 'rgba(138, 247, 234, 0.92)' : 'rgba(255, 224, 170, 0.72)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${this.label} [${this.connected ? 'LOCKED' : 'SLACK'}]`, this.x, this.y - 16);
  }
}
