// All sound is synthesised live: a puttering engine, wind over the wings,
// a chime for each job done and a thud for the arrivals you would rather
// forget. Nothing loads from a file, so the game plays fully offline.

export function createAudioEngine() {
  let context = null;
  let engineOscillator = null;
  let engineGain = null;
  let windSource = null;
  let windGain = null;

  function ensureStarted() {
    if (context) {
      if (context.state === "suspended") context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    context = new AudioCtor();

    engineOscillator = context.createOscillator();
    engineOscillator.type = "sawtooth";
    const engineFilter = context.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineGain = context.createGain();
    engineGain.gain.value = 0;
    engineOscillator.connect(engineFilter).connect(engineGain).connect(context.destination);
    engineOscillator.start();

    const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    windSource = context.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;
    const windFilter = context.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 900;
    windGain = context.createGain();
    windGain.gain.value = 0;
    windSource.connect(windFilter).connect(windGain).connect(context.destination);
    windSource.start();
  }

  function update(plane, flying) {
    if (!context) return;
    const now = context.currentTime;
    const engineLevel = flying ? 0.015 + plane.throttle * 0.05 : 0;
    engineGain.gain.setTargetAtTime(engineLevel, now, 0.12);
    engineOscillator.frequency.setTargetAtTime(52 + plane.throttle * 88, now, 0.1);
    const windLevel = flying ? Math.min(0.09, plane.speed / 1400) : 0;
    windGain.gain.setTargetAtTime(windLevel, now, 0.2);
  }

  function chime() {
    if (!context) return;
    [880, 1318].forEach((frequency, i) => {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      const start = context.currentTime + i * 0.13;
      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain).connect(context.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  }

  function thud(strength = 1) {
    if (!context) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(96, context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(38, context.currentTime + 0.32);
    gain.gain.setValueAtTime(0.32 * strength, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.4);
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + 0.45);
  }

  function splash() {
    if (!context) return;
    thud(0.5);
    chime();
  }

  return { ensureStarted, update, chime, thud, splash };
}
