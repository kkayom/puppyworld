// 방명록, 프로필, 미니게임(가위바위보, 끝말잇기)
export const svg = p => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24">${p}</svg>`; return t.content.firstChild; };
export const crownIcon = () => { const t = document.createElement('template'); t.innerHTML = '<svg class="cr" viewBox="0 0 22 20" role="img" aria-label="서버장"><path d="M2 5.500 6.500 10 11 2l4.500 8L20 5.500 18.500 18h-15z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'; return t.content.firstChild; };
import { pixel } from './pixel.js';
import { picture, makePad, makePhoto } from './doodle.js';
import { UPDATES } from './updates.js';
import { board, isWord, wrong, heads, loadWords, LIMIT, READY } from './word.js';
const HANDS = { r: '바위', s: '가위', p: '보' }, BEAT = { r: 's', s: 'p', p: 'r' }, GAMES = { rps: '가위바위보', word: '끝말잇기' };
export const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
export const hash = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');

export function makeSocial(X) {
  const { $, el, toast, clean, store, net, others } = X, root = $('social'), btn = (c, t, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  const nameEl = a => { const s = el('span'); if (a?.crown) s.append(crownIcon()); s.append(a?.name || ''); return s; };
  let veil = null; const shut = () => { veil?.remove(); veil = null; };
  const show = (box, out) => { shut(); veil = el('div', 'veil'); veil.append(box); if (out) veil.addEventListener('pointerdown', e => { if (e.target === veil) out(); }); root.append(veil); return box; };
  const btns = (...b) => { const d = el('div', 'btns'); d.append(...b); return d; };

  // ---------- 캐릭터를 누르면 나오는 아이콘 ----------
  let target = null, whoEl = null, whoT = 0; // 7초 동안 아무것도 안 누르면 스르르 사라집니다
  const closeWho = () => { clearTimeout(whoT); target = null; whoEl?.remove(); whoEl = null; };
  function who(a) {
    closeWho(); X.closePops(); target = a; whoEl = el('div'); whoEl.id = 'who';
    const mk = (n, p, f) => { const b = btn('', null, () => { closeWho(); f(); }), i = el('span', 'ic glass'); i.append(svg(p)); b.append(i, n); return b; };
    whoEl.append(mk('프로필', '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20a7.500 7.500 0 0 1 15 0"/>', () => profile(a)));
    if (a === X.me()) whoEl.append(mk('옷장', '<path d="M12 9V7.600a2.100 2.100 0 1 0-2.100-2.100"/><path d="m12 9 8.600 6.600A1.400 1.400 0 0 1 19.700 18H4.300a1.400 1.400 0 0 1-.9-2.400z"/>', X.wardrobe), mk('업데이트', '<path d="M5 10v4h3l7 4V6l-7 4zM18 9.500a3.500 3.500 0 0 1 0 5M8 14v5h3v-3.500"/>', news));
    else whoEl.append(mk('미니게임', '<path d="M7.500 7.500h9a5 5 0 0 1 4.800 6.300l-.8 2.900a2.300 2.300 0 0 1-4 .8L15 15.500H9l-1.500 2a2.300 2.300 0 0 1-4-.8l-.8-2.900a5 5 0 0 1 4.800-6.300zM8 10v3M6.500 11.500h3M15.500 10.500v.1M17.500 12.700v.1"/>', () => pickGame(a)), mk('행동', '<path d="M8 11V5.500a1.500 1.500 0 0 1 3 0V10M11 10V4.200a1.500 1.500 0 0 1 3 0V10M14 10V5.500a1.500 1.500 0 0 1 3 0V13M8 11V9.500a1.500 1.500 0 0 0-3 0V14.500a6 6 0 0 0 12 0V13"/>', () => actions(a)));
    if (a !== X.me() && rs?.owner) whoEl.append(mk('역할변경', '<path d="M4.500 12.500V5.500a1 1 0 0 1 1-1h7l7.500 7.500-8 8z"/><path d="M8.500 8.500v.1"/>', () => editRole(a)));
    whoEl.style.visibility = 'hidden'; root.append(whoEl); const w = whoEl; whoT = setTimeout(() => { w.classList.add('bye'); whoT = setTimeout(() => { if (whoEl === w) closeWho(); }, 450); }, 7000);
  }
  // ---------- 역할: 서버장이 친구에게 붙여줍니다 ----------
  let rs = null, myUid = '', botRole = ''; const heardRole = new Map(), NONE = '-', stampOf = e => e.u || e.t;
  const roleOf = a => a.bot ? botRole : rs?.list().find(e => e.to === (a === X.me() ? myUid : a.uid) && e.x !== NONE)?.x.slice(0, 10) || '';
  const personOf = uid => uid === myUid ? X.me() : [...others.values()].find(a => a.uid === uid), given = (by, to, x) => `${by}님이 ${to}님에게 “${x}” 역할을 부여했습니다`;
  function editRole(a) {
    if (!a.bot && !a.uid) return toast('친구가 새로고침하면 역할을 줄 수 있어요'); const b = el('div', 'box'), h = el('h2'), f = el('form', 'mo'), i = el('input'), was = roleOf(a); h.append(nameEl(a), '님의 역할'); i.maxLength = 10; i.value = was; i.placeholder = '역할을 적어주세요 (10자)'; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.setAttribute('aria-label', '역할'); f.id = 'rolef'; f.append(i); const give = btn('go', '역할주기', () => f.requestSubmit());
    const put = async x => { shut(); if (a.bot) { botRole = x; if (x) X.announce(given(X.me().name, a.name, x)); return; } const id = a.uid.slice(0, 12), old = rs.list().find(e => e.id === id), n = X.me().name; const ok = old ? await rs.edit(id, { x: x || NONE, n }) : await rs.add(n, x, { id, to: a.uid }); if (!ok) toast('지금은 연결이 끊겨서, 다시 연결되면 전해져요'); };
    f.onsubmit = e => { e.preventDefault(); const v = clean(i.value, 10); if (!v || v === NONE) return toast('역할을 적어주세요'); if (v === was) return shut(); put(v); };
    b.append(h, f, btns(btn('', '닫기', shut), give)); if (was) b.append(btn('drop', '역할 없애기', () => { put(''); toast('역할을 없앴어요'); })); show(b, shut); i.focus();
  }
  function rolesChanged() { // 방금 바뀐 것만 시스템 메시지로 알립니다
    for (const e of rs.list()) { const was = heardRole.get(e.id), at = stampOf(e); if (was === at) continue; heardRole.set(e.id, at); const a = personOf(e.to); if (e.x === NONE || !a || !X.me()?.since || Math.abs(Date.now() - at) > 12e4) continue; (e.to === myUid ? t => X.line('', t) : X.announce)(given(clean(e.n, 8), a.name, clean(e.x, 10))); }
  }
  // 받은 사람에게는 확인할 때까지 창으로 알립니다. 다른 창이나 게임 중이면 끝난 뒤에 뜹니다
  setInterval(() => { if (!rs || !X.me()?.since || veil || G || ask || photo || pad) return; const e = rs.list().find(e => e.to === myUid); if (!e || e.x === NONE || rs.owner || store.get('roleSeen.' + location.hash, 0) >= stampOf(e)) return; const b = el('div', 'box'), p = el('p', 'given', `${clean(e.n, 8)}님이 “${clean(e.x, 10)}” 역할을 부여했습니다`); b.append(el('h2', '', '새 역할'), p, btns(btn('go', '확인', () => { store.set('roleSeen.' + location.hash, stampOf(e)); shut(); }))); show(b); }, 700);
  const HAMMER = '<rect x="3.500" y="4" width="11" height="7" rx="1.500" transform="rotate(-20 9 7.500)"/><path d="M6 4.500l2.300 6.500M11.300 2.700l2.300 6.500M11 10.800 16.500 21"/>';
  function actions(a) { who(a); whoEl.replaceChildren(); const b = btn('', null, () => { closeWho(); X.bonk(a); }), i = el('span', 'ic glass'); i.append(svg(HAMMER)); b.append(i, '뿅망치'); const h = btn('', null, () => { closeWho(); X.kiss(a); }), j = el('span', 'ic glass'); j.append(svg('<path d="M10 18.500C5.500 15.500 3 13 3 9.900A3.900 3.900 0 0 1 10 7.600a3.900 3.900 0 0 1 7 2.300c0 3.100-2.500 5.600-7 8.600zM18.500 4.500l2.500-1M19.500 8h2M17 2.500l.8-1"/>')); h.append(j, '하트날리기'); whoEl.append(b, h); }
  function place(ok, tag) { // 머리 위를 따라다닙니다
    if (!whoEl) return; whoEl.style.visibility = ok ? '' : 'hidden'; if (!ok) return; const m = tag.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px/), up = parseFloat(tag.children[1].style.bottom) || 80, w = whoEl.offsetWidth, h = whoEl.offsetHeight;
    whoEl.style.transform = `translate(${Math.min(innerWidth - w - 8, Math.max(8, m[1] - w / 2)).toFixed(1)}px,${Math.max(70, m[2] - up - h - tag.children[1].offsetHeight - 6).toFixed(1)}px)`;
  }

  // ---------- 업데이트 소식 ----------
  function news() {
    const b = el('div', 'box news'), l = el('div', 'nl'); for (const [d, v] of UPDATES) { const [y, m, q] = d.split('-').map(Number); l.append(el('h3', '', `${y}년 ${m}월 ${q}일`)); for (const [n, how] of v) { const i = el('div', 'nw'); i.append(el('b', '', `${n} 기능이 생성되었습니다`), el('p', '', `(${how}) 이렇게 사용 가능합니다`)); l.append(i); } }
    b.append(el('h2', '', '업데이트'), l, btns(btn('', '닫기', shut))); show(b, shut);
  }

  // ---------- 프로필 ----------
  const rec = () => { const r = store.get('rec', [0, 0, 0]); return Array.isArray(r) ? r.slice(0, 3).map(v => v | 0) : [0, 0, 0]; };
  const time = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  function profile(a) {
    const b = el('div', 'box pf'), c = el('canvas'), h = el('h2'), d = el('dl'), r = a === X.me() ? rec() : (Array.isArray(a.rec) ? a.rec : []).slice(0, 3).map(v => Math.max(0, v | 0)); X.shot(a, c); h.append(nameEl(a));
    const rows = [['성별', X.gender(a)], ['지금 있는 곳', X.zoneOf(a) === 'in' ? '집 안' : '집 앞'], ['입장한 시각', a.since > 1e12 ? time(a.since) : '방금'], ['미니게임', `${r[0] || 0}승 ${r[1] || 0}패 ${r[2] || 0}무`]]; const role = roleOf(a); const label = role || (a.bot ? '테스트 친구' : ''); if (rs?.owner && a !== X.me()) { const q = btn('edit', label || '역할 주기', () => editRole(a)); q.append(svg('<path d="M14.500 5.500l4 4L9 19l-5 1 1-5z"/>')); q.setAttribute('aria-label', `역할 바꾸기${label ? `: ${label}` : ''}`); rows.unshift(['역할', q]); } else if (label) rows.unshift(['역할', label]); if (a.crown) rows.unshift(['역할', '서버장']);
    for (const [k, v] of rows) { const q = el('dd'); q.append(v); d.append(el('dt', '', k), q); } const pv = el('div', 'pv'); pv.append(c); b.append(pv, h);
    if (a === X.me()) { // 내 닉네임은 눌러서 고칩니다
      const put = () => { const q = btn('ren', null, () => { const f = el('form', 'mo ren'), i = el('input'); i.maxLength = 8; i.value = a.name; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.setAttribute('aria-label', '닉네임'); f.append(i, el('button', '', '저장')); f.onsubmit = e => { e.preventDefault(); const v = clean(i.value, 8); if (!v) return toast('닉네임을 적어주세요'); i.blur(); if (v !== a.name) X.rename(v); put(); }; h.replaceChildren(f); i.focus(); i.select(); }); q.append(nameEl(a), svg('<path d="M14.500 5.500l4 4L9 19l-5 1 1-5z"/>')); q.setAttribute('aria-label', `닉네임 바꾸기: ${a.name}`); h.replaceChildren(q); }; put();
    }
    // 한마디는 캐릭터 옆 말풍선에 나옵니다. 본인은 말풍선을 누르면 다시 고칩니다
    if (a === X.me()) {
      const f = el('form', 'mo'), i = el('input'), go = el('button', '', '저장'); i.maxLength = 10; i.placeholder = '한마디를 적어보세요 (10자)'; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.setAttribute('aria-label', '한마디'); f.append(i, go); b.append(f);
      const talk = () => { const v = clean(store.get('mo', ''), 10); pv.querySelector('.mb')?.remove(); i.value = v; f.hidden = !!v; if (!v) return; const q = btn('mb', v, () => { f.hidden = false; i.focus(); }); q.setAttribute('aria-label', `한마디 고치기: ${v}`); pv.append(q); };
      f.onsubmit = e => { e.preventDefault(); const v = clean(i.value, 10); store.set('mo', v); net.send({ mo: v }); i.blur(); talk(); }; talk();
    } else if (a.mo) pv.append(el('div', 'mb', a.mo)); b.append(d);
    b.append(a === X.me() ? btns(btn('', '닫기', shut)) : btns(btn('', '닫기', shut), btn('go', '미니게임', () => pickGame(a)))); show(b, shut);
  }

  // ---------- 미니게임: 서로의 상태(gm)를 계속 알려주는 방식이라 메시지가 하나 빠져도 맞춰집니다 ----------
  const st = new Map(), asked = new Set(), no = []; let G = null, ask = null, askT = 0;
  const push = () => net.send({ gm: G && { id: G.id, to: G.opp, k: G.k, st: G.st, r: G.r, d: G.d, f: G.first ? 1 : 0 }, no: no.slice(-4), rec: rec() });
  const foe = () => { const g = st.get(G?.opp)?.gm; return g && g.id === G.id ? g : null; }, foeName = () => others.get(G.opp)?.name || G.name;
  const round = (g, r) => g?.d && typeof g.d === 'object' ? g.d[r] : undefined;
  function pickGame(a) {
    if (G) return toast('지금 하는 게임을 먼저 끝내주세요'); if (!others.has(a.peer)) { shut(); return toast('상대가 나갔어요'); }
    const b = el('div', 'box'), g = el('div', 'pickg'), h = el('h2'); h.append(nameEl(a), '님과 미니게임');
    for (const [k, i] of [['rps', 's'], ['word', 'w']]) { const q = btn('', null, () => invite(a, k)); q.append(pixel(i), GAMES[k]); g.append(q); } b.append(h, g, btns(btn('', '닫기', shut))); show(b, shut);
  }
  function start(o) { G = { r: 0, d: {}, ...o }; const p = others.get(G.opp); G.name = p?.name || '친구'; }
  function invite(a, k) {
    if (k === 'word') loadWords();
    start({ id: rid(), opp: a.peer, k, st: 'ask', first: true }); push(); clearTimeout(askT); askT = setTimeout(() => { if (G?.st === 'ask') { quit(); toast('상대가 대답하지 않았어요'); } }, 30000);
    const b = el('div', 'box'); b.append(el('h2', '', GAMES[k]), el('p', '', `${G.name}님의 대답을 기다리고 있어요`), btns(btn('', '취소', quit))); show(b);
  }
  function quit() { G = null; noPick(); clearTimeout(askT); shut(); push(); }
  function accept(peer, g) { ask = null; clearTimeout(askT); start({ id: g.id, opp: peer, k: g.k, st: 'on', first: false }); push(); step(); }
  function heard(peer, s) {
    st.set(peer, s); const g = s.gm, valid = g && typeof g.id === 'string' && Object.hasOwn(GAMES, g.k);
    if (ask && ask.peer === peer && (!valid || g.id !== ask.id)) { ask = null; shut(); toast('상대가 신청을 취소했어요'); }
    if (valid && g.to === X.my && g.st === 'ask' && !asked.has(g.id)) {
      asked.add(g.id); if (asked.size > 200) asked.clear();
      if (G?.st === 'ask' && G.opp === peer) { if (g.id < G.id) return accept(peer, g); return; } // 동시에 신청하면 하나로 합칩니다
      const n = clean(s.n, 8); if (G || ask || !n || !X.me().since) { no.push([g.id, 'busy']); return push(); }
      ask = { peer, id: g.id }; if (g.k === 'word') loadWords(); closeWho(); const b = el('div', 'box'); b.append(el('h2', '', GAMES[g.k]), el('p', '', `${n}님이 같이 하자고 해요`), btns(btn('', '거절', () => { ask = null; no.push([g.id, 'no']); shut(); push(); }), btn('go', '좋아요', () => accept(peer, g)))); show(b);
    }
    if (G && G.opp === peer) {
      if (G.st === 'ask') { const r = (Array.isArray(s.no) ? s.no : []).find(q => q?.[0] === G.id); if (r) { const n = foeName(); quit(); return toast(r[1] === 'busy' ? `${n}님은 다른 일을 하고 있어요` : `${n}님이 다음에 하자고 해요`); } if (foe()?.st === 'on') { G.st = 'on'; clearTimeout(askT); push(); step(); } }
      else { const f = foe(); if (f) { G.met = true; step(); if (G) words(); } else if (G.met) { if (!seen.get(G.id)?.end) toast('상대가 게임을 그만뒀어요'); quit(); } }
    }
  }
  function gone(peer) { st.delete(peer); if (target?.peer === peer) closeWho(); if (ask?.peer === peer) { ask = null; shut(); } if (G?.opp === peer) { if (G.st === 'ask') { quit(); toast('상대가 나갔어요'); } else { if (!seen.get(G.id)?.end) toast('상대가 나가서 게임이 끝났어요'); quit(); } } }
  function step() { // 수락하면 창을 닫고 시작합니다. 진행은 아래 words()가 0.2초마다 살핍니다
    if (!G || G.st !== 'on' || G.said) return; G.said = true; shut(); if (G.k === 'word') loadWords(); words();
  }

  // 가위바위보(3판 2승): 고른 것을 먼저 잠그고(해시), 둘 다 고르면 4초 동안 뜸을 들인 뒤 머리 위에 손을 보여줍니다. 비기면 다시 합니다
  const BEATS = ['가위…', '바위…', '보!'], WAIT = 4000, NEXT = 2300, PICK = 10; let pickEl = null;
  const noPick = () => { pickEl?.remove(); pickEl = null; };
  async function choose(k) { if (!G || G.k !== 'rps' || G.d[G.r] || G.lock) return; noPick(); const g = G, r = g.r; g.lock = true; const p = k + rid(), h = await hash(p); g.lock = false; if (G !== g) return; g.pick = p; g.d[r] = { h }; push(); words(); }
  function picker() { if (pickEl) return; pickEl = el('div'); pickEl.id = 'picks'; for (const k of ['s', 'r', 'p']) { const b = btn('glass', null, () => choose(k)); b.append(pixel(k), HANDS[k]); pickEl.append(b); } const x = btn('glass x', '그만', () => { toast('가위바위보를 그만했어요'); quit(); }); pickEl.append(x); root.append(pickEl); }
  function hands(q, live, now) {
    let m = seen.get(q.id); if (!m) { seen.set(q.id, m = { r: Math.min(q.g[0].r | 0, q.g[1].r | 0), wins: [0, 0], at: now }); X.announce(`${q.p[0].name}님과 ${q.p[1].name}님의 가위바위보를 시작합니다 (3판 2승)`); }
    const me = q.who.indexOf(X.my), own = me >= 0 && G?.id === q.id; q.p.forEach(p => live.add(p));
    if (m.end) return q.p.forEach((p, i) => badge(p, { t: i === m.win ? '승리!' : '아쉬워요', win: i === m.win, s: m.wins[i], h: m.v[i][0], good: i === m.win, bad: i !== m.win }));
    const D = q.g.map(g => round(g, m.r)), ready = D.map(d => typeof d?.h === 'string');
    if (own) { if (G.r !== m.r) { G.r = m.r; G.d = Object.fromEntries(Object.entries(G.d).filter(([k]) => +k >= m.r - 1)); push(); } const d = G.d[m.r]; if (!d && !G.lock) { picker(); if (now - m.at > PICK * 1000) choose('rsp'[Math.random() * 3 | 0]); } if (d && !d.v && ready[1 - me]) { d.v = G.pick; push(); } }
    if (ready[0] && ready[1] && !m.t0) m.t0 = now;
    if (m.t0 && !m.v && !m.chk && D.every(d => typeof d.v === 'string')) { m.chk = true; const v = D.map(d => d.v), r = m.r; Promise.all(v.map(hash)).then(h => { m.chk = false; if (m.r === r) m.v = v.map((x, i) => h[i] === D[i].h && Object.hasOwn(HANDS, x[0]) ? x[0] : '-'); }); }
    const gone = m.t0 ? now - m.t0 : 0, left = Math.max(0, Math.ceil(PICK - (now - m.at) / 1000));
    if (m.v && gone >= WAIT) {
      if (!m.t1) { m.t1 = now; const [a, b] = m.v; m.win = a === b ? -1 : b === '-' || BEAT[a] === b ? 0 : 1; if (m.win >= 0) m.wins[m.win]++; }
      q.p.forEach((p, i) => badge(p, { t: m.win < 0 ? '비겼어요' : i === m.win ? '이겼어요!' : '졌어요', s: m.wins[i], h: m.v[i], good: i === m.win, bad: m.win >= 0 && i !== m.win }));
      if (now - m.t1 > (m.wins.includes(2) ? 1300 : NEXT)) { if (m.wins.includes(2)) { m.end = now; ended(q, m.win, '가위바위보에서 이겼습니다!'); } else { m.r++; m.t0 = m.t1 = 0; m.v = null; m.at = now; } } return;
    }
    q.p.forEach((p, i) => badge(p, m.t0 ? { t: BEATS[Math.min(2, gone / WAIT * 3 | 0)], on: true, s: m.wins[i], h: 'r', shake: true } : ready[i] ? { t: '준비 완료', s: m.wins[i] } : { t: '고르는 중', c: left, s: m.wins[i] }));
  }
  // 게임이 끝나면 누구의 화면에서나 이긴 사람은 신나고, 진 사람은 뿅망치를 맞습니다
  function ended(q, w, how) {
    const [a, b] = [q.p[w], q.p[1 - w]]; X.announce(`${a.name}님이 ${b.name}님을 ${how}`); X.over(a, b); const my = q.who.indexOf(X.my);
    if (my >= 0 && G?.id === q.id) { noPick(); count(my === w ? 1 : -1); const g = G; setTimeout(() => { if (G === g) quit(); }, 4600); }
  }

  // 끝말잇기: 두 사람의 상태만 보고 누구나 같은 진행 상황을 봅니다. 자기 차례에 10초가 지나면 스스로 졌다고 알립니다
  const seen = new Map(), mine = () => G && { id: G.id, to: G.opp, k: G.k, st: G.st, d: G.d, f: G.first ? 1 : 0 }, person = id => id === X.my ? X.me() : others.get(id), badges = new Map();
  function pairs() { const l = [], add = (id, g) => { if (!g || g.st !== 'on' || !Object.hasOwn(GAMES, g.k)) return; const o = g.to === X.my ? mine() : st.get(g.to)?.gm; if (o?.st !== 'on' || o.id !== g.id || o.to !== id || !g.f) return; const a = person(id), b = person(g.to); if (a && b) l.push({ id: g.id, k: g.k, who: [id, g.to], p: [a, b], g: [g, o] }); }; add(X.my, mine()); for (const [id, s] of st) add(id, s.gm); return l; }
  function words() {
    const now = performance.now(), live = new Set();
    for (const q of pairs()) {
      if (q.k === 'rps') { hands(q, live, now); continue; }
      const s = board(...q.g); let m = seen.get(q.id); if (!m) { seen.set(q.id, m = { n: 0, at: now + READY * 1000 }); X.announce(`${q.p[0].name}님과 ${q.p[1].name}님의 끝말잇기를 시작합니다`); if (q.who.includes(X.my)) { X.line('', `번갈아 ${LIMIT}초 안에 채팅으로 이어주세요. 그만하려면 '그만'이라고 쓰면 돼요`); X.openLog(); } }
      if (s.used.length !== m.n) { m.n = s.used.length; m.at = now; }
      const past = (now - m.at) / 1000, left = Math.max(0, Math.min(LIMIT, Math.ceil(LIMIT - past))), my = q.who.indexOf(X.my), last = s.used.at(-1), need = last ? heads(last.at(-1)).join('/') : '';
      if (s.lose >= 0) { X.hint(''); if (!m.end) { m.end = now; X.line('', `${q.p[s.lose].name}님이 ${q.g[s.lose].d.q ? '그만했습니다' : `${LIMIT}초 안에 대답하지 못했습니다`}`); ended(q, 1 - s.lose, '끝말잇기에서 이겼습니다!'); } q.p.forEach((p, i) => { live.add(p); badge(p, { t: i === s.lose ? '아쉬워요' : '승리!', win: i !== s.lose }); }); continue; }
      if (my >= 0 && G?.id === q.id && !m.lost) { if (s.turn === my && past > LIMIT) { m.lost = true; G.d.x = 1; push(); } else if (s.turn !== my && past > LIMIT + 6) { m.lost = true; G.d.y = 1; push(); } }
      q.p.forEach((p, i) => { live.add(p); badge(p, s.turn === i ? { t: need ? `${need}…` : '첫 단어!', c: left, on: true } : { t: '끝말잇기 중' }); });
      if (my >= 0) X.hint(s.turn === my ? (need ? `'${need}'(으)로 시작! ${left}초` : `첫 단어를 써주세요 ${left}초`) : `${q.p[1 - my].name}님 차례예요`);
    }
    for (const [p, b] of badges) if (!live.has(p)) { b.remove(); b.hand?.remove(); badges.delete(p); } if (!G || G.k !== 'rps') noPick(); if (!G || G.k !== 'word' || G.st !== 'on') X.hint('');
    if (seen.size > 60) for (const k of [...seen.keys()].slice(0, 30)) seen.delete(k);
  }
  // 이름 아래에 상태를, 머리 위에 손을 띄웁니다
  function badge(p, o) {
    let b = badges.get(p); if (!b) { b = el('div', 'play'); b.append(el('div', 'chip')); X.tag(p).children[1].append(b); badges.set(p, b); }
    const key = JSON.stringify(o); if (b.dataset.k === key) return; b.dataset.k = key; const c = b.firstChild; c.className = 'chip' + (o.on ? ' on' : '') + (o.win ? ' win' : '') + (o.c <= 3 ? ' hot' : ''); c.textContent = o.t; if (o.c !== undefined) c.append(el('b', '', o.c)); if (o.s !== undefined) { const s = el('span', 'pips'); for (let i = 0; i < 2; i++) s.append(el('i', i < o.s ? 'on' : '')); s.setAttribute('aria-label', `${o.s}승`); c.append(s); }
    b.hand?.remove(); b.hand = null; if (o.h) { b.hand = el('div', 'hand' + (o.shake ? ' shake' : ' show') + (o.good ? ' good' : '') + (o.bad ? ' bad' : '')); b.hand.append(pixel(o.h === '-' ? 'q' : o.h)); }
    if (b.hand) X.tag(p).children[1].prepend(b.hand);
  }
  // 채팅을 보낼 때 물어봅니다. 내 차례의 한 단어면 규칙을 확인하고, 안 맞으면 false를 돌려줘 보내지 않습니다
  function say(t) {
    if (G?.k === 'rps' && G.st === 'on' && (t === '그만' || t === '포기')) { quit(); return true; }
    if (!G || G.k !== 'word' || G.st !== 'on') return true; const q = pairs().find(v => v.id === G.id); if (!q) return true; const s = board(...q.g), my = q.who.indexOf(X.my); if (s.lose >= 0) return true;
    if (t === '그만' || t === '포기') { G.d.x = 1; G.d.q = 1; push(); words(); return true; } if (s.turn !== my || !isWord(t)) return true;
    const w = wrong(t, s.used); if (w) { toast(w); return false; } G.d.w = [...(G.d.w || []), t]; push(); words(); return true;
  }
  const count = w => { if (others.get(G.opp)?.bot) return; const r = rec(); r[w > 0 ? 0 : 1]++; store.set('rec', r); push(); };
  setInterval(() => { if (X.my && X.me()?.since) words(); }, 200);

  // ---------- 방명록 ----------
  let bk = null, panel = null, reply = null, edit = null, menu = null, hold = 0; const opened = new Set(); const dot = $('bbook').querySelector('i');
  const fresh = () => { if (!bk) return; const l = bk.list(), t = l.reduce((m, e) => Math.max(m, e.t), 0); if (panel) store.set('bookSeen.' + bk.owner, t); dot.hidden = !!panel || !l.some(e => e.by !== bk.me && e.t > store.get('bookSeen.' + bk.owner, 0)); };
  const day = t => new Date(t).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }), stamp = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${time(t)}`; };
  const setReply = (e, fix) => { const was = edit; reply = fix ? null : e; edit = fix ? e : null; $('bre').hidden = !e; if (e) $('bre').firstChild.textContent = fix ? '글 수정하기' : `${e.n}님의 글에 댓글 달기`; $('binput').placeholder = e && !fix ? '댓글 남기기' : '방명록 남기기'; if (fix) $('binput').value = e.x; else if (was) $('binput').value = ''; };
  // 내 글을 꾹 누르면 수정과 삭제가 나옵니다. 서버장은 남의 글도 지울 수 있지만 고칠 수는 없습니다
  const closeMenu = () => { menu?.remove(); menu = null; panel?.querySelector('.held')?.classList.remove('held'); };
  function openMenu(e, b) {
    closeMenu(); menu = el('div'); menu.id = 'bmenu'; b.classList.add('held'); navigator.vibrate?.(12);
    if (e.by === bk.me && !e.p) menu.append(btn('', '수정', () => { closeMenu(); setReply(e, true); $('binput').focus(); }));
    const d = btn('del', '삭제', () => { if (d.dataset.s) { closeMenu(); if (edit?.id === e.id || reply?.id === e.id) setReply(null); return bk.del(e.id); } d.dataset.s = 1; d.textContent = '정말 삭제'; }); menu.append(d); panel.append(menu);
    const p = panel.getBoundingClientRect(), r = b.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, up = r.top - h - 8 - p.top; menu.style.left = Math.min(p.width - w - 10, Math.max(10, (e.by === bk.me ? r.right - w : r.left) - p.left)) + 'px'; menu.style.top = (up > 56 ? up : Math.min(p.height - h - 70, r.bottom - p.top + 8)) + 'px';
  }
  function holdable(b, e) {
    if (e.by !== bk.me && !bk.owner) return b; b.classList.add('can'); b.tabIndex = 0; b.setAttribute('aria-haspopup', 'true'); let at = null; const stop = () => { clearTimeout(hold); at = null; b.classList.remove('press'); };
    b.addEventListener('pointerdown', q => { if (q.button) return; stop(); at = [q.clientX, q.clientY]; b.classList.add('press'); b.dataset.held = ''; hold = setTimeout(() => { stop(); b.dataset.held = 1; if (b.isConnected) openMenu(e, b); }, 450); });
    b.addEventListener('pointermove', q => { if (at && Math.hypot(q.clientX - at[0], q.clientY - at[1]) > 9) stop(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop);
    b.addEventListener('contextmenu', q => { q.preventDefault(); if (q.pointerType !== 'touch') { stop(); openMenu(e, b); } }); b.addEventListener('keydown', q => { if (q.key === 'Enter' && !e.p) openMenu(e, b); }); return b;
  }
  // 말풍선 하나. 그림은 메시지로 보낸 사진처럼 보이고, 누르면 크게 봅니다
  const bub = e => { if (!e.p) return holdable(el('div', 'b', clean(e.x, 200)), e); const b = btn('b pic', null, () => { if (b.dataset.held) { b.dataset.held = ''; return; } openPhoto(e.id); }); b.append(picture(e.p)); return holdable(b, e); };
  let album = null, photo = null, pad = null; const pics = () => bk.list().filter(e => e.p), closePhoto = () => { photo?.remove(); photo = null; }, closePad = () => { pad?.remove(); pad = null; };
  function openPhoto(id) { closePhoto(); const l = pics(); if (!l.length) return; photo = makePhoto({ el, btn, svg, list: l, start: id, title: e => nameEl({ name: clean(e.n, 8), crown: e.crown }), when: stamp, can: e => e.by === bk.me || bk.owner, del: async (e, next) => { closePhoto(); await bk.del(e.id); if (next) openPhoto(next); }, close: closePhoto }); root.append(photo); photo.ready(); }
  function setAlbum(v) { closeMenu(); album = v; panel.classList.toggle('album', v); $('bttl').textContent = v ? '그림' : '방명록'; $('bpic').classList.toggle('on', v); $('bpic').setAttribute('aria-label', v ? '글 보기' : '그림만 보기'); if (v) grid(); else $('bmsgs').scrollTop = $('bmsgs').scrollHeight; }
  function grid() { const G = $('bgrid'), l = pics(); G.textContent = ''; const g = el('div', 'gr'); for (const e of [...l].reverse()) { const b = btn('', null, () => openPhoto(e.id)); b.append(picture(e.p)); b.setAttribute('aria-label', `${clean(e.n, 8)}님의 그림`); g.append(b); } G.append(l.length ? g : el('p', 'empty', '아직 그림이 없어요'), l.length ? el('p', 'cnt', `그림 ${l.length}장`) : ''); }
  function openPad() { closeMenu(); if (edit) setReply(null); $('binput').blur(); closePad(); pad = makePad({ el, btn, svg, toast, close: closePad, send: async p => { const to = reply?.id; if (to) opened.add(to); setReply(null); closePad(); const sent = await bk.add(X.me().name, '', { to, p }); draw(!to); if (!sent) toast('지금은 연결이 끊겨서, 다시 연결되면 친구에게 보여요'); } }); panel.append(pad); }
  function draw(down, keep) {
    fresh(); if (!panel) return; closeMenu(); if (album) grid(); const M = $('bmsgs'), l = bk.list(), low = down || !keep && M.scrollHeight - M.scrollTop - M.clientHeight < 60, top = M.scrollTop; M.textContent = ''; let last = '';
    const roots = l.filter(e => !e.to), ids = new Set(roots.map(e => e.id)), kids = {}; for (const e of l) if (e.to && ids.has(e.to)) (kids[e.to] ||= []).push(e);
    const nm = e => { const n = el('div', 'n'); n.append(nameEl({ name: clean(e.n, 8), crown: e.crown })); return n; }, foot = e => { const f = el('div', 'f'); f.append(el('span', '', stamp(e.t) + (e.u ? ' · 수정됨' : ''))); const n = kids[e.id]?.length; f.append(n ? btn('fold', `댓글 ${n}개 ${opened.has(e.id) ? '접기' : '보기'}`, () => { opened.has(e.id) ? opened.delete(e.id) : opened.add(e.id); if (reply?.id === e.id) setReply(null); draw(false, true); }) : btn('', '댓글', () => { setReply(e); $('binput').focus(); })); return f; };
    for (const e of roots) { const d = day(e.t); if (d !== last) { M.append(el('div', 'day', d)); last = d; } const g = el('div', 'g' + (e.by === bk.me ? ' mine' : '')); g.append(nm(e), bub(e), foot(e)); if (kids[e.id] && opened.has(e.id)) {
      const c = el('div', 'c'); for (const k of kids[e.id]) { const q = el('div', 'k' + (k.by === bk.me ? ' own' : '')), h = nm(k); h.append(el('em', '', (day(k.t) === d ? time(k.t) : stamp(k.t)) + (k.u ? ' · 수정됨' : ''))); q.append(h, bub(k)); c.append(q); }
      c.append(btn('more', '댓글 달기', () => { setReply(e); $('binput').focus(); })); g.append(c); } M.append(g); }
    if (!roots.length) M.append(el('p', 'empty', '아직 글이 없어요. 첫 방명록을 남겨보세요')); M.scrollTop = low ? M.scrollHeight : top;
  }
  const vv = self.visualViewport, fit = () => { if (!panel || !vv) return; const kb = document.documentElement.clientHeight - vv.height > 120; panel.style.top = kb ? vv.offsetTop + 8 + 'px' : ''; panel.style.bottom = 'auto'; panel.style.height = kb ? vv.height - 16 + 'px' : ''; if (!kb) panel.style.bottom = ''; const M = $('bmsgs'); if (kb && !reply && !edit) M.scrollTop = M.scrollHeight; }; vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  const closeBook = () => { clearTimeout(hold); closeMenu(); closePhoto(); closePad(); fresh(); panel?.remove(); panel = null; album = false; reply = edit = null; $('bbook').classList.remove('on'); $('bbook').setAttribute('aria-expanded', false); fresh(); };
  // 방명록 밖을 누르면 닫힙니다 (아이콘은 자기가 열고 닫습니다)
  document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target)) closeMenu(); if (panel && !photo?.contains(e.target) && !panel.contains(e.target) && !$('bbook').contains(e.target)) closeBook(); }, true);
  $('bbook').onclick = () => {
    if (panel) return closeBook(); if (!bk) return toast('방명록을 불러오는 중이에요'); X.closePops(); closeWho(); panel = el('div'); panel.id = 'book'; $('bbook').classList.add('on'); $('bbook').setAttribute('aria-expanded', true); const h = el('header'), t = el('div'), M = el('div'), R = el('div'), f = el('form'), i = el('input'), s = el('button'); M.id = 'bmsgs'; R.id = 'bre'; R.hidden = true; f.id = 'bform'; i.id = 'binput'; i.maxLength = 200; i.autocomplete = 'off'; i.enterKeyHint = 'send'; i.setAttribute('aria-label', '방명록 글'); s.append(svg('<path d="M12 19V5M6 11l6-6 6 6"/>')); s.setAttribute('aria-label', '남기기'); s.addEventListener('pointerdown', e => e.preventDefault());
    const T = el('b', '', '방명록'), P = btn('', null, () => setAlbum(!album)), G = el('div'), D = btn('dr', null, openPad); T.id = 'bttl'; P.id = 'bpic'; G.id = 'bgrid'; P.append(svg('<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="M4 16.500l4.500-4.500 4 4 2.500-2.500 5 4.500"/><circle cx="15.500" cy="9.300" r="1.200"/>')); P.setAttribute('aria-label', '그림만 보기'); D.append(svg('<path d="M14.500 5.500l4 4L9 19l-5 1 1-5zM12.500 7.500l4 4"/>')); D.setAttribute('aria-label', '그림 그리기'); t.append(T); h.append(t, P); const x = btn('', '✕', () => setReply(null)); x.setAttribute('aria-label', '취소'); R.append(el('span'), x); f.append(D, i, s); panel.append(h, M, G, R, f); root.append(panel); setReply(null);
    f.onsubmit = async e => { e.preventDefault(); const v = clean(i.value, 200); if (!v) return; const to = reply?.id, fix = edit?.id; if (to) opened.add(to); setReply(null); i.value = ''; const sent = fix ? await bk.edit(fix, { x: v }) : await bk.add(X.me().name, v, { to }); draw(!to && !fix); if (!sent) toast('지금은 연결이 끊겨서, 다시 연결되면 친구에게 보여요'); }; draw(true); fit();
  };
  addEventListener('keydown', e => { if (photo && /^Arrow(Left|Right)$/.test(e.key)) photo.move(e.key === 'ArrowLeft' ? -1 : 1); if (e.key === 'Escape') { if (photo) closePhoto(); else if (pad) closePad(); else if (menu) closeMenu(); else if (panel) closeBook(); else if (veil && !G && !ask) shut(); closeWho(); } });

  return { openBook: () => { if (!panel) $('bbook').click(); }, who, closeWho, at: () => target, place, heard, gone, rec, say, open: () => !!(panel || veil), my: () => X.my, book(b, my, r, uid) { bk = b; X.my = my; b.on(() => draw()); rs = r; myUid = uid; r.on(rolesChanged); } };
}
