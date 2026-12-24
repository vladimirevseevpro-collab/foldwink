/** Silk sliding over silk: airy noise that swells, brightens and dies away. */
export function silkRustle(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noise: AudioBuffer,
  at: number,
  seconds: number,
  gain: number,
): void {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.6;
  const from = 1500 + Math.random() * 700;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.linearRampToValueAtTime(from * 2.3, at + seconds * 0.55);
  filter.frequency.linearRampToValueAtTime(from * 0.9, at + seconds);
  const level = ctx.createGain();
  level.gain.setValueAtTime(0.0001, at);
  // Fine irregular ripples: the weave catching on itself.
  const steps = Math.max(5, Math.round(seconds / 0.022));
  for (let i = 1; i <= steps; i += 1) {
    const u = i / steps;
    level.gain.linearRampToValueAtTime(
      Math.max(0.0001, gain * Math.sin(Math.PI * u) ** 1.4 * (0.72 + Math.random() * 0.28)),
      at + u * seconds,
    );
  }
  source.connect(filter).connect(level).connect(dest);
  source.start(at, Math.random() * 0.2, seconds + 0.02);
}

/** Lengths in seconds of the rustles that replace paper cues on silk. */
export const SILK_CUES: Readonly<Record<string, readonly number[]>> = {
  select: [0.16],
  deselect: [0.11],
  tabReveal: [0.3],
  submit: [0.26],
  shuffle: [0.3, 0.42],
};
