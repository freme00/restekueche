import { type Art, type Box, type Mesh, STRIDE, TABLE } from './puppet';

// Malt das Netz einer Gliederpuppe (puppet.ts) mit WebGL auf eine Leinwand. Nur fürs Web.

/** Eine Zeichnung: Grundbild, Atlas mit den Teilen, Bildausschnitt; still = fertiges Standbild, falls es ohne WebGL gehen muss. */
export type Picture = { plate: string; atlas: string; art: Art; box: Box; still?: string };

const VERT = `attribute vec2 p;attribute vec4 q;attribute vec2 a;uniform vec4 b;varying vec4 t;varying vec2 k;
void main(){t=q;k=a;gl_Position=vec4((p.x-b.x)/b.z*2.-1.,1.-(p.y-b.y)/b.w*2.,0.,1.);}`;
// Verkleinern wie ein gutes Bildprogramm: vier Proben im Bildpunkt (d = seine Größe in Bildeinheiten, k.y = Maßstab
// im Atlas), dazu vier außen herum zum Nachschärfen. So bleiben feine Haarlinien auch am Handy klar und ruhig.
const FRAG = `precision highp float;uniform sampler2D s;uniform vec2 d;varying vec4 t;varying vec2 k;
vec4 g(vec2 o){return texture2D(s,t.xy+o)+texture2D(s,t.xy-o);}
void main(){vec2 e=d*k.y;
vec4 c=(g(e*vec2(.125,.375))+g(e*vec2(.375,-.125)))*.25,w=(g(vec2(e.x,0.))+g(vec2(0.,e.y)))*.25;
c=clamp(c+(c-w)*.45,0.,1.);c.rgb=min(c.rgb,c.a);gl_FragColor=c*texture2D(s,t.zw).a*k.x;}`;

const loaded = new Map<string, Promise<HTMLImageElement>>();
/** Das Bild mit allen Teilen, je Zeichnung einmal geladen. */
export function loadAtlas(src: string) {
  const old = loaded.get(src);
  if (old) return old;
  const next = new Promise<HTMLImageElement>((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => { loaded.delete(src); no(new Error('Vickys Bild lässt sich nicht laden')); };
    im.src = src;
  });
  loaded.set(src, next);
  return next;
}

export type Painter = { paint: (m: Mesh) => void; free: () => void };

function webgl(cv: HTMLCanvasElement, im: HTMLImageElement, { art, box }: Picture, again: () => void): Painter | null {
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  let px: WebGLUniformLocation | null = null;
  const init = () => {
    const pr = gl.createProgram();
    if (!pr) return false;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type);
      if (!sh) return false;
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    px = gl.getUniformLocation(pr, 'd');
    gl.uniform4f(gl.getUniformLocation(pr, 'b'), box.x, box.y, box.w, box.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    for (const [name, size, at] of [['p', 2, 0], ['q', 4, 2], ['a', 2, 6]] as const) {
      const l = gl.getAttribLocation(pr, name);
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, STRIDE * 4, at * 4);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    return gl.getError() === gl.NO_ERROR;
  };
  let ready = init();
  if (!ready) return null;
  // iOS nimmt einer Seite im Hintergrund manchmal die Grafik weg: danach alles neu aufbauen
  const lost = (e: Event) => { e.preventDefault(); ready = false; };
  const back = () => { ready = init(); again(); };
  cv.addEventListener('webglcontextlost', lost); cv.addEventListener('webglcontextrestored', back);
  return {
    paint(m) {
      if (!ready) return;
      const k = box.w / cv.width, edge = Math.round(((TABLE - box.y) / box.h) * cv.height);
      gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(px, k / art.w, k / art.h);
      gl.bufferData(gl.ARRAY_BUFFER, m.v.subarray(0, m.nv * STRIDE), gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i.subarray(0, m.ni), gl.DYNAMIC_DRAW);
      // was hinter dem Tisch ist, endet an der Tischkante
      if (m.behind) {
        gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - edge, cv.width, edge);
        gl.drawElements(gl.TRIANGLES, m.behind, gl.UNSIGNED_SHORT, 0);
        gl.disable(gl.SCISSOR_TEST);
      }
      gl.drawElements(gl.TRIANGLES, m.ni - m.behind, gl.UNSIGNED_SHORT, m.behind * 2);
    },
    free() {
      cv.removeEventListener('webglcontextlost', lost); cv.removeEventListener('webglcontextrestored', back);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** Ohne WebGL: das Standbild als Hintergrund der Leinwand, fertig mitgeliefert oder aus denselben Teilen zusammengesetzt. */
function flat(cv: HTMLCanvasElement, im: HTMLImageElement, { art: { sprites }, box, still }: Picture): Painter {
  const show = (src: string) => { cv.style.background = `url(${src}) 0 0 / 100% 100% no-repeat`; };
  const size = (n: string) => { const s = sprites[n]; return [s[4], s[5], s[2] / s[6], s[3] / s[6]] as const; };
  const part = (c: CanvasRenderingContext2D, n: string) => { const s = sprites[n]; c.drawImage(im, s[0], s[1], s[2], s[3], ...size(n)); };
  const o = document.createElement('canvas'), c = o.getContext('2d');
  if (still) show(still);
  else if (c) {
    o.width = box.w; o.height = box.h; c.translate(-box.x, -box.y);
    for (const n of ['star0', 'star1', 'star2', 'plant', 'c_dot2', 'c_dot1', 'c_puff', 'c_heart', 'bun', 'ear0', 'ear1', 'hoop0', 'hoop1', 'neck', 'torso', 'face']) part(c, n);
    for (const e of [0, 1]) {
      const eye = document.createElement('canvas'), x = eye.getContext('2d'), b = `ball${e}`, s = sprites[b];
      if (!x) continue;
      eye.width = s[2]; eye.height = s[3]; x.setTransform(s[6], 0, 0, s[6], -s[4] * s[6], -s[5] * s[6]);
      part(x, b); x.globalCompositeOperation = 'source-atop'; part(x, `iris${e}`); part(x, `glint${e}`);
      c.drawImage(eye, ...size(b)); part(c, `lid${e}_0`);
    }
    for (const n of ['nose', 'm0', 'brow0', 'brow1', 'cap', 'lockL', 'lockR', 'armB', 'up0', 'arm0']) part(c, n);
    show(o.toDataURL());
  }
  return { paint() {}, free() {} };
}

/** again wird gerufen, wenn neu gezeichnet werden muss (nach verlorener Grafik). */
export const painter = (cv: HTMLCanvasElement, im: HTMLImageElement, pic: Picture, again: () => void): Painter => webgl(cv, im, pic, again) ?? flat(cv, im, pic);
