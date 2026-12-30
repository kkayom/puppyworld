// 방명록, 프로필, 미니게임(가위바위보, 오목)
export const svg = p => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24">${p}</svg>`; return t.content.firstChild; };
export const crownIcon = () => { const t = document.createElement('template'); t.innerHTML = '<svg class="cr" viewBox="0 0 22 20" role="img" aria-label="서버장"><path d="M2 5.500 6.500 10 11 2l4.500 8L20 5.500 18.500 18h-15z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'; return t.content.firstChild; };
const HANDS = { r: ['✊', '바위'], s: ['✌️', '가위'], p: ['🖐️', '보'] }, BEAT = { r: 's', s: 'p', p: 'r' }, GAMES = { rps: '가위바위보', omok: '오목' };
export const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
export const hash = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
export const N = 15;
export const line5 = (set, c) => { const x = c % N, y = c / N | 0; for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const l = [c]; for (const s of [1, -1]) for (let k = 1; k < N; k++) { const X0 = x + a * k * s, Y0 = y + b * k * s; if (X0 < 0 || Y0 < 0 || X0 >= N || Y0 >= N || !set.has(Y0 * N + X0)) break; l.push(Y0 * N + X0); } if (l.length > 4) return l; } return null; };

export function makeSocial(X) {
  const { $, el, toast, clean, store, net, others } = X, root = $('social'), btn = (c, t, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  const nameEl = a => { const s = el('span'); if (a?.crown) s.append(crownIcon()); s.append(a?.name || ''); return s; };
  let veil = null; const shut = () => { veil?.remove(); veil = null; };
  const show = (box, out) => { const still = G?.st === 'on' && G.drawn; if (G?.st === 'on') G.drawn = true; if (still) box.classList.add('still'); shut(); veil = el('div', 'veil'); veil.append(box); if (out) veil.addEventListener('pointerdown', e => { if (e.target === veil) out(); }); root.append(veil); return box; };
  const btns = (...b) => { const d = el('div', 'btns'); d.append(...b); return d; };

  // ---------- 캐릭터를 누르면 나오는 아이콘 ----------
  let target = null, whoEl = null;
  const closeWho = () => { target = null; whoEl?.remove(); whoEl = null; };
  function who(a) {
    closeWho(); X.closePops(); target = a; whoEl = el('div'); whoEl.id = 'who';
    const mk = (n, p, f) => { const b = btn('', null, () => { closeWho(); f(); }), i = el('span', 'ic glass'); i.append(svg(p)); b.append(i, n); return b; };
    whoEl.append(mk('프로필', '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20a7.500 7.500 0 0 1 15 0"/>', () => profile(a)));
    if (a !== X.me()) whoEl.append(mk('미니게임', '<path d="M7.500 7.500h9a5 5 0 0 1 4.800 6.300l-.8 2.900a2.300 2.300 0 0 1-4 .8L15 15.500H9l-1.500 2a2.300 2.300 0 0 1-4-.8l-.8-2.900a5 5 0 0 1 4.800-6.300zM8 10v3M6.500 11.500h3M15.500 10.500v.1M17.500 12.700v.1"/>', () => pickGame(a)));
    whoEl.style.visibility = 'hidden'; root.append(whoEl);
  }
  function place(ok, tag) { // 머리 위를 따라다닙니다
    if (!whoEl) return; whoEl.style.visibility = ok ? '' : 'hidden'; if (!ok) return; const m = tag.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px/), up = parseFloat(tag.lastChild.style.bottom) || 80, w = whoEl.offsetWidth, h = whoEl.offsetHeight;
    whoEl.style.transform = `translate(${Math.min(innerWidth - w - 8, Math.max(8, m[1] - w / 2)).toFixed(1)}px,${Math.max(70, m[2] - up - h - tag.lastChild.offsetHeight - 6).toFixed(1)}px)`;
  }

  // ---------- 프로필 ----------
  const rec = () => { const r = store.get('rec', [0, 0, 0]); return Array.isArray(r) ? r.slice(0, 3).map(v => v | 0) : [0, 0, 0]; };
  const time = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  function profile(a) {
    const b = el('div', 'box pf'), c = el('canvas'), h = el('h2'), d = el('dl'), r = a === X.me() ? rec() : (Array.isArray(a.rec) ? a.rec : []).slice(0, 3).map(v => Math.max(0, v | 0)); X.shot(a, c); h.append(nameEl(a));
    const rows = [['성별', X.gender(a)], ['지금 있는 곳', X.zoneOf(a) === 'in' ? '집 안' : '집 앞'], ['입장한 시각', a.since > 1e12 ? time(a.since) : '방금'], ['미니게임', `${r[0] || 0}승 ${r[1] || 0}패 ${r[2] || 0}무`]]; if (a.bot) rows.unshift(['역할', '테스트 친구']); if (a.crown) rows.unshift(['역할', '서버장']);
    for (const [k, v] of rows) d.append(el('dt', '', k), el('dd', '', v)); b.append(c, h, d);
    b.append(a === X.me() ? btns(btn('', '닫기', shut)) : btns(btn('', '닫기', shut), btn('go', '미니게임', () => pickGame(a)))); show(b, shut);
  }

  // ---------- 미니게임: 서로의 상태(gm)를 계속 알려주는 방식이라 메시지가 하나 빠져도 맞춰집니다 ----------
  const st = new Map(), asked = new Set(), no = []; let G = null, ask = null, askT = 0, ghost = null;
  const push = () => net.send({ gm: G && { id: G.id, to: G.opp, k: G.k, st: G.st, r: G.r, d: G.d }, no: no.slice(-4), rec: rec() });
  const foe = () => { const g = st.get(G?.opp)?.gm; return g && g.id === G.id ? g : null; }, foeName = () => others.get(G.opp)?.name || G.name;
  const round = (g, r) => g?.d && typeof g.d === 'object' ? g.d[r] : undefined;
  function pickGame(a) {
    if (G) return; if (!others.has(a.peer)) { shut(); return toast('상대가 나갔어요'); }
    const b = el('div', 'box'), g = el('div', 'pickg'), h = el('h2'); h.append(nameEl(a), '님과 미니게임');
    for (const [k, i] of [['rps', '✌️'], ['omok', '⚫']]) { const q = btn('', null, () => invite(a, k)); q.append(el('span', '', i), GAMES[k]); g.append(q); } b.append(h, g, btns(btn('', '닫기', shut))); show(b, shut);
  }
  function start(o) { G = { r: 0, d: {}, res: {}, done: new Set(), ...o }; ghost = null; const p = others.get(G.opp); G.name = p?.name || '친구'; }
  function invite(a, k) {
    start({ id: rid(), opp: a.peer, k, st: 'ask', first: true }); push(); clearTimeout(askT); askT = setTimeout(() => { if (G?.st === 'ask') { quit(); toast('상대가 대답하지 않았어요'); } }, 30000);
    const b = el('div', 'box'); b.append(el('h2', '', GAMES[k]), el('p', '', `${G.name}님의 대답을 기다리고 있어요`), btns(btn('', '취소', quit))); show(b);
  }
  function quit() { G = null; ghost = null; clearTimeout(askT); shut(); push(); }
  function accept(peer, g) { ask = null; clearTimeout(askT); start({ id: g.id, opp: peer, k: g.k, st: 'on', first: false }); push(); step(); }
  function heard(peer, s) {
    st.set(peer, s); const g = s.gm, valid = g && typeof g.id === 'string' && Object.hasOwn(GAMES, g.k);
    if (ask && ask.peer === peer && (!valid || g.id !== ask.id)) { ask = null; shut(); toast('상대가 신청을 취소했어요'); }
    if (valid && g.to === X.my && g.st === 'ask' && !asked.has(g.id)) {
      asked.add(g.id); if (asked.size > 200) asked.clear();
      if (G?.st === 'ask' && G.opp === peer) { if (g.id < G.id) return accept(peer, g); return; } // 동시에 신청하면 하나로 합칩니다
      const n = clean(s.n, 8); if (G || ask || !n || !X.me().since) { no.push([g.id, 'busy']); return push(); }
      ask = { peer, id: g.id }; closeWho(); const b = el('div', 'box'); b.append(el('h2', '', GAMES[g.k]), el('p', '', `${n}님이 같이 하자고 해요`), btns(btn('', '거절', () => { ask = null; no.push([g.id, 'no']); shut(); push(); }), btn('go', '좋아요', () => accept(peer, g)))); show(b);
    }
    if (G && G.opp === peer) {
      if (G.st === 'ask') { const r = (Array.isArray(s.no) ? s.no : []).find(q => q?.[0] === G.id); if (r) { const n = foeName(); quit(); return toast(r[1] === 'busy' ? `${n}님은 다른 일을 하고 있어요` : `${n}님이 다음에 하자고 해요`); } if (foe()?.st === 'on') { G.st = 'on'; clearTimeout(askT); push(); step(); } }
      else { const f = foe(); if (f) { G.met = true; G.away = false; } else if (G.met) G.away = true; step(); }
    }
  }
  function gone(peer) { st.delete(peer); if (target?.peer === peer) closeWho(); if (ask?.peer === peer) { ask = null; shut(); } if (G?.opp === peer) { if (G.st === 'ask') { quit(); toast('상대가 나갔어요'); } else { G.away = true; step(); } } }
  function finish(w) { if (G.done.has(G.r)) return; G.done.add(G.r); if (others.get(G.opp)?.bot) return; const r = rec(); r[w > 0 ? 0 : w < 0 ? 1 : 2]++; store.set('rec', r); push(); }
  function again() { G.r++; G.d = Object.fromEntries(Object.entries(G.d).filter(([k]) => +k >= G.r - 1)); ghost = null; push(); step(); }
  function step() { // 바뀐 것이 있을 때만 다시 그립니다
    if (!G || G.st !== 'on') return; const f = foe(), k = JSON.stringify([G.r, G.d, G.res, G.away, ghost, f?.r, f?.d, foeName()]); if (k === G.key) return; G.key = k; if (G.k === 'rps') rps(); else omok(); }
  const tail = (over, more) => { const f = foe(), b = [btn('', '그만하기', quit)]; if (over && !G.away) b.push(btn('go', f && f.r > G.r ? '상대가 기다려요! 한 판 더' : '한 판 더', again)); else if (more) b.push(more); return btns(...b); };

  // 가위바위보: 고른 것을 먼저 잠그고(해시), 둘 다 고른 뒤에 함께 공개합니다
  function rps() {
    const r = G.r, f = foe(), mine = G.d[r], his = round(f, r), res = G.res[r];
    if (mine && !mine.v && typeof his?.h === 'string') { mine.v = G.pick; push(); }
    if (mine?.v && typeof his?.v === 'string' && !res && !G.chk) { G.chk = true; const g = G, v = his.v; hash(v).then(h => { g.chk = false; if (G !== g) return; const k = v[0], m = mine.v[0]; g.res[r] = h === his.h && Object.hasOwn(HANDS, k) ? { k, w: k === m ? 0 : BEAT[m] === k ? 1 : -1 } : { k: '', w: 1 }; finish(g.res[r].w); step(); }); }
    const b = el('div', 'box'), vs = el('div', 'vs'), side = (a, name, h, wait, win) => { const d = el('div'); d.append(el('div', 'hand' + (wait ? ' wait' : '') + (win ? ' win' : ''), h)); const n = a ? nameEl(a) : el('span', '', name); d.append(n); return d; };
    vs.append(side(X.me(), '', mine ? HANDS[G.pick[0]][0] : '❔', false, res?.w > 0), el('span', '', 'VS'), side(others.get(G.opp), G.name, res ? HANDS[res.k]?.[0] || '❔' : his?.h ? '✊' : '💭', !res && !!his?.h, res?.w < 0));
    const say = res ? (res.w > 0 ? '이겼어요! 🎉' : res.w < 0 ? '졌어요' : '비겼어요') : G.away ? '상대가 나갔어요' : mine ? '상대가 고르고 있어요' : '무엇을 낼까요?';
    b.append(el('h2', '', '가위바위보'), vs, el('p', 'say', say));
    if (!mine && !G.away) { const w = el('div', 'rps'); for (const k of ['s', 'r', 'p']) { const q = btn('', null, async () => { if (G.d[r] || G.lock) return; const g = G; g.lock = true; const p = k + rid(), h = await hash(p); g.lock = false; if (G !== g) return; g.pick = p; g.d[r] = { h }; push(); step(); }); q.append(el('span', '', HANDS[k][0]), HANDS[k][1]); w.append(q); } b.append(w); }
    b.append(tail(!!res)); show(b);
  }

  // 오목: 각자 자기가 둔 자리만 알려주고, 두 목록을 합쳐 판을 만듭니다. 다섯 개 이상 이어지면 이깁니다
  function board() {
    const r = G.r, a = G.d[r] || [], raw = round(foe(), r) ?? G.last?.[r] ?? [], h = []; if (Array.isArray(raw)) for (const c of raw.slice(0, 113)) if (Number.isInteger(c) && c >= 0 && c < N * N && !a.includes(c) && !h.includes(c)) h.push(c);
    if (h.length) G.last = { [r]: h }; const f = (r % 2 === 0) === G.first, cap = f ? a.length : a.length + 1, his = h.slice(0, cap), A = new Set(a), B = new Set(his), w = a.length && line5(A, a.at(-1)), l = !w && his.length && line5(B, his.at(-1)), full = a.length + his.length >= N * N;
    return { a, his, f, win: w || l || null, w: w ? 1 : l ? -1 : 0, over: !!(w || l || full), turn: f ? a.length === his.length : a.length < his.length };
  }
  function omok() {
    const s = board(); if (s.over) finish(s.w); const b = el('div', 'box omok'), t = el('div', 'turn'), mk = (a, n, black, on) => { const q = el('span', (black ? '' : 'w') + (on ? ' on' : '')); q.append(el('i'), a ? nameEl(a) : n); return q; }, live = !s.over && !G.away;
    t.append(mk(X.me(), '', s.f, live && s.turn), mk(others.get(G.opp), G.name, !s.f, live && !s.turn)); if (!live || !s.turn || s.a.includes(ghost) || s.his.includes(ghost)) ghost = null;
    const cv = el('canvas'), S = 720, g = cv.getContext('2d'), m = S / (N + .4), P = i => m * .7 + i * m; cv.width = cv.height = S; cv.setAttribute('aria-label', '오목판');
    const q = g.createLinearGradient(0, 0, S, S); q.addColorStop(0, '#f3cc8d'); q.addColorStop(1, '#e6b26c'); g.fillStyle = q; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(110,65,25,.75)'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < N; i++) { g.moveTo(P(0), P(i)); g.lineTo(P(N - 1), P(i)); g.moveTo(P(i), P(0)); g.lineTo(P(i), P(N - 1)); } g.stroke(); g.fillStyle = 'rgba(110,65,25,.9)'; for (const x of [3, 7, 11]) for (const y of [3, 7, 11]) { g.beginPath(); g.arc(P(x), P(y), 4.5, 0, 7); g.fill(); }
    const stone = (c, black, o = 1) => { const x = P(c % N), y = P(c / N | 0), k = g.createRadialGradient(x - 7, y - 8, 2, x, y, m * .48); if (black) { k.addColorStop(0, '#7d747a'); k.addColorStop(1, '#1e191c'); } else { k.addColorStop(0, '#fff'); k.addColorStop(1, '#d9d2d4'); } g.globalAlpha = o; g.shadowColor = 'rgba(70,35,10,.45)'; g.shadowBlur = 7; g.shadowOffsetY = 3; g.fillStyle = k; g.beginPath(); g.arc(x, y, m * .45, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.globalAlpha = 1; };
    for (const c of s.a) stone(c, s.f); for (const c of s.his) stone(c, !s.f); if (ghost !== null) { stone(ghost, s.f, .55); g.strokeStyle = '#ff5f86'; g.lineWidth = 4; g.beginPath(); g.arc(P(ghost % N), P(ghost / N | 0), m * .52, 0, 7); g.stroke(); }
    const lm = s.turn ? s.his.at(-1) : s.a.at(-1); g.fillStyle = '#ff5f86'; for (const c of s.win || (lm !== undefined ? [lm] : [])) { g.beginPath(); g.arc(P(c % N), P(c / N | 0), s.win ? 9 : 6, 0, 7); g.fill(); }
    const put = c => { ghost = null; G.d[G.r] = [...(G.d[G.r] || []), c]; push(); step(); };
    cv.onclick = e => { if (!live || !s.turn) return; const k = cv.getBoundingClientRect(), x = Math.round(((e.clientX - k.left) / k.width * S - m * .7) / m), y = Math.round(((e.clientY - k.top) / k.height * S - m * .7) / m), c = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || s.a.includes(c) || s.his.includes(c)) return; if (e.pointerType === 'mouse' || c === ghost) put(c); else { ghost = c; step(); } };
    const more = live && s.turn ? btn('go', '여기에 두기', () => { if (ghost !== null) put(ghost); }) : null; if (more) more.disabled = ghost === null;
    b.append(t, cv, el('p', 'say', s.over ? (s.w > 0 ? '이겼어요! 🎉' : s.w < 0 ? '졌어요' : '비겼어요') : G.away ? '상대가 나갔어요' : s.turn ? '내 차례예요' : '상대 차례예요'), tail(s.over, more)); show(b);
  }

  // ---------- 방명록 ----------
  let bk = null, panel = null, reply = null, edit = null, menu = null, hold = 0; const opened = new Set(); const dot = $('bbook').querySelector('i');
  const fresh = () => { if (!bk) return; const l = bk.list(), t = l.reduce((m, e) => Math.max(m, e.t), 0); if (panel) store.set('bookSeen.' + bk.owner, t); dot.hidden = !!panel || !l.some(e => e.by !== bk.me && e.t > store.get('bookSeen.' + bk.owner, 0)); };
  const day = t => new Date(t).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }), stamp = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${time(t)}`; };
  const setReply = (e, fix) => { const was = edit; reply = fix ? null : e; edit = fix ? e : null; $('bre').hidden = !e; if (e) $('bre').firstChild.textContent = fix ? '글 수정하기' : `${e.n}님의 글에 댓글 달기`; $('binput').placeholder = e && !fix ? '댓글 남기기' : '방명록 남기기'; if (fix) $('binput').value = e.x; else if (was) $('binput').value = ''; };
  // 내 글을 꾹 누르면 수정과 삭제가 나옵니다. 서버장은 남의 글도 지울 수 있지만 고칠 수는 없습니다
  const closeMenu = () => { menu?.remove(); menu = null; panel?.querySelector('.held')?.classList.remove('held'); };
  function openMenu(e, b) {
    closeMenu(); menu = el('div'); menu.id = 'bmenu'; b.classList.add('held'); navigator.vibrate?.(12);
    if (e.by === bk.me) menu.append(btn('', '수정', () => { closeMenu(); setReply(e, true); $('binput').focus(); }));
    const d = btn('del', '삭제', () => { if (d.dataset.s) { closeMenu(); if (edit?.id === e.id || reply?.id === e.id) setReply(null); return bk.del(e.id); } d.dataset.s = 1; d.textContent = '정말 삭제'; }); menu.append(d); panel.append(menu);
    const p = panel.getBoundingClientRect(), r = b.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, up = r.top - h - 8 - p.top; menu.style.left = Math.min(p.width - w - 10, Math.max(10, (e.by === bk.me ? r.right - w : r.left) - p.left)) + 'px'; menu.style.top = (up > 56 ? up : Math.min(p.height - h - 70, r.bottom - p.top + 8)) + 'px';
  }
  function holdable(b, e) {
    if (e.by !== bk.me && !bk.owner) return b; b.classList.add('can'); b.tabIndex = 0; b.setAttribute('aria-haspopup', 'true'); let at = null; const stop = () => { clearTimeout(hold); at = null; b.classList.remove('press'); };
    b.addEventListener('pointerdown', q => { if (q.button) return; stop(); at = [q.clientX, q.clientY]; b.classList.add('press'); hold = setTimeout(() => { stop(); if (b.isConnected) openMenu(e, b); }, 450); });
    b.addEventListener('pointermove', q => { if (at && Math.hypot(q.clientX - at[0], q.clientY - at[1]) > 9) stop(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop);
    b.addEventListener('contextmenu', q => { q.preventDefault(); if (q.pointerType !== 'touch') { stop(); openMenu(e, b); } }); b.addEventListener('keydown', q => { if (q.key === 'Enter') openMenu(e, b); }); return b;
  }
  function draw(down, keep) {
    fresh(); if (!panel) return; closeMenu(); const M = $('bmsgs'), l = bk.list(), low = down || !keep && M.scrollHeight - M.scrollTop - M.clientHeight < 60, top = M.scrollTop; M.textContent = ''; let last = '';
    const roots = l.filter(e => !e.to), ids = new Set(roots.map(e => e.id)), kids = {}; for (const e of l) if (e.to && ids.has(e.to)) (kids[e.to] ||= []).push(e);
    const nm = e => { const n = el('div', 'n'); n.append(nameEl({ name: clean(e.n, 8), crown: e.crown })); return n; }, foot = e => { const f = el('div', 'f'); f.append(el('span', '', stamp(e.t) + (e.u ? ' · 수정됨' : ''))); const n = kids[e.id]?.length; f.append(n ? btn('fold', `댓글 ${n}개 ${opened.has(e.id) ? '접기' : '보기'}`, () => { opened.has(e.id) ? opened.delete(e.id) : opened.add(e.id); if (reply?.id === e.id) setReply(null); draw(false, true); }) : btn('', '댓글', () => { setReply(e); $('binput').focus(); })); return f; };
    for (const e of roots) { const d = day(e.t); if (d !== last) { M.append(el('div', 'day', d)); last = d; } const g = el('div', 'g' + (e.by === bk.me ? ' mine' : '')); g.append(nm(e), holdable(el('div', 'b', clean(e.x, 200)), e), foot(e)); if (kids[e.id] && opened.has(e.id)) {
      const c = el('div', 'c'); for (const k of kids[e.id]) { const q = el('div', 'k' + (k.by === bk.me ? ' own' : '')), h = nm(k); h.append(el('em', '', (day(k.t) === d ? time(k.t) : stamp(k.t)) + (k.u ? ' · 수정됨' : ''))); q.append(h, holdable(el('div', 'b', clean(k.x, 200)), k)); c.append(q); }
      c.append(btn('more', '댓글 달기', () => { setReply(e); $('binput').focus(); })); g.append(c); } M.append(g); }
    if (!roots.length) M.append(el('p', 'empty', '아직 글이 없어요. 첫 방명록을 남겨보세요')); M.scrollTop = low ? M.scrollHeight : top;
  }
  const vv = self.visualViewport, fit = () => { if (!panel || !vv) return; const kb = innerHeight - vv.height > 120; panel.style.top = kb ? vv.offsetTop + 8 + 'px' : ''; panel.style.bottom = 'auto'; panel.style.height = kb ? vv.height - 16 + 'px' : ''; if (!kb) panel.style.bottom = ''; const M = $('bmsgs'); if (kb && !reply && !edit) M.scrollTop = M.scrollHeight; }; vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  const closeBook = () => { clearTimeout(hold); closeMenu(); fresh(); panel?.remove(); panel = null; reply = edit = null; $('bbook').classList.remove('on'); $('bbook').setAttribute('aria-expanded', false); fresh(); };
  // 방명록 밖을 누르면 닫힙니다 (아이콘은 자기가 열고 닫습니다)
  document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target)) closeMenu(); if (panel && !panel.contains(e.target) && !$('bbook').contains(e.target)) closeBook(); }, true);
  $('bbook').onclick = () => {
    if (panel) return closeBook(); if (!bk) return toast('방명록을 불러오는 중이에요'); X.closePops(); closeWho(); panel = el('div'); panel.id = 'book'; $('bbook').classList.add('on'); $('bbook').setAttribute('aria-expanded', true); const h = el('header'), t = el('div'), M = el('div'), R = el('div'), f = el('form'), i = el('input'), s = el('button'); M.id = 'bmsgs'; R.id = 'bre'; R.hidden = true; f.id = 'bform'; i.id = 'binput'; i.maxLength = 200; i.autocomplete = 'off'; i.enterKeyHint = 'send'; i.setAttribute('aria-label', '방명록 글'); s.append(svg('<path d="M12 19V5M6 11l6-6 6 6"/>')); s.setAttribute('aria-label', '남기기'); s.addEventListener('pointerdown', e => e.preventDefault());
    t.append(el('b', '', '방명록')); h.append(t); const x = btn('', '✕', () => setReply(null)); x.setAttribute('aria-label', '취소'); R.append(el('span'), x); f.append(i, s); panel.append(h, M, R, f); root.append(panel); setReply(null);
    f.onsubmit = async e => { e.preventDefault(); const v = clean(i.value, 200); if (!v) return; const to = reply?.id, fix = edit?.id; if (to) opened.add(to); setReply(null); i.value = ''; const sent = fix ? await bk.edit(fix, v) : await bk.add(X.me().name, v, to); draw(!to && !fix); if (!sent) toast('지금은 연결이 끊겨서, 다시 연결되면 친구에게 보여요'); }; draw(true); fit();
  };
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (menu) closeMenu(); else if (panel) closeBook(); else if (veil && !G && !ask) shut(); closeWho(); } });

  return { who, closeWho, at: () => target, place, heard, gone, rec, open: () => !!(panel || veil), book(b, my) { bk = b; X.my = my; b.on(() => draw()); } };
}
