// 집 앞 마당과 집 안
import * as THREE from 'three';
import { Build, baked, canvasTex, clock, stroke, mat } from './items.js';
export const ROOM = 4, DOORZ = -2.3, HOUSE = { x: 4, z0: -9.6, z1: -4.5 }, YARD = { x: 11, z0: -9.5, z1: 10 };
const W = '#fbf3e4', O = '#f2ae72', BR = '#c17a48';
const lam = o => new THREE.MeshLambertMaterial(o);
const recv = m => { m.receiveShadow = true; return m; };

const WD = '#a5633a';
export function makeInside() {
  const g = new THREE.Group(), R = ROOM, H = 2.75;
  let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const floor = canvasTex('floor', 1024, 1024, (c, w) => { // 한 장 한 장 칠한 마루
    const p = ['#e9a866', '#e39f5c', '#f0b274', '#dd9652', '#eaaa6c'];
    for (let r = 0; r < 12; r++) { const y = r * w / 12, h = w / 12, o = r * 377 % 512; for (let i = -1; i < 3; i++) { const x = i * 512 + o; c.fillStyle = p[(r * 3 + (i + 2) * 2) % 5]; c.fillRect(x, y, 512, h);
      for (let k = 0; k < 15; k++) { const yy = y + 5 + rn() * (h - 10), l = 60 + rn() * 300, xx = x + rn() * (512 - l); c.strokeStyle = rn() < .55 ? 'rgba(140,70,25,.09)' : 'rgba(255,226,170,.13)'; c.lineWidth = 1 + rn() * 2.4; c.beginPath(); c.moveTo(xx, yy); c.bezierCurveTo(xx + l * .3, yy - 4, xx + l * .6, yy + 4, xx + l, yy); c.stroke(); }
      if (rn() < .5) { const kx = x + 60 + rn() * 380, ky = y + h * .5; for (let q = 9; q > 1; q -= 2.5) { c.strokeStyle = 'rgba(120,55,20,.12)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(kx, ky, q * 2, q, 0, 0, 7); c.stroke(); } }
      c.fillStyle = 'rgba(255,238,196,.28)'; c.fillRect(x + 3, y + 3, 507, 2); c.fillStyle = 'rgba(120,58,24,.18)'; c.fillRect(x, y + h - 10, 512, 7); c.fillStyle = 'rgba(120,62,30,.38)'; c.fillRect(x, y, 3, h); c.fillRect(x, y + h - 3, 512, 3); } } }, [1.7, 1.7]);
  const f = recv(new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), lam({ map: floor }))); f.rotation.x = -Math.PI / 2; f.position.y = .001; g.add(f);
  const base = new Build(); base.box(R * 2 + .5, .3, R * 2 + .5, BR, 0, -.31, 0); g.add(base.done());
  // 벽지: 줄무늬와 작은 꽃, 위아래로 번지는 그늘까지 그려 넣음
  const paper = (key, A, B, dots, line) => canvasTex(key, 1024, 352, (c, W0, H0) => {
    c.fillStyle = A; c.fillRect(0, 0, W0, H0); if (line) for (let x = 0; x < W0; x += 64) { c.fillStyle = B; c.fillRect(x, 0, 32, H0); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, 0, 2, H0); c.fillStyle = 'rgba(130,70,50,.16)'; c.fillRect(x + 31, 0, 2, H0); }
    for (let y = 16, r = 0; y < H0; y += 32, r++) for (let x = (line ? 48 : 24) + (line ? 0 : r % 2 * 32); x < W0; x += 64) { c.fillStyle = dots; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257 - 1.57) * 4, y + Math.sin(k * 1.257 - 1.57) * 4, 2.7, 0, 7); c.fill(); } c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = rn() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(110,50,40,.035)'; c.fillRect(rn() * W0, rn() * H0, 20 + rn() * 70, 3 + rn() * 8); }
    let q = c.createLinearGradient(0, 0, 0, H0); q.addColorStop(0, 'rgba(120,55,60,.2)'); q.addColorStop(.2, 'rgba(120,55,60,0)'); q.addColorStop(.72, 'rgba(120,55,50,0)'); q.addColorStop(1, 'rgba(110,45,45,.36)'); c.fillStyle = q; c.fillRect(0, 0, W0, H0);
    for (const s of [0, 1]) { q = c.createLinearGradient(s ? W0 : 0, 0, s ? W0 - 130 : 130, 0); q.addColorStop(0, 'rgba(110,45,55,.34)'); q.addColorStop(1, 'rgba(110,45,55,0)'); c.fillStyle = q; c.fillRect(0, 0, W0, H0); } });
  const stripe = paper('p1', '#f7e3c4', '#eccda5', '#ef9d8f', true), flower = paper('p2', '#fde9d6', '', '#f3a79c', false);
  // 네 벽 중 카메라를 가리는 벽은 자동으로 숨겨져서 어느 방향에서 봐도 인형의 집처럼 보입니다
  const walls = [];
  const wall = (n, rot, mat, deco) => {
    const w = new THREE.Group(), m = recv(new THREE.Mesh(new THREE.PlaneGeometry(R * 2, H), mat)); m.position.set(0, H / 2, 0); w.add(m);
    const b = new Build(); b.box(R * 2 + .5, .1, .25, O, 0, H, -.125).box(R * 2 + .5, H + .3, .22, '#e8c7a2', 0, -.3, -.14).box(R * 2, .16, .05, W, 0, 0, .025); deco(b); const bd = b.done(); bd.traverse(q => { q.castShadow = false; }); w.add(bd);
    w.rotation.y = rot; w.position.set(-n[0] * R, 0, -n[1] * R); w.userData.n = n; g.add(w); walls.push(w);
  };
  const plain = lam({ map: flower });
  wall([1, 0], Math.PI / 2, lam({ map: stripe }), b => { // 문이 있는 벽
    const x = -DOORZ; b.as('wood').box(1.34, 2.34, .1, O, x, 0, .03).box(1.1, 2.18, .12, '#fdf3e0', x, 0, .05, .02).box(.82, .82, .03, '#f1e0c6', x, 1.18, .115, .01).box(.82, .82, .03, '#f1e0c6', x, .2, .115, .01).as(null).box(.6, .6, .02, '#fdf3e0', x, 1.29, .135, .01).box(.6, .6, .02, '#fdf3e0', x, .31, .135, .01).box(.22, .05, .08, '#3b2c28', x + -.36, 1.04, .15, .02).as('cloth').box(1.3, .03, .78, '#e8776f', x, .002, .47).box(1.12, .036, .6, '#f7a79c', x, .002, .47).as(null);
    b.as('gloss'); b.put(new THREE.CylinderGeometry(.3, .3, .07, 28), O, -1.1, 2.05, .05, Math.PI / 2).put(new THREE.CylinderGeometry(.25, .25, .08, 28), '#fffaf0', -1.1, 2.05, .05, Math.PI / 2); b.as(null); for (let i = 0; i < 12; i++) b.box(.02, .045, .01, '#7a5a50', -1.1 + Math.sin(i * .5236) * .21, 2.03 + Math.cos(i * .5236) * .21, .092);
    for (const [px, py, pw, ph, pc] of [[-2.75, 1.75, .62, .8, '#8ecbc3'], [-3.4, 1.95, .42, .42, '#f3cf6e']]) b.as('wood').box(pw, ph, .06, WD, px, py, .03, .01).as(null).box(pw - .14, ph - .14, .02, '#fff6e2', px, py + .07, .065).box(pw - .24, ph - .3, .02, pc, px, py + .13, .072).ball(.08, '#ff9fb0', px, py + .3, .075, 1, 10); });
  wall([0, 1], 0, plain, b => { // 블라인드 창
    b.box(3.3, 1.75, .04, '#7cc6cf', .7, .78, .02).box(3.45, .1, .12, W, .7, 2.5, .05).box(3.45, .1, .14, W, .7, .72, .05); for (const x of [-.98, .7, 2.38]) b.box(.09, 1.75, .11, W, x, .78, .05); for (let i = 0; i < 19; i++) b.put(new THREE.BoxGeometry(3.25, .065, .02), '#fff4dc', .7, .87 + i * .087, .075, -.4, 0, 0, [3.25, .065, .02]);
    b.as('wood').box(4.5, .06, .06, WD, .7, 2.6, .2, .02).as('cloth'); for (const s of [-1, 1]) { const g0 = new THREE.BoxGeometry(.72, 2.35, .03, 22, 5, 1), q = g0.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i), t = .5 - q.getY(i) / 2.35; q.setZ(i, q.getZ(i) + Math.sin(X * 26) * .05); q.setX(i, X * (1 - .3 * Math.sin(Math.min(1, t * 1.5) * Math.PI)) + s * .1 * Math.sin(Math.min(1, t * 1.5) * Math.PI)); } g0.computeVertexNormals(); b.put(g0, '#f7a99f', .7 + s * 1.92, 1.42, .2).box(.5, .07, .16, '#fff3da', .7 + s * 2.02, 1.18, .2, .03); } b.as(null);
    for (let i = 0; i < 9; i++) { const X = -3.7 + i * .22, Y = 2.42 - Math.sin(i / 8 * Math.PI) * .22; b.put(new THREE.CylinderGeometry(.095, .001, .19, 3), ['#f58c84', '#ffd05e', '#8ecbc3', '#fff3da'][i % 4], X, Y, .05); } b.box(1.8, .012, .012, '#a5633a', -2.82, 2.36, .05); });
  wall([-1, 0], -Math.PI / 2, lam({ map: stripe }), b => { // 둥근 창
    for (const [r, c, z] of [[.85, W, .03], [.72, '#a9def0', .06]]) b.put(new THREE.CylinderGeometry(r, r, .06, 40), c, -1.4, 1.55, z, Math.PI / 2); b.box(.07, 1.45, .05, W, -1.4, .82, .09).box(1.45, .07, .05, W, -1.4, 1.52, .09);
    for (const [x, y, w, h, c] of [[1.5, 1.35, .7, .9, '#f58c84'], [2.4, 1.7, .5, .5, '#8ecbc3'], [2.4, 1.15, .5, .4, '#f3cf6e']]) b.box(w, h, .05, W, x, y, .03).box(w - .12, h - .12, .02, c, x, y + .06, .065); });
  wall([0, -1], Math.PI, plain, b => { b.box(2, .06, .28, W, -1.2, 1.35, .14, .01).box(2, .06, .28, W, -1.2, 1.85, .14, .01); for (let i = 0; i < 7; i++) b.box(.07, .3 - (i % 3) * .04, .18, ['#d9694f', '#2f6f6b', '#f0b23e'][i % 3], -2 + i * .08, 1.41, .13); b.cyl(.09, .07, .14, '#c45f35', -.6, 1.41, .14).blob(.14, '#6fae5c', -.6, 1.66, .14).box(.3, .3, .2, '#8ecbc3', -1.6, 1.91, .13, .04).ball(.12, '#ffd98a', -.8, 2.02, .14); });
  // 실제 시각을 가리키는 벽시계
  const hands = [.13, .19].map((l, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(i ? .018 : .026, l, .012).translate(0, l / 2 - .02, 0), new THREE.MeshBasicMaterial({ color: '#5a3a38' })); m.position.set(-1.1, 2.05, .105 + i * .01); walls[0].add(m); return m; });
  // 창에서 들어온 빛과 벽 가까운 그늘
  const lightTex = (draw, blend) => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; baked('rug' + rugs++, t); const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: blend })); m.rotation.x = -Math.PI / 2; g.add(m); return m; };
  lightTex(c => { for (const [x0, y0, x1, y1] of [[0, 0, 40, 0], [256, 0, 216, 0], [0, 0, 0, 40], [0, 256, 0, 216]]) { const q = c.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(90,30,20,.42)'); q.addColorStop(1, 'rgba(90,30,20,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); } }, THREE.NormalBlending).position.y = .006;
  const beam = lightTex(c => { c.filter = 'blur(3px)'; c.fillStyle = '#ffcf83'; for (let i = 0; i < 2; i++) for (let k = 0; k < 7; k++) { const y = 62 + k * 13, x = 104 + i * 54 + k * 7; c.globalAlpha = .34 - k * .03; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 46, y); c.lineTo(x + 50, y + 8); c.lineTo(x + 4, y + 8); c.fill(); } }, THREE.AdditiveBlending); beam.position.y = .009;
  g.userData.walls = walls; g.userData.beam = beam; g.userData.tick = t => { const d = new Date(), mi = d.getMinutes() + d.getSeconds() / 60; hands[0].rotation.z = -(d.getHours() % 12 + mi / 60) * .5236; hands[1].rotation.z = -mi * .10472; beam.material.opacity = .85 + Math.sin(t * .7) * .12; };
  return g;
}

let rugs = 0;
// ---------- 하늘에 떠 있는 섬 ----------
const LAND = { z: .75, x: 15.4, d: 13.8 }, wob = a => Math.sin(a * 3 + 1) * .16 + Math.sin(a * 5 + 2.2) * .14 + Math.sin(a * 11) * .07;
export const rim = a => (Math.abs(Math.sin(a) / LAND.x) ** 3.4 + Math.abs(Math.cos(a) / LAND.d) ** 3.4) ** (-1 / 3.4) + wob(a); // 가운데에서 본 방향마다 섬 끝까지의 거리
export const onLand = (x, z, m = 0) => Math.hypot(x, z - LAND.z) < rim(Math.atan2(x, z - LAND.z)) - m;
export function landTop() { // 윗면. 풀밭과 쌓인 눈이 같은 모양을 씁니다
  const n = 120, p = [0, 0, LAND.z], u = [.5, .5 - LAND.z / 120], ix = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = rim(a), x = Math.sin(a) * r, z = LAND.z + Math.cos(a) * r; p.push(x, 0, z); u.push(x / 120 + .5, .5 - z / 120); ix.push(0, i + 1, (i + 1) % n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// 섬 옆면 한 층. 위아래 테두리를 잇고, jag만큼 울퉁불퉁하게 만듭니다
function band(R, y0, k0, y1, k1, j0, j1, n = 72, cx = 0, cz = LAND.z) {
  const h = i => { const q = Math.sin((i % n) * 12.9898 + y0 * 78.2) * 43758.5; return q - Math.floor(q) - .5; }, h2 = i => { const q = Math.sin((i % n) * 12.9898 + y1 * 78.2) * 43758.5; return q - Math.floor(q) - .5; };
  const at = (i, y, k, j, f) => { const a = (i % n) / n * Math.PI * 2, r = R(a) * (k + f(i) * j * .07); return [cx + Math.sin(a) * r, y + f(i + 7) * j, cz + Math.cos(a) * r]; }, p = [], u = [];
  for (let i = 0; i < n; i++) { const a = at(i, y0, k0, j0, h), b = at(i + 1, y0, k0, j0, h), c = at(i, y1, k1, j1, h2), d = at(i + 1, y1, k1, j1, h2); p.push(...a, ...c, ...b, ...b, ...c, ...d); for (let q = 0; q < 12; q++) u.push(0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
}
function islet(b, x, y, z, r, seed) { // 멀리 떠 있는 작은 섬
  const R = a => r * (1 + .07 * Math.sin(a * 3 + seed) + .05 * Math.sin(a * 5 + seed * 2)), t = new THREE.CylinderGeometry(1, 1, .12, 26), P = t.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Z = P.getZ(i), m = Math.hypot(X, Z); if (m > .01) { const k = R(Math.atan2(X, Z)) * 1.02 / m; P.setX(i, X * k); P.setZ(i, Z * k); } } b.put(t, '#8fd062', x, y - .06, z); const L = [[-.05, 1.02, -.5, .98, 0, .1, '#79bd50'], [-.45, .96, -r * .5, .8, .12, .3, '#c08d62'], [-r * .5, .8, -r * 1.05, .45, .3, .4, '#a5789a'], [-r * 1.05, .45, -r * 1.7, .04, .4, .1, '#8d6d95']];
  for (const [y0, k0, y1, k1, j0, j1, c] of L) b.put(band(R, y0, k0, y1, k1, j0, j1, 26, 0, 0), c, x, y, z);
}
export function makeOutside() {
  const g = new THREE.Group();
  let sg = 7; const r0 = () => (sg = sg * 16807 % 2147483647) / 2147483647;
  const grass = canvasTex('grass', 512, 512, (c, w) => { // 붓으로 겹겹이 칠한 풀밭
    c.fillStyle = '#84c758'; c.fillRect(0, 0, w, w); const cs = ['#79bd50', '#80c456', '#89cc5d', '#92d366', '#9cda70'];
    for (let i = 0; i < 2300; i++) { const l = i / 2300, x = r0() * w, y = r0() * w, h = 14 + r0() * 24, a = -1.57 + (r0() - .5) * 1.5; c.fillStyle = cs[Math.min(4, l * 4 + r0() * 1.4 | 0)]; for (const ox of [0, w, -w]) for (const oy of [0, w, -w]) { const X = x + ox, Y = y + oy; if (X < -40 || X > w + 40 || Y < -40 || Y > w + 40) continue; const dx = Math.cos(a) * h, dy = Math.sin(a) * h; c.beginPath(); c.moveTo(X - 3.5, Y); c.quadraticCurveTo(X + dx * .4 - 2, Y + dy * .6, X + dx, Y + dy); c.quadraticCurveTo(X + dx * .4 + 3, Y + dy * .5, X + 3.5, Y); c.fill(); } } }, [46, 46]);
  const gr = recv(new THREE.Mesh(landTop(), lam({ map: grass }))); g.add(gr);
  const b = new Build();
  // 길
  for (let i = 0; i < 9; i++) { const s = new THREE.CylinderGeometry(.62, .66, .05, 10); s.scale(1.15, 1, .72); b.put(s, i % 2 ? '#f3dfc6' : '#e8d2b8', Math.sin(i * 2) * .1, .012, -3.2 + i * 1.62); }
  // 섬 옆면: 풀 테두리, 흙, 바위가 아래로 갈수록 좁아집니다
  for (const [y0, k0, y1, k1, j0, j1, c] of [[0, 1, -.16, 1.012, 0, 0, '#8ccb5c'], [-.16, 1.012, -.62, .985, 0, .34, '#74b84d'], [-.34, .975, -1.7, .945, 0, .3, '#cd9a6b'], [-1.7, .945, -3.2, .86, .3, .7, '#b27f58'], [-3.2, .86, -5.6, .66, .7, 1.1, '#a27f8e'], [-5.6, .66, -8.6, .38, 1.1, 1.5, '#8f7490'], [-8.6, .38, -12.5, .03, 1.5, .6, '#7d6789']]) b.put(band(rim, y0, k0, y1, k1, j0, j1), c);
  { let q = 5; const f = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + f() * .15, r = rim(a), x = Math.sin(a), y = Math.cos(a), k = .3 + f() * .32; if (i % 2) b.blob(k, ['#79c05a', '#8ccc66', '#f3b0c4', '#6cb552'][i % 4], x * (r - .75), k * .55, LAND.z + y * (r - .75), .85); else { b.blob(k * .8, '#6fb44c', x * (r + .02), -.45, LAND.z + y * (r + .02), 1.5); b.blob(k * .5, '#7cc05a', x * (r - .02), -1.2 - f() * .5, LAND.z + y * (r - .02), 1.7); } } // 가장자리 덤불과 늘어진 덩굴
    for (let i = 0; i < 9; i++) { const a = i * .7 + .3, r = 9 + f() * 8; b.put(new THREE.IcosahedronGeometry(.35 + f() * .6, 0), ['#a58799', '#b58a68', '#8f7490'][i % 3], Math.sin(a) * r, -6 - f() * 6, Math.cos(a) * r); } } // 떨어져 나온 바위 조각
  // 집
  const hz = -7.05, wall = '#fff3da', roof = '#f28f84', roof2 = '#e57d74';
  b.box(8, 3, 4.6, wall, 0, .15, hz).as('brick').box(8.34, .3, 4.94, '#d8b08c', 0, 0, hz).box(8.1, .95, 4.7, '#f0b9a0', 0, .25, hz).as(null);
  { const s = new THREE.Shape(); s.moveTo(-2.3, 0); s.lineTo(2.3, 0); s.lineTo(0, 2.05); const e = new THREE.ExtrudeGeometry(s, { depth: 7.98, bevelEnabled: false }); e.rotateY(Math.PI / 2); b.put(e, wall, -3.99, 3.14, hz); }
  for (const x of [-3.95, -1.35, 1.35, 3.95]) b.box(.2, 2.1, .12, WD, x, 1.15, -4.74, .02); b.box(8.1, .2, .14, WD, 0, 3, -4.74, .02).box(8.1, .12, .14, WD, 0, 1.12, -4.74, .02); for (const x of [-4, 4]) { b.box(.1, .18, 4.5, WD, x, 3, hz).put(new THREE.CylinderGeometry(.5, .5, .1, 24), '#fff', x, 3.95, hz, 0, 0, Math.PI / 2).put(new THREE.CylinderGeometry(.38, .38, .14, 24), '#a9def0', x, 3.95, hz, 0, 0, Math.PI / 2); }
  const slope = Math.atan2(2.05, 2.3); for (const d of [1, -1]) b.as('roof').put(new THREE.BoxGeometry(8.9, .16, 3.55), d > 0 ? roof : roof2, 0, 4.06, hz + d * 1.37, d * slope, 0, 0, [8.9, .16, 3.55]).as(null).put(new THREE.BoxGeometry(9.02, .16, .16), '#fff3e2', 0, 2.92, hz + d * 2.72, d * slope, 0, 0, [9.02, .16, .16]);
  b.box(9.04, .2, .34, '#fff3e2', 0, 5.12, hz, .06).as('brick').box(.7, 1.5, .7, '#e59f86', 2.6, 4, hz - .9).as(null).box(.86, .18, .86, '#fff3e2', 2.6, 5.5, hz - .9, .03);
  // 현관
  const z = -4.74; b.as('brick').box(2.4, .16, 1.1, '#efd3b4', 0, 0, -4.35, .03).as(null).box(1.56, 2.5, .12, '#fff', 0, .15, z).box(1.24, 2.25, .1, '#ffb16f', 0, .16, z + .06, .02).put(new THREE.CylinderGeometry(.27, .27, .06, 24), '#fff', 0, 1.8, z + .12, Math.PI / 2).put(new THREE.CylinderGeometry(.2, .2, .07, 24), '#a9def0', 0, 1.8, z + .13, Math.PI / 2).ball(.06, '#ffe08a', .46, 1.15, z + .16);
  { const a = new THREE.CylinderGeometry(1.15, 1.15, 1, 22, 1, false, Math.PI / 2, Math.PI); b.as('roof').put(a, roof, 0, 2.72, z + .4, Math.PI / 2, 0, 0); const a2 = new THREE.CylinderGeometry(.95, .95, 1.03, 22, 1, false, Math.PI / 2, Math.PI); b.as(null).put(a2, '#fff6e6', 0, 2.72, z + .41, Math.PI / 2, 0, 0); } for (const x of [-1, 1]) b.cyl(.06, .06, 2.6, '#fff', x, .12, z + .78, 10);
  // 창문
  for (const x of [-2.6, 2.6]) { b.box(1.5, 1.4, .1, '#fff', x, 1.05, z, .02).box(1.28, 1.18, .1, '#a9def0', x, 1.16, z + .03).box(.06, 1.2, .06, '#fff', x, 1.15, z + .09).box(1.3, .06, .06, '#fff', x, 1.72, z + .09).box(1.6, .24, .32, '#c98555', x, .8, z + .2, .02); for (let i = 0; i < 6; i++) b.ball(.1, ['#ff8fa3', '#ffd34e', '#fff'][i % 3], x - .62 + i * .25, 1.1, z + .22, .9, 8); for (const s of [-1, 1]) b.box(.32, 1.4, .05, '#8ecbc3', x + s * .93, 1.05, z + .02, .01); }
  // 울타리
  const picket = (x, zz, r) => { for (const y of [.25, .52]) b.box(r ? .05 : 2, .08, r ? 2 : .05, '#fff', x, y, zz); for (let i = 0; i < 5; i++) { const o = -.8 + i * .4; b.box(r ? .06 : .17, .68, r ? .17 : .06, '#fff', x + (r ? .04 : o), .02, zz + (r ? o : .04), .02); } };
  for (let i = 0; i < 12; i++) { const x = -11 + i * 2; if (Math.abs(x) > 1.2) picket(x, 11, 0); } picket(-11.2, 11, 0); for (let i = 0; i < 11; i++) for (const s of [-1, 1]) picket(s * 12, -9 + i * 2, 1);
  // 멀리 떠 있는 작은 섬들: 집이 있는 섬과 나무 섬이 천천히 오르내립니다
  const away = []; [[-25, 1.5, 20, 5, '#cfe3f7', '#8fb4e0'], [27, -2.5, 15, 5.4, '#ffe3e6', '#ef9bb0'], [4, -4, 36, 5.2, '#e6f3d8', '#94c47d'], [-31, -3, -8, 5.6, '#fff0c9', '#f3b65f'], [30, 3.5, -14, 5, '#ffe3e6', '#c8a6e6'], [-12, 5, 40, 3.4], [21, 6, 33, 2.8], [-36, 7, 8, 3], [38, 1, 2, 3.2], [-20, 6, -34, 4], [14, 3, -40, 4.4], [-6, 8.5, -44, 2.8]].forEach(([x, y, z0, R, c, rr], i) => {
    const w = new Build(); w.ink = false; islet(w, 0, 0, 0, R, i * 1.7); const tree = (tx, tz, k, q) => { w.cyl(.15 * k, .2 * k, 1.1 * k, '#a5714c', tx, 0, tz, 6).blob(k, ['#8ecb74', '#7fbf6b', '#a4d67f', '#f6b3c3'][q % 4], tx, 1.9 * k, tz, 1.1); };
    if (c) { w.box(4, 2.5, 3.3, c, 0, 0, 0).as('roof').put(new THREE.CylinderGeometry(.02, 3.2, 2, 4, 1), rr, 0, 3.5, 0, 0, Math.PI / 4).as(null).box(.8, 1.5, 3.38, '#fff', 0, 0, 0); for (const q of [-1.3, 1.3]) w.box(.8, .8, 3.38, '#a9def0', q, 1, 0); tree(R * .72, .6, 1, i); tree(-R * .7, -1, .85, i + 1); } else { tree(0, 0, 1.35, i); tree(R * .55, R * .2, .8, i + 1); tree(-R * .45, R * .4, .7, i + 3); }
    const o = w.done(); o.traverse(m => { m.castShadow = m.receiveShadow = false; }); o.position.set(x, y, z0); o.rotation.y = Math.atan2(-x, -z0); o.userData.y = y; g.add(o); away.push(o); });
  g.add(b.done());
  const cl = new Build(); cl.ink = false; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3, x = Math.sin(a) * 44, zz = Math.cos(a) * 44, y = 17 + i % 3 * 3; for (const [q, k] of [[-2.4, 1.4], [0, 2.1], [2.500, 1.6]]) cl.ball(k, '#ffffff', x + q * Math.cos(a), y, zz - q * Math.sin(a), .65, 10); }
  for (const [a, e, d, k] of [[.4, .95, 46, 1.2], [1.7, .8, 44, .9], [2.6, 1.15, 48, 1.1], [3.6, .75, 46, 1.25], [4.5, 1.05, 45, .85], [5.5, .85, 48, 1.15], [.9, 1.38, 50, .9]]) { const x = Math.sin(a) * Math.cos(e) * d, zz = Math.cos(a) * Math.cos(e) * d; for (const [q, r1, w] of [[-3.300, 1.500, .5], [-1.200, 2.300, 0], [1.400, 2, -.5], [3.500, 1.300, .3]]) cl.ball(r1 * k, '#ffffff', x + (q * Math.cos(a) + w * Math.sin(a)) * k, Math.sin(e) * d, zz - (q * Math.sin(a) - w * Math.cos(a)) * k, .55, 20); } // 머리 위 구름
  for (let i = 0; i < 20; i++) { const a = i * 2.4, d = 17 + i * 2.3, x = Math.sin(a) * d, zz = Math.cos(a) * d, y = -11 - i % 4 * 2.2, k = 1.5 + i % 3 * .5; for (const [q, r1, w] of [[-3, 1.5, .5], [-1.100, 2.200, 0], [1.500, 1.900, -.6], [3.300, 1.200, .4]]) cl.ball(r1 * k, '#ffffff', x + q * k, y, zz + w * k, .5, 14); } // 섬 아래로 깔린 구름
  // 구름 아랫면은 살짝 푸르게
  const cm = cl.done(); cm.children[0].material = new THREE.MeshBasicMaterial({ color: '#ffffff' }); cm.children[0].material.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float shade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 nn=normalize(mat3(modelViewMatrix)*normal);shade=smoothstep(.15,.95,nn.z)*smoothstep(.35,-.7,normal.y);'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float shade;').replace('#include <opaque_fragment>', 'outgoingLight*=mix(vec3(1.),vec3(.78,.88,.98),shade);\n#include <opaque_fragment>'); }; cm.children[0].castShadow = false; cm.children[0].material.fog = false; g.add(cm); g.userData.clouds = cm; g.userData.ground = gr;
  // 바람에 흔들리는 풀잎
  const bl = new THREE.BufferGeometry(), v = [], cc = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, h = .13 + (i % 3) * .05, x = Math.cos(a) * .05, z0 = Math.sin(a) * .05, tx = x * 3.2, tz = z0 * 3.2, px = -Math.sin(a) * .02, pz = Math.cos(a) * .02; v.push(x - px, 0, z0 - pz, x + px, 0, z0 + pz, tx, h, tz); cc.push(.22, .50, .11, .22, .50, .11, .40, .72, .20); }
  bl.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); bl.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  const gm = g.userData.blades = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); gm.onBeforeCompile = s => { s.uniforms.clk = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clk;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(clk*2.+instanceMatrix[3].x*1.3+instanceMatrix[3].z)*position.y*.25;'); };
  const im = new THREE.InstancedMesh(bl, gm, 2600), M = new THREE.Matrix4(); let n = 0; for (let i = 0; i < 6000 && n < 2100; i++) { const x = r0() * 32 - 16, z0 = r0() * 30 - 14; if (!onLand(x, z0, .3) || Math.abs(x) < 1.05 && z0 > -5 && z0 < 12 || Math.abs(x) < 4.4 && z0 < -4 && z0 > -10) continue; const k = .7 + r0() * .9; M.makeRotationY(r0() * 6.28).scale(new THREE.Vector3(k, k, k)).setPosition(x, 0, z0); im.setMatrixAt(n++, M); } im.count = n; im.frustumCulled = false; g.add(im);
  // 나비, 꽃잎, 굴뚝 연기
  const wing = new THREE.CircleGeometry(.045, 10).translate(.042, 0, 0), flies = ['#ffd34e', '#ff9fb8', '#a9c8ff', '#ffffff'].map((c, i) => { const o = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); for (const s of [1, -1]) { const q = new THREE.Mesh(wing, m); q.rotation.x = -Math.PI / 2; const p = new THREE.Group(); p.add(q); p.scale.x = s; o.add(p); } g.add(o); return o; });
  const puff = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })); g.add(m); return m; });
  const pt = [...Array(16)].map((_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.045, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? '#ffc4d2' : '#ffe9ee', side: THREE.DoubleSide })); m.scale.y = .65; g.add(m); return m; });
  g.userData.tick = (t, eye) => { away.forEach((o, i) => { o.position.y = o.userData.y + Math.sin(t * .35 + i * 1.9) * .35; }); flies.forEach((o, i) => { const a = t * (.35 + i * .07) + i * 1.9; o.position.set(Math.sin(a) * (3 + i) + (i % 2 ? 3 : -3), .9 + Math.sin(t * 1.7 + i * 2) * .35, Math.cos(a * 1.3) * 3.2 + 1.5); o.rotation.y = a + 1.57; const f = Math.sin(t * 17 + i) * .95; o.children[0].rotation.z = f; o.children[1].rotation.z = -f; });
    puff.forEach((m, i) => { const q = (t * .16 + i / 5) % 1; m.position.set(2.6 + Math.sin(q * 5 + i) * .15 + q * .9, 5.75 + q * 2.6, hz - .9); m.scale.setScalar(.5 + q * 1.7); m.material.opacity = .85 * (1 - q); });
    for (const m of [...flies, ...pt]) m.visible = !g.userData.calm && m.position.distanceTo(eye) > 2.6; // 카메라 앞을 가리지 않게
    pt.forEach((m, i) => { const q = (t * .07 + i * .137) % 1, a = i * 2.4; m.position.set(Math.sin(a) * 7 + q * 3 - 1.5 + Math.sin(t + i) * .3, 4.2 * (1 - q) + .03, Math.cos(a) * 5 + 1.5); m.rotation.set(t * 1.3 + i, t + i * 2, 0); }); };
  return g;
}
