// 퍼피월드 음악: 직접 지은 짧은 곡 네 개를 그때그때 연주합니다. 영상이 없습니다
// 시계를 보고 연주할 자리를 정해서, 접속한 사람은 모두 같은 곡의 같은 부분을 듣습니다
import { context } from './sound.js';
const MAJ = [0, 2, 4, 5, 7, 9, 11], deg = (n, key) => key + 12 * Math.floor((n - 1) / 7) + MAJ[((n - 1) % 7 + 7) % 7], hz = m => 440 * 2 ** ((m - 69) / 12);
// 멜로디는 한 마디씩, 숫자는 음계의 몇 번째 음인지, 점은 쉼입니다. 화음은 1~6도
const A = (m, c) => m.split(' ').map((v, i) => [v, +c[i]]);
const make = (name, key, bpm, feel, a, ac, b, bc) => { const P = A(a, ac), Q = A(b, bc), bars = [...P, ...P, ...Q, ...P]; return { name, key, feel, bars, len: P[0][0].length, step: 30 / bpm, time: bars.length * P[0][0].length * 30 / bpm }; };
// 나른하지만 졸리지는 않게: 따뜻한 7화음에 보사노바와 살짝 흔들리는 박자를 얹습니다
export const TUNES = [
  make('창가의 오후', 60, 104, 'bossa', '3..5..8. 7..5.2.. 6..8.6.3 4..6.5.. 3..5..8. 9..7.6.7 6.5.4.2. 1.......', '15641541', '4..6.8.6 5..3.1.. 2..4.6.4 5..7.... 3..5.7.5 6..8.... 6.5.4..2 5.......', '41253625'),
  make('고양이 낮잠 옆에서', 53, 96, 'swing', '5..6.8.6 5.3..... 6..5.3.5 2....... 5..6.8.9 8.6..... 4.6.5.3. 1.......', '16251641', '6..8.9.8 7.5..... 5..7.8.7 6....... 4..6.8.6 5.3..... 2.4.6.7. 5.......', '45364625'),
  make('골목 자전거', 55, 112, 'bossa', '1.3.5..3 6..5.4.. 3..1.3.5 2...5... 6.8..6.5 4..6.5.. 2.4.3..2 5.......', '14156425', '8..6.4.6 5..3.1.3 2.4..6.4 5.7.9... 7..5.3.5 6..8.6.. 4.6..8.6 7...5...', '41253645'),
  make('햇볕 말린 이불', 62, 100, 'swing', '3.2.3.5. 6..5.... 4.3.4.6. 5....... 8..7.6.5 6..3.... 4.3.2.7. 5.......', '16251625', '6.5.6.8. 9..8.... 7.5.3.5. 6....... 4.5.6.8. 7..5.... 6.5.4.2. 3.......', '45364551'),
];
const TOTAL = TUNES.reduce((s, t) => s + t.time + 2, 0);
export const where = (sec = Date.now() / 1000) => { let p = sec % TOTAL; for (let i = 0; i < TUNES.length; i++) { const L = TUNES[i].time + 2; if (p < L) return { i, p }; p -= L; } return { i: 0, p: 0 }; };
const hiss = new WeakMap(), fit = (m, lo) => { while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; };
function note(ac, out, f, t, len, g, kind) { // ep 따뜻한 전자피아노, gtr 나일론 기타, bass 콘트라베이스
  const e = ac.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + (kind === 'bass' ? .014 : .007)); e.gain.exponentialRampToValueAtTime(g * (kind === 'ep' ? .42 : .3), t + len * .4); e.gain.exponentialRampToValueAtTime(.0001, t + len); e.connect(out);
  for (const [k, v, w, d] of { ep: [[1, 1, 'sine', 0], [2, .2, 'sine', .7], [4, .07, 'sine', .16]], gtr: [[1, .85, 'triangle', 0], [2, .3, 'sine', .22], [3, .12, 'sine', .1]], bass: [[1, 1, 'sine', 0], [2, .35, 'triangle', .16]] }[kind]) { const o = ac.createOscillator(), h = ac.createGain(); o.type = w; o.frequency.value = f * k; h.gain.setValueAtTime(v, t); if (d) h.gain.exponentialRampToValueAtTime(.0006, t + Math.min(len, d)); o.connect(h).connect(e); o.start(t); o.stop(t + len + .03); }
}
function brush(ac, out, t, len, g, f, q = .8) { // 셰이커, 브러시, 림
  let b = hiss.get(ac); if (!b) { b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; hiss.set(ac, b); }
  const s = ac.createBufferSource(), F = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = b; F.type = 'bandpass'; F.frequency.value = f; F.Q.value = q; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + len * .25); e.gain.linearRampToValueAtTime(0, t + len); s.connect(F).connect(e).connect(out); s.start(t, Math.random() * .8); s.stop(t + len + .02);
}
export function playStep(ac, out, T, n, t0) { // n번째 반박
  const L = T.len, bar = Math.floor(n / L), s = n % L, [mel, c] = T.bars[bar], st = T.step, part = bar >> 3, sw = T.feel === 'swing', t = t0 + (s % 2 ? st * (sw ? .2 : .04) : 0), v = mel[s];
  if (/\d/.test(v)) { let k = 1; while (mel[s + k] === '.') k++; const m = deg(+v, T.key + 12); note(ac, out, hz(m), t, Math.min(1.7, .4 + k * st), s % 4 ? .13 : .155, part === 1 ? 'gtr' : 'ep'); if (part === 3 && s % 4 === 0) note(ac, out, hz(deg(+v - 2, T.key + 12)), t + .015, .9, .05, 'ep'); }
  const root = fit(deg(c, T.key), 36), fifth = fit(deg(c + 4, T.key), 38), ch = [c + 2, c + 4, c + 6].map(d => fit(deg(d, T.key), 53)), odd = bar % 2, quiet = part === 2 && bar % 8 < 4;
  if (s === 0) note(ac, out, hz(root), t, st * 3.2, .22, 'bass'); if (s === 4) note(ac, out, hz(fifth), t, st * 2.6, .17, 'bass'); if (s === 7 && odd) note(ac, out, hz(fifth), t, st * .9, .1, 'bass'); if (sw && s === 3) note(ac, out, hz(root), t, st, .09, 'bass');
  if ((sw ? odd ? [1, 4, 7] : [2, 5] : odd ? [1, 4, 6] : [0, 3, 6]).includes(s)) ch.forEach((m, i) => note(ac, out, hz(m), t + i * .011, s % 2 ? st * 1.3 : st * 2, .048, sw ? 'ep' : 'gtr'));
  brush(ac, out, t, .05 + (s % 2 ? 0 : .02), (s % 4 === 2 ? .03 : s % 2 ? .012 : .018) * (quiet ? .6 : 1), 6800);
  if (quiet) return; if (sw ? s === 2 || s === 6 : (odd ? [2, 5] : [0, 3, 6]).includes(s)) sw ? brush(ac, out, t, .11, .036, 2600, .6) : brush(ac, out, t, .022, .05, 1750, 4);
  if (s === 0 || s === 4 && sw || s === 3 && !sw) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(48, t + .09); e.gain.setValueAtTime(s ? .07 : .12, t); e.gain.exponentialRampToValueAtTime(.0001, t + .15); o.connect(e).connect(out); o.start(t); o.stop(t + .17); }
}
export function makeTune({ volume, tell }) {
  let on = false, muted = false, vol = volume, bus = null, upto = 0, now = -1; const level = () => on && !muted ? vol * 1.35 : 0, set = () => { const ac = context(); if (bus && ac) bus.gain.setTargetAtTime(level(), ac.currentTime, .12); };
  setInterval(() => {
    const w = where(); if (w.i !== now) { now = w.i; if (on) tell(); } const ac = context(); if (!on || !ac || ac.state !== 'running') { upto = 0; return; }
    if (!bus) { bus = ac.createGain(); bus.gain.value = 0; const c = ac.createDynamicsCompressor(), d = ac.createDelay(1), f = ac.createGain(), q = ac.createBiquadFilter(); c.threshold.value = -14; c.ratio.value = 4; d.delayTime.value = .27; f.gain.value = .13; q.type = 'lowpass'; q.frequency.value = 2200; bus.connect(c).connect(ac.destination); bus.connect(d); d.connect(q).connect(f); f.connect(d); f.connect(c); set(); }
    const real = Date.now() / 1000; if (upto < real) upto = real + .02; const end = real + .7; while (upto < end) { const { i, p } = where(upto), T = TUNES[i], n = Math.ceil(p / T.step - 1e-6), at = upto - p + n * T.step; if (at >= end) break; if (n < T.bars.length * T.len) playStep(ac, bus, T, n, ac.currentTime + Math.max(.01, at - real)); upto = at + .001; }
  }, 200);
  return { start() { if (!on) { on = true; set(); tell(); } }, stop() { if (on) { on = false; set(); tell(); } }, mute(v) { muted = v; set(); }, volume(v) { vol = v; set(); }, get on() { return on; }, get name() { return TUNES[where().i].name; } };
}
