import { useSyncExternalStore } from "react";
import type { Stage } from "../../popup/stage";

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/iu;

let supported: boolean | null = null;
let stage: Promise<Stage | null> | null = null;
const listeners = new Set<() => void>();

/** True where the browser draws WebGL 2 on a real graphics chip. */
export function canRenderPaper(): boolean {
  if (supported === null) {
    try {
      const gl = document
        .createElement("canvas")
        .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      const chip = gl?.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      supported = gl !== null && !SOFTWARE.test(String(chip));
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

/** Turns every figure on the page into its flat drawing. */
function giveUpPaper() {
  supported = false;
  listeners.forEach((listener) => listener());
}

/** Like `canRenderPaper`, and follows a later change of mind. */
export function usePaper(): boolean {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, canRenderPaper);
}

/** The opening scene hands its open book over to the one on the menu. */
export const openingScene = { left: false };

export const deskAccent = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--theme-accent").trim() ||
  "#e27a5b";

/** One renderer serves every paper figure on the page. Null when it is missing or too slow. */
export async function loadPaperStage(): Promise<Stage | null> {
  if ((await stage)?.lost) stage = null;
  stage ??= import("../../popup/stage")
    .then((module) => module.Stage.create(deskAccent()))
    .catch(() => {
      giveUpPaper();
      return null;
    });
  return stage;
}
