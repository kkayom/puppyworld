// 링크만으로 함께 노는 버전의 접속부. 공개 MQTT 중계 서버 여러 곳에 동시에 보내고, 먼저 온 것만 씁니다.
// 파크 번호(#뒤 16글자)는 주인 공개키의 해시입니다. 대화와 움직임은 이 번호에서 만든 열쇠로 암호화하고, 가구 배치는 주인 서명이 있어야 받습니다.
import mqttLib from './mqtt.js';
const mqtt = mqttLib.connect ? mqttLib : mqttLib.default;
const RELAYS = self.PUPPY_RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const te = new TextEncoder(), td = new TextDecoder(), EC = { name: 'ECDSA', namedCurve: 'P-256' }, SG = { name: 'ECDSA', hash: 'SHA-256' };
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sha = s => crypto.subtle.digest('SHA-256', typeof s === 'string' ? te.encode(s) : s);
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const idOf = async pub => b64(await sha(un64(pub))).slice(0, 16);

async function open() {
  let own = ls.get('puppy.own'), asked = (location.hash.match(/^#([\w-]{16})$/) || [])[1];
  if (!asked && !own) {
    const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']), pub = b64(await crypto.subtle.exportKey('raw', k.publicKey));
    own = { id: await idOf(pub), pub, jwk: await crypto.subtle.exportKey('jwk', k.privateKey) }; ls.set('puppy.own', own);
  }
  const id = asked || own.id, owner = own?.id === id;
  if (!asked) history.replaceState(null, '', '#' + id);
  const signKey = owner ? await crypto.subtle.importKey('jwk', own.jwk, EC, false, ['sign']) : null;
  const key = await crypto.subtle.importKey('raw', await sha('puppy-key:' + id), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = 'puppyworld/' + b64(await sha('puppy-topic:' + id)).slice(0, 24);
  const seal = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return u; };
  const unseal = async u => JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12))));

  const my = b64(crypto.getRandomValues(new Uint8Array(9))), peers = new Map(), left = new Map(), state = {};
  let seq = 0, peersCb = null, connCb = null, ready = false, timer = 0, lastSent = 0, layT = 0, layCb = null, layNow = null;
  const clients = RELAYS.map(u => mqtt.connect(u, { clientId: 'pw_' + my + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 30, reconnectPeriod: 4000, connectTimeout: 10000 }));
  const up = () => clients.some(c => c.connected);
  const out = (t, u, o) => { for (const c of clients) if (c.connected) c.publish(t, u, o); };
  const post = async extra => { lastSent = Date.now(); const n = ++seq; out(topic, await seal({ i: my, n, p: state, ...extra }), { qos: 0 }); };
  const queue = () => { if (!ready || timer) return; timer = setTimeout(() => { timer = 0; post(); }, Math.max(0, 125 - (Date.now() - lastSent))); };
  const wrap = o => ({ peer: o.i, sameTab: false, presence: o.p });
  const drop = i => { const o = peers.get(i); if (!o) return; peers.delete(i); left.set(i, o.n); peersCb?.({ joined: [], updated: [], left: [wrap(o)] }); };

  async function hear(u) {
    const m = await unseal(u); if (!m || m.i === my || typeof m.i !== 'string' || !Number.isFinite(m.n) || !m.p || typeof m.p !== 'object') return;
    const old = peers.get(m.i); if (m.n <= (old?.n ?? left.get(m.i) ?? 0)) return;
    if (m.bye) { if (old) { old.n = m.n; drop(m.i); } else left.set(m.i, m.n); return; }
    if (!old && peers.size >= 30) return;
    const o = { i: m.i, n: m.n, p: m.p, at: Date.now() }; peers.set(m.i, o);
    peersCb?.({ joined: old ? [] : [wrap(o)], updated: old ? [wrap(o)] : [], left: [] });
    if (!old) queue();
  }
  async function hearLayout(u) {
    const m = await unseal(u); if (owner || !(m.t > layT) || await idOf(m.pub) !== id) return;
    const pub = await crypto.subtle.importKey('raw', un64(m.pub), EC, false, ['verify']);
    if (!await crypto.subtle.verify(SG, pub, un64(m.sig), te.encode(m.t + m.json)) || !(m.t > layT)) return;
    layT = m.t; layNow = m.json; layCb?.(shot(m.json));
  }
  const shot = json => ({ exists: true, metadata: {}, data: () => ({ json }) });
  async function sendLayout(json, one) {
    const t = Date.now(), sig = b64(await crypto.subtle.sign(SG, signKey, te.encode(t + json))), u = await seal({ t, json, pub: own.pub, sig });
    if (one) one.publish(topic + '/home', u, { qos: 1, retain: true }); else out(topic + '/home', u, { qos: 1, retain: true });
  }
  for (const c of clients) {
    c.on('connect', () => { c.subscribe([topic, topic + '/home'], () => { if (ready) post(); }); const v = ls.get('puppy.layout'); if (owner && v) sendLayout(JSON.stringify(v), c); connCb?.(true); });
    c.on('close', () => connCb?.(up())); c.on('error', () => {});
    c.on('message', (t, u) => { (t === topic ? hear(new Uint8Array(u)) : hearLayout(new Uint8Array(u))).catch(() => {}); });
  }
  setInterval(() => { const now = Date.now(); if (ready && now - lastSent > 3500) post(); for (const o of [...peers.values()]) if (now - o.at > 14000) drop(o.i); }, 1500);
  addEventListener('pagehide', () => { if (ready) post({ bye: 1 }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { for (const c of clients) if (!c.connected) c.reconnect(); if (ready) post(); } });

  const link = location.origin + location.pathname + '#' + id;
  return {
    owner, link,
    room: { presence: async p => { Object.assign(state, p); if (state.n) ready = true; queue(); }, onPeers(f) { peersCb = f; if (peers.size) f({ joined: [...peers.values()].map(wrap), updated: [], left: [] }); }, onConnection(f) { connCb = f; f(up()); } },
    user: { canEdit: async () => owner, id: async () => null },
    db: { doc: () => ({ set: async v => sendLayout(v.json), get: async () => ({ exists: false }), onSnapshot(f) { layCb = f; if (layNow) f(shot(layNow)); } }) },
  };
}
const opened = open(); opened.catch(e => console.error(e));
// 주소의 파크 번호가 바뀌면 그 파크로 새로 들어갑니다
addEventListener('hashchange', () => location.reload());
self.puppyWeb = { opened, why: { wait: '친구들과 연결하는 중이에요', on: '연결됐어요. 친구 초대 버튼으로 링크를 보내보세요', off: '연결하지 못했어요. 새로고침해주세요' } };
self.claude = { use: async n => (await opened.catch(() => null))?.[n] ?? null };
