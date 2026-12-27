"""Reach every Terrain from the city, win its three seals and release the waters."""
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
    page.on('console', lambda e: errors.append(e.text[:400]) if (e.type == 'error' or 'Cité 3D indisponible' in e.text)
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

    answers = {
        '59197169': ([1,3,4], [1,3], [0]),
        '22702055': ([1,5], [2,3], [1]),
        '23424603': ([1,3,5], [1,3], [3]),
        '86318356': ([0,2,3,5], [1,3,4], [2]),
        '87430998': ([0,2,3,5], [0,4], [2]),
        '50913601': ([0,2,4,5], [1,3], [1])
    }
    def visit(i):
        cmd('land-'+i)
        # Let any train complete naturally. In reduced motion the stop can
        # already be past by the time a second touch lands on the screen.
        view('valley')
    def solve(name, picks, wrong=False):
        cmd('test-'+name)
        view('field-test')
        if wrong:
            previous=read()
            cmd('mark-0')
            cmd('valley-check')
            assert read()==previous and not panel.locator('.drill-readout.correct').count()
            cmd('valley-hint')
            assert panel.locator('.drill-readout').inner_text()
            cmd('mark-0')
        for u in picks:
            cmd(f'mark-{u}')
        if wrong:
            shot('types')
        if name=='23424603-3':
            shot('combat')
        cmd('valley-check')
        assert panel.locator('.drill-readout.correct').count()==1
        assert read()['seals'].count(name)==1
        if name=='87430998-2':
            shot('resultat')
        cmd('valley-back')
        view('valley')
    try:
        # Begin at the station with a first-day ledger, no saved solves.
        city = fixture(False)
        city['spot']=dict(x=6,z=-12.75)
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""c=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(c));
          localStorage.setItem('ygo_real_resolution','eco');
        }""",city)
        page.reload(wait_until='domcontentloaded')
        hit('#btn-city')
        if not fallback:
            page.wait_for_selector('#city-modal[data-view]:visible')
            assert not errors and panel.get_attribute('data-view')!='map', errors
            view('walk')
            cmd('map')
        view('map')
        shot('carte')
        cmd('valley-map')
        shot('terrains')
        if fallback:
            visit('aqueduct')
            assert not panel.locator('[data-city="flow"]').count()
            cmd('map')
        count=0
        for i,steps in answers.items():
            visit(i)
            if not fallback:
                shot('lieu-'+i)
            for n,picks in enumerate(steps,1):
                name=f'{i}-{n}'
                solve(name,picks,count==0)
                count+=1
                assert len(read()['seals'])==count
                if count==1:
                    solve(name,picks)
                    assert len(read()['seals'])==1
            # The guest Duels are independent of unlocking the sluice.
            cmd('challenge-'+str(11+count//3))
            view('talk')
            cmd('prepare')
            view('prepare')
            assert panel.locator('[name=city-deck]').count()==3
            assert not panel.locator('[name=stake]').count()
            cmd('talk')
            view('talk')
            cmd('land-'+i)
            view('valley')
            if count!=18:
                cmd('map')
        visit('aqueduct')
        shot('ecluses')
        cmd('flow')
        view('confluence')
        if not mobile:
            for n in (1,5,9):
                page.wait_for_function(f"document.querySelector('.city-caption progress')?.value > {n}")
                shot(f'cascade-{n}')
        else:
            assert not panel.locator('progress').count()
            for step in (1,2):
                cmd('flow-next')
                shot(f'cascade-{step}')
            cmd('valley-back')
        view('valley')
        saved=read()
        assert saved['sluice'] is True
        assert len(set(saved['seals']))==18 and saved['history']==[]
        page.reload(wait_until='domcontentloaded')
        hit('#btn-city')
        if not fallback:
            view('walk')
            cmd('action')
        else:
            visit('aqueduct')
        view('valley')
        assert panel.locator('[data-city="flow"]').count()==1
        assert read()==saved and not missing and not errors,(missing,errors)
        return dict(width=width,flat=fallback,solved=count,hint=True,wrongRejected=True,
                    replayed=1,restored=True,seals=6,challenges=count//3,errors=errors,missing=missing)
    except Exception:
        print(key,errors,missing,read(),panel.inner_text()[:250],flush=True)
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
