// 가구와 소품. 모든 가구는 +z 방향이 앞면이고, 바닥 중앙이 원점입니다.
import * as THREE from 'three';
import { mergeGeometries } from './BufferGeometryUtils.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';

const texCache = {};
// 아이폰(사파리 계열)은 추적 방지 때문에 코드로 그린 그림에 알록달록한 점을 섞습니다. 그래서 모든 그림을 bake.py로 미리 구워 둔 파일로 바꿔 끼웁니다
const baking = self.PUPPY_BAKE;
export function baked(name, t) { name = name.replace(/\W/g, ''); if (baking) { baking[name] = t.image; return; } const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = `./tex/${name}.webp?v=2`; }
// 그림판을 아예 거치지 않고 점마다 색을 계산한 그림. 안개와 불빛처럼 부드럽게 번지는 것에 씁니다
export function mathTex(key, w, h, f) {
  if (texCache[key]) return texCache[key]; const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a] = f(x + .5, y + .5), i = (y * w + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = Math.max(0, Math.min(255, Math.round(a * 255))); }
  const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return texCache[key] = t;
}
export function canvasTex(key, w, h, draw, rep) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  baked(key, t);
  if (rep) t.repeat.set(rep[0], rep[1]);
  return texCache[key] = t;
}
const plaid = c => canvasTex('plaid' + c, 128, 128, (g, w) => {
  g.fillStyle = '#fff3da'; g.fillRect(0, 0, w, w); g.fillStyle = c;
  g.globalAlpha = .55; g.fillRect(0, 0, 64, 128); g.fillRect(0, 0, 128, 64); g.globalAlpha = .5; g.fillStyle = '#fff'; for (const p of [30, 94]) { g.fillRect(p, 0, 3, 128); g.fillRect(0, p, 128, 3); }
  for (let y = 0; y < w; y += 4) for (let x = (y / 4 % 2) * 4; x < w; x += 8) { g.globalAlpha = .07; g.fillStyle = '#5a2a10'; g.fillRect(x, y, 4, 4); }
}, [4, 4]);

// ---- 캐릭터 그림과 같은 결: 손으로 칠한 질감 + 픽셀 단위 명암 + 짙은 외곽선 ----
const TX = 210; // 1m에 들어가는 점의 수. 캐릭터 그림의 점 크기와 같게 맞춘 값
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const PAINT = {
  // 회색 그림을 만들어 물건 색에 곱합니다 (0.5가 원래 색)
  paint(g, w) { base(g, w, 137); for (let i = 0; i < 260; i++) stroke(g, w, rnd() * w, rnd() * w, 10 + rnd() * 34, 2 + rnd() * 5, rnd() * .6 - .3, rnd() < .5 ? 255 : 0, .035); },
  wood(g, w) { base(g, w, 130); for (let y = 0; y < w; y += 3) { g.strokeStyle = `rgba(${rnd() < .5 ? '40,10,0' : '255,240,210'},${.05 + rnd() * .13})`; g.lineWidth = 1 + rnd() * 2; const a = rnd() * 6, k = 1 + (rnd() * 2 | 0); for (const o of [0, w, -w]) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + o + Math.sin(x / w * 6.283 * k + a) * 3); g.stroke(); } } for (let i = 0; i < 3; i++) { const x = rnd() * w, y = 30 + rnd() * (w - 60); for (let r = 9; r > 1; r -= 2.4) { g.strokeStyle = 'rgba(50,15,0,.2)'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y, r * 1.9, r, 0, 0, 7); g.stroke(); } } },
  cloth(g, w) { base(g, w, 134); for (let y = 0; y < w; y += 4) for (let x = 0; x < w; x += 4) { const o = (x / 4 + y / 4) % 2; g.fillStyle = o ? 'rgba(255,255,255,.075)' : 'rgba(0,0,0,.06)'; g.fillRect(x, y, 3, 3); } for (let i = 0; i < 26; i++) stroke(g, w, rnd() * w, rnd() * w, 30 + rnd() * 50, 6 + rnd() * 10, 1.1 + rnd() * .7, rnd() < .5 ? 255 : 0, .045); },
  leaf(g, w) { base(g, w, 104); for (let i = 0; i < 620; i++) { const x = rnd() * w, y = rnd() * w, l = i / 620, v = 60 + l * 190 | 0, a = rnd() * 6.28; for (const ox of [0, w, -w]) for (const oy of [0, w, -w]) { if (x + ox < -20 || x + ox > w + 20 || y + oy < -20 || y + oy > w + 20) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = `rgba(${v},${v},${v * .8 | 0},.8)`; g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(0, -7, 11, 0); g.quadraticCurveTo(0, 7, -11, 0); g.fill(); g.strokeStyle = 'rgba(20,30,10,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); g.restore(); } } },
  gloss(g, w) { base(g, w, 128); for (let i = 0; i < 90; i++) stroke(g, w, rnd() * w, rnd() * w, 20 + rnd() * 40, 2 + rnd() * 4, 1.57, rnd() < .5 ? 255 : 0, .03); },
  brick(g, w) { base(g, w, 118); for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { const v = 118 + rnd() * 34 | 0, x = i * w / 2 + (r % 2) * w / 4, y = r * w / 4; g.fillStyle = `rgb(${v},${v},${v})`; rr(g, x + 3, y + 3, w / 2 - 6, w / 4 - 6, 10); g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, x + 6, y + 5, w / 2 - 14, 6, 3); g.fillStyle = 'rgba(0,0,0,.13)'; rr(g, x + 6, y + w / 4 - 12, w / 2 - 12, 7, 3); } },
  roof(g, w) { base(g, w, 90); for (let r = 0; r < 5; r++) for (let i = -1; i < 5; i++) { const s = w / 4, x = i * s + (r % 2) * s / 2, y = r * w / 4 - 8, v = 116 + rnd() * 30 | 0; const q = g.createLinearGradient(0, y, 0, y + w / 4 + 10); q.addColorStop(0, `rgb(${v - 45},${v - 45},${v - 40})`); q.addColorStop(.75, `rgb(${v + 14},${v + 14},${v + 14})`); q.addColorStop(1, `rgb(${v + 40},${v + 40},${v + 40})`); g.fillStyle = q; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 1, y + w / 4 - 8); g.quadraticCurveTo(x + s / 2, y + w / 4 + 18, x + s - 1, y + w / 4 - 8); g.lineTo(x + s - 1, y); g.fill(); g.strokeStyle = 'rgba(40,0,10,.35)'; g.lineWidth = 2; g.stroke(); } },
};
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const base = (g, w, v) => { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, 0, w, w); };
export const stroke = (g, w, x, y, l, t, a, v, o) => { g.strokeStyle = `rgba(${v},${v},${v},${o})`; g.lineWidth = t; g.lineCap = 'round'; for (const ox of [0, w, -w]) for (const oy of [0, w, -w]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } };
export const clock = { value: 0 };
// 시간과 날씨: 그림 캐릭터와 외곽선처럼 조명을 받지 않는 것들에 입히는 색과 안개
export const air = { tint: { value: new THREE.Vector3(1, 1, 1) }, fogC: { value: new THREE.Vector3(1, 1, 1) }, fogR: { value: new THREE.Vector2(34, 75) } };
export const AIR = `uniform vec3 tint,fogC;uniform vec2 fogR;vec3 airy(vec3 c){return mix(c*tint,fogC,smoothstep(fogR.x,fogR.y,1./gl_FragCoord.w));}\n`;
export const wind = { value: 1 }; // 집 안에서는 바람이 없어 화분이 흔들리지 않습니다
// 벚꽃: 다섯 장 꽃잎이 겹겹이 뭉친 그림
PAINT.sakura = (g, w) => { base(g, w, 92); for (let i = 0; i < 250; i++) { const x = rnd() * w, y = rnd() * w, l = i / 250, v = 118 + l * 125 | 0, a = rnd() * 6.28, r = 9 + rnd() * 5; for (const ox of [0, w, -w]) for (const oy of [0, w, -w]) { if (x + ox < -20 || x + ox > w + 20 || y + oy < -20 || y + oy > w + 20) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.fillStyle = `rgb(${v},${v},${v})`; g.strokeStyle = 'rgba(70,20,40,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * .62, -r * .4, -r * .5, -r * 1.05, -r * .12, -r); g.lineTo(0, -r * .84); g.lineTo(r * .12, -r); g.bezierCurveTo(r * .5, -r * 1.05, r * .62, -r * .4, 0, 0); g.fill(); g.stroke(); } g.fillStyle = 'rgba(90,30,55,.55)'; g.beginPath(); g.arc(0, 0, 1.9, 0, 7); g.fill(); g.restore(); } } };
PAINT.bloom = PAINT.paint; const SWAY = { sakura: ['smoothstep(.25,2.2,position.y)', 1],  leaf: ['smoothstep(.25,2.2,position.y)', 1], bloom: ['smoothstep(.02,.42,position.y)', 2.1] };
const mats = {}, WARP = { sakura: .8, roof: 1.15, brick: .95, leaf: 1.1 };
export function mat(kind, map) {
  const key = kind + (map ? map.uuid : ''); if (mats[key]) return mats[key];
  let t = map; if (!t) { const c = document.createElement('canvas'); c.width = c.height = 256; PAINT[kind](c.getContext('2d'), 256); t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; baked('paint_' + kind, t); }
  const m = new THREE.MeshLambertMaterial({ vertexColors: !map });
  const S = { sakura: .06, leaf: .1, gloss: .5, paint: .2, wood: .22, cloth: .06, brick: .08, roof: .22 }[kind] ?? .15;
  m.onBeforeCompile = s => {
    s.uniforms.pt = { value: t }; s.uniforms.clk = clock; s.uniforms.wind = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 af;attribute vec2 buv;varying vec4 vAf;varying vec2 vB;varying vec3 vW;uniform float clk,wind;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vAf=af;vB=buv;${SWAY[kind] ? `vec4 q0=modelMatrix*vec4(position,1.);float sw=wind*${SWAY[kind][0]}*${SWAY[kind][1].toFixed(1)};transformed.x+=sin(clk*1.5+q0.x*.8+position.y*1.6)*.035*sw;transformed.z+=cos(clk*1.2+q0.z*.9+position.y)*.025*sw;` : ''}vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D pt;varying vec4 vAf;varying vec2 vB;varying vec3 vW;`).replace('#include <color_fragment>', `#include <color_fragment>
vec3 tx=texture2D(pt,vB).rgb;${map ? 'diffuseColor.rgb*=tx;' : 'tx=mix(vec3(' + ({ sakura: .5, leaf: .5, roof: .52, brick: .54 }[kind] ?? .53) + '),tx,' + ({ sakura: .36, leaf: .3, roof: .5, brick: .42, wood: .42 }[kind] ?? .4) + ');diffuseColor.rgb*=pow(tx*2.,vec3(1.6));'}
float hl=0.;
if(vAf.z>0.){vec4 A=abs(vAf);float up=step(0.,vAf.w);vec2 p=(floor(A.xy*${TX}.)+.5)/${TX}.;vec2 e=min(p,A.zw-p);float m=min(A.z,A.w),k=min(1.,m*7.);
 float dn=smoothstep(.0,min(.34,A.w*.55),p.y);dn=mix(1.,dn,up);diffuseColor.rgb*=mix(vec3(.86,.77,.77),vec3(1.05),dn*k+1.-k);
 float ed=min(e.x,e.y);diffuseColor.rgb*=1.-.12*k*(1.-smoothstep(0.,.09,ed));
 if(m>.05){hl=(1.-step(.011,A.w-p.y))*.3+(1.-step(.011,p.x))*.08;}}`)
      .replace('#include <opaque_fragment>', `
vec3 N=normalize(normal),V=normalize(vViewPosition);float fr=pow(1.-max(dot(N,V),0.),3.);
vec3 H=normalize(V+normalize((viewMatrix*vec4(.35,1.,.45,0.)).xyz));float sp=pow(max(dot(N,H),0.),${kind === 'gloss' ? '46.' : '18.'});sp=smoothstep(.25,.75,sp+(tx.r-.5)*.5);
outgoingLight+=diffuseColor.rgb*hl*.55+(diffuseColor.rgb*.6+vec3(.25,.2,.2))*sp*${S}+fr*(diffuseColor.rgb*.5+vec3(.05,.03,.05))*.45;
float lu=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=mix(vec3(lu),outgoingLight,1.12);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => kind + !!map; return mats[key] = m;
}
const inkMat = kind => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { clk: clock, wind, ...air }, vertexShader: `attribute vec3 sm;attribute vec3 color;varying vec3 vC;uniform float clk,wind;void main(){vC=color;vec3 p=position;${kind ? `vec4 q0=modelMatrix*vec4(position,1.);float sw=wind*${SWAY[kind][0]}*${SWAY[kind][1].toFixed(1)};p.x+=sin(clk*1.5+q0.x*.8+position.y*1.6)*.035*sw;p.z+=cos(clk*1.2+q0.z*.9+position.y)*.025*sw;` : ''}vec4 v=modelViewMatrix*vec4(p,1.);float w=clamp(-v.z*.0006,.0025,.006);v=modelViewMatrix*vec4(p+sm*w,1.);gl_Position=projectionMatrix*v;}`, fragmentShader: AIR + `varying vec3 vC;void main(){gl_FragColor=vec4(airy(pow(vC,vec3(.4545))*vec3(.74,.66,.66)),1.);}` });
const INK = [inkMat(), inkMat('leaf'), inkMat('bloom')];
const WOODS = new Set(['#cf8a55', '#a4643c', '#8a5231', '#9a6440', '#a5633a', '#f0b47c', '#c17a48', '#d9b48f', '#c98555', '#a5714c', '#7a4b33', '#f2ae72', '#fbdcae', '#e9d3bb', '#b86c3e', '#ffb16f'].map(c => c.toLowerCase()));
const GLASS = new Set(['#a9def0', '#9fdcdc', '#cfeaf2', '#7cc6cf', '#58b4c4']);

// 도형을 색과 질감별로 모아 합칩니다 (휴대폰에서 가볍게 돌도록)
export class Build {
  constructor() { this.parts = {}; this.tex = []; this.kind = null; this.ink = true; }
  as(k) { this.kind = k; return this; } // 다음 도형들의 질감을 지정 (as(null)이면 자동)
  put(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, dims, auto) {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, P = g.attributes.position, Nn = g.attributes.normal;
    const isTex = color && color.isTexture, cs = isTex ? '' : String(color).toLowerCase(); const kind = this.kind || (GLASS.has(cs) ? 'gloss' : WOODS.has(cs) ? 'wood' : auto || 'paint');
    // 면마다 위치(m)를 기록해 모서리 하이라이트와 아래쪽 그늘을 칠합니다
    const af = new Float32Array(n * 4), buv = new Float32Array(n * 2), sc = kind === 'wood' ? .62 : .82 * (WARP[kind] || 1);
    const ox = rnd(), oy = rnd(), fit = kind === 'brick' || kind === 'roof';
    for (let i = 0; i < n; i += 3) {
      let a, f = -1; if (dims) f = Math.floor(i / (n / 6)); else { let mx = 0, my = 0, mz = 0; for (let k = 0; k < 3; k++) { mx += Math.abs(Nn.getX(i + k)); my += Math.abs(Nn.getY(i + k)); mz += Math.abs(Nn.getZ(i + k)); } a = mx >= my && mx >= mz ? 0 : my >= mz ? 1 : 2; }
      if (f >= 0) a = f >> 1;
      for (let k = i; k < i + 3; k++) {
        const X = P.getX(k), Y = P.getY(k), Z = P.getZ(k); let u = a === 0 ? Z : X, v = a === 1 ? Z : Y;
        if (dims) { const du = a === 0 ? dims[2] : dims[0], dv = a === 1 ? dims[2] : dims[1]; af.set([u + du / 2, v + dv / 2, du, a === 1 ? -dv : dv], k * 4); if (kind === 'wood' && dv > du) [u, v] = [v, u]; }
        buv.set([u / (256 / TX) / sc + (fit ? 0 : ox), v / (256 / TX) / sc + (fit ? 0 : oy)], k * 2);
      }
    }
    if (isTex) { const uv = g.attributes.uv; for (let k = 0; k < n; k++) buv.set([uv.getX(k) * color.repeat.x, uv.getY(k) * color.repeat.y], k * 2); }
    // 외곽선용 부드러운 법선
    const sum = new Map(), key = k => (P.getX(k) * 2e3 | 0) + ',' + (P.getY(k) * 2e3 | 0) + ',' + (P.getZ(k) * 2e3 | 0), sm = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const q = key(k), N = [Nn.getX(k), Nn.getY(k), Nn.getZ(k)], s = sum.get(q) || []; if (!s.some(m => m[0] * N[0] + m[1] * N[1] + m[2] * N[2] > .97)) s.push(N); sum.set(q, s); }
    for (let k = 0; k < n; k++) { const s = sum.get(key(k)); let a = 0, b = 0, c = 0; for (const m of s) { a += m[0]; b += m[1]; c += m[2]; } const l = Math.hypot(a, b, c) || 1, w = Math.min(1.7, s.length > 1 ? 1.3 : 1); sm.set([a / l * w, b / l * w, c / l * w], k * 3); }
    g.setAttribute('sm', new THREE.BufferAttribute(sm, 3)); g.setAttribute('af', new THREE.BufferAttribute(af, 4)); g.setAttribute('buv', new THREE.BufferAttribute(buv, 2)); g.deleteAttribute('uv');
    if (rx || ry || rz) { const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)); g.applyMatrix4(M); const s = g.attributes.sm; s.applyMatrix4(M); }
    g.translate(x, y, z);
    const c = new THREE.Color(isTex ? '#b08a68' : color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { let k = 1; if (kind === 'sakura') k = .84 + .18 * Math.min(1, Math.max(0, Nn.getY(i) * .5 + .6)); if (kind === 'leaf') k = .72 + .36 * Math.min(1, Math.max(0, Nn.getY(i) * .5 + .6)); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * (kind === 'leaf' ? k * k + .05 : 1); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (isTex) this.tex.push([g, color]); else (this.parts[kind] ||= []).push(g);
    return this;
  }
  // y는 바닥 높이
  box(w, h, d, c, x = 0, y = 0, z = 0, r = 0, ry = 0) {
    const g = r ? new RoundedBoxGeometry(w, h, d, r > .06 ? 3 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    return this.put(g, c, x, y + h / 2, z, 0, ry, 0, [w, h, d], r >= .07 ? 'cloth' : null);
  }
  cyl(rt, rb, h, c, x = 0, y = 0, z = 0, seg = 16) { return this.put(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y + h / 2, z); }
  ball(r, c, x = 0, y = 0, z = 0, sy = 1, seg = 14) { const g = new THREE.SphereGeometry(r, seg, seg - 4); g.scale(1, sy, 1); return this.put(g, c, x, y, z, 0, 0, 0, null, 'gloss'); }
  blob(r, c, x, y, z, sy = 1) { // 잎 덩어리
    const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .075 * Math.sin(X * 7 / r + x * 3) * Math.sin(Y * 6 / r) + .06 * Math.sin(Z * 8 / r + z); p.setXYZ(i, X * k, Y * k * sy, Z * k); } const q = this.kind; this.kind = 'leaf'; this.put(g, c, x, y, z); this.kind = q; return this; }
  done() {
    const o = new THREE.Group(), all = [], lf = [], bl = [];
    for (const [k, l] of Object.entries(this.parts)) { const g = mergeGeometries(l); o.add(new THREE.Mesh(g, mat(k))); (k === 'leaf' || k === 'sakura' ? lf : k === 'bloom' ? bl : all).push(g); }
    for (const [g, t] of this.tex) { o.add(new THREE.Mesh(g, mat('cloth', t))); all.push(g); }
    o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    if (this.ink) for (const [l, i] of [[all, 0], [lf, 1], [bl, 2]]) for (const g of l) { const m = new THREE.Mesh(g, INK[i]); m.userData.ink = true; o.add(m); }
    return o;
  }
}
const W = '#fbf3e4', WOOD = '#cf8a55', DARK = '#3b2c28', LIGHTWOOD = '#f0b47c', PINK = '#f7b7c0';
const books = (b, x, y, z, n, h = .24) => { const c = ['#d9694f', '#2f6f6b', '#f0b23e', '#29424f', '#e8dcc6']; for (let i = 0; i < n; i++) b.box(.045, h * (1 - (i * 7 % 3) * .1), .17, c[(i * 3 + n) % 5], x + i * .052, y, z); };
const leaves = (b, x, y, z, s, c1, c2) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, t = .25 + (i % 3) * .28, g = new THREE.SphereGeometry(.1 * s, 7, 5); g.scale(.75, 2.3, .28); g.translate(0, .2 * s, 0); g.rotateX(t); g.rotateY(a); b.as('leaf').put(g, i % 2 ? c1 : c2, x, y, z).as(null); } };
const jelly = (b, c, y, s) => { b.ball(.3 * s, c, 0, y + .25 * s, 0, .85, 18).ball(.035 * s, '#3a2a35', -.1 * s, y + .28 * s, .27 * s).ball(.035 * s, '#3a2a35', .1 * s, y + .28 * s, .27 * s).ball(.045 * s, '#ff8f9f', -.17 * s, y + .2 * s, .235 * s, .6).ball(.045 * s, '#ff8f9f', .17 * s, y + .2 * s, .235 * s, .6).ball(.05 * s, '#ffffff', -.12 * s, y + .43 * s, .14 * s, .6); };

// 꽃 한 송이: 줄기, 갈라진 잎, 꽃잎 다섯 장. 바람에 흔들립니다
const bloom = (b, c, x, z, h, a, s = 1, y0 = 0) => {
  b.as('bloom').put(new THREE.CylinderGeometry(.009 * s, .013 * s, h, 5), '#4f9a48', x, y0 + h / 2, z);
  for (const [k, q] of [[0, .3], [2.7, .5]]) { const g = new THREE.SphereGeometry(.075 * s, 8, 5); g.scale(1.25, .16, .46); g.translate(.085 * s, 0, 0); g.rotateZ(.55); g.rotateY(a + k); b.put(g, k ? '#7cc45f' : '#5fae50', x, y0 + h * q, z); }
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.38 * Math.cos(a), 0, -.38 * Math.sin(a)));
  for (let i = 0; i < 5; i++) { const g = new THREE.SphereGeometry(.05 * s, 8, 6); g.scale(1.05, .34, .74); g.translate(.056 * s, 0, 0); g.rotateZ(.28); g.rotateY(i * 1.2566 + a); g.applyMatrix4(m); b.put(g, c, x, y0 + h, z); }
  const e = new THREE.SphereGeometry(.03 * s, 8, 6); e.scale(1, .7, 1); e.translate(0, .016 * s, 0); e.applyMatrix4(m); b.put(e, c === '#ffd34e' ? '#e8893a' : '#ffcf45', x, y0 + h, z).as(null);
};
// 벚나무: 구불구불한 줄기가 갈라지고, 꽃구름 사이로 가지가 비치고, 둘레에 꽃송이와 떨어진 꽃잎이 있습니다
const sakura = (b, c) => {
  let q = 11; const f = () => (q = q * 16807 % 2147483647) / 2147483647, V = (x, y, z) => new THREE.Vector3(x, y, z), limb = (p, r0, r1, n = 14) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, r0, 8), P = g.attributes.position, cv = new THREE.CatmullRomCurve3(p); for (let i = 0; i <= n; i++) { const o = cv.getPointAt(i / n), k = 1 + (r1 / r0 - 1) * i / n; for (let j = 0; j <= 8; j++) { const a = i * 9 + j; P.setXYZ(a, o.x + (P.getX(a) - o.x) * k, o.y + (P.getY(a) - o.y) * k, o.z + (P.getZ(a) - o.z) * k); } } g.computeVertexNormals(); b.as('wood').put(g, '#7a5148').as(null); };
  limb([V(.02, -.05, 0), V(-.05, .4, .03), V(.06, .85, 0), V(0, 1.25, .02)], .19, .12); for (const a of [.4, 2.4, 4.4]) limb([V(0, .14, 0), V(Math.sin(a) * .2, .05, Math.cos(a) * .2), V(Math.sin(a) * .34, -.04, Math.cos(a) * .34)], .09, .03, 6);
  const tips = [[1.02, 1.95, .1], [-1.05, 1.85, .15], [.35, 2.15, -.85], [-.35, 2.05, .85], [.02, 2.75, 0]]; for (const [x, y, z] of tips) limb([V(0, 1.12, 0), V(x * .3, 1.12 + (y - 1.1) * .45, z * .3), V(x * .72, y - .22, z * .72), V(x, y, z)], .085, .03);
  const deep = '#f58fb0', pale = '#ffd3df', puffs = [...tips.map(([x, y, z], i) => [x, y + .06, z, i === 4 ? .62 : .52]), [.55, 2.42, .38, .5], [-.55, 2.4, -.32, .52], [.62, 2.3, -.42, .42], [-.6, 2.28, .5, .44], [1.25, 1.62, .28, .3], [-1.3, 1.52, .3, .3], [.12, 2.02, .98, .34], [.2, 2.35, .1, .5]];
  puffs.forEach(([x, y, z, r], n) => { const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .09 * Math.sin(X * 11 / r + n) * Math.sin(Y * 10 / r + n * 2) + .06 * Math.sin(Z * 13 / r + n); p.setXYZ(i, X * k, Y * k * .78, Z * k); } { const N = g.attributes.normal, w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w.set(p.getX(i), p.getY(i) / .6, p.getZ(i)).normalize(); N.setXYZ(i, w.x, w.y, w.z); } } b.as('sakura').put(g, [c, '#fbb6c8', pale, deep][n % 4 === 3 && n > 5 ? 3 : n % 3], x, y, z);
    for (let i = 0; i < 7; i++) { const a = f() * 6.283, u = f() * 1.5 - .55, m = Math.sqrt(1 - Math.min(.98, u * u)), d = new THREE.Vector3(Math.sin(a) * m, u, Math.cos(a) * m).normalize(), Q = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)), s = .85 + f() * .5, col = f() < .55 ? '#fff4f7' : '#ffc2d3'; const o = [x + d.x * r * 1.01, y + d.y * r * .8, z + d.z * r * 1.01];
      for (let k = 0; k < 5; k++) { const t = new THREE.SphereGeometry(.05 * s, 6, 4); t.scale(1.05, .3, .74); t.translate(.055 * s, .012, 0); t.rotateZ(.3); t.rotateY(k * 1.2566 + a); t.applyMatrix4(Q); b.put(t, col, ...o); } const e = new THREE.SphereGeometry(.022 * s, 6, 4); e.translate(0, .022 * s, 0); e.applyMatrix4(Q); b.put(e, '#ea5f88', ...o); } b.as(null); });
  for (let i = 0; i < 26; i++) { const a = f() * 6.283, r = .35 + f() * 1.15, g = new THREE.SphereGeometry(.05, 6, 3); g.scale(1.1, .12, .7); b.put(g, i % 3 ? '#ffc4d4' : '#ffeaf0', Math.sin(a) * r, .022, Math.cos(a) * r, 0, f() * 6, 0); }
};
const tulipBud = (b, c, x, y, z, r) => { b.as('bloom'); for (let i = 0; i < 4; i++) { const g = new THREE.SphereGeometry(r, 8, 6); g.scale(.72, 1.35, .42); g.translate(0, 0, r * .42); g.rotateX(.12); g.rotateY(i * 1.5708); b.put(g, c, x, y, z); } b.as(null); };

// top: 위에 소품을 올릴 수 있는 높이, small: 다른 가구 위에 올라가는 소품, flat: 밟고 지나가는 것
export const ITEMS = {
  bed: { n: '체크 침대', cat: '침실', w: 1.9, d: 2.7, h: .75, c: ['#f0a24e', '#ee8ea0', '#7fb3dd', '#8dbb84'], b(c, b) {
    b.box(1.9, .85, .16, WOOD, 0, 0, -1.27, .05).box(1.84, .3, 2.5, '#a4643c', 0, .06, .02, .04).box(1.78, .24, 2.45, '#fffaf0', 0, .32, .03, .09);
    b.box(1.86, .26, 1.75, plaid(c), 0, .36, .42, .1).box(.72, .17, .42, plaid(c), -.44, .55, -.88, .08).box(.72, .17, .42, plaid(c), .44, .55, -.88, .08); } },
  wardrobe: { n: '낮은 옷장', cat: '침실', w: 2, d: .75, h: 1.25, top: 1.25, c: ['#d8c3a9', '#f7efe2', '#e8b0a8', '#a9bfae'], b(c, b) {
    b.box(2, 1.05, .72, c, 0, 0, 0, .02).box(2.04, .2, .76, '#fbdcae', 0, 1.05, 0, .02); for (const i of [-1.5, -.5, .5, 1.5]) b.box(.47, .95, .02, c, i * .49, .05, .365, .008).box(.025, .2, .03, '#a5633a', i * .49 + (Math.abs(i) > 1 ? -1 : 1) * Math.sign(i) * -.15, .45, .385); } },
  drawer: { n: '서랍장', cat: '침실', w: .9, d: .55, h: .85, top: .85, c: [W, '#cf8a55', '#f2b9c0', '#9cc3bd'], b(c, b) { b.box(.9, .8, .55, c, 0, .05, 0, .03); for (let i = 0; i < 3; i++) b.box(.8, .21, .03, c, 0, .12 + i * .24, .275, .01).box(.2, .03, .03, '#a5633a', 0, .22 + i * .24, .3); } },
  vanity: { n: '화장대', cat: '침실', w: 1.1, d: .5, h: 1.5, top: .72, c: [PINK, W, '#c9b4e2'], b(c, b) { b.box(1.1, .1, .5, c, 0, .62, 0, .03).box(.34, .5, .44, c, .35, .12, 0, .03).box(.2, .03, .03, WOOD, .35, .36, .23); for (const x of [-.48, .48]) for (const z of [-.18, .18]) b.cyl(.025, .02, .64, W, x, 0, z, 8); const g = new THREE.CylinderGeometry(.36, .36, .05, 28); b.put(g, c, 0, 1.13, -.2, Math.PI / 2); b.put(new THREE.CylinderGeometry(.31, .31, .06, 28), '#cfeaf2', 0, 1.13, -.195, Math.PI / 2); } },
  stove: { n: '가스레인지', cat: '주방', w: 1, d: .68, h: 1.25, c: [W, PINK, '#a9cfc6', '#f2c14e'], b(c, b) {
    b.box(.92, .08, .58, '#5b4440', 0, 0, 0, .01).box(1, .8, .66, c, 0, .07, 0, .045).box(1.03, .05, .69, '#fffaf0', 0, .86, 0, .02).box(.9, .02, .5, '#5a4b52', 0, .905, .03, .01).box(1, .22, .06, c, 0, .9, -.31, .03).box(.5, .06, .03, '#fffaf0', 0, 1.0, -.275, .012);
    b.box(.98, .13, .03, '#fffaf0', 0, .72, .325, .015); for (const x of [-.36, -.21, .21, .36]) b.put(new THREE.CylinderGeometry(.038, .042, .05, 16), '#ef7f93', x, .785, .355, Math.PI / 2).box(.012, .035, .012, '#ffffff', x, .785, .378); b.put(new THREE.CylinderGeometry(.03, .03, .03, 16), '#ffe08a', 0, .785, .35, Math.PI / 2);
    b.box(.82, .5, .035, c, 0, .16, .325, .025).box(.58, .27, .02, '#5a3f42', 0, .22, .343, .02).as('gloss').box(.52, .21, .012, '#f7a65c', 0, .25, .352, .01).as(null).box(.36, .02, .014, '#ffd9a0', -.02, .33, .356).box(.62, .035, .035, '#8d6a60', 0, .575, .375, .015); for (const x of [-.28, .28]) b.box(.03, .03, .05, '#8d6a60', x, .578, .345);
    for (const x of [-.25, .25]) for (const z of [-.1, .17]) { b.cyl(.085, .095, .02, '#8f7f88', x, .92, z, 18).cyl(.045, .05, .03, '#ffd27a', x, .925, z, 14); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; b.box(.09, .016, .016, '#3a2d33', x + Math.sin(a) * .07, .955, z + Math.cos(a) * .07, 0, a + Math.PI / 2); } }
    b.cyl(.125, .115, .13, '#ef7f93', -.25, .97, .14, 22).cyl(.13, .13, .018, '#fff3da', -.25, 1.1, .14, 22).ball(.022, '#ef7f93', -.25, 1.13, .14); for (const s of [-1, 1]) b.box(.05, .022, .05, '#fff3da', -.25 + s * .145, 1.045, .14, .008);
    b.ball(.12, '#8fc7c0', .25, 1.055, -.08, .86, 18).cyl(.055, .06, .02, '#fff3da', .25, 1.15, -.08, 16).ball(.018, '#8d6a60', .25, 1.18, -.08).put(new THREE.CylinderGeometry(.013, .024, .12, 10), '#8fc7c0', .38, 1.09, -.08, 0, 0, -.85).put(new THREE.TorusGeometry(.095, .011, 8, 18, Math.PI), '#8d6a60', .25, 1.13, -.08); } },
  moon: { n: '달 조명', cat: '소품', w: .34, d: .34, h: .5, small: 1, glow: 1, c: ['#fff09a', '#ffd3df', '#cfe8ff'], b(c, b) { b.cyl(.13, .15, .12, WOOD, 0, 0, 0, 14); b.glow = c; } },
  sofa: { n: '크림 소파', cat: '거실', w: 2.4, d: 1, h: .85, c: ['#fff7e8', '#f4b8a4', '#a9c8c0', '#d9c6ea'], b(c, b) {
    b.box(2.3, .3, .95, c, 0, .12, 0, .08).box(2.3, .55, .3, c, 0, .35, -.34, .13).box(.26, .5, .95, c, -1.05, .14, .02, .12).box(.26, .5, .95, c, 1.05, .14, .02, .12);
    b.box(.9, .18, .68, c, -.46, .38, .1, .08).box(.9, .18, .68, c, .46, .38, .1, .08); for (const s of [-1, 1]) { const g = new RoundedBoxGeometry(.4, .4, .15, 2, .07); b.put(g, '#f3cf98', s * .72, .7, .02, -.3, s * -.35); } for (const x of [-.95, .95]) for (const z of [-.35, .35]) b.cyl(.05, .035, .13, '#8a5231', x, 0, z, 8); } },
  arm: { n: '둥근 안락의자', cat: '거실', w: .95, d: .85, h: .8, c: ['#f4b8a4', '#f3cf6e', '#9cc3bd', W], b(c, b) { b.box(.9, .32, .8, c, 0, .1, 0, .12).box(.9, .5, .24, c, 0, .32, -.3, .11).box(.2, .3, .74, c, -.37, .3, .02, .09).box(.2, .3, .74, c, .37, .3, .02, .09); for (const x of [-.32, .32]) for (const z of [-.28, .28]) b.cyl(.035, .025, .12, '#8a5231', x, 0, z, 8); } },
  trolley: { n: '화분 트롤리', cat: '거실', w: .95, d: .55, h: 1.3, c: ['#f5b32e', '#f08d9d', '#c6a2e4'], b(c, b) {
    b.box(.9, .05, .5, W, 0, .26, 0, .015).box(.9, .05, .5, W, 0, .72, 0, .015); for (const x of [-.44, .44]) { for (const z of [-.24, .24]) b.box(.04, .74, .04, WOOD, x, .12, z).ball(.055, DARK, x, .06, z); b.box(.04, .04, .5, WOOD, x, .84, 0); }
    b.box(.45, .16, .28, '#f0b23e', .1, .31, 0, .02).cyl(.13, .1, .2, '#5fa39b', 0, .77, 0, 14); leaves(b, 0, .92, 0, .9, c, c); } },
  low: { n: '낮은 책장', cat: '거실', w: 2, d: .42, h: .78, top: .78, c: [W, '#cf8a55', '#f2b9c0'], b(c, b) {
    b.box(2, .06, .42, c, 0, .72, 0, .01).box(2, .05, .42, c, 0, 0, 0, .01).box(1.96, .04, .4, c, 0, .37, 0).box(1.96, .72, .03, '#e6d9c4', 0, .02, -.19); for (const x of [-.98, -.49, 0, .49, .98]) b.box(.04, .72, .4, c, x, .02, 0);
    books(b, -.4, .41, .05, 5); books(b, .1, .41, .05, 6); books(b, -.9, .05, .05, 5); b.box(.4, .28, .3, '#8ea06b', .74, .06, .02, .02); } },
  tall: { n: '키 큰 책장', cat: '거실', w: .72, d: .42, h: 1.75, top: 1.75, c: [W, '#cf8a55', '#a9c8c0'], b(c, b) {
    for (const x of [-.34, .34]) b.box(.04, 1.75, .42, c, x, 0, 0); for (const y of [.02, .36, .7, 1.04, 1.38, 1.71]) b.box(.7, .04, .42, c, 0, y, 0); b.box(.66, 1.7, .02, '#e6d9c4', 0, .02, -.2);
    books(b, -.26, .06, .05, 9, .25); b.box(.6, .28, .32, '#8ea06b', 0, .4, .02, .02).box(.12, .02, .03, WOOD, 0, .53, .19); books(b, -.26, .74, .05, 8, .25); b.cyl(.09, .07, .13, '#c45f35', .05, 1.08, .02, 12); leaves(b, .05, 1.16, .02, .4, '#4f8a48', '#79a85a'); } },
  table: { n: '원형 테이블', cat: '거실', w: 1.1, d: 1.1, h: .5, top: .5, c: [LIGHTWOOD, W, PINK, '#7a4b33'], b(c, b) { b.cyl(.55, .55, .06, c, 0, .44, 0, 30); for (let i = 0; i < 3; i++) { const a = i * 2.09; b.cyl(.035, .025, .44, WOOD, Math.sin(a) * .36, 0, Math.cos(a) * .36, 8); } } },
  tv: { n: '레트로 TV', cat: '거실', w: 1.1, d: .5, h: 1.15, c: ['#f0a35e', '#e57f8d', '#6fb0a8'], b(c, b) { b.box(1.1, .3, .45, WOOD, 0, .12, 0, .03).box(.85, .62, .42, c, 0, .44, 0, .09).box(.55, .44, .03, '#9fdcdc', -.09, .53, .205, .06).cyl(.04, .04, .05, W, .3, .82, .2).box(.09, .18, .02, '#fff2d8', .3, .58, .21); for (const s of [-1, 1]) b.put(new THREE.CylinderGeometry(.01, .01, .34, 6), DARK, s * .08, 1.18, 0, 0, 0, -s * .5).cyl(.03, .02, .12, DARK, s * .45, 0, 0, 8); } },
  rug: { n: '둥근 러그', cat: '거실', w: 2.2, d: 2.2, h: .02, flat: 1, c: ['#fff1d6', '#f8c3c8', '#bcdcd2', '#d8c8ee'], b(c, b) { b.as('cloth').cyl(1.1, 1.1, .02, c, 0, 0, 0, 40).cyl(.86, .86, .024, '#ffffff', 0, 0, 0, 40).cyl(.78, .78, .028, c, 0, 0, 0, 40); } },
  desk: { n: '컴퓨터 책상', cat: '작업실', w: 2, d: .9, h: 1.25, c: [LIGHTWOOD, W, '#e9a9a0'], b(c, b) {
    b.box(2, .07, .9, c, 0, .68, 0, .02); for (const x of [-.88, .88]) b.box(.07, .68, .07, W, x, 0, -.33).box(.07, .68, .07, W, x, 0, .33).box(.06, .06, .66, W, x, .1, 0);
    b.box(.95, .56, .05, W, -.05, .87, -.24, .02).box(.88, .42, .02, '#58b4c4', -.05, .97, -.21).box(.88, .12, .022, '#f3dca6', -.05, .97, -.21).box(.5, .04, .024, '#e9fbff', -.2, 1.14, -.21).cyl(.02, .02, .1, W, -.05, .75, -.26).box(.3, .02, .2, W, -.05, .75, -.24, .008); b.put(new THREE.CylinderGeometry(.055, .055, .02, 16), '#ffe08a', .22, 1.27, -.208, Math.PI / 2);
    b.box(.62, .03, .2, W, -.12, .75, .16, .01); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) b.box(.045, .015, .04, '#b9c9cc', -.38 + i * .065, .775, .1 + j * .058); b.ball(.05, '#fff', .33, .77, .18, .5).box(.26, .06, .2, '#f0b23e', .52, .75, .02, .01);
    b.cyl(.1, .12, .03, W, .78, .75, -.2).cyl(.015, .015, .42, '#8d98a0', .78, .77, -.24, 8); b.put(new THREE.CylinderGeometry(.05, .13, .16, 14), W, .68, 1.17, -.18, 0, 0, -.6); } },
  chair: { n: '사무용 의자', cat: '작업실', w: .7, d: .7, h: 1.05, c: ['#efe2d0', '#f2b9c0', '#9cc3bd', '#5c5560'], b(c, b) { b.box(.56, .12, .54, c, 0, .44, .02, .05).box(.52, .58, .11, c, 0, .54, -.27, .05); for (const s of [-1, 1]) b.box(.05, .05, .36, W, s * .32, .68, 0, .02).box(.04, .22, .05, W, s * .32, .48, -.05); b.cyl(.04, .04, .32, W, 0, .13, 0, 10); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.put(new THREE.BoxGeometry(.05, .04, .3), W, Math.sin(a) * .15, .13, Math.cos(a) * .15, 0, a).ball(.05, DARK, Math.sin(a) * .29, .05, Math.cos(a) * .29); } } },
  speaker: { n: '스피커 서랍', cat: '작업실', w: .8, d: .7, h: 1.4, c: [W, '#cf8a55', '#5c5560'], b(c, b) { b.box(.8, .62, .7, W, 0, 0, 0, .02); for (let i = 0; i < 4; i++) b.box(.7, .13, .02, W, 0, .03 + i * .145, .35, .006).box(.2, .03, .03, WOOD, 0, .085 + i * .145, .37); b.box(.55, .78, .5, c, 0, .62, 0, .03); for (const y of [.85, 1.18]) for (const [r, k, z] of [[.17, '#efe0c4', .25], [.11, '#fff', .256], [.06, '#4fb0a8', .264]]) b.put(new THREE.CylinderGeometry(r, r, .02, 22), k, 0, y, z, Math.PI / 2); } },
  radio: { n: '우드 라디오', cat: '소품', w: .46, d: .24, h: .3, small: 1, c: ['#b86c3e', '#e57f8d', '#6fb0a8'], b(c, b) { b.box(.46, .3, .22, c, 0, 0, 0, .03).box(.38, .05, .01, DARK, 0, .215, .11); for (const x of [-.12, .12]) b.put(new THREE.CylinderGeometry(.075, .075, .02, 18), '#2a2026', x, .115, .11, Math.PI / 2); } },
  kitchen: { n: '싱크대', cat: '주방', w: 1.6, d: .65, h: .95, top: .95, c: [PINK, W, '#a9c8c0', '#f3cf6e'], b(c, b) { b.box(1.6, .84, .62, c, 0, .04, 0, .02).box(1.64, .07, .66, W, 0, .88, 0, .015).box(.5, .015, .34, '#b8c6cc', -.35, .945, .02, .007).cyl(.02, .02, .22, '#a9b4ba', -.35, .95, -.22, 8).box(.03, .03, .18, '#a9b4ba', -.35, 1.15, -.15); for (const x of [-.53, 0, .53]) b.box(.48, .7, .02, c, x, .12, .315, .008).box(.12, .025, .03, WOOD, x, .72, .33); } },
  fridge: { n: '레트로 냉장고', cat: '주방', w: .8, d: .72, h: 1.65, c: ['#f2a0b2', '#8ecbc3', '#fff1d6', '#f3cf6e'], b(c, b) { b.as('gloss').box(.8, 1.6, .68, c, 0, .05, 0, .14).box(.74, .02, .02, '#fff', 0, 1.1, .34).box(.04, .24, .05, '#e8eef0', -.3, .8, .36, .015).box(.04, .16, .05, '#e8eef0', -.3, 1.2, .36, .015); } },
  dining: { n: '식탁 세트', cat: '주방', w: 1.9, d: .9, h: .8, top: .72, c: [LIGHTWOOD, PINK, W], b(c, b) { b.box(1.05, .06, .85, c, 0, .66, 0, .02).box(.3, .012, .85, '#fff', 0, .72, 0); for (const x of [-.45, .45]) for (const z of [-.35, .35]) b.cyl(.03, .025, .66, WOOD, x, 0, z, 8); for (const s of [-1, 1]) { b.box(.4, .06, .42, c, s * .74, .4, 0, .02).box(.05, .42, .4, c, s * .92, .44, 0, .02); for (const x of [-.15, .15]) for (const z of [-.16, .16]) b.cyl(.02, .02, .4, WOOD, s * .74 + x, 0, z, 6); } } },
  coffee: { n: '커피 머신', cat: '주방', w: .5, d: .36, h: .52, small: 1, c: ['#d8453e', '#5c5560', '#8ecbc3'], b(c, b) { b.box(.48, .07, .34, '#5c5560', 0, 0, 0, .015).box(.48, .3, .16, c, 0, .06, -.08, .03).box(.48, .16, .32, c, 0, .3, 0, .04).cyl(.05, .035, .08, '#fff', .02, .07, .07, 12); b.put(new THREE.CylinderGeometry(.05, .05, .01, 16), '#fff', -.12, .39, .163, Math.PI / 2).cyl(.08, .05, .12, '#8a5a3c', .1, .46, 0, 12); } },
  plant: { n: '큰 화분', cat: '소품', w: .6, d: .6, h: 1.3, c: ['#c45f35', W, '#5fa39b'], b(c, b) { b.cyl(.24, .18, .36, c, 0, 0, 0, 18).cyl(.21, .21, .02, '#5c3d2c', 0, .35, 0, 16); leaves(b, 0, .4, 0, 2, '#4f8a48', '#79a85a'); } },
  tulip: { n: '튤립 화병', cat: '소품', w: .24, d: .24, h: .5, small: 1, c: ['#ff8fa3', '#ffc93e', '#c6a2e4'], b(c, b) { b.cyl(.07, .1, .2, '#a9d6da', 0, 0, 0, 14); for (let i = 0; i < 5; i++) { const a = i * 1.257, X = Math.sin(a), Z = Math.cos(a), g = new THREE.SphereGeometry(.05, 7, 5); b.as('bloom').put(new THREE.CylinderGeometry(.009, .009, .28, 5), '#4f9a48', X * .05, .3, Z * .05, Z * .3, 0, -X * .3); g.scale(.42, 2.3, .2); g.translate(0, .1, 0); g.rotateX(.62); g.rotateY(a + .6); b.put(g, i % 2 ? '#7cc45f' : '#5fae50', 0, .19, 0).as(null); tulipBud(b, c, X * .1, .46, Z * .1, .046); } } },
  doll: { n: '젤리 인형', cat: '소품', w: .4, d: .4, h: .4, small: 1, c: ['#ffb3c7', '#a8e0c8', '#b9c8ff', '#ffe08a'], b(c, b) { jelly(b, c, 0, .75); } },
  // ---- 마당 ----
  tree: { n: '동글 나무', cat: '나무', out: 1, w: .7, d: .7, h: 2.8, c: ['#7cc46a', '#f7a9bd', '#f4b04a'], b(c, b) { if (c === '#f7a9bd') return sakura(b, c); b.cyl(.13, .2, 1.2, '#9a6440', 0, 0, 0, 10).blob(.85, c, 0, 1.85, 0).blob(.55, c, .55, 1.6, .2).blob(.5, c, -.5, 1.65, -.15).blob(.5, c, .05, 2.45, .1); } },
  pine: { n: '뾰족 나무', cat: '나무', out: 1, w: .6, d: .6, h: 2.8, c: ['#4f9a72', '#8cbf7a', '#eef7f4'], b(c, b) { b.cyl(.1, .14, .5, '#9a6440', 0, 0, 0, 8).as('leaf').cyl(.02, .85, 1, c, 0, .4, 0, 14).cyl(.02, .68, .9, c, 0, 1, 0, 14).cyl(.02, .48, .8, c, 0, 1.6, 0, 14).as(null); } },
  bush: { n: '덤불', cat: '나무', out: 1, w: 1, d: .7, h: .7, c: ['#6db860', '#f39ab0', '#a9cf6a'], b(c, b) { b.blob(.38, c, 0, .32, 0).blob(.3, c, .34, .24, .05).blob(.3, c, -.34, .25, 0); } },
  flowers: { n: '꽃밭', cat: '나무', out: 1, w: 1.2, d: .8, h: .05, flat: 1, c: ['#ff8fa3', '#ffd34e', '#ffffff', '#b99cf0'], b(c, b) { for (let i = 0; i < 15; i++) { const x = ((i * 37) % 100 / 100 - .5) * 1.08, z = ((i * 61) % 100 / 100 - .5) * .68; bloom(b, i % 4 ? c : c === '#ffffff' ? '#ffc4d4' : '#fff3f6', x, z, .2 + (i % 3) * .055, i * 2.4, 1.12); } } },
  sign: { n: '표지판', cat: '표지판', any: 1, w: .5, d: .22, h: .8, c: ['#cf8a55'], b(c, b) { b.as('wood').box(.075, .74, .06, '#8a5231', 0, 0, -.035, .015).put(new RoundedBoxGeometry(.62, .34, .055, 2, .03), c, 0, .56, .02, 0, 0, .035, [.62, .34, .055]).put(new RoundedBoxGeometry(.52, .245, .02, 2, .008), '#f0b47c', 0, .56, .05, 0, 0, .035, [.52, .245, .02]).as(null); for (const [y, w] of [[.61, .36], [.555, .4], [.5, .24]]) b.box(w, .016, .008, '#7a4b33', (w - .4) / 2, y, .058, 0); for (const X of [-.265, .265]) b.ball(.014, '#5a3a2a', X, .56 + X * .035, .052); bloom(b, '#ff9fb8', .1, .06, .13, 1, .62); bloom(b, '#ffd34e', -.11, .05, .1, 3, .55); } },
  bench: { n: '벤치', cat: '마당', out: 1, w: 1.5, d: .6, h: .85, c: [LIGHTWOOD, '#f4a7a0', '#9cc3bd'], b(c, b) { for (const z of [-.14, .02, .18]) b.box(1.5, .05, .13, c, 0, .42, z, .015); for (const y of [.58, .74]) b.box(1.5, .12, .05, c, 0, y, -.24, .015); for (const s of [-1, 1]) b.box(.06, .42, .45, W, s * .6, 0, 0, .01).box(.05, .5, .05, W, s * .6, .4, -.28); } },
  parasol: { n: '파라솔 테이블', cat: '마당', out: 1, w: 1.1, d: 1.1, h: 2.1, c: ['#f58c84', '#ffd05e', '#7cc3d8'], b(c, b) { b.cyl(.5, .5, .05, W, 0, .6, 0, 24).cyl(.05, .05, .6, W, 0, 0, 0, 10).cyl(.3, .32, .05, W, 0, 0, 0, 20).cyl(.025, .025, 1.5, W, 0, .6, 0, 8); for (let i = 0; i < 8; i++) { const g = new THREE.CylinderGeometry(.03, 1, .42, 4, 1, false, i * Math.PI / 4, Math.PI / 4); b.put(g, i % 2 ? c : '#fff', 0, 1.95, 0); } } },
  lamp: { n: '가로등', cat: '마당', out: 1, w: .4, d: .4, h: 2.3, c: ['#5c7a74', '#fff', '#e57f8d'], b(c, b) { b.cyl(.14, .18, .15, c, 0, 0, 0, 12).cyl(.04, .05, 1.9, c, 0, .1, 0, 10).ball(.19, '#fff3b0', 0, 2.1, 0).cyl(.05, .16, .1, c, 0, 2.25, 0, 12); } },
  mailbox: { n: '우체통', cat: '마당', out: 1, w: .4, d: .5, h: 1.1, c: ['#f58c84', '#7cc3d8', '#ffd05e'], b(c, b) { b.box(.08, .75, .08, '#9a6440').box(.3, .22, .46, c, 0, .73, 0, .02); const g = new THREE.CylinderGeometry(.15, .15, .46, 16, 1, false, 0, Math.PI); b.put(g, c, 0, .94, 0, Math.PI / 2, 0, Math.PI / 2).box(.2, .03, .02, W, 0, .86, .235).box(.02, .2, .05, '#fff', .165, .9, -.05); } },
  fence: { n: '하얀 울타리', cat: '마당', out: 1, w: 1.5, d: .15, h: .7, c: ['#ffffff', LIGHTWOOD, PINK], b(c, b) { b.box(1.5, .07, .04, c, 0, .2, 0).box(1.5, .07, .04, c, 0, .46, 0); for (let i = 0; i < 5; i++) { const x = -.6 + i * .3; b.box(.13, .56, .05, c, x, .02, .03).put(new THREE.CylinderGeometry(.001, .092, .1, 4, 1), c, x, .63, .03, 0, Math.PI / 4); } } },
  swing: { n: '그네', cat: '마당', out: 1, w: 1.7, d: .9, h: 1.9, c: ['#f58c84', '#ffd05e', '#7cc3d8'], b(c, b) { b.box(1.7, .08, .08, WOOD, 0, 1.8, 0); for (const s of [-1, 1]) { for (const t of [-1, 1]) b.put(new THREE.CylinderGeometry(.04, .04, 1.9, 8), WOOD, s * .8, .92, t * .22, -t * .22); b.cyl(.012, .012, 1.35, '#e9ddc6', s * .3, .47, 0, 5); } b.box(.75, .06, .32, c, 0, .44, 0, .02); } },
  jelly: { n: '젤리 조각상', cat: '마당', out: 1, w: 1, d: 1, h: 1.4, c: ['#ffb3c7', '#a8e0c8', '#b9c8ff', '#ffe08a'], b(c, b) { b.cyl(.45, .5, .3, W, 0, 0, 0, 24); jelly(b, c, .32, 1.6); } },
  stone: { n: '디딤돌', cat: '마당', out: 1, w: .7, d: .55, h: .04, flat: 1, c: ['#efe4d2', '#d9d9dd', '#f4cdbb'], b(c, b) { const g = new THREE.CylinderGeometry(.33, .35, .04, 9); g.scale(1, 1, .78); b.put(g, c, 0, .02, 0); } },
};

export function makeItem(id, ci = 0) {
  const it = ITEMS[id], c = it.c[ci % it.c.length], b = new Build(); it.b(c, b);
  const o = b.done();
  if (b.glow) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.19, 2), new THREE.MeshBasicMaterial({ color: b.glow })); o.userData.moon = [m, b.glow]; m.position.y = .29; o.add(m); }
  return o;
}
// 보내주신 방 그림과 같은 배치 [가구, x, z, 방향(0~3), 색]
export const DEFAULTS = {
  in: [['desk', -3.5, 1.1, 1, 0], ['chair', -2.45, 1.2, 3, 0], ['speaker', -3.6, 2.7, 1, 0], ['tall', -3.75, -.6, 1, 0], ['trolley', -1.5, -3.6, 0, 0], ['sofa', 1.1, -3.4, 0, 0], ['wardrobe', 3.55, -1.3, 3, 0], ['bed', 2.6, 2.95, 3, 0], ['low', .95, 2.95, 3, 0], ['moon', .95, 3.65, 3, 0], ['radio', .95, 2.7, 3, 0], ['tulip', -3.75, -.6, 0, 1]],
  out: [['mailbox', -1.7, -2.9, 0, 0], ['tree', 7.5, -5.5, 0, 0], ['tree', -8, 1.5, 0, 1], ['tree', -7.5, -6, 0, 0], ['pine', 9, -1.5, 0, 0], ['bush', -3.2, -3.9, 0, 0], ['bush', 3.2, -3.9, 0, 1], ['flowers', 2.2, -2.7, 0, 0], ['flowers', -3.4, -1.6, 0, 1], ['bench', -4.6, 2.6, 1, 0], ['lamp', 1.7, 3.2, 0, 0], ['parasol', 4.5, 0, 0, 0], ['swing', -5, 6.2, 0, 1], ['jelly', 3.6, 6.6, 0, 0], ['mailbox', 1, -1.35, 3, 0], ['bush', -2.05, -1.4, 0, 0]],
};
