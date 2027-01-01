"""Following both ending paths in the browser. Native wins are audited separately."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, signal, width, flat):
    label = ('plan' if flat else str(width)) + '-' + signal
    mobile = width < 600
    size = {'width': width, 'height': 820 if mobile else 735}
    page = browser.new_page(viewport=size, has_touch=mobile, reduced_motion='reduce')
    page.set_default_timeout(85_000)
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('console', lambda e: issues.append(e.text[:400]) if e.type == 'error' and
            not (flat and 'webgl' in e.text.lower()) else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    page.goto(url, wait_until='domcontentloaded')
    dev = page.evaluate('!!window.__YGO_QA__')
    city = dict(format='star-circuit', version=1, intro=True, deck='tribute-investment', finish='classic',
                discoveries=['harbour'], spot=dict(x=-130,z=-4.75), passage=signal,
                history=[dict(id='city-8-tribute-investment', resultId='pier', stake=0, winner='player')])
    journey = dict(version=1, intro=True, spot=dict(x=1.8,z=7.85), found=['memory-0'], ending=None)
    page.evaluate("""([s,v])=>{
        localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
        localStorage.setItem('ygo_beacons_v1',JSON.stringify(v));
        localStorage.setItem('ygo_real_resolution','eco');
        localStorage.setItem('ygo_city_quality','eco');
        localStorage.setItem('ygo_isles_quality','eco');
    }""", [city, journey])
    def check(mode):
        page.locator(root + '[data-view="' + mode + '"]:visible').wait_for()
    def hit(sel):
        node=page.locator(sel + ':visible').last
        node.tap() if mobile else node.click()
    def cmd(name):
        hit(root + ' [' + attr + '="' + name + '"]')
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator(root + ' :is(.city-sheet,.city-caption,.voyage-talk):visible').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        assert not issues, issues
        page.screenshot(path=output/f'{label}-{name}.jpg', quality=91)
        print(label, name, flush=True)
    def enter():
        if island:
            cmd('strait-deck')
            assert page.locator(root+' [data-do^=strait-deck-]').count()==6
            cmd('strait-deck-'+deck)
        else:
            cmd('prepare')
            check('prepare')
            assert page.locator(root+' [name=city-deck]').count()==6
            assert not page.locator(root+' [name=stake]').count()
            page.locator(root+' [name=city-deck][value="'+deck+'"]').check()
            cmd('duel')
        ready()
    def ready():
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        scene=page.locator('#parallax-container[data-campaign-site]')
        assert scene.get_attribute('data-campaign-site')==('coast' if island else 'harbour')
        assert f'Détroit {leg}/2' in page.inner_text('#campaign-duel-status')
        if not flat:
            page.wait_for_function("document.querySelector('#parallax-container').style.getPropertyValue('--duel-venue').includes('blob:')")
    try:
        # The result-UI smoke uses Vite's development hook only. A release
        # server has no hook. Seed the prior ledger to reach both shores there.
        for leg in [1,2]:
            island = (leg==2)==(signal=='lamp')
            root, attr = ('#story-modal','data-do') if island else ('#city-modal','data-city')
            deck='synchronization' if island else 'rank-four'
            key=f'strait-{signal}-{leg}-{deck}'
            page.reload(wait_until='domcontentloaded')
            hit('#btn-story' if island else '#btn-city')
            if island:
                check('walk')
                cmd('act')
                check('talk')
                cmd('strait-brief')
            else:
                if not flat:
                    check('walk')
                    cmd('map')
                check('map')
                cmd('strait-series')
                check('strait-series')
                assert page.locator('[data-city^=strait-leg-]').count()==leg
                cmd('strait-leg-'+str(leg))
            check('talk')
            shot(str(leg)+'-avant')
            before=read()['history']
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
                check('film' if island else 'dock')
                assert read()['history'][-1]['id']==key
                assert read()['history'][-1]['winner']=='player'
                if leg==2:
                    assert ('Le poinçon solaire' if signal=='lamp' else 'La rose des profondeurs') in page.text_content(root)
                shot(str(leg)+'-scene')
                if island:
                    cmd('next')
                else:
                    cmd('strait-series')
                    check('strait-series')
            else:
                saved=read()
                saved['history'].append(dict(resultId='ui-stage-'+str(leg),id=key,stake=0,winner='player'))
                page.evaluate("v=>localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(v))",saved)
            assert all(a['stake']==0 for a in read()['history'])
            assert read()['passage']==signal
            assert page.evaluate("JSON.parse(localStorage.ygo_beacons_v1).found")==['memory-0']
            assert not page.evaluate("localStorage.getItem('ygo_solo_campaign_v1')")
        assert not issues,issues
        return dict(signal=signal, width=width, flat=flat, losses=2, resumes=2, simulatedWins=2 if dev else 0)
    except Exception:
        print(issues, page.evaluate("document.querySelector('#city-modal:modal,#story-modal:modal')?.dataset.view"), flush=True)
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
        for w,flat in [(320,True),(390,False),(1280,False)]:
            if options.width and w not in options.width:
                continue
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if flat else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            for signal in ['lamp','lanterns']:
                report.append(run(browser,url,options.output,signal,w,flat))
                (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
