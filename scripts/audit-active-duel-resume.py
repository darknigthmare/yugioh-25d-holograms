#!/usr/bin/env python3
"""Exercise real local save/reload and suspend/resume through a production browser."""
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
KEY = 'ygo_active_duel_v1'


def campaign(page, click, snapshot, case):
    click('#btn-open-campaign')
    click('[data-mission-launch="first-formation"]')
    page.wait_for_selector('#player-hand .card-entity')
    ui.await_player_main(page)
    rows = {str(row[0]): row for row in json.loads((audit.ROOT / 'public/native/card-data.json').read_text())['rows']}
    code = ui.hand_id(page, rows, lambda row: row[4] & 1 and 0 < (int(row[7]) & 255) <= 4)
    ui.place_hand_card(page, code, 'monster', True)
    ui.await_player_main(page)
    status = page.locator('#campaign-duel-status')
    expected = status.text_content()
    assert '1/2' in expected
    journal = page.locator('#log-content .log-entry')
    messages = journal.all_text_contents()
    before = snapshot()
    click('#btn-settings')
    click('#btn-suspend-duel')
    page.locator('#btn-resume-duel').wait_for(state='visible')
    assert 'Première formation' in page.locator('#duel-resume-detail').inner_text()
    assert journal.count() == 0
    saved = page.evaluate('key=>localStorage.getItem(key)', KEY)
    assert 'normalSummons' not in saved and 'Le duel commence !' not in saved
    click('#btn-resume-duel')
    page.locator('#start-modal').wait_for(state='hidden')
    ui.await_player_main(page)
    assert snapshot()['trace'] == before['trace']
    assert status.text_content() == expected
    assert journal.all_text_contents() == messages + ['Duel repris sur cet appareil.']
    click('#btn-reset')
    page.locator('#gameover-modal').wait_for(state='visible')
    assert snapshot() is None
    progress = 'JSON.parse(localStorage.getItem("ygo_solo_campaign_v1"))'
    data = page.evaluate(progress)
    assert data['missions']['first-formation']['attempts'] == len(data['processedResultIds']) == 1
    page.evaluate('([key,save]) => localStorage.setItem(key,save)', [KEY, saved])
    page.reload(wait_until='domcontentloaded')
    click('#btn-resume-duel')
    ui.wait_until(page, '''() => document.querySelector('#duel-resume-error').textContent.includes('conservée')''')
    assert page.evaluate(progress) == data
    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_duel_statistics")).duels') == 1
    case.update(journal=len(messages), objectiveRestored=True, duplicateRejected=True, bytes=before['bytes'])


def partial(page, click, snapshot, case):
    spec = importlib.util.spec_from_file_location('events', Path(__file__).with_name('audit-board-duel-events.py'))
    events = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(events)
    page.evaluate('deck=>localStorage.setItem("ygo_custom_deck",JSON.stringify(deck))', events.fixture('cost'))
    page.reload(wait_until='domcontentloaded')
    touch = case['width'] < 600
    board = events.board
    def held(code):
        return f'#player-hand .card-entity[data-id="{code}"]'
    def draft():
        return page.evaluate("""k=>{const s=localStorage.getItem(k);
          return JSON.parse(s.slice(s.indexOf(':')+1)).selection || null}""", KEY)
    page.locator('input[name="game-mode"][value="strict"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page, [], touch)
    click(held(events.TOKUSANO))
    board.click(page, '.player-s-zone.active-zone', touch)
    click('#btn-action-faceup')
    page.locator('#action-modal').wait_for(state='hidden')
    board.wait_dock(page)
    if board.dock_title(page) == 'CHOISIR LA ZONE':
        board.click(page, '.player-s-zone.board-decision-target', touch)
        click('.board-decision-confirm')
        board.wait_dock(page)
    click(held(events.SKULL))
    assert page.locator('.board-decision-confirm').is_disabled()
    saved = draft()
    before = snapshot()
    assert saved and set(saved) == {'kind','trace','values'} and saved['trace'] == before['trace']
    assert len(saved['values']) == 1 and int(saved['values'][0]) < 5
    page.reload(wait_until='domcontentloaded')
    click('#btn-resume-duel')
    page.locator('#start-modal').wait_for(state='hidden')
    board.wait_dock(page)
    assert page.locator(held(events.SKULL)).get_attribute('aria-pressed') == 'true'
    assert page.locator('.board-decision-confirm').is_disabled()
    assert saved == draft()
    assert snapshot()['responses'] == before['responses']
    click('.board-decision-fallback')
    selected = page.locator('#decision-options .decision-card-option[aria-pressed=true]')
    assert selected.count() == 1
    label = selected.text_content()
    selected.click()
    assert draft() is None
    page.locator('#decision-options .decision-card-option').filter(has_text=label).click()
    assert draft() == saved
    click('.decision-return-board')
    click(held(events.TOMATO))
    assert len(draft()['values']) == 2
    from board_resume_check import capture_confirmation, resume_confirmation
    capture_confirmation(page,23 if saved['kind']=='SELECT_SUM' else 15)
    click('.board-decision-confirm')
    resume_confirmation(page,click,case,saved['kind'])
    board.settle(page, [], touch)
    assert draft() is None
    assert page.locator('#player-gy-count').inner_text() == '3'
    assert page.locator('#player-deck-count').inner_text() == '33'
    case.update(kind=saved['kind'], retained=True, modalEdits=True, paidOnce=True, bytes=before['bytes'])


def verify(page, url, output, case):
    mode = case['mode']
    timed = mode == 'match'
    page.set_default_timeout(12000)
    page.add_init_script(ui.RNG_FIXTURE)
    page.on('pageerror', lambda error: case['errors'].append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'
    def click(selector):
        item = page.locator(selector)
        item.tap() if case['width'] < 600 else item.click()

    def visible_state():
        return page.evaluate("""() => ({
            player: document.querySelector('#player-lp').textContent,
            opponent: document.querySelector('#opponent-lp').textContent,
            turn: document.querySelector('#duel-turn').innerText,
            hand: Array.from(document.querySelectorAll('#player-hand .card-entity'), c => c.dataset.id),
            occupied: Array.from(document.querySelectorAll('.card-zone'), c => !!c.querySelector('.card-entity')),
            score: document.querySelector('#match-status').textContent,
            stats: localStorage.getItem('ygo_duel_statistics')
        })""")

    def snapshot():
        return page.evaluate("""key => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          const state = JSON.parse(raw.slice(raw.indexOf(':')+1));
          return { turn:state.turn, responses:state.record.steps.length, trace:state.record.trace,
            bytes: new TextEncoder().encode(raw).length, deadline:state.clock?.deadlineEpochMs };
        }""", KEY)

    if mode in ('campaign', 'partial'):
        (campaign if mode == 'campaign' else partial)(page, click, snapshot, case)
        assert not case['errors'] and not page.evaluate('window.__auditCspViolations || []')
        case['passed'] = True
        return

    if timed:
        page.locator('input[name="duel-series"][value="match"]').check()
        page.locator('#match-time-limit').check()
    else:
        page.locator('input[name="game-mode"][value="' + mode + '"]').check()
    click('#btn-start-duel')
    page.get_by_role('button', name='JE COMMENCE', exact=True).click()
    ui.await_player_main(page)
    first = snapshot()
    assert first and first['turn'] == 1
    if mode == 'native':
        page.evaluate('''() => {
          const original = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (key !== "ygo_active_duel_v1") return original.call(this,key,value);
            Storage.prototype.setItem = original;
            throw new DOMException("fixture", "QuotaExceededError");
          };
        }''')
    click('#btn-shuffle-hand')
    ui.wait_until(page, '() => !document.querySelector("#btn-end-turn").disabled')
    if mode == 'native':
        page.locator('#duel-save-warning').wait_for(state='visible')
        assert snapshot() == first
        click('#btn-settings')
        page.locator('#duel-save-warning').wait_for(state='hidden')
        click('#btn-close-settings')
        case['quotaRecovery'] = True
    assert snapshot()['responses'] > first['responses']
    if mode == 'strict':
        click('#btn-end-turn')
        ui.await_player_main(page)
        assert snapshot()['turn'] == 3
    before = visible_state()
    original = snapshot()
    if timed:
        click('#btn-settings')
        click('#btn-suspend-duel')
        assert page.locator('#player-hand .card-entity').count() == 0
        assert not page.locator('#log-content').text_content()
        case['clearedPrivateView'] = True
    else:
        page.reload(wait_until='domcontentloaded')
    page.locator('#btn-resume-duel').wait_for(state='visible')
    summary = page.locator('#duel-resume').inner_text()
    assert 'Tour ' + str(original['turn']) in summary
    assert not any(code in summary for code in before['hand'])
    assert not page.locator('#duel-resume').evaluate('el => el.scrollWidth > el.clientWidth')
    page.screenshot(path=str(output / (mode + '-ready.png')), animations='disabled')
    if mode == 'native':
        # A failed dynamic import must not consume the suspended game.
        page.route('**/assets/NativeDuelGame-*.js', lambda route: route.abort('failed'), times=1)
        click('#btn-resume-duel')
        ui.wait_until(page, '''() => document.querySelector('#duel-resume-error').textContent.includes('conservée')''')
        assert snapshot() == original
        case['failedImportKeptCheckpoint'] = True
    click('#btn-resume-duel')
    page.locator('#start-modal').wait_for(state='hidden')
    ui.await_player_main(page)
    after = visible_state()
    resumed = snapshot()
    assert before == after, 'Resumed visible state differs'
    assert original['responses'] == resumed['responses'] and original['trace'] == resumed['trace']
    if timed:
        assert resumed['deadline'] <= original['deadline']
    assert not page.locator('#player-hand .card-entity').count() == 0
    case.update(turn=original['turn'], responses=original['responses'], bytes=original['bytes'],
                stateRestored=True, noDuplicateResult=True, replayMatched=True)
    page.screenshot(path=str(output / (mode + '-resumed.png')), animations='disabled')
    click('#btn-end-turn')
    ui.await_player_main(page)
    assert snapshot()['turn'] == original['turn'] + 2
    click('#btn-reset')
    page.locator('#gameover-modal').wait_for(state='visible')
    assert snapshot() is None
    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_duel_statistics")).duels') == 1
    if mode == 'native':
        page.evaluate('key => localStorage.setItem(key, "corrupt")', KEY)
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-delete-duel').wait_for(state='visible')
        assert page.locator('#btn-resume-duel').is_hidden()
        click('#btn-delete-duel')
        assert page.evaluate('key => localStorage.getItem(key)', KEY) is None
        assert page.locator('#duel-resume').is_hidden()
        case['rejectedAndRemovedDamage'] = True
    if timed:
        assert page.evaluate(audit.SAVED) is not None
        click('#btn-restart-duel')
        page.locator('#side-deck-modal').wait_for(state='visible')
        assert 'Vous 0-1 IA' in page.locator('#side-deck-score').inner_text()
        case['swissAndSide'] = True
    assert not page.evaluate('window.__auditCspViolations || []')
    assert not case['errors']
    case.update(continued=True, cleared=True, passed=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=audit.ROOT / 'dist')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('chromium-browser'))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    report = {'ok': False, 'assets': audit.fingerprints(args.dist), 'cases': []}
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=args.chromium, headless=True)
                for mode, width, height in [('campaign',1366,900), ('partial',390,844), ('native',1366,900), ('strict',390,844), ('match',1366,900)]:
                    case = {'mode': mode, 'width': width, 'errors': []}
                    report['cases'].append(case)
                    page = browser.new_page(viewport={'width': width, 'height': height},
                                            is_mobile=width<600, has_touch=width<600, reduced_motion='reduce')
                    try:
                        verify(page, f'http://127.0.0.1:{server.server_port}/', args.output, case)
                    except Exception:
                        page.screenshot(path=str(args.output / (mode + '-failure.png')))
                        raise
                    finally:
                        page.close()
                browser.close()
            assert report['assets'] == audit.fingerprints(args.dist)
            report['ok'] = True
        finally:
            server.shutdown()
            (args.output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main()
