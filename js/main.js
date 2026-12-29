(() => {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) {
    console.error('Game canvas element (#gameCanvas) not found.');
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    console.error('Unable to initialize 2D rendering context.');
    return;
  }

  // Apply canvas dimensions from configuration
  canvas.width = GAME_CONFIG.CANVAS.WIDTH;
  canvas.height = GAME_CONFIG.CANVAS.HEIGHT;

  // Set page title from configuration
  document.title = GAME_CONFIG.TITLE;

  const environment = new SkyWhaleDockEnvironment(
    GAME_CONFIG.WORLD.WIDTH,
    GAME_CONFIG.WORLD.HEIGHT,
    GAME_CONFIG.ENVIRONMENT
  );

  const player = new Player(
    GAME_CONFIG.PLAYER,
    GAME_CONFIG.WORLD.WIDTH,
    GAME_CONFIG.WORLD.HEIGHT
  );

  const camera = new Camera(
    GAME_CONFIG.CANVAS.WIDTH,
    GAME_CONFIG.CANVAS.HEIGHT,
    GAME_CONFIG.WORLD.WIDTH,
    GAME_CONFIG.WORLD.HEIGHT,
    GAME_CONFIG.CAMERA
  );
  camera.snapTo(player);

  const input = new InputHandler(canvas);
  const harpoon = new WinchHarpoon(GAME_CONFIG.HARPOON);
  const level = new GuidedLevel();
  const wind = new WindSystem(GAME_CONFIG.WORLD.WIDTH, GAME_CONFIG.WORLD.HEIGHT);
  const atmosphere = new AtmosphereFX(GAME_CONFIG.CANVAS.WIDTH, GAME_CONFIG.CANVAS.HEIGHT);
  const sound = new SoundEngine();
  const mysteryEvents = new MysteryEvents(GAME_CONFIG.CANVAS.WIDTH, GAME_CONFIG.CANVAS.HEIGHT);

  const gameState = {
    lastTimestamp: 0,
    elapsedTime: 0,
    fps: 0,
  };

  let currentLevelIndex = 1; // 1 = Calm Guided Dock, 2 = Advanced Multi-Node Relay

  function configureLevel(levelNum) {
    currentLevelIndex = levelNum;
    const deckY = GAME_CONFIG.WORLD.HEIGHT - 102;
    if (levelNum === 2) {
      environment.winches = [
        new WinchAssembly('adv-w1', 420, deckY - 21, 580, deckY - 110, 'NODE-A', { breakable: true, overloadTime: 7.0 }),
        new WinchAssembly('adv-w2', 820, deckY - 21, 1060, deckY - 132, 'NODE-B', { breakable: true, overloadTime: 6.0 }),
        new WinchAssembly('adv-w3', 1280, deckY - 21, 1470, deckY - 118, 'NODE-C', { breakable: true, overloadTime: 7.5 }),
      ];
      for (const s of environment.getSensors()) {
        s.active = false;
        s.pulse = 0;
        s.scanRadius = 0;
      }
      for (const h of environment.getHeatSources()) {
        h.discovered = false;
        h.revealAlpha = 0;
      }
    } else {
      environment.winches = [
        new WinchAssembly('winch-west', 460, deckY - 21, 580, deckY - 110, 'WINCH-W1'),
        new WinchAssembly('winch-east', 1280, deckY - 21, 1470, deckY - 118, 'WINCH-E2'),
      ];
    }
    player.reset();
    camera.snapTo(player);
  }

  function update(dt) {
    gameState.elapsedTime += dt;
    if (dt > 0) {
      gameState.fps = Math.round(1 / dt);
    }

    // Switch between Level 1 (Guided) and Level 2 (Advanced Multi-Node) with L
    if (input.wasPressed(['KeyL'])) {
      configureLevel(currentLevelIndex === 1 ? 2 : 1);
    }

    // Toggle atmosphere overlay with F, mute audio with M
    if (input.wasPressed(['KeyF'])) {
      atmosphere.toggle();
    }
    if (input.wasPressed(['KeyM'])) {
      sound.toggleMute();
    }
    if (input.wasPressed(['KeyG'])) {
      mysteryEvents.triggerRandom(sound);
    }

    mysteryEvents.update(dt, sound);

    const prevHarpoonState = harpoon.state;
    const prevActiveSensors = environment.getSensors().filter((s) => s.active).length;
    const prevFoundHeat = environment.getHeatSources().filter((h) => h.discovered).length;

    environment.update(dt);
    player.update(dt, input, environment.getColliders());
    sound.updateFootsteps(dt, player);
    wind.update(dt, player);
    atmosphere.update(dt, wind.getVelocity());

    // Toggle nearby winch assembly with E key
    if (input.wasPressed(['KeyE'])) {
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      for (const w of environment.getWinches()) {
        if (Math.hypot(px - w.x, py - w.y) <= 68) {
          w.toggle();
          sound.playWinchToggle();
          break;
        }
      }
    }

    harpoon.update(
      dt,
      input,
      player,
      camera,
      environment.getColliders(),
      environment.getSensors(),
      environment.getWinches()
    );

    if (prevHarpoonState === 'idle' && harpoon.state === 'firing') {
      sound.playHarpoonFire();
    }
    if (environment.getSensors().filter((s) => s.active).length > prevActiveSensors) {
      sound.playSensorActivate();
    }
    if (environment.getHeatSources().filter((h) => h.discovered).length > prevFoundHeat) {
      sound.playHorrorStinger();
    }
    camera.update(dt, player);
    level.update(dt, player, environment);
    input.endFrame();
  }

  function render() {
    environment.renderBackground(ctx, camera);

    camera.apply(ctx);
    environment.renderWorld(ctx);
    wind.render(ctx);
    level.renderWorldHints(ctx);
    harpoon.render(ctx, player);
    player.render(ctx);

    // Optional debug collider outlines (world space)
    if (GAME_CONFIG.DEBUG) {
      ctx.strokeStyle = 'rgba(120, 255, 190, 0.35)';
      ctx.lineWidth = 1;
      for (const box of environment.getColliders()) {
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      }
      ctx.strokeStyle = 'rgba(255, 220, 120, 0.55)';
      ctx.strokeRect(player.x, player.y, player.w, player.h);
    }
    camera.reset(ctx);

    // Atmospheric fog, mysterious light shafts & darkness vignette (screen space)
    atmosphere.render(ctx, camera, player);
    mysteryEvents.render(ctx);

    // Guided objective HUD (screen space)
    level.renderHUD(ctx, GAME_CONFIG.CANVAS.WIDTH);

    // Optional debug HUD (screen space)
    if (GAME_CONFIG.DEBUG) {
      const sensors = environment.getSensors();
      const activeCount = sensors.filter((s) => s.active).length;
      const heatSources = environment.getHeatSources();
      const foundCount = heatSources.filter((h) => h.discovered).length;
      const winches = environment.getWinches();
      const lockedWinches = winches.filter((w) => w.connected).length;

      ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
      ctx.font = '12px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `LVL ${currentLevelIndex} | FPS: ${gameState.fps} | Sensors: ${activeCount}/${sensors.length} | Heat: ${foundCount}/${heatSources.length} | Winches: ${lockedWinches}/${winches.length} | Tokens: ${wind.getCollectedCount()}/${wind.tokens.length}`,
        12,
        12
      );
      ctx.fillText('Move: A/D | Jump: Space | Harpoon: Click | Winch: E | Switch Level: L', 12, 28);

      if (foundCount === heatSources.length) {
        ctx.fillStyle = 'rgba(138, 247, 234, 0.95)';
        ctx.font = '600 13px monospace';
        ctx.fillText('ALL HIDDEN HEAT SOURCES DETECTED!', 12, 46);
      }
    }
  }

  function gameLoop(timestamp) {
    if (gameState.lastTimestamp === 0) {
      gameState.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
    const dt = Math.min(rawDt, GAME_CONFIG.LOOP.MAX_DELTA_TIME);
    gameState.lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
})();
