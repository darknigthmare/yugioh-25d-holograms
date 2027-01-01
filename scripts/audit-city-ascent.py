"""Four-way elevator seeding, direct target selection, resume and title bracket."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    flat=width==320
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
    def menu():
        page.reload(wait_until='domcontentloaded')
        hit('#btn-city')
        if not flat:
            check('walk')
            page.keyboard.press('b')
        else:
            check('map')
            cmd('loc-map')
        check('locators')
        cmd('lift-open')
        check('lifts')
    try:
        menu()
        shot('grille')
        cmd('lift-watch-3')
        shot('rival')
        cmd('lift-watch-0')
        for seq,target in enumerate([1,2,3,1]):
            if seq==0 and not touch:
                page.keyboard.press(str(target))
            else:
                cmd('lift-strike-'+str(target))
            check('lift-hit')
            if seq==0:
                shot('attaque')
                assert read()['ascent']==[target]
                menu()
                assert 'Tour 3' in page.inner_text('.lift-player')
                shot('reprise')
                continue
            if touch:
                if page.locator('[data-city=lift-fast]:visible').count():
                    cmd('lift-fast')
                else:
                    cmd('lift-next')
            check('lifts')
            assert len(read()['ascent'])==seq+1
        assert 'Cercle des mages' in page.inner_text('.lift-ranking')
        shot('affiches')
        cmd('lift-replay')
        check('lift-record')
        assert page.locator(root+' ol li').count()>8
        cmd('lift-open')
        check('lifts')
        cmd('loc-go-6')
        if not flat:
            if not touch:
                check('takeoff')
                cmd('air-deck')
            check('skydeck')
            cmd('air-action')
            page.locator('[data-city=air-action]').filter(has_text='Parler').wait_for()
            cmd('air-action')
        check('talk')
        assert 'Cercle des mages' in page.inner_text(root)
        cmd('prepare')
        check('prepare')
        cmd('duel')
        if not touch:
            cmd('engage')
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        assert 'Demi-finale' in page.inner_text('#campaign-duel-status')
        hit('#btn-settings')
        hit('#btn-suspend-duel')
        page.locator('#btn-resume-duel').wait_for()
        page.reload(wait_until='domcontentloaded')
        hit('#btn-resume-duel')
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        shot('demi')
        page.once('dialog',lambda d:d.accept())
        hit('#btn-reset')
        hit('#btn-result-city')
        check('loc-result')
        assert read()['history'][-1]['id']=='locator-7-r4-tribute-investment'
        assert read()['history'][-1]['winner']=='opponent'
        assert read()['ascent']==[1,2,3,1]
        cmd('loc-map')
        check('locators')
        assert page.locator('[data-city=lift-open]:visible').inner_text()=='Voir les affiches'
        cmd('lift-open')
        check('lifts')
        assert page.locator('[data-city^=lift-strike-]').count()==0
        assert 'Cercle des mages' in page.inner_text('.lift-ranking')
        assert read()['ascent']==[1,2,3,1]
        assert not issues,issues
        return dict(width=width,flat=flat,choices=read()['ascent'],reloaded=True,restored=True)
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
                args=['--no-sandbox']+(['--disable-webgl'] if w==320 else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            report.append(run(browser,url,options.output,w))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
