// 링크만으로 함께 노는 버전의 접속부. 공개 MQTT 중계 서버 여러 곳에 동시에 보내고, 먼저 온 것만 씁니다.
// 파크 번호(#뒤 16글자)는 주인 공개키의 해시입니다. 대화와 움직임은 이 번호에서 만든 열쇠로 암호화하고, 가구 배치는 주인 서명이 있어야 받습니다.
import mqttLib from './mqtt.js';
import { OK as PIC } from './doodle.js';
const mqtt = mqttLib.connect ? mqttLib : mqttLib.default;
const RELAYS = self.PUPPY_RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const te = new TextEncoder(), td = new TextDecoder(), EC = { name: 'ECDSA', namedCurve: 'P-256' }, SG = { name: 'ECDSA', hash: 'SHA-256' };
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sha = s => crypto.subtle.digest('SHA-256', typeof s === 'string' ? te.encode(s) : s);
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const idOf = async pub => b64(await sha(un64(pub))).slice(0, 16);

// 퍼피월드는 하나뿐입니다. 여기에 서버장의 파크 번호(공유 링크의 # 뒤 16글자)를 적으면, 어떤 주소로 들어와도 모두 이 파크로 모입니다
const HOME = self.PUPPY_HOME ?? '';
async function open() {
  let own = ls.get('puppy.own'), asked = (location.hash.match(/^#([\w-]{16})$/) || [])[1];
  if (!own) { // 기기마다 열쇠를 하나 갖습니다. 내 파크의 주인 증명과 방명록 서명에 씁니다
    const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']), pub = b64(await crypto.subtle.exportKey('raw', k.publicKey));
    own = { id: await idOf(pub), pub, jwk: await crypto.subtle.exportKey('jwk', k.privateKey) }; ls.set('puppy.own', own);
  }
  const id = HOME || asked || own.id, owner = own?.id === id;
  if (asked !== id) history.replaceState(null, '', location.pathname + location.search + '#' + id);
  const signKey = await crypto.subtle.importKey('jwk', own.jwk, EC, false, ['sign']);
  const sign = async t => b64(await crypto.subtle.sign(SG, signKey, te.encode(t)));
  const check = async (pub, sig, t) => { try { return await crypto.subtle.verify(SG, await crypto.subtle.importKey('raw', un64(pub), EC, false, ['verify']), un64(sig), te.encode(t)); } catch { return false; } };
  const key = await crypto.subtle.importKey('raw', await sha('puppy-key:' + id), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = 'puppyworld/' + b64(await sha('puppy-topic:' + id)).slice(0, 24);
  const seal = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return u; };
  const unseal = async u => JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12))));

  const my = b64(crypto.getRandomValues(new Uint8Array(9))), peers = new Map(), left = new Map(), state = {};
  let seq = 0, peersCb = null, connCb = null, ready = false, timer = 0, lastSent = 0, layT = 0, layCb = null, layNow = null;
  // 접속한 사람마다 기기 열쇠로 자기 증명을 보냅니다. 서버장 왕관과 역할이 이것으로 사람을 알아봅니다
  const crown = { pub: own.pub, sig: await sign('owner:' + id + ':' + my) }, known = new Map();
  const whois = async m => { if (!m.c || typeof m.c.pub !== 'string') return ''; if (!known.has(m.i)) known.set(m.i, await check(m.c.pub, m.c.sig, 'owner:' + id + ':' + m.i) ? await idOf(m.c.pub).catch(() => '') : ''); return known.get(m.i); };
  const clients = RELAYS.map(u => mqtt.connect(u, { clientId: 'pw_' + my + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 30, reconnectPeriod: 4000, connectTimeout: 10000 }));
  const up = () => clients.some(c => c.connected);
  const out = (t, u, o) => { for (const c of clients) if (c.connected) c.publish(t, u, o); };
  const post = async extra => { lastSent = Date.now(); const n = ++seq; out(topic, await seal({ i: my, n, p: state, c: crown, ...extra }), { qos: 0 }); };
  const queue = () => { if (!ready || timer) return; timer = setTimeout(() => { timer = 0; post(); }, Math.max(0, 125 - (Date.now() - lastSent))); };
  const wrap = o => ({ peer: o.i, sameTab: false, presence: o.p, owner: o.own, uid: o.uid });
  const drop = i => { const o = peers.get(i); if (!o) return; peers.delete(i); left.set(i, o.n); peersCb?.({ joined: [], updated: [], left: [wrap(o)] }); };

  async function hear(u) {
    const m = await unseal(u); if (!m || m.i === my || typeof m.i !== 'string' || !Number.isFinite(m.n) || !m.p || typeof m.p !== 'object') return;
    const uid = await whois(m), own = uid === id, old = peers.get(m.i); if (m.n <= (old?.n ?? left.get(m.i) ?? 0)) return;
    if (m.bye) { if (old) { old.n = m.n; drop(m.i); } else left.set(m.i, m.n); return; }
    if (!old && peers.size >= 30) return;
    const o = { i: m.i, n: m.n, p: m.p, own, uid, at: Date.now() }; peers.set(m.i, o);
    peersCb?.({ joined: old ? [] : [wrap(o)], updated: old ? [wrap(o)] : [], left: [] });
    if (!old) queue();
  }
  // 서버장이 없어도 꾸민 모습이 남도록, 다녀간 기기마다 서명된 배치 사본을 두고 서버에서 사라졌으면 다시 올립니다
  const hadHome = new Set(), copy = owner ? null : ls.get('puppy.home.' + id);
  async function hearLayout(u, c) {
    if (c) hadHome.add(c); const m = u.json ? u : await unseal(u); if (owner || !(m.t > layT) || await idOf(m.pub) !== id) return;
    const pub = await crypto.subtle.importKey('raw', un64(m.pub), EC, false, ['verify']);
    if (!await crypto.subtle.verify(SG, pub, un64(m.sig), te.encode(m.t + m.json)) || !(m.t > layT)) return;
    layT = m.t; layNow = m.json; layCb?.(shot(m.json)); ls.set('puppy.home.' + id, { t: m.t, json: m.json, pub: m.pub, sig: m.sig });
  }
  const shot = json => ({ exists: true, metadata: {}, data: () => ({ json }) });
  async function sendLayout(json, one) {
    const t = Date.now(), sig = b64(await crypto.subtle.sign(SG, signKey, te.encode(t + json))), u = await seal({ t, json, pub: own.pub, sig });
    if (one) one.publish(topic + '/home', u, { qos: 1, retain: true }); else out(topic + '/home', u, { qos: 1, retain: true });
  }

  // ---------- 방명록과 표지판: 글 하나가 중계 서버에 남는 메시지 하나입니다. 다녀간 기기마다 사본을 두고, 서버에서 사라진 글은 다시 올립니다 ----------
  const line = e => JSON.stringify([id, e.id, e.to || '', e.n, e.t, e.x, ...(e.u ? [e.u] : []), ...(e.s ? [e.s] : []), ...(e.p ? [e.p] : [])]), tagB = m => m.d ? 'x' + m.d : m.e.id + ':' + (m.e.u || 0); // u는 고친 시각, s는 표지판 자리, p는 그림
  async function makeShelf(seg, max, okS, okP = p => p === undefined, only = false) {
    const store = 'puppy.' + seg + '.' + id, all = new Map(), kept = new Map(clients.map(c => [c, new Set()])); let cb = null, saveB = 0;
    async function keep(m, fresh) {
      if (!m || typeof m.pub !== 'string' || typeof m.sig !== 'string') return false; const by = await idOf(m.pub).catch(() => ''), k = m.d || m.e?.id; if (typeof k !== 'string' || !/^[\w-]{12}$/.test(k) || only && by !== id) return false;
      const cur = all.get(k);
      if (m.d) { if (cur?.m.d || !await check(m.pub, m.sig, 'del:' + id + ':' + k) || (by !== id && cur && cur.by !== by)) return !!cur?.m.d; all.set(k, { m, by }); }
      else {
        const e = m.e, newer = v => v && !v.m.d && v.by === by && v.m.e.t === e.t && (v.m.e.to || '') === (e.to || '') && Number.isFinite(e.u) && e.u > (v.m.e.u || 0) && e.u < Date.now() + 6e5; // 글쓴이만 고칠 수 있습니다
        if (cur && !newer(cur) && !(cur.m.d && cur.by !== id && cur.by !== by)) return !cur.m.d;
        if (typeof e.x !== 'string' || !(e.x || e.p) || !okP(e.p) || e.x.length > max || typeof e.n !== 'string' || !e.n || e.n.length > 8 || !Number.isFinite(e.t) || e.t > Date.now() + 6e5 || (e.to && typeof e.to !== 'string') || !okS(e.s) || !await check(m.pub, m.sig, line(e))) return false;
        const now = all.get(k); if (now && now !== cur && !newer(now)) return true; all.set(k, { m, by });
      }
      clearTimeout(saveB); saveB = setTimeout(() => { ls.set(store, [...all.values()].map(v => v.m).slice(-400)); cb?.(); }, fresh ? 0 : 150); return true;
    }
    const put = async (m, one) => { const u = await seal(m), t = topic + '/' + seg + '/' + (m.d || m.e.id), o = { qos: 1, retain: true }; if (one) one.publish(t, u, o); else out(t, u, o); };
    const send = async e => { const m = { e, pub: own.pub, sig: await sign(line(e)) }; await keep(m, true); await put(m); return up(); };
    for (const m of ls.get(store) || []) await keep(m);
    return {
      seg, me: own.id, owner, on(f) { cb = f; f(); }, newId: () => b64(crypto.getRandomValues(new Uint8Array(9))),
      list: () => [...all.values()].filter(v => !v.m.d).map(v => ({ ...v.m.e, by: v.by, crown: v.by === id })).sort((a, b) => a.t - b.t),
      add(n, x, { to, s, p, id: k } = {}) { const e = { id: k || this.newId(), n, t: Date.now(), x }; if (to) e.to = to; if (s) e.s = s; if (p) e.p = p; return send(e); },
      async edit(k, p) { const o = all.get(k); if (o && !o.m.d && o.by === own.id) return send({ ...o.m.e, ...p, u: Math.max(Date.now(), (o.m.e.u || 0) + 1) }); },
      async del(k) { const m = { d: k, pub: own.pub, sig: await sign('del:' + id + ':' + k) }; await keep(m, true); await put(m); },
      open(c) { kept.get(c).clear(); setTimeout(() => { if (c.connected) for (const v of all.values()) if (!kept.get(c).has(tagB(v.m))) put(v.m, c); }, 6000); },
      hear(c, t, m) { if (t !== topic + '/' + seg + '/' + (m.d || m.e?.id)) return; kept.get(c).add(tagB(m)); return keep(m); },
    };
  }
  { const old = ls.get('puppy.book.' + id); if (old && !ls.get('puppy.gb.' + id)) ls.set('puppy.gb.' + id, old); } // 예전 이름으로 저장된 사본 옮기기
  const num = v => Number.isFinite(v) && Math.abs(v) < 20, shelves = [await makeShelf('gb', 200, s => s === undefined, p => p === undefined || typeof p === 'string' && PIC.test(p)), await makeShelf('sg', 40, s => Array.isArray(s) && s.length === 4 && (s[0] === 'in' || s[0] === 'out') && num(s[1]) && num(s[2]) && [0, 1, 2, 3].includes(s[3])), await makeShelf('rl', 10, s => s === undefined, undefined, true)]; // rl은 역할: 서버장이 서명한 것만 받습니다
  for (const c of clients) {
    c.on('connect', () => { if (!owner) { hadHome.delete(c); setTimeout(async () => { const h = ls.get('puppy.home.' + id); if (h && c.connected && !hadHome.has(c)) c.publish(topic + '/home', await seal(h), { qos: 1, retain: true }); }, 6000); } for (const h of shelves) h.open(c); c.subscribe([topic, topic + '/home', ...shelves.map(h => topic + '/' + h.seg + '/+')], () => { if (ready) post(); }); const v = ls.get('puppy.layout'); if (owner && v) sendLayout(JSON.stringify(v), c); connCb?.(true); });
    c.on('close', () => connCb?.(up())); c.on('error', () => {});
    c.on('message', (t, u) => { (t === topic ? hear(new Uint8Array(u)) : t.endsWith('/home') ? hearLayout(new Uint8Array(u), c) : unseal(new Uint8Array(u)).then(m => shelves.find(h => t.startsWith(topic + '/' + h.seg + '/'))?.hear(c, t, m))).catch(() => {}); });
  }
  setInterval(() => { const now = Date.now(); if (ready && now - lastSent > 3500) post(); for (const o of [...peers.values()]) if (now - o.at > 14000) drop(o.i); }, 1500);
  addEventListener('pagehide', () => { if (ready) post({ bye: 1 }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { for (const c of clients) if (!c.connected) c.reconnect(); if (ready) post(); } });

  if (copy?.json) hearLayout(copy).catch(() => {});
  const link = location.origin + location.pathname + '#' + id;
  return {
    owner, link, my, book: shelves[0], signs: shelves[1], roles: shelves[2], uid: own.id,
    room: { presence: async p => { Object.assign(state, p); if (state.n) ready = true; queue(); }, onPeers(f) { peersCb = f; if (peers.size) f({ joined: [...peers.values()].map(wrap), updated: [], left: [] }); }, onConnection(f) { connCb = f; f(up()); } },
    user: { canEdit: async () => owner, id: async () => null },
    db: { doc: () => ({ set: async v => sendLayout(v.json), get: async () => ({ exists: false }), onSnapshot(f) { layCb = f; if (layNow) f(shot(layNow)); } }) },
  };
}
const opened = open(); opened.catch(e => console.error(e));
// 주소의 파크 번호가 바뀌면 그 파크로 새로 들어갑니다
addEventListener('hashchange', () => location.reload());
self.puppyWeb = { opened, why: { wait: '친구들과 연결하는 중이에요', on: '지금은 나 혼자예요. 친구 초대 버튼으로 링크를 보내보세요', off: '연결하지 못했어요. 새로고침해주세요' } };
self.claude = { use: async n => (await opened.catch(() => null))?.[n] ?? null };
