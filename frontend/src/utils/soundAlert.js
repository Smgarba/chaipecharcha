let audioCtx = null;
let activeHtmlAudio = null;
let stopTimer = null;
function getCtx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => void 0);
  }
  return audioCtx;
}
function playOrderChime(urgent = false) {
  const ctx = getCtx();
  if (!ctx) return;
  const freqs = urgent ? [784, 988, 1174] : [587, 784];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? "triangle" : "sine";
    osc.frequency.value = f;
    const start = ctx.currentTime + idx * 0.12;
    gain.gain.setValueAtTime(1e-3, start);
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  });
}
function playStoryChord() {
  const ctx = getCtx();
  if (!ctx) return;
  [392, 493.88, 587.33].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = f;
    const start = ctx.currentTime + idx * 0.16;
    gain.gain.setValueAtTime(1e-3, start);
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.48);
  });
}
function stopMusicPreview() {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
    }
    activeHtmlAudio = null;
  }
}
function playMusicPreview(opts) {
  stopMusicPreview();
  if (opts.audioDataUrl && typeof Audio !== "undefined") {
    const audio = new Audio(opts.audioDataUrl);
    activeHtmlAudio = audio;
    audio.currentTime = Math.max(0, opts.startSec || 0);
    audio.play().catch(() => void 0);
    const clipLen = Math.min(30, Math.max(4, opts.durationSec || 12)) * 1e3;
    stopTimer = setTimeout(() => {
      stopMusicPreview();
    }, clipLen);
    return;
  }
  const ctx = getCtx();
  if (!ctx) return;
  const notes = opts.synthNotes && opts.synthNotes.length > 0 ? opts.synthNotes : [392, 440, 523.25, 587.33, 659.25];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const start = ctx.currentTime + idx * 0.24;
    gain.gain.setValueAtTime(1e-3, start);
    gain.gain.exponentialRampToValueAtTime(0.11, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}
export {
  playMusicPreview,
  playOrderChime,
  playStoryChord,
  stopMusicPreview
};
