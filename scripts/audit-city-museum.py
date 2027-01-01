"""Exercise the museum, its three details and the on-site tournament entrance."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    flat=width==320
    touch=width<850
    height=320 if width==568 else 820 if touch else 745
    page=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,
                          reduced_motion='reduce' if touch else 'no-preference')
    page.set_default_timeout(120_000)
    issues=[]
    root=page.locator('#city-modal')
    page.on('pageerror',lambda e: issues.append(str(e)))
    page.on('console',lambda e: issues.append(e.text[:400]) if e.type=='error'
            and not (flat and 'webgl' in e.text.lower()) else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response',lambda r:issues.append(r.url) if r.status>=400 else None)
    page.goto(url,wait_until='domcontentloaded')
    city=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',
              discoveries=[],spot=dict(x=-23.75,z=-3.6),history=[])
    if not flat:
        city['history']=[dict(resultId='ui-clock',id='locator-1-rank-four',stake=0,winner='player')]
    page.evaluate("""s=>{
        localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
        localStorage.setItem('ygo_real_resolution','eco');
        localStorage.setItem('ygo_city_quality','eco');
    }""",city)
    page.reload(wait_until='domcontentloaded')

    def check(mode):
        page.locator('#city-modal[data-view="'+mode+'"]:visible').wait_for()

    def hit(node):
        node.tap() if touch else node.click()

    def cmd(name):
        hit(root.locator('[data-city="'+name+'"]:visible').last)

    def shown(index,shot=False):
        check('museum')
        selected=root.locator('.museum-label [aria-pressed=true]:visible')
        assert selected.count()==1 and selected.get_attribute('data-city')=='relic-'+str(index)
        assert selected.evaluate('el=>el===document.activeElement')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert root.locator('.museum-label').evaluate('el=>el.scrollWidth <= el.clientWidth+2')
        if shot:
            page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
            page.screenshot(path=output/f'{width}-relic-{index}.jpg',quality=92)
            print(width,index,flush=True)
        assert not issues,issues

    try:
        hit(page.locator('#btn-city'))
        if not flat:
            check('walk')
            page.keyboard.press('e')
            shown(0)
            page.keyboard.press('Escape')
            check('walk')
            cmd('map')
        check('map')
        cmd('museum-stone')
        shown(0,True)
        cmd('relic-1')
        shown(1,True)
        page.keyboard.press('ArrowRight')
        shown(2,True)
        page.keyboard.press('ArrowRight')
        shown(3,True)
        page.keyboard.press('ArrowRight')
        shown(0)
        page.keyboard.press('ArrowLeft')
        shown(3)
        page.keyboard.press('Escape')
        shown(0)
        if flat:
            cmd('loc-map')
            check('locators')
        else:
            cmd('loc-go-2')
            check('talk')
            cmd('prepare')
            check('prepare')
            assert root.locator('[name=city-deck]').count()==6
            assert not root.locator('[name=stake]').count()
        assert page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1')).history")==city['history']
        assert not issues,issues
        return dict(width=width,height=height,flat=flat,views=4,keyboard=True,challenge=not flat)
    finally:
        if issues:
            print(issues[:6],flush=True)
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
                args=['--no-sandbox']+(['--disable-webgl'] if w==320 else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            report.append(run(browser,url,options.output,w))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
