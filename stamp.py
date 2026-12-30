# 올리기 전에 실행: 파일 내용으로 만든 번호를 주소에 붙여, 브라우저가 예전 파일을 섞어 쓰지 않게 합니다
import re, json, hashlib, pathlib
D = pathlib.Path(__file__).parent; v = lambda f: f'./{f}?v=' + hashlib.sha256((D / f).read_bytes()).hexdigest()[:10]
mods = sorted(p.name for p in D.glob('*.js') if p.name != 'outside.js'); h = (D / 'index.html').read_text()
m = {'three': v('three.js'), **{'./' + f: v(f) for f in mods}}
h = re.sub(r'<script type="importmap">.*?</script>', lambda _: '<script type="importmap">' + json.dumps({'imports': m}, separators=(',', ':')) + '</script>', h, flags=re.S)
for f in ['main.js', 'online.js', 'outside.js', 'social.css']: h = re.sub(r'((?:src|href)=")(?:\./)?' + re.escape(f) + r'(?:\?v=\w+)?"', lambda k: k[1] + v(f) + '"', h)
(D / 'index.html').write_text(h)
