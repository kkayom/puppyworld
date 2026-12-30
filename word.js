// 끝말잇기: 창을 띄우지 않고 채팅으로 이어갑니다. 단어 규칙과 사전, 두 사람의 상태를 합쳐 보는 부분
export const LIMIT = 10, READY = 3; // 대답 시간(초), 시작하고 첫 차례까지 더 주는 시간(초)
let all = null, common = [], by = null, loading = null;
export const loadWords = () => loading ||= fetch('words.txt?v=1').then(r => r.ok ? r.text() : Promise.reject()).then(t => { const [a, b] = t.split('\n'); common = a.split(' '); all = new Set([...common, ...b.split(' ')]); by = new Set([...all].map(w => w[0])); }).catch(() => { loading = null; });
// 두음법칙: 력 → 역, 로 → 노, 녀 → 여
export function heads(c) {
  const n = c.charCodeAt(0) - 0xac00; if (n < 0 || n > 11171) return [c]; const i = n / 588 | 0, v = (n % 588) / 28 | 0, f = n % 28, mk = k => String.fromCharCode(0xac00 + k * 588 + v * 28 + f), Y = [2, 6, 7, 12, 17, 20].includes(v);
  return i === 5 ? [c, mk(Y ? 11 : 2)] : i === 2 && [6, 12, 17, 20].includes(v) ? [c, mk(11)] : [c];
}
const follow = w => !by || heads(w.at(-1)).some(h => by.has(h));
export const isWord = t => /^[가-힣]{2,10}$/.test(t);
// 문제가 있으면 이유를, 괜찮으면 빈 글자를 돌려줍니다
export function wrong(t, used) {
  const last = used.at(-1); if (last && !heads(last.at(-1)).includes(t[0])) return `'${heads(last.at(-1)).join("' 또는 '")}'(으)로 시작해야 해요`;
  if (used.includes(t)) return '이미 나온 단어예요'; if (all && !all.has(t)) return '사전에 없는 단어예요'; if (!last && !follow(t)) return '첫 단어로는 이어갈 수 있는 말을 써주세요'; return '';
}
export function suggest(used) { const last = used.at(-1), h = last ? heads(last.at(-1)) : null, l = common.filter(w => (!h || h.includes(w[0])) && !used.includes(w)), e = l.filter(follow), p = e.length ? e : l; return p.length ? p[Math.random() * Math.min(p.length, 160) | 0] : null; }
// 신청한 사람이 먼저 시작합니다. a는 신청한 쪽의 상태, b는 받은 쪽의 상태
const list = g => Array.isArray(g?.d?.w) ? g.d.w.filter(w => typeof w === 'string' && isWord(w)).slice(0, 200) : [];
export function board(a, b) {
  const A = list(a), B = list(b), used = []; for (let i = 0; ; i++) { const w = (i % 2 ? B : A)[i >> 1]; if (!w) break; used.push(w); }
  const lose = a?.d?.x || b?.d?.y ? 0 : b?.d?.x || a?.d?.y ? 1 : -1; return { used, turn: used.length % 2, lose };
}
