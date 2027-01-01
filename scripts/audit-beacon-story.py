"""Travel through the campaign in Chromium. Run against a local build or
Vite. Only the Vite version exercises the DEV-only simulated victory.
"""
import argparse
from pathlib import Path
from urllib.parse import urlsplit
import json
from playwright.sync_api import sync_playwright


def exercise(browser, url, out, width, endgame=False):
    height = 844 if width < 500 else 768
    page = browser.new_page(viewport={'width': width, 'height': height},
                            has_touch=width < 500, reduced_motion='reduce')
    page.set_default_timeout(120_000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:550]) if m.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    # Only the main campaign save and the travel notebook are preloaded.
    page.add_init_script("localStorage.setItem('ygo_real_resolution','eco')")
    page.goto(url, wait_until='domcontentloaded')
    dev = page.evaluate('!!window.__YGO_QA__')
    def click(selector):
        print('Click',selector,flush=True)
        page.locator(selector).click()
    def button(action):
        click('#story-modal [data-do="'+action+'"]:visible >> nth=0')
    def key(k):
        page.keyboard.press(k)
    def wait(mode):
        page.wait_for_selector('#story-modal:not(.hidden)[data-view="'+mode+'"] canvas')
        assert page.evaluate('document.activeElement.closest("#story-modal")!==null')
    def shot(name):
        page.screenshot(path=out / f'{width}-{name}.jpg',quality=92)
        print(width, name, flush=True)
    def book():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_beacons_v1'))")
    try:
        if endgame:
            click('#btn-open-campaign')
            page.evaluate("""() => {
                const ids = [...document.querySelectorAll('#campaign-chapters [data-mission-launch]')].map(e=>e.dataset.missionLaunch);
                if(ids.length !== 12) throw Error('Twelve mission IDs required');
                const missions=Object.fromEntries(ids.map(id=>[id,{attempts:1,wins:1,bestMedal:1,bestPlayerLP:4000,bestTurnCount:12}]));
                localStorage.setItem('ygo_solo_campaign_v1',JSON.stringify({version:1,missions,processedResultIds:[]}));
                localStorage.setItem('ygo_beacons_v1',JSON.stringify({version:1,intro:true,spot:{x:30,z:-30.75},
                  found:['memory-0','memory-1','memory-2']}));
            }""")
            page.reload(wait_until='domcontentloaded')
            click('#btn-story')
            for ending in ['dawn','tide']:
                wait('walk')
                key('e')
                wait('talk')
                button(ending)
                wait('film')
                assert book()['ending']==ending
                shot(ending)
                key('Escape')
            key('Escape')
            assert page.locator('#btn-story').is_visible()
            assert not errors, errors
            return {'width':width, 'endings':['dawn','tide'], 'preparedSave':True}
        click('#btn-story')
        wait('film')
        shot('opening')
        key('Escape')
        wait('walk')
        shot('port')
        assert 'Cadet' in page.inner_text('.voyage-goal')
        key('m')
        wait('map')
        assert page.locator('[data-go="first-formation"]').count()==1
        key('Escape')
        wait('walk')
        if width < 500:
            page.locator('.voyage-radar').tap()
            wait('map')
            page.locator('[data-go="memory-0"]').tap()
            wait('talk')
            assert book()['found']==['memory-0']
            button('walk')
            key('m')
            page.locator('[data-go="hold-the-line"]').tap()
            wait('talk')
            assert 'fermé' in page.inner_text('.voyage-talk')
            assert not page.locator('[data-do="duel"]').count()
            shot('locked')
            key('Escape')
            key('Escape')
            page.reload(wait_until='domcontentloaded')
            click('#btn-story')
            wait('walk')
            assert '1 / 3' in page.inner_text('.voyage-count')
            key('Escape')
            assert not errors, errors
            return {'width':width,'touch':True,'archiveReload':True,'locked':True}
        key('e')
        wait('talk')
        shot('cadet')
        button('tip')
        button('brief')
        button('duel')
        page.wait_for_selector('#campaign-duel-status:not(.hidden)')
        page.wait_for_selector('#player-hand .card-entity')
        assert 'Première formation' in page.inner_text('#campaign-duel-status')
        assert not page.locator('#story-modal canvas').count()
        shot('duel')
        click('#btn-settings')
        click('#btn-suspend-duel')
        click('#btn-resume-duel')
        page.wait_for_selector('#player-hand .card-entity')
        page.wait_for_selector('#campaign-duel-status:not(.hidden)')
        page.once('dialog', lambda d:d.accept())
        click('#btn-reset')
        click('#btn-result-story')
        wait('talk')
        assert 'Réessayer' in page.inner_text('.voyage-talk')
        if dev:
            button('duel')
            page.wait_for_function("window.__YGO_QA__.getGame()?.engine==='ocgcore-wasm' && window.__YGO_QA__.getGame()?._prompt")
            assert page.evaluate("window.__YGO_QA__.finishDuel('player','surrender')")
            click('#btn-result-story')
            wait('film')
            assert 'lentille' in page.inner_text('.voyage-cut')
            shot('victory')
            key('Escape')
            wait('walk')
            assert 'Avant-garde' in page.inner_text('.voyage-goal')
            assert page.evaluate("window.__YGO_QA__.getCampaignProgress().missions['first-formation'].wins")==1
        else:
            key('Escape')
        key('Escape')
        assert page.locator('#btn-story').is_visible()
        assert not errors, errors
        return {'width':width,'resume':True,'surrender':True,'simulatedVictory':dev}
    except Exception:
        print(errors, page.locator('body').inner_text()[:650],flush=True)
        page.screenshot(path=out / f'failure-{width}.jpg')
        raise
    finally:
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url',default='http://127.0.0.1:5187/')
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--width',type=int,action='append')
    args=parser.parse_args()
    url=args.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    args.output.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
            args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result=[]
        for width in args.width or [1024,390,320]:
            row=exercise(browser,url,args.output,width,width==320)
            result.append(row)
            print(row,flush=True)
        browser.close()
        (args.output/'report.json').write_text(json.dumps(result,indent=2))
