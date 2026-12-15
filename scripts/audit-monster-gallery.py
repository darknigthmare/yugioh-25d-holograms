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
    assert ''.join(total.split()).startswith('9375')
    page.fill('#mg-page', '782')
    page.press('#mg-page', 'Enter')
    assert page.locator('#mg-grid button').count() == 3 and page.is_disabled('#mg-next')
    page.fill('#mg-page', '783')
    page.press('#mg-page', 'Enter')
    assert page.input_value('#mg-page') == '782'
    for mode in ('forbidden', 'outside'):
        page.select_option('#mg-mode', value=mode)
        assert page.is_disabled('#mg-add')
    page.select_option('#mg-mode', value='recent')
    assert page.inner_text('#mg-count').replace(' ', '').replace(' ', '').startswith('3644')
    capture('nouveautes')
    click('#mg-up')
    assert page.get_attribute('#mg-host', 'data-elevation') == '15'
    click('#mg-up')
    capture('plongee')
    click('#mg-down')
    page.locator('#mg-host').press('ArrowDown')
    assert page.get_attribute('#mg-host', 'data-elevation') == '0'
    page.select_option('#mg-mode', value='previous')
    assert ''.join(page.inner_text('#mg-count').split()).startswith('1322')
    page.select_option('#mg-mode', value='v11')
    assert ''.join(page.inner_text('#mg-count').split()).startswith('1501')
    page.select_option('#mg-mode', value='individual')
    for race, count in [('Dragon', 820), ('Warrior', 1169), ('Spellcaster', 813), ('Fiend', 920),
                        ('Fairy', 581), ('Psychic', 218), ('Zombie', 275), ('Beast-Warrior', 269),
                        ('Machine', 1060), ('Cyberse', 297), ('Winged Beast', 338), ('Rock', 275),
                        ('Beast', 431), ('Thunder', 153), ('Pyro', 162), ('Aqua', 293)]:
        page.select_option('#mg-race', value=race)
        assert page.inner_text('#mg-count').replace(' ', '').replace(' ', '').startswith(str(count))
        assert page.locator('#mg-meter').evaluate('el => el.value') == 1
        assert f'{count}/{count}' in ''.join(page.inner_text('#mg-coverage').split())
    capture('aqua')
    assert not page.locator('#mg-mode [value=shared]').count()
    page.select_option('#mg-race', value='')
    page.select_option('#mg-mode', value='individual')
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
    page.select_option('#mg-mode', value='reference')
    assert page.inner_text('#mg-count').startswith('51 ')
    assert page.locator('#mg-stage.mg-pair').count() == 1
    assert not page.is_visible('#mg-up') and not page.is_visible('#mg-down')

    def compare_source():
        code = page.get_attribute(canvas, 'data-monster')
        image = page.locator('#mg-source img')
        assert image.get_attribute('src').endswith('/' + code + '.jpg'), code
        image.evaluate('el => el.decode()')
        assert image.evaluate('el => el.naturalWidth > 64')
        assert page.locator('#mg-host canvas').count() == 1
        return code

    compared = [compare_source()]
    if width == 1440:
        for _ in range(50):
            page.locator('#mg-forward').evaluate('button => button.click()')
            compared.append(compare_source())
        assert len(set(compared)) == 51 and page.is_disabled('#mg-forward')
    field.fill('38033121')
    page.wait_for_selector('[data-monster="38033121"]')
    assert compare_source() == '38033121'
    capture('cadrage')
    click('#mg-whole')
    assert page.get_attribute('#mg-whole', 'aria-pressed') == 'true'
    capture('entier')
    click('#mg-whole')
    field.fill('88819587')
    page.wait_for_selector('[data-monster="88819587"]')
    assert compare_source() == '88819587'
    assert not page.is_visible('#mg-whole')
    capture('comparaison')
    angle = page.get_attribute('#mg-host', 'data-token-atlas-angle')
    click('#mg-right')
    assert page.get_attribute('#mg-host', 'data-token-atlas-angle') != angle
    click('#mg-center')
    assert page.get_attribute('#mg-host', 'data-token-atlas-angle') == angle
    click('#mg-overlay')
    reveal = page.locator('#mg-reveal')
    for key, value in [('Home', 0), ('End', 100), ('ArrowLeft', 99)]:
        reveal.press(key)
        assert int(reveal.input_value()) == value
        assert page.is_visible('#mg-divider') == (0 < value < 100)
        assert page.locator('#mg-stage').evaluate("el => el.style.getPropertyValue('--mg-edge')") == f'{100-value}%'
    reveal.fill('50')
    capture('superposition')
    box = page.locator('.mg-frames').bounding_box()
    angle = page.get_attribute('#mg-host', 'data-token-atlas-angle')
    x, y = box['x'] + box['width'] * .5, box['y'] + box['height'] * .35
    target = x - box['width'] * .24
    if width < 500:
        cdp = page.context.new_cdp_session(page)
        for event, pos in [('touchStart', x), ('touchMove', target), ('touchEnd', None)]:
            cdp.send('Input.dispatchTouchEvent', dict(type=event,
                     touchPoints=[] if pos is None else [dict(x=pos, y=y)]))
        cdp.detach()
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(target, y, steps=6)
        page.mouse.up()
    page.wait_for_function("() => Math.abs(document.querySelector('#mg-reveal').value - 74) < 2", timeout=5000)
    assert page.get_attribute('#mg-host', 'data-token-atlas-angle') == angle
    capture('separation')
    click('#mg-overlay')
    click('#mg-compare')
    assert not page.is_visible('#mg-source') and not page.is_visible('#mg-split')
    click('#mg-compare')
    assert compare_source() == '88819587'
    field.fill('')
    page.select_option('#mg-mode', value='individual')
    assert not page.is_visible('#mg-source') and not page.locator('#mg-source img').count()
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
    click('#mg-summon')
    page.locator('#mg-time').fill('42')
    assert page.get_attribute('#mg-host', 'data-effect') == 'link-summon'
    click('#mg-right')
    page.wait_for_timeout(180)
    assert page.input_value('#mg-time') == '42'
    capture('invocation')
    click('#mg-stop')
    assert page.get_attribute('#mg-host', 'data-effect') is None
    assert page.input_value('#mg-time') == '0' and page.is_disabled('#mg-stop')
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
    return dict(width=width, individual=total, native=native, compared=compared, errors=errors, failed=failed)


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
