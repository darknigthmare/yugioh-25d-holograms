#!/usr/bin/env python3
"""Check the production duel Token gallery in Chromium, including motion and GPU recovery."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
import importlib.util
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location('sealed', Path(__file__).with_name('audit-sealed.py'))
sealed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sealed)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)[:250]))
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.add_init_script("""window.csp = [];
        addEventListener('securitypolicyviolation', e => csp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(60000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-token-atlas')
    stage = page.locator('#token-atlas-preview')
    stage.locator('canvas').wait_for()

    def select(code):
        page.fill('#token-atlas-search', code)
        page.wait_for_selector(f'#token-atlas-preview[data-token-card-id="{code}"] canvas')
        page.wait_for_selector('[data-token-action="attack"]:enabled')
        stage.scroll_into_view_if_needed()

    def capture(label):
        assert stage.evaluate("""el => {
            const area = el.parentElement.getBoundingClientRect();
            const canvas = el.querySelector('canvas').getBoundingClientRect();
            return canvas.height > 0 && canvas.bottom <= area.bottom + 1 && canvas.top >= area.top - 1;
        }""")
        page.screenshot(path=output / f'{label}-{width}.png', animations='disabled')

    page.select_option('#token-atlas-source', 'portrait')
    assert page.inner_text('#token-atlas-results').startswith('97 ')
    ids = []
    while True:
        ids.extend(page.locator('.token-atlas-card:has([data-token-face="portrait"])')
                   .evaluate_all('tiles => tiles.map(tile => tile.dataset.tokenCardId)'))
        if page.is_disabled('#token-atlas-next'):
            break
        assert len(ids) < 97
        click('#token-atlas-next')
    assert len(ids) == len(set(ids)) == 97
    select('48068379')
    click('#token-atlas-audio')
    assert page.get_attribute('#token-atlas-audio', 'aria-pressed') == 'false'
    click('#token-atlas-up')
    assert stage.get_attribute('data-token-elevation') == '15'
    click('[data-token-pose="defense"]')
    click('[data-token-action="attack"]')
    assert stage.get_attribute('data-token-pose') == 'attack'
    assert stage.get_attribute('data-effect') == 'cyber-beam'
    capture('attaque')
    click('#token-atlas-recenter')
    assert not stage.get_attribute('data-effect')
    click('[data-token-action="summon"]')
    assert stage.get_attribute('data-effect') == 'special-summon'
    capture('invocation')
    click('#token-atlas-compare')
    page.wait_for_selector('#token-atlas-source-panel [data-token-face="portrait"]')
    assert 'Portrait 3D' in page.inner_text('#token-atlas-source-panel figcaption')
    click('#token-atlas-creator')
    page.wait_for_function('()=>document.querySelector("#token-atlas-source-panel img")?.naturalWidth>0')
    assert 'génératrice' in page.inner_text('#token-atlas-source-panel figcaption')
    capture('comparaison')
    select('69811711')
    assert page.get_attribute('#token-atlas-compare', 'aria-pressed') == 'true'
    assert not page.locator('#token-atlas-creator').is_visible()
    page.wait_for_selector('#token-atlas-source-panel [data-token-face="portrait"]')
    assert not stage.get_attribute('data-effect')
    capture('portrait')
    page.select_option('#token-atlas-source', 'all')
    select('73915053')
    page.wait_for_function('()=>document.querySelector("#token-atlas-source-panel img")?.naturalWidth>0')
    assert 'Illustration du Jeton' in page.inner_text('#token-atlas-source-panel figcaption')
    click('#token-atlas-compare')

    # Check the start in the same task as the click, before a short animation
    # can end on a slow renderer. Wait separately for release of the effect.
    page.emulate_media(reduced_motion='no-preference')
    effect = page.evaluate("""() => {
        document.querySelector('[data-token-action="attack"]').click();
        return document.querySelector('#token-atlas-preview').dataset.effect;
    }""")
    assert effect == 'impact'
    page.wait_for_function("()=>!document.querySelector('#token-atlas-preview').dataset.effect")
    capture('fin')
    assert page.evaluate("""() => Array.from(document.querySelectorAll(
        '.token-atlas-dialog,.token-atlas-detail,.token-atlas-view-controls,.token-atlas-tools,.token-atlas-rotation-buttons'
    )).every(node => node.scrollWidth <= node.clientWidth + 1)""")

    canvas = stage.locator('canvas').element_handle()
    page.evaluate("""() => {
        document.querySelector('[data-token-action="summon"]').click();
        document.querySelector('#token-atlas-preview canvas').getContext('webgl2')
            .getExtension('WEBGL_lose_context').loseContext();
    }""")
    page.wait_for_selector('#token-atlas-retry')
    assert not canvas.evaluate('node => node.isConnected')
    canvas.dispose()
    assert not stage.get_attribute('data-effect')
    assert page.is_disabled('[data-token-action="attack"]')
    click('#token-atlas-retry')
    page.wait_for_selector('[data-token-action="attack"]:enabled')
    assert stage.locator('canvas').count() == 1
    assert stage.get_attribute('data-token-card-id') == '73915053'
    click('#token-atlas-close')
    assert not stage.locator('canvas').count()
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, portraits=len(ids), effects=['cyber-beam', 'special-summon', effect],
                contextRestored=True, errors=errors)


def run_browser(check_view, description, *, high_density_mobile=False):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument('--dist', type=Path, default=Path('dist'))
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width', action='append', type=int)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    sealed.SealedServer.headers_to_add = sealed.ui.production_headers()
    handler = partial(sealed.SealedServer, directory=str(args.dist.resolve()))
    views = []
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=[
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        try:
            for width in args.width or [1440, 390, 320]:
                page = browser.new_page(viewport={'width': width, 'height': 945 if width > 500 else 844},
                                        has_touch=width < 500, reduced_motion='reduce',
                                        device_scale_factor=2 if high_density_mobile and width == 390 else 1,
                                        is_mobile=high_density_mobile and width == 390)
                try:
                    views.append(check_view(page, f'http://127.0.0.1:{server.server_port}', width, args.output))
                    print('OK', width, flush=True)
                except Exception:
                    page.screenshot(path=args.output / f'failure-{width}.png')
                    raise
                finally:
                    page.close()
        finally:
            browser.close()
            server.shutdown()
    (args.output / 'report.json').write_text(json.dumps(views, indent=2) + '\n')


if __name__ == '__main__':
    run_browser(check, __doc__)
