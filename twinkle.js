// 빙글 돌 때 몸 둘레를 따라 피어올랐다가 스르르 사라지는 반짝이
import * as THREE from 'three';
import { canvasTex } from './items.js';
const N = 14, TIME = 1.9, COLS = ['#ffe07a', '#ffffff', '#ffc2d6', '#bfe8ff'];
export function makeTwinkle(scene) {
  const list = [], star = canvasTex('twinkle', 64, 64, c => { c.translate(32, 32); const g = c.createRadialGradient(0, 0, 0, 0, 0, 26); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-32, -32, 64, 64); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 4; if (!i) c.moveTo(30, 0); c.quadraticCurveTo(Math.cos(b) * 7.5, Math.sin(b) * 7.5, Math.cos(a + Math.PI / 2) * 30, Math.sin(a + Math.PI / 2) * 30); } c.closePath(); c.fillStyle = '#ffffff'; c.fill(); });
  return {
    burst(a) {
      const old = list.findIndex(k => k.a === a); if (old >= 0) { scene.remove(list[old].g); list[old].p.forEach(m => m.material.dispose()); list.splice(old, 1); }
      const g = new THREE.Group(), p = Array.from({ length: N }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, color: COLS[i % 4], transparent: true, opacity: 0, depthWrite: false, fog: false })); m.raycast = () => {}; m.userData = { d: i / N * .75, a: i * 2.4, r: .4 + Math.random() * .16, y: .15 + i / N * 1.15, s: .15 + Math.random() * .1, w: .8 + Math.random() * .25 }; g.add(m); return m; }); scene.add(g); list.push({ a, g, p, t: 0 });
    },
    tick(dt) {
      for (let i = list.length; i--;) { const k = list[i]; k.t += dt; if (k.t > TIME || !k.a.obj.parent) { scene.remove(k.g); k.p.forEach(m => m.material.dispose()); list.splice(i, 1); continue; }
        k.g.visible = k.a.obj.visible; k.g.position.copy(k.a.pos); for (const m of k.p) { const u = m.userData, q = (k.t - u.d) / u.w; m.visible = q > 0 && q < 1; if (!m.visible) continue; const e = 1 - (1 - q) ** 2, w = u.a + e * 2.6; m.position.set(Math.sin(w) * (u.r + e * .14), u.y + e * .28, Math.cos(w) * (u.r + e * .14)); const o = Math.min(1, q * 5) * (1 - q ** 2.4); m.material.opacity = o * (.82 + .18 * Math.sin(k.t * 16 + u.a)); m.scale.setScalar(u.s * (.45 + .75 * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2))); m.material.rotation = q * .7; } }
    },
  };
}
