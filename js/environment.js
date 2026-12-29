/**
 * Sky Whale Cloud Dock Environment
 * Layered 2D atmospheric backdrop: twilight sky, parallax clouds,
 * drifting sky-whale with cloud plume, and a wooden cloud dock with lanterns.
 */
class SkyWhaleDockEnvironment {
  constructor(width, height, config) {
    this.width = width;
    this.height = height;
    this.config = config;
    this.time = 0;

    this.stars = this._createStars(config.STAR_COUNT);
    this.farClouds = this._createCloudLayer(7, 0.22, 0.34, 90, 170, 0.32);
    this.midClouds = this._createCloudLayer(6, 0.46, 0.62, 110, 210, 0.55);
    this.motes = this._createMotes(config.MOTE_COUNT);

    this.whale = {
      x: width * 0.62,
      y: height * 0.36,
      scale: 1.0,
      plume: [],
      plumeTimer: 0,
    };

    // Single source of truth for solid dock colliders
    const deckY = this.height - 102;
    this.colliders = [
      { id: 'dock', x: 0, y: deckY, w: this.width * 0.86, h: 20 },
      { id: 'crate-left', x: 186, y: deckY - 28, w: 28, h: 28 },
      { id: 'crate-right', x: 216, y: deckY - 24, w: 24, h: 24 },
      { id: 'crate-top', x: 196, y: deckY - 50, w: 22, h: 22 },
      { id: 'crate-far-1', x: 1020, y: deckY - 26, w: 26, h: 26 },
      { id: 'crate-far-2', x: 1048, y: deckY - 22, w: 22, h: 22 },
    ];

    // Interactive bolometer sensor nodes placed around the cloud dock
    this.sensors = [
      { id: 'tower-beacon', x: 112, y: deckY - 140, active: false, pulse: 0, scanTimer: 0, scanRadius: 0, scanRange: 210, label: 'THERM-A1' },
      { id: 'dock-mid', x: 580, y: deckY - 110, active: false, pulse: 0, scanTimer: 0, scanRadius: 0, scanRange: 220, label: 'BARO-B2' },
      { id: 'dock-east', x: 1060, y: deckY - 132, active: false, pulse: 0, scanTimer: 0, scanRadius: 0, scanRange: 220, label: 'BOLT-C3' },
      { id: 'dock-far', x: 1470, y: deckY - 118, active: false, pulse: 0, scanTimer: 0, scanRadius: 0, scanRange: 230, label: 'FLUX-D4' },
    ];

    // Hidden heat sources revealed by radiant bolometer sensor waves
    this.heatSources = [
      { id: 'heat-vent', x: 175, y: deckY - 10, discovered: false, revealAlpha: 0, temp: '312K', label: 'THERMAL VENT' },
      { id: 'heat-hearth', x: 650, y: deckY - 16, discovered: false, revealAlpha: 0, temp: '348K', label: 'EMBER CRATE' },
      { id: 'heat-barnacle', x: 1125, y: deckY + 26, discovered: false, revealAlpha: 0, temp: '326K', label: 'SKY BARNACLE' },
      { id: 'heat-core', x: 1545, y: deckY - 22, discovered: false, revealAlpha: 0, temp: '389K', label: 'DRIFT CORE' },
    ];

    // Interactive winch assemblies connected to dock anchors/sensors
    this.winches = [
      new WinchAssembly('winch-west', 460, deckY - 21, 580, deckY - 110, 'WINCH-W1'),
      new WinchAssembly('winch-east', 1280, deckY - 21, 1470, deckY - 118, 'WINCH-E2'),
    ];
  }

  getColliders() {
    return this.colliders;
  }

  getSensors() {
    return this.sensors;
  }

  getHeatSources() {
    return this.heatSources;
  }

  getWinches() {
    return this.winches;
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.height * 0.45),
        radius: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.6,
      });
    }
    return stars;
  }

  _createCloudLayer(count, minYRatio, maxYRatio, minW, maxW, speedFactor) {
    const clouds = [];
    for (let i = 0; i < count; i++) {
      const w = minW + Math.random() * (maxW - minW);
      clouds.push({
        x: Math.random() * (this.width + 240) - 120,
        y: this.height * (minYRatio + Math.random() * (maxYRatio - minYRatio)),
        w,
        h: w * (0.28 + Math.random() * 0.14),
        speed: this.config.WIND_SPEED * speedFactor * (0.7 + Math.random() * 0.6),
        puffs: 3 + Math.floor(Math.random() * 3),
      });
    }
    return clouds;
  }

  _createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1 + Math.random() * 2.2,
        speedX: 8 + Math.random() * 18,
        speedY: -4 - Math.random() * 8,
        alpha: 0.18 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return motes;
  }

  update(dt) {
    this.time += dt;

    // Drift parallax clouds
    for (const cloud of this.farClouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.w > this.width) cloud.x = -cloud.w;
    }
    for (const cloud of this.midClouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.w > this.width) cloud.x = -cloud.w;
    }

    // Drift sky whale slowly across the horizon
    this.whale.x -= this.config.WHALE_SPEED * dt;
    if (this.whale.x < -260) {
      this.whale.x = this.width + 220;
    }
    const whaleBob = Math.sin(this.time * 0.65) * 14;
    const currentWhaleY = this.whale.y + whaleBob;

    // Spawn soft blowhole mist plume
    this.whale.plumeTimer += dt;
    if (this.whale.plumeTimer > 0.28) {
      this.whale.plumeTimer = 0;
      this.whale.plume.push({
        x: this.whale.x - 42,
        y: currentWhaleY - 24,
        r: 6 + Math.random() * 5,
        alpha: 0.55,
        vx: -12 - Math.random() * 8,
        vy: -16 - Math.random() * 10,
      });
    }
    for (let i = this.whale.plume.length - 1; i >= 0; i--) {
      const p = this.whale.plume[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 9 * dt;
      p.alpha -= 0.24 * dt;
      if (p.alpha <= 0) this.whale.plume.splice(i, 1);
    }

    // Drift floating atmospheric motes
    for (const m of this.motes) {
      m.x += m.speedX * dt;
      m.y += (m.speedY + Math.sin(this.time + m.phase) * 4) * dt;
      if (m.x > this.width + 10) m.x = -10;
      if (m.y < -10) m.y = this.height + 10;
    }

    // Update radiant sensor scan waves & detect hidden heat sources
    for (const s of this.sensors) {
      if (!s.active) continue;
      s.scanTimer += dt;
      if (s.scanTimer >= 2.2) {
        s.scanTimer = 0;
        s.scanRadius = 10;
      }
      if (s.scanRadius > 0) {
        s.scanRadius += 155 * dt;
        // Check if wave reaches any hidden heat source
        for (const h of this.heatSources) {
          if (h.discovered) continue;
          const dist = Math.hypot(h.x - s.x, h.y - s.y);
          if (dist <= s.scanRadius && dist <= s.scanRange) {
            h.discovered = true;
          }
        }
        if (s.scanRadius >= s.scanRange) {
          s.scanRadius = 0;
        }
      }
    }

    // Smoothly fade in discovered heat sources
    for (const h of this.heatSources) {
      if (h.discovered && h.revealAlpha < 1) {
        h.revealAlpha = Math.min(1, h.revealAlpha + dt * 1.4);
      }
    }

    // Update interactive winch assemblies & cables
    for (const w of this.winches) {
      w.update(dt);
    }
  }

  renderBackground(ctx, camera) {
    this._drawSky(ctx);
    this._drawStars(ctx);
    this._drawSunMoon(ctx);

    ctx.save();
    ctx.translate(-Math.round(camera.x * 0.15), 0);
    this._drawCloudLayer(ctx, this.farClouds, 'rgba(218, 200, 232, 0.22)', 'rgba(130, 118, 168, 0.16)');
    ctx.restore();

    ctx.save();
    ctx.translate(-Math.round(camera.x * 0.28), 0);
    this._drawSkyWhale(ctx);
    ctx.restore();

    ctx.save();
    ctx.translate(-Math.round(camera.x * 0.42), 0);
    this._drawCloudLayer(ctx, this.midClouds, 'rgba(245, 224, 212, 0.36)', 'rgba(165, 134, 158, 0.24)');
    ctx.restore();
  }

  renderWorld(ctx) {
    this._drawDockCloudBase(ctx);
    this._drawWoodenDock(ctx);
    this._drawMooringTower(ctx);
    this._drawLanternPosts(ctx);
    this._drawDockProps(ctx);
    for (const w of this.winches) {
      w.render(ctx);
    }
    this._drawHeatSources(ctx);
    this._drawSensors(ctx);
    this._drawMotes(ctx);
  }

  _drawHeatSources(ctx) {
    for (const h of this.heatSources) {
      if (h.revealAlpha <= 0) continue;

      const shimmer = 0.78 + 0.22 * Math.sin(this.time * 4.5 + h.x * 0.05);
      const alpha = h.revealAlpha * shimmer;

      ctx.save();
      // Infrared thermal glow halo
      const grad = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, 34);
      grad.addColorStop(0, `rgba(255, 118, 64, ${0.85 * alpha})`);
      grad.addColorStop(0.45, `rgba(255, 68, 92, ${0.38 * alpha})`);
      grad.addColorStop(1, 'rgba(255, 48, 80, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 34, 0, Math.PI * 2);
      ctx.fill();

      // Core diamond marker
      ctx.fillStyle = `rgba(255, 224, 150, ${h.revealAlpha})`;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y - 7);
      ctx.lineTo(h.x + 7, h.y);
      ctx.lineTo(h.x, h.y + 7);
      ctx.lineTo(h.x - 7, h.y);
      ctx.closePath();
      ctx.fill();

      // Subtle thermal readout label
      ctx.fillStyle = `rgba(255, 200, 150, ${0.95 * h.revealAlpha})`;
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${h.label} (${h.temp})`, h.x, h.y - 12);
      ctx.restore();
    }
  }

  _drawSensors(ctx) {
    for (const s of this.sensors) {
      const glowPulse = 0.65 + 0.35 * Math.sin(this.time * (s.active ? 5 : 2));
      const color = s.active ? '98, 240, 224' : '255, 198, 110';

      // Sensor pedestal/bracket for floating nodes (skip tower beacon which has its own housing)
      if (s.id !== 'tower-beacon') {
        const deckY = this.height - 102;
        ctx.strokeStyle = 'rgba(72, 58, 64, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, deckY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      // Expanding activation pulse ring
      if (s.pulse > 0) {
        const ringR = 16 + (1 - s.pulse) * 44;
        ctx.strokeStyle = `rgba(98, 240, 224, ${s.pulse * 0.85})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Radiant thermal scan wave when active
      if (s.active && s.scanRadius > 0) {
        const waveAlpha = Math.max(0, 1 - s.scanRadius / s.scanRange) * 0.45;
        ctx.strokeStyle = `rgba(110, 245, 225, ${waveAlpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.scanRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Halo
      const halo = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.active ? 32 : 22);
      halo.addColorStop(0, `rgba(${color}, ${0.8 * glowPulse})`);
      halo.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.active ? 32 : 22, 0, Math.PI * 2);
      ctx.fill();

      // Brass ring & crystal core
      ctx.fillStyle = s.active ? '#8af7ea' : '#ffe2a6';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b2c26';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Small label when active
      if (s.active) {
        ctx.fillStyle = 'rgba(170, 252, 242, 0.92)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${s.label} ONLINE`, s.x, s.y - 14);
      }
    }
  }

  render(ctx) {
    this._drawSky(ctx);
    this._drawStars(ctx);
    this._drawSunMoon(ctx);
    this._drawCloudLayer(ctx, this.farClouds, 'rgba(218, 200, 232, 0.22)', 'rgba(130, 118, 168, 0.16)');
    this._drawSkyWhale(ctx);
    this._drawCloudLayer(ctx, this.midClouds, 'rgba(245, 224, 212, 0.36)', 'rgba(165, 134, 158, 0.24)');
    this.renderWorld(ctx);
  }

  _drawSky(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0.0, '#131b3a');
    grad.addColorStop(0.38, '#2b3a67');
    grad.addColorStop(0.68, '#7b5b7a');
    grad.addColorStop(0.88, '#d98c7a');
    grad.addColorStop(1.0, '#f4c29f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _drawStars(ctx) {
    for (const s of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(this.time * s.speed + s.phase);
      ctx.fillStyle = `rgba(255, 248, 232, ${twinkle * 0.8})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawSunMoon(ctx) {
    const cx = this.width * 0.78;
    const cy = this.height * 0.24;

    // Outer atmospheric halo
    const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 140);
    halo.addColorStop(0, 'rgba(255, 236, 198, 0.45)');
    halo.addColorStop(0.45, 'rgba(255, 200, 155, 0.16)');
    halo.addColorStop(1, 'rgba(255, 190, 150, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 140, 0, Math.PI * 2);
    ctx.fill();

    // Disc
    ctx.fillStyle = '#fff2d6';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawCloudLayer(ctx, clouds, topColor, bottomColor) {
    for (const c of clouds) {
      // Soft underside
      ctx.fillStyle = bottomColor;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + c.h * 0.22, c.w * 0.52, c.h * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Puffs
      ctx.fillStyle = topColor;
      for (let i = 0; i < c.puffs; i++) {
        const t = c.puffs === 1 ? 0 : i / (c.puffs - 1) - 0.5;
        const px = c.x + t * c.w * 0.65;
        const py = c.y - Math.abs(t) * -c.h * 0.15 - (1 - Math.abs(t)) * c.h * 0.22;
        const rx = c.w * (0.24 + (1 - Math.abs(t)) * 0.12);
        const ry = c.h * (0.36 + (1 - Math.abs(t)) * 0.18);
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawSkyWhale(ctx) {
    const x = this.whale.x;
    const y = this.whale.y + Math.sin(this.time * 0.65) * 14;
    const tailWag = Math.sin(this.time * 1.4) * 12;

    // Draw blowhole mist plume behind head
    for (const p of this.whale.plume) {
      ctx.fillStyle = `rgba(255, 240, 230, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(x, y);

    // Body silhouette (sky whale)
    const bodyGrad = ctx.createLinearGradient(0, -34, 0, 38);
    bodyGrad.addColorStop(0, '#3a4a78');
    bodyGrad.addColorStop(0.55, '#596a94');
    bodyGrad.addColorStop(1, '#c8b2c4');
    ctx.fillStyle = bodyGrad;

    ctx.beginPath();
    ctx.moveTo(-108, 6);
    ctx.bezierCurveTo(-92, -32, -20, -44, 52, -16);
    ctx.bezierCurveTo(88, -2, 118, 8, 138, -2 + tailWag * 0.4);
    ctx.bezierCurveTo(118, 16, 86, 20, 48, 22);
    ctx.bezierCurveTo(-16, 36, -82, 34, -108, 6);
    ctx.closePath();
    ctx.fill();

    // Tail fluke
    ctx.beginPath();
    ctx.moveTo(132, -2 + tailWag * 0.4);
    ctx.quadraticCurveTo(162, -24 + tailWag, 174, -14 + tailWag);
    ctx.quadraticCurveTo(154, 4 + tailWag * 0.7, 170, 20 + tailWag);
    ctx.quadraticCurveTo(150, 20 + tailWag * 0.5, 132, 8 + tailWag * 0.4);
    ctx.closePath();
    ctx.fill();

    // Belly ridges
    ctx.strokeStyle = 'rgba(255, 236, 220, 0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-78 + i * 8, 18 + i * 3);
      ctx.quadraticCurveTo(-20, 28 + i * 3, 30 - i * 8, 18 + i * 2);
      ctx.stroke();
    }

    // Soft pectoral fin
    ctx.fillStyle = '#475782';
    ctx.beginPath();
    ctx.moveTo(-18, 16);
    ctx.quadraticCurveTo(-6, 52, 26, 46);
    ctx.quadraticCurveTo(16, 24, 6, 16);
    ctx.closePath();
    ctx.fill();

    // Bioluminescent sky markings
    ctx.fillStyle = 'rgba(180, 240, 255, 0.55)';
    const spots = [
      [-64, -4, 2.5],
      [-40, -10, 2.2],
      [-12, -12, 2.0],
      [16, -6, 1.8],
      [42, 0, 1.6],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle eye
    ctx.fillStyle = '#fff5e6';
    ctx.beginPath();
    ctx.arc(-74, 4, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawDockCloudBase(ctx) {
    const baseY = this.height - 62;
    const puffs = [
      { x: 60, y: baseY + 18, rx: 120, ry: 52 },
      { x: 200, y: baseY + 26, rx: 130, ry: 56 },
      { x: 350, y: baseY + 22, rx: 125, ry: 50 },
      { x: 510, y: baseY + 30, rx: 140, ry: 54 },
      { x: 680, y: baseY + 24, rx: 135, ry: 52 },
      { x: 860, y: baseY + 16, rx: 150, ry: 58 },
      { x: 1050, y: baseY + 24, rx: 155, ry: 56 },
      { x: 1240, y: baseY + 20, rx: 145, ry: 52 },
      { x: 1430, y: baseY + 28, rx: 150, ry: 56 },
      { x: 1620, y: baseY + 22, rx: 145, ry: 54 },
      { x: 1810, y: baseY + 18, rx: 160, ry: 58 },
    ];

    // Underside shadow bank
    ctx.fillStyle = 'rgba(72, 54, 88, 0.72)';
    for (const p of puffs) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 18, p.rx * 1.04, p.ry * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sunlit cloud cushion
    const cloudGrad = ctx.createLinearGradient(0, baseY - 30, 0, this.height);
    cloudGrad.addColorStop(0, '#f6e1d3');
    cloudGrad.addColorStop(0.55, '#c9a6b5');
    cloudGrad.addColorStop(1, '#755c7e');
    ctx.fillStyle = cloudGrad;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawWoodenDock(ctx) {
    const deckY = this.height - 102;
    const deckStartX = 0;
    const deckEndX = this.width * 0.86;
    const deckHeight = 20;

    // Support pilings going into the cloud cushion
    ctx.fillStyle = '#3b2824';
    const pilingPositions = [90, 230, 380, 530, 680, 860, 1040, 1220, 1400, 1560];
    for (const px of pilingPositions) {
      ctx.fillRect(px - 8, deckY + deckHeight - 2, 16, 66);
      // Rope wrap
      ctx.fillStyle = '#a8845d';
      ctx.fillRect(px - 9, deckY + 24, 18, 5);
      ctx.fillRect(px - 9, deckY + 32, 18, 4);
      ctx.fillStyle = '#3b2824';
    }

    // Hanging mooring chain at dock edge
    const edgeX = deckEndX - 18;
    ctx.strokeStyle = '#3e3942';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const sway = Math.sin(this.time * 1.1) * 5;
    ctx.moveTo(edgeX, deckY + deckHeight);
    ctx.quadraticCurveTo(edgeX + sway, deckY + 58, edgeX + sway * 1.4, deckY + 92);
    ctx.stroke();

    // Crossbeam shadow
    ctx.fillStyle = '#2d1e1b';
    ctx.fillRect(deckStartX, deckY + 12, deckEndX, 12);

    // Main wooden planks
    const plankGrad = ctx.createLinearGradient(0, deckY, 0, deckY + deckHeight);
    plankGrad.addColorStop(0, '#8f6246');
    plankGrad.addColorStop(0.5, '#6d4834');
    plankGrad.addColorStop(1, '#4a3023');
    ctx.fillStyle = plankGrad;
    ctx.fillRect(deckStartX, deckY, deckEndX, deckHeight);

    // Individual plank grooves
    ctx.strokeStyle = 'rgba(32, 18, 14, 0.55)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < deckEndX; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, deckY);
      ctx.lineTo(x, deckY + deckHeight);
      ctx.stroke();
    }

    // Top warm rim highlight from twilight sky
    ctx.fillStyle = 'rgba(255, 214, 170, 0.35)';
    ctx.fillRect(deckStartX, deckY, deckEndX, 2);
  }

  _drawMooringTower(ctx) {
    const deckY = this.height - 102;
    const baseX = 112;

    // Tower body
    ctx.fillStyle = '#4e352b';
    ctx.beginPath();
    ctx.moveTo(baseX - 36, deckY);
    ctx.lineTo(baseX - 24, deckY - 128);
    ctx.lineTo(baseX + 24, deckY - 128);
    ctx.lineTo(baseX + 36, deckY);
    ctx.closePath();
    ctx.fill();

    // Horizontal timber bands
    ctx.fillStyle = '#36231d';
    ctx.fillRect(baseX - 31, deckY - 46, 62, 7);
    ctx.fillRect(baseX - 27, deckY - 92, 54, 7);

    // Lantern housing roof
    ctx.fillStyle = '#2c222a';
    ctx.beginPath();
    ctx.moveTo(baseX - 34, deckY - 152);
    ctx.lineTo(baseX, deckY - 180);
    ctx.lineTo(baseX + 34, deckY - 152);
    ctx.closePath();
    ctx.fill();

    // Glowing beacon chamber
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 2.2);
    const beaconX = baseX;
    const beaconY = deckY - 140;

    // Rotating light beam
    const beamAngle = Math.sin(this.time * 0.55) * 0.18;
    ctx.save();
    ctx.translate(beaconX, beaconY);
    ctx.rotate(beamAngle);
    const beamGrad = ctx.createLinearGradient(0, 0, 260, 0);
    beamGrad.addColorStop(0, `rgba(255, 224, 150, ${0.26 * pulse})`);
    beamGrad.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(280, -68);
    ctx.lineTo(280, 68);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Beacon glow
    const glow = ctx.createRadialGradient(beaconX, beaconY, 4, beaconX, beaconY, 54);
    glow.addColorStop(0, `rgba(255, 238, 178, ${0.95 * pulse})`);
    glow.addColorStop(0.4, `rgba(255, 188, 102, ${0.35 * pulse})`);
    glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(beaconX, beaconY, 54, 0, Math.PI * 2);
    ctx.fill();

    // Window frame
    ctx.fillStyle = '#fff0c4';
    ctx.fillRect(beaconX - 14, beaconY - 12, 28, 24);
    ctx.strokeStyle = '#30201c';
    ctx.lineWidth = 3;
    ctx.strokeRect(beaconX - 14, beaconY - 12, 28, 24);
  }

  _drawLanternPosts(ctx) {
    const deckY = this.height - 102;
    const posts = [310, 510, 700, 920, 1140, 1360, 1560];

    for (let i = 0; i < posts.length; i++) {
      const px = posts[i];
      const topY = deckY - 76;

      // Wooden post & arm
      ctx.strokeStyle = '#3e2922';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(px, deckY);
      ctx.lineTo(px, topY);
      ctx.lineTo(px + 20, topY);
      ctx.stroke();

      // Swaying lantern
      const sway = Math.sin(this.time * 1.6 + i * 1.4) * 3.5;
      const lx = px + 20 + sway;
      const ly = topY + 18;

      ctx.strokeStyle = '#2b1f1c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 20, topY);
      ctx.lineTo(lx, ly - 6);
      ctx.stroke();

      // Warm halo
      const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 30);
      halo.addColorStop(0, 'rgba(255, 224, 148, 0.72)');
      halo.addColorStop(0.5, 'rgba(255, 168, 92, 0.22)');
      halo.addColorStop(1, 'rgba(255, 160, 80, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, 30, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      ctx.fillStyle = '#ffe5a3';
      ctx.fillRect(lx - 4, ly - 6, 8, 11);
      ctx.fillStyle = '#2c201d';
      ctx.fillRect(lx - 6, ly - 8, 12, 3);
      ctx.fillRect(lx - 5, ly + 5, 10, 2);
    }
  }

  _drawDockProps(ctx) {
    const deckY = this.height - 102;

    // Stacked cargo crates near the tower
    const drawCrate = (x, y, size) => {
      ctx.fillStyle = '#7c5338';
      ctx.fillRect(x, y - size, size, size);
      ctx.strokeStyle = '#3f281c';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y - size, size, size);
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size, y);
      ctx.moveTo(x + size, y - size);
      ctx.lineTo(x, y);
      ctx.stroke();
    };

    drawCrate(186, deckY, 28);
    drawCrate(216, deckY, 24);
    drawCrate(196, deckY - 28, 22);
    drawCrate(1020, deckY, 26);
    drawCrate(1048, deckY, 22);

    // Mooring bollards
    const bollards = [430, 640, 880, 1220, 1490];
    for (const bx of bollards) {
      ctx.fillStyle = '#34313d';
      ctx.fillRect(bx - 6, deckY - 16, 12, 16);
      ctx.fillRect(bx - 10, deckY - 18, 20, 5);
    }
  }

  _drawMotes(ctx) {
    for (const m of this.motes) {
      ctx.fillStyle = `rgba(255, 240, 210, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
