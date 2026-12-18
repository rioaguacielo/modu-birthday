import asyncio
from playwright.async_api import async_playwright
FS="file:///home/claude/mbti_all/node_modules/@fontsource"
RAW="file:///home/claude/store/bdraw"
OUT="/home/claude/modu-birthday/store"
BASE=f"""<link rel=stylesheet href="{FS}/gamja-flower/korean-400.css"><link rel=stylesheet href="{FS}/gamja-flower/latin-400.css">
<link rel=stylesheet href="{FS}/nanum-pen-script/korean-400.css">
<style>*{{margin:0;box-sizing:border-box}}
body{{width:636px;height:1048px;overflow:hidden;background:#F7F0E3;font-family:'Gamja Flower',sans-serif;color:#3A2F25;position:relative;
background-image:radial-gradient(rgba(58,47,37,.09) 1.4px,transparent 1.6px);background-size:22px 22px}}
.pen{{font-family:'Nanum Pen Script';color:#C2572B;font-size:36px}}
h1{{font-weight:400;letter-spacing:-.03em;line-height:1.2;font-size:62px}}
.mk{{background:linear-gradient(transparent 58%,#F2C94C 58% 92%,transparent 92%);padding:0 4px}}
.sheet{{position:absolute;left:68px;top:300px;width:500px;height:820px;background:#FFFDF8;border:3px solid #3A2F25;border-radius:26px;
box-shadow:7px 8px 0 rgba(58,47,37,.13);overflow:hidden}}
.sheet img{{display:block;width:100%}}
.tape{{position:absolute;left:243px;top:282px;height:36px;width:150px;opacity:.85;z-index:3}}
</style>"""
def portrait(img,label,l1,l2,tilt,tape,top=0):
    return BASE+f"""<div style="position:absolute;left:52px;top:62px;right:40px"><div class=pen>{label}</div>
<h1 style="margin-top:8px">{l1}<br><span class=mk>{l2}</span></h1></div>
<div class=tape style="background:{tape};transform:rotate({-tilt*1.6}deg)"></div>
<div class=sheet style="transform:rotate({tilt}deg)"><img src="{RAW}/{img}.png" style="margin-top:-{top}px"></div>"""
SHOTS=[("1","home","다가오는 날 한눈에","소중한 날,","D-day로 챙겨요",-1.2,"#F2C94C",0),
 ("2","list","생일·기념일·기일까지","날짜 종류별로","모아 보기",1.0,"#FFC9D2",0),
 ("3","edit","음력도 걱정 없이","제사·기일은","음력으로 바로",-0.9,"#BFE3D4",0),
 ("4","fun","재미로 보는 내 생일","운세·별자리·사주","한 번에 보기",1.1,"#F2C94C",0),
 ("5","me","나만의 생일 페이지","미니홈으로","친구에게 알리기",-1.0,"#FFC9D2",0)]
ICON=open('/home/claude/modu-birthday/icons/icon.svg').read().replace('width="512" height="512"','width="600" height="600"')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--allow-file-access-from-files"])
        for n,img,*a in SHOTS:
            open(f"/tmp/bdp{n}.html","w").write(portrait(img,*a))
            pg=await b.new_page(viewport={"width":636,"height":1048}); await pg.goto(f"file:///tmp/bdp{n}.html"); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f"{OUT}/screenshot_portrait_{n}.png"); await pg.close()
        open("/tmp/bdlogo.html","w").write("<style>*{margin:0}body{width:600px;height:600px;overflow:hidden}</style>"+ICON)
        pg=await b.new_page(viewport={"width":600,"height":600}); await pg.goto("file:///tmp/bdlogo.html"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/app_logo.png"); await pg.screenshot(path=f"{OUT}/app_logo_dark.png")
        await b.close()
asyncio.run(main())
