/**
 * Object Name : melody
 * Description : The small tune that a puzzle plays as it is solved
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * Every puzzle has its own tune, always the same for the same puzzle. Chosen
 * cards pluck its first notes, each solved group brings in one more instrument,
 * and a win plays the whole piece. Everything stays in one pentatonic scale, so
 * it agrees with the other cues, and every voice is a soft plucked or bowed one.
 */

export type Part = "kalimba" | "bass" | "strings" | "musicBox";

/** Order in which solved groups bring the instruments in. */
export const PARTS: readonly Part[] = ["kalimba", "bass", "strings", "musicBox"];

export interface Note {
  part: Part;
  /** Start in eighth notes. */
  step: number;
  /** Length in eighth notes. */
  length: number;
  midi: number;
}

export interface Tune {
  notes: readonly Note[];
  /** The tune's first four notes, one for each chosen card. */
  opening: readonly number[];
}

export const STEP_S = 0.27;
/** A solved group answers with this much of the tune. */
export const PHRASE_STEPS = 8;
export const TUNE_STEPS = 32;
/** The last chord rings on. */
export const TUNE_SECONDS = TUNE_STEPS * STEP_S + 2.2;

const SCALE = [0, 2, 4, 7, 9];
const MIDDLE_C = 60;

/** Four bars of two chords each, as scale degrees of the bass. */
const HARMONIES = [
  [0, 4, 3, 0],
  [0, 3, 4, 0],
  [4, 0, 3, 0],
  [0, 1, 3, 0],
] as const;

/** Where the melody speaks in a bar of eight; the gaps let it breathe. */
const RHYTHMS = [
  [0, 2, 3, 4, 6],
  [0, 1, 2, 4, 6],
  [0, 2, 4, 5, 6],
  [0, 3, 4, 6, 7],
] as const;

const degree = (n: number): number =>
  MIDDLE_C + SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

function randomFrom(text: string): () => number {
  let s = 2166136261;
  for (const char of text) s = Math.imul(s ^ char.charCodeAt(0), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}

export function composeTune(seed: string): Tune {
  const random = randomFrom(seed);
  const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)];
  const harmony = pick(HARMONIES);
  const rhythm = pick(RHYTHMS);
  const answer = pick(RHYTHMS);
  const notes: Note[] = [];

  // A shape that wanders by small steps; bars one and three share it, like a refrain.
  const shape: number[] = [];
  let at = 5 + Math.floor(random() * 3);
  for (let i = 0; i < 5; i++) {
    shape.push(at);
    const step = pick([-1, 1, 1, 2, -2, -1]);
    at = at + step > 9 || at + step < 3 ? at - step : at + step;
  }

  for (let bar = 0; bar < 4; bar++) {
    const start = bar * PHRASE_STEPS;
    const last = bar === 3;
    const beats = bar % 2 ? answer : rhythm;
    beats.forEach((beat, i) => {
      const line = bar % 2 ? shape[4 - i] + (last ? 0 : 1) : shape[i];
      const closing = last && i === beats.length - 1;
      const next = beats[i + 1] ?? PHRASE_STEPS;
      notes.push({
        part: "kalimba",
        step: start + beat,
        length: closing ? 8 : next - beat,
        midi: degree(closing ? 5 : line),
      });
    });
    const root = harmony[bar] - 10;
    notes.push(
      { part: "bass", step: start, length: 3, midi: degree(root) },
      { part: "bass", step: start + 3, length: 1, midi: degree(root + 2) },
      { part: "bass", step: start + 4, length: 4, midi: degree(root + 5) },
      { part: "strings", step: start, length: last ? 12 : 8, midi: degree(harmony[bar]) },
      { part: "strings", step: start, length: last ? 12 : 8, midi: degree(harmony[bar] + 2) },
    );
    for (let i = 0; i < 4; i++)
      notes.push({
        part: "musicBox",
        step: start + i * 2 + 1,
        length: 2,
        midi: degree(harmony[bar] + (harmony[bar] > 2 ? 5 : 10) + [0, 2, 4, 2][(i + bar) % 4]),
      });
  }
  // All four meet on the last chord.
  notes.push(
    { part: "bass", step: TUNE_STEPS, length: 8, midi: degree(-10) },
    { part: "musicBox", step: TUNE_STEPS, length: 8, midi: degree(10) },
    { part: "musicBox", step: TUNE_STEPS + 1, length: 8, midi: degree(12) },
    { part: "kalimba", step: TUNE_STEPS, length: 8, midi: degree(7) },
  );

  return {
    notes,
    opening: notes
      .filter(({ part }) => part === "kalimba")
      .slice(0, 4)
      .map(({ midi }) => midi),
  };
}

const hertz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

interface Partial {
  ratio: number;
  gain: number;
  /** Seconds until it has died away. */
  ring: number;
}

/** Struck voices: partials that fade one by one, the high ones first. */
const STRUCK: Record<Exclude<Part, "strings">, readonly Partial[]> = {
  kalimba: [
    { ratio: 1, gain: 0.2, ring: 1.5 },
    { ratio: 2, gain: 0.03, ring: 0.5 },
    { ratio: 5.4, gain: 0.018, ring: 0.1 },
  ],
  bass: [
    { ratio: 1, gain: 0.24, ring: 1.1 },
    { ratio: 2, gain: 0.07, ring: 0.5 },
    { ratio: 3.9, gain: 0.02, ring: 0.12 },
  ],
  musicBox: [
    { ratio: 1, gain: 0.055, ring: 1.6 },
    { ratio: 2.76, gain: 0.012, ring: 0.5 },
  ],
};

export function playNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  part: Part,
  midi: number,
  at: number,
  seconds: number,
  loudness = 1,
): void {
  const base = hertz(midi);
  if (part === "strings") {
    const end = at + seconds;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.045 * loudness, at + Math.min(0.7, seconds / 2));
    gain.gain.setValueAtTime(0.045 * loudness, Math.max(at + seconds / 2, end - 0.4));
    gain.gain.linearRampToValueAtTime(0, end + 0.5);
    const warm = ctx.createBiquadFilter();
    warm.type = "lowpass";
    warm.frequency.value = 900;
    warm.connect(gain).connect(dest);
    for (const detune of [-6, 6]) {
      const voice = ctx.createOscillator();
      voice.type = "sawtooth";
      voice.frequency.value = base;
      voice.detune.value = detune;
      voice.connect(warm);
      voice.start(at);
      voice.stop(end + 0.55);
    }
    return;
  }
  for (const { ratio, gain: level, ring } of STRUCK[part]) {
    const voice = ctx.createOscillator();
    voice.frequency.value = base * ratio;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level * loudness, at + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + ring);
    voice.connect(gain).connect(dest);
    voice.start(at);
    voice.stop(at + ring + 0.05);
  }
}

/** A small wooden room: two soft echoes that fade into each other. */
function room(ctx: BaseAudioContext, dest: AudioNode): GainNode {
  const input = ctx.createGain();
  input.connect(dest);
  for (const [seconds, level] of [
    [0.11, 0.2],
    [0.17, 0.16],
  ]) {
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = seconds;
    const back = ctx.createGain();
    back.gain.value = 0.42;
    const soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 1800;
    const wet = ctx.createGain();
    wet.gain.value = level;
    input.connect(delay).connect(soft).connect(wet).connect(dest);
    soft.connect(back).connect(delay);
  }
  return input;
}

/** The second half of a tune: the refrain and the way home, for the short film. */
export function homeward(tune: Tune): Tune {
  const half = TUNE_STEPS / 2;
  return {
    ...tune,
    notes: tune.notes
      .filter((note) => note.step >= half)
      .map((note) => ({ ...note, step: note.step - half })),
  };
}

/** Plays the tune from its start. Returns a function that fades it out. */
export function playTune(
  ctx: BaseAudioContext,
  dest: AudioNode,
  tune: Tune,
  { parts, steps, at }: { parts: number; steps: number; at: number },
): () => void {
  const voices = new Set(PARTS.slice(0, parts));
  const out = ctx.createGain();
  out.connect(dest);
  const input = room(ctx, out);
  for (const note of tune.notes) {
    const inside = note.step < steps || steps >= TUNE_STEPS;
    if (!inside || !voices.has(note.part)) continue;
    playNote(
      ctx,
      input,
      note.part,
      note.midi,
      at + note.step * STEP_S,
      Math.min(note.length, steps >= TUNE_STEPS ? 99 : steps - note.step) * STEP_S,
    );
  }
  return () => {
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    out.gain.linearRampToValueAtTime(0, now + 0.35);
    setTimeout(() => out.disconnect(), 450);
  };
}
