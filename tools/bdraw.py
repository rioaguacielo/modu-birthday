import asyncio, json
from playwright.async_api import async_playwright
O="/home/claude/store/bdraw"
prof={"name":"나","year":1996,"month":5,"day":14,"calendar":"solar"}
bds=[{"id":"k1","name":"결혼기념일","kind":"wedding","year":2019,"month":12,"day":28,"calendar":"solar"},
 {"id":"k2","name":"우리 만난 날","kind":"couple","year":2024,"month":4,"day":12,"calendar":"solar"},
 {"id":"k3","name":"할아버지 기일","kind":"memorial","year":2014,"month":1,"day":9,"calendar":"lunar"},
 {"id":"a1","name":"엄마","relation":"가족","year":1968,"month":12,"day":20,"calendar":"lunar"},
 {"id":"a2","name":"지수","relation":"친구","year":1996,"month":12,"day":24,"calendar":"solar"},
 {"id":"a3","name":"민준","relation":"직장","month":1,"day":3,"calendar":"solar"},
 {"id":"a4","name":"할머니","relation":"가족","year":1945,"month":1,"day":17,"calendar":"lunar"},
 {"id":"a5","name":"서연","relation":"친구","year":1997,"month":2,"day":8,"calendar":"solar"},
 {"id":"a6","name":"아빠","relation":"가족","year":1965,"month":3,"day":2,"calendar":"solar"}]
init=f"localStorage.setItem('modu.profile.v1',{json.dumps(json.dumps(prof))});localStorage.setItem('modu.birthdays.v1',{json.dumps(json.dumps(bds))});"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":760}, device_scale_factor=2)
        await ctx.add_init_script(init)
        async def pret(r): 
            css=open('/tmp/fsrv/pret/pretendardvariable.css').read().replace("url('./woff2/","url('http://localhost:8841/pret/woff2/").replace('url(woff2/','url(http://localhost:8841/pret/woff2/')
            await r.fulfill(status=200, content_type='text/css', body=css, headers={'Access-Control-Allow-Origin':'*'})
        async def gam(r):
            css=open('/tmp/fsrv/gamja/index.css').read().replace('url(./files/','url(http://localhost:8841/gamja/files/')
            await r.fulfill(status=200, content_type='text/css', body=css)
        async def local(r):
            path='/tmp/fsrv'+r.request.url.split('8841',1)[1]
            await r.fulfill(status=200, body=open(path,'rb').read(), headers={'Access-Control-Allow-Origin':'*','Content-Type':'font/woff2' if path.endswith('woff2') else 'font/woff'})
        await ctx.route('http://localhost:8841/**', local)
        await ctx.route('**/pretendardvariable.min.css', pret)
        await ctx.route('https://fonts.googleapis.com/**', gam)
        pg = await ctx.new_page()
        for nm,h in [("home",""),("list","list"),("fun","fun"),("lounge","lounge"),("me","me"),("edit","edit?kind=memorial"),("friend","list?k=memorial")]:
            await pg.goto("http://localhost:8842/index.html#/"+h); await pg.wait_for_timeout(2200)
            await pg.screenshot(path=f"{O}/{nm}.png", full_page=True)
        await b.close()
asyncio.run(main())
