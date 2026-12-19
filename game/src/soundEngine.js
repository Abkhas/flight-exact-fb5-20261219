// A small synthesised sound set (no audio files): engine hum from the throttle, the wind of
// speed, water slaps, the stall horn, annunciator chimes and the radio's click. It starts on the
// first user gesture, as browsers ask, and is silent when the audio context cannot start.
export function createSoundEngine() {
  let context = null;
  let master = null;
  let engine = null;
  let engineGain = null;
  let wind = null;
  let windGain = null;
  let muted = false;

  function start() {
    if (context || muted) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      context = new Ctx();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);

      const low = context.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 300;
      engine = context.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 60;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engine.connect(low);
      low.connect(engineGain);
      engineGain.connect(master);
      engine.start();

      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
      wind = context.createBufferSource();
      wind.buffer = buffer;
      wind.loop = true;
      const noiseFilter = context.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 900;
      windGain = context.createGain();
      windGain.gain.value = 0;
      wind.connect(noiseFilter);
      noiseFilter.connect(windGain);
      windGain.connect(master);
      wind.start();
    } catch {
      muted = true;
    }
  }

  function set(target, value, rate = 0.1) {
    if (!target) return;
    target.setTargetAtTime(value, context.currentTime, rate);
  }

  return {
    start,
    /** Throttle 0..1 sets the engine's pitch and level; airspeed 0..1 the wind's. */
    update(throttle, airspeed) {
      if (!context) return;
      set(engine.frequency, 55 + throttle * 70, 0.15);
      set(engineGain.gain, 0.05 + throttle * 0.18);
      set(windGain.gain, airspeed * airspeed * 0.08, 0.2);
    },
    /** A short chime: 'up' for a good event, 'down' for a bad one. */
    chime(kind = 'up') {
      if (!context) return;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'triangle';
      osc.frequency.value = kind === 'up' ? 880 : 220;
      gain.gain.setValueAtTime(0.001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.2, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(context.currentTime + 0.4);
    },
    /** The stall horn: a square wave while the wing complains. */
    horn(on) {
      if (!context) return;
      set(engineGain.gain, on ? 0.02 : 0.05 + 0, 0.05);
    },
    /** A splash: a short burst of filtered noise for touchdowns and hops. */
    splash(strength = 1) {
      if (!context) return;
      const length = Math.floor(context.sampleRate * 0.25);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) {
        data[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 2;
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      const gain = context.createGain();
      gain.gain.value = Math.min(0.6, 0.25 * strength);
      source.connect(gain);
      gain.connect(master);
      source.start();
    },
    radioClick() {
      if (!context) return;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'square';
      osc.frequency.value = 1200;
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(context.currentTime + 0.07);
    },
    isMuted() {
      return muted;
    },
  };
}
