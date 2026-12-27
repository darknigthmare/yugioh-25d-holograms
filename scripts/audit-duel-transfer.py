"""Portable save on two isolated Chromium profiles, without remote resources."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output):
    errors = []

    def open_game(w):
        page = browser.new_page(viewport={'width': w, 'height': 820}, reduced_motion='reduce')
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text[:320]) if m.type == 'error' else None)
        page.set_default_timeout(100_000)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
        page.add_init_script("localStorage.setItem('ygo_real_resolution','eco')")
        page.goto(url, wait_until='domcontentloaded')
        return page

    def hand(page):
        page.wait_for_selector('#player-hand .card-entity')
        return page.locator('#player-hand .card-entity').evaluate_all("els=>els.map(e=>e.ariaLabel.split('.')[0])")

    def snapshot(page):
        return page.evaluate("['ygo_active_duel_v1','ygo_star_circuit_v1'].map(k=>localStorage.getItem(k))")

    source = open_game(1280)
    source.click('#btn-city')
    def cmd(name):
        source.click('#city-modal [data-city="'+name+'"]:visible')
    cmd('walk')
    cmd('glove')
    cmd('workshop')
    assert source.locator('#city-modal [data-city^=equip-]:disabled').count() == 3
    source.screenshot(path=output/'workshop.jpg', quality=92)
    cmd('walk')
    cmd('action')
    cmd('prepare')
    for deck,prize in [('tribute-investment','ambre'),('ritual-balance','jade'),('three-dragons','saphir')]:
        source.check('#city-modal [value="'+deck+'"]')
        assert prize in source.inner_text('#city-modal [data-prize]')
    cmd('duel')
    original = hand(source)
    assert len(original) == 5 and all(original)
    source.click('#btn-settings')
    source.click('#btn-suspend-duel')
    source.wait_for_selector('#btn-export-duel')
    before = snapshot(source)
    with source.expect_download() as downloaded:
        source.click('#btn-export-duel')
    payload = downloaded.value.path().read_bytes()
    assert json.loads(payload)['duel'] == before[0]
    source.close()
    print('Exported',flush=True)
    target = open_game(390)
    assert snapshot(target) == [None,None]

    def upload(data):
        target.set_input_files('#duel-transfer-file',dict(name='test.json',mimeType='application/json',buffer=data))
    upload(payload[:-10])
    target.locator('#duel-transfer-status',has_text='impossible').wait_for()
    assert snapshot(target)==[None,None]
    target.once('dialog',lambda d:d.dismiss())
    upload(payload)
    target.locator('#duel-transfer-status',has_text='annulé').wait_for()
    assert snapshot(target)==[None,None]
    target.once('dialog',lambda d:d.accept())
    upload(payload)
    target.wait_for_selector('#btn-resume-duel')
    assert snapshot(target)==before
    assert target.evaluate('document.documentElement.scrollWidth <= innerWidth')
    target.screenshot(path=output/'import.jpg',quality=92)
    target.click('#btn-resume-duel')
    assert original == hand(target)
    assert 'Fusion' in target.inner_text('#campaign-duel-status')
    target.screenshot(path=output/'resumed.jpg',quality=92)
    assert not errors,errors
    target.close()
    return dict(viewports=[1280,390],isolatedProfiles=2,handCards=len(original),sameCardsInOrder=True,
                rejectedCorruption=True,declinedBeforeOverwrite=True,circuitEqual=True,prizes=3,errors=errors)


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
            args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result=exercise(browser,url,options.output)
        (options.output/'report.json').write_text(json.dumps(result,indent=2))
        browser.close()
