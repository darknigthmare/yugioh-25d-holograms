#!/usr/bin/env python3
"""Exercise the 3D collection and cosmetic choices in a real saved Deck."""
import argparse
import functools
import importlib.util
import json
from http.server import ThreadingHTTPServer
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location('sealed', Path(__file__).with_name('audit-sealed.py'))
sealed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sealed)
ui = sealed.ui


def inspect(page, out, width, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""window.addEventListener("securitypolicyviolation",e => {
        (window.cspErrors ||= []).push([e.effectiveDirective,e.blockedURI])
    })""")
    page.goto(url, wait_until='domcontentloaded')
    click = lambda s: page.locator(s).first.click()
    capture = lambda n: page.screenshot(path=str(out / f'{n}-{width}.png'), animations='disabled')
    click('#btn-open-sealed')
    # Use the real pointer path in both directions, with a partial pull first.
    pack = page.locator('.se-hero .pkg-fit')
    pack.wait_for()
    rect = pack.bounding_box()
    cdp = page.context.new_cdp_session(page) if width < 500 else None
    def drag(start, stop):
        x = rect['x'] + rect['width'] * start
        y = rect['y'] + rect['height'] * .13
        end = rect['x'] + rect['width'] * stop
        if cdp:
            for kind, xx in [('touchStart', x), ('touchMove', end), ('touchEnd', None)]:
                points = [] if xx is None else [{'x': round(xx), 'y': round(y)}]
                cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': points})
        else:
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(end,y,steps=4)
            page.mouse.up()
        page.wait_for_timeout(120)
    drag(.12, .35)
    assert page.locator('#se-owned').get_attribute('data-total') == '0'
    drag(.9, .15) if cdp else drag(.1, .85)
    page.wait_for_selector('#se-reveal .foil-card')
    assert page.locator('#se-owned').get_attribute('data-total') == '9'
    click('#se-back')
    click('[data-product-id="starter"]')
    click('#se-open')
    click('#se-all')
    cards = page.locator('.se-print .foil-card')
    assert cards.count() == 40
    code = cards.first.get_attribute('data-passcode')
    assert cards.first.get_attribute('data-rarity') == 'ultra'
    click('.se-print')
    click('#se-model')
    page.wait_for_selector('.se-model canvas')
    page.wait_for_function("()=>document.querySelector('.se-model')?.dataset.tokenPose==='attack'")
    capture('attack')
    click('#se-pose')
    click('.se-turn button[aria-label="Tourner à droite"]')
    attrs = page.locator('.se-model').evaluate('el=>({...el.dataset})')
    assert attrs['tokenPose'] == 'defense' and attrs['tokenAtlasAngle'] == '30', attrs
    capture('defense')
    click('#se-model')
    assert not page.locator('.se-model canvas').count()
    page.wait_for_selector('#se-inspect .foil-card')
    click('#se-equip')
    assert page.locator('#se-equip').get_attribute('aria-pressed') == 'true'
    click('#se-inspect-close')
    click('#se-import')
    worn = f'.foil-card[data-passcode="{code}"][data-rarity="ultra"]'
    page.wait_for_selector('#builder-my-deck-list ' + worn)
    count = page.locator('#builder-my-deck-list ' + worn).count()
    assert count >= 1
    capture('equipped')
    assert not errors and not page.evaluate('window.cspErrors')
    page.reload(wait_until='networkidle')
    click('[data-deck-id="custom"]')
    page.wait_for_selector('#builder-my-deck-list ' + worn)
    assert page.locator('#builder-my-deck-list ' + worn).count() == count
    click('#btn-open-sealed')
    click('#se-library')
    click('.se-print.se-equipped')
    click('#se-equip')
    click('#se-inspect-close')
    click('#se-close')
    assert not page.locator('#builder-my-deck-list .foil-card').count()
    assert not errors and not page.evaluate('window.cspErrors'), errors
    return dict(width=width, tear='touch' if cdp else 'mouse', cancelledTear=True,
                card=code, copies=count, pose=attrs['tokenPose'], angle=attrs['tokenAtlasAngle'],
                restored=True, removed=True, errors=errors)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=sealed.ROOT / 'dist')
    parser.add_argument('--output', type=Path, default=Path('/tmp/collection-preview'))
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True, parents=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'assets': sealed.piles.fingerprints(args.dist), 'views': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=[
            '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for width, height in [(1440, 1000), (390, 844), (320, 700)]:
                page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=width < 500,
                                        reduced_motion='reduce')
                page.set_default_timeout(15000)
                report['views'].append(inspect(page, args.output, width, f'http://127.0.0.1:{server.server_port}'))
                page.close()
                print(report['views'][-1], flush=True)
            report['ok'] = True
        finally:
            browser.close()
            server.shutdown()
            (args.output / 'report.json').write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main()
