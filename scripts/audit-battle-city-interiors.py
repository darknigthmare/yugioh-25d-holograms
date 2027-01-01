"""Exercise the Kame room through the normal city, without changing its save."""
import argparse,json,hashlib
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser,url,output,width):
    height=390 if width==742 else 820 if width<850 else 790
    page=browser.new_page(viewport=dict(width=width,height=height),has_touch=width<850,reduced_motion='reduce')
    page.set_default_timeout(120_000);errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:600]) if e.type=='error' else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    saved=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',discoveries=[],spot=dict(x=0,z=10),history=[])
    page.goto(url,wait_until='domcontentloaded')
    page.evaluate('''saved=>{localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(saved));localStorage.setItem('ygo_city_quality','eco');localStorage.setItem('ygo_real_resolution','eco');}''',saved)
    page.reload(wait_until='domcontentloaded');root=page.locator('#city-modal')
    def hit(node):
        if width<850:node.tap()
        else:node.focus();node.press('Enter')
    def cmd(name):hit(root.locator('[data-city="'+name+'"]:visible').last)
    def guide():
        node=root.locator('.bc-guide')
        if node.get_attribute('open') is None:hit(node.locator('summary'))
    try:
        print(width,'entry',flush=True);hit(page.locator('#btn-city'));cmd('map');cmd('bc-enter');cmd('bc-enter-room')
        root.locator('.bc-visit[data-interior=kame]').wait_for();assert root.locator('canvas').evaluate("el=>!!el.getContext('webgl2')")
        page.screenshot(path=output/f'{width}-entry.jpg',quality=90)
        for station,title in [('counter','Comptoir de Solomon'),('left','Vitrines de gauche'),('right','Vitrines de droite'),('family','Porte du fond')]:
            guide();cmd('bc-room-go-'+station)
            if root.locator('.bc-guide').get_attribute('open') is not None:hit(root.locator('.bc-guide summary'))
            page.wait_for_function('t=>document.querySelector("[data-bc-room-status]")?.textContent===t',arg=title)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not errors,errors
            page.screenshot(path=output/f'{width}-{station}.jpg',quality=90);print(width,station,flush=True)
        page.keyboard.press('v');assert root.locator('[data-city=bc-view]').get_attribute('aria-pressed')=='true'
        before=page.screenshot(type='png')
        x,y=width*.25,height*.42
        assert page.evaluate('p=>document.elementFromPoint(p.x,p.y)?.tagName',dict(x=x,y=y))=='CANVAS'
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+55,y+20,steps=6);page.mouse.up();page.wait_for_timeout(250)
        after=page.screenshot(type='png');assert hashlib.sha256(before).digest()!=hashlib.sha256(after).digest()
        page.screenshot(path=output/f'{width}-first-person-drag.jpg',quality=90)
        page.keyboard.down('w');page.wait_for_timeout(180);page.keyboard.up('w')
        if width<850:
            pad=root.locator('.bc-stick');box=pad.bounding_box();x,y=box['x']+box['width']/2,box['y']+box['height']/2
            assert page.evaluate('p=>!!document.elementFromPoint(p.x,p.y)?.closest(".bc-stick")',dict(x=x,y=y))
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+20,y);page.wait_for_timeout(180);page.mouse.up()
        guide();cmd('bc-room-go-exit');page.wait_for_function('!document.querySelector(".bc-visit[data-interior]")')
        assert root.get_attribute('data-view')=='battle-city'
        cmd('bc-enter-room');root.locator('.bc-visit[data-interior=kame]').wait_for();page.keyboard.press('Escape')
        page.wait_for_function('!document.querySelector(".bc-visit[data-interior]")');assert root.get_attribute('data-view')=='battle-city'
        cmd('walk');page.locator('#city-modal[data-view=walk]:visible').wait_for()
        after_save=page.evaluate('JSON.parse(localStorage.getItem("ygo_star_circuit_v1"))')
        assert after_save['spot']==saved['spot'] and after_save['history']==saved['history'],after_save
        assert not errors,errors
        return dict(width=width,height=height,interior='kame',stations=4,physicalDoorExit=True,reentry=True,escape=True,firstPerson=True,drag=True,keyboard=True,joystick=width<850,preserved=True)
    except Exception:
        page.screenshot(path=output/f'{width}-failure.jpg',quality=90);print(errors,flush=True);raise
    finally:page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295/');parser.add_argument('--output',type=Path,required=True);parser.add_argument('--width',type=int,action='append');args=parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1'):raise SystemExit('Use the isolated local game server.')
    args.url=args.url.rstrip('/')+'/';args.output.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        report=[]
        for width in args.width or [390,1280]:
            report.append(run(browser,args.url,args.output,width));(args.output/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
        browser.close()
