// 배경 음악: 유튜브 공식 플레이어를 씁니다 (볼륨 조절이 됩니다). 한 파크 사람들은 같은 곡의 같은 부분을 함께 듣습니다. 저마다 자기 플레이어로 틀고, 곡과 위치만 서로 맞춥니다
export const SONGS = [
  ['DC13_hnbzCA', 'Y (Please Tell Me Why)', '프리스타일'],
  ['2uyHtg56yTY', '몽환의 숲', '키네틱 플로우'],
  ['N04Dyh8eNIk', '칵테일 사랑', '서영은, 김연우'],
  ['2Zz1AoPgqas', 'Lucky', 'Britney Spears'],
  ['sgnjnNI5ktQ', '오리 날다', '체리필터'],
  ['wt2qlecXbUc', '버블 러브', 'MC몽, 서인영'],
  ['QiT1IPbVFNk', 'This Time', '원더걸스'],
  ['atz_aZA3rf0', 'Because Of You', 'Ne-Yo'],
  ['oGB7aXa_f-s', '사랑과 전쟁', '다비치'],
  ['AAhaf3whMV4', 'V.I.P', '바다'],
  ['vzOkSorDxK4', '사랑해', '마이티 마우스, 윤은혜'],
  ['bGrC2mSK3bQ', 'My Man', '다비치'],
  ['ORHR-ZA4RyM', "I Don't Care", '2NE1'],
  ['6Wx0j08LGfE', 'SWEETY', '이지혜, 장석현 외'],
  ['NFFgRRLInD4', 'TTL', '티아라, 초신성'],
  ['VuknJzeqXZM', 'I Need A Girl', '태양, G-DRAGON'],
  ['WLbJwpDBms0', '누난 너무 예뻐 (Replay)', '샤이니'],
  ['9ki5T8T9KLU', '알고있나요', '썸데이'],
  ['ib-o3OZfqy4', '광대', '리쌍, BMK'],
  ['px0VzypT79s', '첫사랑', '태사비애, Baby G'],
  ['BYxpQSwhR6E', '잊혀지다', '원써겐, 주보라'],
  ['sPgaPmy54tI', '이별후애', '원써겐, 주보라'],
];
// 섞는 번호 k가 같으면 누구의 기기에서나 같은 순서가 나옵니다. 한 바퀴 돌 때까지 같은 곡은 다시 나오지 않습니다
export function order(k) { let s = k >>> 0; const r = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, a = SONGS.map((_, j) => j); for (let j = a.length - 1; j > 0; j--) { const q = r() * (j + 1) | 0; [a[j], a[q]] = [a[q], a[j]]; } return a; }
export function makeBgm({ holder, state, volume = .35 }) {
  // i 곡(v가 있으면 직접 넣은 유튜브 영상), k 섞는 번호, n 곡이 바뀐 횟수. n이 큰 쪽이 지금 파크에서 나오는 노래입니다
  let k = Math.random() * 1e9 | 0, i = order(k)[0], n = 0, p = null, playing = false, want = false, vol = volume, fails = 0, from = 0, seekAt = 0, stuck = false, muted = false, v = ''; const crowd = new Map(), vid = () => v || SONGS[i][0], title = () => { if (!v) return SONGS[i][1]; const d = p?.getVideoData?.(); return d?.video_id === v && d.title || '유튜브 영상'; }, key = b => String(b.i).padStart(3, '0') + b.v, now = () => performance.now();
  const tell = () => state({ playing, want, song: v ? -1 : i, title: title(), muted }), set = () => { if (!p) return; p.setVolume(Math.round(vol * 100)); muted ? p.mute?.() : p.unMute?.(); }, pos = () => playing ? p.getCurrentTime?.() || 0 : 0, at = b => b.p + (now() - b.t) / 1000;
  const lead = () => { let b = null; for (const c of crowd.values()) if (c.on && now() - c.t < 15000 && (!b || c.n > b.n || c.n === b.n && (key(c) > key(b) || key(c) === key(b) && at(c) > at(b)))) b = c; return b; };
  const start = (s = 0) => { stuck = false; playing = false; from = s; tell(); if (!p) return load(); p.loadVideoById({ videoId: vid(), startSeconds: s }); };
  const top = () => Math.max(n, 0, ...[...crowd.values()].map(c => c.n)), change = (j, x = '') => { n = top() + 1; i = j; v = x; want = true; start(); };
  const next = () => { const o = order(k), j = o.indexOf(i) + 1; if (j < o.length) return change(o[j]); k = k + 1; const q = order(k); change(q[0] === i ? q[1] : q[0]); };
  const join = b => { i = b.i; v = b.v; n = b.n; k = b.k; want = true; seekAt = now(); start(at(b)); };
  function sync() { // 새 곡이면 따라가고, 같은 곡인데 뒤처졌으면 앞선 사람에게 맞춥니다
    const b = lead(); if (!want || !b) return; if (b.n > n || b.n === n && key(b) > key({ i, v })) return join(b); if (b.n === n && key(b) === key({ i, v }) && playing && !stuck && at(b) - pos() > 3 && now() - seekAt > 10000) { seekAt = now(); p.seekTo(at(b), true); }
  }
  setInterval(() => { if (playing && !n && !lead() && pos() > 5) n = 1; sync(); }, 2000); // 먼저 듣고 있는 사람이 없을 때만 내 노래가 파크의 노래가 됩니다
  function load() {
    if (load.done) return; load.done = true; const old = self.onYouTubeIframeAPIReady; self.onYouTubeIframeAPIReady = () => { old?.(); const d = document.createElement('div'); holder.replaceChildren(d); const first = vid(), q = new YT.Player(d, { width: 200, height: 200, videoId: vid(), playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: {
      onReady() { p = q; set(); if (want) { if (first !== vid() || from) start(from); else p.playVideo(); } tell(); },
      onStateChange({ data: s }) { if (s === 1) { fails = 0; set(); playing = want = true; tell(); } else if (s === 2) { playing = want = false; tell(); } else if (s === 0 && want) { playing = false; next(); } },
      onError() { playing = false; const b = lead(); if (v && want) state({ bad: true }); if (b && b.n === n && key(b) === key({ i, v })) stuck = true; else if (++fails < 6 && want) return next(); else want = false; tell(); }, // 나만 못 트는 곡이면 다음 곡을 기다리고, 아니면 건너뜁니다
    } }); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = () => { load.done = false; want = false; tell(); }; document.head.append(s);
  }
  function on() { const b = lead(); if (b) return join(b); want = true; load(); if (p) p.getVideoData?.().video_id === vid() || !p.getVideoData ? p.playVideo() : start(); tell(); } // 듣는 사람이 있으면 같이 듣고, 혼자면 멈춘 곳부터 이어서 틉니다
  function off() { want = playing = false; p?.pauseVideo(); tell(); }
  return { load, on, off, mute(v) { muted = v; set(); tell(); }, get muted() { return muted; }, // 음소거해도 노래는 모두와 같은 곳에서 계속 흐릅니다
    song: j => change(j), video: x => change(i, x), next, volume(v) { vol = v; set(); }, get playing() { return playing; }, get want() { return want; }, get stuck() { return stuck; },
    air: { toJSON: () => ({ on: playing && n > 0 ? 1 : 0, i, v, n, k, p: +pos().toFixed(1) }) }, // 상태를 보내는 순간의 재생 위치가 담깁니다
    hear(id, b) { if (!b || !Number.isInteger(b.i) || !SONGS[b.i] || !Number.isInteger(b.n) || b.n < 0 || b.n > 1e6 || !Number.isInteger(b.k) || !Number.isFinite(b.p) || b.p < 0 || b.p > 36000) return; crowd.set(id, { i: b.i, v: typeof b.v === 'string' && /^[\w-]{11}$/.test(b.v) ? b.v : '', n: b.n, k: b.k, p: b.p, on: !!b.on, t: now() }); sync(); }, gone(id) { crowd.delete(id); } };
}
