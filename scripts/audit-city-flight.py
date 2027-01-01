"""Exercise boarding, two camera controls, three saved Duels and the return to the city."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    flat=width==320
    touch=width<600
    size={'width':width, 'height':820 if touch else 745}
    page=browser.new_page(viewport=size,has_touch=touch,
                          reduced_motion='reduce' if touch else 'no-preference')
    page.set_default_timeout(85_000)
    issues=[]
    root='#city-modal'
    label=str(width)
    page.on('pageerror',lambda e: issues.append(str(e)))
    page.on('console',lambda e: issues.append(e.text[:400]) if e.type=='error'
            and not (flat and 'webgl' in e.text.lower()) else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response',lambda r:issues.append(r.url) if r.status>=400 else None)
    page.goto(url,wait_until='domcontentloaded')
    dev=page.evaluate('!!window.__YGO_QA__')
    city=dict(format='star-circuit', version=1,intro=True,deck='tribute-investment',finish='classic',
              discoveries=[],spot=dict(x=0,z=10),history=[])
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
        assert page.locator(root+' :is(.city-sheet,.city-caption,.station-hud):visible').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        assert not issues,issues
        page.screenshot(path=output/f'{label}-{name}.jpg',quality=91)
        print(label,name,flush=True)
    def enter():
        cmd('prepare')
        check('prepare')
        assert page.locator(root+' [name=city-deck]').count()==6
        assert not page.locator(root+' [name=stake]').count()
        page.locator(root+' [name=city-deck][value="'+deck+'"]').check()
        assert read()['deck']=='tribute-investment'
        cmd('duel')
        if not touch:
            check('versus')
            if leg==1: shot('presentation')
            cmd('engage')
        ready()
    def ready():
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        scene=page.locator('#parallax-container[data-campaign-site]')
        assert scene.get_attribute('data-campaign-site')=='airship'
        assert f'Exhibition {leg}/3' in page.inner_text('#campaign-duel-status')
        if not flat:
            page.wait_for_function("document.querySelector('#parallax-container').style.getPropertyValue('--duel-venue').includes('blob:')")
    try:
        # The release build has no result injection. Load preceding results
        # only to inspect the gates and exercise the real forfeit each time.
        for leg,deck in enumerate(['rank-four','link-exchange','synchronization'],start=1):
            key=f'aero-{leg}-{deck}'
            page.reload(wait_until='domcontentloaded')
            hit('#btn-city')
            if not flat:
                check('walk')
                cmd('map')
            check('map')
            cmd('air-port')
            check('flight')
            if leg==1: shot('gare')
            cmd('air-board')
            if not touch:
                check('takeoff')
                if leg==1: shot('envol')
                cmd('air-deck')
            if not flat:
                check('skydeck')
                if leg==1:
                    shot('pont')
                    page.keyboard.press('v')
                    assert 'extérieure' in page.locator('[data-city=air-eyes]').inner_text()
                    page.keyboard.press('v')
                    page.keyboard.press('e')
                    page.locator('[data-city=air-action]').filter(has_text='Parler').wait_for()
                    cmd('air-action')
                    check('talk')
                    page.keyboard.press('Escape')
                    check('skydeck')
                cmd('air-tournament')
            check('skycup')
            assert page.locator('[data-city^=air-challenge-]:enabled').count()==leg
            if leg==1: shot('exhibitions')
            cmd('air-challenge-'+str(leg))
            check('talk')
            if leg==1: shot('parler')
            before=read()['history']
            ground=read()['spot']
            assert abs(ground['x']-16.18)<.02 and abs(ground['z']+12.125)<.02,ground
            enter()
            hit('#btn-settings')
            hit('#btn-suspend-duel')
            page.locator('#btn-resume-duel').wait_for()
            assert read()['history']==before
            page.reload(wait_until='domcontentloaded')
            hit('#btn-resume-duel')
            ready()
            shot(str(leg)+'-reprise')
            page.once('dialog',lambda d:d.accept())
            hit('#btn-reset')
            assert 'BORD' in page.locator('#btn-result-city:visible').inner_text()
            hit('#btn-result-city')
            check('talk')
            assert read()['history'][-1]['winner']=='opponent'
            assert read()['history'][-1]['id']==key
            assert 'Défaite' in page.inner_text(root)
            if dev:
                enter()
                page.wait_for_function("window.__YGO_QA__.getGame()?.engine==='ocgcore-wasm' && window.__YGO_QA__.getGame()?._prompt")
                assert page.evaluate("window.__YGO_QA__.finishDuel('player','surrender')")
                hit('#btn-result-city')
                check('salute')
                assert read()['history'][-1]['id']==key
                assert read()['history'][-1]['winner']=='player'
                shot(str(leg)+'-victoire')
                cmd('air-tournament')
                check('skycup')
                cmd('air-land')
                check('map' if flat else 'walk')
            else:
                saved=read()
                saved['history'].append(dict(resultId='ui-stage-'+str(leg),id=key,stake=0,winner='player'))
                page.evaluate("v=>localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(v))",saved)
            assert all(a['stake']==0 for a in read()['history'])
            assert read()['deck']=='tribute-investment'
            assert read()['spot']==ground
        assert not issues,issues
        return dict(width=width,flat=flat,loans=3,restores=3,forfeits=3,stagedCelebrations=3 if dev else 0)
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
        for w in options.width or [320,390,1280]:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if w==320 else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            report.append(run(browser,url,options.output,w))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
