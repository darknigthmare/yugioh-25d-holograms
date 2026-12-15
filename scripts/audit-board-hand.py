#!/usr/bin/env python3
"""Place cards with real mouse and touch events on the production TCG board."""
import argparse
import functools
from http.server import ThreadingHTTPServer
import importlib.util
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('piles', ROOT / 'scripts/audit-board-piles.py')
piles = importlib.util.module_from_spec(spec)
spec.loader.exec_module(piles)
board, ui = piles.board, piles.ui


def run(page, url, out, view):
    touch = view['width'] < 500
    draft = piles.fixture(False)
    # Replace one opening card with a Field Spell already in the same Deck.
    main = draft['main']
    main[18], main[1] = main[1], main[18]
    main[25] = '16178681'
    page.on('pageerror', lambda error: view['errors'].append(str(error)[:500]))
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(draft))});")
    page.goto(url, wait_until='domcontentloaded')
    page.set_default_timeout(20000)
    page.locator('input[name="game-mode"][value="strict"]').check()
    board.click(page, '[data-deck-id="custom"]', touch)
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    board.click(page, '#btn-start-duel', touch)
    page.get_by_role('button', name='JE COMMENCE', exact=True).click()
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .hand-drag-source')
    board.settle(page, view['trace'], touch)
    cdp = page.context.new_cdp_session(page) if touch else None

    def center(selector):
        tile = page.locator(selector)
        return tile.evaluate("""tile => {
            tile.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
            const rect = tile.getBoundingClientRect();
            return [rect.left+rect.width/2,rect.top+rect.height/2];
        }""")

    def send(action, x=0, y=0):
        if touch:
            cdp.send('Input.dispatchTouchEvent', dict(type=action,
                touchPoints=[] if action in ('touchEnd', 'touchCancel') else [dict(x=x, y=y)]))
        elif action == 'touchStart':
            page.mouse.move(x, y)
            page.mouse.down()
        elif action == 'touchMove':
            page.mouse.move(x, y, steps=5)
        else:
            if action == 'touchCancel':
                page.keyboard.press('Escape')
            page.mouse.up()

    def place(code, zone, label, face):
        source = f'#player-hand .hand-drag-source[data-id="{code}"]'
        size = page.locator('#player-hand .card-entity').count()
        for cancel in (True, False):
            x, y = center(source)
            send('touchStart', x, y)
            send('touchMove', x+2, y-32)
            page.locator('.placement-guide').wait_for()
            assert page.locator('#player-hand .selected-hand-card').count() == 1
            if cancel:
                send('touchCancel')
                assert not page.locator('.placement-guide, .selected-hand-card, .card-zone.active-zone').count()
                assert page.locator('#action-modal').is_hidden()
                assert page.locator('#player-hand .card-entity').count() == size
                continue
            send('touchMove', *center(zone))
            page.locator(zone + '.drag-over').wait_for(timeout=5000)
            caption = page.locator('.placement-guide > span')
            assert caption.inner_text() == label, caption.inner_text()
            assert caption.evaluate('e=>e.getBoundingClientRect().left>=0 && e.getBoundingClientRect().right<=innerWidth')
            board.capture(page, out, 'glisser-' + code, view)
            send('touchEnd')
            page.locator('#action-modal').wait_for()
            assert not page.locator('.placement-guide, .selected-hand-card, .card-zone.active-zone, .drag-over').count()
            assert page.locator('#player-hand .card-entity').count() == size
            board.click(page, '#btn-action-' + face, touch)
            page.locator('#action-modal').wait_for(state='hidden')
            board.settle(page, view['trace'], touch)
            assert page.locator('#player-hand .card-entity').count() == size - 1
            assert page.locator(zone + ' .card-entity').count() == 1
            assert page.locator(zone + ' .card-inner.face-down').count() == int(face == 'facedown')
            assert page.locator(zone + ' .card-entity').get_attribute('data-id') == code
            view['placed'].append([code, label, face])

    place('97590747', '.player-m-zone[data-index="2"]', 'Monstre · 3', 'faceup')
    place('75500286', '.player-s-zone[data-index="2"]', 'Magie / Piège · 3', 'facedown')
    place('16178681', '.player-s-zone[data-index="0"]', 'Échelle gauche', 'faceup')
    place('269012', '#player-field-zone', 'Zone Terrain', 'faceup')
    board.capture(page, out, 'placements', view)
    assert not view['errors'] and not page.evaluate('window.__auditCspViolations || []')
    if cdp:
        cdp.detach()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path, default=ROOT.parent / 'board-hand')
    parser.add_argument('--width', type=int, action='append')
    args = parser.parse_args()
    out = args.output
    out.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'assets': piles.fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
        try:
            for width in args.width or [1440, 390]:
                view = {'width': width, 'errors': [], 'trace': [], 'stages': [], 'placed': []}
                report['viewports'].append(view)
                page = browser.new_page(viewport={'width': width, 'height': 844 if width < 500 else 1000},
                                        has_touch=width < 500, reduced_motion='reduce')
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', out, view)
                except Exception:
                    page.screenshot(path=str(out / f'failure-{width}.png'), animations='disabled')
                    view['failureState'] = board.facts(page)
                    raise
                finally:
                    page.close()
            report['ok'] = True
        finally:
            browser.close()
            server.shutdown()
            (out / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print('Verified', sum(len(view['placed']) for view in report['viewports']), 'placements and cancellations.')


if __name__ == '__main__':
    main()
