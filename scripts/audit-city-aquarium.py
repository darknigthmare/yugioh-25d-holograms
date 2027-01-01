"""Check the west aquarium, optional two-card ante and an actual Duel suspension."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width):
    flat=width==320
    touch=width<800
    height={320:650,390:820,568:320,742:390}.get(width,790)
    page=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,
                          reduced_motion='reduce' if touch else 'no-preference')
    page.set_default_timeout(145_000)
    issues=[]
    root=page.locator('#city-modal')
    page.on('pageerror',lambda e: issues.append(str(e)))
    page.on('console',lambda e: issues.append(e.text[:400]) if e.type=='error'
            and not (flat and 'webgl' in e.text.lower()) else None)
    page.route('**/*',lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response',lambda r: issues.append(r.url) if r.status>=400 else None)
    page.goto(url,wait_until='domcontentloaded')
    # A previous clock, museum and market victory. Both the ante and
    # access to the quarterfinal must be recomputed by the app on reload.
    history=[dict(resultId=f'gate-{i}',id=f'locator-{i}-three-dragons',stake=0,winner='player') for i in [1,3,2]]
    city=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',
              discoveries=[],spot=dict(x=-87,z=47),history=history)
    page.evaluate("""s=>{
      localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
      localStorage.setItem('ygo_real_resolution','eco');
      localStorage.setItem('ygo_city_quality','eco');
    }""",city)
    page.reload(wait_until='domcontentloaded')

    def check(mode):
        page.locator('#city-modal[data-view="'+mode+'"]:visible').wait_for()

    def hit(sel):
        node=page.locator(sel+':visible').last
        node.tap() if touch else node.click()

    def cmd(name):
        hit('#city-modal [data-city="'+name+'"]')

    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")

    def shot(name):
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert root.locator('.city-sheet:visible,.city-caption:visible,.ocean-show:visible').evaluate_all(
            'layers=>layers.every(el=>el.clientWidth+1>=el.scrollWidth)')
        assert not issues, issues
        page.screenshot(path=output/f'{width}-{name}.jpg',quality=91)
        print(width,name,flush=True)

    def ready():
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        assert page.locator('#parallax-container').get_attribute('data-campaign-site')=='aquarium'
        status=page.locator('#campaign-duel-status').inner_text()
        assert '4/6 cartes' in status and '2 en jeu' in status,status
        if not flat:
            page.wait_for_function(
                "document.querySelector('#parallax-container').style.getPropertyValue('--duel-venue').includes('blob:')")

    try:
        hit('#btn-city')
        if not flat:
            check('walk')
            page.keyboard.press('e')
            check('aquarium')
            if not touch:
                cmd('aqua-pause')
                assert page.locator('[data-city=aqua-pause]').inner_text()=='Lire'
                cmd('aqua-pause')
                page.wait_for_function("document.querySelector('.ocean-show input').valueAsNumber > 0.6")
            else:
                shot('saut')
                for i in range(4):
                    cmd('aqua-frame')
                    assert abs(page.locator('.ocean-show input').evaluate('el=>el.valueAsNumber')-[4.35,6.4,.7,3.3][i])<.01
            track=root.locator('[name=aqua-position]')
            track.focus()
            page.keyboard.press('End')
            page.keyboard.press('ArrowLeft')
            assert track.evaluate('el=>el.valueAsNumber')==7.99
            if not touch:
                assert root.locator('[data-city=aqua-pause]').inner_text()=='Lire'
            cmd('aqua-0')
            shot('galerie')
            cmd('aqua-rays')
            assert root.locator('[data-city=aqua-rays]').inner_text()=='Banc de poissons'
            shot('raies')
            page.keyboard.press('ArrowLeft')
            assert page.locator('[data-city=aqua-2]').get_attribute('aria-pressed')=='true'
            shot('lagune')
            page.keyboard.press('Escape')
            check('walk')
            cmd('map')
        check('map')
        menu=root.locator('[name=city-destination]')
        assert menu.locator('optgroup[label=Aquarium] option').count()==3
        assert root.locator('.city-atlas [data-pin=aquarium]').count()==1
        if not flat:
            assert root.locator('.city-radar [data-pin=aquarium]').count()==1
        shot('plan')
        hit('.city-atlas [data-city=aquarium]')
        check('aquarium')
        shot('spectacle')
        cmd('loc-aquarium')
        check('talk')
        assert '6/6' in root.locator('.city-caption').inner_text()
        assert read()['history']==history
        cmd('loc-map')
        check('locators')
        assert root.locator('.locator-shard').count()==4
        assert root.locator('[data-city^=loc-go-]').count()==2
        shot('choix')
        cmd('loc-aquarium')
        check('talk')
        shot('parole')
        cmd('prepare')
        check('prepare')
        assert root.locator('[name=city-deck]').count()==6
        assert not root.locator('[name=stake]').count()
        assert 'Umi' in root.locator('.valley-sign').inner_text()
        root.locator('[name=city-deck][value=rank-four]').check()
        shot('mises')
        cmd('duel')
        if not touch:
            check('versus')
            cmd('engage')
        ready()
        hit('#btn-settings')
        hit('#btn-suspend-duel')
        page.locator('#btn-resume-duel').wait_for()
        assert read()['history']==history
        page.reload(wait_until='domcontentloaded')
        hit('#btn-resume-duel')
        ready()
        shot('reprise')
        page.once('dialog',lambda d:d.accept())
        hit('#btn-reset')
        hit('#btn-result-city')
        check('loc-result')
        assert root.locator('.locator-shard').count()==2
        assert 'Deux cartes perdues' in root.locator('.locator-panel').inner_text()
        assert read()['history'][:-1]==history
        result=read()['history'][-1]
        assert result['winner']=='opponent' and result['id']=='locator-aquarium-rank-four' and result['stake']==0
        assert read()['deck']=='tribute-investment'
        shot('defaite')
        cmd('loc-map')
        check('locators')
        assert root.locator('[data-city^=loc-go-]').count()==4
        assert not root.locator('[data-city=loc-aquarium]').count()
        assert not issues, issues
        return dict(width=width,scores=[4,2],resumed=True,forfeit=True,flat=flat,loans=6,
                    stillEligible=False,errors=issues)
    except Exception:
        print(issues,flush=True)
        page.screenshot(path=output/f'{width}-failure.jpg')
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
            args=['--no-sandbox']+(['--disable-webgl'] if w==320 else
                  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=args)
            report.append(exercise(browser,url,options.output,w))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
