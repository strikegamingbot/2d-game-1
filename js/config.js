/**
 * Global game configuration
 */
const GAME_CONFIG = Object.freeze({
  TITLE: '2D Game',
  CANVAS: {
    WIDTH: 960,
    HEIGHT: 540,
    BACKGROUND_COLOR: '#1b1f2b',
  },
  LOOP: {
    MAX_DELTA_TIME: 0.05, // Clamp delta time (seconds) to avoid big jumps on tab switch
  },
  ENVIRONMENT: {
    WIND_SPEED: 18,
    STAR_COUNT: 55,
    MOTE_COUNT: 32,
    WHALE_SPEED: 14,
  },
  DEBUG: true,
});
