"""Story routes and epilogue playback. The completed ledger is a UI fixture."""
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
    def start(data):
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate('''data=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(data));
          localStorage.setItem('ygo_real_resolution','eco');
        }''',data)
        page.reload(wait_until='domcontentloaded')
        hit('#btn-city')
        view('map' if fallback else 'walk')

    def routes():
        cmd('account')
        cmd('trails')
        view('trails')
        assert panel.locator('.city-route').count()==8
    try:
        # Keep a track pin after visiting its first step or exporting a save.
        start(fixture(False))
        routes()
        shot('pistes')
        cmd('track-lanterns')
        view('site')
        assert read()['trail']=='lanterns' and read()['discoveries']==['harbour']
        cmd('walk')
        if not fallback:
            assert 'Quai des départs' in page.inner_text('.city-target')
            page.reload(wait_until='domcontentloaded')
            hit('#btn-city')
            view('walk')
            assert 'Quai des départs' in page.inner_text('.city-target')
            shot('etape')
        routes()
        assert 'Quai des départs' in panel.locator('[data-mark=pinned]').inner_text()
        cmd('unpin')
        assert 'trail' not in read()
        # A Champion with just three exhibitions can already visit the pier.
        incomplete=fixture()
        incomplete['history']=incomplete['history'][:11]
        incomplete['finish']=incomplete['deck']
        incomplete['spot']=dict(x=-95,z=2.25)
        start(incomplete)
        if fallback:
            cmd('site-summit')
        else:
            cmd('action')
        view('site')
        assert '3/4' in panel.inner_text() and not panel.locator('[data-city=dawn-start]').count()
        data=fixture()
        data['spot']=dict(x=-96,z=3)
        start(data)
        routes()
        cmd('track-dawn')
        view('site')
        assert read()['trail']=='dawn'
        shot('signal')
        cmd('dawn-start')
        view('dawn')
        auto=not mobile and not fallback
        if auto:
            cmd('dawn-pause')
            assert 'Reprendre' in panel.inner_text()
        assert panel.locator('[data-city=dawn-back]').is_disabled()
        for i,title in enumerate(['Les quatre témoins','Un arrêt de plus','Au-delà de minuit','La première rame']):
            if i:
                cmd('dawn-next')
            assert title in panel.locator('.city-caption h2').inner_text()
            if i==1:
                cmd('dawn-back')
                assert 'Les quatre témoins' in panel.inner_text()
                cmd('dawn-next')
            page.wait_for_timeout(200)
            shot('plan'+str(i+1))
        if auto:
            cmd('dawn-pause')
        else:
            cmd('dawn-next')
        view('morning')
        shot('matin')
        after=read()
        assert after['dawn'] and 'trail' not in after
        assert after['history']==data['history'] and after['discoveries']==data['discoveries']
        assert after['spot']==dict(x=-95,z=2.25)
        cmd('walk')
        routes()
        shot('fin')
        cmd('dawn-replay')
        view('dawn')
        cmd('dawn-skip')
        view('trails')
        assert after==read()
        assert not errors,errors
        assert not missing,missing
        return dict(width=width,flat=fallback,chapters=7,scenes=4,pin=True,replay=True,wrongUnlock=False,errors=errors)
    except Exception:
        print(key,errors,missing,read(),panel.inner_text()[:350],flush=True)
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
