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
  const hud = new GameHUD(GAME_CONFIG.CANVAS.WIDTH, GAME_CONFIG.CANVAS.HEIGHT);
  const progress = new ProgressTracker();

  const gameState = {
    lastTimestamp: 0,
    elapsedTime: 0,
    fps: 0,
    mode: 'menu', // 'menu' | 'playing' | 'paused'
  };

  // UI overlay elements
  const mainMenu = document.getElementById('mainMenu');
  const pauseMenu = document.getElementById('pauseMenu');
  const levelSelectMenu = document.getElementById('levelSelectMenu');
  const settingsMenu = document.getElementById('settingsMenu');
  const victoryMenu = document.getElementById('victoryMenu');
  const failureMenu = document.getElementById('failureMenu');
  let previousOverlay = mainMenu;

  function showOnly(el) {
    [mainMenu, pauseMenu, levelSelectMenu, settingsMenu, victoryMenu, failureMenu].forEach((panel) => {
      if (panel) panel.classList.toggle('hidden', panel !== el);
    });
  }

  function startGame(levelNum = null) {
    if (levelNum !== null) configureLevel(levelNum);
    gameState.mode = 'playing';
    showOnly(null);
  }

  document.getElementById('btnPlay')?.addEventListener('click', () => startGame());
  document.getElementById('btnResume')?.addEventListener('click', () => startGame());
  document.getElementById('btnMainMenu')?.addEventListener('click', () => {
    gameState.mode = 'menu';
    showOnly(mainMenu);
  });

  const openLevels = (from) => {
    previousOverlay = from;
    showOnly(levelSelectMenu);
  };
  document.getElementById('btnLevels')?.addEventListener('click', () => openLevels(mainMenu));
  document.getElementById('btnPauseLevels')?.addEventListener('click', () => openLevels(pauseMenu));
  document.getElementById('btnLevelsBack')?.addEventListener('click', () => showOnly(previousOverlay));

  const openSettings = (from) => {
    previousOverlay = from;
    showOnly(settingsMenu);
  };
  document.getElementById('btnSettings')?.addEventListener('click', () => openSettings(mainMenu));
  document.getElementById('btnPauseSettings')?.addEventListener('click', () => openSettings(pauseMenu));
  document.getElementById('btnSettingsBack')?.addEventListener('click', () => showOnly(previousOverlay));

  document.getElementById('btnSelectLvl1')?.addEventListener('click', () => startGame(1));
  document.getElementById('btnSelectLvl2')?.addEventListener('click', () => startGame(2));

  document.getElementById('btnNextLevel')?.addEventListener('click', () => {
    startGame(currentLevelIndex === 1 ? 2 : 1);
  });
  document.getElementById('btnReplay')?.addEventListener('click', () => startGame(currentLevelIndex));
  document.getElementById('btnRestart')?.addEventListener('click', () => startGame(currentLevelIndex));
  document.getElementById('btnVictoryMenu')?.addEventListener('click', () => {
    gameState.mode = 'menu';
    showOnly(mainMenu);
  });
  document.getElementById('btnFailureMenu')?.addEventListener('click', () => {
    gameState.mode = 'menu';
    showOnly(mainMenu);
  });

  let showDebugOutlines = GAME_CONFIG.DEBUG;
  document.getElementById('chkAudio')?.addEventListener('change', (e) => {
    if (e.target.checked === sound.muted) sound.toggleMute();
  });
  document.getElementById('chkAtmosphere')?.addEventListener('change', (e) => {
    atmosphere.enabled = e.target.checked;
  });
  document.getElementById('chkDebug')?.addEventListener('change', (e) => {
    showDebugOutlines = e.target.checked;
  });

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
      for (const s of environment.getSensors()) {
        s.active = false;
        s.pulse = 0;
        s.scanRadius = 0;
        s.scanTimer = 0;
      }
      for (const h of environment.getHeatSources()) {
        h.discovered = false;
        h.revealAlpha = 0;
      }
    }

    // Reset tokens, harpoon, and level objectives cleanly on restart/replay
    for (const t of wind.tokens) {
      t.collected = false;
      t.x = t.homeX;
      t.vx = 0;
    }
    harpoon.state = 'idle';
    harpoon.latchedSensor = null;
    level.reachedDockMid = false;
    level.complete = false;
    for (const step of level.steps) {
      step.done = false;
    }

    player.reset();
    progress.resetCheckpoints();
    progress.triggerTransition();
    camera.snapTo(player);
  }

  function update(dt) {
    gameState.elapsedTime += dt;
    if (dt > 0) {
      const instantFps = 1 / dt;
      gameState.fps = Math.round(gameState.fps * 0.9 + instantFps * 0.1);
    }

    // Pause / Resume with Escape or P
    if (input.wasPressed(['Escape', 'KeyP']) && gameState.mode !== 'menu') {
      if (gameState.mode === 'playing') {
        gameState.mode = 'paused';
        showOnly(pauseMenu);
      } else {
        startGame();
      }
      input.endFrame();
      return;
    }

    // Instant restart with R
    if (input.wasPressed(['KeyR']) && gameState.mode !== 'menu') {
      startGame(currentLevelIndex);
      input.endFrame();
      return;
    }

    // Keep background sky-whale cloud dock animated while in menus
    environment.update(dt);
    atmosphere.update(dt, wind.getVelocity());
    if (gameState.mode !== 'playing') {
      input.endFrame();
      return;
    }

    // Switch between Level 1 (Guided) and Level 2 (Advanced Multi-Node) with L
    if (input.wasPressed(['KeyL'])) {
      configureLevel(currentLevelIndex === 1 ? 2 : 1);
      hud.notify(
        currentLevelIndex === 1 ? 'Level 1: Calm Cloud Dock' : 'Level 2: High-Gale Multi-Node Relay',
        '#ffe5a3'
      );
    }

    // Toggle atmosphere overlay with F, mute audio with M
    if (input.wasPressed(['KeyF'])) {
      atmosphere.toggle();
      hud.notify(atmosphere.enabled ? 'Atmosphere FX: ON' : 'Atmosphere FX: OFF', '#c8d6f5', 1.6);
    }
    if (input.wasPressed(['KeyM'])) {
      sound.toggleMute();
      hud.notify(sound.muted ? 'Audio Muted' : 'Audio Enabled', '#c8d6f5', 1.6);
    }
    if (input.wasPressed(['KeyG'])) {
      mysteryEvents.triggerRandom(sound);
    }

    mysteryEvents.update(dt, sound);
    hud.update(dt);

    const prevHarpoonState = harpoon.state;
    const prevActiveSensors = environment.getSensors().filter((s) => s.active).length;
    const prevFoundHeat = environment.getHeatSources().filter((h) => h.discovered).length;

    player.update(dt, input, environment.getColliders());
    progress.update(dt, player, hud, sound);
    sound.updateFootsteps(dt, player);
    wind.update(dt, player);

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
      hud.notify('Bolometer Sensor Online', '#7ef7e8');
    }
    if (environment.getHeatSources().filter((h) => h.discovered).length > prevFoundHeat) {
      sound.playHorrorStinger();
      hud.notify('Hidden Heat Source Detected!', '#ff8e66', 2.8);
    }
    camera.update(dt, player);
    level.update(dt, player, environment);

    // Clear victory state when all objectives are complete
    if (level.complete && gameState.mode === 'playing') {
      progress.recordCompletion(currentLevelIndex, wind.getCollectedCount());
      const summary = document.getElementById('victorySummary');
      if (summary) {
        summary.textContent = `Tokens collected: ${wind.getCollectedCount()}/${wind.tokens.length} · Level ${currentLevelIndex} cleared!`;
      }
      gameState.mode = 'victory';
      showOnly(victoryMenu);
    }

    // Clear failure state when falling off the cloud dock
    if (player.y > GAME_CONFIG.WORLD.HEIGHT + 50 && gameState.mode === 'playing') {
      sound.playHorrorStinger();
      gameState.mode = 'failure';
      showOnly(failureMenu);
    }

    input.endFrame();
  }

  function render() {
    environment.renderBackground(ctx, camera);

    camera.apply(ctx);
    environment.renderWorld(ctx);
    progress.renderWorld(ctx);
    wind.render(ctx);
    level.renderWorldHints(ctx);
    harpoon.render(ctx, player);
    player.render(ctx);

    // Optional debug collider outlines (world space)
    if (showDebugOutlines) {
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

    // Only show gameplay HUD while playing
    if (gameState.mode === 'playing') {
      level.renderHUD(ctx, GAME_CONFIG.CANVAS.WIDTH);

      const sensors = environment.getSensors();
      const heatSources = environment.getHeatSources();
      const winches = environment.getWinches();
      hud.render(ctx, {
        levelIndex: currentLevelIndex,
        activeSensors: sensors.filter((s) => s.active).length,
        totalSensors: sensors.length,
        foundHeat: heatSources.filter((h) => h.discovered).length,
        totalHeat: heatSources.length,
        lockedWinches: winches.filter((w) => w.connected).length,
        totalWinches: winches.length,
        collectedTokens: wind.getCollectedCount(),
        totalTokens: wind.tokens.length,
        muted: sound.muted,
        fxEnabled: atmosphere.enabled,
      });
    }

    // Smooth fade transition when switching levels
    progress.renderTransition(ctx, GAME_CONFIG.CANVAS.WIDTH, GAME_CONFIG.CANVAS.HEIGHT);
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
