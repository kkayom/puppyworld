// 빙글 돌 때 몸 둘레에서 연노란 빛이 반짝반짝 피어올랐다가 스르르 사라집니다
import * as THREE from 'three';
import { canvasTex, mathTex } from './items.js';
const N = 16, TIME = 2.1;
export function makeTwinkle(scene) {
  const halo = mathTex('halo', 128, 128, (x, y) => { const r = Math.hypot(x - 64, y - 64) / 64, S = [[0, 240, 160, 1], [.18, 232, 135, .62], [.5, 224, 120, .17], [1, 220, 110, 0]]; if (r >= 1) return [255, 220, 110, 0]; const n = S.findIndex(v => v[0] > r), A = S[n - 1], B = S[n], k = (r - A[0]) / (B[0] - A[0]); return [255, ...[1, 2, 3].map(q => A[q] + (B[q] - A[q]) * k)]; });
  const flare = canvasTex('flare', 128, 128, c => { // 가운데가 하얗게 타오르고 네 갈래로 가늘게 뻗는 빛
    c.translate(64, 64); for (const [l, w, col] of [[62, 5, 'rgba(255,238,150,.55)'], [56, 2.6, 'rgba(255,252,225,1)']]) for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,240,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -w); c.quadraticCurveTo(l * .22, -w * .35, l, 0); c.quadraticCurveTo(l * .22, w * .35, 0, w); c.fill(); }
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 17); g.addColorStop(0, 'rgba(255,255,250,1)'); g.addColorStop(.35, 'rgba(255,251,215,.95)'); g.addColorStop(1, 'rgba(255,238,150,0)'); c.fillStyle = g; c.fillRect(-20, -20, 40, 40); });
  const mk = (map, add) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.raycast = () => {}; return m; }, list = [];
  const end = i => { const k = list[i]; scene.remove(k.g); for (const [a, b] of k.p) { a.material.dispose(); b.material.dispose(); } list.splice(i, 1); };
  return {
    burst(a) {
      const old = list.findIndex(k => k.a === a); if (old >= 0) end(old);
      const g = new THREE.Group(), p = Array.from({ length: N }, (_, i) => { const h = mk(halo, i % 2), f = mk(flare); f.renderOrder = 9; h.renderOrder = 8; g.add(h, f); return [h, f, { d: i / N * .85, a: i * 2.4, r: .38 + Math.random() * .2, y: .12 + i / N * 1.2, s: .16 + Math.random() * .16, w: .8 + Math.random() * .35, v: 9 + Math.random() * 7 }]; }); scene.add(g); list.push({ a, g, p, t: 0 });
    },
    tick(dt) {
      for (let i = list.length; i--;) {
        const k = list[i]; k.t += dt; if (k.t > TIME || !k.a.obj.parent) { end(i); continue; } k.g.visible = k.a.obj.visible; k.g.position.copy(k.a.pos);
        for (const [h, f, u] of k.p) { const q = (k.t - u.d) / u.w; h.visible = f.visible = q > 0 && q < 1; if (!h.visible) continue; const e = 1 - (1 - q) ** 2, w = u.a + e * 2.2, r = u.r + e * .12, blink = .55 + .45 * Math.sin(k.t * u.v + u.a), o = Math.min(1, q * 7) * (1 - q * q * q); h.position.set(Math.sin(w) * r, u.y + e * .26, Math.cos(w) * r); f.position.copy(h.position); h.material.opacity = o * (.5 + .4 * blink); f.material.opacity = o * (.45 + .55 * blink); h.scale.setScalar(u.s * 1.9 * (.75 + .3 * blink)); f.scale.setScalar(u.s * (.7 + .75 * blink)); }
      }
    },
  };
}
