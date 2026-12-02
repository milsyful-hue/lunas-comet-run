// A tiny WebAudio synth for the game's sounds: no audio files, no network.
// The context is made on the first real gesture (a key or a click), so the
// browser's autoplay rules never bite; a staged screenshot never makes one.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, seconds, type, gain) {
    const audio = ensure();
    if (audio === null) return;
    try {
      if (audio.state === 'suspended') void audio.resume();
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(gain, audio.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
      oscillator.connect(volume);
      volume.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + seconds);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    /** Call from a real gesture so the context is allowed to start. */
    unlock() {
      ensure();
    },
    /** A shard pickup: the pitch climbs with the chain, so a hot streak sings higher. */
    shard(chain) {
      tone(520 * 2 ** ((chain % 12) / 12), 0.14, 'sine', 0.16);
    },
    /** A meteor hit: a low thud. */
    hit() {
      tone(110, 0.28, 'sawtooth', 0.22);
    },
    /** A shield breaking or being picked up: a bright ping. */
    shield() {
      tone(880, 0.18, 'triangle', 0.18);
      tone(1320, 0.22, 'triangle', 0.12);
    },
    /** A wave cleared: three rising notes. */
    wave() {
      tone(523, 0.16, 'triangle', 0.16);
      setTimeout(() => tone(659, 0.16, 'triangle', 0.16), 90);
      setTimeout(() => tone(784, 0.28, 'triangle', 0.18), 180);
    },
    /** Game over: three falling notes. */
    over() {
      tone(392, 0.24, 'triangle', 0.16);
      setTimeout(() => tone(311, 0.24, 'triangle', 0.16), 160);
      setTimeout(() => tone(233, 0.42, 'triangle', 0.18), 320);
    },
  };
}
