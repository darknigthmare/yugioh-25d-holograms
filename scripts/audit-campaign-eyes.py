"""Exercise the same first-person controls in both campaigns, with UI fixtures."""
import argparse
import json
from pathlib import Path
import runpy
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


seed = runpy.run_path(str(Path(__file__).with_name('audit-city-bay.py')))['record']


def exercise(browser, url, output, width, height, flat):
    label = 'flat' if flat else str(width)
    mobile = width < 800
    motion = 'reduce' if width in (320, 742) else 'no-preference'
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=mobile, reduced_motion=motion)
    page.set_default_timeout(85_000)
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    page.on('console', lambda e: issues.append(e.text[:400]) if e.type == 'error'
            and not (flat and 'webgl' in e.text.lower()) else None)

    def visit(r):
        if r.request.url.startswith(url):
            return r.continue_()
        issues.append(r.request.url)
        return r.abort()
    page.route('**/*', visit)
    city = seed()
    city['sparring'] = list(range(12))
    # The Cadet's dialogue is repeatable. Reading a new archive changes
    # the voyage by design and cannot serve as a camera-only control.
    voyage = dict(version=1, intro=True, spot=dict(x=1.8,z=8.36), found=[])

    def read():
        return page.evaluate("""()=>['ygo_star_circuit_v1','ygo_beacons_v1'].map(
            key=>JSON.parse(localStorage.getItem(key)))""")
    def view(mode):
        page.wait_for_selector('#'+route+'-modal[data-view="'+mode+'"]:visible')
    def cmd(id):
        node = panel.locator('[data-'+key+'="'+id+'"]:visible').first
        node.tap() if mobile else node.click()
    def frames():
        page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
    def check(id):
        frames()
        assert not issues, issues
        if not flat:
            assert panel.locator('canvas').evaluate("e=>e.getContext('webgl2').getError()===0")
        page.screenshot(path=output/f'{label}-{route}-{id}.jpg', quality=89)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        missed = panel.locator('button:visible').evaluate_all("""all=>all.filter(b=>{
            const r=b.getBoundingClientRect();
            const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            return !(top&&b.contains(top))||r.left<-.6||r.right>innerWidth+.6;
        }).map(b=>b.outerHTML.slice(0,100))""")
        assert not missed, missed
        print(label, route, id, flush=True)

    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""([s,a])=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
          localStorage.setItem('ygo_beacons_v1',JSON.stringify(a));
          localStorage.setItem('ygo_real_resolution','eco');
          localStorage.setItem('ygo_city_quality','eco');
        }""", [city, voyage])
        for route, key in [('city', 'city'), ('story', 'do')]:
            page.reload(wait_until='domcontentloaded')
            page.locator('#btn-'+route).click()
            panel = page.locator('#'+route+'-modal')
            view('map' if flat and route == 'city' else 'walk')
            state = read()
            control = panel.locator('.view-switch')
            if flat:
                assert not control.is_visible()
                page.keyboard.press('v')
                assert panel.get_attribute('data-eyes') == 'false' and read() == state
                continue
            assert control.get_attribute('aria-pressed') == 'false'
            check('dos')
            if mobile:
                cmd('eyes')
            else:
                page.keyboard.press('v')
            assert control.get_attribute('aria-pressed') == panel.get_attribute('data-eyes') == 'true'
            check('vue')
            if route == 'city':
                cmd('glove')
                view('glove')
                assert '10 / 10' in panel.inner_text() and '12/12 signatures' in panel.inner_text()
                if motion != 'reduce':
                    page.wait_for_timeout(800)
                check('poignet')
                cmd('wrist')
                check('gant')
                cmd('walk')
                view('walk')
                page.keyboard.press('p')
                view('photo')
                assert panel.locator('[name=city-shot]').input_value() == 'eyes'
                assert panel.locator('[name=city-avatar]').is_disabled()
                check('photo')
                page.keyboard.press('Escape')
            else:
                cmd('act')
                view('talk')
                cmd('walk')
            view('walk')
            assert control.get_attribute('aria-pressed') == 'true'
            page.keyboard.down('i')
            frames()
            page.keyboard.up('i')
            page.keyboard.down('Home')
            frames()
            page.keyboard.up('Home')
            page.mouse.move(width*.53, height*.54)
            page.mouse.down()
            page.mouse.move(width*.59, height*.62, steps=3)
            page.mouse.up()
            frames()
            assert read() == state
            if mobile:
                page.keyboard.press('v')
            else:
                cmd('eyes')
            assert control.get_attribute('aria-pressed') == 'false'
            assert read() == state
            assert not issues, issues
        if not flat:
            # At the first terrace use the actual lens, rather than a menu
            # shortcut, and compare the two visual states. This interaction
            # should discover exactly one archive.
            cmd('back')
            page.wait_for_selector('#btn-story:visible')
            voyage['spot']=dict(x=-8.3,z=10.25)
            page.evaluate("d=>localStorage.setItem('ygo_beacons_v1',JSON.stringify(d))",voyage)
            page.reload(wait_until='domcontentloaded')
            page.locator('#btn-story').click()
            view('walk')
            cmd('eyes')
            check('lentille')
            before=read()
            assert 'Le manifeste' in panel.locator('[data-do="act"]').inner_text()
            assert before[1]['found']==[]
            if mobile:
                page.touchscreen.tap(width*.5,height*.526)
            else:
                page.mouse.click(width*.5,height*.526)
            view('talk')
            cmd('walk')
            view('walk')
            check('archive')
            assert read()[1]['found']==['memory-0'] and read()[0]==before[0]
            if width in (320,1280):
                current=read()
                for mode in ('ultra','adaptive','standard','eco'):
                    cmd('help')
                    view('help')
                    pick=panel.locator('[data-mode="'+mode+'"]')
                    pick.tap() if mobile else pick.click()
                    assert pick.get_attribute('aria-pressed')=='true'
                    assert panel.locator('canvas').count()==1
                    assert page.evaluate('localStorage.ygo_isles_quality')==mode
                    assert page.evaluate('localStorage.ygo_city_quality')=='eco'
                    assert panel.locator('.voyage-panel').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                    page.keyboard.press('Escape')
                    view('walk')
                    check(mode)
                    assert read()==current
                # The last replacement surface must still handle a click.
                page.mouse.click(width*.5,height*.526)
                view('talk')
                cmd('walk')
                assert read()==current
        return dict(width=width,height=height,reduced=motion=='reduce',flat=flat,
                    city=True,story=True,unchanged=True,archivePick=not flat,
                    modes=4 if width in (320,1280) else 0,issues=issues)
    except Exception:
        page.screenshot(path=output/f'{label}-failure.jpg')
        print(issues,flush=True)
        raise
    finally:
        page.close()


if __name__ == '__main__':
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
        for w,h,flat in [(360,794,True),(320,725,False),(390,820,False),(742,390,False),(1280,790,False)]:
            if options.width and w not in options.width:
                continue
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if flat else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            report.append(exercise(browser,url,options.output,w,h,flat))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
