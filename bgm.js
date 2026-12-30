// 배경 음악: Spotify 공식 플레이어를 씁니다. 들어올 때마다 순서를 새로 섞고, 한 바퀴 돌 때까지 같은 곡은 다시 나오지 않습니다
export const SONGS = [
  ['1nk9moKBnrWMsXoHxnaeJd', 'Y (Please Tell Me Why)', '프리스타일'],
  ['5doZfFXZqy7EUN85nEAbQA', '몽환의 숲', '키네틱 플로우'],
  ['6qEGo4kAg8RK7svtm6WWQm', '칵테일 사랑', '서영은, 김연우'],
  ['2TTYIwTM2iLC1YOyHuhRMt', 'Lucky', 'Britney Spears'],
  ['00ddDV60MFTJkWSGC7IGIv', '오리 날다', '체리필터'],
  ['6jYIzFli1Conyd8FLR3Zov', '버블 러브', 'MC몽, 서인영'],
  ['26pkzki0Lb98E5bHBKJJ08', 'This Time', '원더걸스'],
  ['2VarpyoSpCPNKI56WSAEMN', 'Because Of You', 'Ne-Yo'],
  ['5obznrLSxCWiQQLxsechCe', '사랑과 전쟁', '다비치'],
  ['1yDR0pIKWBUT4JoAdFxyKl', 'V.I.P', '바다'],
  ['3VjynkC2WbLXvsAIqfNJdQ', '사랑해', '마이티 마우스, 윤은혜'],
  ['1qH6VoOY5hiMYVjDCLela0', 'My Man', '다비치'],
  ['1ErdaM9N7EJ7trhXFnDECg', "I Don't Care", '2NE1'],
  ['2WOcdPaRHZp20PwaGOk602', 'SWEETY', '이지혜, 장석현 외'],
  ['4Mpl9b4soNq6nILUkDTZZv', 'TTL', '티아라, 초신성'],
  ['34oRc4INwO7000LJUQLy5X', 'I Need A Girl', '태양, G-DRAGON'],
  ['3lezH4ocsAaxqVGL8E0pS4', '누난 너무 예뻐 (Replay)', '샤이니'],
  ['2FAPwLifwVuaXP3wb0XbN0', '알고있나요', '썸데이'],
  ['7aZm9Uq1lesRJCpv4tWQks', '광대', '리쌍, BMK'],
  ['1LEFcxMnXaGUjju70YDEY0', '첫사랑', '태사비애, Baby G'],
  ['7BjXkHPzhA4WEKLx1otfKy', '잊혀지다', '원써겐, 주보라'],
  ['6ibnWvR1KJG8TX3hcyXNfU', '이별후애', '원써겐, 주보라'],
];
export function shuffled(n, last = -1) { const a = Array.from({ length: n }, (_, k) => k); for (let k = n - 1; k > 0; k--) { const j = Math.random() * (k + 1) | 0; [a[k], a[j]] = [a[j], a[k]]; } if (n > 1 && a[0] === last) [a[0], a[n - 1]] = [a[n - 1], a[0]]; return a; }
export function makeBgm({ holder, state }) {
  let queue = shuffled(SONGS.length); const next = () => { if (!queue.length) queue = shuffled(SONGS.length, i); return queue.shift(); };
  let c = null, i = queue.shift(), playing = false, want = false, last = 0, asked = 0; const uri = k => 'spotify:track:' + SONGS[k][0], tell = () => state({ playing, song: i, ready: !!c });
  function load() {
    if (load.done) return; load.done = true; self.onSpotifyIframeApiReady = api => { const d = document.createElement('div'); holder.replaceChildren(d); api.createController(d, { uri: uri(i), width: '100%', height: 152 }, k => {
      k.addListener('ready', () => { c = k; tell(); if (want && !playing) k.play(); });
      k.addListener('playback_update', e => { const { isPaused, position, duration, isBuffering } = e.data; if (!isPaused && !isBuffering) { if (position > 0) last = position; if (!playing) { playing = true; tell(); } } else if (isPaused) { const end = want && duration > 0 && last > duration - 1800; if (end) { last = 0; return song(next()); } if (playing) { playing = false; want = false; tell(); } } });
    }); };
    const s = document.createElement('script'); s.src = 'https://open.spotify.com/embed/iframe-api/v1'; s.async = true; s.onerror = () => { load.done = false; holder.textContent = '노래를 불러오지 못했어요'; }; document.head.append(s);
  }
  function on() { want = true; load(); c?.resume(); } // 껐다 켜면 멈춘 곡을 멈춘 곳부터 이어서 틉니다
  function off() { want = false; c?.pause(); playing = false; tell(); }
  function song(k) { i = k; queue = queue.filter(q => q !== k); last = 0; tell(); if (!c) return on(); want = true; c.loadUri(uri(k)); c.play(); clearTimeout(asked); asked = setTimeout(() => { if (want && !playing) c.play(); }, 900); }
  return { load, on, off, song, get playing() { return playing; }, get want() { return want; } };
}
