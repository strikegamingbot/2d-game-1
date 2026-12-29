/**
 * Polished Glassmorphic Game HUD
 * Displays level status, sensor/heat/winch/token progress meters,
 * quick-key badges, and transient player feedback toasts.
 */
class GameHUD {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.toastText = '';
    this.toastColor = '#8af7ea';
    this.toastTimer = 0;
  }

  notify(text, color = '#8af7ea', duration = 2.4) {
    this.toastText = text;
    this.toastColor = color;
    this.toastTimer = duration;
  }

  update(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }
  }

  render(ctx, data) {
    const {
      levelIndex,
      activeSensors,
      totalSensors,
      foundHeat,
      totalHeat,
      lockedWinches,
      totalWinches,
      collectedTokens,
      totalTokens,
      muted,
      fxEnabled,
    } = data;

    // 1. Top-left compact telemetry panel
    const panelX = 14;
    const panelY = 12;
    const panelW = 216;
    const panelH = 74;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 22, 46, 0.72)';
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 170, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#ffe5a3';
    ctx.font = '600 10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      levelIndex === 1 ? 'LEVEL 1 · CLOUD DOCK' : 'LEVEL 2 · MULTI-NODE RELAY',
      panelX + 10,
      panelY + 8
    );

    // Compact 2x2 progress items
    const drawStat = (x, y, label, val, max, color) => {
      ctx.fillStyle = 'rgba(218, 226, 242, 0.78)';
      ctx.font = '10px monospace';
      ctx.fillText(`${label} ${val}/${max}`, x, y);

      const barW = 92;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(x, y + 13, barW, 4);
      ctx.fillStyle = color;
      ctx.fillRect(x, y + 13, barW * (max > 0 ? val / max : 0), 4);
    };

    drawStat(panelX + 10, panelY + 26, 'SENSORS', activeSensors, totalSensors, '#7ef7e8');
    drawStat(panelX + 114, panelY + 26, 'HEAT', foundHeat, totalHeat, '#ff8e66');
    drawStat(panelX + 10, panelY + 49, 'WINCH', lockedWinches, totalWinches, '#f2c46d');
    drawStat(panelX + 114, panelY + 49, 'TOKENS', collectedTokens, totalTokens, '#fff0b3');

    // 2. Top-right quick controls pill
    const badgeW = 192;
    const badgeH = 42;
    const bx = this.width - badgeW - 14;
    const by = 12;

    ctx.fillStyle = 'rgba(15, 22, 46, 0.68)';
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeW, badgeH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 170, 0.22)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(230, 236, 250, 0.85)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `[M] ${muted ? 'MUTED' : 'AUDIO'}  [F] ${fxEnabled ? 'FX ON' : 'FX OFF'}`,
      bx + badgeW / 2,
      by + 10
    );
    ctx.fillStyle = 'rgba(195, 206, 232, 0.72)';
    ctx.fillText('[L] LEVEL   [G] EVENT   [E] WINCH', bx + badgeW / 2, by + 24);

    // 3. Transient player feedback toast
    if (this.toastTimer > 0 && this.toastText) {
      const alpha = Math.min(1, this.toastTimer * 1.4);
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(this.toastText).width + 28;
      const tx = Math.round((this.width - tw) / 2);
      const ty = this.height - 62;

      ctx.fillStyle = `rgba(15, 22, 46, ${0.85 * alpha})`;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, 28, 14);
      ctx.fill();
      ctx.strokeStyle = this.toastColor;
      ctx.globalAlpha = alpha * 0.75;
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.toastColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.toastText, this.width / 2, ty + 14);
    }

    ctx.restore();
  }
}
