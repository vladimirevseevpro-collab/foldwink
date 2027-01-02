import "../../src/styles/index.css";
import { Stage, birdPose, growthPose, type View } from "../../src/popup/stage";

import { boardFlight } from "../../src/popup/flight";

/** Draws any list of views side by side, for looking at figures outside the game. */
const stage = Stage.create("#e27a5b");

async function show(items: { w: number; h: number; view: View }[]) {
  const ready = await stage;
  document.querySelectorAll("canvas").forEach((canvas) => canvas.remove());
  for (const { w, h, view } of items) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    document.body.append(canvas);
    ready.draw(canvas.getContext("2d")!, view);
  }
}

Object.assign(window, { show, birdPose, growthPose, boardFlight });
