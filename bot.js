// 테스트 친구: 서버장 화면에만 나오는 가짜 손님입니다. 진짜 손님과 같은 방식으로 상태를 주고받아 미니게임을 혼자 시험할 수 있습니다
import { N, hash, rid, line5 } from './social.js';
export const BOT = 'test-friend';
const pickOne = l => l[Math.random() * l.length | 0], SAY = ['안녕! 나는 테스트 친구야', '나를 눌러서 게임하자!', '여기 마당 예쁘다', '오목 한 판 할래?', '좋아 좋아', '응응!'];
// 다섯 칸짜리 줄을 모두 살펴 공격과 수비 점수가 가장 높은 자리에 둡니다
const ME = [1, 12, 120, 2400, 1e6], YOU = [1, 10, 105, 1900, 1e5];
export function think(mine, his) {
  const A = new Set(mine), B = new Set(his); if (!A.size && !B.size) return N * N >> 1; const s = new Float64Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
    const ex = x + a * 4, ey = y + b * 4; if (ex < 0 || ex >= N || ey >= N) continue; let m = 0, h = 0; const c = []; for (let k = 0; k < 5; k++) { const q = (y + b * k) * N + x + a * k; c.push(q); if (A.has(q)) m++; else if (B.has(q)) h++; }
    if (m && h) continue; const v = h ? YOU[h] : ME[m]; for (const q of c) s[q] += v;
  }
  let best = -1, top = []; for (let q = 0; q < N * N; q++) { if (A.has(q) || B.has(q)) continue; if (s[q] > best) { best = s[q]; top = [q]; } else if (s[q] === best) top.push(q); } return pickOne(top);
}
export function makeBot({ send, leave, my, me, zone, free, still, state }) {
  const P = { n: '테스트', k: { g: 'm' }, ms: [], ac: [0, ''], em: [0, ''], t0: Date.now(), rec: [0, 0, 0], no: [], gm: null }, p = { x: 0, z: 0, h: 0, v: 0 }; let to = null, rest = 1, id = 0, busy = 0, alive = true, heardMs = Math.max(0, ...(state().ms || []).map(m => m[0])), z = '', secret = {};
  const out = () => { if (alive) send({ ...P, z, p: [p.x, p.z, p.h, p.v] }); }, later = (f, ms) => { if (busy) return; busy = setTimeout(() => { busy = 0; if (alive) { f(); out(); hear(); } }, ms); };
  const near = () => { const a = Math.random() * 6.283, r = .8 + Math.random() * .45, q = { x: me().pos.x + Math.sin(a) * r, z: me().pos.z + Math.cos(a) * r }; free(q); return q; };
  function hear() {
    const S = state(), g = S.gm, mine = P.gm;
    for (const [i, t] of S.ms || []) if (i > heardMs) { heardMs = i; setTimeout(() => { P.ms = [...P.ms, [++id, /안녕|하이|ㅎㅇ/.test(t) ? '안녕! 반가워' : pickOne(SAY)]].slice(-3); out(); }, 900); }
    if (!g || g.to !== BOT || (mine && mine.id !== g.id && g.st !== 'ask')) { if (mine) { P.gm = null; clearTimeout(busy); busy = 0; out(); } return; }
    if (!mine || mine.id !== g.id) return later(() => { const now = state().gm; if (now?.id === g.id) { secret = {}; P.gm = { id: g.id, to: my, k: g.k, st: 'on', r: 0, d: {} }; } }, 900);
    if (g.r > mine.r) { mine.r = g.r; mine.d = Object.fromEntries(Object.entries(mine.d).filter(([k]) => +k >= g.r - 1)); }
    const r = mine.r, his = g.d?.[r];
    if (mine.k === 'rps') {
      if (!mine.d[r]) later(() => { const v = secret[r] = pickOne(['r', 's', 'p']) + rid(); hash(v).then(h => { if (P.gm === mine && mine.r === r) { mine.d[r] = { h }; out(); hear(); } }); mine.d[r] = {}; }, 700 + Math.random() * 900);
      else if (mine.d[r].h && !mine.d[r].v && his?.h) { mine.d[r].v = secret[r]; out(); }
    } else {
      const a = mine.d[r] || [], b = Array.isArray(his) ? his : [], first = r % 2 === 1, over = (a.length && line5(new Set(a), a.at(-1))) || (b.length && line5(new Set(b), b.at(-1))) || a.length + b.length >= N * N;
      if (!over && (first ? a.length === b.length : a.length < b.length)) later(() => { mine.d[r] = [...(mine.d[r] || []), think(a, b)]; }, 600 + Math.random() * 700);
    }
  }
  let beat = 0; const timer = setInterval(() => { // 주변을 천천히 돌아다닙니다
    const moved = z !== zone(); if (moved) { z = zone(); Object.assign(p, near(), { v: 0 }); to = null; rest = 2; }
    const stop = still() || P.gm, dx = to ? to.x - p.x : 0, dz = to ? to.z - p.z : 0, d = Math.hypot(dx, dz), was = p.v;
    if (to && !stop && d > .12) { p.h = Math.atan2(dx, dz); const o = { x: p.x, z: p.z }; p.x += dx / d * Math.min(d, .15); p.z += dz / d * Math.min(d, .15); free(p); p.v = 1.2; if (Math.hypot(p.x - o.x, p.z - o.z) < .03) to = null; }
    else { p.v = 0; to = null; if (was || stop) p.h = Math.atan2(me().pos.x - p.x, me().pos.z - p.z); if (!stop && (rest -= .125) < 0) { rest = 2 + Math.random() * 4; if (Math.random() < .25) P.em = [++id, pickOne(['smile', 'wink', 'shy', 'wow'])]; else to = near(); } }
    if (moved || p.v || was || ++beat % 16 === 0) out();
  }, 125);
  z = zone(); Object.assign(p, near()); setTimeout(() => { P.ac = [++id, 'bow']; out(); }, 1200); out();
  return { hear, quit() { alive = false; clearInterval(timer); clearTimeout(busy); leave(); } };
}
