"""Offline smoke test for the city. Only Vite uses the simulated win."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width):
    mobile = width < 600
    size = {'width':width, 'height':844 if mobile else 768}
    page = browser.new_page(viewport=size, has_touch=mobile, reduced_motion='reduce')
    page.set_default_timeout(120_000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.add_init_script("localStorage.setItem('ygo_real_resolution','eco')")
    page.goto(url, wait_until='domcontentloaded')
    dev = page.evaluate('!!window.__YGO_QA__')
    panel = page.locator('#city-modal')
    read = lambda: page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")

    def view(mode):
        page.wait_for_selector('#city-modal[data-view="' + mode + '"]:visible canvas')
        assert page.evaluate('document.activeElement.closest("#city-modal")!==null')

    def hit(sel):
        node = panel.locator(sel + ':visible').first
        node.tap() if mobile else node.click()

    def cmd(name):
        hit('[data-city="'+name+'"]')

    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=output/f'{width}-{name}.jpg',quality=92)
        print(width, name, flush=True)

    def visit(i):
        cmd('map')
        view('map')
        hit('[data-visit="'+str(i)+'"]')
        view('talk')

    def upload(data):
        page.set_input_files('#city-modal input[type=file]',{
            'name':'tournoi.json','mimeType':'application/json','buffer':json.dumps(data).encode()})

    try:
        page.locator('#btn-city').click()
        view('film')
        shot('opening')
        cmd('walk')
        view('walk')
        shot('street')
        cmd('glove')
        view('glove')
        assert '2 / 10' in panel.inner_text()
        shot('glove')
        cmd('walk')
        if mobile:
            visit(7)
            assert not panel.locator('[data-city=prepare]').count()
            shot('locked')
            cmd('walk')
            visit(3)
            shot('museum')
            cmd('prepare')
            view('prepare')
            hit('[value="ritual-balance"]')
            assert read()['deck']=='ritual-balance'
            shot('deck')
            cmd('talk')
            cmd('walk')
            cmd('account')
            view('account')
            with page.expect_download() as downloaded:
                cmd('export')
            source=json.loads(downloaded.value.path().read_bytes())
            assert source==read()
            upload({**source,'deck':'anything'})
            page.wait_for_selector('.city-message:not(:empty)')
            assert source==read()
            assert 'invalide' in panel.inner_text()
            # This file verifies the route to the last arena, not six played wins.
            history=[dict(id=f'city-{n}-ritual-balance',resultId=f'fixture-{n}',stake=2 if n<6 else 0,winner='player') for n in range(7)]
            page.once('dialog',lambda d:d.accept())
            upload({**source,'history':history,'spot':{'x':0,'z':-22.75}})
            view('walk')
            assert '10/10' in panel.inner_text() and read()['history']==history
            cmd('glove')
            shot('full')
            cmd('walk')
            cmd('action')
            view('talk')
            cmd('prepare')
            assert 'Sans mise' in panel.inner_text()
            assert not panel.locator('[name=stake]').count()
            shot('final')
            page.reload(wait_until='domcontentloaded')
            page.locator('#btn-city').click()
            view('walk')
            assert '10/10' in panel.inner_text()
            assert not errors,errors
            return dict(width=width,importedSemifinal=True,fullGlove=True,museum=True,titleDuelAvailable=True)
        cmd('action')
        view('talk')
        shot('talk')
        cmd('prepare')
        hit('[name=stake][value="2"]')
        hit('[value="three-dragons"]')
        assert 'gant vide' in panel.inner_text()
        shot('stake')
        cmd('duel')
        page.wait_for_selector('#player-hand .card-entity')
        status=page.locator('#campaign-duel-status')
        assert 'Mise 2' in status.inner_text()
        page.locator('#btn-settings').click()
        page.locator('#btn-suspend-duel').click()
        page.locator('#btn-resume-duel').wait_for()
        assert 'Tournoi' in page.inner_text('#duel-resume-detail')
        assert read()['history']==[]
        source=read()
        saved=page.evaluate("localStorage.getItem('ygo_active_duel_v1')")
        page.evaluate("localStorage.setItem('ygo_star_circuit_v1','damaged')")
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        view('account')
        page.once('dialog',lambda d:d.accept())
        upload(source)
        view('walk')
        assert page.evaluate("localStorage.getItem('ygo_active_duel_v1')")==saved
        cmd('exit')
        page.locator('#btn-resume-duel').click()
        page.wait_for_selector('#player-hand .card-entity')
        assert 'Mise 2' in status.inner_text()
        shot('resume')
        page.once('dialog',lambda d:d.accept())
        page.locator('#btn-reset').click()
        page.locator('#btn-result-city').wait_for()
        assert 'Gant vide' in page.inner_text('#gameover-text')
        assert len(read()['history'])==1 and read()['history'][0]['stake']==2
        assert page.locator('#btn-restart-duel').is_hidden() and page.locator('#btn-result-story').is_hidden()
        page.locator('#btn-result-city').click()
        view('talk')
        assert 'Gant vide' in panel.inner_text()
        if dev:
            cmd('prepare')
            cmd('duel')
            page.wait_for_function("window.__YGO_QA__.getGame()?.engine==='ocgcore-wasm' && window.__YGO_QA__.getGame()?._prompt")
            assert page.evaluate("window.__YGO_QA__.finishDuel('player','surrender')")
            page.locator('#btn-result-city').click()
            view('film')
            assert 'Un' in panel.inner_text()
            shot('first-win')
            cmd('walk')
            assert '3/10' in panel.inner_text() and '1/6' in panel.inner_text()
            assert len(read()['history'])==2
        assert page.evaluate("!localStorage.getItem('ygo_solo_campaign_v1') && !localStorage.getItem('ygo_beacons_v1')")
        assert not errors,errors
        return dict(width=width,strict=True,resume=True,stakeLost=2,reentry=True,simulatedWin=dev)
    except Exception:
        print(errors,flush=True)
        page.screenshot(path=output/f'failure-{width}.jpg')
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
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
            args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result=[]
        for width in options.width or [1024,390]:
            result.append(exercise(browser,url,options.output,width))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
        browser.close()
