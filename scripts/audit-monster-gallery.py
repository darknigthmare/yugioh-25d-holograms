"""Real production build, same headers as the duel. Requires Chromium and Playwright."""
import argparse
import functools
from http.server import ThreadingHTTPServer
import importlib.util
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location('sealed', Path(__file__).with_name('audit-sealed.py'))
sealed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sealed)


def check(page, url, width, out):
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)[:280]))
    page.on('response', lambda r: failed.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.auditCsp = [];
        addEventListener('securitypolicyviolation', e => auditCsp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(60000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-gallery')
    canvas = '#mg-host canvas'
    page.wait_for_selector(canvas, timeout=90000)
    field = page.locator('#mg-query')
    total = page.inner_text('#mg-count')
    print(width, total, flush=True)

    def capture(name):
        page.wait_for_timeout(250)
        assert not page.evaluate("""() => [...document.querySelectorAll('#monster-gallery-modal, .mg-layout, #mg-view')]
          .some(e => e.scrollWidth > e.clientWidth + 1)""")
        page.screenshot(path=out / f'{name}-{width}.png', animations='disabled')

    capture('galerie')
    first = page.get_attribute(canvas, 'data-monster')
    click('#mg-forward')
    assert page.get_attribute(canvas, 'data-monster') != first
    click('#mg-back')
    assert page.get_attribute(canvas, 'data-monster') == first
    sound = page.get_attribute('#mg-mute', 'aria-pressed')
    click('#mg-mute')
    assert page.get_attribute('#mg-mute', 'aria-pressed') != sound
    click('#mg-mute')
    click('#mg-next')
    assert page.get_attribute(canvas, 'data-monster') != first
    click('#mg-prev')
    assert page.get_attribute(canvas, 'data-monster') == first
    page.select_option('#mg-attribute', label='Eau')
    assert page.inner_text('#mg-attribute-tag') == 'Eau'
    page.select_option('#mg-attribute', value='')
    page.select_option('#mg-race', label='Machine')
    assert 'Machine' in page.text_content('#mg-code')
    page.select_option('#mg-race', value='')
    field.fill('00000000')
    page.wait_for_selector('#mg-reset')
    assert not page.is_visible(canvas)
    click('#mg-reset')
    native = page.inner_text('#mg-count')
    field.fill('00102380')
    page.wait_for_selector('[data-monster="102380"]')
    assert page.get_attribute(canvas, 'data-monster') == '102380'
    click('#mg-right')
    angle = page.get_attribute('#mg-host', 'data-token-atlas-angle')
    click('#mg-center')
    assert angle != '0' and page.get_attribute('#mg-host', 'data-token-atlas-angle') == '0'
    page.locator('#mg-zoom').press('ArrowRight')
    click('#mg-pose')
    assert page.inner_text('#mg-pose') == 'Position ATK'
    click('#mg-attack')
    assert page.inner_text('#mg-pose') == 'Défense'
    if width < 500:
        assert 'réduit' in page.inner_text('#mg-note')
    else:
        page.wait_for_selector('#mg-host[data-effect]')
        capture('attaque')
        page.wait_for_selector('#mg-host[data-effect]', state='detached')
    click('#mg-summon')
    click('#mg-add')
    page.wait_for_function("document.querySelector('#mg-note').innerText.includes('ajoutée')")
    capture('ajout')
    field.fill('98978921')
    page.wait_for_selector('[data-monster="98978921"]')
    assert page.is_disabled('#mg-pose') and page.inner_text('#mg-def') == ''
    capture('lien')
    field.fill('88264978')
    page.wait_for_selector('[data-monster="88264978"]')
    assert page.get_attribute(canvas, 'data-monster') == '88264978'
    click('#mg-text summary')
    assert page.inner_text('#mg-description')
    page.keyboard.press('Escape')
    page.wait_for_selector('#monster-gallery-modal', state='hidden')
    assert not page.locator(canvas).count()
    click('#btn-open-gallery')
    page.wait_for_selector(canvas)
    assert page.get_attribute(canvas, 'data-monster') == '88264978'
    click('#mg-close')
    page.wait_for_selector('#start-modal')
    assert not page.locator(canvas).count()
    click('[data-deck-id="custom"]')
    page.wait_for_selector('#builder-my-deck-list .card-print-portrait')
    for code, markers, scales in [('102380', 0, 0), ('2411269', 4, 0), ('10117149', 0, 2)]:
        page.fill('#builder-card-search', code)
        tile = page.locator(f'#library-cards-list [data-card-id="{code}"]')
        portrait = tile.locator('.card-print-portrait')
        portrait.wait_for(state='visible')
        assert tile.locator('.card-print-arrow').count() == markers
        assert tile.locator('.card-print-scale').count() == scales
        assert portrait.evaluate("""el => {
            const r = el.getBoundingClientRect();
            return r.height > 8 && getComputedStyle(el).backgroundImage.includes('/portraits/');
        }""")
        tile.screenshot(path=out / f'proxy-{code}-{width}.png')
    assert not errors and not failed and not page.evaluate('auditCsp'), (errors, failed)
    return dict(width=width, individual=total, native=native, errors=errors, failed=failed)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--dist', type=Path, default=Path('dist'))
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width', action='append', type=int)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    sealed.SealedServer.headers_to_add = sealed.ui.production_headers()
    handler = functools.partial(sealed.SealedServer, directory=str(args.dist.resolve()))
    views = []
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=[
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        for width in args.width or [1440, 390, 320]:
            page = browser.new_page(viewport={'width': width, 'height': 950 if width > 500 else 844},
                                    has_touch=width < 500, reduced_motion='reduce' if width < 500 else 'no-preference')
            try:
                views.append(check(page, 'http://127.0.0.1:' + str(server.server_port), width, args.output))
            except Exception:
                page.screenshot(path=args.output / 'error.png')
                raise
            finally:
                page.close()
        browser.close()
        server.shutdown()
    (args.output / 'report.json').write_text(json.dumps(views, ensure_ascii=False, indent=2) + '\n')
    print('OK', views)


if __name__ == '__main__':
    main()
