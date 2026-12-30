// 효과음: 파일 없이 그때그때 소리를 합성합니다
let ac = null, out = null, noise = null, vol = .7, rainOn = 0, rainBus = null, rainT = 0;
const R = Math.random, now = () => ac.currentTime;
export function volume(v) { if (v !== undefined) { vol = Math.min(1, Math.max(0, v)); if (out) out.gain.setTargetAtTime(vol * vol * 1.6, now(), .03); } return vol; }
export function build(ctx) { // 소리를 낼 준비. 시험할 때는 OfflineAudioContext를 넣습니다
  ac = ctx; out = ac.createGain(); out.gain.value = vol * vol * 1.6; const c = ac.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 5; out.connect(c).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
}
export function unlock() { // 브라우저는 화면을 한 번 누른 뒤에만 소리를 허락합니다
  const C = self.AudioContext || self.webkitAudioContext; if (!C) return; if (!ac) build(new C()); if (ac.state !== 'running') ac.resume().catch(() => {});
}
for (const n of ['pointerdown', 'keydown']) self.addEventListener?.(n, unlock, true);
self.document?.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
const ready = () => ac && ac.state !== 'suspended' && vol > 0;
function env(t, a, len, g, to = out) { const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + len); e.connect(to); return e; }
function tone(type, f, t, len, g, { to, a = .006, dest } = {}) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * .8); o.connect(env(t, a, len, g, dest)); o.start(t); o.stop(t + len + .02); return o; }
function hiss(t, len, g, type, f, q = 1, { to, a = .004, dest } = {}) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len); b.Q.value = q; s.connect(b).connect(env(t, a, len, g, dest)); s.start(t, R() * 1.8); s.stop(t + len + .02); }

const FX = {
  enter(t) { [1319, 1568, 1976, 2637].forEach((f, i) => { tone('sine', f, t + i * .075, .5, .085, { to: f * 1.012 }); tone('triangle', f * 2, t + i * .075, .22, .018); }); }, // 뾰로롱
  pow(t) { tone('square', 420, t, .07, .05, { to: 1500 }); tone('sine', 520, t, .1, .26, { to: 1750 }); tone('sine', 1700, t + .085, .11, .2, { to: 620 }); hiss(t, .05, .22, 'lowpass', 900); }, // 뿅
  win(t) { // 뿔피리 뿌우~ 하고 폭죽이 터집니다
    const horn = (at, len, f) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1150; b.Q.value = .8; const e = env(at, .03, len, .5); b.connect(e); for (const [k, g] of [[1, .5], [1.006, .5]]) { const o = ac.createOscillator(), m = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .72 * k, at); o.frequency.exponentialRampToValueAtTime(f * k, at + .11); o.frequency.setValueAtTime(f * k, at + len * .75); o.frequency.exponentialRampToValueAtTime(f * .8 * k, at + len); l.frequency.value = 27; lg.gain.value = f * .022; l.connect(lg).connect(o.frequency); m.gain.value = g; o.connect(m).connect(b); for (const x of [o, l]) { x.start(at); x.stop(at + len + .02); } } };
    horn(t, .2, 440); horn(t + .24, .75, 587); for (const [i, at] of [.05, .42, .78].entries()) { hiss(t + at, .09, .34 - i * .06, 'bandpass', 1500 + i * 500, .7); hiss(t + at + .02, .5, .05, 'highpass', 5200, .7); }
    [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone('triangle', f, t + .3 + i * .085, .42, .075)); for (let i = 0; i < 14; i++) tone('sine', 2400 + R() * 2600, t + .6 + R() * .8, .1, .022);
  },
  // 잔디는 '사각', 눈은 '뽀득'. 두 번에 나눠 밟히는 느낌으로 짧게 냅니다
  grass(t, g) { for (const [at, k] of [[0, 1], [.055, .7]]) { hiss(t + at, .045, .2 * g * k, 'bandpass', 3100 + R() * 900, 1.1, { to: 4600, a: .006 }); for (let i = 0; i < 3; i++) hiss(t + at + R() * .035, .012, .16 * g * k, 'highpass', 4200, .7, { a: .001 }); } hiss(t, .05, .14 * g, 'lowpass', 380); },
  snow(t, g) { const f = 520 + R() * 90; for (const [at, len, a, b, k] of [[0, .075, f, f * 1.5, 1], [.085, .06, f * 1.7, f * 1.15, .8]]) { hiss(t + at, len, 1.5 * g * k, 'bandpass', a, 9, { to: b, a: .008 }); hiss(t + at, len, .8 * g * k, 'bandpass', a * 2.1, 7, { to: b * 2.1, a: .008 }); for (let i = 0; i < 5; i++) hiss(t + at + i * len / 5 + R() * .006, .009, (.2 + R() * .16) * g * k, 'bandpass', 2000 + R() * 1800, 2, { a: .001 }); } hiss(t, .07, .16 * g, 'lowpass', 300); },
  wood(t, g) { tone('sine', 165 + R() * 20, t, .09, .3 * g, { to: 82, a: .003 }); hiss(t, .025, .11 * g, 'bandpass', 1300 + R() * 300, 1.5); }, // 톡톡
};
export function play(k, g = 1) { if (ready() && g > .03) FX[k](now() + .01, g); }
export const test = (k, t = .05) => FX[k](t, 1);

// 빗소리: 잔잔한 빗소리 위에 빗방울이 토독토독 부딪힙니다. 음정이 들리지 않게 모두 잡음을 짧게 끊어 만듭니다
export function drops(t, n, dest = rainBus || out) {
  for (let i = 0; i < n * 5; i++) hiss(t + R() * .25, .006 + R() * .008, .05 + R() * .07, 'bandpass', 2200 + R() * 3000, .7, { a: .001, dest }); // 멀리서 자잘하게
  for (let i = 0; i < n; i++) { let at = t + R() * .25; for (let k = R() < .55 ? 2 : 1; k--; at += .055 + R() * .06) { const g = .22 + R() * .3, f = 420 + R() * 760; hiss(at, .028 + R() * .018, g, 'bandpass', f, 1.3, { a: .0015, dest }); hiss(at, .007, g * .4, 'highpass', 2600, .5, { a: .001, dest }); } } // 가까이에서 토독
}
export function rain(level, inside) { // level 0이면 끕니다. 집 안에서는 창밖 소리처럼 작고 둔하게
  rainOn = level; if (!ac) return; if (!rainBus) { rainBus = ac.createGain(); rainBus.gain.value = 0; const f = rainBus.f = ac.createBiquadFilter(); f.type = 'lowpass'; rainBus.connect(f).connect(out); const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'lowpass'; b.frequency.value = 1500; b.Q.value = .2; g.gain.value = .016; s.connect(b).connect(g).connect(rainBus); s.start(); }
  rainBus.gain.setTargetAtTime(level * (inside ? .6 : 1), now(), .5); rainBus.f.frequency.setTargetAtTime(inside ? 900 : 9000, now(), .3);
}
setInterval(() => { if (rainOn && rainBus && ready()) { const t = now(); if (rainT < t + .3) { rainT = Math.max(rainT, t); drops(rainT, 1 + R() * 2.4 | 0); rainT += .25; } } }, 120);
