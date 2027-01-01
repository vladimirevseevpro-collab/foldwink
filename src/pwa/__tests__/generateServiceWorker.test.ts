import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateServiceWorker } from "../../../scripts/generate-service-worker";

describe("generated service worker", () => {
  let outDir = "";
  const worker = async () => {
    await generateServiceWorker({ outDir, base: "./" });
    return readFile(join(outDir, "sw.js"), "utf8");
  };

  beforeEach(async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    outDir = await mkdtemp(join(tmpdir(), "foldwink-sw-"));
    await mkdir(join(outDir, "assets"));
    await mkdir(join(outDir, "runtime-content/v1"), { recursive: true });
    await writeFile(join(outDir, "index.html"), "<html></html>");
    await writeFile(join(outDir, "assets/index-AAAAAAAA.js"), "1");
    await writeFile(join(outDir, "runtime-content/v1/manifest.en.json"), "{}");
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(outDir, { recursive: true, force: true });
  });

  it("stays the same for the same build", async () => {
    expect(await worker()).toBe(await worker());
  });

  it("changes when only puzzles change, so returning players get them", async () => {
    const before = await worker();
    await writeFile(join(outDir, "runtime-content/v1/manifest.en.json"), '{"new":1}');
    expect(await worker()).not.toBe(before);
  });
});
