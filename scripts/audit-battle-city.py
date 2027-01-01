"""Walk the optional Domino route through the public city UI."""
import argparse
import json
import time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

PLACES=[('kame','Kame Game Store'),('school','Lycée de Domino'),('clock','Place de l’Horloge'),
        ('museum','Musée de Domino'),('aquarium','Aquarium de Domino'),
        ('kaibacorp','Siège de KaibaCorp'),('pier','Jetée de Domino')]


def run(browser,url,output,width,memory_route=False):
    height=390 if width==742 else 820 if width<850 else 790
    page=browser.new_page(viewport=dict(width=width,height=height),has_touch=width<850,reduced_motion='reduce')
    page.set_default_timeout(120_000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:600]) if e.type=='error' else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    saved=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',discoveries=[],spot=dict(x=0,z=10),history=[])
    page.goto(url,wait_until='domcontentloaded')
    page.evaluate('''saved=>{localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(saved));localStorage.setItem('ygo_city_quality','eco');localStorage.setItem('ygo_real_resolution','eco');}''',saved)
    page.reload(wait_until='domcontentloaded')
    root=page.locator('#city-modal')
    def hit(node):
        if width<850:node.tap()
        else:node.focus();node.press('Enter')
    def cmd(name):hit(root.locator('[data-city="'+name+'"]:visible').last)
    def destinations():
        guide=root.locator('.bc-guide')
        if guide.get_attribute('open') is None:hit(guide.locator('summary'))
    rows=[]
    try:
        print(width,'enter',flush=True)
        hit(page.locator('#btn-city'));cmd('map');cmd('bc-enter')
        print(width,'route',flush=True)
        page.locator('#city-modal[data-view=battle-city]:visible').wait_for()
        assert root.locator('canvas').evaluate("el=>!!el.getContext('webgl2')")
        for place,title in ([PLACES[0],PLACES[5]] if memory_route else PLACES):
            destinations();start=time.monotonic();cmd('bc-go-'+place)
            if root.locator('.bc-guide').get_attribute('open') is not None:hit(root.locator('.bc-guide summary'))
            page.wait_for_function('title=>document.querySelector("[data-bc-status]")?.textContent===title',arg=title)
            elapsed=round(time.monotonic()-start,3)
            assert root.locator('[data-bc-place] h3').inner_text()==title
            assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
            cmd('bc-look');page.wait_for_timeout(250)
            page.screenshot(path=output/f'{width}-{place}.jpg',quality=90)
            assert not errors,errors
            rows.append(dict(place=place,elapsed_wall_s=elapsed))
            print(width,place,elapsed,flush=True)
        if memory_route:
            cmd('bc-walk');cmd('bc-soul-kaiba')
            page.locator('#city-modal[data-view=soul]:visible').wait_for()
            assert 'Seto Kaiba' in root.inner_text()
            page.screenshot(path=output/f'{width}-seto-memory.jpg',quality=90)
            cmd('soul-close');page.locator('#city-modal[data-view=battle-city]:visible').wait_for()
            assert root.locator('[data-bc-place] h3').inner_text()=='Siège de KaibaCorp'
            print(width,'memory-route passed',flush=True)
        cmd('bc-walk');page.keyboard.press('v')
        assert root.locator('[data-city=bc-view]').get_attribute('aria-pressed')=='true'
        page.screenshot(path=output/f'{width}-first-person.jpg',quality=90)
        page.keyboard.press('v');assert root.locator('[data-city=bc-view]').get_attribute('aria-pressed')=='false'
        page.keyboard.down('w');page.wait_for_timeout(200);page.keyboard.up('w')
        if width<850:
            pad=root.locator('.bc-stick');box=pad.bounding_box();assert box
            x,y=box['x']+box['width']/2,box['y']+box['height']/2
            assert page.evaluate('p=>document.elementFromPoint(p.x,p.y)?.closest(".bc-stick")!==null',dict(x=x,y=y))
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+22,y);page.wait_for_timeout(180);page.mouse.up()
        cmd('walk');page.locator('#city-modal[data-view=walk]:visible').wait_for()
        after=page.evaluate('JSON.parse(localStorage.getItem("ygo_star_circuit_v1"))')
        assert after['spot']==saved['spot'] and after['history']==saved['history'],after
        assert not errors,errors
        return dict(width=width,height=height,places=rows,cameras=True,firstPerson=True,keyboard=True,joystick=width<850,preserved=True,memoryRoute=memory_route)
    except Exception:
        page.screenshot(path=output/f'{width}-failure.jpg',quality=90)
        print(errors,flush=True)
        raise
    finally:page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295/');parser.add_argument('--output',type=Path,required=True);parser.add_argument('--width',type=int,action='append');parser.add_argument('--memory-route',action='store_true');args=parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1'):raise SystemExit('Use the isolated local game server.')
    args.url=args.url.rstrip('/')+'/';args.output.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        report=[]
        for width in (args.width or [390,1280]):
            report.append(run(browser,args.url,args.output,width,args.memory_route))
            (args.output/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
        browser.close()
    (args.output/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
