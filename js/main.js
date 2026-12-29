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

  const gameState = {
    lastTimestamp: 0,
    elapsedTime: 0,
    fps: 0,
    keys: new Set(),
  };

  // Basic keyboard listeners
  window.addEventListener('keydown', (e) => {
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }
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
    player.update(dt, gameState.keys, environment.getColliders());
    camera.update(dt, player);
  }

  function render() {
    environment.renderBackground(ctx, camera);

    camera.apply(ctx);
    environment.renderWorld(ctx);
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

    // Optional debug HUD (screen space)
    if (GAME_CONFIG.DEBUG) {
      ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
      ctx.font = '12px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `FPS: ${gameState.fps} | State: ${player.state} | Grounded: ${player.isGrounded} | Cam: (${Math.round(camera.x)}, ${Math.round(camera.y)})`,
        12,
        12
      );
      ctx.fillText('Move: A/D or ←/→ | Jump: W/↑/Space', 12, 28);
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
