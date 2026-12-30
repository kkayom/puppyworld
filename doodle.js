// 방명록 그림: 작은 점그림을 그리고, 사진처럼 봅니다
export const W = 120, H = 90, OK = /^[ab][\w-]{1,7300}$/;
export const INKS = [['#ffffff', '지우개'], ['#2f2630', '검정'], ['#8d8794', '회색'], ['#8a5231', '갈색'], ['#ffd7b5', '살구'], ['#ef4b5f', '빨강'], ['#ff9fb8', '분홍'], ['#ff9a3d', '주황'], ['#ffd34e', '노랑'], ['#a5dc6b', '연두'], ['#3f9a55', '초록'], ['#8fd6ff', '하늘'], ['#3f7fe0', '파랑'], ['#2f3f78', '남색'], ['#9a74dd', '보라'], ['#d9c4ff', '연보라']];
const N = W * H, RGB = INKS.map(([c]) => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)));
const b64 = u => { let s = ''; for (const v of u) s += String.fromCharCode(v); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
// 같은 색이 이어지면 줄여 적고(a), 그게 더 길면 그대로 적습니다(b)
export function pack(d) { const r = []; for (let i = 0; i < N;) { let n = 1; while (n < 16 && d[i + n] === d[i] && i + n < N) n++; r.push((n - 1) << 4 | d[i]); i += n; } if (r.length < N / 2) return 'a' + b64(r); const q = new Uint8Array(N / 2); for (let i = 0; i < N; i++) q[i >> 1] |= d[i] << (i % 2 * 4); return 'b' + b64(q); }
export function unpack(s) { const d = new Uint8Array(N); try { const u = atob(s.slice(1).replace(/-/g, '+').replace(/_/g, '/')); let k = 0; for (let i = 0; i < u.length && k < N; i++) { const v = u.charCodeAt(i); if (s[0] === 'a') for (let n = (v >> 4) + 1; n-- && k < N;) d[k++] = v & 15; else { d[k++] = v & 15; if (k < N) d[k++] = v >> 4; } } } catch {} return d; }
const paint = (c, d) => { const g = c.getContext('2d'), m = g.createImageData(W, H); for (let i = 0; i < N; i++) { const [r, q, b] = RGB[d[i]]; m.data.set([r, q, b, 255], i * 4); } g.putImageData(m, 0, 0); };
const urls = new Map();
export function picture(s) { if (!urls.has(s)) { if (urls.size > 200) urls.clear(); const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c, unpack(s)); urls.set(s, c.toDataURL()); } const i = new Image(W, H); i.src = urls.get(s); i.alt = '방명록 그림'; i.draggable = false; i.className = 'dood'; return i; }

let draft = null; // 그리다 닫아도 이어서 그릴 수 있습니다
export function makePad({ el, btn, svg, toast, send, close }) {
  const d = draft || (draft = new Uint8Array(N)), pad = el('div'), hd = el('header'), c = el('canvas'), paper = el('div', 'paper'), cols = el('div', 'inks'), tools = el('div', 'tls'), past = []; pad.id = 'pad'; c.width = W; c.height = H; c.setAttribute('aria-label', '그림판'); let ink = 1, size = 2, fill = false, on = null, last = null;
  const show = () => paint(c, d), keep = () => { past.push(d.slice()); if (past.length > 30) past.shift(); }, dot = (x, y) => { const r = [.6, 1.6, 3.4, 6.5][size - 1]; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (i >= 0 && j >= 0 && i < W && j < H && (i - x) ** 2 + (j - y) ** 2 <= r * r) d[j * W + i] = ink; };
  const at = e => { const r = c.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)]; };
  const pour = (x, y) => { const k = y * W + x, was = d[k]; if (was === ink || !(x >= 0 && y >= 0 && x < W && y < H)) return; const q = [k]; d[k] = ink; while (q.length) { const p = q.pop(), i = p % W; for (const [n, ok] of [[p - 1, i > 0], [p + 1, i < W - 1], [p - W, p >= W], [p + W, p < N - W]]) if (ok && d[n] === was) { d[n] = ink; q.push(n); } } };
  c.addEventListener('pointerdown', e => { if (on !== null || e.button) return; e.preventDefault(); keep(); const p = at(e); if (fill) { pour(...p); return show(); } on = e.pointerId; c.setPointerCapture(on); last = p; dot(...p); show(); });
  c.addEventListener('pointermove', e => { if (e.pointerId !== on) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(q), n = Math.max(1, Math.abs(p[0] - last[0]), Math.abs(p[1] - last[1])); for (let i = 1; i <= n; i++) dot(Math.round(last[0] + (p[0] - last[0]) * i / n), Math.round(last[1] + (p[1] - last[1]) * i / n)); last = p; } show(); });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { if (e.pointerId === on) on = null; });
  const go = btn('go', '남기기', async () => { if (!d.some(v => v)) return toast('그림을 먼저 그려주세요'); go.disabled = true; const s = pack(d); draft = null; await send(s); });
  hd.append(btn('', '취소', close), el('b', '', '그림 그리기'), go);
  const mark = () => { [...cols.children].forEach((b, i) => { b.classList.toggle('on', i === ink); b.setAttribute('aria-pressed', i === ink); }); sizes.forEach((b, i) => b.classList.toggle('on', !fill && i + 1 === size)); bucket.classList.toggle('on', fill); };
  INKS.forEach(([v, n], i) => { const b = btn('', null, () => { ink = i; mark(); }); b.style.background = v; b.setAttribute('aria-label', n); if (!i) b.append(svg('<path d="M4 15l8-9 7 6-7 8H8z M9 10l7 6"/>')); cols.append(b); });
  const sizes = [1, 2, 3, 4].map(k => { const b = btn('', null, () => { size = k; fill = false; mark(); }), o = el('i'); o.style.width = o.style.height = [4, 8, 14, 21][k - 1] + 'px'; b.append(o); b.setAttribute('aria-label', `굵기 ${k}`); return b; }), tool = (p, n, f) => { const b = btn('', null, f); b.append(svg(p)); b.setAttribute('aria-label', n); return b; };
  const bucket = tool('<path d="M5 12l7-7 7 7-7 7zM9 8L6 4M5 12h14M20.500 16c1 1.500 1.500 2.300 1.500 3a1.500 1.500 0 0 1-3 0c0-.7.5-1.500 1.500-3z"/>', '채우기', () => { fill = !fill; mark(); });
  tools.append(...sizes, bucket, tool('<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>', '되돌리기', () => { const p = past.pop(); if (p) { d.set(p); show(); } }), tool('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', '모두 지우기', () => { keep(); d.fill(0); show(); }));
  paper.append(c); pad.append(hd, paper, cols, tools); mark(); show(); return pad;
}

// 아이폰 사진처럼: 옆으로 넘기고, 누르면 배경이 까매지고, 아래로 쓸면 닫힙니다
export function makePhoto({ el, btn, svg, list, start, title, when, can, del, close }) {
  const box = el('div'), hd = el('header'), t = el('div'), view = el('div', 'view'), strip = el('div', 'strip'), ft = el('footer'); box.id = 'photo'; let i = Math.max(0, list.findIndex(e => e.id === start)), g = null, tick = 0;
  const back = btn('', null, close); back.append(svg('<path d="M15 5l-7 7 7 7"/>')); back.setAttribute('aria-label', '닫기'); hd.append(back, t, el('span')); const trash = btn('trash', '', () => { if (trash.dataset.s) return del(list[i], list[i + 1]?.id || list[i - 1]?.id); trash.dataset.s = 1; trash.replaceChildren('정말 삭제'); });
  for (const e of list) { const s = el('div', 'slide'); s.append(picture(e.p)); view.append(s); } list.forEach((e, k) => { const b = btn('', null, () => { view.scrollTo({ left: k * view.clientWidth, behavior: 'smooth' }); }); b.append(picture(e.p)); b.setAttribute('aria-label', `${k + 1}번째 그림`); strip.append(b); });
  const bar = () => { const e = list[i]; t.replaceChildren(title(e), el('small', '', when(e.t))); [...strip.children].forEach((b, k) => b.classList.toggle('on', k === i)); const b = strip.children[i]; strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); delete trash.dataset.s; trash.replaceChildren(svg('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>')); trash.setAttribute('aria-label', '삭제'); trash.style.visibility = can(e) ? '' : 'hidden'; };
  view.addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(() => { const k = Math.min(list.length - 1, Math.max(0, Math.round(view.scrollLeft / view.clientWidth))); if (k !== i) { i = k; bar(); } }); });
  view.addEventListener('click', () => { if (!g?.moved) box.classList.toggle('dark'); });
  view.addEventListener('touchstart', e => { g = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  view.addEventListener('touchmove', e => { if (!g) return; const x = e.touches[0].clientX - g.x, y = e.touches[0].clientY - g.y; if (!g.way && Math.hypot(x, y) > 8) { g.way = Math.abs(y) > Math.abs(x) ? 'y' : 'x'; g.moved = true; } if (g.way === 'y') { e.preventDefault(); g.d = Math.max(0, y); const s = view.children[i].firstChild; s.style.transform = `translateY(${g.d}px) scale(${1 - g.d / 1600})`; box.style.setProperty('--o', Math.max(.2, 1 - g.d / 420)); } }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) view.addEventListener(n, () => { if (g?.d > 110) return close(); if (g?.way === 'y') { view.children[i].firstChild.style.transform = ''; box.style.removeProperty('--o'); } });
  ft.append(strip, trash); box.append(hd, view, ft); box.ready = () => { view.scrollLeft = i * view.clientWidth; bar(); }; box.move = k => view.scrollTo({ left: (i + k) * view.clientWidth, behavior: 'smooth' }); return box;
}
