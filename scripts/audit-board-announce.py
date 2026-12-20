#!/usr/bin/env python3
"""Announce a card, attribute, type and number in TCG Advanced and free play.

The only fixtures are a registered Deck and the shared deterministic shuffle.
No engine calls, generated answers or inspection of an opponent's hand or Deck.
Run with Python Playwright and Chromium, after building the client.
  python scripts/audit-board-announce.py --dist dist --output /tmp/announcements
  python scripts/audit-board-announce.py --dist /tmp/previous-build --baseline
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
CROSSOUT, ABYSSAL, STAR, MAGICIAN, PROHIBITION = '65681983', '89801755', '67196946', '46986414', '43711255'
BLUE, DARK_HOLE, LEGENDARY_OCEAN, UMI = '89631139', '53129443', '295517', '22702055'
OPENING = [CROSSOUT, ABYSSAL, STAR, MAGICIAN, PROHIBITION]
DOCK = '#board-decision-prompt'
MODAL = '#decision-modal'
OPTION = f'{DOCK} .board-announce-option'
SEARCH = f'{DOCK} .board-announce-search'
CONFIRM = f'{DOCK} .board-decision-confirm'
ZONE = '.card-zone[data-side="player"]'
CARD = 'ANNONCER UNE CARTE'


def fixture(opening=OPENING):
    draft = piles.fixture(False)
    # Positions drawn by the shared deterministic shuffle. Main/Extra/Side
    # legality is also checked by the production TCG Advanced validator.
    for index, code in zip([11, 14, 18, 4, 25], opening):
        draft['main'][index] = code
    # A second Prohibition remains in the Main Deck and can be named
    # directly from the hand. The only Magician is still in that hand.
    draft['main'][0] = PROHIBITION
    assert len(draft['main']) == 40
    assert max(Counter(draft['main']).values()) <= 3
    return draft


def run(page, url, out, case, baseline):
    # Crossout Designator is forbidden in the October 2026 TCG format.
    # Only use it in free play and exercise the new TCG format separately.
    strict = case['mode'] == 'strict'
    opening = [BLUE, *OPENING[1:]] if strict else OPENING
    touch = case['width'] < 600
    page.set_default_timeout(35000)
    page.on('pageerror', lambda error: case['errors'].append(str(error)))
    page.on('requestfailed', lambda r: case['errors'].append(urlsplit(r.url).path)
            if '/native/' in r.url else None)
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(fixture(opening)))});")
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def facts():
        return page.evaluate("""() => {
            const visibleText = sel => {
                const el = document.querySelector(sel);
                return el?.checkVisibility() ? el.innerText.slice(0, 300) : '';
            };
            return {
                dock: visibleText('#board-decision-prompt'), modal: visibleText('#decision-modal'),
                lp: Number(visibleText('#player-lp')), hand: document.querySelectorAll('#player-hand .card-entity').length,
                deck: Number(visibleText('#player-deck-count')), gy: Number(visibleText('#player-gy-count')),
                banished: Number(visibleText('#player-banished-count')), oppGy: Number(visibleText('#opponent-gy-count')),
                messages:[...document.querySelectorAll('#log-content .log-entry')].slice(-4).map(e=>e.textContent),
                ownField: [...document.querySelectorAll('.card-zone[data-side=player] .card-entity')].map(e=>e.dataset.id)
            };
        }""")

    def capture(stage, pending=False):
        state = facts()
        state.update(stage=stage, concealment=ui.verify_concealment(page))
        case['stages'].append(state)
        if not baseline:
            assert not state['modal'], state
            if pending:
                assert page.locator(CONFIRM).is_disabled()
            elif stage != 'resolved':
                assert page.locator(CONFIRM).is_enabled()
                assert page.locator('#btn-end-turn').is_disabled()
                assert page.locator('#btn-next-phase').is_disabled()
                assert page.locator(f'{OPTION}[aria-pressed="true"]').count() == 1
                # Playwright can scroll a covered or clipped control into
                # view on click. Check that confirmation is already reachable.
                reachable = page.locator(CONFIRM).evaluate("""button=>{
                    const r = button.getBoundingClientRect();
                    return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth
                        && button.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2));
                }""")
                assert reachable, stage
        assert not page.evaluate('document.body.scrollWidth > innerWidth')
        page.screenshot(path=str(out / f"{stage}-{case['width']}.png"), animations='disabled')
        return state

    def settle():
        board.settle(page, case['trace'], touch)

    def play(code, zone='spell'):
        hand = f'#player-hand .card-entity[data-id="{code}"]'
        click(hand)
        destination = f'{ZONE}[data-zone-type="{zone}"]'
        click(destination + '.active-zone')
        click('#btn-action-faceup')
        page.locator('#action-modal').wait_for(state='hidden')
        ui.wait_until(page, """sel => !document.querySelector(sel)
            || document.querySelector('#board-decision-prompt').checkVisibility()
            || document.querySelector('#decision-modal').checkVisibility()""", hand)
        if board.dock_title(page) == 'CHOISIR LA ZONE':
            click(destination + '.board-decision-target')
            click(CONFIRM)
        page.locator(hand).wait_for(state='detached')

    def wait_for(title):
        if baseline and title != 'ANNONCER UN NOMBRE':
            page.locator(MODAL).wait_for(state='visible')
            assert page.locator('#decision-modal-title').inner_text() == title
        else:
            board.wait_dock(page, title)
            assert not page.locator(MODAL).is_visible()
            if not baseline:
                assert page.locator(CONFIRM).is_disabled()
                assert not page.locator(f'{OPTION}[aria-pressed="true"]').count()
        assert page.locator('#btn-end-turn').is_disabled()
        assert page.locator('#btn-next-phase').is_disabled()

    def announce_card(code, restricted):
        wait_for(CARD)
        search = page.locator('#decision-options input[type=search]' if baseline else SEARCH)
        choices = '#decision-options .decision-choice-list button' if baseline else OPTION
        stage = 'deck-name' if restricted else 'catalogue-name'
        if restricted:
            # Crossout offers distinct names still in the registered Main
            # Deck. The hand contains a Magician but the Deck does not.
            available = set(Counter(fixture()['main']) - Counter(OPENING))
            # A Legendary Ocean is always treated as Umi. Crossout offers
            # only its effective name, even when searching for the alias.
            available.remove(LEGENDARY_OCEAN)
            available.add(UMI)
            assert len(available) == 16
            if not baseline:
                listed = page.locator(OPTION).evaluate_all('els=>els.map(el=>String(Number(el.dataset.code)))')
                assert Counter(listed) == Counter(available), listed
                capture('restricted', pending=True)
                hand_target = f'#player-hand .board-decision-target[data-id="{PROHIBITION}"]'
                assert page.locator('#player-hand .board-decision-target').count() == 1
                toggle = f'{DOCK} .board-announce-toggle'
                click(toggle)
                assert not search.is_visible()
                click(hand_target)
                assert search.input_value() == PROHIBITION
                assert page.locator(hand_target).get_attribute('aria-pressed') == 'true'
                capture('hand-name', pending=False)
                click(toggle)
                assert search.input_value() == PROHIBITION and search.is_visible()
                assert page.locator(CONFIRM).is_enabled()
                search.fill('CID 4041')
                assert not page.locator(OPTION).count()
                assert page.locator(hand_target).get_attribute('aria-pressed') == 'false'
                assert page.locator(CONFIRM).is_disabled()
                for query in ['CID 5387', 'SD4-FR020']:
                    search.fill(query)
                    assert page.locator(OPTION).get_attribute('data-code') == UMI
                for query in ['CID 4007', 'LDD-F001', '青眼の白龍', 'ブルーアイズ・ホワイト・ドラゴン']:
                    search.fill(query)
                    assert page.locator(OPTION).get_attribute('data-code') == BLUE
                search.fill('a legendary ocean')
                assert page.locator(OPTION).count() == 1
                assert page.locator(OPTION).get_attribute('data-code') == UMI
                search.fill(LEGENDARY_OCEAN.zfill(8))
                assert page.locator(OPTION).get_attribute('data-code') == UMI
            search.fill(MAGICIAN)
            assert not page.locator(choices).count()
            search.fill('blue-eyes white dragon')
            assert page.locator(choices).count() == 1
            if not baseline:
                search.fill('dragon blanc aux yeux bleus')
                assert page.locator(f'{OPTION}[data-code="{BLUE}"]').count() == 1
                # Editing the search after choosing a name must disarm it.
                click(f'{OPTION}[data-code="{BLUE}"]')
                assert page.locator(CONFIRM).is_enabled()
                search.fill(MAGICIAN)
                assert page.locator(CONFIRM).is_disabled() and not page.locator(OPTION).count()
                search.fill('dragon blanc aux yeux bleus')
        elif not baseline:
            # A second, unrestricted declaration must not inherit the first
            # search. Dark Hole is absent from this custom Deck.
            assert not search.input_value()
            assert DARK_HOLE not in fixture()['main']

            def codes():
                return page.locator(OPTION).evaluate_all('els=>els.map(el=>el.dataset.code)')

            first = codes()
            click(f'{DOCK} .board-announce-next')
            second = codes()
            assert first and second and not set(first).intersection(second)
            capture('catalogue-page-2', pending=True)
            click(f'{DOCK} .board-announce-previous')
            assert codes() == first
            case['trace'].append({'pageSizes': [len(first), len(second)]})
            if strict:
                target = f'#player-hand .board-decision-target[data-id="{BLUE}"]'
                toggle = f'{DOCK} .board-announce-toggle'
                click(toggle)
                click(target)
                assert search.input_value() == BLUE
                assert page.locator(target).get_attribute('aria-pressed') == 'true'
                capture('hand-name')
                click(toggle)
                assert search.is_visible()
            monster = f'{ZONE}[data-zone-type="monster"].board-decision-target:has(.card-entity[data-id="{MAGICIAN}"])'
            click(monster)
            assert search.input_value() == MAGICIAN
            assert page.locator(monster).get_attribute('aria-pressed') == 'true'
            capture('field-name')
            click(monster)
            assert page.locator(CONFIRM).is_disabled()
            assert page.locator(monster).get_attribute('aria-pressed') == 'false'
            # A Legendary Ocean is always treated as Umi. Searching for
            # the printed name must lead to the legal announcement code.
            search.fill('a legendary ocean')
            assert codes() == [UMI], codes()
            search.fill(LEGENDARY_OCEAN.zfill(8))
            assert codes() == [UMI], codes()
            for number in ['10000110', '10000120'] + (['00064865'] if strict else []):
                search.fill(number)
                assert not codes(), (number, codes())
            for number in ['55144522', '88264978']:
                search.fill(number)
                assert codes() == [number], (number, codes())
            for title, top in [('Umi', UMI), ('7', '67048711'), ('Dragon blanc aux yeux bleus', BLUE)]:
                search.fill(title)
                assert codes()[0] == top and page.locator(CONFIRM).is_disabled(), (title, codes())
            for edition in ('BLAR-FR10K', 'blaren10k'):
                search.fill(edition)
                assert codes() == ['10000'], (edition, codes())
            for printed, effective in [('59128241', '41463181'), ('19832229', '1295111')]:
                search.fill(printed)
                assert codes() == ([] if strict else [effective]), (printed, codes())
            case['trace'].append({'exactNames': 3, 'editions': 2, 'filteredAliases': 2})
            search.fill('いだいなるせんしタイラー')
            assert codes() == ['68811206']
            search.fill('PID 3301001')
            assert codes()
            search.fill('PID 99999999')
            assert not codes()
            search.fill('dark hole')
            assert page.locator(f'{OPTION}[data-code="{code}"]').count() == 1
        if not baseline:
            assert page.locator(CONFIRM).is_disabled()
        if not restricted or not touch:
            search.fill(code)
        assert page.locator(choices).count() == 1
        if baseline:
            capture(stage)
            click(choices)
        else:
            selected = f'{OPTION}[data-code="{code}"]'
            click(selected)
            assert page.locator(selected).get_attribute('aria-pressed') == 'true'
            if restricted:
                # Neither presentation may consume the answer on its own.
                query = search.input_value()
                click(f'{DOCK} .board-decision-fallback')
                page.locator(MODAL).wait_for(state='visible')
                assert not page.locator(DOCK).is_visible()
                assert page.locator(f'{MODAL} .board-announce-search').input_value() == query
                assert page.locator(f'{MODAL} .board-announce-option[aria-pressed=true]').get_attribute('data-code') == code
                assert page.locator(f'{MODAL} .board-decision-confirm').is_enabled()
                click('.decision-return-board')
                page.locator(MODAL).wait_for(state='hidden')
                board.wait_dock(page, CARD)
                assert search.input_value() == query
                assert page.locator(selected).get_attribute('aria-pressed') == 'true'
                before = facts()
                assert before['deck'] == 35 and before['banished'] == before['gy'] == 0
                case['trace'].append({'roundTrip': code})
            capture(stage)
            click(CONFIRM)

    def announce_value(title, label, stage):
        wait_for(title)
        if not baseline:
            labels = page.locator(OPTION).all_text_contents()
            if stage == 'number':
                assert labels == [str(v) for v in range(500, 3501 if strict else 3001, 500)], labels
            if stage == 'attribute':
                assert len(labels) == 7 and 'DIVIN' in labels
            if stage == 'type':
                assert 'Dragon' in labels and 'Illusion' in labels
        if baseline and stage == 'number':
            capture(stage)
            click(f'{DOCK} button:text-is("{label}")')
        elif baseline:
            click(f'#decision-options .decision-card-option:text-is("{label}")')
            capture(stage)
            click('#decision-options .decision-confirm-button')
        else:
            selected = f'{OPTION}:text-is("{label}")'
            click(selected)
            assert page.locator(selected).get_attribute('aria-pressed') == 'true'
            capture(stage)
            click(CONFIRM)
        case['trace'].append({'title': title, 'choice': label})

    def public_pile(side, name):
        click(f'#{side}-{name}-zone')
        page.locator('#public-zone-modal').wait_for(state='visible')
        cards = page.locator('#public-zone-list .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')
        click('#btn-close-public-zone')
        page.locator('#public-zone-modal').wait_for(state='hidden')
        return cards

    mode = 'input[name="game-mode"][value="' + case['mode'] + '"]'
    page.locator(mode).check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    assert page.locator(mode).is_checked()
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page, case['trace'], touch)
    assert Counter(page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')) == Counter(opening)
    if not strict:
        # One legal copy to banish. Check the real public pile after resolution.
        play(CROSSOUT)
        announce_card(BLUE, True)
        board.wait_dock(page, 'CHOISIR LES CARTES')
        click('#player-deck-zone.board-decision-target')
        assert page.locator('.board-pile-option').count() == 1
        click('.board-pile-option')
        click(CONFIRM)
        settle()
        case['banished'] = public_pile('player', 'banished')
        assert case['banished'] == [BLUE]

    # The AI chooses its own card. Only inspect it once it is in the GY.
    play(ABYSSAL)
    announce_value('ANNONCER UN ATTRIBUT', 'TÉNÈBRES', 'attribute')
    announce_value('ANNONCER UN TYPE', 'Magicien', 'type')
    settle()
    case['opponentPublicGraveyard'] = public_pile('opponent', 'graveyard')
    assert case['opponentPublicGraveyard'] == [MAGICIAN]
    ui.wait_until(page, "()=>document.querySelector('#player-lp').innerText === '7000'")

    # The third option is 1500 LP, not the literal response index. Level 7
    # becomes Level 4, so Dark Magician can be summoned without a Tribute.
    play(STAR)
    announce_value('ANNONCER UN NOMBRE', '1500', 'number')
    board.wait_dock(page, 'CHOISIR LES CARTES')
    ui.wait_until(page, "()=>document.querySelector('#player-lp').innerText === '5500'")
    assert page.locator('#player-hand .board-decision-target').count() == (2 if strict else 1)
    click(f'#player-hand .board-decision-target[data-id="{MAGICIAN}"]')
    click(CONFIRM)
    settle()
    assert not facts()['ownField']
    play(MAGICIAN, 'monster')
    settle()
    assert facts()['ownField'] == [MAGICIAN]
    play(PROHIBITION)
    announce_card(DARK_HOLE, False)
    settle()
    final = capture('resolved')
    assert final['ownField'] == [MAGICIAN, PROHIBITION] and final['lp'] == 5500
    assert (final['hand'], final['deck'], final['gy'], final['banished']) == (
        (1, 35, 2, 0) if strict else (0, 34, 3, 1))
    assert final['oppGy'] == 1
    assert not final['dock'] and not final['modal'] and page.locator('#btn-end-turn').is_enabled()
    assert not case['errors'], case['errors']
    case['passed'] = True


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--baseline', action='store_true', help='Check the previous interface instead')
    parser.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('chromium-browser'))
    args = parser.parse_args()
    output = args.output or Path(tempfile.mkdtemp(prefix='board-announce-'))
    output.mkdir(parents=True, exist_ok=True)
    report = {'ok': False, 'baseline': args.baseline,
              'assets': piles.fingerprints(args.dist), 'cases': []}
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=args.chromium, headless=True)
                modes = ['native'] if args.baseline else ['strict', 'native']
                for mode, width, height in [(m, w, h) for m in modes for w, h in [(1366, 900), (390, 844), (320, 740)]]:
                    case = {'mode': mode, 'width': width, 'height': height, 'errors': [], 'trace': [], 'stages': []}
                    report['cases'].append(case)
                    context = browser.new_context(viewport={'width': width, 'height': height},
                                                  is_mobile=width < 600, has_touch=width < 600, reduced_motion='reduce')
                    page = context.new_page()
                    try:
                        (output / mode).mkdir(exist_ok=True)
                        run(page, url, output / mode, case, args.baseline)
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
