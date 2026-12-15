"use client";
import type { AudioPreset } from "./types/arcade";

/** Procedural Web Audio synth used for UI clicks, countdowns and game SFX (AUDIO_THEME slot). */

let ctx: AudioContext | null = null;
let muted = false;

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem("ur_muted", m ? "1" : "0"); } catch { /* private mode */ }
}
export function isMuted() {
  if (typeof window !== "undefined") {
    try { muted = localStorage.getItem("ur_muted") === "1"; } catch { /* ignore */ }
  }
  return muted;
}

const PRESETS: Record<AudioPreset, { wave: OscillatorType; detune: number; decay: number; gain: number }> = {
  RETRO_8BIT: { wave: "square", detune: 0, decay: 0.09, gain: 0.08 },
  HIGH_TECH_CHIP: { wave: "triangle", detune: 7, decay: 0.07, gain: 0.12 },
  SYNTHWAVE: { wave: "sawtooth", detune: 12, decay: 0.18, gain: 0.06 },
};

export function tone(freq: number, dur = 0.08, preset: AudioPreset = "RETRO_8BIT", slideTo?: number, volume = 1) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const p = PRESETS[preset];
  const t = a.currentTime;
  const g = a.createGain();
  g.gain.setValueAtTime(p.gain * volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, p.decay));
  g.connect(a.destination);
  const voices = p.detune ? [-p.detune, p.detune] : [0];
  for (const d of voices) {
    const o = a.createOscillator();
    o.type = p.wave;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    o.detune.value = d;
    o.connect(g);
    o.start(t);
    o.stop(t + Math.max(dur, p.decay) + 0.02);
  }
}

export function noise(dur = 0.25, volume = 0.15, lowpass = 1200) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  const g = a.createGain();
  g.gain.value = volume;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export type SfxName = "hit" | "boom" | "fire" | "coin" | "jump" | "miss" | "perfect" | "lose" | "tick" | "go" | "power" | "click";

export function sfx(name: SfxName, preset: AudioPreset = "RETRO_8BIT", intensity = 1) {
  switch (name) {
    case "click": return tone(1800, 0.03, "HIGH_TECH_CHIP", 1200, 0.5);
    case "tick": return tone(660, 0.1, preset);
    case "go": return tone(990, 0.25, preset, 1320);
    case "fire": return tone(880, 0.06, preset, 440, 0.6);
    case "hit": return tone(520 + 200 * intensity, 0.06, preset);
    case "perfect": return tone(1046, 0.09, preset, 1568);
    case "coin": tone(988, 0.05, preset); return setTimeout(() => tone(1319, 0.08, preset), 50);
    case "jump": return tone(300, 0.12, preset, 620, 0.7);
    case "power": return tone(440, 0.3, preset, 1760);
    case "miss": return tone(160, 0.12, preset, 90, 0.8);
    case "boom": return noise(0.18 + 0.12 * intensity, 0.12 + 0.05 * intensity, 900 + 400 * intensity);
    case "lose": tone(392, 0.2, preset, 196); return noise(0.5, 0.1, 600);
  }
}
