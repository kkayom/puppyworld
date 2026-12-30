// 하트날리기: 얼굴 앞에서 하트가 퐁퐁 나와 포물선을 그리며 친구에게 날아가고, 닿으면 작은 하트로 톡 터집니다
import * as THREE from 'three';
import { canvasTex } from './items.js';
const COLS = ['#ff6f91', '#ff9fb8', '#ff4f7a', '#ffb3c9', '#ff7fa5'], FLY = 1.05, GAP = .16, N = 5;
export function makeHearts(scene, landed) {
  const tex = canvasTex('flyheart', 128, 128, c => { const p = s => { c.beginPath(); c.moveTo(64, 64 + 46 * s); c.bezierCurveTo(64 - 74 * s, 64 + 4 * s, 64 - 46 * s, 64 - 56 * s, 64, 64 - 20 * s); c.bezierCurveTo(64 + 46 * s, 64 - 56 * s, 64 + 74 * s, 64 + 4 * s, 64, 64 + 46 * s); }; c.lineJoin = 'round'; p(1); c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(120,20,55,.75)'; c.lineWidth = 6; c.fill(); c.stroke(); c.globalAlpha = .5; c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(42, 44, 10, 6.5, -.7, 0, 7); c.fill(); });
  const list = [], A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), mk = c => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: c, transparent: true, depthWrite: false, fog: false })); m.raycast = () => {}; m.renderOrder = 9; m.visible = false; return m; };
  return {
    fly(from, to) { const g = new THREE.Group(), big = COLS.map((c, i) => { const m = mk(c); m.userData = { s: i ? .15 + Math.random() * .08 : .27, w: (Math.random() - .5) * .5, h: .35 + Math.random() * .3 }; g.add(m); return m; }), bits = Array.from({ length: 9 }, (_, i) => { const m = mk(COLS[i % 5]); m.userData = { a: i * .7 + Math.random() * .4, r: .28 + Math.random() * .22, s: .07 + Math.random() * .06 }; g.add(m); return m; }); scene.add(g); list.push({ from, to, g, big, bits, t: -.18, hit: 0 }); },
    tick(dt) {
      for (let i = list.length; i--;) {
        const k = list[i]; k.t += dt; if (k.t > FLY + GAP * N + .9 || !k.from.obj.parent || !k.to.obj.parent) { scene.remove(k.g); k.g.children.forEach(m => m.material.dispose()); list.splice(i, 1); continue; }
        k.g.visible = k.to.obj.visible || k.from.obj.visible; A.copy(k.from.pos); A.y += 1.28; B.copy(k.to.pos); B.y += 1.22; M.copy(B).sub(A); const L = Math.hypot(M.x, M.z) || 1, sx = -M.z / L, sz = M.x / L; A.addScaledVector(M.setY(0).multiplyScalar(1 / L), .22);
        k.big.forEach((m, j) => { const q = (k.t - j * GAP) / FLY; m.visible = q > 0 && q < 1; if (q >= 1 && !m.userData.done) { m.userData.done = 1; if (!j) { k.hit = k.t; landed(k.to, k.from); } } if (!m.visible) return; const u = m.userData, e = q * q * (3 - 2 * q), arc = Math.sin(q * Math.PI); m.position.lerpVectors(A, B, e); m.position.y += arc * u.h; m.position.x += sx * arc * u.w; m.position.z += sz * arc * u.w; m.scale.setScalar(u.s * Math.min(1, q * 6) * (1 + .13 * Math.sin(k.t * 15 + j)) * (q > .9 ? 1 + (q - .9) * 4 : 1)); m.material.rotation = Math.sin(k.t * 7 + j * 2) * .22; m.material.opacity = q > .93 ? (1 - q) / .07 : 1; });
        k.bits.forEach(m => { const q = k.hit ? (k.t - k.hit) / .85 : -1, u = m.userData; m.visible = q > 0 && q < 1; if (!m.visible) return; const e = 1 - (1 - q) ** 3, r = u.r * e; m.position.set(B.x + sx * Math.cos(u.a) * r, B.y + Math.sin(u.a) * r + q * .22, B.z + sz * Math.cos(u.a) * r); m.scale.setScalar(u.s * (1 - q * .4)); m.material.opacity = 1 - q * q; });
      }
    },
  };
}
