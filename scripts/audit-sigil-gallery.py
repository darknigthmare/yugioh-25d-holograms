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
    click('#btn-open-sigils')
    page.wait_for_selector('#sg-art .sg-picture')
    def count():
        return int(''.join(page.inner_text('#sg-count').split()[:-1]))

    def capture(name):
        assert not page.evaluate('''()=>[...document.querySelectorAll('#sigil-modal,.sg-shell,.sg-browser,#sg-detail')]
          .some(el=>el.scrollWidth>el.clientWidth+1)''')
        page.screenshot(path=out / f'{name}-{width}.png', animations='disabled')

    assert count() == 4981
    page.select_option('#sg-source','proxy')
    assert count() == 4626
    page.fill('#sg-page','386')
    page.press('#sg-page','Enter')
    assert page.is_disabled('#sg-next') and page.locator('#sg-grid button').count()==6
    click('#sg-prev')
    assert page.input_value('#sg-page')=='385'
    page.select_option('#sg-family','trap')
    assert count() == 2083
    assert page.is_visible('#sg-art .sg-picture')
    capture('pieges')
    page.select_option('#sg-family','spell')
    assert count() == 2543
    capture('magies')
    effects=[]
    for family, race in [('spell','Normal'),('spell','Continuous'),('spell','Quick-Play'),('spell','Ritual'),
                         ('spell','Field'),('spell','Equip'),('trap','Normal'),('trap','Continuous'),('trap','Counter')]:
        page.select_option('#sg-family',family)
        page.select_option('#sg-race',race)
        assert count()>0
        click('#sg-demo')
        burst = page.locator('#sg-art .st-burst')
        effects.append(burst.get_attribute('data-effect', timeout=4000))
        if width==320:
            assert burst.evaluate('el=>el.getAnimations({subtree:true}).length===0')
        if race == 'Counter':
            capture('contre')
    assert len(set(effects)) == 9
    click('#sg-reset')
    page.select_option('#sg-source','image')
    assert count()==355
    page.locator('#sg-art img').evaluate('async el=>await el.decode()')
    click('#sg-reset')
    for mode in ['banned','out']:
        page.select_option('#sg-format',mode)
        assert page.is_disabled('#sg-add')
    page.select_option('#sg-format','legal')
    page.fill('#sg-query','00000483')
    assert '00000483' in page.inner_text('#sg-meta')
    assert 'Parallel Teleport' in page.inner_text('#sg-name')
    assert 'Proxy' in page.inner_text('#sg-credit')
    assert page.locator('#sg-art .sg-picture').evaluate("el=>getComputedStyle(el).backgroundImage.includes('/sigils/')")
    click('#sg-add')
    page.wait_for_function("()=>document.querySelector('#sg-note').innerText.includes('ajoutée')")
    capture('ajout')
    page.fill('#sg-query','nom sans correspondance 123XXXX')
    assert page.is_visible('#sg-empty') and not page.is_visible('#sg-detail')
    click('#sg-reset')
    page.press('#sg-query','Escape')
    page.wait_for_selector('#start-modal')
    click('[data-deck-id="custom"]')
    page.wait_for_selector('#builder-my-deck-list .card-print-sigil')
    for code in ('483','10045474'):
        page.fill('#builder-card-search',code)
        tile=page.locator(f'#library-cards-list [data-card-id="{code}"]')
        picture=tile.locator('.card-print-sigil')
        picture.wait_for(state='visible')
        assert picture.evaluate('''el=>{
          const r=el.getBoundingClientRect()
          return r.width>12 && Math.abs(r.width-r.height)<1 && getComputedStyle(el).backgroundImage.includes('/sigils/')
        }''')
        assert tile.locator('.card-print-badge').inner_text().lower()=='proxy'
        tile.screenshot(path=out / f'proxy-{code}-{width}.png')
    assert not errors and not failed and not page.evaluate('auditCsp'),(errors,failed,page.evaluate('auditCsp'))
    return dict(width=width, effects=effects, errors=errors, failed=failed)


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
                                    has_touch=width < 500, reduced_motion='reduce' if width == 320 else 'no-preference')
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
