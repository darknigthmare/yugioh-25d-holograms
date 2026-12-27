"""Visit every jetty, interrupt an approach, travel, reload and continue to a Duel."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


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
    stats=[]
    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("localStorage.setItem('ygo_real_resolution','eco')")
        hit('#btn-city')
        if not fallback:
            cmd('walk')
            cmd('map')
            view('map')
            cmd('dock-club')
            view('walk')
            cmd('action')
            assert 'Arrêter le trajet' not in panel.inner_text()
            cmd('map')
        view('map')
        cmd('dock-club')
        view('dock')
        assert read()['spot']=={'x':0,'z':50.74}
        shot('ponton')
        for i,(name,x) in enumerate([('lanterns',-60),('tides',60),('club',0)]):
            cmd('sail-'+name)
            if not fallback:
                view('crossing')
                if i==0 and not mobile:
                    page.wait_for_function("document.querySelector('.city-caption progress')?.value > 2.45")
                    shot('mer')
                    page.keyboard.press('Escape')
                elif i==2 and not mobile:
                    cmd('land')
                view('walk')
            else:
                view('map')
            saved=read()
            assert saved['spot']=={'x':x,'z':50.74},saved
            assert not saved['history'] and not saved['discoveries']
            stats.append(name)
            if i==0:
                page.reload(wait_until='domcontentloaded')
                hit('#btn-city')
                view('map' if fallback else 'walk')
                assert read()==saved
            if i<2:
                if not fallback:
                    cmd('action')
                else:
                    cmd('dock-'+name)
                view('dock')
        if not fallback:
            shot('retour')
            cmd('map')
            cmd('by-sea')
            shot('carte')
            hit('#city-modal [data-visit="10"]')
            view('crossing')
            view('talk')
            assert read()['spot']=={'x':130,'z':-4.75}
            assert not panel.locator('[data-city=prepare]').count()
            cmd('find-garden')
            view('site')
            assert read()['discoveries']==['garden']
            cmd('challenge-10')
            view('talk')
            cmd('prepare')
            view('prepare')
            assert 'Sans mise' in panel.inner_text()
            assert not panel.locator('input[name=stake]').count()
            shot('defi')
        assert not errors,errors
        assert not missing,missing
        return dict(width=width,flat=fallback,stops=stats,reload=True,duel=not fallback,errors=errors)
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
