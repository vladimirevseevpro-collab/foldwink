/**
 * Chalk on slate, synthesised: a soft click where the stick lands, then a dry
 * scrape that stutters as the chalk grips and slips.
 */
export function chalkStroke(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noise: AudioBuffer,
  at: number,
  seconds: number,
  gain: number,
): void {
  const layer = (
    type: BiquadFilterType,
    hz: number,
    q: number,
  ): [AudioBufferSourceNode, GainNode] => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    const level = ctx.createGain();
    source.connect(filter).connect(level).connect(dest);
    return [source, level];
  };

  // The board answers the touch with a low, woody knock.
  const [knock, knockLevel] = layer("bandpass", 420 + Math.random() * 120, 3);
  knockLevel.gain.setValueAtTime(gain * 2.2, at);
  knockLevel.gain.exponentialRampToValueAtTime(0.0001, at + 0.045);
  knock.start(at, Math.random() * 0.2, 0.06);

  // Two voices: the dry body of the scrape and a thin gritty edge on top.
  const tone = 2300 + Math.random() * 900;
  const [scrape, level] = layer("bandpass", tone, 1.1);
  const [grit, gritLevel] = layer("bandpass", tone * 2.1, 3.5);
  level.gain.setValueAtTime(0.0001, at);
  gritLevel.gain.setValueAtTime(0.0001, at);
  const grains = Math.max(3, Math.round(seconds / 0.011));
  for (let i = 1; i <= grains; i += 1) {
    const u = i / grains;
    const swell = Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1));
    const grip = 0.25 + Math.random() * 0.75;
    const t = at + u * seconds;
    level.gain.linearRampToValueAtTime(Math.max(0.0001, gain * swell * grip), t);
    gritLevel.gain.linearRampToValueAtTime(Math.max(0.0001, gain * 0.7 * swell * grip ** 2), t);
  }
  for (const [source, envelope] of [
    [scrape, level],
    [grit, gritLevel],
  ] as const) {
    envelope.gain.linearRampToValueAtTime(0.0001, at + seconds + 0.012);
    source.start(at, Math.random() * 0.2, seconds + 0.02);
  }
}

/** Lengths in seconds of the strokes that replace paper cues on the chalkboard. */
export const CHALK_CUES: Readonly<Record<string, readonly number[]>> = {
  select: [0.11],
  deselect: [0.05],
  tabReveal: [0.09, 0.06],
  submit: [0.34],
  shuffle: [0.12, 0.09, 0.14, 0.1],
};

/** A solved group is also "written" on the board, over the usual chime. */
export const CHALK_SOLVE = [0.2, 0.13, 0.26, 0.17, 0.42] as const;
