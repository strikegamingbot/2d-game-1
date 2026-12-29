/**
 * Guided Beginner Level
 * Calm cloud-dock progression with 4 simple, readable puzzle objectives
 * and gentle diegetic signposts in the world.
 */
class GuidedLevel {
  constructor() {
    this.time = 0;
    this.reachedDockMid = false;
    this.complete = false;

    this.steps = [
      {
        id: 'walk',
        title: '1. Walk east across the Cloud Dock',
        hint: 'Use A / D or Arrow keys (Space to jump)',
        done: false,
      },
      {
        id: 'sensor',
        title: '2. Activate a Bolometer Sensor',
        hint: 'Aim with mouse and Left-Click to fire the Harpoon',
        done: false,
      },
      {
        id: 'winch',
        title: '3. Lock a Winch Cable Assembly',
        hint: 'Press E near a winch reel or hit it with the Harpoon',
        done: false,
      },
      {
        id: 'heat',
        title: '4. Reveal all 4 Hidden Heat Sources',
        hint: 'Follow the dock east and wake every sensor',
        done: false,
      },
    ];
  }

  update(dt, player, environment) {
    this.time += dt;

    if (player.x >= 500) {
      this.reachedDockMid = true;
    }

    const sensors = environment.getSensors();
    const activeSensors = sensors.filter((s) => s.active).length;

    const winches = environment.getWinches();
    const lockedWinches = winches.filter((w) => w.connected).length;

    const heatSources = environment.getHeatSources();
    const discoveredHeat = heatSources.filter((h) => h.discovered).length;

    this.steps[0].done = this.reachedDockMid;
    this.steps[1].done = activeSensors >= 1;
    this.steps[2].done = lockedWinches >= 1;
    this.steps[3].done = discoveredHeat === heatSources.length;

    this.complete = this.steps.every((s) => s.done);
  }

  /**
   * Draw gentle diegetic wooden signposts in world space.
   */
  renderWorldHints(ctx) {
    const deckY = 540 - 102;
    const signs = [
      { x: 405, text: 'EAST DOCK →' },
      { x: 960, text: 'CARGO & SENSORS →' },
    ];

    for (const sign of signs) {
      ctx.fillStyle = '#4a3023';
      ctx.fillRect(sign.x - 2, deckY - 40, 4, 40);

      ctx.fillStyle = '#6d4834';
      ctx.fillRect(sign.x - 42, deckY - 56, 84, 18);
      ctx.strokeStyle = '#2d1e1b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sign.x - 42, deckY - 56, 84, 18);

      ctx.fillStyle = '#ffe9c9';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sign.text, sign.x, deckY - 47);
    }
  }

  /**
   * Draw the calm top-center objective guide in screen space.
   */
  renderHUD(ctx, canvasWidth) {
    const completedCount = this.steps.filter((s) => s.done).length;
    const currentStep = this.steps.find((s) => !s.done);

    const cardW = 360;
    const cardH = 54;
    const x = Math.round((canvasWidth - cardW) / 2);
    const y = 12;

    // Soft glass backdrop
    ctx.fillStyle = 'rgba(19, 27, 58, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 8);
    ctx.fill();

    ctx.strokeStyle = this.complete
      ? 'rgba(138, 247, 234, 0.7)'
      : 'rgba(255, 224, 170, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    if (this.complete) {
      ctx.fillStyle = '#8af7ea';
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.fillText('Cloud Dock Restored! All Objectives Complete', x + cardW / 2, y + 10);
      ctx.fillStyle = 'rgba(230, 240, 255, 0.8)';
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.fillText('Enjoy the calm sky-whale dock or keep exploring.', x + cardW / 2, y + 30);
    } else if (currentStep) {
      ctx.fillStyle = '#fff2d6';
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(currentStep.title, x + cardW / 2, y + 10);
      ctx.fillStyle = 'rgba(218, 224, 240, 0.82)';
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.fillText(currentStep.hint, x + cardW / 2, y + 29);
    }

    // Progress dots inside bottom edge
    const progress = completedCount / this.steps.length;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x + 14, y + cardH - 6, cardW - 28, 3);
    ctx.fillStyle = this.complete ? '#8af7ea' : '#f2c46d';
    ctx.fillRect(x + 14, y + cardH - 6, (cardW - 28) * progress, 3);
  }
}
