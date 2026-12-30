// 퍼피월드 음악: 직접 지은 짧은 곡 네 개를 그때그때 연주합니다. 영상이 없습니다
// 시계를 보고 연주할 자리를 정해서, 접속한 사람은 모두 같은 곡의 같은 부분을 듣습니다
import { context } from './sound.js';
const MAJ = [0, 2, 4, 5, 7, 9, 11], deg = (n, key) => key + 12 * Math.floor((n - 1) / 7) + MAJ[((n - 1) % 7 + 7) % 7], hz = m => 440 * 2 ** ((m - 69) / 12);
// 멜로디는 한 마디씩, 숫자는 음계의 몇 번째 음인지, 점은 쉼입니다. 화음은 1~6도
const A = (m, c) => m.split(' ').map((v, i) => [v, +c[i]]);
const make = (name, key, bpm, feel, a, ac, b, bc) => { const P = A(a, ac), Q = A(b, bc), bars = [...P, ...P, ...Q, ...P]; return { name, key, feel, bars, len: P[0][0].length, step: 30 / bpm, time: bars.length * P[0][0].length * 30 / bpm }; };
export const TUNES = [
  make('햇살 마당', 60, 92, 'pluck', '3.5.8.5. 7.5.2... 6.8.6.3. 4.6.5... 3.5.8.9. 7.5.6.7. 6.5.4.2. 1.......', '15641541', '4.6.8.6. 5.3.1... 2.4.6.4. 5...7... 3.5.7.5. 6...8... 6.5.4.2. 5.......', '41253645'),
  make('달빛 산책', 65, 70, 'soft', '5...3. 3.2.1. 2...4. 2..... 5...8. 6.5.3. 4.3.2. 1.....', '16251641', '6...8. 7...5. 5.3.5. 6..... 4.6.4. 2.5.7. 8..... ......', '45362511'),
  make('구름 버스', 67, 108, 'bounce', '1.3.5.3. 6.6.5.4. 3..1.3.5 2...5... 6.8.6.5. 4.6.5.4. 2.4.3.2. 5.......', '14156425', '8.6.4.6. 5.3.1.3. 2.4.6.4. 5.7.9... 7.5.3.5. 6.8.6.3. 4.6.8.6. 7...5...', '41253645'),
  make('비 오는 창가', 62, 76, 'soft', '6.5.3... 4.3.1... 3.5.8.5. 7.5.2... 6.8.9.8. 6...4... 5.3.2.3. 2.......', '64156415', '4.6.8... 7.5.2... 5.7.5.3. 6....... 4.5.6.8. 7.6.5.2. 1.2.3.5. 3.......', '45362511'),
];
const TOTAL = TUNES.reduce((s, t) => s + t.time + 2, 0);
export const where = (sec = Date.now() / 1000) => { let p = sec % TOTAL; for (let i = 0; i < TUNES.length; i++) { const L = TUNES[i].time + 2; if (p < L) return { i, p }; p -= L; } return { i: 0, p: 0 }; };
function note(ac, out, f, t, len, g, kind) { // 오르골, 통기타 같은 뜯는 소리, 낮은 소리, 배경
  const e = ac.createGain(), up = kind === 'pad' ? len * .35 : kind === 'bass' ? .02 : .005; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + up); if (kind === 'pad') e.gain.linearRampToValueAtTime(0, t + len); else e.gain.exponentialRampToValueAtTime(.0001, t + len); e.connect(out);
  for (const [k, v, w] of { box: [[1, 1, 'sine'], [3, .16, 'sine'], [5.4, .05, 'sine']], pluck: [[1, 1, 'triangle'], [2, .22, 'sine']], bass: [[1, 1, 'sine'], [2, .18, 'sine']], pad: [[1, .6, 'triangle'], [1.004, .5, 'sine']] }[kind]) { const o = ac.createOscillator(), h = ac.createGain(); o.type = w; o.frequency.value = f * k; h.gain.setValueAtTime(v, t); if (k > 2) h.gain.exponentialRampToValueAtTime(.0005, t + Math.min(len, .35)); o.connect(h).connect(e); o.start(t); o.stop(t + len + .03); }
}
export function playStep(ac, out, T, n, t) { // n번째 반박
  const L = T.len, bar = Math.floor(n / L), s = n % L, [mel, c] = T.bars[bar], st = T.step, c0 = mel[s], third = bar >= 24; if (/\d/.test(c0)) { let k = 1; while (mel[s + k] === '.') k++; const f = hz(deg(+c0, T.key + 12)); note(ac, out, f, t, Math.min(2.2, .55 + k * st), .17, 'box'); if (third && s % 4 === 0) note(ac, out, hz(deg(+c0 - 2, T.key + 12)), t + .012, .9, .06, 'box'); }
  const ch = [c, c + 2, c + 4], low = T.key - (c > 4 ? 24 : 12); if (s === 0) { note(ac, out, hz(deg(c, low)), t, st * L * .55, .2, 'bass'); if (T.feel === 'soft' || bar >= 16) for (const d of ch) note(ac, out, hz(deg(d, T.key)), t, st * L * 1.05, .028, 'pad'); }
  if (L === 8 && s === 4 && T.feel !== 'soft') note(ac, out, hz(deg(c + 4, low)), t, st * 3, .13, 'bass');
  if (T.feel === 'pluck' && s) note(ac, out, hz(deg([c, c + 4, c + 2, c + 4, c + 7, c + 4, c + 2, c + 4][s], T.key)), t, .5, .045, 'pluck');
  if (T.feel === 'bounce' && s % 2) for (const d of ch) note(ac, out, hz(deg(d, T.key)), t, .16, .042, 'pluck');
  if (T.feel === 'soft' && s % 2 === 0 && s) note(ac, out, hz(deg(ch[s / 2 % 3], T.key)), t, .8, .05, 'pluck');
}
export function makeTune({ volume, tell }) {
  let on = false, muted = false, vol = volume, bus = null, upto = 0, now = -1; const level = () => on && !muted ? vol * 1.35 : 0, set = () => { const ac = context(); if (bus && ac) bus.gain.setTargetAtTime(level(), ac.currentTime, .12); };
  setInterval(() => {
    const w = where(); if (w.i !== now) { now = w.i; if (on) tell(); } const ac = context(); if (!on || !ac || ac.state !== 'running') { upto = 0; return; }
    if (!bus) { bus = ac.createGain(); bus.gain.value = 0; const c = ac.createDynamicsCompressor(), d = ac.createDelay(1), f = ac.createGain(), q = ac.createBiquadFilter(); c.threshold.value = -14; c.ratio.value = 4; d.delayTime.value = .27; f.gain.value = .2; q.type = 'lowpass'; q.frequency.value = 2200; bus.connect(c).connect(ac.destination); bus.connect(d); d.connect(q).connect(f); f.connect(d); f.connect(c); set(); }
    const real = Date.now() / 1000; if (upto < real) upto = real + .02; const end = real + .7; while (upto < end) { const { i, p } = where(upto), T = TUNES[i], n = Math.ceil(p / T.step - 1e-6), at = upto - p + n * T.step; if (at >= end) break; if (n < T.bars.length * T.len) playStep(ac, bus, T, n, ac.currentTime + Math.max(.01, at - real)); upto = at + .001; }
  }, 200);
  return { start() { if (!on) { on = true; set(); tell(); } }, stop() { if (on) { on = false; set(); tell(); } }, mute(v) { muted = v; set(); }, volume(v) { vol = v; set(); }, get on() { return on; }, get name() { return TUNES[where().i].name; } };
}
