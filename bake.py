# 풀밭, 마루, 벽지, 나뭇결 같은 넓은 그림을 tex/ 폴더에 파일로 굽습니다. items.js나 world.js의 그림을 바꿨을 때 다시 실행하고, items.js의 ?v= 숫자를 올립니다
import asyncio, base64, pathlib
from playwright.async_api import async_playwright
D = pathlib.Path(__file__).parent
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = await b.new_page(); await g.add_init_script('self.PUPPY_BAKE={}')
        await g.goto('http://localhost:8098/index.html'); await g.wait_for_selector('#start:not([hidden])', timeout=150000)
        await g.evaluate("async()=>{const m=await import('./items.js');for(const [k,i] of Object.entries(m.ITEMS))for(const c of i.c.keys?i.c.keys():[0])try{m.makeItem(k,c)}catch{}}")
        o = await g.evaluate("Object.fromEntries(Object.entries(PUPPY_BAKE).map(([k,c])=>[k,(q=>{for(let i=3;i<q.length;i+=4)if(q[i]<255)return c.toDataURL('image/webp',1);return c.toDataURL('image/webp',.92)})(c.getContext('2d').getImageData(0,0,c.width,c.height).data).split(',')[1]]))"); (D / 'tex').mkdir(exist_ok=True)
        for k, v in o.items(): (D / 'tex' / f'{k}.webp').write_bytes(base64.b64decode(v))
        print({k: len(v) * 3 // 4096 for k, v in o.items()}); await b.close()
asyncio.run(main())
