"""Portable save on two isolated Chromium profiles, without remote resources."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def export_saved_duel(page):
    page.wait_for_selector('#btn-export-duel')
    before = page.evaluate("localStorage.getItem('ygo_active_duel_v1')")
    with page.expect_download() as downloaded:
        page.click('#btn-export-duel')
    payload = downloaded.value.path().read_bytes()
    assert json.loads(payload)['duel'] == before
    return payload


def upload_duel(page, data):
    page.set_input_files('#duel-transfer-file', dict(name='test.json', mimeType='application/json', buffer=data))


def check_table(page, output, label, site):
    """Five views of the same field on each side of the transfer."""
    host = page.locator('#parallax-container')
    page.wait_for_function("""() => document.getElementById('parallax-container')
        .style.getPropertyValue('--duel-venue').startsWith('url("blob:')""")
    assert host.get_attribute('data-campaign-site') == site
    projections = set()
    for mode in ('compact', 'arena', 'real'):
        page.wait_for_selector('#btn-toggle-view[data-view-mode="'+mode+'"]:not([aria-busy="true"])')
        if mode == 'real':
            for preset in ['diagonal-left', 'diagonal-right', 'overview', 'console', 'player']:
                page.click('[data-camera-preset="'+preset+'"]')
                page.wait_for_selector('[data-camera-preset="'+preset+'"][aria-pressed=true]')
                backdrop = host.locator('[data-base-scene=true] .real-duel-environment-backdrop[data-active=true]')
                picture, transform = backdrop.evaluate("""el => [
                  getComputedStyle(el, '::before').backgroundImage, el.style.transform]""")
                assert 'blob:' in picture and transform.startswith('matrix3d(')
                projections.add(transform)
                assert page.evaluate("""() => {
                    const a=document.querySelector('.command-panel').getBoundingClientRect();
                    const b=document.getElementById('parallax-container').getBoundingClientRect();
                    return (a.left>=b.right-1 || a.top>=b.bottom-1)
                        && a.left>=0 && a.right<=innerWidth+1;
                }""")
                page.screenshot(path=output/f'{label}-{preset}.jpg',quality=91)
        else:
            assert 'blob:' in host.evaluate('el=>getComputedStyle(el).backgroundImage')
            page.screenshot(path=output/f'{label}-{mode}.jpg',quality=91)
        page.click('#btn-toggle-view')
    page.wait_for_selector('#btn-toggle-view[data-view-mode="compact"]')
    assert len(projections)==5
    return {'width':page.viewport_size['width'],'site':site,'modes':3,'projections':len(projections),'commandsClear':True}


def exercise(browser, url, output, table=False):
    errors = []
    views = []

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
    if table:
        views.append(check_table(source,output,'city','centre'))
    source.click('#btn-settings')
    source.click('#btn-suspend-duel')
    source.wait_for_selector('#btn-export-duel')
    before = snapshot(source)
    payload = export_saved_duel(source)
    assert b'blob:' not in payload
    if table:
        assert not source.locator('#parallax-container[data-campaign-site]').count()
    source.close()
    print('Exported',flush=True)
    target = open_game(390)
    target.evaluate("window.beforeTransfer=true")
    assert snapshot(target) == [None,None]

    upload_duel(target, payload[:-10])
    target.locator('#duel-transfer-status',has_text='impossible').wait_for()
    assert snapshot(target)==[None,None]
    target.once('dialog',lambda d:d.dismiss())
    upload_duel(target, payload)
    target.locator('#duel-transfer-status',has_text='annulé').wait_for()
    assert snapshot(target)==[None,None]
    target.once('dialog',lambda d:d.accept())
    upload_duel(target, payload)
    target.wait_for_selector('#btn-resume-duel')
    assert target.evaluate('window.beforeTransfer===true')
    assert 'importé' in target.inner_text('#duel-transfer-status')
    assert snapshot(target)==before
    assert target.evaluate('document.documentElement.scrollWidth <= innerWidth')
    target.screenshot(path=output/'import.jpg',quality=92)
    target.click('#btn-resume-duel')
    assert original == hand(target)
    if table:
        views.append(check_table(target,output,'resumed','centre'))
    assert 'Fusion' in target.inner_text('#campaign-duel-status')
    target.screenshot(path=output/'resumed.jpg',quality=92)
    assert not errors,errors
    target.close()
    return dict(viewports=[1280,390],isolatedProfiles=2,handCards=len(original),sameCardsInOrder=True,views=views,
                rejectedCorruption=True,declinedBeforeOverwrite=True,circuitEqual=True,noReload=True,prizes=3,errors=errors)


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--table',action='store_true',help='Check the venue and all camera projections before and after transfer')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
            args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result=exercise(browser,url,options.output,options.table)
        (options.output/'report.json').write_text(json.dumps(result,indent=2))
        browser.close()
