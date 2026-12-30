// 테스트 친구: 서버장 화면에만 나오는 가짜 손님입니다. 진짜 손님과 같은 방식으로 상태를 주고받아 미니게임을 혼자 시험할 수 있습니다
import { hash, rid } from './social.js';
import { board, suggest, loadWords, LIMIT } from './word.js';
export const BOT = 'test-friend';
const pickOne = l => l[Math.random() * l.length | 0], SAY = ['안녕! 나는 테스트 친구야', '나를 눌러서 게임하자!', '여기 마당 예쁘다', '끝말잇기 할래?', '좋아 좋아', '응응!'];
export function makeBot({ send, leave, my, me, zone, free, still, state }) {
  const P = { n: '테스트', k: { g: 'm' }, ms: [], ac: [0, ''], em: [0, ''], t0: Date.now(), rec: [0, 0, 0], no: [], gm: null }, p = { x: 0, z: 0, h: 0, v: 0 }; let to = null, rest = 1, id = 0, busy = 0, alive = true, heardMs = Math.max(0, ...(state().ms || []).map(m => m[0])), z = '', secret = {};
  const out = () => { if (alive) send({ ...P, z, p: [p.x, p.z, p.h, p.v] }); }, later = (f, ms) => { if (busy) return; busy = setTimeout(() => { busy = 0; if (alive) { f(); out(); hear(); } }, ms); };
  const near = () => { const a = Math.random() * 6.283, r = .8 + Math.random() * .45, q = { x: me().pos.x + Math.sin(a) * r, z: me().pos.z + Math.cos(a) * r }; free(q); return q; };
  function hear() {
    const S = state(), g = S.gm, mine = P.gm;
    for (const [i, t] of S.ms || []) if (i > heardMs) { heardMs = i; if (!(P.gm?.k === 'word')) setTimeout(() => { P.ms = [...P.ms, [++id, /안녕|하이|ㅎㅇ/.test(t) ? '안녕! 반가워' : pickOne(SAY)]].slice(-3); out(); }, 900); }
    if (!g || g.to !== BOT || (mine && mine.id !== g.id && g.st !== 'ask')) { if (mine) { P.gm = null; clearTimeout(busy); busy = 0; out(); } return; }
    if (!mine || mine.id !== g.id) return later(() => { const now = state().gm; if (now?.id === g.id) { secret = {}; P.gm = { id: g.id, to: my, k: g.k, st: 'on', r: 0, d: {}, f: 0 }; if (g.k === 'word') loadWords(); } }, 900);
    if (mine.k === 'word') { // 자주 쓰는 말로 잇고, 가끔은 못 이어서 집니다
      const s = board(g, mine); if (s.lose >= 0 || s.turn !== 1) return; const w = s.used.length > 5 && Math.random() < .12 ? null : suggest(s.used);
      return later(() => { if (!w) { mine.d.x = 1; return; } mine.d.w = [...(mine.d.w || []), w]; P.ms = [...P.ms, [++id, w]].slice(-3); }, w ? 1400 + Math.random() * 2600 : LIMIT * 1000);
    }
    if (g.r > mine.r) { mine.r = g.r; mine.d = Object.fromEntries(Object.entries(mine.d).filter(([k]) => +k >= g.r - 1)); }
    const r = mine.r, his = g.d?.[r];
    if (!mine.d[r]) later(() => { const v = secret[r] = pickOne(['r', 's', 'p']) + rid(); hash(v).then(h => { if (P.gm === mine && mine.r === r) { mine.d[r] = { h }; out(); hear(); } }); mine.d[r] = {}; }, 700 + Math.random() * 900);
    else if (mine.d[r].h && !mine.d[r].v && his?.h) { mine.d[r].v = secret[r]; out(); }
  }
  let beat = 0; const timer = setInterval(() => { // 주변을 천천히 돌아다닙니다
    const moved = z !== zone(); if (moved) { z = zone(); Object.assign(p, near(), { v: 0 }); to = null; rest = 2; }
    const stop = still() || P.gm?.k === 'rps', dx = to ? to.x - p.x : 0, dz = to ? to.z - p.z : 0, d = Math.hypot(dx, dz), was = p.v;
    if (to && !stop && d > .12) { p.h = Math.atan2(dx, dz); const o = { x: p.x, z: p.z }; p.x += dx / d * Math.min(d, .15); p.z += dz / d * Math.min(d, .15); free(p); p.v = 1.2; if (Math.hypot(p.x - o.x, p.z - o.z) < .03) to = null; }
    else { p.v = 0; to = null; if (was || stop) p.h = Math.atan2(me().pos.x - p.x, me().pos.z - p.z); if (!stop && (rest -= .125) < 0) { rest = 2 + Math.random() * 4; if (Math.random() < .25) P.em = [++id, pickOne(['smile', 'wink', 'shy', 'wow'])]; else to = near(); } }
    if (moved || p.v || was || ++beat % 16 === 0) out();
  }, 125);
  z = zone(); Object.assign(p, near()); setTimeout(() => { P.ac = [++id, 'bow']; out(); }, 1200); out();
  return { hear, quit() { alive = false; clearInterval(timer); clearTimeout(busy); leave(); } };
}
