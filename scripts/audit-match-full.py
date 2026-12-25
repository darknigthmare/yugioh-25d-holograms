#!/usr/bin/env python3
"""Play all three Duels and both Side Deck windows through the production browser UI.

The test browser uses a fixed initial shuffle, without editing the score, opening
a saved Match or calling runtime APIs. The registered deck contains four Exodia
pieces, with the fifth in the Side. Concede Duel 1, bring the fifth piece in
for Duel 2, return it to the Side for Duel 3 and concede the deciding Duel.
"""
import argparse
import functools
import importlib.util
import json
import shutil
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location('match_ui', Path(__file__).with_name('audit-match-resume.py'))
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)
ui = audit.ui

# In the isolated test context only, use a repeatable opening deck order.
# Leave the core seed and the initial first-player method to the shared fixture.
RNG = ui.RNG_FIXTURE.replace('for (let index=0;', '''
    if (view.length === 128) {
      for (let i=0;i<39;i++) view[i] = 39-i;
      return view;
    }
    for (let index=0;''')
MAIN = ['89631139','46986414','74677422','70781052','91152256','13039848','88819587',
        '5053103','97590747','14898066','66602787','15025844','41392891','32452818',
        '28279543','6368038','48305365','64428736']
DECK = {'main': [card for card in MAIN for _ in range(2)] + ['70903634','44519536','8124921','7902349'],
        'extra': [], 'side': ['33396948']}


def play(page, url, output, report):
    page.set_default_timeout(25000)
    page.on('dialog', lambda dialog: dialog.accept())
    page.on('pageerror', lambda error: report['errors'].append(str(error)))
    page.add_init_script(RNG)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck', {json.dumps(json.dumps(DECK))});")
    page.goto(url, wait_until='domcontentloaded')
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'
    page.locator('input[name="duel-series"][value="match"]').check()
    page.locator('#match-time-limit').set_checked(False)
    page.locator('[data-deck-id="custom"]').click()
    ui.wait_until(page, "() => document.querySelector('#deck-validity-badge').innerText === 'Deck valide'")
    page.locator('#btn-start-duel').click()
    page.get_by_role('button', name='JE COMMENCE', exact=True).click()

    def result(expected, score):
        page.locator('#gameover-modal').wait_for(state='visible')
        title = page.locator('#gameover-title').inner_text()
        message = page.locator('#gameover-text').inner_text()
        status = page.locator('#match-status').inner_text()
        report['results'].append({'title': title, 'message': message, 'score': status})
        page.screenshot(path=str(output / f"result-{len(report['results'])}.png"))
        assert expected in title and score in status, report['results'][-1]

    def concede(duel):
        ui.wait_until(page, f"() => document.querySelector('#match-status').innerText.includes('DUEL {duel}')")
        page.wait_for_selector('#player-hand .card-entity')
        page.locator('#btn-reset').click()

    concede(1)
    result('DUEL 1 PERDU', 'Vous 0-1 IA')
    page.locator('#btn-restart-duel').click()
    page.locator(audit.STARTER).check()
    page.locator('.side-search').fill('33396948')
    page.locator(audit.SIDE).click()
    assert '33396948' in page.locator('.side-details').inner_text()
    page.locator('.side-only input').check()
    assert page.locator('.side-deck-card:not([hidden])').count() == 40
    page.locator('.side-deck-card[data-section="mainDeck"][data-index="35"]').click()
    page.locator('#btn-start-next-duel').click()
    result('DUEL 2 GAGNÉ', 'Vous 1-1 IA')
    assert 'Exodia' in report['results'][-1]['message']
    page.locator('#btn-restart-duel').click()
    assert 'Duel 3' in page.locator('#side-deck-order').inner_text()
    page.locator('[data-reset="registered"]').click()
    assert 'Composition du Duel 1 rétablie' in page.locator('.side-deck-registration').inner_text()
    page.locator('#btn-start-next-duel').click()
    concede(3)
    result('MATCH PERDU', 'Vous 1-2 IA')
    assert page.evaluate(audit.SAVED) is None
    assert not page.evaluate('window.__auditCspViolations || []')
    assert not report['errors']
    report['ok'] = True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=audit.ROOT / 'dist')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('chromium-browser'))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    report = {'ok': False, 'assets': audit.fingerprints(args.dist), 'results': [], 'errors': []}
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=args.chromium, headless=True)
                page = browser.new_page(viewport={'width':1366, 'height':900}, reduced_motion='reduce')
                try:
                    play(page, f'http://127.0.0.1:{server.server_port}/', args.output, report)
                except Exception:
                    page.screenshot(path=str(args.output / 'failure.png'))
                    report['hand'] = page.locator('#player-hand .card-entity').evaluate_all('els => els.map(el => el.dataset.id)')
                    raise
                finally:
                    browser.close()
        finally:
            server.shutdown()
            (args.output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main()
