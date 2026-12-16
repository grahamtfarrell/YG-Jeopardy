// All sounds are synthesized with Web Audio: no files to load, works offline.
import type { FxKind } from "../types";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Browsers block audio until the page is clicked once; call this on the first click. */
export function unlockAudio() {
  audio();
}

type Tone = {
  freq: number;
  start?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  slideTo?: number;
};

function play(tones: Tone[]) {
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime + 0.01;
  const master = ac.createGain();
  master.gain.value = 0.5;
  master.connect(ac.destination);
  for (const t of tones) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    const at = now + (t.start ?? 0);
    osc.type = t.type ?? "sine";
    osc.frequency.setValueAtTime(t.freq, at);
    if (t.slideTo) osc.frequency.exponentialRampToValueAtTime(t.slideTo, at + t.dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(t.gain ?? 0.3, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + t.dur);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + t.dur + 0.05);
  }
}

const N = { C5: 523.25, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };

export function playFx(kind: FxKind) {
  switch (kind) {
    case "open":
      play([{ freq: 320, slideTo: 760, dur: 0.22, type: "triangle", gain: 0.18 }]);
      break;
    case "dd":
      play(
        [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6, N.E6, N.G6].map((freq, i) => ({
          freq,
          start: i * 0.07,
          dur: 0.28,
          type: "triangle" as const,
          gain: 0.22,
        })),
      );
      break;
    case "correct":
      play([
        { freq: N.C6, dur: 0.35, gain: 0.28 },
        { freq: N.E6, start: 0.1, dur: 0.5, gain: 0.28 },
        { freq: N.G6, start: 0.2, dur: 0.6, gain: 0.2 },
      ]);
      break;
    case "wrong":
      play([
        { freq: 160, dur: 0.45, type: "square", gain: 0.12 },
        { freq: 120, dur: 0.45, type: "sawtooth", gain: 0.1 },
      ]);
      break;
    case "reveal":
      play([
        { freq: N.G5, dur: 0.25, type: "triangle", gain: 0.2 },
        { freq: N.C6, start: 0.09, dur: 0.4, type: "triangle", gain: 0.2 },
      ]);
      break;
    case "round":
    case "final":
      play(
        [N.C5, N.G5, N.C6, N.E6, N.G6].map((freq, i) => ({
          freq,
          start: i * 0.11,
          dur: 0.5,
          type: "triangle" as const,
          gain: 0.18,
        })),
      );
      break;
    case "win":
      play([
        ...[N.C5, N.E5, N.G5].map((freq, i) => ({ freq, start: i * 0.14, dur: 0.22, type: "square" as const, gain: 0.1 })),
        { freq: N.C6, start: 0.44, dur: 0.9, type: "square", gain: 0.12 },
        { freq: N.E6, start: 0.44, dur: 0.9, type: "triangle", gain: 0.12 },
      ]);
      break;
    case "timer":
      play([{ freq: 980, dur: 0.08, type: "sine", gain: 0.12 }]);
      break;
    default:
      break;
  }
}

export function playTick(urgent: boolean) {
  play([{ freq: urgent ? 1200 : 900, dur: 0.06, type: "square", gain: urgent ? 0.08 : 0.05 }]);
}

export function playTimeUp() {
  play([
    { freq: 440, dur: 0.18, type: "square", gain: 0.12 },
    { freq: 440, start: 0.24, dur: 0.18, type: "square", gain: 0.12 },
    { freq: 330, start: 0.48, dur: 0.5, type: "square", gain: 0.12 },
  ]);
}
