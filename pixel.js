// 점으로 찍은 그림(가위바위보 손, 물음표, 말풍선)과 컨페티
const O = '#4a2c34', S = '#ffd7b5', D = '#f0ac88', L = '#fff0dc', C = '#ff7f9c', K = '#d9577a', W = '#ffffff';
// [색, x, y, 너비, 높이]를 차례로 칠하고, 바깥 테두리는 저절로 두릅니다
const ART = {
  r: [[S, 5, 7, 14, 11], [S, 6, 6, 12, 1], [S, 7, 18, 10, 2], [L, 6, 7, 2, 1], [L, 10, 7, 2, 1], [L, 14, 7, 2, 1], [D, 5, 16, 14, 2], [D, 17, 9, 2, 8], [O, 9, 6, 1, 6], [O, 13, 6, 1, 6], [O, 17, 7, 1, 5], [O, 5, 12, 11, 1], [S, 4, 13, 11, 3], [L, 5, 13, 4, 1], [D, 5, 15, 10, 1], [O, 15, 12, 1, 3], [O, 5, 16, 10, 1], [C, 7, 20, 10, 3], [K, 7, 22, 10, 1], [W, 8, 20, 3, 1]],
  p: [[S, 6, 5, 3, 9], [S, 10, 3, 3, 11], [S, 14, 4, 3, 10], [S, 18, 7, 2, 7], [S, 6, 12, 14, 6], [S, 7, 18, 11, 2], [S, 3, 11, 3, 4], [S, 2, 10, 2, 3], [S, 5, 13, 2, 4], [L, 6, 5, 1, 5], [L, 10, 3, 1, 6], [L, 14, 4, 1, 6], [D, 8, 6, 1, 7], [D, 12, 4, 1, 9], [D, 16, 5, 1, 8], [D, 19, 8, 1, 9], [D, 8, 18, 10, 2], [D, 9, 14, 6, 1], [D, 8, 15, 1, 2], [C, 7, 20, 11, 3], [K, 7, 22, 11, 1], [W, 8, 20, 3, 1]],
  s: [[S, 4, 3, 3, 3], [S, 5, 5, 3, 3], [S, 6, 7, 3, 3], [S, 7, 9, 3, 3], [S, 16, 2, 3, 3], [S, 15, 4, 3, 4], [S, 14, 7, 3, 3], [S, 13, 9, 3, 3], [S, 6, 11, 13, 7], [S, 7, 18, 11, 2], [L, 4, 3, 1, 2], [L, 5, 5, 1, 2], [L, 6, 7, 1, 2], [L, 16, 2, 1, 2], [L, 15, 4, 1, 3], [L, 14, 7, 1, 2], [D, 17, 12, 2, 6], [D, 8, 18, 10, 2], [O, 12, 12, 7, 1], [O, 15, 13, 1, 4], [S, 5, 13, 8, 3], [L, 6, 13, 3, 1], [D, 6, 15, 7, 1], [O, 6, 12, 6, 1], [O, 13, 13, 1, 3], [O, 6, 16, 9, 1], [C, 7, 20, 11, 3], [K, 7, 22, 11, 1], [W, 8, 20, 3, 1]],
  q: [[C, 8, 5, 8, 3], [C, 6, 7, 4, 4], [C, 14, 7, 4, 5], [C, 12, 11, 5, 2], [C, 10, 12, 4, 4], [C, 10, 18, 4, 3], [W, 9, 5, 3, 1], [W, 7, 7, 1, 2], [K, 16, 8, 2, 4], [K, 12, 14, 2, 2], [K, 10, 20, 4, 1]],
  w: [[W, 3, 3, 18, 13], [W, 2, 5, 20, 9], [W, 6, 16, 5, 2], [W, 6, 18, 3, 2], ['#ffe3ea', 3, 14, 18, 2], [C, 6, 6, 6, 2], [C, 10, 8, 2, 2], [C, 8, 10, 3, 2], [C, 6, 11, 3, 2], [C, 14, 5, 2, 9], [C, 16, 8, 3, 2]],
};
const done = {};
export function pixel(k, cls = '') {
  if (!done[k]) { const n = 24, g = Array.from({ length: n }, () => Array(n).fill(null)); for (const [c, x, y, w, h] of ART[k]) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = c;
    const c = document.createElement('canvas'); c.width = c.height = n; const t = c.getContext('2d'); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = g[y][x] || ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b]?.[x + a]) ? O : null); if (v) { t.fillStyle = v; t.fillRect(x, y, 1, 1); } } done[k] = c.toDataURL(); }
  const i = new Image(); i.src = done[k]; i.alt = ''; i.className = 'px ' + cls; i.draggable = false; return i;
}
// 창 테두리에서 바깥으로 터져 나가는 컨페티
export function confetti(box) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = box.getBoundingClientRect(), c = document.createElement('canvas'), q = Math.min(2, devicePixelRatio), g = c.getContext('2d'); c.className = 'conf'; c.width = innerWidth * q; c.height = innerHeight * q; document.getElementById('social').append(c); g.scale(q, q);
  const col = ['#ff7f9c', '#ffd34e', '#8ecbc3', '#a9c8ff', '#cdbcff', '#ffffff'], P = []; const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let b = 0; b < 2; b++) for (let i = 0; i < 130; i++) { const side = Math.random() * (r.width * 2 + r.height * 2); let x, y; if (side < r.width) [x, y] = [r.left + side, r.top + 8]; else if (side < r.width * 2) [x, y] = [r.left + side - r.width, r.bottom - 8]; else if (side < r.width * 2 + r.height) [x, y] = [r.left + 8, r.top + side - r.width * 2]; else [x, y] = [r.right - 8, r.top + side - r.width * 2 - r.height]; const a = Math.atan2(y - cy, (x - cx) * 1.3) + (Math.random() - .5) * .9, v = 150 + Math.random() * 380; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, s: 7 + (Math.random() * 3 | 0) * 2, c: col[i % 6], f: Math.random() * 6, w: 5 + Math.random() * 9, t: -b * .45 }); }
  // 창 뒤에서 나오는 것처럼, 창 안쪽은 가립니다
  let last = performance.now(), all = 0; const step = n => { const dt = Math.min(.04, (n - last) / 1000); last = n; all += dt; g.clearRect(0, 0, innerWidth, innerHeight); for (const p of P) { if ((p.t += dt) < 0) continue; p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.2 * dt) + 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.x > r.left + 4 && p.x < r.right - 4 && p.y > r.top + 4 && p.y < r.bottom - 4) continue; g.globalAlpha = Math.min(1, Math.max(0, (3.1 - p.t) * 2)); g.fillStyle = p.c; const h = Math.max(1, Math.abs(Math.sin(p.f + p.t * p.w)) * p.s); g.fillRect(Math.round(p.x), Math.round(p.y - h / 2), p.s, h); } if (all < 3.6 && c.isConnected) requestAnimationFrame(step); else c.remove(); }; requestAnimationFrame(step);
}
