"""Exercise worn equipment, LP preferences and a real Riding exhibition."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    flat = width == 320
    page = browser.new_page(viewport=dict(width=width, height=820 if width < 600 else 790),
                            locale='fr-FR', reduced_motion='reduce', has_touch=width < 600)
    page.set_default_timeout(120_000)
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    city = dict(format='star-circuit', version=1, intro=True, deck='tribute-investment',
                finish='classic', discoveries=[], spot=dict(x=0,z=10), history=[])
    root = page.locator('#city-modal')

    def cmd(name):
        root.locator('[data-city="'+name+'"]:visible').last.click()

    def mode(name):
        page.locator('#city-modal[data-view="'+name+'"]:visible').wait_for()

    def picture(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert root.locator('.city-sheet:visible').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth+2)')
        if width < 600 and root.get_attribute('data-view')=='equipment':
            assert root.locator('.equipment-sheet').bounding_box()['y'] >= page.viewport_size['height']*.45
        page.screenshot(path=output/f'{width}-{name}.jpg', quality=88)

    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""s=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
          localStorage.setItem('ygo_city_quality','eco');
          localStorage.setItem('ygo_real_resolution','eco');
        }""",city)
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        if not flat:
            mode('walk');cmd('map')
        mode('map');cmd('equipment');mode('equipment')
        ids = root.locator('[data-city^=equipment-use-]').evaluate_all('els=>els.map(e=>e.dataset.city.slice(14))')
        assert len(ids) == len(set(ids)) and len(ids) >= 9
        for item in ids:
            cmd('equipment-use-'+item)
            selected = root.locator('.equipment-options [aria-pressed=true]')
            assert selected.get_attribute('data-city') == 'equipment-use-'+item
            assert page.evaluate('localStorage.ygo_city_equipment_v1') == item
            if not flat:
                page.keyboard.press('ArrowRight')
                fold = root.locator('[data-city=equipment-fold]')
                if fold.count():
                    fold.click();assert root.locator('[data-city=equipment-fold]').get_attribute('aria-pressed') == 'false'
                    fold.click()
            if item in ['kingdom','battle-city','yusei','dimensions']:
                picture(item)
        for skin in ['tcg','dm','gx','5ds','zexal']:
            root.locator('[name=equipment-life]').select_option(skin)
            assert page.evaluate('localStorage.ygo_duel_life_display_v1') == skin
        cmd('map');cmd('ride-enter');mode('riding')
        if not flat:
            cmd('ride-bike');cmd('ride-view');picture('riding')
            cmd('ride-cruise')
            page.wait_for_function("document.querySelector('[data-ride-speed]').textContent!=='0 km/h'")
            cmd('ride-pause')
        cmd('ride-duel');mode('prepare')
        assert root.locator('[name=city-deck]').count() == 6
        assert root.locator('[name=stake]').count() == 0
        root.locator('[name=city-deck][value=rank-four]').check()
        cmd('duel')
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        page.wait_for_function("document.querySelector('.app-container').dataset.duelDisplay==='zexal'")
        assert page.locator('#player-lp').inner_text() == '8000'
        page.locator('#btn-settings').click()
        page.locator('#btn-suspend-duel:not([disabled])').wait_for(state='visible')
        page.locator('#btn-suspend-duel').click()
        page.locator('#btn-resume-duel:visible').wait_for()
        saved = page.evaluate('localStorage.ygo_active_duel_v1')
        assert saved and 'riding-rank-four' in saved
        progress = page.evaluate('JSON.parse(localStorage.ygo_star_circuit_v1)')
        assert progress['deck'] == city['deck']
        assert not progress['history']
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-resume-duel').click()
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        page.locator('#btn-settings').click()
        page.locator('#btn-suspend-duel:not([disabled])').wait_for(state='visible')
        assert page.evaluate('localStorage.ygo_city_equipment_v1') == ids[-1]
        assert page.locator('#player-lp').inner_text() == '8000'
        assert not issues, issues
        return dict(width=width,flat=flat,equipment=len(ids),lifeDisplays=5,
                    loans=6,nativeDuel=True,suspended=True,resumed=True)
    except Exception:
        page.screenshot(path=output/f'{width}-failure.jpg',quality=85)
        raise
    finally:
        if issues:
            print(issues[:6],flush=True)
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url',default='http://127.0.0.1:5295/')
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--width',type=int,action='append')
    options=parser.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(parents=True,exist_ok=True)
    report=[]
    with sync_playwright() as pw:
        for width in options.width or [320,390,1280]:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if width==320 else
                  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            report.append(run(browser,url,options.output,width))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            print(report[-1],flush=True)
            browser.close()
