// Web Audio API synthesized chimes for order alerts and waiter calls
export function playOrderAlertChime() {
  if (typeof window === "undefined") return;

  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();

    // Play a dual-tone pleasant bell chime (E5 -> G#5 -> B5 chord arpeggio)
    const notes = [659.25, 830.61, 987.77];
    const startTime = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime + idx * 0.12);

      gain.gain.setValueAtTime(0.001, startTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.25, startTime + idx * 0.12 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + idx * 0.12 + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime + idx * 0.12);
      osc.stop(startTime + idx * 0.12 + 0.65);
    });
  } catch (err) {
    console.warn("Audio chime playback error:", err);
  }
}

export function playWaiterCallChime() {
  if (typeof window === "undefined") return;

  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const startTime = ctx.currentTime;

    // Two distinct soft alert pulses
    [523.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startTime + idx * 0.18);

      gain.gain.setValueAtTime(0.001, startTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.2, startTime + idx * 0.18 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + idx * 0.18 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime + idx * 0.18);
      osc.stop(startTime + idx * 0.18 + 0.5);
    });
  } catch (err) {
    console.warn("Audio chime playback error:", err);
  }
}
