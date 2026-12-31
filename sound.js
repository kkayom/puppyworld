// 효과음: 파일 없이 그때그때 소리를 합성합니다
let ac = null, out = null, noise = null, vol = .7, rainOn = 0, rainBus = null, rainT = 0;
const R = Math.random, now = () => ac.currentTime;
export function volume(v) { if (v !== undefined) { vol = Math.min(1, Math.max(0, v)); if (out) out.gain.setTargetAtTime(vol * vol * 1.6, now(), .03); } return vol; }
export function build(ctx) { // 소리를 낼 준비. 시험할 때는 OfflineAudioContext를 넣습니다
  ac = ctx; out = ac.createGain(); out.gain.value = vol * vol * 1.6; const c = ac.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 5; out.connect(c).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
}
// 아이폰은 다른 소리(유튜브)가 시작되면 효과음을 끊습니다. 끊긴 것을 알아채면 다시 켜고, 유튜브를 듣는 동안은 함께 섞이는 소리로 바꿉니다
let mixed = false; const wake = () => { if (ac && !document.hidden && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); };
export function mix(v) { v = !!v; if (v) for (const t of [200, 1000, 2500]) setTimeout(wake, t); if (v === mixed) return; mixed = v; try { if (navigator.audioSession) navigator.audioSession.type = v ? 'ambient' : 'auto'; } catch {} setTimeout(wake, 50); }
export function unlock() { // 브라우저는 화면을 한 번 누른 뒤에만 소리를 허락합니다
  const C = self.AudioContext || self.webkitAudioContext; if (!C) return; if (!ac) { build(new C()); ac.onstatechange = () => { if (ac.state !== 'running') setTimeout(wake, 300); }; setInterval(wake, 3000); } if (ac.state !== 'running') ac.resume().catch(() => {});
}
for (const n of ['pointerdown', 'touchend', 'click', 'keydown']) self.addEventListener?.(n, unlock, true);
self.document?.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
export const context = () => ac;
const ready = () => ac && ac.state === 'running' && vol > 0;
function env(t, a, len, g, to = out) { const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + len); e.connect(to); return e; }
function tone(type, f, t, len, g, { to, a = .006, dest } = {}) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * .8); o.connect(env(t, a, len, g, dest)); o.start(t); o.stop(t + len + .02); return o; }
function hiss(t, len, g, type, f, q = 1, { to, a = .004, dest } = {}) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len); b.Q.value = q; s.connect(b).connect(env(t, a, len, g, dest)); s.start(t, R() * 1.8); s.stop(t + len + .02); }

// 천천히 커졌다 작아지는 잡음. up은 가장 커지는 때(0~1), rub은 1초에 몇 번 걸리며 비벼지는지
function swell(t, len, g, type, f, q, { to = f, up = .4, rub, dest = out } = {}) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(), n = 24, c = new Float32Array(n + 1); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(to, t + len); b.Q.value = q; for (let i = 0; i <= n; i++) { const x = i / n; c[i] = g * Math.sin(Math.PI * (x < up ? x / up / 2 : .5 + (x - up) / (1 - up) / 2)) ** 1.5 || 0; } e.gain.value = 0; e.gain.setValueCurveAtTime(c, t, len); let o = s.connect(b);
  if (rub) { const m = ac.createGain(), l = ac.createOscillator(), d = ac.createGain(); m.gain.value = .5; l.type = 'triangle'; l.frequency.setValueAtTime(rub * 1.25, t); l.frequency.linearRampToValueAtTime(rub * .8, t + len); d.gain.value = .48; l.connect(d).connect(m.gain); o = o.connect(m); l.start(t); l.stop(t + len + .02); }
  o.connect(e).connect(dest); s.start(t, R() * 1.6); s.stop(t + len + .02);
}
const FX = {
  enter(t) { [1319, 1568, 1976, 2637].forEach((f, i) => { tone('sine', f, t + i * .075, .5, .085, { to: f * 1.012 }); tone('triangle', f * 2, t + i * .075, .22, .018); }); }, // 뾰로롱
  pow(t, g = 1, n = 1) { const k = n === 3 ? 1.35 : 1, f = [1, 1.12, .9][n - 1] || 1; hiss(t, .03, .9 * g * k, 'bandpass', 1900, .6, { a: .001 }); hiss(t, .09, .7 * g * k, 'lowpass', 1100, .8, { to: 260, a: .001 }); tone('sine', 230 * f, t, .15 * k, .7 * g * k, { to: 58, a: .002 }); // 팍: 짧고 묵직한 타격
    tone('square', 420 * f, t + .03, .07, .035 * g, { to: 1500 * f }); tone('sine', 520 * f, t + .03, .1, .2 * g, { to: 1750 * f }); tone('sine', 1700 * f, t + .115, .11 * k, .15 * g, { to: 620 * f }); }, // 뿅
  win(t) { // 뿔피리 뿌우~ 하고 폭죽이 터집니다
    const horn = (at, len, f) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1150; b.Q.value = .8; const e = env(at, .03, len, .5); b.connect(e); for (const [k, g] of [[1, .5], [1.006, .5]]) { const o = ac.createOscillator(), m = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .72 * k, at); o.frequency.exponentialRampToValueAtTime(f * k, at + .11); o.frequency.setValueAtTime(f * k, at + len * .75); o.frequency.exponentialRampToValueAtTime(f * .8 * k, at + len); l.frequency.value = 27; lg.gain.value = f * .022; l.connect(lg).connect(o.frequency); m.gain.value = g; o.connect(m).connect(b); for (const x of [o, l]) { x.start(at); x.stop(at + len + .02); } } };
    horn(t, .2, 440); horn(t + .24, .75, 587); for (const [i, at] of [.05, .42, .78].entries()) { hiss(t + at, .09, .34 - i * .06, 'bandpass', 1500 + i * 500, .7); hiss(t + at + .02, .5, .05, 'highpass', 5200, .7); }
    [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone('triangle', f, t + .3 + i * .085, .42, .075)); for (let i = 0; i < 14; i++) tone('sine', 2400 + R() * 2600, t + .6 + R() * .8, .1, .022);
  },
  // 잔디는 풀이 무성한 곳을 헤치는 '스스슥', 눈은 다져지며 '뽀드득'. 딱딱한 소리가 나지 않게 모두 부드럽게 시작합니다
  grass(t, g) { swell(t, .3, .1 * g, 'bandpass', 2300 + R() * 500, .6, { to: 4300 + R() * 700, up: .35 }); swell(t + .09, .24, .07 * g, 'bandpass', 5200, .7, { to: 3400, up: .4 }); for (let i = 0; i < 11; i++) { const len = .035 + R() * .05; swell(t + .01 + R() * .23, len, (.05 + R() * .09) * g, 'bandpass', 2600 + R() * 4200, 1.6, { to: 2400 + R() * 4600, up: .4 }); } },
  snow(t, g) { const f = 620 + R() * 120; for (const [at, len, a, b, k, r] of [[0, .11, f, f * 1.5, .8, 74], [.105, .19, f * 1.75, f * 1.2, 1, 52]]) { swell(t + at, len, 1.05 * g * k, 'bandpass', a, 5, { to: b, up: .3, rub: r + R() * 14 }); swell(t + at, len, .62 * g * k, 'bandpass', a * 2.3, 4, { to: b * 2.4, up: .35, rub: r * 1.5 }); swell(t + at, len, .1 * g * k, 'bandpass', 4200, .7, { up: .4, rub: r }); } },
  kiss(t, g) { swell(t, .07, .5 * g, 'bandpass', 1500, 3, { to: 3200, up: .7 }); tone('sine', 900, t + .06, .09, .16 * g, { to: 1700 }); [1175, 1480, 1760].forEach((f, i) => tone('sine', f, t + .16 + i * .09, .28, .05 * g, { to: f * 1.02 })); }, // 쪽, 하고 하트가 나갑니다
  heart(t, g) { [1568, 2093, 2637].forEach((f, i) => { tone('sine', f, t + i * .06, .34, .08 * g); tone('triangle', f, t + i * .06, .12, .02 * g); }); },
  pop(t, g) { const k = .94 + R() * .14; tone('sine', 420 * k, t, .075, .34 * g, { to: 1350 * k, a: .003 }); tone('sine', 840 * k, t + .004, .04, .07 * g, { to: 2300 * k, a: .003 }); hiss(t, .012, .1 * g, 'bandpass', 1500 * k, 1.4, { a: .002 }); }, // 뾱 (버튼)
  click(t, g) { hiss(t, .012, .3 * g, 'bandpass', 2400, 1.2, { a: .001 }); hiss(t + .05, .016, .22 * g, 'bandpass', 1500, 1.2, { a: .001 }); }, // 딸깍 (전등 스위치)
  wood(t, g) { tone('sine', 165 + R() * 20, t, .09, .3 * g, { to: 82, a: .003 }); hiss(t, .025, .11 * g, 'bandpass', 1300 + R() * 300, 1.5); }, // 톡톡
};
export function play(k, g = 1, n) { if (ready() && g > .03) FX[k](now() + .01, g, n); }
export const test = (k, t = .05) => FX[k](t, 1);

// 빗소리: 들릴 듯 말 듯 톡.. 토톡.. 톡. 음정이 들리지 않게 잡음을 짧게 끊어 만듭니다
export function drops(t, n, dest = rainBus || out) { let at = t; for (; n--; at += .075 + R() * .07) { const f = 650 + R() * 650, g = .26 + R() * .26; hiss(at, .035 + R() * .02, g, 'bandpass', f, 1.6, { to: f * .7, a: .003, dest }); hiss(at, .012, g * .22, 'bandpass', 2600 + R() * 900, .8, { a: .002, dest }); } }
export function rain(level, inside) { // level 0이면 끕니다. 집 안에서는 창밖 소리처럼 작고 둔하게
  rainOn = level; if (!ac) return; if (!rainBus) { rainBus = ac.createGain(); rainBus.gain.value = 0; const f = rainBus.f = ac.createBiquadFilter(); f.type = 'lowpass'; rainBus.connect(f).connect(out); const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'lowpass'; b.frequency.value = 1500; b.Q.value = .2; g.gain.value = .024; s.connect(b).connect(g).connect(rainBus); s.start(); }
  rainBus.gain.setTargetAtTime(level * (inside ? .6 : 1), now(), .5); rainBus.f.frequency.setTargetAtTime(inside ? 900 : 9000, now(), .3);
}
setInterval(() => { if (rainOn && rainBus && ready()) { const t = now(); if (rainT < t - 1) rainT = t; while (rainT < t + .3) { drops(rainT, R() < .14 ? 2 : 1); rainT += .45 + R() * 1.7; } } }, 120);
