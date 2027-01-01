#!/usr/bin/env python3
"""Exercise a native Spell Counter replacement in a real strict TCG Duel.

The isolated browser receives a legal 40-card Deck and the deterministic
shuffle used by the other board audits. No Duel state or answer is injected.
Examples (Python Playwright with Chromium):
  python scripts/audit-board-counters.py --dist dist --output /tmp/counters
  python scripts/audit-board-counters.py --dist dist --decline
  python scripts/audit-board-counters.py --dist /tmp/previous-build --baseline
"""
import argparse
from collections import Counter
import functools
from http.server import ThreadingHTTPServer
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('piles', ROOT / 'scripts/audit-board-piles.py')
piles = importlib.util.module_from_spec(spec)
spec.loader.exec_module(piles)
board, ui = piles.board, piles.ui
EXEMPLAR, DOUBLE, DEFENDER, CITADEL, DARK_HOLE = '6061630', '43422537', '2525268', '39910367', '53129443'
OPENING = [EXEMPLAR, DOUBLE, DEFENDER, CITADEL, DARK_HOLE]
SOURCES = [EXEMPLAR, DEFENDER, CITADEL]
NAMES = ['Magical Exemplar', 'Defender, the Magical Knight', 'Magical Citadel of Endymion']
DOCK = '#board-decision-prompt'
ROW = '.board-counter-row'
CONFIRM = '.board-decision-confirm'
ZONE = '.card-zone[data-side="player"]'


def fixture():
    draft = piles.fixture(False)
    # Positions drawn by the shared deterministic shuffle. Main/Extra/Side
    # legality is also checked by the production TCG Advanced validator.
    for index, code in zip([11, 14, 18, 4, 25], OPENING):
        draft['main'][index] = code
    assert len(draft['main']) == 40
    assert max(Counter(draft['main']).values()) <= 3
    return draft


def run(page, url, out, case, baseline, decline):
    touch = case['width'] < 600
    page.set_default_timeout(15000)
    page.on('pageerror', lambda error: case['errors'].append(str(error)))
    page.on('requestfailed', lambda r: case['errors'].append(urlsplit(r.url).path)
            if '/native/' in r.url else None)
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(fixture()))});")
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def capture(stage):
        assert not page.locator('#decision-modal').is_visible()
        assert not page.evaluate('document.body.scrollWidth > innerWidth')
        state = page.evaluate("""() => ({
            prompt: document.querySelector('#board-decision-prompt').innerText,
            field: [...document.querySelectorAll('.card-zone[data-side=player] .card-entity')].map(e => {
                const zone = e.closest('.card-zone');
                return {id: e.dataset.id, zone: zone.dataset.zoneType, index: zone.dataset.index,
                    label: zone.getAttribute('aria-label'),
                    counters: Number(zone.querySelector('.public-counter-badge')?.textContent || 0),
                    target: zone.classList.contains('board-decision-target')};
            }),
            hand: document.querySelectorAll('#player-hand .card-entity').length,
            gy: Number(document.querySelector('#player-gy-count').textContent),
            deck: Number(document.querySelector('#player-deck-count').textContent),
            log: [...document.querySelectorAll('#log-content .log-entry')].slice(-6).map(e => e.textContent)
        })""")
        state.update(stage=stage, concealment=ui.verify_concealment(page))
        case['stages'].append(state)
        page.screenshot(path=str(out / f"{stage}-{case['width']}.png"), animations='disabled')
        return state

    def play(code, zone):
        hand = f'#player-hand .card-entity[data-id="{code}"]'
        click(hand)
        index = 1 if code == DEFENDER else 0
        destination = f'{ZONE}[data-zone-type="{zone}"][data-index="{index}"]'
        click(destination + '.active-zone')
        click('#btn-action-faceup')
        page.locator('#action-modal').wait_for(state='hidden')
        ui.wait_until(page, """sel => !document.querySelector(sel)
            || document.querySelector('#board-decision-prompt').checkVisibility()""", hand)
        if board.dock_title(page) == 'CHOISIR LA ZONE':
            click(destination + '.board-decision-target')
            click(CONFIRM)
        page.locator(hand).wait_for(state='detached')
        if code != DARK_HOLE:
            board.settle(page, case['trace'], touch)

    def check_counters(state, expected, sources=SOURCES):
        counts = {entry['id']: entry['counters'] for entry in state['field']}
        assert [counts[code] for code in sources] == expected, state
        assert page.locator(f'{ZONE} .public-counter-badge:visible').count() == sum(n > 0 for n in expected)
        if state['stage'] in ('ready', 'protected', 'destroyed'):
            for entry in state['field']:
                if entry['counters']:
                    assert f"Compteur Magie × {entry['counters']}" in entry['label'], entry
                else:
                    assert 'Compteur Magie' not in entry['label'], entry

    def inspect_exemplar(expected):
        page.locator(f'{ZONE}:has(.card-entity[data-id="{EXEMPLAR}"])').hover()
        label = f'Compteur Magie × {expected}'
        ui.wait_until(page, """label => document.querySelector(
            '#inspector-display .public-counter-list')?.textContent === label""", label, timeout=5)
        case['trace'].append({'inspector': label})

    def check_allocation(expected):
        values = page.locator(f'{ROW} .board-counter-input').evaluate_all('els=>els.map(e=>e.valueAsNumber)')
        assert values == expected, values
        marks = page.locator(f'{ZONE}.board-decision-target').evaluate_all(
            'els => els.map(e => Number(e.dataset.decisionOrder || 0))')
        assert marks == expected, marks
        assert page.locator(CONFIRM).is_enabled() == (sum(expected) == 2)
        assert page.locator('#btn-end-turn').is_disabled()
        assert page.locator('#btn-next-phase').is_disabled()
        assert page.locator('#player-gy-count').inner_text() == '1'
        assert not page.locator('#decision-modal').is_visible()
        case['trace'].append({'allocation': values})

    def distribute():
        # A tentative payment, a correction and direct taps on two different
        # hosts must not submit the response before explicit confirmation.
        assert page.locator(ROW).count() == 3
        for index, name in enumerate(NAMES):
            assert name in page.locator(ROW).nth(index).inner_text()
        check_allocation([0, 0, 0])
        click(f'{ROW} .board-counter-plus')
        check_allocation([1, 0, 0])
        if case.get('resumeRequested'):
            from board_resume_check import reload_prompt
            reload_prompt(page,click,case,'SELECT_COUNTER',[1,0,0])
            check_allocation([1,0,0])
            capture('resumed')
        # The optional list must retain the tentative distribution in both
        # directions without resolving it. Use it to add a second counter.
        click('.board-decision-fallback')
        modal = page.locator('#decision-modal')
        modal.wait_for(state='visible')
        inputs = modal.locator('.board-counter-input')
        assert inputs.evaluate_all('els=>els.map(e=>e.valueAsNumber)') == [1, 0, 0]
        assert modal.locator(CONFIRM).is_disabled()
        click(f'#decision-modal {ROW} .board-counter-plus')
        assert modal.locator(CONFIRM).is_enabled()
        if case.get('resumeRequested'):
            from board_resume_check import reload_prompt
            reload_prompt(page,click,case,'SELECT_COUNTER',[2,0,0])
        else:
            click('.decision-return-board')
        modal.wait_for(state='hidden')
        check_allocation([2, 0, 0])
        click(f'{ROW} .board-counter-minus')
        check_allocation([1, 0, 0])
        click(f'{ROW} .board-counter-minus')
        check_allocation([0, 0, 0])
        if not touch:
            amount = page.locator(f'{ROW} .board-counter-input').first
            # Exemplar has four counters. Only two may be removed in total.
            amount.fill('3')
            assert amount.get_attribute('aria-invalid') == 'true'
            assert page.locator(CONFIRM).is_disabled()
            amount.blur()
            check_allocation([0, 0, 0])
            amount.fill('2')
            amount.blur()
            check_allocation([2, 0, 0])
            assert not page.locator(f'{ROW} .board-counter-plus:enabled').count()
            click(f'{ROW} .board-counter-minus')
            check_allocation([1, 0, 0])
            click(f'{ROW} .board-counter-minus')
        for code in [EXEMPLAR, DEFENDER if touch else CITADEL]:
            click(f'{ZONE}.board-decision-target:has(.card-entity[data-id="{code}"])')
            check_allocation([1, 0, 0] if code == EXEMPLAR else payment)
        assert not page.locator(f'{ROW} .board-counter-plus:enabled').count()
        check_counters(capture('allocated'), [4, 1, 1])
        if case.get('resumeRequested'):
            from board_resume_check import capture_confirmation, resume_confirmation
            capture_confirmation(page,22)
        click(CONFIRM)
        if case.get('resumeRequested'):
            resume_confirmation(page,click,case,'SELECT_COUNTER')

    def sequential():
        # Explicit opt-in for the former sequential interface. Never silently
        # fall back to it if the new board controls regress.
        for name, value in zip(NAMES, payment):
            ui.wait_until(page, "name=>document.querySelector('#board-decision-prompt').innerText.includes(name)", name)
            assert page.locator('#btn-end-turn').is_disabled()
            case['trace'].append({'source': name, 'value': value})
            click(f'{DOCK} button:text-is("{value}")')

    page.locator('input[name="game-mode"][value="strict"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    assert page.locator('input[name="game-mode"][value="strict"]').is_checked()
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page, case['trace'], touch)
    assert Counter(page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')) == Counter(OPENING)
    play(EXEMPLAR, 'monster')
    play(CITADEL, 'field')
    play(DOUBLE, 'spell')
    play(DEFENDER, 'monster')
    ready = capture('ready')
    assert ready['hand'] == ready['gy'] == 1 and ready['deck'] == 35
    assert [entry['id'] for entry in ready['field']] == SOURCES
    if not baseline:
        check_counters(ready, [4, 1, 1])
        if not touch:
            inspect_exemplar(4)

    play(DARK_HOLE, 'spell')
    board.wait_dock(page, 'ACTIVER OU CONFIRMER ?')
    assert NAMES[1] in page.locator(DOCK).inner_text()
    source = f'{ZONE}[data-board-response="OUI"]'
    if not baseline:
        assert page.locator('[data-board-response]').count() == 1
        assert page.locator(source + ' .card-entity').get_attribute('data-id') == DEFENDER
        click(f'{ZONE}:has(.card-entity[data-id="{EXEMPLAR}"])')
        assert page.locator('.board-effect-decline').is_visible()
        assert page.locator('.board-effect-accept').is_visible()
        page.keyboard.press('Escape')
        assert page.locator(source).is_visible()
        capture('replacement')
    if decline:
        click(f'{DOCK} button:text-is("NON")')
    else:
        click(f'{DOCK} button:text-is("OUI")' if baseline else source)
        board.wait_dock(page, 'RETIRER LES COMPTEURS' if baseline else 'RETIRER LES COMPTEURS MAGIE')
        before = capture('choose')
        payment = case['payment'] = [1, 1, 0] if touch else [1, 0, 1]
        if baseline:
            sequential()
        else:
            assert [entry['id'] for entry in before['field'] if entry['target']] == SOURCES
            check_counters(before, [4, 1, 1])
            distribute()

    page.locator(DOCK).wait_for(state='hidden')
    board.settle(page, case['trace'], touch)
    final = capture('destroyed' if decline else 'protected')
    assert [entry['id'] for entry in final['field']] == ([CITADEL] if decline else SOURCES)
    assert final['gy'] == (4 if decline else 2) and final['hand'] == 0 and final['deck'] == 35
    assert page.locator('#btn-end-turn').is_enabled()
    assert not page.locator('.board-decision-target').count()
    assert not page.locator('[data-board-response]').count()
    assert not page.locator('.card-zone[data-decision-order]').count()
    if not baseline and decline:
        # The Citadel inherits all five counters from the destroyed monsters,
        # plus its existing one and another for Dark Hole.
        check_counters(final, [7], [CITADEL])
    elif not baseline:
        # Both Spellcasters survived. Exemplar and Citadel receive another
        # two and one counters, respectively, for Dark Hole.
        check_counters(final, [5, 0, 2] if touch else [5, 1, 1])
        if not touch:
            inspect_exemplar(5)
    assert not case['errors'], case['errors']
    case['passed'] = True


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, action='append')
    parser.add_argument('--resume', action='store_true', help='Reload a pending counter allocation')
    parser.add_argument('--baseline', action='store_true', help='Check the previous sequential interface instead')
    parser.add_argument('--decline', action='store_true', help='Decline protection and verify counter transfer')
    parser.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('chromium-browser'))
    args = parser.parse_args()
    output = args.output or Path(tempfile.mkdtemp(prefix='board-counters-'))
    output.mkdir(parents=True, exist_ok=True)
    report = {'ok': False, 'baseline': args.baseline, 'decline': args.decline,
              'assets': piles.fingerprints(args.dist), 'cases': []}
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=args.chromium, headless=True)
                for width in args.width or [1366, 390]:
                    height = 844 if width < 600 else 900
                    case = {'width': width, 'height': height, 'errors': [], 'trace': [], 'stages': []}
                    if args.resume: case['resumeRequested'] = True
                    report['cases'].append(case)
                    context = browser.new_context(viewport={'width': width, 'height': height},
                                                  is_mobile=width < 600, has_touch=width < 600, reduced_motion='reduce')
                    page = context.new_page()
                    try:
                        run(page, url, output, case, args.baseline, args.decline)
                    except Exception as error:
                        case['failure'] = repr(error)
                        page.screenshot(path=str(output / f'{width}-failure.png'), animations='disabled')
                        raise
                    finally:
                        context.close()
                browser.close()
            assert report['assets'] == piles.fingerprints(args.dist)
            report['ok'] = True
        finally:
            server.shutdown()
            path = output / 'report.json'
            path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            print(path)


if __name__ == '__main__':
    main()
