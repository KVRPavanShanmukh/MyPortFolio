// Zero-file procedural Web Audio API soundscape (distance-faded bird calls in Greenwoods, mining sounds in Quarry)
import { AREA_CENTERS } from "../data/worldLayout";

let ctx: AudioContext | null = null;
let muted = false;
let initialized = false;
let timerId: number | null = null;

export function isAmbientMuted(): boolean {
  return muted;
}

export function toggleAmbientMute(): boolean {
  muted = !muted;
  return muted;
}

function playTone(freqStart: number, freqEnd: number, dur: number, gainPeak: number, type: OscillatorType = "sine") {
  if (!ctx || muted || gainPeak <= 0.002) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + dur * 0.15);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function startAmbientAudio(getPlayerPos: () => [number, number, number]) {
  if (initialized) return;
  initialized = true;
  const unlock = () => {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });

  timerId = window.setInterval(() => {
    if (!ctx || ctx.state !== "running" || muted) return;
    const [px, , pz] = getPlayerPos();

    // Greenwoods bird calls (fade with distance up to 110 m)
    const dGw = Math.hypot(px - AREA_CENTERS.greenwoods[0], pz - (AREA_CENTERS.greenwoods[1] - 35));
    const gwVol = Math.max(0, 1 - dGw / 110);
    if (gwVol > 0.05 && Math.random() < 0.42) {
      const f = 1400 + Math.random() * 1100;
      playTone(f, f * 1.38, 0.16, gwVol * 0.035, "sine");
      setTimeout(() => playTone(f * 1.15, f * 0.85, 0.14, gwVol * 0.028, "sine"), 150);
    }

    // Quarry mining sounds (pickaxe clink & low machinery hum, fade up to 85 m)
    const dQ = Math.hypot(px - AREA_CENTERS.quarry[0], pz - AREA_CENTERS.quarry[1]);
    const qVol = Math.max(0, 1 - dQ / 85);
    if (qVol > 0.05) {
      if (Math.random() < 0.38) {
        // Metallic pickaxe clink
        playTone(1850 + Math.random() * 500, 920, 0.09, qVol * 0.04, "triangle");
      }
      if (Math.random() < 0.25) {
        // Low machinery / mine cart rumble
        playTone(68, 54, 0.45, qVol * 0.045, "sawtooth");
      }
    }
  }, 950);
}

export function stopAmbientAudio() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}
