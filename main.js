// 퍼피월드: 화면, 조작, 채팅, 꾸미기, 함께 접속
import * as THREE from 'three';
import { wind, ITEMS, DEFAULTS, makeItem, clock, canvasTex } from './items.js';
import { Avatar, loadAvatars, useRenderer, tex, EXPR, PARTS, CW, CH } from './avatar.js';
import { makeInside, makeOutside, ROOM, DOORZ, HOUSE, YARD } from './world.js';
import { makeSky, okEnv, TIMES, WEATHERS } from './sky.js';
import { makeSocial, crownIcon, svg } from './social.js';
import { makeBot, BOT } from './bot.js';
import * as snd from './sound.js';
import { makePets } from './pets.js';
import { pixel } from './pixel.js';
import { makeBgm, SONGS } from './bgm.js';
import { makeTune } from './tune.js';
import { makeHearts } from './hearts.js';
import { makeTwinkle } from './twinkle.js';
import { makePow, POW_LOCK } from './pow.js';

const LOADING_MS = 7000, BUBBLE_MS = 10000;
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('puppy.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('puppy.' + k, JSON.stringify(v)); } catch {} } };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v, d = 0) => Number.isFinite(v) ? v : d;
const angLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// ---------- 장면 ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
useRenderer(renderer); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 160);
const hemi = new THREE.HemisphereLight('#ffffff', '#ffd9b8', 2.1), sun = new THREE.DirectionalLight('#fff0d6', 2.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(hemi, sun, sun.target);
const zones = { in: makeInside(), out: makeOutside() }, items = { in: [], out: [] }, layers = { in: new THREE.Group(), out: new THREE.Group() };
for (const z of ['in', 'out']) { zones[z].add(layers[z]); scene.add(zones[z]); }
let zone = 'out', mode = 'load'; // mode: load, start, play, furn, ward
const sky = makeSky(scene, hemi, sun, zones); let env = okEnv();
const wet = () => snd.rain(env.w === 'rain' && mode !== 'load' && mode !== 'start' ? 1 : 0, zone === 'in');
// 달 조명: 하나씩 눌러 켜고 끕니다. 방 전등과 따로이고, 누구나 할 수 있습니다. 자리로 구별합니다
const moons = new Map(), moonKey = it => (it.zone || zone) + Math.round(it.x * 20) + '.' + Math.round(it.z * 20), moonL = new THREE.PointLight('#ffe2a0', 0, 5, 1.8); scene.add(moonL);
const moonSend = () => { if (S.n) net.send({ mn: [...moons].slice(-12).map(([k, v]) => [k, ...v]) }); };
function moonsUp() { let lit = null; const dark = env.t === 'night' ? 1 : env.t === 'dusk' ? .6 : env.t === 'dawn' ? .75 : lamp.on ? .15 : .5; for (const it of items[zone]) { const m = it.o?.userData.moon; if (!m) continue; const on = moons.get(moonKey(it))?.[1] !== 0; if (!m[2]) { m[2] = sky.glow(m[1], 1.5, 0); m[2].position.y = .29; m[2].raycast = () => {}; it.o.add(m[2]); } m[0].material.color.set(m[1]); if (!on) m[0].material.color.lerp(new THREE.Color('#6d6a78'), .78).multiplyScalar(1.05 - dark * .6); m[2].visible = on; m[2].material.opacity = .18 + dark * (lamp.on ? .25 : .5); if (on && !lit) lit = it; } moonL.intensity = lit ? dark * (lamp.on ? .8 : 2.6) : 0; if (lit) { moonL.position.set(lit.x, lit.y + .7, lit.z); moonL.color.set(lit.o.userData.moon[1]); } }
function moonTap(it) { const k = moonKey(it), v = moons.get(k) || [0, 1]; moons.delete(k); moons.set(k, [v[0] + 1, v[1] ? 0 : 1]); moonsUp(); snd.play('click'); moonSend(); }
// 방 전등: 누구나 켜고 끌 수 있습니다. 누른 횟수 n이 큰 쪽이 지금 상태입니다
const lamp = { n: 0, on: true }, showLamp = () => { const b = $('blamp'); b.classList.toggle('lit', lamp.on); b.setAttribute('aria-label', lamp.on ? '방 불 끄기' : '방 불 켜기'); b.setAttribute('aria-pressed', lamp.on); };
const setLamp = (n, on) => { lamp.n = n; lamp.on = on; showLamp(); applySky(); };
const applySky = () => { wet(); sky.apply(env, zone, items.out.filter(i => i.id === 'lamp'), lamp.on); moonsUp(); renderer.shadowMap.needsUpdate = true; };
function setZone(z) {
  zone = z; wind.value = z === 'in' ? 0 : 1; $('blamp').hidden = z !== 'in'; zones.in.visible = z === 'in'; zones.out.visible = z === 'out';
  const s = z === 'in' ? 7 : 15, c = sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 60; c.updateProjectionMatrix();
  applySky(); where();
}
// 휴대폰 키보드가 올라오면 화면을 남은 자리에 맞춰 줄입니다. 그래야 캐릭터가 가려지거나 밀려나지 않습니다
const vv = self.visualViewport, KB = { on: false, top: 0, h: 0 }, VH = () => KB.on ? KB.h : innerHeight;
const resize = () => { const w = innerWidth, h = VH(); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
addEventListener('resize', resize);
function keyboard() {
  if (!vv) return; const full = document.documentElement.clientHeight, on = document.activeElement === $('msg') && full - vv.height > 120, h = Math.round(vv.height), top = Math.round(vv.offsetTop), root = document.documentElement; if (!on && !KB.on) return;
  const grew = on !== KB.on || h !== KB.h; KB.on = on; KB.h = h; KB.top = top; root.classList.toggle('kb', on); root.style.setProperty('--vt', top + 'px'); root.style.setProperty('--vh', h + 'px'); if (!grew) return; resize(); camera(0, false); renderer.render(scene, cam); $('log').scrollTop = 1e6;
}
vv?.addEventListener('resize', keyboard); vv?.addEventListener('scroll', keyboard); for (const n of ['focusin', 'focusout']) document.addEventListener(n, () => { for (const t of [0, 150, 400, 800]) setTimeout(keyboard, t); });

// ---------- 가구 배치 ----------
const half = (id, r) => { const i = ITEMS[id]; return r % 2 ? [i.d / 2, i.w / 2] : [i.w / 2, i.d / 2]; };
const pack = z => items[z].filter(i => i.id !== 'sign').map(i => [i.id, +i.x.toFixed(2), +i.z.toFixed(2), i.r, i.c]);
function addItem(z, a) {
  const [id, x, zz, r = 0, c = 0] = a; if (!Object.hasOwn(ITEMS, id) || id === 'sign' || items[z].length >= 130) return null;
  const B = z === 'in' ? { x: ROOM, z: ROOM } : { x: YARD.x, z: YARD.z1 };
  const it = { id, x: clamp(num(x), -B.x, B.x), z: clamp(num(zz), -B.z, B.z), r: (num(r) | 0) & 3, c: Math.abs(num(c) | 0) % 9, o: null };
  build(it, z); items[z].push(it); return it;
}
// 가구 바닥에 번지는 그늘
const aoGeo = new THREE.PlaneGeometry(1, 1), aoMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex('ao', 64, 64, c => { const d = c.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const k = v => Math.min(1, Math.max(0, (1 - Math.abs(v / 31.5 - 1)) / .3)), a = k(x) * k(y), i = (y * 64 + x) * 4; d.data.set([88, 30, 26, a * a * (3 - 2 * a) * 120], i); } c.putImageData(d, 0, 0); }) });
function build(it, z) { if (it.o) layers[z].remove(it.o); it.o = makeItem(it.id, it.c); it.o.userData.it = it; const d = ITEMS[it.id]; if (!d.flat && !d.small) { const s = new THREE.Mesh(aoGeo, aoMat); s.scale.set(d.w * 1.34, d.d * 1.42, 1); s.rotation.x = -Math.PI / 2; s.position.y = .014; s.renderOrder = 1; s.raycast = () => {}; it.o.add(s); } layers[z].add(it.o); place(it, z); }
function place(it, z) {
  let y = 0; if (ITEMS[it.id].small) for (const q of items[z]) { const d = ITEMS[q.id]; if (q === it || !d.top) continue; const [w, h] = half(q.id, q.r); if (Math.abs(it.x - q.x) <= w + .02 && Math.abs(it.z - q.z) <= h + .02) y = Math.max(y, d.top); }
  it.y = y; it.o.position.set(it.x, y, it.z); it.o.rotation.y = it.r * Math.PI / 2; renderer.shadowMap.needsUpdate = true;
}
const settle = z => { items[z].forEach(i => place(i, z)); if (z === 'out') applySky(); else moonsUp(); };
function setLayout(z, list) { if (!Array.isArray(list)) return; const stay = items[z].filter(i => i.id === 'sign'); for (const i of items[z]) if (i.id !== 'sign') layers[z].remove(i.o); items[z] = stay; list.slice(0, 70).forEach(a => Array.isArray(a) && addItem(z, a)); settle(z); }
function fits(it, z) {
  const d = ITEMS[it.id], [w, h] = half(it.id, it.r);
  if (z === 'in') { if (Math.abs(it.x) + w > ROOM + .02 || Math.abs(it.z) + h > ROOM + .02) return false; if (!d.flat && it.x - w < -2.7 && Math.abs(it.z - DOORZ) < h + .62) return false; }
  else { if (Math.abs(it.x) + w > YARD.x || it.z - h < YARD.z0 || it.z + h > YARD.z1) return false; if (it.z - h < HOUSE.z1 + .1 && Math.abs(it.x) < HOUSE.x + w + .2) return false; if (!d.flat && Math.abs(it.x) < w + .75 && it.z - h < -1.4) return false; }
  if (d.flat || d.small) return true;
  return !items[z].some(q => { if (q === it) return false; const e = ITEMS[q.id]; if (e.flat || e.small) return false; const [a, b] = half(q.id, q.r); return Math.abs(it.x - q.x) < w + a - .06 && Math.abs(it.z - q.z) < h + b - .06; });
}
// 걸을 때 벽과 가구에 부딪히기
function collide(p) {
  const R = .24, push = (x, z, w, h) => { const dx = p.x - x, dz = p.z - z, ox = w + R - Math.abs(dx), oz = h + R - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += (dx < 0 ? -1 : 1) * ox; else p.z += (dz < 0 ? -1 : 1) * oz; } };
  for (let k = 0; k < 2; k++) for (const it of items[zone]) { const d = ITEMS[it.id]; if (d.flat || d.small) continue; const [w, h] = half(it.id, it.r), s = /tree|pine/.test(it.id) ? .5 : .9; push(it.x, it.z, w * s, h * s); }
  if (zone === 'in') { p.x = clamp(p.x, -ROOM + .3, ROOM - .25); p.z = clamp(p.z, -ROOM + .3, ROOM - .25); }
  else { push(0, (HOUSE.z0 + HOUSE.z1) / 2, HOUSE.x + .1, (HOUSE.z1 - HOUSE.z0) / 2); p.x = clamp(p.x, -YARD.x - .6, YARD.x + .6); p.z = clamp(p.z, -10, YARD.z1 + .6); }
}

// ---------- 카메라 ----------
const C = { yaw: 0, pitch: .32, dist: 6.2, tYaw: 0, tPitch: .32, tDist: 6.2, at: new THREE.Vector3(), lift: 0 };
const camSet = (y, p, d, now) => { C.tYaw = y; C.tPitch = p; C.tDist = d; if (now) { C.yaw = y; C.pitch = p; C.dist = d; } };

function camera(dt, now) {
  const k = now ? 1 : 1 - Math.exp(-dt * 9), slow = now ? 1 : 1 - Math.exp(-dt * 5);
  C.yaw += (C.tYaw - C.yaw) * k; C.pitch += (C.tPitch - C.pitch) * k; C.dist += (C.tDist - C.dist) * slow;
  const t = me.pos.clone(); t.y = .86 + (me.hop || 0) * .3;
  const far = mode === 'furn' ? 1 : zone === 'in' ? THREE.MathUtils.smoothstep(C.dist, 11, 22) : 0;
  if (zone === 'in') t.lerp(new THREE.Vector3(0, .5, 0), far); else if (mode === 'furn') t.copy(F.at);
  C.at.lerp(t, now ? 1 : 1 - Math.exp(-dt * 12));
  let d = C.dist; const low = Math.max(-.07 - .3 * THREE.MathUtils.smoothstep(C.dist, 18, 30), C.pitch), dir = new THREE.Vector3(Math.sin(C.yaw) * Math.cos(low), // 그보다 아래로는 땅에 막히므로, 카메라는 그 자리에서 고개만 들어 하늘을 봅니다
    Math.sin(low), Math.cos(C.yaw) * Math.cos(low));
  if (zone === 'out') for (let s = .5; s < d; s += .25) { const x = C.at.x + dir.x * s, y = C.at.y + dir.y * s, z = C.at.z + dir.z * s; if (Math.abs(x) < HOUSE.x + .5 && z < HOUSE.z1 + .35 && z > HOUSE.z0 - .3 && y < 5.6 - Math.abs(z + 7.05) * .9) { d = Math.max(.9, s - .3); break; } }
  cam.position.copy(C.at).addScaledVector(dir, d); cam.position.y = Math.max(zone === 'in' ? .2 : THREE.MathUtils.lerp(.2, -20, THREE.MathUtils.smoothstep(Math.hypot(cam.position.x, cam.position.z - .75), 16, 22)), cam.position.y); // 섬 밖으로 물러나면 섬 아래쪽까지 볼 수 있습니다
  cam.lookAt(C.at); if (C.pitch < low) cam.rotateX(low - C.pitch);
  const lift = mode === 'ward' ? .2 : mode === 'furn' ? .15 : mode === 'start' ? .06 : KB.on ? .08 : 0; C.lift += (lift - C.lift) * (now ? 1 : slow);
  if (C.lift > .001) cam.setViewOffset(innerWidth, VH(), 0, VH() * C.lift, innerWidth, VH()); else if (cam.view) cam.clearViewOffset();
  cam.updateMatrixWorld();
  // 옷장에서는 캐릭터 앞을 가리는 가구를 잠깐 숨깁니다
  for (const it of items[zone]) { let v = true; if (mode === 'ward') { const x = it.x - me.pos.x, z = it.z - me.pos.z, f = x * dir.x + z * dir.z, s = Math.abs(x * dir.z - z * dir.x); v = !(f > -.2 && s < 1.9 && !ITEMS[it.id].flat); } it.o.visible = v; }
  for (const w of zones.in.userData.walls) { const n = w.userData.n; w.visible = (cam.position.x * n[0] + cam.position.z * n[1]) > -ROOM - .05; }
}
const ptr = new Map(), tap = new Map(); let pinch = 0, drag = null;
const gl = $('gl'), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit3 = new THREE.Vector3();
const aim = e => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / VH() * 2); ray.setFromCamera(ndc, cam); };
// 가구를 3초쯤 꾹 누르면 그 가구를 고른 채 배치 모드로 들어갑니다. 누르는 동안 손가락 둘레에 동그라미가 차오릅니다
let press = null; const holdR = $('holdr'), unpress = () => { if (!press) return; clearTimeout(press.a); clearTimeout(press.b); press = null; holdR.classList.remove('on'); };
const itemAt = e => { aim(e); let o = ray.intersectObjects(layers[zone].children, true).find(h => h.object.visible)?.object; while (o && !o.userData.it) o = o.parent; return o?.userData.it; };
function pressStart(e) {
  unpress(); if (mode !== 'play' || busy || ptr.size || e.button) return; const it = itemAt(e); if (!it || !(it.id === 'sign' ? editable || mineSign(it) : editable)) return;
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, a: setTimeout(() => { holdR.style.left = e.clientX + 'px'; holdR.style.top = e.clientY + 'px'; holdR.classList.add('on'); }, 350), b: setTimeout(() => { unpress(); if (mode !== 'play' || busy || !items[zone].includes(it)) return; tap.delete(e.pointerId); ptr.delete(e.pointerId); jend(); navigator.vibrate?.(18); openFurn(it); }, 3000) };
}
gl.addEventListener('contextmenu', e => e.preventDefault());
gl.addEventListener('pointerdown', e => {
  if (KB.on) { $('msg').blur(); return; } // 키보드가 떠 있을 때 빈 곳을 누르면 채팅을 닫습니다
  if (press) unpress(); else pressStart(e);
  gl.setPointerCapture(e.pointerId); tap.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]); social.closeWho();
  // 터치로 화면 왼쪽 아래를 끌면 그 자리에 조이스틱이 나옵니다. 두 손가락이면 확대, 축소입니다
  if (J.id !== null && !J.live) { ptr.set(J.id, [J.ox, J.oy]); J.id = null; }
  else if (mode === 'play' && e.pointerType === 'touch' && J.id === null && !ptr.size && e.clientX < innerWidth * .55 && e.clientY > VH() * .45) { J.id = e.pointerId; J.ox = e.clientX; J.oy = e.clientY; J.live = false; if (document.activeElement === $('msg')) $('msg').blur(); closePops(); return; }
  ptr.set(e.pointerId, [e.clientX, e.clientY]); if (document.activeElement === $('msg')) $('msg').blur(); closePops();
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); if (drag) dropItem(); }
  else if (mode === 'furn') { aim(e); const h = ray.intersectObjects(layers[zone].children, true)[0]; let o = h && h.object; while (o && !o.userData.it) o = o.parent; if (F.sel?.id === 'sign' && !F.sel.sid && o?.userData.it !== F.sel) $('signt').blur(); else if (o && !canTouch(o.userData.it)) { select(null); if (o.userData.it.id === 'sign') toast('다른 사람이 세운 표지판이에요'); } else if (o && o.userData.it.id === 'sign' && !mineSign(o.userData.it)) select(o.userData.it); else if (o) { const it = o.userData.it; select(it); ground.constant = -it.y; ray.ray.intersectPlane(ground, hit3); drag = { it, dx: it.x - hit3.x, dz: it.z - hit3.z, ok: [it.x, it.z] }; } else select(null); }
});
gl.addEventListener('pointermove', e => {
  if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) unpress();
  if (e.pointerId === J.id) return jm(e);
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(pinch / Math.max(d, 1)); pinch = d; return; }
  if (drag) { aim(e); if (ray.ray.intersectPlane(ground, hit3)) { const it = drag.it, [w, h] = half(it.id, it.r), B = zone === 'in' ? [ROOM, ROOM] : [YARD.x, YARD.z1]; it.x = Math.round(clamp(hit3.x + drag.dx, -B[0] + w, B[0] - w) * 20) / 20; it.z = Math.round(clamp(hit3.z + drag.dz, -B[1] + h, B[1] - h) * 20) / 20; place(it, zone); const ok = fits(it, zone); if (ok) drag.ok = [it.x, it.z]; ringColor(ok); } return; }
  C.tYaw -= dx * .0075; C.tPitch = clamp(C.tPitch + dy * .005, zone === 'out' && mode === 'play' ? -1.4 : .03, 1.35);
});
const dropItem = () => { const { it, ok } = drag; drag = null; [it.x, it.z] = ok; settle(zone); ringColor(true); saveIt(it); };
for (const n of ['pointerup', 'pointercancel']) gl.addEventListener(n, e => { unpress(); const p = tap.get(e.pointerId); tap.delete(e.pointerId); if (e.pointerId === J.id) jend(); ptr.delete(e.pointerId); if (drag) dropItem(); if (n === 'pointerup' && p && mode === 'play' && e.timeStamp - p[2] < 500 && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 10) pick(e.clientX, e.clientY); });
const zoom = k => C.tDist = clamp(C.tDist * k, 1.7, zone === 'in' ? 34 : 42);
gl.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * .004)); }, { passive: false });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault());

// ---------- 조이스틱 ----------
const J = { x: 0, y: 0, id: null, live: false }, stick = $('stick'), knob = stick.firstElementChild, keys = new Set();
const jset = (x, y) => { const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } J.x = x; J.y = y; knob.style.transform = `translate(${x * 38}px,${y * 38}px)`; stick.classList.toggle('run', Math.hypot(x, y) > .68); };
const jm = e => { const dx = e.clientX - J.ox, dy = e.clientY - J.oy; if (!J.live) { if (Math.hypot(dx, dy) < 8) return; J.live = true; const r = 62; stick.style.left = clamp(J.ox - r, 8, innerWidth - 2 * r - 8) + 'px'; stick.style.top = clamp(J.oy - r, 8, VH() - 2 * r - 8) + 'px'; stick.classList.add('on'); } jset(dx / 46, dy / 46); };
const jend = () => { J.id = null; J.live = false; stick.classList.remove('on'); jset(0, 0); };
addEventListener('keydown', e => { if (e.target.matches('input') || social.open()) return; keys.add(e.code); if (e.code === 'Enter' && mode === 'play') { e.preventDefault(); $('msg').focus(); } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); jend(); });
// 화면에서 누른 자리에 있는 캐릭터 찾기
function pick(x, y) {
  let best = null, near = 1e9;
  for (const a of [me, ...others.values()]) { if (!a.obj.visible) continue; v3.copy(a.pos); v3.y += .8; const D = cam.position.distanceTo(v3); v3.project(cam); if (v3.z > 1) continue; const s = VH() / (2 * Math.tan(cam.fov * Math.PI / 360) * D), X = (v3.x + 1) / 2 * innerWidth, Y = (1 - v3.y) / 2 * VH(); if (Math.abs(x - X) < Math.max(24, s * .34) && Math.abs(y - Y) < Math.max(34, s * .86) && D - (a === me ? 0 : .6) < near) { near = D - (a === me ? 0 : .6); best = a; } }
  const pt = petAt(x, y, near + .3); if (pt >= 0) { love(pt); return net.send({ pt: [++S.id, pt] }); }
  aim({ clientX: x, clientY: y }); const hit = ray.intersectObjects(layers[zone].children, true).find(h => h.object.visible); let o = hit?.object; while (o && !o.userData.it) o = o.parent; let it = o?.userData.it, d = 38; const tap = it && /mailbox|sign|moon/.test(it.id); if (best && !(tap && hit.distance < near)) return social.who(best); // 앞에 선 표지판과 우체통이 뒤에 있는 캐릭터보다 먼저입니다
  if (!tap) for (const q of items[zone]) if (/mailbox|sign|moon/.test(q.id)) { v3.set(q.x, q.y + ({ sign: .5, moon: .29 }[q.id] || .85), q.z).project(cam); const k = Math.hypot((v3.x + 1) / 2 * innerWidth - x, (1 - v3.y) / 2 * VH() - y); if (v3.z < 1 && k < d) { d = k; it = q; } }
  if (it?.id === 'mailbox') social.openBook(); else if (it?.id === 'moon') moonTap(it); else if (it?.id === 'sign') note(it); // 우체통은 방명록, 표지판은 적힌 글
}
let busy = false;
function move(dt) {
  let x = J.x, y = J.y; const K = (a, b) => (keys.has(a) || keys.has(b)) ? 1 : 0, kx = K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), ky = K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp');
  if (kx || ky) { const l = Math.hypot(kx, ky), s = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : .5; x = kx / l * s; y = ky / l * s; }
  const m = Math.hypot(x, y); let want = 0;
  if (m > .12 && !busy && !me.pow && mode === 'play') { want = m > .68 ? 3.9 : .9 + m * 1.1; me.h = angLerp(me.h, C.yaw + Math.atan2(x, y), 1 - Math.exp(-dt * 14)); }
  me.speed += (want - me.speed) * (1 - Math.exp(-dt * (want ? 9 : 16))); if (me.speed < .05) me.speed = 0;
  if (me.speed) { const a = C.yaw + Math.atan2(x, y), o = me.pos.clone(), h = m > .12 ? a : me.h; me.pos.x += Math.sin(h) * me.speed * dt; me.pos.z += Math.cos(h) * me.speed * dt; collide(me.pos); if (want && me.pos.distanceTo(o) < me.speed * dt * .15) me.speed = Math.min(me.speed, .9); }
  if (busy || mode !== 'play') return;
  if (zone === 'out' && Math.abs(me.pos.x) < .7 && me.pos.z < -3.95) go('in');
  else if (zone === 'in' && me.pos.x < -3.5 && Math.abs(me.pos.z - DOORZ) < .62) go('out');
}
function go(z) {
  busy = true; $('iris').classList.add('on');
  setTimeout(() => {
    setZone(z); if (z === 'in') { me.pos.set(-2.75, 0, DOORZ); me.h = Math.PI / 2; camSet(Math.PI / 4, .6, innerWidth < VH() ? 27 : 17, true); setTimeout(() => { if (zone === 'in' && mode === 'play') { C.tDist = 9.5; C.tPitch = .5; } }, 1500); }
    else { me.pos.set(0, 0, -3); me.h = 0; camSet(0, .3, 6.6, true); }
    me.speed = 0; camera(0, true); $('iris').classList.remove('on'); setTimeout(() => busy = false, 250);
  }, 300);
}

// ---------- 말풍선과 이름 ----------
const tagOf = a => { if (a.tag) return a.tag; const t = el('div', 'tag'); t.append(el('div', 'nm'), el('div', 'top')); $('tags').append(t); return a.tag = t; };
const naming = (a, n) => { a.name = n; const e = tagOf(a).firstChild; e.textContent = n; if (a.crown) e.prepend(crownIcon()); };
function pop(a, node, ms) { const b = tagOf(a).children[1]; b.append(node); const l = b.querySelectorAll('.bub'); for (let i = 0; i < l.length - 3; i++) l[i].remove(); setTimeout(() => { node.classList.add('bye'); setTimeout(() => node.remove(), 800); }, ms); }
const bubble = (a, text) => pop(a, el('div', 'bub glass', text), BUBBLE_MS);
const MARK = { smile: '♪', wink: '♥', wow: '!', sad: 'ㅠㅠ', angry: '#', shy: '♡', sleepy: 'zZ' };
const emote = (a, n) => { a.face(EXPR.indexOf(n)); if (a.speed < .15) a.h = Math.atan2(cam.position.x - a.pos.x, cam.position.z - a.pos.z); for (const o of tagOf(a).children[1].querySelectorAll('.emo')) o.remove(); pop(a, (() => { const d = el('div', 'bub glass emo', n === 'angry' ? '' : MARK[n]); if (n === 'angry') d.append(pixel('angry', 'vein')); return d; })(), 3200); };
// 버튼을 누르면 뾱. 전등 스위치는 딸깍 소리가 따로 있습니다
document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && b.id !== 'blamp') snd.play('pop'); }, true);
const v3 = new THREE.Vector3();
function tags() {
  for (const a of [me, ...others.values()]) {
    const t = tagOf(a), on = a.obj.visible && mode !== 'start' && mode !== 'load' && mode !== 'ward'; let ok = false;
    if (on) { v3.copy(a.pos); v3.y += .02; v3.project(cam); const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * VH(); ok = v3.z < 1; if (ok) { t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const s = VH() / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(a.pos)); const up = -(1.68 + a.hop) * s; t.style.setProperty('--h', Math.round(-up) + 'px'); const b = t.children[1], w = b.offsetWidth / 2 + 8; const lift = Math.min(-up - 6, y - 82); t.firstChild.style.bottom = lift + 'px'; b.style.bottom = lift + 21 + 'px'; // 머리 위에 닉네임, 그 위에 말풍선
      b.style.marginLeft = clamp(0, w - x, innerWidth - w - x) + 'px'; } }
    t.style.display = ok ? '' : 'none'; if (social.at() === a) social.place(ok, t);
  }
}

// ---------- 채팅 ----------
const log = $('log'), clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, '').trim().slice(0, n);
function line(name, text) { const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40, p = el('p', name ? '' : 'sys'); if (name) p.append(el('b', '', name)); p.append(text); log.append(p); while (log.children.length > 200) log.firstChild.remove(); if (stick) log.scrollTop = log.scrollHeight; }
function toast(t) { const d = el('div', 'glass', t); $('toast').append(d); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => { d.classList.add('bye'); setTimeout(() => d.remove(), 400); }, 3200); }
const announce = t => { toast(t); line('', t); };
const msg = $('msg'), hud = $('hud');
msg.addEventListener('focus', () => { onLog = false; closePops(); hud.classList.add('chat'); log.hidden = false; log.scrollTop = log.scrollHeight; });
let onLog = false; log.addEventListener('pointerdown', () => { onLog = true; }); // 기록을 만지는 동안은 열어 둡니다
const closeChat = () => { hud.classList.remove('chat'); log.hidden = true; };
msg.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== msg && !onLog) closeChat(); }, 120));
$('chat').querySelector('button').addEventListener('pointerdown', e => e.preventDefault()); // 전송해도 키보드가 닫히지 않게
// 채팅에 '다시등장'이라고 치면 처음 입장한 자리로 돌아갑니다
const born = new THREE.Vector3(); function again() { if (busy || mode !== 'play') return; if (me.pow) return toast('헤롱헤롱이 끝나면 다시 해주세요'); busy = true; jend(); me.speed = 0; me.act = null; $('iris').classList.add('on'); setTimeout(() => { if (zone !== 'out') setZone('out'); me.pos.copy(born); collide(me.pos); me.h = 0; camSet(0, .26, 6.2, true); camera(0, true); net.pos(); $('iris').classList.remove('on'); snd.play('enter', .8); setTimeout(() => { busy = false; act(me, 'spin'); net.act('spin'); }, 250); }, 320); }
// ---------- 고양이와 강아지: 누르면 하트 말풍선이 뜨고, 다른 사람에게도 보입니다 ----------
const pets = makePets(scene, collide);
function love(i) { const p = pets.list[i]; if (!p) return; pets.love(i); p.tag?.remove(); clearTimeout(p.off); const t = p.tag = el('div', 'tag'), h = el('div', 'top'), b = el('div', 'bub glass heart'); b.append(pixel('h')); h.append(b); t.append(h); $('tags').append(t); p.off = setTimeout(() => { b.classList.add('bye'); setTimeout(() => { t.remove(); if (p.tag === t) p.tag = null; }, 800); }, 2600); }
function petTags() { for (const p of pets.list) if (p.tag) { v3.copy(p.pos); v3.y += .62; v3.project(cam); const ok = p.g.visible && v3.z < 1; p.tag.style.display = ok ? '' : 'none'; if (ok) p.tag.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * VH()).toFixed(1)}px)`; } }
function petAt(x, y, near) { let b = -1, m = 1e9; pets.list.forEach((p, i) => { if (!p.g.visible) return; v3.copy(p.pos); v3.y += .28; const D = cam.position.distanceTo(v3); v3.project(cam); if (v3.z > 1 || D > near) return; const s = VH() / (2 * Math.tan(cam.fov * Math.PI / 360) * D), k = Math.hypot((v3.x + 1) / 2 * innerWidth - x, (1 - v3.y) / 2 * VH() - y); if (k < Math.max(26, s * .36) && k < m) { m = k; b = i; } }); return b; }
$('chat').addEventListener('submit', e => { e.preventDefault(); const t = clean(msg.value, 60); if (/^\/?다시\s*등장!*$/.test(t)) { msg.value = ''; msg.blur(); return again(); } if (t && !social.say(t)) return; msg.value = ''; if (!t) return; bubble(me, t); line(me.name, t); net.say(t); });
function closePops() { $('emos').hidden = $('acts').hidden = true; $('bemo').classList.remove('on'); $('bact').classList.remove('on'); if (!log.hidden && document.activeElement !== msg) closeChat(); }
const popup = (b, p) => $(b).addEventListener('click', () => { const h = $(p).hidden; msg.blur(); closeChat(); closePops(); $(p).hidden = !h; $(b).classList.toggle('on', h); });
popup('bemo', 'emos'); popup('bact', 'acts');
// 인사는 몸을 움직이지 않고 이쪽을 보며 이모티콘 말풍선을 띄웁니다
const EMOJI = { bow: '👋' };
const twinkle = makeTwinkle(scene);
function act(a, k) {
  if (k === 'spin') twinkle.burst(a);
  if (!EMOJI[k]) return a.play(k);
  a.act = null; if (a.speed < .15) a.h = Math.atan2(cam.position.x - a.pos.x, cam.position.z - a.pos.z);
  for (const o of tagOf(a).children[1].querySelectorAll('.wave')) o.remove(); const b = el('div', 'bub glass wave ' + k); b.append(el('span', '', EMOJI[k])); pop(a, b, 4000);
}
const ACTS = { bow: '인사', jump: '폴짝', spin: '빙글', stomp: '신나', peek: '두리번', sway: '살랑살랑' };
for (const [k, n] of Object.entries(ACTS)) { const b = el('button', '', n); b.onclick = () => { act(me, k); net.act(k); closePops(); }; $('acts').append(b); }
const FACES = { smile: '웃음', wink: '윙크', shy: '부끄', wow: '놀람', sad: '슬픔', angry: '화남', sleepy: '졸려' };
function drawFaces() {
  $('emos').textContent = ''; const s = look.s === 'k' ? 'k' : 'b', im = tex[s].image, ex = tex.expr.image;
  for (const [k, n] of Object.entries(FACES)) { const b = el('button'), c = el('canvas'); c.width = 184; c.height = 124; const g = c.getContext('2d'); g.fillStyle = '#ffe3e6'; g.fillRect(0, 0, 184, 124); g.drawImage(im, 68, 42, 92, 62, 0, 0, 184, 124); g.drawImage(ex, (s === 'k' ? 3 : 0) * 368, EXPR.indexOf(k) * 184, 368, 184, 0, 24, 184, 92); b.append(c, n); b.onclick = () => { emote(me, k); net.emo(k); closePops(); }; $('emos').append(b); }
}

// ---------- 가구 꾸미기 ----------
const F = { at: new THREE.Vector3(), sel: null, cat: '' }; let editable = !self.claude;
const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ff5f86', transparent: true, opacity: .9, depthTest: false })); ring.renderOrder = 9; ring.visible = false; scene.add(ring);
const ringColor = ok => { ring.material.color.set(ok ? '#ff5f86' : '#d02020'); if (F.sel) { ring.position.set(F.sel.x, F.sel.y + .04, F.sel.z); } };
function select(it) {
  const was = F.sel; if (was && was !== it && was.id === 'sign' && !was.sid) dropSign(was); F.sel = it; ring.visible = !!it; if (!it) $('signf').hidden = true; $('sel').hidden = !it; $('orb').hidden = !it; $('fhint').hidden = !!it; if (!it) return;
  const [w, h] = half(it.id, it.r), s = new THREE.Shape(), o = .1, i = .04, R = (s, a, b) => { s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b); }; R(s, w + o, h + o); const p = new THREE.Path(); R(p, w + i, h + i); s.holes.push(p);
  ring.geometry.dispose(); ring.geometry = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); $('sel').firstElementChild.textContent = it.id === 'sign' && it.name ? `${it.name}님의 표지판` : ITEMS[it.id].n; const sg = it.id === 'sign', my = !sg || mineSign(it); $('srot').hidden = !my; $('scol').hidden = sg || ITEMS[it.id].c.length < 2; $('signf').hidden = !(sg && my); if (sg && my) { $('signt').value = it.text || ''; if (!it.sid) $('signt').focus(); } ringColor(true);
}
const thumbs = {};
function thumb(id, cv) {
  if (!thumbs[id]) {
    const S = 144, rt = new THREE.WebGLRenderTarget(S, S, { samples: 4, colorSpace: THREE.SRGBColorSpace }), sc = new THREE.Scene(), o = makeItem(id); sc.add(new THREE.HemisphereLight('#fff', '#ffdcc0', 2.2), o); const l = new THREE.DirectionalLight('#fff3dd', 2); l.position.set(3, 6, 4); sc.add(l);
    const bx = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()), k = new THREE.OrthographicCamera(-bx.radius, bx.radius, bx.radius, -bx.radius, .1, 50); k.position.copy(bx.center).add(new THREE.Vector3(6, 5.500, 8)); k.lookAt(bx.center);
    const pc = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha(); renderer.setClearColor('#ffffff', 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, k);
    const d = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(rt, 0, 0, S, S, d); renderer.setRenderTarget(null); renderer.setClearColor(pc, pa); rt.dispose();
    const im = new ImageData(S, S); for (let y = 0; y < S; y++) im.data.set(d.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); thumbs[id] = im;
    renderer.shadowMap.needsUpdate = true;
  }
  cv.width = cv.height = 144; cv.getContext('2d').putImageData(thumbs[id], 0, 0);
}
function furnList() {
  const all = Object.entries(ITEMS).filter(([, i]) => i.any || editable && !!i.out === (zone === 'out')), cats = [...new Set(all.map(([, i]) => i.cat))]; if (!cats.includes(F.cat)) F.cat = cats[0];
  $('fcat').replaceChildren(...cats.map(c => { const b = el('button', 'pill' + (c === F.cat ? ' on' : ''), c); b.onclick = () => { F.cat = c; furnList(); }; return b; }));
  $('flist').replaceChildren(...all.filter(([, i]) => i.cat === F.cat).map(([id, i]) => { const b = el('button', 'card'), c = el('canvas'); thumb(id, c); b.append(c, i.n); b.onclick = () => newItem(id); return b; })); $('flist').scrollLeft = 0;
}
// ---------- 표지판: 누구나 세우고, 세운 사람만 고칩니다. 서버장은 치울 수 있습니다 ----------
let board = null; const mineSign = it => !it.sid || it.by === board?.me, canTouch = it => it.id === 'sign' ? editable || mineSign(it) : editable;
const spot = it => [it.zone, +it.x.toFixed(2), +it.z.toFixed(2), it.r], saveIt = it => { if (it.id !== 'sign') saveLayout(); else if (it.sid) board.edit(it.sid, { s: spot(it) }); };
function dropSign(it) { layers[it.zone].remove(it.o); items[it.zone] = items[it.zone].filter(i => i !== it); it.tag?.remove(); }
function putSign(p) { const it = { id: 'sign', c: 0, o: null, ...p }; build(it, it.zone); items[it.zone].push(it); place(it, it.zone); return it; }
function syncSigns() {
  const seen = new Set(), count = {}; for (const e of board.list().slice(-80)) { if ((count[e.by] = (count[e.by] || 0) + 1) > 5 && !e.crown) continue; seen.add(e.id); const [z, x, zz, r] = e.s, B = z === 'in' ? [ROOM, ROOM] : [YARD.x, YARD.z1], p = { sid: e.id, zone: z, x: clamp(x, -B[0], B[0]), z: clamp(zz, -B[1], B[1]), r, text: clean(e.x, 40), name: clean(e.n, 8), by: e.by };
    let it = [...items.in, ...items.out].find(i => i.sid === e.id); if (it && it.zone !== z) { dropSign(it); it = null; } if (!it) putSign(p); else if (drag?.it !== it) { Object.assign(it, p); place(it, z); } }
  for (const it of [...items.in, ...items.out]) if (it.sid && !seen.has(it.sid)) { if (F.sel === it) select(null); dropSign(it); }
}
function newSign() {
  if (!board) return toast('표지판을 불러오는 중이에요'); if (F.sel?.id === 'sign' && !F.sel.sid) return $('signt').focus(); if (!editable && board.list().filter(e => e.by === board.me).length >= 5) return toast('표지판은 한 사람이 5개까지 세울 수 있어요');
  const it = putSign({ zone, x: F.at.x, z: F.at.z, r: 0, sid: null, by: board.me }); let ok = false; for (let r = .8; r < 9 && !ok; r += .25) for (let a = 0; a < 16 && !ok; a++) { it.x = Math.round((F.at.x + Math.sin(a * Math.PI / 8) * r) * 20) / 20; it.z = Math.round((F.at.z + Math.cos(a * Math.PI / 8) * r) * 20) / 20; ok = fits(it, zone); }
  if (!ok) { dropSign(it); return toast('놓을 자리가 없어요'); } settle(zone); select(it);
}
$('signf').onsubmit = e => { e.preventDefault(); const it = F.sel, t = clean($('signt').value, 40); if (!it || it.id !== 'sign') return; if (!t) return toast('표지판에 적을 글을 써주세요'); $('signt').blur(); it.text = t; if (it.sid) board.edit(it.sid, { x: t }); else { it.sid = board.newId(); it.name = me.name; board.add(me.name, t, { s: spot(it), id: it.sid }); } toast('표지판에 적었어요'); select(null); };
// 가까이 가거나 누르면 글이 말풍선으로 잠깐 뜹니다
function note(it) { if (!it.text) return; it.tag?.remove(); clearTimeout(it.off); const t = it.tag = el('div', 'tag'), h = el('div', 'top'), b = el('div', 'bub glass note', it.text); if (it.name) b.append(el('small', '', it.name)); h.append(b); t.append(h); $('tags').append(t); it.off = setTimeout(() => { b.classList.add('bye'); setTimeout(() => { t.remove(); if (it.tag === t) it.tag = null; }, 800); }, 5000); }
// 말풍선이 캐릭터와 겹치면 비쳐 보이게 합니다
const v4 = new THREE.Vector3(); function faint(h, x, y) { const w = h.offsetWidth / 2, t = h.offsetHeight; let on = false; for (const a of [me, ...others.values()]) { if (on || !a.obj.visible) continue; v4.copy(a.pos); v4.y += .82; const s = VH() / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(v4)); v4.project(cam); if (v4.z > 1) continue; on = Math.abs((v4.x + 1) / 2 * innerWidth - x) < w + s * .2 && Math.abs((1 - v4.y) / 2 * VH() - (y - t / 2)) < t / 2 + s * .78; } h.classList.toggle('faint', on); }
function notes() {
  for (const z of ['in', 'out']) for (const it of items[z]) { if (it.id !== 'sign') continue; const d = z === zone && mode === 'play' ? Math.hypot(it.x - me.pos.x, it.z - me.pos.z) : 9; if (d < 1.25 && !it.near) { it.near = true; note(it); } else if (d > 1.7) it.near = false;
    if (it.tag) { let ok = z === zone && mode === 'play'; if (ok) { v3.set(it.x, it.y + .84, it.z).project(cam); ok = v3.z < 1; const x = (v3.x + 1) / 2 * innerWidth, h = it.tag.firstChild, w = h.offsetWidth / 2 + 8; faint(h, clamp(x, w, Math.max(w, innerWidth - w)), Math.max(h.offsetHeight + 66, (1 - v3.y) / 2 * VH())); it.tag.style.transform = `translate(${x.toFixed(1)}px,${Math.max(h.offsetHeight + 66, (1 - v3.y) / 2 * VH()).toFixed(1)}px)`; h.style.marginLeft = clamp(0, w - x, innerWidth - w - x) + 'px'; } it.tag.style.display = ok ? '' : 'none'; } }
}
function newItem(id) {
  if (id === 'sign') return newSign();
  if (items[zone].filter(i => i.id !== 'sign').length >= 60) return toast('가구는 한 공간에 60개까지 놓을 수 있어요');
  const it = addItem(zone, [id, F.at.x, F.at.z, 0, 0]); let ok = false;
  for (let r = 0; r < 9 && !ok; r += .25) for (let a = 0; a < 16 && !ok; a++) { it.x = Math.round((F.at.x + Math.cos(a * Math.PI / 8) * r) * 20) / 20; it.z = Math.round((F.at.z + Math.sin(a * Math.PI / 8) * r) * 20) / 20; ok = fits(it, zone); }
  if (!ok) { layers[zone].remove(it.o); items[zone].pop(); return toast('놓을 자리가 없어요. 가구를 조금 치워주세요'); }
  settle(zone); select(it); saveLayout();
}
$('bfur').onclick = () => openFurn();
function openFurn(pick) {
  if (!editable && !board) return toast('표지판을 불러오는 중이에요'); // 손님은 표지판만 세울 수 있습니다
  closePops(); jset(0, 0); mode = 'furn'; F.back = [C.tYaw, C.tPitch, C.tDist]; const q = pick || me.pos; F.at.set(zone === 'in' ? 0 : clamp(q.x, -8, 8), 0, zone === 'in' ? 0 : clamp(q.z, -2, 8));
  const tall = innerWidth < VH(); camSet(zone === 'in' ? Math.PI / 4 : 0, .72, zone === 'in' ? (tall ? 29 : 16) : (tall ? 17 : 13)); $('ftitle').textContent = !editable ? '표지판 세우기' : zone === 'in' ? '방 꾸미기' : '마당 꾸미기'; $('freset').hidden = !editable; $('fhint').textContent = editable ? '가구를 누른 채 끌면 옮겨져요. 아래에서 누르면 새로 놓여요.' : '표지판을 눌러 세우고 하고 싶은 말을 적어보세요.'; $('hud').hidden = true; $('furn').hidden = false; $('sky').hidden = !editable; furnList(); select(null); if (editable) skyBar(); if (pick) select(pick);
}
$('fdone').onclick = () => { if (F.sel?.id === 'sign' && $('signt').value.trim() && $('signt').value.trim() !== F.sel.text) $('signf').requestSubmit(); mode = 'play'; $('sky').hidden = true; select(null); me.obj.visible = true; $('furn').hidden = true; $('hud').hidden = false; camSet(...F.back); collide(me.pos); };
$('freset').onclick = e => { const b = e.currentTarget; if (b.dataset.s) { delete b.dataset.s; b.textContent = '처음으로'; select(null); setLayout(zone, DEFAULTS[zone]); saveLayout(); } else { b.dataset.s = 1; b.textContent = '정말요?'; setTimeout(() => { delete b.dataset.s; b.textContent = '처음으로'; }, 2500); } };
// 고른 가구 둘레에 돌리기, 색 바꾸기, 상자에 넣기 아이콘을 띄웁니다
function orbit() {
  const it = F.sel, box = $('orb'); if (mode !== 'furn' || !it) { box.hidden = true; return; } box.classList.toggle('drag', !!drag); const d = ITEMS[it.id], [w, h] = half(it.id, it.r); v3.set(it.x, it.y + d.h * .5, it.z); const D = cam.position.distanceTo(v3), s = VH() / (2 * Math.tan(cam.fov * Math.PI / 360) * D); v3.project(cam);
  const r = clamp(Math.max(w + h, d.h * .55) * s * .8 + 34, 62, 128), top = Math.max(0, $('sky').hidden ? 0 : $('sky').getBoundingClientRect().bottom), low = $('furn').getBoundingClientRect().top, x = clamp((v3.x + 1) / 2 * innerWidth, r + 30, innerWidth - r - 30), y = clamp((1 - v3.y) / 2 * VH(), top + r + 28, Math.max(top + r + 28, low - 40)); box.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  const l = [...box.children].filter(b => !b.hidden), A = { 1: [-90], 2: [-145, -35], 3: [-160, -90, -20] }[l.length] || []; l.forEach((b, i) => { const a = A[i] * Math.PI / 180; b.style.left = (Math.cos(a) * r).toFixed(1) + 'px'; b.style.top = (Math.sin(a) * r).toFixed(1) + 'px'; });
}
$('srot').onclick = () => { const it = F.sel, o = [it.x, it.z, it.r]; it.r = (it.r + 1) & 3; const [w, h] = half(it.id, it.r); if (zone === 'in') { it.x = clamp(it.x, -ROOM + w, ROOM - w); it.z = clamp(it.z, -ROOM + h, ROOM - h); } if (!fits(it, zone)) { [it.x, it.z, it.r] = o; toast('여기서는 돌릴 자리가 부족해요'); } settle(zone); select(it); saveIt(it); };
$('scol').onclick = () => { const it = F.sel; it.c = (it.c + 1) % ITEMS[it.id].c.length; build(it, zone); saveLayout(); };
$('sdel').onclick = () => { const it = F.sel; if (it.id === 'sign') { F.sel = null; select(null); dropSign(it); if (it.sid) board.del(it.sid); return; } layers[zone].remove(it.o); items[zone] = items[zone].filter(i => i !== it); select(null); settle(zone); saveLayout(); };
let saveT; const saveLayout = () => { const v = { in: pack('in'), out: pack('out'), env }; store.set('layout', v); clearTimeout(saveT); saveT = setTimeout(() => net.saveLayout(v), 700); };

// 시간은 셋 중 하나, 날씨는 하나를 켜거나 다시 눌러 끕니다. 안개는 따로 켜서 겹칩니다
const SKY = { clear: '<path d="M9 18.500a3.800 3.800 0 0 1 .2-7.600 5 5 0 0 1 9.500 1.200A3.300 3.300 0 0 1 18 18.500zM7.500 8.500a3.300 3.300 0 0 1 4.300-2.900M6 3.200l.9 1.300M2.800 7.600l1.500.4M11 2.500l-.2 1.400"/>', dawn: '<path d="M7.500 16a4.500 4.500 0 0 1 9 0M3 16h18M7 20h10M12 9V4M9.800 6 12 3.800 14.200 6"/>', seed: '<path d="M12 11v9.500M12 11 6.500 8M12 11 8.200 5M12 11V3.800M12 11l3.800-6M12 11l5.500-3M5.700 7.600h.1M7.700 4.300h.1M12 2.800v.1M16.300 4.300h.1M18.300 7.600h.1"/>', day: '<circle cx="12" cy="12" r="4.200"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', dusk: '<path d="M7.500 16a4.500 4.500 0 0 1 9 0M3 16h18M7 20h10M12 5v3M5.300 9.300l1.500 1.300M18.700 9.300l-1.500 1.300"/>', night: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', rain: '<path d="M7 14.500a4 4 0 0 1 .3-8 5 5 0 0 1 9.500 1.200A3.500 3.500 0 0 1 17 14.500M8.500 17.500l-1 2.500M12.500 16l-1.600 4M16.500 17.500l-1 2.500"/>', snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.800 4.500 12 6.500l2.200-2M9.800 19.500l2.200-2 2.200 2"/>', petal: '<path d="M12 10.500c-2.600-2-2.400-5-1-6.800l1 1 1-1c1.400 1.800 1.600 4.800-1 6.800zM13.400 11.500c1.100-3.100 4-3.900 6.100-3.100l-.6 1.300 1.300.7c-1.300 1.900-4.100 3-6.800 1.100zM12.900 13.200c3.300.1 4.900 2.600 4.800 4.900l-1.400-.2-.3 1.400c-2.200-.7-4.100-3-3.100-6.100zM11.100 13.200c1 3.100-.9 5.400-3.100 6.100l-.3-1.400-1.400.2c-.1-2.300 1.500-4.800 4.800-4.900zM10.600 11.500c-2.700 1.900-5.500.8-6.800-1.100l1.300-.7-.6-1.300c2.100-.8 5 0 6.100 3.100z"/>', fog: '<path d="M4 8h11M18 8h2M4 12h3M10 12h10M4 16h12M19 16h1"/>' };
function skyBar() {
  const mk = (k, n, on, f) => { const b = el('button', 'ic' + (on ? ' on' : '')); b.append(svg(SKY[k])); b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', on); b.onclick = () => { f(); applySky(); skyBar(); saveLayout(); }; return b; };
  // 시간과 날씨는 아이콘 하나씩입니다. 누를 때마다 다음 것으로 넘어갑니다
  const cyc = (list, now) => { const k = Object.keys(list); return k[(k.indexOf(now) + 1) % k.length]; }, W = { '': '맑음', ...WEATHERS };
  $('stime').replaceChildren(mk(env.t, `시간: ${TIMES[env.t]}`, false, () => { env = okEnv({ ...env, t: cyc(TIMES, env.t) }); toast(TIMES[env.t]); }));
  $('swea').replaceChildren(mk(env.w || 'clear', `날씨: ${W[env.w]}`, false, () => { env = okEnv({ ...env, w: cyc(W, env.w) }); toast(W[env.w]); }));
  $('sfog').replaceChildren(mk('fog', '안개', env.f, () => { env = okEnv({ ...env, f: !env.f }); }));
}

// 테스트 친구 부르기, 보내기 (서버장 화면에만 보입니다)
$('bbot').onclick = async () => {
  if (bot) { bot.quit(); bot = null; } else {
    const o = await self.puppyWeb.opened; if (!editable || bot) return;
    bot = makeBot({ my: o.my, me: () => me, zone: () => zone, state: () => S.P, free: collide, still: () => social.at()?.bot || mode === 'furn' || !!others.get(BOT)?.pow, send: s => peer({ peer: BOT, presence: s }), leave: () => gone({ peer: BOT }) });
  }
  $('bbot').textContent = bot ? '테스트 친구 보내기' : '테스트 친구 부르기'; $('bbot').classList.toggle('on', !!bot);
};

// ---------- 옷장 ----------
const SLOTS = [['set', '세트'], ['hair', '헤어'], ['face', '얼굴'], ['deco', '얼굴장식'], ['top', '상의'], ['out', '아우터'], ['bot', '하의'], ['leg', '스타킹'], ['sock', '양말'], ['shoe', '신발'], ['bag', '가방'], ['hand', '손 악세서리'], ['ear', '귀걸이']];
const BLACK = { hair: 'long', out: 'coat', bot: 'pleat', leg: 'tights', sock: 'warmer', shoe: 'boots', bag: 'bag', ear: 'hoop' }, SETS = { basic: ['기본', {}], black: ['블랙 코트', BLACK] };
const ORDER = ['leg', 'sock', 'shoe', 'bot', 'top', 'out', 'face', 'deco', 'ear', 'hair', 'bag', 'hand'];
// 남자 캐릭터 그림이 오기 전까지는 색만 다른 임시 모습입니다
const TEMP_M = { hair: '#2b2430', top: '#8fbbe8', bot: '#4a5a78' };
const okLook = l => { const g = l?.g === 'm' ? 'm' : 'f', w = l?.w?.out === 'coat' ? { ...BLACK } : {}; return { s: 'b', g, ...(g === 'm' ? TEMP_M : {}), w }; };
let look = okLook(store.get('look', {})); let wtab = 'set', mine = [], wear = store.get('wear', {});
const idb = (m, f) => new Promise((ok, no) => { const r = indexedDB.open('puppy', 1); r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' }); r.onerror = no; r.onsuccess = () => { const q = f(r.result.transaction('items', m).objectStore('items')); q.onsuccess = () => ok(q.result); q.onerror = no; }; });
let ovT = null;
// 추가한 그림(서기, 걷기, 달리기 시트)을 캐릭터 시트와 같은 칸에 겹쳐 놓습니다
async function dress() {
  const on = ORDER.map(s => mine.find(m => m.id === wear[s] && m.slot === s)).filter(Boolean); if (ovT) { ovT.dispose(); ovT = null; }
  if (on.length) {
    const c = el('canvas'); c.width = CW * 16; c.height = CH * 7; const g = c.getContext('2d'), M = tex.meta, cut = M.cut, cb = M.comp_b;
    const YF = 346, YN = YF - (330 - 211 / 863 * 330), t0 = el('canvas'); t0.width = CW; t0.height = CH; const h = t0.getContext('2d');
    for (const it of on) { const im = {}; for (const p of ['idle', 'walk', 'run']) if (it.sheets[p]) im[p] = await createImageBitmap(it.sheets[p]);
      // 시안 비율로 맞춘 캐릭터와 똑같이 머리와 몸을 늘리고 줄여서 겹칩니다
      const cell = (p, d, row, y0 = 0, y1 = CH, sx = 0) => { if (!im[p]) return; const [ox, oy] = cut['b_' + p][d], W = M.warp['b_' + p], [hx, hx2] = W.hx[d], end = Math.ceil(YN + 15); h.clearRect(0, 0, CW, CH);
        for (let y = 0; y < end; y++) { let t = clamp((y - YN + 1) / 15, 0, 1); t = t * t * (3 - 2 * t); const my = y < YN ? W.chin + (y - YN) / W.hsy : YF + (y - YF) / W.bs, A = (1 - t) / W.hsx + t / W.bs, B = (hx - hx2 / W.hsx) * (1 - t) + (CW / 2 - CW / 2 / W.bs) * t; h.drawImage(im[p], ox + B, oy + my, A * CW, 1, 0, y, CW, 1); }
        h.drawImage(im[p], ox + CW / 2 - CW / 2 / W.bs, oy + YF + (end - YF) / W.bs, CW / W.bs, (CH - end) / W.bs, 0, end, CW, CH - end);
        g.drawImage(t0, 0, y0, CW, y1 - y0, d * CW + sx, row * CH + y0, CW, y1 - y0); };
      for (let d = 0; d < 16; d++) { const [rt, yc] = cb.rp[d]; cell('idle', d, 0); cell('walk', d, 1); cell('idle', d, 2); cell('run', d, 3); cell('run', d, 4, 0, yc); cell('idle', d, 4, yc, CH, rt); } }
    for (const [a, b] of [[1, 5], [3, 6]]) for (let d = 0; d < 16; d++) { g.save(); g.translate((d + 1) * CW, b * CH); g.scale(-1, 1); g.drawImage(c, ((16 - d) % 16) * CW, a * CH, CW, CH, 0, 0, CW, CH); g.restore(); }
    ovT = new THREE.CanvasTexture(c); ovT.colorSpace = THREE.NoColorSpace; ovT.premultiplyAlpha = false; ovT.anisotropy = 4;
  }
  const own = look.s === 'k' ? null : ovT, L = own && on.some(i => i.slot === 'hair') ? { ...look, w: { ...look.w, hair: undefined }, own: 1 } : look; await me.look(L, own);
}
const setLook = p => { look = okLook({ ...look, ...p }); store.set('look', look); dress(); net.look(); drawFaces(); wardrobe(); };
// 세트 미리보기는 실제로 입힌 모습을 그려서 보여줍니다
const setPrev = {};
function shot(a, cv) { const w = a.rt.width / 16, h = a.rt.height / 7, d = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(a.rt, 0, h * 6, w, h, d); const im = new ImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, t = (y * w + x) * 4, q = d[s + 3] || 1; for (let i = 0; i < 3; i++) im.data[t + i] = Math.min(255, d[s + i] * 255 / q); im.data[t + 3] = d[s + 3]; } if (cv) { cv.width = w; cv.height = h; cv.getContext('2d').putImageData(im, 0, 0); } return im; }
async function setIcon(k, cv, g = look.g) {
  const id = k + g; setPrev[id] ||= (async () => { const a = new Avatar(true); await a.look(okLook({ g, w: SETS[k][1] })); const im = shot(a); a.dispose(); return im; })();
  const im = await setPrev[id]; cv.width = im.width; cv.height = im.height; cv.getContext('2d').putImageData(im, 0, 0);
}
function wardrobe() {
  $('wtab').replaceChildren(...SLOTS.map(([k, n]) => { const b = el('button', 'pill' + (k === wtab ? ' on' : ''), n); b.onclick = () => { wtab = k; wardrobe(); }; return b; }));
  const B = $('wbody'), row = el('div', 'row'); B.textContent = '';
  if (wtab === 'set') { for (const [k, [n, w]] of Object.entries(SETS)) { const b = el('button', 'card' + (!!look.w.out === !!w.out ? ' on' : '')), c = el('canvas'); setIcon(k, c); b.append(c, n); b.onclick = () => setLook({ s: 'b', w: { ...w } }); row.append(b); } B.append(row); return; }
  const list = mine.filter(m => m.slot === wtab), off = el('button', 'card' + (wear[wtab] ? '' : ' on')); if (list.length) { off.append(el('div', '', '')); off.firstChild.style.height = '36px'; off.append('벗기'); off.onclick = () => { delete wear[wtab]; store.set('wear', wear); dress(); wardrobe(); }; row.append(off); }
  for (const m of list) { const b = el('button', 'card' + (wear[wtab] === m.id ? ' on' : '')), c = el('canvas'); c.width = c.height = 144; createImageBitmap(m.sheets.idle).then(i => { const [ox, oy] = tex.meta.cut.b_idle[0]; c.getContext('2d').drawImage(i, ox, oy, CW, CH, 26, 0, 92, 144); }); b.append(c, m.name); b.onclick = () => { if (wear[wtab] === m.id) { del.hidden = !del.hidden; return; } wear[wtab] = m.id; store.set('wear', wear); dress(); wardrobe(); }; row.append(b); }
  const cur = mine.find(m => m.id === wear[wtab]), del = el('button', 'pill', '이 디자인 지우기'); del.style.alignSelf = 'center'; del.hidden = true; del.onclick = async () => { await idb('readwrite', s => s.delete(cur.id)).catch(() => {}); mine = mine.filter(m => m !== cur); delete wear[wtab]; store.set('wear', wear); dress(); wardrobe(); };
  const add = el('button', 'pill go', '+ 디자인 추가'); add.style.alignSelf = 'center'; add.onclick = () => addForm(B); row.append(del, add); B.append(row);
  if (!list.length) B.prepend(el('p', 'hint', '아직 디자인이 없어요. 그림을 추가하면 여기에 걸려요.'));
}
function addForm(B) {
  const f = el('form'); f.id = 'add'; f.append(el('p', 'hint', '기본 캐릭터 시트와 같은 칸, 같은 크기로 이 부위만 그린 PNG를 골라주세요. 배경은 투명이나 흰색이면 돼요.'));
  const nm = el('input'); nm.type = 'text'; nm.maxLength = 8; nm.placeholder = '이름'; const L = el('label'); L.append(el('span', '', '이름'), nm); f.append(L); const inp = {};
  for (const [k, n] of [['idle', '서기'], ['walk', '걷기'], ['run', '달리기']]) { const l = el('label'), i = inp[k] = el('input'); i.type = 'file'; i.accept = 'image/png,image/webp,image/jpeg'; i.required = true; const fn = el('em', 'pill', '그림 고르기'); i.onchange = () => { fn.textContent = i.files[0] ? i.files[0].name.slice(0, 16) : '그림 고르기'; fn.classList.toggle('on', !!i.files[0]); }; l.append(el('span', '', n), fn, i); f.append(l); }
  const r = el('div', 'row'), no = el('button', 'pill', '취소'), ok = el('button', 'pill go', '옷장에 걸기'); no.type = 'button'; no.onclick = wardrobe; r.style.padding = '8px 0 0'; r.append(no, ok); f.append(r);
  f.onsubmit = async e => { e.preventDefault(); ok.disabled = true; ok.textContent = '넣는 중'; try { const sheets = {}; for (const k in inp) sheets[k] = await sheet(inp[k].files[0]); const it = { id: 'm' + Date.now(), slot: wtab, name: clean(nm.value, 8) || '새 디자인', sheets }; await idb('readwrite', s => s.put(it)).catch(() => toast('이 브라우저에는 저장되지 않아 새로고침하면 사라져요')); mine.push(it); wear[wtab] = it.id; store.set('wear', wear); await dress(); wardrobe(); } catch (x) { ok.disabled = false; ok.textContent = '옷장에 걸기'; toast('이 그림은 읽을 수 없어요. PNG 파일인지 확인해주세요'); } };
  B.replaceChildren(f);
}
async function sheet(file) { // 크기를 맞추고, 투명하지 않은 그림은 바깥쪽 흰 배경을 지웁니다
  const im = await createImageBitmap(file), W = 1122, H = 1402, c = el('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); const D = g.getImageData(0, 0, W, H), d = D.data; let clear = 0; for (let i = 3; i < d.length; i += 400) if (d[i] < 20) clear++;
  if (clear < 20) { const seen = new Uint8Array(W * H), q = []; const p = i => { if (!seen[i] && Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 240) { seen[i] = 1; q.push(i); } }; for (let x = 0; x < W; x++) { p(x); p((H - 1) * W + x); } for (let y = 0; y < H; y++) { p(y * W); p(y * W + W - 1); } while (q.length) { const i = q.pop(), x = i % W; d[i * 4 + 3] = 0; if (x) p(i - 1); if (x < W - 1) p(i + 1); if (i >= W) p(i - W); if (i < W * (H - 1)) p(i + W); } g.putImageData(D, 0, 0); }
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/png'));
}
const openWard = () => { closePops(); jset(0, 0); mode = 'ward'; me.speed = 0; F.back = [C.tYaw, Math.max(.1, C.tPitch), C.tDist]; me.h = C.yaw; me.act = null; camSet(C.yaw, .1, innerWidth < VH() ? 4.1 : 3.6); F.was = JSON.stringify([look.w, wear]); hud.hidden = true; $('ward').hidden = false; wardrobe(); };
$('wdone').onclick = () => { mode = 'play'; $('ward').hidden = true; hud.hidden = false; camSet(C.tYaw, F.back[1], F.back[2]); if (JSON.stringify([look.w, wear]) !== F.was) setTimeout(() => { act(me, 'spin'); net.act('spin'); }, 350); }; // 갈아입었으면 빙글

// ---------- 함께 접속 (이 페이지를 함께 연 사람들) ----------
const others = new Map(); let room = null, db = null, uid = null;
const S = { n: '', ms: [], id: 0, P: {} };
const net = {
  send(p) { Object.assign(S.P, p); room?.presence({ ...S.P }).catch(() => {}); if (bot) setTimeout(() => bot?.hear(), 0); }, // 움직임만 보내도 이름과 옷이 늘 같이 가도록 전체 상태를 보냅니다
  say(t) { S.ms = [...S.ms, [++S.id, t]].slice(-3); this.send({ ms: S.ms }); }, act(k) { this.send({ ac: [++S.id, k] }); }, emo(k) { this.send({ em: [++S.id, k] }); }, look() { if (S.n) this.send({ k: { ...look } }); if (db && uid) db.doc(`data/users/${uid}/look`).set({ look, name: S.n || store.get('nick', '') }).catch(() => {}); },
  pos() { if (!S.n) return; this.send({ z: zone, p: [+me.pos.x.toFixed(2), +me.pos.z.toFixed(2), +(me.h % 6.2832).toFixed(2), +me.speed.toFixed(1)] }); },
  saveLayout(v) { if (db && editable) db.doc('world/layout').set({ json: JSON.stringify(v) }).catch(() => toast('배치를 저장하지 못했어요. 잠시 뒤 다시 옮겨주세요')); },
};
let enteredAt = 0, bot = null; const real = () => [...others.values()].filter(a => !a.bot);
// 연결 상태: wait 연결 중, on 연결됨, off 이 사람은 연결할 수 없음 (공개 링크나 로그아웃 상태)
// 뿅망치: 맞는 동안과 헤롱거리는 동안은 못 움직이고, 끝나고 3초 동안은 다시 맞지 않습니다
const heard = a => a === me ? 1 : a.zone === zone ? Math.max(0, 1 - a.pos.distanceTo(me.pos) / 9) * .7 : 0; // 멀리 있는 소리는 작게
const pow = makePow(scene, cam, (a, n) => snd.play('pow', a === me ? 1 : heard(a), n)), whoIs = id => id === social.my() ? me : others.get(id);
// 하트날리기: 윙크하면 하트가 친구에게 날아가고, 받은 친구는 부끄러워합니다
const hearts = makeHearts(scene, a => { a.face(EXPR.indexOf('shy')); const k = heard(a); if (k) snd.play('heart', a === me ? 1 : k); });
function kiss(from, id) {
  const a = whoIs(id), now = performance.now(); if (!a || a === from || from.pow || (a === me ? zone : a.zone) !== (from === me ? zone : from.zone) || now < (from.kissed || 0)) return false; from.kissed = now + 2200; if (from === me) { jend(); me.speed = 0; }
  const c = Math.atan2(cam.position.x - from.pos.x, cam.position.z - from.pos.z), d = Math.atan2(a.pos.x - from.pos.x, a.pos.z - from.pos.z), q = Math.atan2(Math.sin(d - c), Math.cos(d - c)); from.act = null; from.h = c + clamp(q, -.42, .42); from.face(EXPR.indexOf('wink')); hearts.fly(from, a); snd.play('kiss', Math.max(.3, heard(from))); return true; // 윙크가 보이도록 친구 쪽으로 살짝만 돌아봅니다
}
function bonk(from, id) { const a = whoIs(id); if (!a || a === from || a.pow || a.zone && a !== me && a.zone !== (from === me ? zone : from.zone) || performance.now() < (a.safe || 0)) return false; a.safe = performance.now() + POW_LOCK * 1000 + 3000; from.h = Math.atan2(a.pos.x - from.pos.x, a.pos.z - from.pos.z); if (a === me) { jend(); me.speed = 0; } pow.hit(a); return true; }
let link = 'wait', dropT; const setLink = s => { if (link === s) return; link = s; where(); servers(); if (s === 'off' && enteredAt) toast(WHY.off); };
const WHY = { wait: '친구들과 연결하는 중이에요', on: '연결됐어요. 친구가 초대받은 이메일로 로그인하고 들어오면 보여요', off: '지금은 혼자 놀기예요. 친구와 만나려면 둘 다 Claude에 로그인하고, 초대 메일로 들어와야 해요', ...self.puppyWeb?.why };
function peer(p) {
  const s = p.presence || {}; if (p.sameTab) return; if (p.peer !== BOT && clean(s.n, 8)) { const sv = s.sv === 2 ? 2 : 1, was = roster.get(p.peer); roster.set(p.peer, { sv, p }); if (was?.sv !== sv) servers(); if (sv !== server) return leave(p); }
  social.heard(p.peer, s); if (p.peer !== BOT) bgm.hear(p.peer, s.bg); const n = clean(s.n, 8); let a = others.get(p.peer); if (!n) return;
  if (!a) { a = new Avatar(true); a.obj.visible = false; a.seen = { ms: 0, ac: 0, em: 0, hm: num(s.hm?.[0]) }; for (const [i] of Array.isArray(s.ms) ? s.ms : []) a.seen.ms = Math.max(a.seen.ms, num(i)); a.seen.ac = num(s.ac?.[0]); a.seen.em = num(s.em?.[0]); a.first = true; a.peer = p.peer; a.bot = p.peer === BOT; a.crown = !!p.owner; naming(a, n); scene.add(a.obj); others.set(p.peer, a); if (enteredAt) { if (performance.now() - enteredAt > 3500) { announce(`${n}님이 입장했습니다`); snd.play('enter', .6); } else line('', `${n}님이 함께 있어요`); } where(); }
  if (a.name !== n || a.crown !== !!p.owner) { if (a.name !== n && enteredAt) line('', `${a.name}님이 이름을 ${n}(으)로 바꿨습니다`); a.crown = !!p.owner; naming(a, n); } if (Array.isArray(s.lt) && Number.isInteger(s.lt[0]) && s.lt[0] < 1e6 && (s.lt[0] > lamp.n || s.lt[0] === lamp.n && !s.lt[1] && lamp.on)) { setLamp(s.lt[0], !!s.lt[1]); if (S.n) net.send({ lt: [lamp.n, lamp.on ? 1 : 0] }); }
  if (Array.isArray(s.mn)) { let ch = false; for (const q of s.mn.slice(0, 12)) { const [k, n, on] = Array.isArray(q) ? q : []; if (typeof k === 'string' && k.length < 16 && Number.isInteger(n) && n < 1e6 && n > (moons.get(k)?.[0] || 0)) { moons.set(k, [n, on ? 1 : 0]); ch = true; } } if (ch) { moonsUp(); moonSend(); } }
  a.uid = p.uid || ''; a.since = num(s.t0); a.rec = s.rec; a.mo = clean(s.mo, 10);
  if (num(s.pt?.[0]) > (a.seen.pt ?? 1e9)) love(s.pt[1]); a.seen.pt = num(s.pt?.[0]);
  const k = JSON.stringify(s.k ?? {}); if (k !== a.k) { a.k = k; a.look(okLook(s.k)); }
  a.zone = s.z === 'in' ? 'in' : 'out'; if (Array.isArray(s.p)) { const B = a.zone === 'in' ? ROOM : 12; a.to = [clamp(num(s.p[0]), -B, B), clamp(num(s.p[1]), -B, B), num(s.p[2]), clamp(num(s.p[3]), 0, 4)]; if (a.first) { a.pos.set(a.to[0], 0, a.to[1]); a.h = a.to[2]; a.first = false; } }
  for (const m of Array.isArray(s.ms) ? s.ms.slice(-3) : []) { const i = num(m?.[0]), t = clean(m?.[1], 60); if (i > a.seen.ms && t) { a.seen.ms = i; if (enteredAt) { bubble(a, t); line(a.name, t); } } }
  if (num(s.ac?.[0]) > a.seen.ac) { a.seen.ac = s.ac[0]; if (Object.hasOwn(ACTS, s.ac[1])) act(a, s.ac[1]); }
  if (num(s.hm?.[0]) > a.seen.hm) { a.seen.hm = s.hm[0]; if (enteredAt) { const t = whoIs(s.hm[1]); if (bonk(a, s.hm[1])) line('', `${a.name}님이 ${t.name}님을 뿅망치로 때렸습니다`); } }
  if (num(s.ht?.[0]) > (a.seen.ht ?? 1e9) && enteredAt) { const t = whoIs(s.ht[1]); if (kiss(a, s.ht[1])) line('', `${a.name}님이 ${t.name}님에게 하트를 날렸습니다`); } a.seen.ht = num(s.ht?.[0]);
  if (num(s.em?.[0]) > a.seen.em) { a.seen.em = s.em[0]; if (Object.hasOwn(FACES, s.em[1])) emote(a, s.em[1]); }
}
// 서버 두 개(지구별, 별똥별): 꾸민 모습과 방명록은 같고, 만나는 사람과 채팅만 나뉩니다. 다른 서버 사람은 인원수만 셉니다
const STAR = { 1: '지구별', 2: '별똥별' }, invited = +new URLSearchParams(location.search).get('star'); let server = STAR[invited] ? invited : store.get('server', 1) === 2 ? 2 : 1; const roster = new Map(); // 초대 링크로 왔으면 초대한 사람이 있는 별이 먼저 골라져 있습니다
function servers() { const box = $('servers'); if (!box) return; box.replaceChildren(...[1, 2].map(n => { const c = [...roster.values()].filter(r => r.sv === n).length, b = el('button', n === server ? 'on' : ''); b.type = 'button'; b.append(el('b', '', STAR[n]), el('span', c ? 'some' : '', link === 'on' ? `${c}명` : '확인 중')); b.setAttribute('aria-pressed', n === server); b.onclick = () => pickServer(n); return b; })); }
function pickServer(n) { if (n === server || S.n) return; server = n; store.set('server', n); for (const k of [...others.keys()]) leave({ peer: k }); for (const r of [...roster.values()]) if (r.sv === n) peer(r.p); servers(); where(); }
// 놀다가 다른 별로 옮겨갑니다. 입장한 자리에서 다시 시작합니다
function moveStar(n) {
  if (n === server || busy) return; if (me.pow) return toast('헤롱헤롱이 끝나면 다시 해주세요'); if (bot) $('bbot').click(); busy = true; jend(); me.speed = 0; me.act = null; $('iris').classList.add('on');
  setTimeout(() => { server = n; store.set('server', n); for (const k of [...others.keys()]) leave({ peer: k, quiet: true }); lamp.n = 0; lamp.on = true; moons.clear(); showLamp(); setZone('out'); me.pos.copy(born); collide(me.pos); me.h = 0; camSet(0, .26, 6.2, true); camera(0, true); const at = enteredAt; enteredAt = 0; for (const r of [...roster.values()]) if (r.sv === n) peer(r.p); enteredAt = at; join(); servers(); where(); $('iris').classList.remove('on'); announce(`${STAR[n]}에 도착했습니다`); snd.play('enter'); setTimeout(() => { busy = false; act(me, 'spin'); net.act('spin'); }, 250); }, 320);
}
$('bstar').onclick = () => { const o = document.querySelector('#stars'); if (o) return o.remove(); const v = el('div', 'veil'), b = el('div', 'box'), g = el('div', 'stars'); v.id = 'stars'; for (const n of [1, 2]) { const c = [...roster.values()].filter(r => r.sv === n).length + (n === server ? 1 : 0), q = el('button', n === server ? 'on' : ''); q.append(svg(STARI[n]), el('b', '', STAR[n]), el('span', '', n === server ? `${c}명 · 지금 여기` : `${c}명`)); q.onclick = () => { v.remove(); moveStar(n); }; q.disabled = n === server; g.append(q); } const x = el('button', '', '닫기'), w = el('div', 'btns'); x.onclick = () => v.remove(); w.append(x); b.append(el('h2', '', '어느 별로 갈까요?'), g, w); v.append(b); v.addEventListener('pointerdown', e => { if (e.target === v) v.remove(); }); document.body.append(v); };
const STARI = { 1: '<circle cx="12" cy="12" r="8.500"/><path d="M4.500 8.500c2.500.3 3.500 1.500 5 1.300s1.300-2.300 3-2.800 1-2.200 1.800-3.200M20.300 13.500c-2-.8-3.300-.3-4.300.8s-.2 2.400-1.200 3.400-1 1.500-1.200 2.600M7 19c.6-1.700.2-3-1-4s-2-.9-2.400-1.500"/>', 2: '<path d="m15.500 4.500 1.500 3.200 3.500.4-2.600 2.400.7 3.500-3.100-1.700-3.100 1.700.7-3.500-2.600-2.400 3.500-.4zM10 13.500 3.500 20M7.500 11.500 4 15M13 16.500 9.500 20"/>' };
function gone(p) { roster.delete(p.peer); servers(); leave(p); }
function leave(p) { const a = others.get(p.peer); if (!a) return; social.gone(p.peer); bgm.gone(p.peer); a.pow = null; others.delete(p.peer); scene.remove(a.obj); a.dispose(); a.tag?.remove(); if (enteredAt && !p.quiet) line('', `${a.name}님이 나갔습니다`); where(); }
async function connect() {
  const c = self.claude; if (!c?.use) return setLink('off');
  c.use('user').then(async u => { editable = u ? await u.canEdit().catch(() => false) : false; uid = u ? await u.id().catch(() => null) : null; mineLook(); });
  c.use('db').then(d => { db = d; if (!d) return; mineLook(); d.doc('world/layout').onSnapshot(s => { if (!s.exists || mode === 'furn' && editable || s.metadata?.hasPendingWrites) return; try { const v = JSON.parse(s.data().json), n = okEnv(v.env); if (n.t !== env.t || n.w !== env.w || n.f !== env.f) { env = n; applySky(); } if (JSON.stringify(v.in) !== JSON.stringify(pack('in'))) setLayout('in', v.in); if (JSON.stringify(v.out) !== JSON.stringify(pack('out'))) setLayout('out', v.out); collide(me.pos); } catch {} }, () => {}); });
  c.use('room').then(r => { room = r; if (!r) return setLink('off'); r.onConnection(on => { clearTimeout(dropT); if (on) setLink('on'); else if (link === 'on') dropT = setTimeout(() => setLink('wait'), 2500); }, () => setLink('off')); r.onPeers(ch => { ch.joined.forEach(peer); ch.updated.forEach(peer); ch.left.forEach(gone); }, () => { for (const k of [...others.keys()]) gone({ peer: k }); }); if (S.n) join(); });
}
async function mineLook() { if (!db || !uid || localStorage.getItem('puppy.look')) return; const s = await db.doc(`data/users/${uid}/look`).get().catch(() => null); if (s?.exists && !S.n) { const v = s.data(); look = okLook(v.look); dress(); drawFaces(); if (!$('nick').value) $('nick').value = clean(v.name, 8); } }
const join = () => net.send({ sv: server, n: S.n, k: { ...look }, z: zone, p: [me.pos.x, me.pos.z, 0, 0], ms: S.ms, t0: Date.now(), rec: social.rec(), mo: clean(store.get('mo', ''), 10), lt: [lamp.n, lamp.on ? 1 : 0] });
$('blamp').onclick = () => { setLamp(lamp.n + 1, !lamp.on); snd.play('click'); net.send({ lt: [lamp.n, lamp.on ? 1 : 0] }); };
function where() { const c = roster.size, m = $('nowin'); m.dataset.on = link === 'on' && c ? 1 : 0; m.textContent = link === 'on' ? c ? `지금 ${c}명이 놀고 있어요` : '지금은 아무도 없어요' : link === 'off' ? '지금은 연결할 수 없어요' : '몇 명이 있는지 보는 중'; const w = $('where'), n = real().length + 1; w.dataset.s = link; w.textContent = link === 'on' ? `${STAR[server]} · ${n}명` : link === 'off' ? '혼자' : '연결 중'; w.setAttribute('aria-label', `${STAR[server]}에 ${n}명 접속 중`); if (!$('people').hidden) people(true); }
// 인원을 누르면 접속 중인 닉네임이 나옵니다
const people = v => { const L = $('people'); L.hidden = !v; $('where').setAttribute('aria-expanded', v); if (!v) return; const row = (a, mine) => { const p = el('p'); if (a.crown) p.append(crownIcon()); p.append(a.name); if (mine) p.append(el('small', '', '나')); return p; }; L.replaceChildren(row(me, true), ...real().sort((a, b) => b.crown - a.crown).map(a => row(a))); if (link !== 'on') L.append(el('p', 'why', WHY[link])); };
$('where').onclick = () => { const v = $('people').hidden; closePops(); people(v); };
document.addEventListener('pointerdown', e => { if (!$('people').hidden && !$('info').contains(e.target)) people(false); }, true);

// ---------- 메뉴: 누르면 공유와 배치가 아래로 쭈루룩 나옵니다 ----------
const more = v => { $('more').classList.toggle('open', v); $('more').inert = !v; $('bmore').classList.toggle('open', v); $('bmore').setAttribute('aria-expanded', v); hud.classList.toggle('more', v); }; more(false);
$('bmore').onclick = () => { const v = !$('more').classList.contains('open'); closePops(); more(v); };
$('more').addEventListener('click', () => more(false));
document.addEventListener('pointerdown', e => { if (!$('tools').contains(e.target)) more(false); }, true);

// ---------- 친구 초대 (링크) ----------
$('binv').onclick = async () => {
  const o = await self.puppyWeb.opened.catch(() => null); if (!o) return toast(WHY.off); const [u, h] = o.link.split('#'), url = `${u}?star=${server}#${h}`; // 내가 지금 있는 별로 초대합니다
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: '퍼피월드', text: `퍼피월드 ${STAR[server]}에서 같이 놀자!`, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(`${STAR[server]} 초대 링크를 복사했어요. 친구에게 보내주세요`); } catch { prompt('이 링크를 친구에게 보내주세요', url); }
};

// ---------- 소리 ----------
// 누르면 노래를 켜고 끄고, 꾹 누르면 음악과 효과음 볼륨, 곡 목록이 나옵니다
snd.volume(store.get('vol', .77)); const bs = $('bsnd'), sp = $('sndp'), tv = $('tv'); let shown = -1;
// 아이콘 밑 노래 제목: 아이콘 폭을 넘으면 전광판처럼 왼쪽으로 천천히 흐릅니다
const now = t => { const w = bs.querySelector('.now'), s = w.firstChild; if (w.dataset.t === t) return; w.dataset.t = t; w.classList.remove('run'); s.textContent = t; if (!t || s.offsetWidth <= w.clientWidth) return; const gap = 22, d = s.offsetWidth + gap; s.replaceChildren(el('b', '', t), el('b', '', t)); s.style.setProperty('--d', -d + 'px'); s.style.animationDuration = (d / 20).toFixed(1) + 's'; w.classList.add('run'); };
// 평소에는 퍼피월드 음악이 나오고 영상은 뜨지 않습니다. 목록에서 유튜브 노래를 고른 사람에게만 작은 화면이 뜹니다
let hid = 0, yt = { playing: false, want: false, song: 0, title: '' }; const musUI = () => { const v = yt.want || yt.playing, live = v ? yt.playing : tune.on, off = bgm.muted; bs.classList.toggle('on', live && !off); bs.classList.toggle('mute', off); bs.setAttribute('aria-label', off ? '음소거 풀기' : '노래 음소거'); if (v && hid) { hid = 0; tv.classList.remove('hid'); tv.style.left = tv.style.right = tv.style.top = tv.style.bottom = ''; } tv.classList.toggle('open', v || !!hid); $('tvn').textContent = yt.title; now(v ? yt.title : tune.on ? tune.name : ''); const own = $('songs').firstElementChild; own?.classList.toggle('on', !v); if (own) own.lastChild.textContent = tune.name; };
const tune = makeTune({ volume: store.get('mvol', .17), tell: () => musUI() });
const bgm = makeBgm({ holder: $('spot'), volume: store.get('mvol', .17), state: s => {
  if (s.bad) return toast('여기서 재생할 수 없는 영상이라 다음 노래로 넘어가요'); yt = s; snd.mix(s.want || s.playing); if (enteredAt) { if (s.want || s.playing) tune.stop(); else tune.start(); } musUI();
  $('songs').querySelectorAll('button').forEach((b, i) => i && b.classList.toggle('on', i - 1 === s.song && (s.want || s.playing))); if (s.song !== shown && (s.want || s.playing)) { shown = s.song; const b = $('songs').children[shown + 1]; if (b) $('songs').scrollTop = b.offsetTop - 46; } } });
{ const b = el('button', 'pill'); b.append('퍼피월드 음악', el('small', '', '')); b.onclick = () => { hid = 0; tv.classList.remove('hid'); bgm.off(); store.set('mute', 0); bgm.mute(false); tune.mute(false); musUI(); }; $('songs').append(b); }
SONGS.forEach(([, n, a], i) => { const b = el('button', 'pill'); b.append(n, el('small', '', a)); b.onclick = () => { store.set('mute', 0); tune.mute(false); bgm.mute(false); bgm.song(i); check(); }; $('songs').append(b); });
// 유튜브 링크를 넣으면 바로 틀고, 말을 넣으면 유튜브 검색을 새 창으로 엽니다
const ytId = t => (t.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/) || [])[1] || '';
const playId = id => { store.set('mute', 0); tune.mute(false); bgm.mute(false); bgm.video(id); check(); $('ytq').value = ''; $('ytq').blur(); };
$('ytform').onsubmit = e => { e.preventDefault(); const t = $('ytq').value.trim(); if (!t) return $('ytq').focus(); const id = ytId(t); if (id) return playId(id); if (/^https?:/.test(t)) return toast('유튜브 영상 링크를 넣어주세요'); open('https://www.youtube.com/results?search_query=' + encodeURIComponent(t), '_blank', 'noopener'); toast('마음에 드는 영상의 링크를 복사해서 여기에 붙여넣어 주세요'); };
$('ytq').addEventListener('paste', e => { const id = ytId(e.clipboardData?.getData('text') || ''); if (id) { e.preventDefault(); playId(id); } });
const panel = v => { sp.classList.toggle('open', v); sp.inert = !v; document.body.dataset.snd = v ? 1 : 0; if (v) { closePops(); social.closeWho(); bgm.load(); } }; panel(false); $('sndx').onclick = () => panel(false);
let holdS = 0, held = false, tryT = 0; const stopS = () => clearTimeout(holdS), quiet = () => { clearTimeout(tryT); bgm.off(); };
const check = () => { clearTimeout(tryT); tryT = setTimeout(() => { if (bgm.want && !bgm.playing && !bgm.stuck) toast('작은 화면의 재생 버튼을 눌러주세요'); }, 6000); };
bs.addEventListener('pointerdown', e => { if (e.button) return; held = false; stopS(); holdS = setTimeout(() => { held = true; navigator.vibrate?.(12); panel(true); }, 450); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) bs.addEventListener(n, stopS);
bs.addEventListener('contextmenu', e => { e.preventDefault(); stopS(); panel(true); held = true; });
bs.onclick = () => { if (held) { held = false; return; } const m = !bgm.muted; store.set('mute', m ? 1 : 0); tune.mute(m); bgm.mute(m); musUI(); }; // 누르면 멈추지 않고 내 기기에서만 음소거합니다
document.addEventListener('pointerdown', e => { if (sp.classList.contains('open') && !sp.contains(e.target) && !bs.contains(e.target) && !tv.contains(e.target)) panel(false); }, true);
const slide = (id, v, live, done) => { const r = $(id), ui = () => r.style.setProperty('--v', r.value + '%'); r.value = Math.round(v * 100); ui(); r.oninput = () => { live(r.value / 100); ui(); }; r.onchange = () => done(r.value / 100); };
slide('mvol', store.get('mvol', .17), v => { bgm.volume(v); tune.volume(v); }, v => store.set('mvol', v)); slide('vol', snd.volume(), v => snd.volume(v), v => { store.set('vol', v); snd.play('enter', .8); });
// 노래가 나오는 작은 화면: 끌어서 옮기고, ✕를 누르면 노래도 꺼집니다
// 옆 끝까지 밀면 손잡이만 남고 쏙 들어갑니다. 들어가 있는 동안 노래는 쉬고, 손잡이를 누르거나 끌면 다시 나와 이어집니다
{ const tab = $('tvtab'), put = (x, y) => { tv.style.left = x + 'px'; tv.style.top = clamp(y, 6, Math.max(6, VH() - tv.offsetHeight - 6)) + 'px'; tv.style.right = tv.style.bottom = 'auto'; }, inside = x => clamp(x, 6, Math.max(6, innerWidth - tv.offsetWidth - 6)), keep = () => { const r = tv.getBoundingClientRect(); store.set('tv', [inside(r.left) / innerWidth, r.top / VH()]); }, at = store.get('tv', null); if (Array.isArray(at)) put(inside(num(at[0]) * innerWidth), num(at[1]) * VH());
  const tuck = side => { const y = tv.getBoundingClientRect().top; hid = side; tv.dataset.side = side < 0 ? 'l' : 'r'; tv.classList.add('hid'); put(side < 0 ? -tv.offsetWidth - 2 : innerWidth + 2, y); tab.setAttribute('aria-label', '노래 화면 꺼내기'); clearTimeout(tryT); bgm.off(); musUI(); };
  const pull = () => { const y = tv.getBoundingClientRect().top, l = hid < 0; hid = 0; tv.classList.remove('hid'); put(l ? 6 : innerWidth - tv.offsetWidth - 6, y); keep(); bgm.on(); check(); musUI(); };
  const h = $('tvh'); let g = null; h.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; const r = tv.getBoundingClientRect(); g = [e.clientX - r.left, e.clientY - r.top]; tv.classList.add('drag'); h.setPointerCapture(e.pointerId); }); h.addEventListener('pointermove', e => { if (g) put(clamp(e.clientX - g[0], 58 - tv.offsetWidth, innerWidth - 58), e.clientY - g[1]); });
  for (const n of ['pointerup', 'pointercancel']) h.addEventListener(n, () => { if (!g) return; g = null; tv.classList.remove('drag'); const r = tv.getBoundingClientRect(); if (r.left < -36) return tuck(-1); if (r.right > innerWidth + 36) return tuck(1); put(inside(r.left), r.top); keep(); });
  let from = null; tab.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY, tv.getBoundingClientRect().top]; tab.setPointerCapture(e.pointerId); }); tab.addEventListener('pointermove', e => { if (!from) return; const dx = (e.clientX - from[0]) * -hid; if (dx > 34) { from = null; return pull(); } put(hid < 0 ? -tv.offsetWidth - 2 : innerWidth + 2, from[2] + e.clientY - from[1]); }); for (const n of ['pointerup', 'pointercancel']) tab.addEventListener(n, e => { const s = from; from = null; if (s && n === 'pointerup' && Math.hypot(e.clientX - s[0], e.clientY - s[1]) < 8) pull(); }); tab.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pull(); } });
  addEventListener('resize', () => { if (tv.style.left) { const r = tv.getBoundingClientRect(); put(hid ? hid < 0 ? -tv.offsetWidth - 2 : innerWidth + 2 : inside(r.left), r.top); } }); $('tvx').onclick = () => { quiet(); musUI(); }; $('tvbig').onclick = () => { const r = tv.getBoundingClientRect(), on = tv.classList.toggle('big'); $('tvbig').setAttribute('aria-label', on ? '영상 작게' : '영상 크게'); put(inside(on ? r.right - tv.offsetWidth : r.right - tv.offsetWidth), r.bottom - tv.offsetHeight); keep(); }; $('tvn2').onclick = () => { bgm.next(); check(); }; }

// ---------- 시작 ----------
let me;
const social = makeSocial({ $, el, toast, clean, store, net, others, shot, me: () => me, zoneOf: a => a === me ? zone : a.zone, gender: a => (a === me ? look.g : a.L?.g) === 'm' ? '남자' : '여자', where: () => link, closePops, announce, line, tag: tagOf, hint: t => { t ||= '메시지 보내기'; if (msg.placeholder !== t) msg.placeholder = t; }, openLog: () => { log.hidden = false; log.scrollTop = log.scrollHeight; }, over: (w, l) => { snd.play('win', w === me ? 1 : Math.max(.25, heard(w))); if (l === me) { jend(); me.speed = 0; } l.safe = 0; pow.hit(l); const d = el('div', 'bub glass winb', 'WIN!'); pop(w, d, 4000); if (w === me) { jend(); me.speed = 0; } act(w, 'stomp'); setTimeout(() => w.obj.parent && act(w, 'stomp'), 2350); }, wardrobe: () => openWard(), kiss: a => { if (!kiss(me, a.peer)) return toast('조금 뒤에 다시 날릴 수 있어요'); net.send({ ht: [++S.id, a.peer] }); line('', `${a.name}님에게 하트를 날렸습니다`); }, rename: n => { const old = me.name; store.set('nick', n); $('nick').value = n; S.n = n; naming(me, n); net.send({ n }); line('', `${old}님이 이름을 ${n}(으)로 바꿨습니다`); }, bonk: a => { if (!bonk(me, a.peer)) return toast(a.pow ? '이미 헤롱헤롱해요' : '조금 뒤에 다시 때릴 수 있어요'); net.send({ hm: [++S.id, a.peer] }); line('', `${a.name}님을 뿅망치로 때렸습니다`); } });
// 1 닉네임, 2 성별, 3 입장
const step = n => { $('nameform').hidden = n !== 1; $('sexform').hidden = n !== 2; if (n === 2) { for (const g of ['f', 'm']) { $('sex' + g).setAttribute('aria-pressed', look.g === g); } } };
for (const g of ['f', 'm']) $('sex' + g).onclick = () => { look = okLook({ ...look, g }); store.set('look', look); dress(); drawFaces(); step(2); };
$('sexback').onclick = () => step(1);
$('nameform').addEventListener('submit', e => { e.preventDefault(); const n = clean($('nick').value, 8); if (!n) { $('nick').focus(); $('nick').placeholder = '닉네임을 입력해주세요'; return; } $('nick').blur(); step(2); });
$('sexform').addEventListener('submit', e => {
  e.preventDefault(); const n = clean($('nick').value, 8); if (!n || busy) return;
  $('nick').blur(); scrollTo(0, 0); store.set('nick', n); S.n = n; me.since = Date.now(); naming(me, n); busy = true; $('iris').classList.add('on');
  setTimeout(() => { $('start').hidden = true; hud.hidden = false; mode = 'play'; me.pos.set(-1.1 + Math.random() * 1.45, 0, -2.9 + Math.random() * .6); collide(me.pos); born.copy(me.pos); me.h = 0; camSet(0, .26, 6.2, true); C.dist = 10; camera(0); $('iris').classList.remove('on'); enteredAt = performance.now(); busy = false; join(); where(); announce(`${n}님이 퍼피월드에 입장했습니다`); snd.play('enter'); wet(); { const m = !!store.get('mute', 0); tune.mute(m); tune.start(); bgm.mute(m); } setTimeout(() => { act(me, 'bow'); net.act('bow'); }, 900); if (!store.get('tip', 0)) { store.set('tip', 1); setTimeout(() => toast(matchMedia('(pointer: coarse)').matches ? '화면 왼쪽 아래를 누른 채 끌면 걸어요' : '방향키나 WASD로 걷고, Shift를 누르면 뛰어요'), 1800); } S.P.bg = bgm.air; if (link === 'off') toast(WHY.off); for (const a of others.values()) line('', `${a.name}님이 함께 있어요`); }, 320);
});
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let walkT = 0, stillT = 0;
addEventListener('keydown', e => { if (e.key === 'Tab') document.body.dataset.tab = 1; }); addEventListener('pointerdown', () => { delete document.body.dataset.tab; }, true); // 테두리는 Tab 키로 옮겨 다닐 때만
let last = 0, netT = 0, key = '';
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (mode === 'load') return;
  if (mode === 'start') me.h = Math.sin(t / 2600) * .35; else move(dt);
  // 걷는 동안에는 위쪽 아이콘이 스르르 사라졌다가, 멈추면 다시 나타납니다
  if (mode === 'play' && me.speed > .3 && !social.open() && !sp.classList.contains('open')) { walkT += dt; stillT = 0; } else { stillT += dt; walkT = 0; } if (walkT > .15) { if (!hud.classList.contains('walk')) more(false); hud.classList.add('walk'); } else if (stillT > .3) hud.classList.remove('walk');
  camera(dt);
  for (const a of others.values()) { a.obj.visible = a.zone === zone && !!a.to; if (!a.to) continue; const dx = a.to[0] - a.pos.x, dz = a.to[1] - a.pos.z, D = Math.hypot(dx, dz); if (D > 5 || a.zone !== a.lz) { a.pos.x = a.to[0]; a.pos.z = a.to[1]; a.lz = a.zone; } else { const q = 1 - Math.exp(-dt * 8); a.pos.x += dx * q; a.pos.z += dz * q; } a.speed = D > .06 ? Math.max(a.to[3], .8) : 0; if (a.speed) a.h = angLerp(a.h, a.to[2], 1 - Math.exp(-dt * 10)); a.update(dt, cam.position); }
  pets.tick(dt, zone === 'out', cam.position); pow.tick(dt); twinkle.tick(dt); hearts.tick(dt); me.update(dt, cam.position); for (const a of [me, ...others.values()]) if (a.steps !== a.stepped) { a.stepped = a.steps; if (mode === 'play') snd.play(zone === 'in' ? 'wood' : env.w === 'snow' ? 'snow' : 'grass', (a.speed > 2.5 ? 1 : .75) * heard(a)); }
  clock.value = t / 1000; sky.tick(C.at, renderer.domElement.height, cam.position); zones[zone].userData.tick(t / 1000, cam.position); zones.out.userData.clouds.rotation.y = t / 90000;
  const sh = calm ? 0 : pow.shake(a => heard(a)); if (sh) { v3.copy(cam.position); cam.position.x += sh * Math.sin(t * .11); cam.position.y += sh * Math.cos(t * .14); renderer.render(scene, cam); cam.position.copy(v3); } else renderer.render(scene, cam); tags(); notes(); petTags(); orbit();
  if (S.n && t - netT > 100) { netT = t; const k = zone + me.pos.x.toFixed(2) + me.pos.z.toFixed(2) + me.speed.toFixed(1); if (k !== key) { key = k; net.pos(); } }
}
(async () => {
  try {
    await Promise.all([loadAvatars(), document.fonts.load('20px Galmuri', '퍼피월드').catch(() => {})]);
    me = new Avatar(); scene.add(me.obj); await dress(); resize(); naming(me, '');
    const guest = self.puppyWeb && !(await self.puppyWeb.opened.catch(() => null))?.owner, v = guest ? null : store.get('layout', null); env = okEnv(v?.env); setLayout('in', v?.in || DEFAULTS.in); setLayout('out', v?.out || DEFAULTS.out);
    connect(); drawFaces(); self.puppyWeb?.opened.then(o => { me.crown = o.owner; naming(me, me.name); social.book(o.book, o.my, o.roles, o.uid); board = o.signs; board.on(syncSigns); }).catch(() => {}); idb('readonly', s => s.getAll()).then(r => { mine = r || []; dress(); }).catch(() => {});
    setZone('in'); renderer.compile(scene, cam); setZone('out'); me.pos.set(0, 0, 1.6); camSet(0, .16, 5, true); $('nick').value = clean(store.get('nick', ''), 8);
    mode = 'start'; where(); servers(); camera(0, true); requestAnimationFrame(frame);
    setTimeout(() => { mode = 'start'; $('start').hidden = false; $('load').classList.add('off'); setTimeout(() => { $('load').remove(); clearInterval(self.dotT); }, 550); }, Math.max(0, LOADING_MS - (performance.now() - self.t0)));
  } catch (e) { console.error(e); $('load').querySelector('p').textContent = '입장하지 못했어요. 새로고침해주세요'; }
})();
