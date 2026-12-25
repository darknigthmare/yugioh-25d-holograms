#!/usr/bin/env python3
"""End Phase, real hand choices in Advanced, Free Duel and Sandbox.

Advanced uses Thunder Dragon and Pot of Desires. Free Duel and Sandbox use
Pot of Greed, forbidden in Advanced. The application owns every response.
No debug hooks, engine fixtures, or private information from the opponent.
"""
import argparse
import functools
from http.server import ThreadingHTTPServer
import importlib.util
import json
from pathlib import Path
import threading
from itertools import product

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('piles', ROOT / 'scripts/audit-board-piles.py')
piles = importlib.util.module_from_spec(spec)
spec.loader.exec_module(piles)
board, ui = piles.board, piles.ui


HAND = '#player-hand .card-entity'
POT = '55144522'


def fixture(mode):
    normals = '89631139 46986414 97590747 15025844 70781052 5053103 76812113 91152256 32452818 91939608 549481 732302 1784619'.split()
    main = [code for code in normals for _ in range(3)][:37] + [POT] * 3
    # The native shuffle in the shared RNG fixture draws slots 11, 14, 18.
    # The sandbox here keeps each item in place and draws from the end.
    if mode == 'strict':
        main[11], main[14], main[37:] = '35261759', '31786629', ['31786629', '31786629', '1784619']
    elif mode == 'native':
        for i, j in zip((11, 14, 18), (39, 38, 37)):
            main[i], main[j] = main[j], main[i]
    return {'main': main, 'extra': [], 'side': []}


def run(page, url, out, view):
    mode, touch = view['mode'], view['width'] < 500
    draft = fixture(mode)
    page.on('pageerror', lambda error: view['errors'].append(str(error)[:500]))
    page.add_init_script(ui.RNG_FIXTURE)
    if mode == 'sandbox':
        page.add_init_script('Math.random=()=>0.999999')
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(draft))});")
    page.set_default_timeout(20000)
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def select(index):
        selector = HAND + f'[data-hand-index="{index}"]'
        page.locator(selector).evaluate("e=>e.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'})")
        click(selector)

    def rank():
        return page.locator(HAND).evaluate_all('els=>els.map(e=>Number(e.dataset.decisionOrder)||Number(e.classList.contains("board-decision-selected")))')

    def capture(stage):
        assert not page.evaluate('document.body.scrollWidth>innerWidth')
        assert not page.locator('#decision-modal').is_visible()
        board.capture(page, out, mode+'-'+stage, view)

    page.locator(f'input[name="game-mode"][value="{mode}"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector(HAND)
    board.settle(page, view['trace'], touch)
    strict = mode == 'strict'
    size, cost = (7, 2) if strict else (8, 3)
    if strict:
        click('#btn-native-actions')
        click('#player-hand .board-decision-target[data-id="31786629"]')
        click('#player-deck-zone.board-decision-target')
        click('.board-pile-option')
        click('.board-pile-option[aria-pressed=false]')
        click('.board-decision-confirm')
        board.settle(page, view['trace'], touch)
        assert page.locator(HAND + '[data-id="31786629"]').count() == 2
        board.place(page, '35261759', 'spell', touch, view['trace'])
        assert page.locator('#player-banished-count').inner_text() == '10'
    else:
        assert page.locator(HAND + f'[data-id="{POT}"]').count() == 3
        for n in range(1, 4):
            board.place(page, POT, 'spell', touch, view['trace'])
            ui.wait_until(page, """n=>document.querySelectorAll('#player-hand .card-entity').length===5+n
                && Number(document.querySelector('#player-gy-count').textContent)===n
                && !document.querySelector('#btn-end-turn').disabled""", n)
    click('#btn-end-turn')
    board.wait_dock(page, 'CARTES À DÉFAUSSER')
    confirm = page.locator('.board-decision-confirm')
    assert confirm.is_disabled() and page.locator('#btn-end-turn').is_disabled()
    assert page.locator(HAND + '.board-decision-target').count() == size
    assert not page.locator('.board-decision-cancel').count()
    cards = page.locator(HAND).evaluate_all('els=>els.map(e=>e.dataset.id)')
    pair = next([i, j] for i, code in enumerate(cards) for j in range(i+1, size) if cards[j] == code)
    capture('debut')
    # First pick the far end of the scroller, then test an over-selection.
    if touch:
        select(size - 1)
    else:
        page.keyboard.press('End')
        page.keyboard.press('Space')
    assert rank()[-1] == 1 and confirm.is_enabled() == strict
    select(0)
    if strict:
        assert rank() == [0] * 6 + [1]
    else:
        select(1)
        assert rank() == [2, 0, 0, 0, 0, 0, 0, 1]
        click('.board-selection-undo')
        assert rank()[-1] == 1 and confirm.is_disabled()
    click('.board-discard-pick')
    assert rank() == [0] * size
    assert page.locator('#player-gy-count').inner_text() == str(cost)
    select(pair[1])
    click('.board-decision-fallback')
    assert page.locator('.decision-card-option[aria-pressed=true]').count() == 1
    click('.decision-return-board')
    assert rank()[pair[1]] == 1
    assert page.evaluate('document.activeElement.dataset.handIndex') == str(pair[1])
    picks = [pair[1]] if strict else [pair[1], pair[0]]
    if not strict:
        select(pair[0])
        assert rank()[pair[0]] == 2
    assert confirm.inner_text() == f'DÉFAUSSER ({len(picks)}/{len(picks)})' and confirm.is_enabled()
    assert page.locator('.board-discard-pick').count() == len(picks)
    assert page.locator('#player-gy-count').inner_text() == str(cost)
    assert page.locator(HAND).count() == size
    assert f'{size} → 6' in page.locator('.board-decision-status').inner_text()
    capture('confirmation')
    view['selectedHandSlots'] = [n+1 for n in picks]
    # The AI can finish its entire turn during a screenshot under load.
    # Record the public hand immediately after confirmation, before the
    # following draw. Do not pause the application or call its engine.
    page.evaluate("""gy => {
        const observer = new MutationObserver(() => {
            const hand = document.querySelectorAll('#player-hand .card-entity');
            if (hand.length !== 6 || Number(document.querySelector('#player-gy-count').textContent) !== gy) return;
            window.__auditAfterDiscard = { hand: [...hand].map(card => card.dataset.id), gy };
            observer.disconnect();
        });
        observer.observe(document.querySelector('.app-container'), {childList:true, subtree:true});
    }""", cost + len(picks))
    if touch:
        click('.board-decision-confirm')
    else:
        page.locator(HAND + f'[data-hand-index="{pair[0]}"]').focus()
        page.keyboard.press('ArrowUp')
        assert confirm.evaluate("e=>document.activeElement===e")
        page.keyboard.press('Enter')
    ui.wait_until(page, '()=>Boolean(window.__auditAfterDiscard)')
    view['afterDiscard'] = page.evaluate('window.__auditAfterDiscard')
    assert not page.locator('.board-discard-open, .board-discard-pick').count()
    assert sorted(view['afterDiscard']['hand']) == sorted(
        code for i, code in enumerate(cards) if i not in picks)
    ui.wait_until(page, """()=>Number(document.querySelector('#duel-turn-number').textContent.split(' ')[1]) >= 2""")
    assert not view['errors'] and not page.evaluate('window.__auditCspViolations || []')
    capture('tour-suivant')
    print('OK', mode, view['width'], flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path, default=ROOT.parent / 'board-discard')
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
            for mode, width in product(('strict', 'native', 'sandbox'), args.width or [1440, 390]):
                view = {'width': width, 'errors': [], 'trace': [], 'stages': [], 'mode': mode}
                report['viewports'].append(view)
                page = browser.new_page(viewport={'width': width, 'height': 844 if width < 500 else 1000},
                                        has_touch=width < 500, reduced_motion='reduce')
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', out, view)
                except Exception:
                    page.screenshot(path=str(out / f'failure-{mode}-{width}.png'), animations='disabled')
                    view['failureState'] = board.facts(page)
                    raise
                finally:
                    page.close()
            report['ok'] = True
        finally:
            browser.close()
            server.shutdown()
            (out / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print('Verified', len(report['viewports']), 'End Phases.')


if __name__ == '__main__':
    main()
