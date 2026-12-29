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
  }

  function render() {
    const { WIDTH, HEIGHT, BACKGROUND_COLOR } = GAME_CONFIG.CANVAS;

    // Clear canvas
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle background grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const gridSize = 40;

    ctx.beginPath();
    for (let x = gridSize; x < WIDTH; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
    }
    for (let y = gridSize; y < HEIGHT; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
    }
    ctx.stroke();

    // Placeholder text
    ctx.fillStyle = '#e6e9f2';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(GAME_CONFIG.TITLE, WIDTH / 2, HEIGHT / 2 - 14);

    ctx.fillStyle = '#8b95b0';
    ctx.font = '14px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Canvas Ready (${WIDTH} × ${HEIGHT})`,
      WIDTH / 2,
      HEIGHT / 2 + 18
    );

    // Optional debug overlay
    if (GAME_CONFIG.DEBUG) {
      ctx.fillStyle = 'rgba(139, 149, 176, 0.85)';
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
