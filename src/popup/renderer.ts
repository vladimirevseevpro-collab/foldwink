import { drawAtlas, type Print, type Rect, type Rects } from "./art";
import { FLOATS, Mesh } from "./mesh";
import { DEG, lookAt, multiply, orthographic, perspective, type Vec } from "./vec";

/**
 * A tiny WebGL 2 renderer for paper: a lamp with soft shadows, sky light that
 * darkens the folds, fibres and tooth on every sheet, and lamp light glowing
 * through thin paper. The background stays transparent, so figures stand on
 * whatever desk the page already shows.
 */

const VERTEX = `#version 300 es
in vec3 p,n;in vec2 uv,q;in vec4 c;
uniform mat4 view,lampView,skyView;
out vec3 P,N;out vec2 U,Q;out vec4 C,L,S;
void main(){P=p;N=n;U=uv;Q=q;C=c;gl_Position=view*vec4(p,1.);L=lampView*vec4(p,1.);S=skyView*vec4(p,1.);}`;

const FRAGMENT = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 P,N;in vec2 U,Q;in vec4 C,L,S;
uniform sampler2D art,grain;uniform sampler2DShadow lampMap,skyMap;
uniform vec3 eye,lamp,key0,roomLow,roomHigh;uniform vec4 lights[2];uniform vec4 creases;uniform float twoSided;
out vec4 color;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float soft(sampler2DShadow map,vec3 at,float radius,int taps,float bias){
  float lit=0.,spin=hash(gl_FragCoord.xy)*6.283;
  for(int i=0;i<taps;i++){float r=sqrt((float(i)+.5)/float(taps))*radius,a=spin+float(i)*2.39996;
    lit+=texture(map,vec3(at.xy+vec2(cos(a),sin(a))*r,at.z-bias*(1.+r*180.)));}
  return lit/float(taps);}
void main(){
  float m=C.a;bool ground=m>1.5&&m<2.5,folded=m>2.5;
  vec3 lc=L.xyz/L.w*.5+.5,sc=S.xyz/S.w*.5+.5;
  float key=soft(lampMap,lc,.013,16,.0011),open=soft(skyMap,sc,.05,18,.0016),close=soft(skyMap,sc,.014,8,.0016);
  if(ground){float dark=1.-(.42*key+.22*open+.36*close);
    color=vec4(0.,0.,0.,dark*.8*(1.-smoothstep(1.2,2.1,length(P.xz))));return;}
  vec3 n=normalize(N),V=normalize(eye-P);bool back=dot(n,V)<0.;
  vec4 t=texture(art,U);
  float a=folded?1.:t.a;a=clamp((a-.5)/max(fwidth(a),.02)+.5,0.,1.);if(a<.02)discard;
  vec3 col=t.rgb/max(t.a,.004)*C.rgb;
  float gr=texture(grain,Q*1.9).r,fine=texture(grain,Q*4.6+.3).g;
  if(m<.5&&back)col=vec3(.93,.86,.72);
  if(m>.5&&m<1.5)col=vec3(.965,.92,.82);
  if(folded&&m<4.5&&!back)col=mix(texture(art,creases.xy+creases.zw*(.01+.98*Q/.7)).rgb,mix(col,vec3(1.,.95,.85),.22),twoSided);
  if(back)n=-n;
  // Paper tooth: tilt the normal along the grain.
  float height=gr*.7+fine*.5;vec3 dx=dFdx(P),dy=dFdy(P),r1=cross(dy,n),r2=cross(n,dx);
  float det=dot(dx,r1);
  n=normalize(abs(det)*n-.003*sign(det)*(dFdx(height)*r1+dFdy(height)*r2));
  col*=.87+.17*gr+.09*fine;col=mix(col,vec3(.98,.94,.85),smoothstep(.76,.9,fine)*.13);
  col=pow(col,vec3(2.2));
  vec3 l=normalize(lamp-P);float facing=dot(n,l),fall=1./(1.+.3*min(dot(P,P),1.6));
  vec3 warm=key0*fall;
  vec3 room=mix(roomLow,roomHigh,n.y*.5+.5)*(.16+.5*open+.38*close);
  vec3 lit=col*(max(facing,0.)*key*warm+room);
  lit+=col*col*key0*max(-facing,0.)*.24*fall*mix(.35,1.,key);
  for(int i=0;i<2;i++){vec3 d=lights[i].xyz-P;float q=dot(d,d);
    lit+=col*vec3(1.,.56,.22)*lights[i].w*(1.-step(5.01,m))*(.3+.7*max(dot(n,d)/sqrt(q+.0001),0.))*(.35+.65*open)/(1.+42.*q);}
  float glow=m>4.5?m-5.:m-3.;if(folded)lit+=col*vec3(1.,.66,.3)*glow*1.5;
  lit=lit*(2.51*lit+.03)/(lit*(2.43*lit+.59)+.14);
  color=vec4(pow(lit,vec3(1./2.2))*a,a);
}`;

const DEPTH_VERTEX = `#version 300 es
in vec3 p;in vec2 uv;in vec4 c;uniform mat4 view;out vec2 U;out float M;
void main(){U=uv;M=c.a;gl_Position=view*vec4(p,1.);}`;

const DEPTH_FRAGMENT = `#version 300 es
precision mediump float;in vec2 U;in float M;uniform sampler2D art;
void main(){if(M<1.5&&texture(art,U).a<.5)discard;}`;

const LAMP: Vec = [-2.7, 3.1, 2.5];
/** Lamp light by day, moonlight at night: [by day, at night]. */
const LIGHT: Record<"key0" | "roomLow" | "roomHigh", readonly [Vec, Vec]> = {
  key0: [
    [1.75, 1.4, 0.98],
    [0.24, 0.34, 0.58],
  ],
  roomLow: [
    [0.26, 0.17, 0.12],
    [0.06, 0.07, 0.14],
  ],
  roomHigh: [
    [0.33, 0.32, 0.36],
    [0.09, 0.13, 0.25],
  ],
};
const FOV = 30 * DEG;
/** The transparent floor that only catches shadows. */
const GROUND_VERTICES = 6;

/** Night and the lanterns that burn in it. */
export interface Mood {
  night: number;
  lanterns: readonly Vec[];
}

export interface Camera {
  eye: Vec;
  target: Vec;
  up?: Vec;
}

/** r: tooth and long fibres, g: fine noise. */
function paperGrain(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const image = g.createImageData(size, size);
  let s = 7;
  const random = () =>
    ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  const layers = (
    [
      [4, 0.2],
      [16, 0.25],
      [64, 0.3],
      [170, 0.35],
    ] as const
  ).map(([n, weight]) => ({ n, weight, v: Array.from({ length: n * n }, random) }));
  const noise = ({ n, v }: (typeof layers)[number], x: number, y: number) => {
    const X = x * n;
    const Y = y * n;
    const i = X | 0;
    const j = Y | 0;
    const f = X - i;
    const h = Y - j;
    const a = f * f * (3 - 2 * f);
    const b = h * h * (3 - 2 * h);
    const at = (p: number, q: number) => v[(q % n) * n + (p % n)];
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * a;
    const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
    return top + (low - top) * b;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = (y * size + x) * 4;
      let tooth = 0;
      let last = 0;
      for (const layer of layers) {
        last = noise(layer, x / size, y / size);
        tooth += last * layer.weight;
      }
      image.data[k] = tooth * 255;
      image.data[k + 1] = random() * 140 + last * 115;
      image.data[k + 3] = 255;
    }
  g.putImageData(image, 0, 0);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 520; i++) {
    const x = random() * size;
    const y = random() * size;
    const angle = random() * 6.3;
    const length = 8 + random() * 30;
    const curl = (random() - 0.5) * 18;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    g.strokeStyle = `rgba(${random() < 0.5 ? 90 : 60},0,0,${0.25 + random() * 0.5})`;
    g.lineWidth = 0.6 + random() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + (dx * length) / 2 - dy * curl,
      y + (dy * length) / 2 + dx * curl,
      x + dx * length,
      y + dy * length,
    );
    g.stroke();
  }
  return canvas;
}

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const p = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
  }
  ["p", "n", "uv", "q", "c"].forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p) ?? "Shader did not link");
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(p),
    at: (name: string) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name));
      return cache.get(name)!;
    },
  };
}

export class PaperRenderer {
  readonly canvas = document.createElement("canvas");
  readonly mesh: Mesh;
  readonly rects: Rects;
  lost = false;
  private print: Print;
  private art: WebGLTexture;
  private gl: WebGL2RenderingContext;
  private paper;
  private depth;
  private lampMap;
  private skyMap;
  private lampView = multiply(
    orthographic(1.75, 1.75, 0.5, 9),
    lookAt(LAMP, [0, 0.2, 0], [0, 1, 0]),
  );
  private skyView = multiply(
    orthographic(1.7, 1.7, 0.1, 5),
    lookAt([0.25, 4, 0.55], [0, 0, 0], [0, 0, -1]),
  );

  /** Throws where WebGL 2 is missing or only emulated; callers then draw flat figures. */
  constructor(print: Print) {
    const gl = this.canvas.getContext("webgl2", {
      antialias: true,
      alpha: true,
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.canvas.addEventListener("webglcontextlost", () => (this.lost = true));
    this.paper = program(gl, VERTEX, FRAGMENT);
    this.depth = program(gl, DEPTH_VERTEX, DEPTH_FRAGMENT);
    const { canvas, rects } = drawAtlas(print);
    this.rects = rects;
    this.mesh = new Mesh(rects);
    this.print = print;
    this.art = this.texture(0, canvas, false);
    this.texture(1, paperGrain(), true);
    this.lampMap = this.shadowMap(2, 1536);
    this.skyMap = this.shadowMap(3, 768);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    let offset = 0;
    [3, 3, 2, 2, 4].forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, offset * 4);
      offset += size;
    });
  }

  /** Prints the sheet again for another desk, another season or the moon. */
  setPrint(print: Print) {
    const { accent, season, moon } = this.print;
    if (print.accent === accent && print.season === season && print.moon === moon) return;
    this.print = print;
    this.gl.deleteTexture(this.art);
    this.art = this.texture(0, drawAtlas(print).canvas, false);
  }

  private texture(unit: number, source: HTMLCanvasElement, repeat: boolean) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (!repeat) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    return texture;
  }

  private shadowMap(unit: number, size: number) {
    const { gl } = this;
    const map = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
    return { frame, size };
  }

  /** Waits until the graphics chip has really drawn everything. */
  finish() {
    const { gl } = this;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  /** Clears the mesh and lays the shadow-catching floor. */
  begin(): Mesh {
    const { mesh } = this;
    mesh.reset();
    const s = 2.4;
    const flat = [0, 0] as const;
    mesh.quad(
      [
        [-s, 0, s],
        [s, 0, s],
        [s, 0, -s],
        [-s, 0, -s],
      ],
      [flat, flat, flat, flat],
      [flat, flat, flat, flat],
      [0, 0, 0],
      2,
    );
    return mesh;
  }

  /** Renders the mesh into the lower left w × h pixels of `canvas`. */
  render(
    w: number,
    h: number,
    camera: Camera,
    creases: Rect,
    twoSided: number,
    { night, lanterns }: Mood,
  ) {
    const { gl, mesh, canvas, paper, depth } = this;
    if (canvas.width < w || canvas.height < h) {
      canvas.width = Math.max(canvas.width, w);
      canvas.height = Math.max(canvas.height, h);
    }
    const solid = mesh.count - GROUND_VERTICES;
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data.subarray(0, mesh.count * FLOATS), gl.DYNAMIC_DRAW);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);

    depth.use();
    gl.uniform1i(depth.at("art"), 0);
    for (const [map, view] of [
      [this.lampMap, this.lampView],
      [this.skyMap, this.skyView],
    ] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, map.frame);
      gl.viewport(0, 0, map.size, map.size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(depth.at("view"), false, view);
      gl.drawArrays(gl.TRIANGLES, GROUND_VERTICES, solid);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    paper.use();
    const view = multiply(
      perspective(FOV, w / h, 0.3, 20),
      lookAt(camera.eye, camera.target, camera.up ?? [0, 1, 0]),
    );
    gl.uniformMatrix4fv(paper.at("view"), false, view);
    gl.uniformMatrix4fv(paper.at("lampView"), false, this.lampView);
    gl.uniformMatrix4fv(paper.at("skyView"), false, this.skyView);
    gl.uniform3fv(paper.at("eye"), [...camera.eye]);
    gl.uniform3fv(paper.at("lamp"), [...LAMP]);
    for (const name of ["key0", "roomLow", "roomHigh"] as const) {
      const [day, dark] = LIGHT[name];
      gl.uniform3fv(
        paper.at(name),
        day.map((c, i) => c + (dark[i] - c) * night),
      );
    }
    gl.uniform4fv(
      paper.at("lights"),
      [0, 1].flatMap((i) => (lanterns[i] ? [...lanterns[i], 3.8 * night] : [0, 0, 0, 0])),
    );
    gl.uniform4f(paper.at("creases"), creases.x, creases.y, creases.w, creases.h);
    gl.uniform1f(paper.at("twoSided"), twoSided);
    ["art", "grain", "lampMap", "skyMap"].forEach((name, unit) =>
      gl.uniform1i(paper.at(name), unit),
    );
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.drawArrays(gl.TRIANGLES, GROUND_VERTICES, solid);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, GROUND_VERTICES);
  }
}
