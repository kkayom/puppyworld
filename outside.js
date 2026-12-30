// 메신저 안의 브라우저로 열리면 바깥 브라우저로 넘깁니다 (안드로이드는 크롬, 아이폰은 기본 브라우저)
function outsideUrl(ua, href) {
  const u = new URL(href), inApp = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|; wv\)/i.test(ua), line = /\bLine\//i.test(ua);
  if (line) { if (u.searchParams.has('openExternalBrowser')) return null; u.searchParams.set('openExternalBrowser', '1'); return u.href; }
  if (!inApp) return null;
  if (/Android/i.test(ua)) return 'intent://' + href.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(href) + ';end';
  if (/KAKAOTALK/i.test(ua)) return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(href);
  return null;
}
(function () {
  if (typeof window === 'undefined') return;
  var to = outsideUrl(navigator.userAgent, location.href); if (!to) return;
  try { if (sessionStorage.getItem('puppy.out')) return; sessionStorage.setItem('puppy.out', '1'); } catch (e) { return; } // 한 번만 시도
  location.href = to;
})();
