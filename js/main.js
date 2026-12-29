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
    GAME_CONFIG.CANVAS.WIDTH,
    GAME_CONFIG.CANVAS.HEIGHT,
    GAME_CONFIG.ENVIRONMENT
  );

  const gameState = {
    lastTimestamp: 0,
    elapsedTime: 0,
    fps: 0,
    keys: new Set(),
  };

  // Basic keyboard listeners
  window.addEventListener('keydown', (e) => {
    gameState.keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    gameState.keys.delete(e.code);
  });

  function update(dt) {
    gameState.elapsedTime += dt;
    if (dt > 0) {
      gameState.fps = Math.round(1 / dt);
    }
    environment.update(dt);
  }

  function render() {
    environment.render(ctx);

    // Optional debug overlay
    if (GAME_CONFIG.DEBUG) {
      ctx.fillStyle = 'rgba(255, 244, 224, 0.8)';
      ctx.font = '12px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`FPS: ${gameState.fps}`, 12, 12);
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
