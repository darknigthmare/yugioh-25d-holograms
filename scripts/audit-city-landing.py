"""Explore the island, reach both terminals and board the elevator on foot."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    flat=False
    touch=width<600
    size={'width':width, 'height':(320 if width==568 else 820 if touch else 745)}
    page=browser.new_page(viewport=size,has_touch=touch,
                          reduced_motion='reduce' if touch else 'no-preference')
    page.set_default_timeout(120_000)
    issues=[]
    root='#city-modal'
    label=str(width)
    page.on('pageerror',lambda e: issues.append(str(e)))
    page.on('console',lambda e: issues.append(e.text[:400]) if e.type=='error'
            and not (flat and 'webgl' in e.text.lower()) else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response',lambda r:issues.append(r.url) if r.status>=400 else None)
    page.goto(url,wait_until='domcontentloaded')
    city=dict(format='star-circuit', version=1,intro=True,deck='tribute-investment',finish='classic',
              discoveries=[],spot=dict(x=16.18,z=-12.125),history=[dict(resultId='ui-stage-'+str(j),id=f'locator-{j}-rank-four',stake=0,winner='player') for j in range(1,7)])
    page.evaluate("""s=>{
        localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
        localStorage.setItem('ygo_real_resolution','eco');
        localStorage.setItem('ygo_city_quality','eco');
    }""",city)
    def check(mode):
        page.locator(root+'[data-view="'+mode+'"]:visible').wait_for()
    def hit(sel):
        node=page.locator(sel+':visible').last
        node.tap() if touch else node.click()
    def cmd(name):
        hit(root+' [data-city="'+name+'"]')
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator(root+' :is(.city-sheet,.city-caption,.station-hud,.lift-board,.lift-foot):visible').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        assert not issues,issues
        page.screenshot(path=output/f'{label}-{name}.jpg',quality=91)
        print(label,name,flush=True)
    def reach(action):
        page.locator('[data-city=air-action]').filter(has_text=action).wait_for()
    try:
        # The island is unlocked after the quarter-final.
        page.evaluate("d=>localStorage.ygo_star_circuit_v1=JSON.stringify({...d,history:d.history.slice(0,5)})",city)
        page.reload(wait_until='domcontentloaded')
        hit('#btn-locators')
        check('locators')
        assert page.locator('[data-city=loc-base]').count()==0
        page.evaluate("d=>localStorage.ygo_star_circuit_v1=JSON.stringify(d)",city)
        page.reload(wait_until='domcontentloaded')
        hit('#btn-locators')
        check('locators')
        base=read()
        cmd('loc-base')
        check('skydeck')
        reach('Rejoindre')
        shot('quai')
        cmd('air-pier-radio')
        reach('Arrêter')
        page.keyboard.press('e')
        reach('Rejoindre')
        page.keyboard.press('v')
        cmd('air-pier-dock')
        reach('Observer')
        page.keyboard.press('e')
        page.locator('.pier-bulletin:visible').wait_for()
        shot('grue')
        cmd('air-close')
        cmd('air-pier-radio')
        reach('Écouter')
        cmd('air-action')
        page.locator('.pier-bulletin:visible').wait_for()
        shot('radio')
        assert 'prochaine rencontre' in page.inner_text('.pier-bulletin')
        cmd('air-lifts')
        check('lifts')
        page.keyboard.press('Escape')
        check('locators')
        assert read()['history']==base['history']
        cmd('loc-base')
        check('skydeck')
        cmd('air-action')
        reach('Monter')
        shot('ascenseur')
        cmd('air-action')
        if not touch:
            check('takeoff')
            cmd('air-deck')
        check('skydeck')
        assert not page.locator('.pier-hud').count()
        cmd('air-action')
        reach('Parler')
        cmd('air-action')
        check('talk')
        assert read()['spot']==base['spot'] and read()['history']==base['history']
        assert not issues,issues
        return dict(width=width,stops=3,flight=True,recordIntact=True)
    except Exception:
        print(issues,flush=True)
        page.screenshot(path=output/f'{label}-failure.jpg')
        raise
    finally:
        page.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--width',type=int,action='append')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    report=[]
    with sync_playwright() as pw:
        for w in options.width or [320,390,568,1280]:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            report.append(run(browser,url,options.output,w))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
