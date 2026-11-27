// Every sound in the game is synthesized with WebAudio: no audio files, no
// network, nothing to ship. Each effect is a short burst of oscillators and
// noise, tuned to read as what it names. Sound starts on the first user
// gesture (browsers block audio before one) and can be muted with M.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // The turkey's gobble: two quick low squawks.
    gobble() {
      tone(180, 0.09, 'sawtooth', 0.5, 120);
      setTimeout(() => tone(150, 0.12, 'sawtooth', 0.5, 95), 110);
    },
    jump() {
      tone(320, 0.16, 'sine', 0.4, 640);
    },
    dash() {
      noise(0.18, 0.35, 2400);
    },
    pickup() {
      tone(660, 0.09, 'triangle', 0.45);
      setTimeout(() => tone(990, 0.12, 'triangle', 0.45), 80);
    },
    feather() {
      tone(520, 0.1, 'sine', 0.5, 780);
      setTimeout(() => tone(780, 0.1, 'sine', 0.5, 1170), 90);
      setTimeout(() => tone(1170, 0.16, 'sine', 0.5), 180);
    },
    stumble() {
      noise(0.22, 0.5, 900);
      tone(140, 0.25, 'sawtooth', 0.4, 70);
    },
    // The farmer spots the turkey: a short rising alarm.
    spotted() {
      tone(440, 0.12, 'square', 0.3, 660);
      setTimeout(() => tone(660, 0.14, 'square', 0.3, 880), 130);
    },
    caught() {
      tone(220, 0.5, 'sawtooth', 0.5, 55);
      noise(0.4, 0.3, 600);
    },
    stageClear() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.18, 'triangle', 0.5), i * 110));
    },
    escaped() {
      const notes = [523, 659, 784, 1047, 1319, 1568];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, 'triangle', 0.5), i * 120));
    },
    click() {
      tone(880, 0.05, 'square', 0.25);
    },
  };
}
