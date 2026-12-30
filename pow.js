// 뿅망치: 머리 위에서 빠바박 때리고, 맞은 사람은 헤롱헤롱합니다
import * as THREE from 'three';
import { Build, canvasTex } from './items.js';
const HITS = [.3, .5, .92], END = 1.3, DIZZY = 3; // 때리는 순간(초), 망치가 사라지는 때, 헤롱거리는 시간
export const POW_LOCK = END + DIZZY;
export function makePow(scene, cam, sound) {
  const list = [], F = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const star = canvasTex('pow', 64, 64, c => { c.translate(32, 32); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 13 : 29; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffd34e'; c.fill(); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#ff7f4e'; c.stroke(); });
  const dizzy = canvasTex('dizzystar', 48, 48, c => { c.translate(24, 25); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 9 : 20; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffe07a'; c.fill(); c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = '#6b4636'; c.stroke(); });
  const word = canvasTex('powword', 96, 64, c => { c.font = '46px Galmuri, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#4a2c34'; c.strokeText('팍!', 48, 34); c.lineWidth = 6; c.strokeStyle = '#ffffff'; c.strokeText('팍!', 48, 34); c.fillStyle = '#ff4f6a'; c.fillText('팍!', 48, 34); });
  const burst = canvasTex('powlines', 128, 128, c => { c.translate(64, 64); c.lineCap = 'round'; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); const l = i % 2 ? 60 : 50; for (const [w, s] of [[9, '#ff7f4e'], [5, '#fff3b8']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(0, 38); c.lineTo(0, l); c.stroke(); } } });
  const sprite = (t, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.scale.setScalar(s); m.renderOrder = 8; m.visible = false; return m; };
  function hammer() { // 손잡이 끝이 원점, 머리는 -x 쪽
    const b = new Build(); b.as('gloss').put(new THREE.CylinderGeometry(.032, .036, .62, 12), '#ffd34e', -.34, 0, 0, 0, 0, Math.PI / 2).ball(.045, '#ff7f9c', -.02, 0, 0);
    for (const [y, r, h, c] of [[0, .115, .2, '#ff5f6d'], [.13, .145, .07, '#ffd34e'], [.195, .125, .05, '#ff8f3d'], [.24, .15, .05, '#ffd34e'], [-.13, .145, .07, '#ffd34e'], [-.195, .125, .05, '#ff8f3d'], [-.24, .15, .05, '#ffd34e']]) b.put(new THREE.CylinderGeometry(r, r, h, 20), c, -.68, y, 0); const g = b.done(); g.traverse(m => { m.castShadow = false; }); return g;
  }
  return {
    shake: near => list.reduce((m, k) => Math.max(m, (k.sh || 0) * near(k.a)), 0),
    hit(a) { if (a.pow) return false; const g = new THREE.Group(), h = hammer(), k = { a, t: 0, n: 0, g, h, bang: sprite(star, .5), rays: sprite(burst, .8), word: sprite(word, .4), stars: [0, 1, 2, 3].map(() => sprite(dizzy, .17)) }; g.add(h, k.rays, k.bang, k.word, ...k.stars); scene.add(g); a.pow = k; a.act = null; a.emo = null; list.push(k); return true; },
    tick(dt) {
      for (let i = list.length; i--;) {
        const k = list[i], { a, g, h } = k; k.t += dt; const t = k.t, over = t > END + DIZZY || !a.obj.parent; if (over) { scene.remove(g); g.traverse(m => m.geometry && !m.isSprite && m.geometry.dispose()); a.pow = null; a.dizzy = 0; a.squash = 0; list.splice(i, 1); continue; }
        g.visible = a.obj.visible; g.position.copy(a.pos); F.set(cam.position.x - a.pos.x, 0, cam.position.z - a.pos.z).normalize(); g.quaternion.setFromAxisAngle(Y, Math.atan2(F.x, F.z));
        // 맞는 순간 잠깐 멈췄다가 튕겨 오르고, 마지막은 크게 휘둘러 내리칩니다
        const n = HITS.filter(q => t >= q).length, pv = HITS[n - 1] ?? 0, nx = HITS[n] ?? END, s = t - pv, stay = n ? .05 : 0, q = Math.min(1, Math.max(0, (s - stay) / (nx - pv - stay))), top = [1.35, 1.05, 1.95, 1.2][n], big = n === 3; h.visible = t < END;
        const up = n && s < stay ? -.1 : n === 3 ? top * (1 - (1 - Math.min(1, q * 1.5)) ** 3) : q < .62 ? top * (n ? 1 - (1 - q / .62) ** 3 : Math.min(1, .55 + q)) : top * (1 - ((q - .62) / .38) ** 3) - .1 * ((q - .62) / .38) ** 3;
        h.rotation.z = -up; h.position.set(.68, 1.79 + a.hop + (n === 2 ? .12 * Math.sin(Math.min(1, q / .62) * 1.57) * (q < .8 ? 1 : (1 - q) * 5) : 0), .3); const z = Math.min(1, t * 9) * (n === 2 ? 1 + .22 * Math.min(1, q * 2) : big ? 1.22 : 1) * (t > END - .16 ? Math.max(.01, (END - t) / .16) : 1), fat = n && s < .09 ? 1 + (1 - s / .09) * .28 : 1; h.scale.set(z * fat, z / Math.sqrt(fat), z * fat);
        if (k.n < n) { k.n = n; sound(a, n); k.sx = (n % 2 ? -1 : 1) * .1; k.tilt = (Math.random() - .5) * .5; }
        // 납작해졌다가 통통 되튀고, 별과 '팍!'이 터집니다
        const amp = big ? .34 : .24; a.squash = n ? amp * Math.exp(-s * 9) * Math.cos(Math.max(0, s - .04) * 34) : 0; if (Math.abs(a.squash) < .006) a.squash = 0; k.sh = n && s < .22 ? (big ? .05 : .026) * (1 - s / .22) : 0;
        const life = big ? .34 : .19, w = n ? s / life : 9, o = 1 - (1 - Math.min(1, w)) ** 3, S = big ? 1.4 : 1; for (const m of [k.bang, k.rays, k.word]) { m.visible = w < 1; m.material.opacity = Math.min(1, (1 - w) * 2.5); } if (w < 1) {
          k.bang.position.set(k.sx, 1.6, .36); k.bang.scale.setScalar(S * (.3 + o * .2)); k.bang.material.rotation = k.tilt; k.rays.position.set(k.sx, 1.6, .35); k.rays.scale.setScalar(S * (.45 + o * .6)); k.rays.material.rotation = -k.tilt; k.word.position.set(k.sx * 3.6 - .1, 1.86 + o * .12, .4); const v = S * .34 * (1 + .5 * Math.sin(Math.min(1, w * 2.2) * Math.PI) ); k.word.scale.set(v * 1.5, v, 1); k.word.material.rotation = k.tilt; }
        a.dizzy = t >= HITS[0] ? 1 : 0; k.stars.forEach((m, j) => { m.visible = t > END - .1; const w = t * 4.2 + j * Math.PI / 2; m.position.set(Math.cos(w) * .36, 1.66 + Math.sin(w * 2) * .025, Math.sin(w) * .3); m.scale.setScalar(.15 + Math.sin(w) * .025); });
      }
    },
  };
}
