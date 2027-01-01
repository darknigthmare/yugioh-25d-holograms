"""Use the full native Duel app and the saved ledger produced by audit-kingdom-duels.mjs."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, circuit, width):
    page = browser.new_page(viewport=dict(width=width, height=820), has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(120_000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
    root = page.locator('#city-modal')

    def mode(name):
        print(width, name, flush=True)
        page.locator(f'#city-modal[data-view="{name}"]:visible').wait_for()

    def command(name):
        print(width, name, flush=True)
        root.locator(f'[data-city="{name}"]:visible').last.tap()

    def boot(city):
        if page.url=='about:blank':
            page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""city=>{
          localStorage.ygo_star_circuit_v1=JSON.stringify(city)
          localStorage.ygo_city_quality='eco'
          localStorage.ygo_real_resolution='eco'
        }""", city)
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').tap()
        mode('map')

    try:
        # Resume before the third win of the audited campaign. Its four-star
        # stake exceeds the unrelated city balance of two.
        boot(dict(circuit, history=circuit['history'][:2]))
        command('soul-kingdom')
        mode('soul')
        assert '6/10' in root.inner_text()
        command('soul-rival-rex')
        mode('prepare')
        root.locator('[name=city-deck][value=three-dragons]').check()
        root.locator('[name=stake][value="4"]').check()
        assert '10 ★ au Royaume' in root.inner_text()
        command('duel')
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        hud = page.locator('#campaign-duel-status')
        assert 'ROYAUME' in hud.inner_text().upper() and '6/10' in hud.inner_text()
        assert 'REX RAPTOR' in page.locator('#opponent-label').inner_text().upper()
        # The opponent starts. Wait for the first native decision to reach
        # storage, rather than reloading while the AI still owns the turn.
        page.wait_for_function('localStorage.ygo_active_duel_v1?.includes("kingdom-v1-rex")')
        print(width,'checkpoint',flush=True)
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-resume-duel').tap()
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        assert '6/10' in hud.inner_text() and '4 ★' in hud.inner_text()
        print(width,'resumed',flush=True)
        page.locator('#btn-reset').tap()
        page.locator('#gameover-modal:visible').wait_for()
        page.locator('#btn-result-city').tap()
        mode('soul')
        assert '2/10' in root.inner_text()
        ledger = page.evaluate('JSON.parse(localStorage.ygo_star_circuit_v1)')
        assert ledger['history'][-1]['winner'] == 'opponent'
        assert ledger['history'][-1]['stake'] == 4
        assert ledger['spot'] == circuit['spot'] and ledger['deck'] == circuit['deck']
        boot(circuit)
        command('soul-kingdom')
        mode('soul')
        assert '10/10' in root.inner_text() and 'Roi des Jeux' in root.inner_text()
        assert not root.locator('[data-city^="soul-rival-"]').count()
        page.screenshot(path=output / f'{width}-kingdom.jpg', quality=82)
        command('soul-eye')
        for index, name in enumerate(['Solomon Muto', 'Mokuba Kaiba', 'Seto Kaiba']):
            if index:
                command('soul-eye-next')
            assert name in root.inner_text() and 'Sceau brisé' in root.inner_text()
        command('soul-open-kaiba')
        assert '3/3' in root.inner_text()
        command('soul-kingdom')
        command('loc-map')
        mode('locators')
        assert '1 / 6' in root.inner_text()
        command('walk')
        mode('map')
        command('gazer')
        mode('gazer')
        command('gazer-toggle')
        command('gazer-scan')
        command('gazer-pin')
        command('gazer-next')
        command('gazer-scan')
        assert 'ATK -500' in root.inner_text() and 'DEF -400' in root.inner_text()
        command('gazer-toggle')
        assert 'ATK -500' not in root.inner_text()
        assert not errors, errors
        return dict(width=width, resumed=True, lostStake=4, awarded=3, historicalCaptures=3, locators=1, gazerComparison=True)
    except Exception:
        print(page.locator('body').inner_text()[-900:],flush=True)
        page.screenshot(path=output / f'{width}-kingdom-failure.jpg', quality=82)
        raise
    finally:
        if errors:
            print(errors)
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:5295/')
    parser.add_argument('--circuit', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    assert urlsplit(args.url).hostname in ['localhost', '127.0.0.1']
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox', '--disable-webgl'])
        data = json.loads(args.circuit.read_text())
        for size in (390, 1280):
            print(run(browser, args.url.rstrip('/')+'/', args.output, data, size), flush=True)
        browser.close()
