import type { DeskTheme } from "../styles/themes";
import { chalkStroke } from "./chalk";
import { silkRustle } from "./silk";

/**
 * Quiet room tone for each desk, synthesised live: nothing to download, no loop
 * seam, never the same minute twice.
 *
 *   walnut   — evening room: a wall clock behind the door
 *   matcha   — garden: wind in the bamboo, small birds far away
 *   midnight — summer night: soft air, two crickets taking turns
 *   manila   — rain on the window with single drops close by
 *   hearth   — fire: low draught, crackles, coals ticking, a rare pop
 *   silk     — a still bedroom: soft air, cloth moving now and then
 *   chalk    — empty classroom: someone writing at the far end of the board
 *
 * Everything sits well under the paper cues. The engine only builds nodes on
 * the context it is given; mute, gestures and tab visibility live in sound.ts.
 */

interface Room {
  ctx: BaseAudioContext;
  dry: AudioNode;
  wet: AudioNode;
  /** Soft pink noise for the beds. */
  noise: AudioBuffer;
  /** Bright white noise for crackles, ticks and chalk. */
  white: AudioBuffer;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Seamless pink-ish noise: the tail is cross-faded into the head. */
function makeNoise(ctx: BaseAudioContext, seconds = 7): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const fade = Math.floor(rate * 0.5);
  const raw = new Float32Array(length + fade);
  let slow = 0;
  let mid = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const white = Math.random() * 2 - 1;
    slow = slow * 0.995 + white * 0.06;
    mid = mid * 0.93 + white * 0.14;
    raw[i] = (slow + mid + white * 0.12) * 0.6;
  }
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  data.set(raw.subarray(0, length));
  for (let i = 0; i < fade; i += 1) {
    const mix = i / fade;
    data[i] = raw[i] * Math.sqrt(mix) + raw[length + i] * Math.sqrt(1 - mix);
  }
  return buffer;
}

function makeWhite(ctx: BaseAudioContext, seconds = 1): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Soft, dark reverb so single sounds seem to come from across the room. */
function makeReverb(ctx: BaseAudioContext): ConvolverNode {
  const length = Math.floor(ctx.sampleRate * 1.6);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    let low = 0;
    for (let i = 0; i < length; i += 1) {
      low += 0.25 * (Math.random() * 2 - 1 - low);
      data[i] = low * (1 - i / length) ** 3;
    }
  }
  const node = ctx.createConvolver();
  node.buffer = impulse;
  return node;
}

interface Bed {
  type: BiquadFilterType;
  hz: number;
  q?: number;
  gain: number;
  /** Slow swell: cycles per second and depth as a share of the gain. */
  swell?: number;
  depth?: number;
}

function playBed({ ctx, dry, noise }: Room, bed: Bed): () => void {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = bed.type;
  filter.frequency.value = bed.hz;
  filter.Q.value = bed.q ?? 0.5;
  const gain = ctx.createGain();
  gain.gain.value = bed.gain;
  source.connect(filter).connect(gain).connect(dry);
  source.start(0, between(0, 5));
  const lfo = ctx.createOscillator();
  lfo.frequency.value = bed.swell ?? 0.07;
  const depth = ctx.createGain();
  depth.gain.value = bed.gain * (bed.depth ?? 0.35);
  lfo.connect(depth).connect(gain.gain);
  lfo.start();
  return () => {
    source.stop();
    lfo.stop();
  };
}

/** Output with its own pan and a dry / distant balance. */
function place(room: Room, pan: number, distance: number): GainNode {
  const { ctx } = room;
  const input = ctx.createGain();
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  const near = ctx.createGain();
  near.gain.value = 1 - distance;
  const far = ctx.createGain();
  far.gain.value = distance;
  input.connect(panner);
  panner.connect(near).connect(room.dry);
  panner.connect(far).connect(room.wet);
  return input;
}

function burst(
  room: Room,
  out: AudioNode,
  at: number,
  spec: { hz: number; q: number; gain: number; seconds: number },
): void {
  const source = room.ctx.createBufferSource();
  source.buffer = room.white;
  const filter = room.ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = spec.hz;
  filter.Q.value = spec.q;
  const gain = room.ctx.createGain();
  gain.gain.setValueAtTime(spec.gain, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + spec.seconds);
  source.connect(filter).connect(gain).connect(out);
  source.start(at, between(0, 0.8), spec.seconds + 0.02);
}

function tone(
  room: Room,
  out: AudioNode,
  at: number,
  spec: { from: number; to: number; gain: number; seconds: number },
): void {
  const osc = room.ctx.createOscillator();
  osc.frequency.setValueAtTime(spec.from, at);
  osc.frequency.exponentialRampToValueAtTime(spec.to, at + spec.seconds);
  const gain = room.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(spec.gain, at + spec.seconds * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + spec.seconds);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + spec.seconds + 0.02);
}

interface Scene {
  beds: Bed[];
  /** Schedules one second-scale phrase from `at`; returns seconds until the next. */
  phrase: (room: Room, at: number) => number;
}

export const SCENES: Record<DeskTheme, Scene> = {
  walnut: {
    beds: [
      { type: "lowpass", hz: 170, gain: 0.1, swell: 0.05 },
      { type: "bandpass", hz: 700, gain: 0.012, swell: 0.09 },
    ],
    phrase: (room, at) => {
      // A wall clock in the next room: tick, tock, slightly human.
      const out = place(room, 0.45, 0.6);
      [0, 1].forEach((beat) => {
        const t = at + beat + between(0, 0.006);
        const hz = beat ? 1050 : 1420;
        burst(room, out, t, { hz, q: 5, gain: 0.45, seconds: 0.03 });
        burst(room, out, t + 0.004, { hz: hz * 0.31, q: 4, gain: 0.45, seconds: 0.06 });
      });
      return 2;
    },
  },
  hearth: {
    beds: [
      { type: "lowpass", hz: 170, gain: 0.2, swell: 0.13, depth: 0.45 },
      { type: "bandpass", hz: 480, gain: 0.05, swell: 0.31, depth: 0.6 },
      { type: "highpass", hz: 4200, gain: 0.012, swell: 0.17, depth: 0.6 },
    ],
    phrase: (room, at) => {
      const out = place(room, between(-0.5, 0.5), 0.2);
      for (let i = between(2, 9); i > 0; i -= 1) {
        const force = Math.random() ** 3;
        burst(room, out, at + between(0, 0.9), {
          hz: between(1400, 5200),
          q: 1.6,
          gain: 0.06 + force * 0.42,
          seconds: between(0.005, 0.02),
        });
      }
      // Coals ticking as they cool: a run of tiny glassy clicks.
      if (Math.random() < 0.4) {
        const hz = between(2600, 4600);
        let t = at + between(0, 0.4);
        for (let i = between(2, 6); i > 0; i -= 1) {
          tone(room, out, t, {
            from: hz,
            to: hz * 0.96,
            gain: between(0.03, 0.08),
            seconds: 0.014,
          });
          t += between(0.04, 0.13);
        }
      }
      if (Math.random() < 0.09) {
        burst(room, out, at + 0.4, { hz: 380, q: 1.1, gain: 0.55, seconds: 0.08 });
        burst(room, out, at + 0.43, { hz: 1500, q: 1, gain: 0.2, seconds: 0.05 });
      }
      return between(0.5, 1.4);
    },
  },
  silk: {
    beds: [
      { type: "lowpass", hz: 320, gain: 0.08, swell: 0.06, depth: 0.6 },
      { type: "bandpass", hz: 2400, q: 0.3, gain: 0.016, swell: 0.1, depth: 0.8 },
    ],
    phrase: (room, at) => {
      const out = place(room, between(-0.6, 0.6), 0.3);
      let t = at;
      for (let i = Math.floor(between(1, 4)); i > 0; i -= 1) {
        const seconds = between(0.35, 1.1);
        silkRustle(room.ctx, out, room.white, t, seconds, between(0.04, 0.09));
        t += seconds * between(0.6, 1);
      }
      return t - at + between(2.2, 6);
    },
  },
  chalk: {
    beds: [
      { type: "lowpass", hz: 230, gain: 0.08, swell: 0.05 },
      { type: "bandpass", hz: 1100, gain: 0.012, swell: 0.07 },
    ],
    phrase: (room, at) => {
      // Someone writes a word at the far end of the board, then thinks.
      const out = place(room, between(-0.7, 0.7), 0.5);
      let t = at;
      for (let i = Math.floor(between(3, 9)); i > 0; i -= 1) {
        const seconds = between(0.09, 0.38);
        chalkStroke(room.ctx, out, room.white, t, seconds, between(0.1, 0.2));
        t += seconds + between(0.05, 0.16);
      }
      return t - at + between(2.5, 7);
    },
  },
  matcha: {
    beds: [
      { type: "bandpass", hz: 420, gain: 0.13, swell: 0.06, depth: 0.7 },
      { type: "highpass", hz: 3200, gain: 0.05, swell: 0.09, depth: 0.8 },
    ],
    phrase: (room, at) => {
      const out = place(room, between(-0.8, 0.8), 0.72);
      const base = between(2500, 4100);
      const gain = between(0.05, 0.12);
      let t = at;
      for (let i = Math.floor(between(2, 7)); i > 0; i -= 1) {
        const seconds = between(0.06, 0.16);
        const from = base * between(0.88, 1.12);
        tone(room, out, t, { from, to: from * between(0.78, 1.28), gain, seconds });
        t += seconds + between(0.03, 0.12);
      }
      return between(2.8, 8);
    },
  },
  midnight: {
    beds: [
      { type: "lowpass", hz: 260, gain: 0.13, swell: 0.05, depth: 0.5 },
      { type: "bandpass", hz: 900, gain: 0.025, swell: 0.08, depth: 0.6 },
    ],
    phrase: (room, at) => {
      const left = Math.random() < 0.6;
      const out = place(room, left ? -0.6 : 0.7, 0.45);
      const hz = left ? 4150 : 4480;
      const chirps = Math.floor(between(3, 8));
      for (let c = 0; c < chirps; c += 1) {
        for (let pulse = 0; pulse < 3; pulse += 1) {
          const t = at + c * 0.56 + pulse * 0.052;
          tone(room, out, t, { from: hz, to: hz * 0.985, gain: 0.05, seconds: 0.036 });
        }
      }
      return chirps * 0.56 + between(0.6, 3.5);
    },
  },
  manila: {
    beds: [
      { type: "bandpass", hz: 1500, q: 0.3, gain: 0.1, swell: 0.05, depth: 0.3 },
      { type: "lowpass", hz: 300, gain: 0.13, swell: 0.04 },
    ],
    phrase: (room, at) => {
      for (let i = between(2, 8); i > 0; i -= 1) {
        const out = place(room, between(-0.9, 0.9), 0.4);
        const hz = between(700, 2100);
        tone(room, out, at + between(0, 1), {
          from: hz,
          to: hz * 0.6,
          gain: between(0.02, 0.1),
          seconds: between(0.02, 0.05),
        });
      }
      return between(0.5, 1.1);
    },
  },
};

const FADE_S = 2.5;

/** Starts one theme's room tone, fading in. The returned function fades out. */
export function startAmbience(
  ctx: BaseAudioContext,
  destination: AudioNode,
  theme: DeskTheme,
): () => void {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + FADE_S);
  master.connect(destination);
  const reverb = makeReverb(ctx);
  reverb.connect(master);
  const room: Room = {
    ctx,
    dry: master,
    wet: reverb,
    noise: makeNoise(ctx),
    white: makeWhite(ctx),
  };

  const scene = SCENES[theme];
  const stops = scene.beds.map((bed) => playBed(room, bed));
  let next = ctx.currentTime + 1;
  // Look a little ahead; a suspended context freezes currentTime and with it this queue.
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 1)
      next += scene.phrase(room, Math.max(next, ctx.currentTime));
  }, 400);

  return () => {
    clearInterval(timer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
    setTimeout(() => {
      for (const stop of stops) stop();
      master.disconnect();
    }, 1800);
  };
}
