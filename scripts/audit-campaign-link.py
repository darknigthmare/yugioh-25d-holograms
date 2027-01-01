"""Both campaign ferries and landing choices. The ledger is a UI fixture."""
import argparse
import runpy
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


fixture = runpy.run_path(str(Path(__file__).with_name('audit-city-bay.py')))['record']


def exercise(browser, url, output, width, fallback):
    key = 'flat' if fallback else str(width)
    mobile = width < 600
    size = {'width': width, 'height': 820}
    page = browser.new_page(viewport=size, has_touch=mobile,
                            reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(120_000)
    errors, missing = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error'
            and not (fallback and 'webgl' in e.text.lower()) else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response', lambda r: missing.append(r.url) if r.status >= 400 else None)
    panel = page.locator('#city-modal')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="' + mode + '"]:visible')
    def hit(sel):
        node=page.locator(sel + ':visible').last
        node.tap() if mobile else node.click()
    def cmd(name):
        hit('#city-modal [data-city="'+name+'"]')
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert panel.locator('.city-sheet,.city-caption').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        page.screenshot(path=output/f'{key}-{name}.jpg', quality=89)
        print(key, name, flush=True)

    def arch(name):
        hit('#story-modal [data-do="'+name+'"]')
    def land(mode):
        page.wait_for_selector('#story-modal[data-view="'+mode+'"]:visible')
    def island():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_beacons_v1'))")
    try:
        # Seed only pre-existing achievements. All travel uses the real controls.
        city = fixture()
        city['spot']=dict(x=-57,z=50.74)
        city['dawn']=True
        voyage=dict(version=1, intro=True, spot=dict(x=-8.3,z=10.25),
                    found=['memory-0'], ending=None)
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""([c,v])=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(c));
          localStorage.setItem('ygo_beacons_v1',JSON.stringify(v));
          localStorage.setItem('ygo_real_resolution','eco');
        }""",[city,voyage])
        page.reload(wait_until='domcontentloaded')
        hit('#btn-city')
        if not fallback:
            view('walk')
            cmd('map')
        view('map')
        cmd('dock-lanterns')
        view('dock')
        saved=read()
        assert saved['history']==city['history'] and saved['dawn']
        shot('embarquement')
        if not fallback:
            cmd('islands')
            view('strait')
            page.keyboard.press('Escape')
            view('dock')
            assert read()==saved and island()==voyage
        cmd('islands')
        if not fallback:
            view('strait')
            if not mobile:
                cmd('voyage-deck')
                page.wait_for_function("document.querySelector('.city-caption progress')?.value > 2.8")
                assert page.locator('[data-city="voyage-deck"]').inner_text()=='Extérieur'
                shot('quais')
                cmd('skip-voyage')
        land('landing')
        shot('archipel')
        arch('back')
        land('walk')
        assert island()['spot']==voyage['spot'] and read()==saved
        arch('map')
        hit('[data-go="star-pier"]')
        land('talk')
        shot('port')
        if not fallback:
            arch('city')
            land('strait')
            arch('abort')
            land('talk')
        arch('city')
        if not fallback:
            land('strait')
            if not mobile:
                arch('deck')
                page.wait_for_function("document.querySelector('.voyage-cut progress').value > .33")
                assert page.locator('[data-do="deck"]').inner_text()=='Extérieur'
                shot('detroit')
                arch('next')
        view('landing')
        shot('cite')
        assert read()==saved
        cmd('ashore')
        view('map' if fallback else 'walk')
        assert read()['spot']==dict(x=-60,z=50.74)
        assert island()['found']==voyage['found']
        if fallback:
            cmd('dock-lanterns')
        else:
            cmd('action')
        view('dock')
        cmd('islands')
        if not fallback and not mobile:
            cmd('skip-voyage')
        land('landing')
        arch('ashore')
        land('walk')
        assert abs(island()['spot']['z']-12.18)<.00001
        arch('act')
        land('talk')
        arch('city')
        if not fallback and not mobile:
            arch('next')
        view('landing')
        cmd('resume-city')
        view('map' if fallback else 'walk')
        page.reload(wait_until='domcontentloaded')
        assert read()==saved and island()['found']==voyage['found']
        assert not missing and not errors,(missing,errors)
        return dict(width=width,flat=fallback,journeys=4,cancelled=0 if fallback else 2,
                    separateSaves=True,history=len(saved['history']),errors=errors,missing=missing)
    except Exception:
        print(key,errors,missing,read(),island(),panel.inner_text()[:250],flush=True)
        page.screenshot(path=output/f'{key}-failure.jpg',quality=84)
        raise
    finally:
        page.close()
if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--case',choices=['all','flat','mobile','desktop'],default='all')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    result=[]
    with sync_playwright() as pw:
        for case,width in [('flat',360),('mobile',390),('desktop',1280)]:
            if options.case not in ['all',case]:
                continue
            flags=['--disable-webgl'] if case=='flat' else [
              '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']+flags)
            result.append(exercise(browser,url,options.output,width,case=='flat'))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
            browser.close()
