// 배경 음악: 유튜브 공식 플레이어를 씁니다 (볼륨 조절이 됩니다). 들어올 때마다 순서를 새로 섞고, 한 바퀴 돌 때까지 같은 곡은 다시 나오지 않습니다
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
export function shuffled(n, last = -1) { const a = Array.from({ length: n }, (_, k) => k); for (let k = n - 1; k > 0; k--) { const j = Math.random() * (k + 1) | 0; [a[k], a[j]] = [a[j], a[k]]; } if (n > 1 && a[0] === last) [a[0], a[n - 1]] = [a[n - 1], a[0]]; return a; }
export function makeBgm({ holder, state, volume = .35 }) {
  const bad = new Set(); let queue = shuffled(SONGS.length), p = null, i = queue.shift(), playing = false, want = false, vol = volume, fails = 0;
  const next = () => { queue = queue.filter(k => !bad.has(k)); if (!queue.length) queue = shuffled(SONGS.length, i).filter(k => !bad.has(k)); return queue.shift() ?? i; }, tell = () => state({ playing, want, song: i }), set = () => p?.setVolume(Math.round(vol * 100));
  function load() {
    if (load.done) return; load.done = true; const old = self.onYouTubeIframeAPIReady; self.onYouTubeIframeAPIReady = () => { old?.(); const d = document.createElement('div'); holder.replaceChildren(d); const q = new YT.Player(d, { width: 200, height: 200, videoId: SONGS[i][0], playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: {
      onReady() { p = q; set(); if (want) p.playVideo(); tell(); },
      onStateChange({ data: s }) { if (s === 1) { fails = 0; set(); playing = want = true; tell(); } else if (s === 2) { playing = want = false; tell(); } else if (s === 0) { playing = false; song(next()); } },
      onError() { bad.add(i); if (++fails < 6 && want) song(next()); else { playing = want = false; tell(); } }, // 재생할 수 없는 곡은 건너뜁니다
    } }); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = () => { load.done = false; want = false; tell(); }; document.head.append(s);
  }
  function on() { want = true; load(); p?.playVideo(); tell(); } // 껐다 켜면 멈춘 곡을 멈춘 곳부터 이어서 틉니다
  function off() { want = playing = false; p?.pauseVideo(); tell(); }
  function song(k) { i = k; queue = queue.filter(q => q !== k); want = true; tell(); if (!p) return load(); p.loadVideoById(SONGS[k][0]); }
  return { load, on, off, song, next: () => song(next()), volume(v) { vol = v; set(); }, get playing() { return playing; }, get want() { return want; } };
}
