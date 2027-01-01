import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  getSoundSettings,
  playSound,
  playTuneNote,
  playTuneSoFar,
  quietTune,
  recordTune,
  setAmbienceEnabled,
  setSoundMuted,
  setSoundVolume,
  syncAmbience,
  type SoundEvent,
} from "./sound";

/**
 * Thin React layer over `sound.ts`. Components never instantiate Audio or
 * AudioContext directly — they always go through `playSound` here.
 */

const listeners = new Set<() => void>();

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notify(): void {
  for (const l of listeners) l();
}

interface SettingsSnapshot {
  muted: boolean;
  volume: number;
  ambience: boolean;
}

let snapshot: SettingsSnapshot = getSoundSettings();

function getSnapshot(): SettingsSnapshot {
  return snapshot;
}

function refresh(): void {
  snapshot = getSoundSettings();
  notify();
}

export function useSoundSettings(): {
  muted: boolean;
  volume: number;
  ambience: boolean;
  toggleMute: () => void;
  toggleAmbience: () => void;
  setVolume: (v: number) => void;
} {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const toggleMute = useCallback(() => {
    setSoundMuted(!s.muted);
    syncAmbience();
    refresh();
  }, [s.muted]);
  const toggleAmbience = useCallback(() => {
    setAmbienceEnabled(!s.ambience);
    syncAmbience();
    refresh();
  }, [s.ambience]);
  const setVolume = useCallback((v: number) => {
    setSoundVolume(v);
    refresh();
  }, []);
  return {
    muted: s.muted,
    volume: s.volume,
    ambience: s.ambience,
    toggleMute,
    toggleAmbience,
    setVolume,
  };
}

import type { PlaySoundOptions } from "./sound";

export type { PlaySoundOptions };

export function useSound(): (event: SoundEvent, options?: PlaySoundOptions) => void {
  return useCallback((event: SoundEvent, options?: PlaySoundOptions) => {
    playSound(event, options);
  }, []);
}

/** The tune of one puzzle. Like every sound, it is silent while muted. */
export function useTune(seed: string): {
  pluck: (index: number) => void;
  play: (options: { parts: number; whole: boolean; eventKey: string }) => void;
  quiet: () => void;
  record: () => ReturnType<typeof recordTune>;
} {
  return useMemo(
    () => ({
      pluck: (index) => playTuneNote(seed, index),
      play: (options) => playTuneSoFar(seed, options),
      quiet: quietTune,
      record: () => recordTune(seed),
    }),
    [seed],
  );
}
