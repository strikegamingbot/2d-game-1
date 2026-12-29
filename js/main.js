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

  const gameState = {
    lastTimestamp: 0,
    elapsedTime: 0,
    fps: 0,
  };

  function update(dt) {
    gameState.elapsedTime += dt;
    if (dt > 0) {
      gameState.fps = Math.round(1 / dt);
    }
    environment.update(dt);
    player.update(dt, input, environment.getColliders());

    // Toggle nearby winch assembly with E key
    if (input.wasPressed(['KeyE'])) {
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      for (const w of environment.getWinches()) {
        if (Math.hypot(px - w.x, py - w.y) <= 68) {
          w.toggle();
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
    camera.update(dt, player);
    level.update(dt, player, environment);
    input.endFrame();
  }

  function render() {
    environment.renderBackground(ctx, camera);

    camera.apply(ctx);
    environment.renderWorld(ctx);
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
        `FPS: ${gameState.fps} | Sensors: ${activeCount}/${sensors.length} | Heat: ${foundCount}/${heatSources.length} | Winches: ${lockedWinches}/${winches.length}`,
        12,
        12
      );
      ctx.fillText('Move: A/D | Jump: Space | Harpoon: Left-Click | Toggle Winch: E or Harpoon', 12, 28);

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
