// 그림 캐릭터를 3D 월드에 세우는 부분. 시트는 가로 16방향, 세로 동작입니다.
import * as THREE from 'three';
export const ROWS = 7, CW = 224, CH = 352, U = 1.56 / 330;
const load = (l, src) => new Promise((ok, no) => l.load(src, ok, undefined, no));
export const tex = {};
export async function loadAvatars() {
  const l = new THREE.TextureLoader();
  const [b, k, mask, expr, meta] = await Promise.all([load(l, 'b.webp'), load(l, 'k.webp'), load(l, 'mask.webp'), load(l, 'expr.webp'), fetch('meta.json').then(r => r.json())]);
  for (const t of [b, k, mask, expr]) { t.colorSpace = THREE.NoColorSpace; }
  Object.assign(tex, { b, k, mask, expr, meta });
}
const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
const VERT = `uniform vec2 size;uniform float lean,sy,sx,hop;varying vec2 vUv;
void main(){vUv=uv;
 vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),C=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 vec2 p=vec2(position.x*size.x*sx,(uv.y*size.y-.028)*sy);
 float c=cos(lean),s=sin(lean);p=vec2(p.x*c+p.y*s,p.y*c-p.x*s);
 vec3 o=modelMatrix[3].xyz+vec3(0.,hop,0.);
 vec4 a=projectionMatrix*viewMatrix*vec4(o+R*p.x+C*p.y,1.),u=projectionMatrix*viewMatrix*vec4(o+R*p.x+vec3(0.,p.y,0.),1.);
 a.z=(u.z/u.w-.0004)*a.w;gl_Position=a;}`;
const FRAG = `uniform sampler2D map,expr;uniform vec2 cell;uniform float ex,exc,dim;uniform vec3 skin;varying vec2 vUv;
void main(){vec2 q=clamp(vUv,.002,.998);vec4 t=texture2D(map,vec2((cell.x+q.x)/16.,1.-(cell.y+1.-q.y)/7.));
 float a=t.a;vec3 c=t.rgb/max(a,.004);
 if(ex>=0.){vec2 p=vec2((q.x*224.-68.)/92.,((1.-q.y)*352.-54.)/46.);
  if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){vec4 e=texture2D(expr,vec2((exc+p.x)/6.,1.-(ex+p.y)/8.));c=mix(c,e.rgb*mix(vec3(1.),skin,step(.5,e.r)),e.a);}}
 if(a<.3)discard;gl_FragColor=vec4(c*dim,smoothstep(.3,.75,a));}`;
// ---- 옷 입히기: 몸과 옷 그림을 순서대로 겹쳐 캐릭터 시트 한 장으로 굽습니다 ----
const BAKE = `uniform sampler2D map,mask;uniform vec2 band;uniform float kind,useMask,tintSkin;uniform vec4 hair,top,bot;uniform vec3 skin;varying vec2 vUv;
void main(){float y=(1.-vUv.y)*7.,r=floor(y),f=(y-r)*352.;if(f<band.x||f>band.x+band.y)discard;
 float v=(r+clamp((f-band.x)/band.y,.5/band.y,1.-.5/band.y))/7.;vec2 uv=vec2(vUv.x,1.-v);vec4 t=texture2D(map,uv);vec3 c=t.rgb;
 if(kind<.5&&useMask>.5){vec3 m=texture2D(mask,vUv).rgb;float l=dot(c,vec3(.299,.587,.114));vec3 h=hair.rgb*min(l*3.1+.12,1.35)+max(l-.42,0.)*.5;
  c=mix(c,h,m.r*hair.a);c=mix(c,top.rgb*c*1.03,m.g*top.a);c=mix(c,bot.rgb*c*1.03,m.b*bot.a);
  c*=mix(vec3(1.),skin,(1.-max(m.r,max(m.g,m.b)))*smoothstep(.35,.6,t.r)*step(t.b+.05,t.r));}
 if(tintSkin>.5)c*=skin;if(tintSkin>1.5)c*=mix(vec3(1.),top.rgb,top.a);
 gl_FragColor=vec4(c*t.a,t.a);}`;
export const PARTS = { long: 'hair', braid: 'hair', cami: 'top', coat: 'out', blouse: 'out', pleat: 'bot', tier: 'bot', tights: 'leg', warmer: 'sock', knit: 'sock', boots: 'shoe', loafer: 'shoe', bag: 'bag', pack: 'bag', hoop: 'ear' };
// 아래에서 위로 겹치는 순서 [파일, 방식, 피부색 적용]
function layers(w, own) {
  const L = [], add = (n, k = 1, s = 0) => L.push([n, k, s]); const { hair, top, out, bot, leg, sock, shoe, bag, ear } = w;
  if (hair || own) { add('bald_x', 2); if (hair !== 'long') add('bald_p', 1, 1); add('bald_s', 3, 1); if (top !== 'cami' && !out) add('bald_t', 1, 2); }
  if (top === 'cami') { add('cami_x', 2); add('cami_s', 1, 1); }
  if (leg) add('tights'); if (sock === 'knit') add('knit');
  if (shoe) add(shoe + '_x', 2); if (sock === 'warmer') add('warmer'); if (shoe) add(shoe);
  if (bot === 'tier') add('tier_x', 2); if (bot) add(bot);
  if (top) add(top); if (out === 'blouse') { if (top) { add('cami_a', 1, 1); add('blouse_x', 2); } add('blouse'); }
  if (top || bot || out) add('arms', 1, 1); if (top && !out) add('cami_a', 1, 1);
  if (out === 'coat') { add('coat_x', 2); add('coat'); }
  if (bag) add(bag + '_f'); if (hair) add(hair + '_f'); if (ear) add(ear);
  if (own) L.push([own, 1, 0]);
  if (bag) add(bag + '_b', 3); if (hair) add(hair + '_b', 3); return L;
}
let R3 = null, loader; const bakeScene = new THREE.Scene(), bakeCam = new THREE.OrthographicCamera(-.5, .5, .5, -.5, 0, 1);
export const useRenderer = r => { R3 = r; };
const bu = { map: { value: null }, mask: { value: null }, band: { value: new THREE.Vector2(0, 352) }, kind: { value: 0 }, useMask: { value: 0 }, tintSkin: { value: 0 }, hair: { value: new THREE.Vector4() }, top: { value: new THREE.Vector4() }, bot: { value: new THREE.Vector4() }, skin: { value: new THREE.Vector3(1, 1, 1) } };
const bm = o => new THREE.ShaderMaterial({ uniforms: bu, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}', fragmentShader: BAKE, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, ...o });
const BM = [bm({ blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor }), bm({ blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), bm({ blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), bm({ blendSrc: THREE.OneMinusDstAlphaFactor, blendDst: THREE.OneFactor })];
let bakeMesh, queue = Promise.resolve();
export function bake(L, rt, own) { return queue = queue.then(() => bakeNow(L, rt, own)).catch(() => {}); }
async function bakeNow(L, rt, own) {
  if (!bakeMesh) { bakeMesh = new THREE.Mesh(quad, BM[0]); bakeMesh.frustumCulled = false; bakeScene.add(bakeMesh); loader = new THREE.TextureLoader(); }
  const k = L.s === 'k', list = k ? [] : layers(L.w || {}, own), B = tex.meta.parts;
  const got = await Promise.all(list.map(([n]) => typeof n === 'string' ? (B[n] ? load(loader, `p/${n}.webp`).catch(() => null) : null) : n));
  col(L.hair, bu.hair.value); col(L.top, bu.top.value); col(L.bot, bu.bot.value); const c = new THREE.Color().setStyle(L.skin || '#ffffff', THREE.LinearSRGBColorSpace); bu.skin.value.set(c.r, c.g, c.b);
  const pt = R3.getRenderTarget(), ac = R3.autoClear, sa = R3.shadowMap.needsUpdate; R3.autoClear = false; R3.shadowMap.needsUpdate = false; rt.texture.generateMipmaps = false; R3.setRenderTarget(rt);
  const draw = (t, kind, band, skin) => { bu.map.value = t; bu.kind.value = kind; bu.band.value.set(...band); bu.tintSkin.value = skin; bakeMesh.material = BM[kind]; R3.render(bakeScene, bakeCam); };
  bu.mask.value = tex.mask; bu.useMask.value = k ? 0 : 1; if (!list.length) rt.texture.generateMipmaps = true; draw(tex[k ? 'k' : 'b'], 0, [0, 352], 0);
  list.forEach(([n, kind, skin], i) => { if (i === list.length - 1) rt.texture.generateMipmaps = true; const t = got[i]; if (!t) { if (i === list.length - 1) draw(none, 1, [0, 352], 0); return; } if (typeof n === 'string') { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } draw(t, kind, typeof n === 'string' ? B[n] : [0, 352], skin); if (typeof n === 'string') t.dispose(); });
  R3.setRenderTarget(pt); R3.autoClear = ac; R3.shadowMap.needsUpdate = sa;
}
const quad = new THREE.PlaneGeometry(1, 1);
let shadowTex;
const col = (c, u) => { if (c) { const k = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); u.set(k.r, k.g, k.b, 1); } else u.set(1, 1, 1, 0); };
export const EXPR = ['blink', 'smile', 'wink', 'wow', 'sad', 'angry', 'shy', 'sleepy'];

export class Avatar {
  constructor(small) {
    if (!shadowTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(70,40,50,.5)'); r.addColorStop(.6, 'rgba(70,40,50,.28)'); r.addColorStop(1, 'rgba(70,40,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); shadowTex = new THREE.CanvasTexture(c); }
    this.obj = new THREE.Group();
    const f = n => ({ value: n }), q = small ? .5 : 1;
    this.rt = new THREE.WebGLRenderTarget(CW * 16 * q, CH * ROWS * q, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); this.rt.texture.anisotropy = 4;
    this.u = { map: f(this.rt.texture), expr: f(tex.expr), size: f(new THREE.Vector2(CW * U, CH * U)), cell: f(new THREE.Vector2()), ex: f(-1), exc: f(0), dim: f(1), lean: f(0), sy: f(1), sx: f(1), hop: f(0), skin: f(new THREE.Vector3(1, 1, 1)) };
    this.mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    this.sh = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); this.sh.rotation.x = -Math.PI / 2; this.sh.scale.set(.75, .55, 1); this.sh.position.y = .045; this.sh.renderOrder = 4;
    this.obj.add(this.mesh, this.sh);
    this.pos = this.obj.position; this.h = 0; this.speed = 0; this.ph = 0; this.act = null; this.emo = null; this.t = Math.random() * 9; this.look({});
  }
  look(L, own = null) { // {s:'b'|'k', hair, skin, top, bot, w:{hair,top,out,bot,leg,sock,shoe,bag,ear}}
    this.L = L; this.s = L.s === 'k' ? 'k' : 'b';
    const k = new THREE.Color().setStyle(L.skin || '#ffffff', THREE.LinearSRGBColorSpace); this.u.skin.value.set(...(this.s === 'k' ? [1, 1, 1] : [k.r, k.g, k.b]));
    this.exS = this.s; return bake(L, this.rt, own);
  }
  dispose() { this.rt.dispose(); this.mesh.material.dispose(); }
  play(name) { this.act = { name, t: 0 }; }
  face(i) { this.emo = { i, t: 7 }; }
  update(dt, cam) {
    this.t += dt; const u = this.u, camA = Math.atan2(cam.x - this.pos.x, cam.z - this.pos.z);
    let row = 0, h = this.h, hop = 0, lean = 0, sx = 1, sy = 1 + Math.sin(this.t * 2.2) * .006, off = 0;
    const v = this.speed;
    if (v > .15) { // 걷기와 달리기: 이동한 거리만큼 발이 움직입니다
      const run = v > 2.5; this.ph = (this.ph + dt * v / (run ? 1.9 : 1.15)) % 1;
      const f = Math.floor(this.ph * 4), q = this.ph * 4 - f, odd = f === 2;
      row = run ? (f % 2 ? 4 : 3) : (f % 2 ? 2 : 1);
      if (odd) row = run ? 6 : 5;
      hop = run ? (f % 2 ? Math.sin(q * Math.PI) * .07 + .03 : .02 * Math.abs(q - .5)) : (f % 2 ? .014 * Math.sin(q * Math.PI) + .008 : 0);
      sy = run ? (f % 2 ? 1.01 : .985) : 1; this.act = null;
    } else this.ph = .1;
    if (this.act) {
      const a = this.act, t = a.t += dt; let len = 1;
      if (a.name === 'jump') { len = 1.3; const q = t / .65 % 1; hop = 4 * .55 * q * (1 - q); sy = q < .1 || q > .92 ? .9 : 1.03; sx = 2 - sy; }
      if (a.name === 'spin') { len = 1.1; h += Math.PI * 4 * (t / 1.1) * (2 - t / 1.1); hop = Math.sin(t / 1.1 * Math.PI) * .12; }
      if (a.name === 'stomp') { len = 2.4; const i = Math.floor(t * 7); h = camA; row = i % 2 ? 6 : 3; hop = (t * 7 % 1) * .05; }
      if (a.name === 'peek') { len = 2.4; h = camA + Math.sin(t / 2.4 * Math.PI * 2) * 1.25; }
      if (a.name === 'sway') { len = 4; h = camA; lean = Math.sin(t * 4.5) * .1; hop = Math.abs(Math.sin(t * 4.5)) * .03; }
      if (t > len) this.act = null;
    }
    let d = Math.round((h - camA) / (Math.PI / 8)) % 16; if (d < 0) d += 16;
    u.cell.value.set(d, row); u.hop.value = hop; u.lean.value = lean; u.sx.value = sx; u.sy.value = sy;
    // 표정과 눈 깜빡임은 정면 쪽에서 서 있을 때 그려집니다
    let e = -1; if (this.emo) { this.emo.t -= dt; e = this.emo.i; if (this.emo.t < 0) { this.emo = null; e = -1; } }
    if (e < 0 && this.t % 3.7 < .13) e = 0;
    const c = { 0: 0, 15: 1, 1: 2 }[d]; u.ex.value = row === 0 && c !== undefined ? e : -1; u.exc.value = (c || 0) + (this.s === 'k' ? 3 : 0);
    this.sh.scale.setScalar(1).multiply(new THREE.Vector3(.75, .55, 1)).multiplyScalar(1 - hop * .5); this.hop = hop;
  }
}
