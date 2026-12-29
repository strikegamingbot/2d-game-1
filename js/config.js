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
  WORLD: {
    WIDTH: 1920,
    HEIGHT: 540,
  },
  CAMERA: {
    SMOOTHING: 6.5, // Higher = snappier follow
    LOOK_AHEAD_X: 90,
    VERTICAL_OFFSET: -40,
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
  PLAYER: {
    WIDTH: 28,
    HEIGHT: 46,
    MOVE_SPEED: 260,
    ACCELERATION: 2000,
    FRICTION: 1800,
    AIR_ACCELERATION: 1400,
    AIR_FRICTION: 420,
    JUMP_FORCE: 500,
    JUMP_CUT_MULTIPLIER: 0.48,
    GRAVITY: 1250,
    FALL_GRAVITY_MULTIPLIER: 1.55,
    MAX_FALL_SPEED: 720,
    COYOTE_TIME: 0.12,
    JUMP_BUFFER_TIME: 0.12,
    SPAWN_X: 360,
    SPAWN_Y: 360,
  },
  HARPOON: {
    MAX_RANGE: 320,
    FIRE_SPEED: 920,
    RETRACT_SPEED: 1050,
    WINCH_PULL_SPEED: 440,
    SENSOR_HIT_RADIUS: 22,
  },
  DEBUG: false,
});
