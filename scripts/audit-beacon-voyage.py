"""Check an optional delivery and round-trip a prepared endgame on a local build."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def exercise(browser, url, out, width, chart=False):
    page = browser.new_page(viewport={'width': width, 'height': 844 if width < 500 else 768},
                            has_touch=width < 500, reduced_motion='reduce')
    errors = []
    page.set_default_timeout(120_000)
    # A Vite reload during a long journey would replace the current scene.
    page.route_web_socket('**/*', lambda ws: None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.add_init_script("localStorage.setItem('ygo_real_resolution','eco')")

    def view(mode):
        page.wait_for_selector('#story-modal[data-view="' + mode + '"] canvas')
        assert page.evaluate('document.activeElement.closest("#story-modal")!==null')

    def click(action):
        page.locator('#story-modal [data-do="' + action + '"]:visible').first.click()

    def shot(name):
        page.screenshot(path=out / f'{width}-{name}.jpg', quality=92)

    def book():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_beacons_v1'))")

    def medals():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_solo_campaign_v1'))")

    def save():
        click('backup')
        view('backup')
        with page.expect_download() as downloaded:
            click('export')
        return json.loads(downloaded.value.path().read_bytes())

    def upload(data, accept=None):
        if accept is not None:
            page.once('dialog', lambda dialog: dialog.accept() if accept else dialog.dismiss())
        page.set_input_files('#story-modal input[type=file]', {
            'name': 'voyage.json', 'mimeType': 'application/json', 'buffer': json.dumps(data).encode()
        })

    def reload():
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-story').click()
        view('walk')
        assert bool(page.locator('#story-modal .voyage-chart').count()) == chart
        if chart:
            shot('chart')

    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""() => localStorage.setItem('ygo_beacons_v1', JSON.stringify({
            version:1, intro:true, spot:{x:-8.3,z:10.25}, found:[] }))""")
        page.locator('#btn-story').click()
        view('walk')
        if width == 390:
            page.keyboard.press('e')
            view('talk')
            click('letter')
            shot('choice')
            click('route-0')
            click('follow')
            view('talk')
            click('deliver')
            assert 'Ruban de la jetée' in page.text_content('.voyage-talk')
            shot('reward')
            click('quests')
            view('quests')
            shot('journal')
            assert book()['letters']['memory-0'] == {'post': 'first-formation', 'delivered': True}
            payload = save()
            assert payload['travel'] == book()
            assert len(payload['campaign']['missions']) == 12
            upload(dict(payload, version=8))
            page.wait_for_function('document.querySelector(".voyage-notice").textContent.includes("incompatible")')
            upload(payload, False)
            page.wait_for_function('document.querySelector(".voyage-notice").textContent.includes("annulé")')
            page.evaluate("localStorage.setItem('ygo_active_duel_v1','sauvegarde')")
            upload(payload)
            page.wait_for_function('document.querySelector(".voyage-notice").textContent.includes("suspendu")')
            assert page.evaluate("localStorage.getItem('ygo_active_duel_v1')") == 'sauvegarde'
            assert book() == payload['travel'] and not medals()
            page.evaluate("localStorage.removeItem('ygo_active_duel_v1')")
            click('walk')
            view('walk')
            click('back')
            reload()
            assert book()['letters'] == payload['travel']['letters']
            result = {'delivery': True, 'invalid': 'rejected', 'cancelled': True, 'duelPreserved': True}
        else:
            page.keyboard.press('m')
            view('map')
            payload = save()
            shot('backup')
            # Assemble a completed campaign inside the isolated browser profile.
            missions = payload['campaign']['missions']
            for entry in missions.values():
                entry.update(attempts=1, wins=1, bestMedal=2, bestPlayerLP=4000, bestTurnCount=12)
            ids = list(missions)
            payload['travel'].update(
                spot={'x': 30, 'z': -30.75}, ending='dawn', found=['memory-0', 'memory-1', 'memory-2'],
                letters={f'memory-{n}': {'post': ids[k], 'delivered': True} for n, k in enumerate([2, 5, 11])})
            upload(payload, True)
            view('walk')
            assert medals() == payload['campaign']
            assert '24/36' in page.text_content('#campaign-summary')
            assert book() == payload['travel']
            assert '12 / 12' in page.inner_text('.voyage-count')
            page.keyboard.press('e')
            view('talk')
            click('watch')
            view('film')
            shot('afterword')
            assert 'Le premier matin' in page.inner_text('.voyage-cut')
            page.keyboard.press('Escape')
            view('walk')
            page.keyboard.press('m')
            click('quests')
            shot('memories')
            payload['travel']['morning'] = True
            assert save() == payload
            reload()
            assert book() == payload['travel'] and medals() == payload['campaign']
            shot('morning')
            result = {'preparedSave': True, 'medals': 24, 'roundTrip': True, 'morning': True}
        assert not errors, errors
        return {'width': width, 'chart': chart, **result}
    except Exception:
        shot('failure')
        raise
    finally:
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:5187/')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width', type=int, action='append', help='390 for delivery, other sizes for endgame')
    parser.add_argument('--chart', action='store_true', help='Exercise the same journey with WebGL disabled')
    args = parser.parse_args()
    base = args.url.rstrip('/') + '/'
    if urlsplit(base).hostname not in ['localhost', '127.0.0.1'] or urlsplit(base).scheme not in ['http', 'https']:
        parser.error('A local build is required')
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
            args=['--no-sandbox']+(['--disable-webgl'] if args.chart else
                  ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']))
        rows = []
        for width in args.width or [390, 1024, 320]:
            row = exercise(browser, base, args.output, width, args.chart)
            rows.append(row)
            print(row, flush=True)
        browser.close()
        (args.output / 'report.json').write_text(json.dumps(rows, indent=2))
