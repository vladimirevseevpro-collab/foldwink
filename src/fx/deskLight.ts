/**
 * The desk under a moving lamp: one full-screen WebGL pass, no library.
 *
 * The painted desk image doubles as its own height map (dark grain = groove),
 * so the lamp picks out real relief and lacquer highlights. The lamp follows
 * the pointer or the phone's tilt, and a solved group sends a ripple of light
 * across the surface. Frames are drawn only while something moves; an idle
 * desk costs nothing. Without WebGL the CSS desk underneath simply stays.
 */

const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform sampler2D tex;
uniform vec2 res, texRes, lamp;
uniform vec3 lampColor, shade, waveColor, wave;
uniform float dim;
// Seconds of slow movement under a cloth; 0 = the desk lies still.
uniform float sway;

float height(vec2 uv) { return dot(texture2D(tex, uv).rgb, vec3(0.35, 0.5, 0.15)); }

void main() {
  vec2 screen = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 pos = (screen - 0.5 * res) / res.y;
  float cover = max(res.x / texRes.x, res.y / texRes.y) * 1.05;
  vec2 uv = (screen - 0.5 * res - lamp * -0.008 * res.y) / (texRes * cover) + 0.5;
  vec2 px = 1.3 / texRes;
  float breath = min(1.0, sway * 0.25);
  vec2 fold = vec2(sin(pos.y * 4.1 + pos.x * 2.3 + sway * 0.52), sin(pos.x * 3.4 - pos.y * 1.9 - sway * 0.41));
  uv += fold * 0.007 * breath;

  float gx = height(uv + vec2(px.x, 0.0)) - height(uv - vec2(px.x, 0.0));
  float gy = height(uv + vec2(0.0, px.y)) - height(uv - vec2(0.0, px.y));
  vec2 slope = vec2(gx, gy) * 5.0;

  slope += fold.yx * 0.11 * breath;

  // Ripple: a travelling ridge that bends the normals and carries colour.
  vec2 away = pos - wave.xy;
  float d = length(away);
  float ring = 0.0;
  if (wave.z >= 0.0) {
    float edge = (d - wave.z * 1.7) * 6.5;
    ring = exp(-edge * edge) * (1.0 - wave.z);
    slope += normalize(away + 1e-4) * ring * edge * 0.9;
  }

  vec3 n = normalize(vec3(-slope, 1.0));
  vec3 toLamp = vec3(vec2(0.0, -0.1) + lamp * vec2(0.5 * res.x / res.y, 0.42) - pos, 0.5);
  float dist2 = dot(toLamp, toLamp);
  vec3 l = normalize(toLamp);
  float falloff = 1.0 / (0.55 + 1.9 * dist2);
  float diffuse = max(dot(n, l), 0.0) * falloff;
  float gloss = pow(max(normalize(l + vec3(0.0, 0.0, 1.0)).z * n.z + dot(n.xy, normalize(l + vec3(0.0, 0.0, 1.0)).xy), 0.0), 60.0);

  // Lift the shadows painted into the image so the lamp can reach the corners.
  vec3 wood = pow(texture2D(tex, uv).rgb, vec3(0.74));
  vec3 color = mix(wood, shade, dim) * (0.2 + diffuse * mix(vec3(1.0), lampColor, 0.55) * 1.15);
  color += lampColor * gloss * falloff * (0.025 + 0.16 * height(uv));
  color += waveColor * ring * (0.1 + 0.55 * wood);
  gl_FragColor = vec4(color, 1.0);
}`;

const WAVE_MS = 1300;
const MAX_WIDTH = 1600;

type Rgb = [number, number, number];
interface Desk {
  move(x: number, y: number): void;
  ripple(x: number, y: number, color: string): void;
  sway(seconds: number): void;
}

let current: Desk | null = null;

/** Lamp target, both axes in [-1, 1]. */
export function moveDeskLamp(x: number, y: number): void {
  current?.move(x, y);
}

/** Sends a ring of light over the desk from a viewport point. */
export function rippleDesk(x: number, y: number, color: string): void {
  current?.ripple(x, y, color);
}

/** Moves the cloth to its shape at this second. */
export function swayDesk(seconds: number): void {
  current?.sway(seconds);
}

export function parseHex(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16) || 0;
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** Starts the lamp on a canvas inside `.fw-desk`. Returns the cleanup function. */
export function startDeskLight(canvas: HTMLCanvasElement): () => void {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  const host = canvas.parentElement;
  if (!gl || !host) return () => undefined;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!program || !shader) return () => undefined;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  if (!program) return () => undefined;
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => undefined;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniform = {
    res: at("res"),
    lamp: at("lamp"),
    wave: at("wave"),
    waveColor: at("waveColor"),
    sway: at("sway"),
  };

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, key, value);

  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const lamp = { x: 0, y: 0, tx: 0, ty: 0 };
  const wave = { x: 0, y: 0, start: -1 };
  let ready = false;
  let disposed = false;
  let frame = 0;
  let last = 0;

  const draw = (now: number) => {
    const age = wave.start < 0 ? -1 : (now - wave.start) / WAVE_MS;
    if (age >= 1) wave.start = -1;
    gl.uniform2f(uniform.lamp, lamp.x, lamp.y);
    gl.uniform3f(uniform.wave, wave.x, wave.y, age >= 1 ? -1 : age);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (now: number) => {
    frame = 0;
    // Exponential easing by elapsed time: settles in about half a second.
    const ease = 1 - Math.exp((-12 * Math.min(100, last ? now - last : 16)) / 1000);
    last = now;
    lamp.x += (lamp.tx - lamp.x) * ease;
    lamp.y += (lamp.ty - lamp.y) * ease;
    draw(now);
    const moving = Math.abs(lamp.tx - lamp.x) + Math.abs(lamp.ty - lamp.y) > 0.008;
    if (moving || wave.start >= 0) wake();
    else last = 0;
  };
  const wake = () => {
    if (!frame && ready && !still && !document.hidden) frame = requestAnimationFrame(tick);
  };
  const redraw = () => {
    if (ready) draw(performance.now());
  };

  const resize = () => {
    const scale = Math.min(1, MAX_WIDTH / window.innerWidth);
    canvas.width = Math.round(window.innerWidth * scale);
    canvas.height = Math.round(window.innerHeight * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniform.res, canvas.width, canvas.height);
    redraw();
  };

  const loadDesk = () => {
    const style = getComputedStyle(host);
    const list = (name: string) => style.getPropertyValue(name).split(",").map(Number);
    // The computed background is absolute; the raw variable would be relative to
    // the stylesheet and break when the game runs from a sub-folder.
    const base = host.querySelector(".fw-desk-base");
    const url = base
      ? /url\(["']?([^"')]+)["']?\)\s*$/u.exec(getComputedStyle(base).backgroundImage)?.[1]
      : undefined;
    if (!url) return;
    const image = new Image();
    image.onload = () => {
      if (disposed || gl.isContextLost()) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      const [lr, lg, lb] = list("--fw-lamp");
      const [sr, sg, sb] = list("--desk-shade");
      gl.uniform2f(at("texRes"), image.naturalWidth, image.naturalHeight);
      gl.uniform3f(at("lampColor"), lr / 255, lg / 255, lb / 255);
      gl.uniform3f(at("shade"), sr / 255, sg / 255, sb / 255);
      gl.uniform1f(at("dim"), Number(style.getPropertyValue("--desk-lit-dim")) || 0);
      gl.uniform1f(at("sway"), 0);
      ready = true;
      redraw();
      host.dataset.lit = "true";
    };
    image.src = url;
  };

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      wave.start = -1;
    } else redraw();
  };
  const onLost = () => {
    ready = false;
    delete host.dataset.lit;
  };
  const themes = new MutationObserver(loadDesk);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);
  resize();
  loadDesk();

  const desk: Desk = {
    move(x, y) {
      lamp.tx = x;
      lamp.ty = y;
      wake();
    },
    sway(seconds) {
      if (!ready || still) return;
      gl.uniform1f(uniform.sway, seconds);
      // A running frame draws it anyway.
      if (!frame) redraw();
    },
    ripple(x, y, color) {
      if (still) return;
      wave.x = (x - window.innerWidth / 2) / window.innerHeight;
      wave.y = y / window.innerHeight - 0.5;
      wave.start = performance.now();
      gl.uniform3f(uniform.waveColor, ...parseHex(color));
      wake();
    },
  };
  current = desk;

  return () => {
    disposed = true;
    if (current === desk) current = null;
    cancelAnimationFrame(frame);
    themes.disconnect();
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onLost);
    delete host.dataset.lit;
  };
}
