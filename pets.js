// 마당을 돌아다니는 삼색이 고양이와 누렁이. 시각으로 길을 정해서 누구의 화면에서나 같은 곳에 있습니다
import * as THREE from 'three';
import { Build } from './items.js';
const E = (rx, ry, rz, k = 1) => new THREE.SphereGeometry(1, 26 * k, 20 * k).scale(rx, ry, rz), hash = (a, b) => { let t = Math.imul(a * 374761393 + b * 668265263 | 0, 1274126177); t = Math.imul(t ^ t >>> 15, t | 1); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const smooth = x => x * x * (3 - 2 * x);
// 부분마다 색을 자리로 정해 무늬를 칠합니다
function part(f, color) { const b = new Build(); b.as('paint'); f(b); const o = b.done(); if (color) o.traverse(m => { if (!m.isMesh || m.userData.ink) return; const p = m.geometry.attributes.position, c = m.geometry.attributes.color, k = new THREE.Color(); for (let i = 0; i < p.count; i++) { if (c.getX(i) < .9 || c.getY(i) < .9 || c.getZ(i) < .9) continue; const v = color(p.getX(i), p.getY(i), p.getZ(i)); if (v) { k.set(v); c.setXYZ(i, k.r, k.g, k.b); } } }); return o; } // 흰 곳만 덧칠합니다
const face = (b, y, z, x, r, nose) => { // 캐릭터처럼 크고 반짝이는 눈
  for (const s of [-1, 1]) { b.as('gloss').put(E(r * .82, r, r * .5), '#3a2523', s * x, y, z, 0, s * .32, 0); b.put(E(r * .3, r * .34, r * .2), '#fffdf8', s * x - r * .22, y + r * .4, z + r * .42); b.put(E(r * .15, r * .16, r * .12), '#fffdf8', s * x + r * .3, y - r * .38, z + r * .4); b.as('paint').put(E(r * .62, r * .36, r * .2), '#ffb0a8', s * (x + r * .75), y - r * 1.25, z - r * .22, 0, s * .6, 0); }
  b.as('gloss').put(E(...nose[0]), nose[1], 0, nose[2], nose[3]).as('paint');
};
const ear = (b, s, c, inn) => { const g = new THREE.ConeGeometry(.052, .1, 14).scale(1, 1, .55); b.put(g, c, s * .078, .125, -.005, -.1, 0, -s * .3); b.put(new THREE.ConeGeometry(.03, .062, 12).scale(1, 1, .4), inn, s * .077, .121, .02, -.1, 0, -s * .3); };
const near = (l, x, y, z) => { for (const [X, Y, Z, r, c] of l) if ((x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2 < r * r) return c; };
function cat() {
  const O = '#f2a04e', B = '#4d3d42', head = part(b => { b.put(E(.135, .118, .115, 3), '#ffffff', 0, .02, 0); b.put(E(.05, .034, .03), '#fffdfa', 0, -.03, .1); ear(b, -1, B, '#ffc2bd'); ear(b, 1, O, '#ffc2bd'); face(b, .015, .1, .058, .033, [[.012, .009, .008], '#f08a94', -.012, .13]); for (const s of [-1, 1]) for (const k of [0, 1]) b.put(new THREE.CylinderGeometry(.0022, .0022, .075, 4), '#8d7b78', s * .115, -.03 - k * .018, .085, 0, s * .4, Math.PI / 2 + s * (k * .2 - .06)); }, (x, y, z) => near([[.1, .1, .02, .098, O], [-.1, .1, .02, .092, B]], x, y, z));
  const body = part(b => { b.put(E(.1, .098, .17, 3), '#ffffff', 0, .2, 0); }, (x, y, z) => near([[.08, .28, .06, .1, O], [-.07, .27, -.05, .095, B], [.06, .26, -.15, .085, O], [-.1, .2, .1, .05, O]], x, y, z));
  const leg = c => part(b => { b.put(new THREE.CapsuleGeometry(.032, .1, 5, 12), c, 0, -.07, 0); b.put(E(.036, .024, .044), '#fffdfa', 0, -.135, .01); }), tail = part(b => { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, .06, -.09], [0, .17, -.12], [0, .27, -.08]].map(v => new THREE.Vector3(...v))), 20, .024, 10); b.put(t, '#ffffff'); b.put(E(.024, .024, .024), B, 0, .27, -.08); }, (x, y) => y > .19 ? B : y > .08 ? O : null);
  return rig(body, head, [leg('#fffdfa'), leg(O), leg('#fffdfa'), leg(B)], tail, { head: [0, .3, .17], leg: [.052, .16, .1], tail: [0, .23, -.15], s: 1.15 });
}
function dog() {
  const Y = '#e9b266', C = '#fff1d8', D = '#cf9048', head = part(b => { b.put(E(.14, .122, .12), Y, 0, .02, 0); b.put(E(.068, .05, .062), C, 0, -.03, .105); for (const s of [-1, 1]) { b.put(E(.036, .07, .022), D, s * .115, .085, -.01, .25, 0, s * .75);  } face(b, .022, .106, .06, .031, [[.02, .015, .013], '#3a2523', -.01, .165]); b.put(E(.019, .02, .008), '#f58b98', 0, -.07, .143, -.35); });
  const body = part(b => { b.put(E(.118, .114, .2), Y, 0, .25, 0); b.put(E(.085, .085, .06), C, 0, .235, .155); b.put(E(.08, .04, .15), C, 0, .16, 0); const t = new THREE.TorusGeometry(.105, .016, 8, 28); b.put(t, '#ef5f73', 0, .325, .125, .95); b.as('gloss').put(E(.02, .02, .02), '#ffd34e', 0, .255, .222).as('paint'); });
  const leg = () => part(b => { b.put(new THREE.CapsuleGeometry(.038, .13, 5, 12), Y, 0, -.085, 0); b.put(E(.043, .028, .052), C, 0, -.17, .012); }), tail = part(b => { const p = []; for (let i = 0; i < 9; i++) { const a = -.3 + i * .56, r = .085 - i * .005; p.push(new THREE.Vector3(i * .004, .09 - Math.cos(a) * r, -.02 - Math.sin(a) * r)); } b.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 30, .032, 10), Y); const e = p.at(-1); b.put(E(.033, .033, .033), C, e.x, e.y, e.z); });
  return rig(body, head, [leg(), leg(), leg(), leg()], tail, { head: [0, .39, .2], leg: [.066, .2, .125], tail: [0, .31, -.17], s: 1.12 });
}
function rig(body, head, legs, tail, o) { const g = new THREE.Group(), t = new THREE.Group(), T = new THREE.Group(), H = new THREE.Group(), L = legs.map((l, i) => { const p = new THREE.Group(); p.add(l); p.position.set((i % 2 ? 1 : -1) * o.leg[0], o.leg[1], i < 2 ? o.leg[2] : -o.leg[2]); return p; }); H.add(head); H.position.set(...o.head); T.add(tail); T.position.set(...o.tail); t.add(body, H, T, ...L); g.add(t); g.scale.setScalar(o.s); return { g, t, H, T, L, o }; }

const SLOT = 13, AREA = [[-7.5, 7.5], [-2.6, 7.5]];
export function makePets(scene, free) {
  const pets = [['고양이', cat(), 11, .75, 5.2], ['강아지', dog(), 29, 1.05, 4.2]].map(([n, r, seed, v, f]) => { scene.add(r.g); return { n, ...r, seed, v, f, pos: r.g.position, h: 0, walk: 0, sit: 0, happy: 9, x: 0, z: 0, ph: 0 }; });
  const way = (p, k) => { const q = { x: AREA[0][0] + hash(p.seed, k) * (AREA[0][1] - AREA[0][0]), z: AREA[1][0] + hash(p.seed + 5, k) * (AREA[1][1] - AREA[1][0]) }; free(q); return q; };
  return {
    list: pets, love(i) { if (pets[i]) pets[i].happy = 0; },
    tick(dt, show, cam) {
      for (const p of pets) {
        p.g.visible = show; if (!show) { p.on = false; continue; } const T = Date.now() / 1000 + p.seed, k = Math.floor(T / SLOT), s = T - k * SLOT; if (p.k !== k) { p.k = k; p.a = way(p, k - 1); p.b = way(p, k); }
        const d = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z), D = Math.min(SLOT * .8, d / p.v + .6), q = { x: 0, z: 0 }, u = Math.min(1, s / D), e = u < .12 ? u * u / .2112 : u > .88 ? 1 - (1 - u) ** 2 / .2112 : (u - .06) / .88; q.x = p.a.x + (p.b.x - p.a.x) * e; q.z = p.a.z + (p.b.z - p.a.z) * e; free(q);
        const kx = q.x - p.x, kz = q.z - p.z, far = Math.hypot(kx, kz); if (!p.on || far > 2) { p.x = q.x; p.z = q.z; p.on = true; } else { const w = 1 - Math.exp(-dt * 7); p.x += kx * w; p.z += kz * w; }
        const sp = far > 2 ? 0 : Math.min(2.4, far * 7), go = s < D && sp > .12; p.walk += ((go ? 1 : 0) - p.walk) * (1 - Math.exp(-dt * 8)); p.happy += dt; const joy = p.happy < 2.4, rest = !go && !joy && s > D + .8 && s < SLOT - .5 && hash(p.seed + 9, k) < .65; p.sit += ((rest ? 1 : 0) - p.sit) * (1 - Math.exp(-dt * 5));
        let h = p.h; if (go) h = Math.atan2(kx, kz); else if (joy) h = Math.atan2(cam.x - p.x, cam.z - p.z); p.h += Math.atan2(Math.sin(h - p.h), Math.cos(h - p.h)) * (1 - Math.exp(-dt * 7));
        p.ph += dt * p.f * (go ? .7 + sp * .9 : 0) * 1.6; const t = T * 1, hop = joy ? Math.abs(Math.sin(p.happy * 7.5)) * .09 * (1 - p.happy / 2.4) : 0, S = p.sit, W = p.walk; p.pos.set(p.x, hop + Math.abs(Math.sin(p.ph)) * .014 * W, p.z); p.g.rotation.y = p.h;
        // 앉으면 엉덩이가 내려가고 앞다리는 그대로 섭니다
        const o = p.o; p.t.rotation.x = -.42 * S; p.t.position.y = -.035 * S; p.L.forEach((l, i) => { const f = i < 2; l.rotation.x = Math.sin(p.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * .62 * W + S * (f ? .42 : -1.05); l.position.y = o.leg[1] + (f ? 0 : .005 * S); });
        p.H.rotation.x = .4 * S + Math.sin(p.ph * 2) * .03 * W + (joy ? -.18 : 0); p.H.rotation.z = joy ? Math.sin(p.happy * 9) * .13 : Math.sin(t * .7) * .05 * (1 - W); p.H.rotation.y = go ? 0 : Math.sin(t * .45) * .38 * (joy ? 0 : 1); p.H.position.y = o.head[1] + Math.sin(t * 2.2) * .003;
        p.T.rotation.z = Math.sin(t * (joy ? 19 : p.n === '강아지' ? 8 : 2.1)) * (joy ? .6 : p.n === '강아지' ? .32 : .3); p.T.rotation.x = .35 * S;
      }
    },
  };
}
