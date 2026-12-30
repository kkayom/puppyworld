// 뿅망치: 머리 위에서 빠바박 때리고, 맞은 사람은 헤롱헤롱합니다
import * as THREE from 'three';
import { Build, canvasTex } from './items.js';
const HITS = [.32, .56, .8], END = 1.15, DIZZY = 3; // 때리는 순간(초), 망치가 사라지는 때, 헤롱거리는 시간
export const POW_LOCK = END + DIZZY;
export function makePow(scene, cam, sound) {
  const list = [], F = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const star = canvasTex('pow', 64, 64, c => { c.translate(32, 32); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 13 : 29; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffd34e'; c.fill(); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#ff7f4e'; c.stroke(); });
  const dizzy = canvasTex('dizzystar', 48, 48, c => { c.translate(24, 25); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 9 : 20; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffe07a'; c.fill(); c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = '#6b4636'; c.stroke(); });
  const sprite = (t, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.scale.setScalar(s); m.renderOrder = 8; m.visible = false; return m; };
  function hammer() { // 손잡이 끝이 원점, 머리는 -x 쪽
    const b = new Build(); b.as('gloss').put(new THREE.CylinderGeometry(.032, .036, .62, 12), '#ffd34e', -.34, 0, 0, 0, 0, Math.PI / 2).ball(.045, '#ff7f9c', -.02, 0, 0);
    for (const [y, r, h, c] of [[0, .115, .2, '#ff5f6d'], [.13, .145, .07, '#ffd34e'], [.195, .125, .05, '#ff8f3d'], [.24, .15, .05, '#ffd34e'], [-.13, .145, .07, '#ffd34e'], [-.195, .125, .05, '#ff8f3d'], [-.24, .15, .05, '#ffd34e']]) b.put(new THREE.CylinderGeometry(r, r, h, 20), c, -.68, y, 0); const g = b.done(); g.traverse(m => { m.castShadow = false; }); return g;
  }
  return {
    hit(a) { if (a.pow) return false; const g = new THREE.Group(), h = hammer(), k = { a, t: 0, n: 0, g, h, bang: [sprite(star, .42), sprite(star, .3)], stars: [0, 1, 2, 3].map(() => sprite(dizzy, .17)) }; g.add(h, ...k.bang, ...k.stars); scene.add(g); a.pow = k; a.act = null; a.emo = null; list.push(k); return true; },
    tick(dt) {
      for (let i = list.length; i--;) {
        const k = list[i], { a, g, h } = k; k.t += dt; const t = k.t, over = t > END + DIZZY || !a.obj.parent; if (over) { scene.remove(g); g.traverse(m => m.geometry && !m.isSprite && m.geometry.dispose()); a.pow = null; a.dizzy = 0; a.squash = 0; list.splice(i, 1); continue; }
        g.visible = a.obj.visible; g.position.copy(a.pos); F.set(cam.position.x - a.pos.x, 0, cam.position.z - a.pos.z).normalize(); g.quaternion.setFromAxisAngle(Y, Math.atan2(F.x, F.z));
        // 들었다가 빠르게 내리치기를 되풀이합니다
        const nx = HITS.find(q => t < q) ?? END, pv = [...HITS].reverse().find(q => t >= q) ?? 0, q = (t - pv) / (nx - pv); h.visible = t < END; let up = pv === 0 && t < HITS[0] ? (q < .7 ? 1.25 : 1.25 * (1 - ((q - .7) / .3) ** 2)) : nx === END ? 1.1 * Math.min(1, q * 1.6) : q < .55 ? .8 * Math.sin(q / .55 * Math.PI / 2) : .8 * (1 - ((q - .55) / .45) ** 2); h.rotation.z = -up; h.position.set(.68, 1.79 + a.hop, .3); h.scale.setScalar(Math.min(1, t * 9) * (t > END - .16 ? Math.max(.01, (END - t) / .16) : 1));
        if (k.n < HITS.length && t >= HITS[k.n]) { k.n++; k.at = t; sound(a); k.sx = (k.n % 2 ? -1 : 1) * .2; }
        const since = k.at === undefined ? 9 : t - k.at; a.squash = since < .16 ? Math.sin(since / .16 * Math.PI) * .16 : 0; k.bang.forEach((m, j) => { m.visible = since < .15; m.position.set(k.sx * (j ? -1.4 : 1), 1.56 + (j ? .1 : .02), .36); m.scale.setScalar((j ? .28 : .42) * (.7 + since * 4)); m.material.rotation = k.n * .5 + j; });
        a.dizzy = t >= HITS[0] ? 1 : 0; k.stars.forEach((m, j) => { m.visible = t > END - .1; const w = t * 4.2 + j * Math.PI / 2; m.position.set(Math.cos(w) * .36, 1.66 + Math.sin(w * 2) * .025, Math.sin(w) * .3); m.scale.setScalar(.15 + Math.sin(w) * .025); });
      }
    },
  };
}
