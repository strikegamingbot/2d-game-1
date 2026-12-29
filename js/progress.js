/**
 * Checkpoints, Level Transitions & Persistent Progress Tracking
 */
class ProgressTracker {
  constructor() {
    this.storageKey = 'sky_whale_progress_v1';
    this.data = this._load();

    const deckY = 540 - 102;
    this.checkpoints = [
      { id: 'cp-1', x: 690, y: deckY, reached: false },
      { id: 'cp-2', x: 1180, y: deckY, reached: false },
    ];
    this.lastRespawn = { x: 360, y: 360 };
    this.transitionAlpha = 0;
  }

  _load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) return JSON.parse(raw);
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
    return { level1Complete: false, level2Complete: false, bestTokens: 0 };
  }

  _save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch (_) {
      // Ignore storage errors
    }
  }

  resetCheckpoints() {
    for (const cp of this.checkpoints) {
      cp.reached = false;
    }
    this.lastRespawn = { x: 360, y: 360 };
  }

  recordCompletion(levelIndex, tokens) {
    if (levelIndex === 1) this.data.level1Complete = true;
    if (levelIndex === 2) this.data.level2Complete = true;
    if (tokens > this.data.bestTokens) this.data.bestTokens = tokens;
    this._save();
  }

  triggerTransition() {
    this.transitionAlpha = 1;
  }

  update(dt, player, hud, sound) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h;

    for (const cp of this.checkpoints) {
      if (!cp.reached && Math.abs(px - cp.x) < 28 && Math.abs(py - cp.y) < 60) {
        cp.reached = true;
        this.lastRespawn = { x: cp.x - player.w / 2, y: cp.y - player.h - 4 };
        if (hud) hud.notify('Checkpoint Saved', '#7ef7e8', 2.0);
        if (sound) sound.playSensorActivate();
      }
    }

    if (this.transitionAlpha > 0) {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.4);
    }
  }

  renderWorld(ctx) {
    for (const cp of this.checkpoints) {
      // Flag pole
      ctx.strokeStyle = '#3b2824';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(cp.x, cp.y - 46);
      ctx.stroke();

      // Glowing lantern / pennant
      ctx.fillStyle = cp.reached ? '#7ef7e8' : '#b88f52';
      ctx.beginPath();
      ctx.moveTo(cp.x + 2, cp.y - 46);
      ctx.lineTo(cp.x + 24, cp.y - 38);
      ctx.lineTo(cp.x + 2, cp.y - 30);
      ctx.closePath();
      ctx.fill();

      if (cp.reached) {
        const g = ctx.createRadialGradient(cp.x + 6, cp.y - 38, 2, cp.x + 6, cp.y - 38, 22);
        g.addColorStop(0, 'rgba(126, 247, 232, 0.55)');
        g.addColorStop(1, 'rgba(126, 247, 232, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cp.x + 6, cp.y - 38, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  renderTransition(ctx, width, height) {
    if (this.transitionAlpha <= 0) return;
    ctx.fillStyle = `rgba(12, 16, 32, ${this.transitionAlpha})`;
    ctx.fillRect(0, 0, width, height);
  }
}
