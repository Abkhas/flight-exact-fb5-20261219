// Every tuning number, colour and unit conversion in one place. The game is drawn in a fixed
// 1024x640 logical field and scaled to the browser window, so no rule depends on screen size.
export const GAME = {
  title: 'SQUALL LINE',
  subtitle: 'HaiAu07 · Ha Long Bay · before Typhoon No. 9',
  width: 1024,
  height: 640,
  step: 1 / 60,
  maxFrame: 0.25,
};

/** Metres per second to the units the instruments show. */
export const UNIT = {
  KT: 1.943844,
  FT: 3.28084,
  FPM: 196.8504,
  NM: 1 / 1852,
};

/** Flight model tuning. Speeds are m/s, accelerations m/s^2. */
export const TUNING = {
  thrust: 4.4,
  cd0: 0.00115,
  gearDrag: 0.0006,
  flapDrag: 0.0005,
  turnScale: 2.2,
  bankRate: 70,
  pitchRate: 10,
  maxBank: 55,
  takeoffSpeed: 31,
  maxSpeed: 82,
  waterDragBase: 0.02,
  waterDragSpeed: 0.0015,
  stallClean: 24,
  stallFlap: 2.2,
  fuelBurnIdle: 0.02,
  fuelBurnPower: 0.06,
  fuelCapacity: 90,
};

export const COLORS = {
  skyTop: '#08131f',
  skyDusk: '#27445c',
  skyHorizon: '#c98a5e',
  storm: '#070d12',
  stormWall: '#16242b',
  cloud: '#334b5c',
  cloudLight: '#6d8394',
  seaDeep: '#0b2228',
  seaMid: '#12363a',
  seaShallow: '#1b5050',
  foam: '#cfe6e2',
  wave: '#2c6a68',
  brass: '#b98d4f',
  brassDark: '#6d5129',
  face: '#121714',
  ink: '#e8e0c8',
  amber: '#f2b134',
  red: '#d94f3d',
  green: '#5fc27e',
  panel: '#1b211f',
  panelDark: '#0e1311',
  panelLight: '#2a322e',
  hud: '#d8f0d8',
  hudDim: 'rgba(216, 240, 216, 0.45)',
  haze: '#3d5a63',
  limestone: '#5b6152',
  limestoneLight: '#8c8f77',
  jungle: '#2f4a33',
  white: '#eef2ec',
  rescue: '#e2543c',
};

export const FONT = {
  body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  display: 'Georgia, "Times New Roman", serif',
  mono: '"Cascadia Mono", "Consolas", monospace',
};
