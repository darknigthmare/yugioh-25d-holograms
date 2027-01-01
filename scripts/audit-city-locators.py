"""Exercise the city tournament UI from the clock to the island."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width, title_only=False):
    flat=width==320
    touch=width<600
    size={'width':width, 'height':320 if width==568 else 820 if touch else 745}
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
            if leg in (1,6,7,8): shot(f'presentation-{leg}')
            cmd('engage')
        ready()
    def ready():
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        scene=page.locator('#parallax-container[data-campaign-site]')
        expected=['clock','centre','centre','harbour','centre','airship','tower','tower'][leg-1]
        assert scene.get_attribute('data-campaign-site')==expected
        status=page.inner_text('#campaign-duel-status')
        assert '/6 cartes' in status and 'Tournoi de la ville' in status,status
        if not flat:
            page.wait_for_function("document.querySelector('#parallax-container').style.getPropertyValue('--duel-venue').includes('blob:')")

    def ceremony():
        # Replay an existing complete tournament. Always exercise the title
        # through public controls, including when built without the QA hook.
        city['spot']=dict(x=16.18,z=-12.125)
        city['history']=[dict(resultId='ui-stage-'+str(j),id=f'locator-{j}-rank-four',
                              stake=0,winner='player') for j in range(1,9)]
        page.evaluate("v=>localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(v))",city)
        page.reload(wait_until='domcontentloaded')
        hit('#btn-locators')
        check('locators')
        assert not page.locator('[data-city^=loc-go-]').count()
        assert page.locator('.locator-shard').count()==6
        before=read()
        if flat:
            assert page.locator('[data-city=loc-cup]').count()==0
        else:
            cmd('loc-cup')
            for i in range(3):
                check('loc-title')
                page.locator('.locator-cup small').filter(has_text='0'+str(i+1)+' / 03').wait_for()
                if not touch:
                    cmd('loc-pause')
                    assert page.locator('[data-city=loc-pause]').inner_text()=='Lire'
                else:
                    assert not page.locator('[data-city=loc-pause]').count()
                page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
                assert page.locator('.locator-cup').evaluate('el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1')
                shot('coupe-'+str(i))
                cmd('loc-next')
            check('locators')
            cmd('loc-cup')
            cmd('loc-next')
            cmd('loc-prev')
            page.keyboard.press('Escape')
            check('locators')
        assert before==read()
        cmd('archive')
        check('archive')
        cmd('replay-0')
        check('loc-result')
        assert page.locator('[data-city=loc-cup]').count()==int(not flat)
        assert not issues,issues
        return dict(width=width,flat=flat,shots=0 if flat else 3,archived=True,unchanged=True)
    try:
        if title_only:
            return ceremony()
        # Use the same input as a player. In a release build, forfeit each
        # encounter, then load a fixture of the previous leg to test gating.
        # The end-to-end victories are audited by audit-star-locator.mjs.
        route=[1,4,2,5,3,6,7,8]
        prior=[]
        losses=0
        for seq,leg in enumerate(route):
            deck=['rank-four','link-exchange','synchronization'][leg%3]
            key=f'locator-{leg}-{deck}'
            ground=[(87,47.25),(-12,13.25),(-25,2.25),(-130,-4.75),(12,13.25)]+[(16.18,-12.125)]*3
            # Start on foot, on the southern end of the square or nearby.
            x,z=ground[leg-1]
            city['spot']=dict(x=x,z=z+(3.87 if seq==0 else .12))
            city['history']=prior
            page.evaluate("v=>localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(v))",city)
            page.reload(wait_until='domcontentloaded')
            hit('#btn-city')
            if not flat:
                check('walk')
                if seq==0: shot('place')
                page.keyboard.press('b')
            else:
                check('map')
                cmd('loc-map')
            check('locators')
            assert page.locator('[data-city^=loc-go-]').count()==(5-seq if 0<seq<5 else 1)
            assert page.locator('[data-city=loc-aquarium]').count()==int(seq==3)
            assert page.locator('.locator-shard').count()==min(6,seq+1)
            if seq in (0,1,5,6): shot('plan-'+str(seq))
            cmd('loc-go-'+str(leg-1))
            if seq>=5 and not flat:
                if not touch:
                    check('takeoff')
                    shot('arrivee-'+str(leg))
                    cmd('air-deck')
                check('skydeck')
                shot('pont-'+str(leg))
                page.keyboard.press('v')
                assert 'extérieure' in page.locator('[data-city=air-eyes]').inner_text()
                page.keyboard.press('e')
                page.locator('[data-city=air-action]').filter(has_text='Parler').wait_for()
                cmd('air-action')
                check('talk')
                cmd('loc-stand')
                check('skydeck')
                cmd('air-action')
            check('talk')
            if seq in (0,1,5,6,7): shot('parler-'+str(leg))
            before=read()['history']
            assert before==prior
            enter()
            hit('#btn-settings')
            hit('#btn-suspend-duel')
            page.locator('#btn-resume-duel').wait_for()
            assert read()['history']==before
            page.reload(wait_until='domcontentloaded')
            hit('#btn-resume-duel')
            ready()
            if leg in (1,4,6,7,8): shot(str(leg)+'-reprise')
            outcome='player' if dev else 'opponent'
            if dev:
                page.wait_for_function("window.__YGO_QA__.getGame()?.engine==='ocgcore-wasm' && window.__YGO_QA__.getGame()?._prompt")
                assert page.evaluate("window.__YGO_QA__.finishDuel('player','surrender')")
            else:
                page.once('dialog',lambda d:d.accept())
                hit('#btn-reset')
                losses+=1
            assert 'TOURNOI' in page.locator('#btn-result-city:visible').inner_text()
            hit('#btn-result-city')
            check('loc-result')
            assert read()['history'][-1]['winner']==outcome
            assert read()['history'][-1]['id']==key
            assert all(a['stake']==0 for a in read()['history'])
            assert read()['deck']=='tribute-investment'
            assert page.locator('.locator-shard').count()==(min(6,seq+2) if dev else seq if seq<5 else 6)
            if leg in (1,3,7,8): shot(str(leg)+'-resultat')
            cmd('loc-map')
            check('locators')
            if dev:
                prior=read()['history']
            else:
                prior.append(dict(resultId='ui-stage-'+str(leg),id=key,stake=0,winner='player'))
        if dev:
            assert not page.locator('[data-city^=loc-go-]').count()
            cmd('archive')
            check('archive')
            cmd('older')
            cmd('replay-7')
            check('loc-result')
            assert page.locator('.locator-shard').count()==2
            cmd('archive')
        assert not issues,issues
        return dict(width=width,flat=flat,loans=8,restores=8,forfeits=losses,stagedCelebrations=8-losses)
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
    args.add_argument('--title-only',action='store_true')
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
            report.append(run(browser,url,options.output,w,options.title_only))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
