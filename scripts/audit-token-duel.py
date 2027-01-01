#!/usr/bin/env python3
"""Check four illustrated Sheep Tokens or a text-only Adventurer Token in an Advanced duel."""
import argparse
from collections import Counter
import functools
import hashlib
from http.server import ThreadingHTTPServer
import importlib.util
import json
from pathlib import Path
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('piles', ROOT / 'scripts/audit-board-piles.py')
piles = importlib.util.module_from_spec(spec)
spec.loader.exec_module(piles)
board, ui = piles.board, piles.ui

GOAT, RITE, HOLE = '73915051', '3285551', '53129443'
SHEEP = ['73915052', '73915053', '73915054', '73915055']
OWN = '.player-m-zone .card-entity[data-card-visible="true"]'


def fixture(creator):
    deck = piles.fixture(False)
    for index, code in zip([11, 14, 18, 4, 25], [creator, HOLE, '97590747', '48305365', '48976825']):
        deck['main'][index] = code
    return deck


def check_projection(page, view):
    # The marker follows the chosen slot in screen coordinates. Its adjacent
    # confirmation must leave the hit areas of ALL other choices unobstructed.
    page.wait_for_function('''() => {
        const marker = document.querySelector('.board-zone-marker[data-selected="true"]')
        const action = document.querySelector('.board-direct-confirm')
        if (!marker?.checkVisibility({visibilityProperty:true}) || !action?.checkVisibility({visibilityProperty:true})
            || marker.textContent !== 'M1' || getComputedStyle(marker).pointerEvents !== 'none') return false
        const rect = el => el.getBoundingClientRect()
        const frame = rect(document.querySelector('#parallax-container'))
        const zone = rect(document.querySelector('.player-m-zone.board-decision-selected'))
        const a = rect(action), m = rect(marker)
        const inside = r => r.left >= frame.left && r.right <= frame.right &&
            r.top >= frame.top && r.bottom <= frame.bottom
        const x = r => r.left + r.width/2, y = r => r.top + r.height/2
        const blocked = [...document.querySelectorAll('.board-decision-target, .real-duel-camera-controls, #board-decision-prompt')]
            .map(rect).some(r => a.right > r.left && a.left < r.right && a.bottom > r.top && a.top < r.bottom)
        return a.height >= 44 && inside(a) && inside(m) && !blocked &&
          Math.abs(x(m)-x(zone)) <= 1 && Math.abs(y(m)-y(zone)) <= 1 &&
          document.elementFromPoint(x(a),y(a)) === action
    }''', timeout=15000)
    state = page.evaluate('''() => {
        const mode = document.querySelector('#btn-toggle-view').dataset.viewMode
        const preset = document.querySelector('.real-duel-camera-controls')?.dataset.cameraPreset
        const action = document.querySelector('.board-direct-confirm').getBoundingClientRect()
        const marker = document.querySelector('.board-zone-marker[data-selected="true"]').getBoundingClientRect()
        return {mode, preset:mode === 'real' ? preset : null,
          marker:[marker.x, marker.y, marker.width, marker.height].map(Math.round),
          button:[action.x, action.y, action.width, action.height].map(Math.round)}
    }''')
    view.setdefault('projectionChecks', []).append(state)


def camera_tour(page, view):
    for mode in ('arena', 'real', 'compact'):
        board.click(page, '.board-chain-view' if view['touch'] else '#btn-toggle-view', view['touch'])
        ui.wait_until(page, '''mode => {
          const toggle = document.querySelector('#btn-toggle-view')
          return toggle.dataset.viewMode === mode && toggle.getAttribute('aria-busy') !== 'true'
        }''', mode, timeout=60)
        page.wait_for_function('''() => !document.querySelector('#duel-board')
            .getAnimations({subtree:true}).some(a => a.transitionProperty === 'height' && a.playState === 'running')''')
        if mode == 'real':
            for preset in ('player', 'diagonal-left', 'diagonal-right', 'console', 'overview'):
                board.click(page, f'.real-duel-camera-button[data-camera-preset="{preset}"]', view['touch'])
                ui.wait_until(page, '''p => document.querySelector('.real-duel-camera-controls')
                    .dataset.cameraPreset === p''', preset)
                check_projection(page, view)
        else:
            check_projection(page, view)


def run(page, url, out, view):
    sheep = view['scenario'] == 'sheep'
    creator, tokens, name, english, points, level = (
        (GOAT, SHEEP, 'Jeton Mouton', 'Sheep Token', '0', 1) if sheep else
        (RITE, ['3285552'], 'Jeton Aventurier', 'Adventurer Token', '2000', 4))
    deck, touch = fixture(creator), view['touch']
    view.update(stages=[], errors=[], trace=[], requests=[])
    page.on('pageerror', lambda e: view['errors'].append(str(e)[:500]))
    page.on('response', lambda r: view['errors'].append(r.url) if r.status >= 400 else None)
    page.on('request', lambda r: view['requests'].append(urlsplit(r.url).path)
            if r.resource_type == 'image' else None)
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(deck))});")
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def settle():
        board.settle(page, view['trace'], touch)

    def play(code):
        hand = f'#player-hand .card-entity[data-id="{code}"]'
        click(hand)
        click('.player-s-zone.active-zone')
        click('#btn-action-faceup')
        page.locator('#action-modal').wait_for(state='hidden')
        ui.wait_until(page, """sel => !document.querySelector(sel)
            || document.querySelector('#board-decision-prompt').checkVisibility()""", hand)
        if board.dock_title(page) == 'CHOISIR LA ZONE' and page.locator('.player-s-zone.board-decision-target').count():
            click('.player-s-zone.board-decision-target')
            click('.board-decision-confirm')
        if code == creator:
            view['placements'] = []
            for loc in ((0, 2, 4, 1) if sheep else (0,)):
                ui.wait_until(page, '''()=>document.querySelector('.player-m-zone.board-decision-target')
                    || document.querySelector('#board-decision-prompt')?.checkVisibility()''')
                if board.dock_title(page) == 'RÉPONDRE À LA CHAÎNE':
                    click('#board-decision-prompt button:has-text("PASSER LA PRIORITÉ")')
                board.wait_dock(page, 'CHOISIR LA ZONE')
                zone = f'.player-m-zone[data-index="{loc}"].board-decision-target'
                page.wait_for_selector(zone)
                slots = page.locator('.board-placement-slot')
                available = [str(n + 1) for n in range(5) if n not in view['placements']]
                assert slots.all_text_contents() == available
                assert slots.evaluate_all("nodes => nodes.every(n => n.getBoundingClientRect().height >= 44)")
                assert page.locator('.board-decision-confirm').is_disabled()
                slot = f'.board-placement-slot[aria-label="Votre Zone Monstre {loc+1}"]'
                if loc == 0:
                    board.capture(page, out, 'placement', view)
                    if not touch:
                        slots.first.focus()
                        page.keyboard.press('End')
                        assert slots.last.evaluate('el => document.activeElement === el')
                        assert page.locator('.board-decision-confirm').is_disabled()
                        page.keyboard.press('Enter')
                    else:
                        click('.board-placement-slot[aria-label="Votre Zone Monstre 5"]')
                    assert page.locator('.player-m-zone[data-index="4"].board-decision-selected').count() == 1
                    click(zone)
                    assert slots.last.get_attribute('aria-pressed') == 'false'
                    assert page.locator(slot).get_attribute('aria-pressed') == 'true'
                    view['switchedZone'] = [5, 1]
                else:
                    click(slot)
                assert page.locator(zone).get_attribute('aria-pressed') == 'true'
                assert page.locator('.board-placement-slot[aria-pressed="true"]').count() == 1
                if loc in (0, 4):
                    board.capture(page, out, f'zone-{loc+1}', view)
                if loc == 0:
                    check_projection(page, view)
                    if view.get('cameraTour'):
                        camera_tour(page, view)
                    click('.board-direct-confirm')
                else:
                    click('.board-decision-confirm')
                view['placements'].append(loc)
                ui.wait_until(page, 's => !document.querySelector(s)', zone)
            if not sheep:
                board.wait_dock(page, 'CHOISIR LA POSITION')
                click('.board-decision-option[data-stance="1"]')
        settle()

    page.locator('input[name="game-mode"][value="strict"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    settle()
    ids = page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')
    assert Counter(ids) == Counter(deck['main'][i] for i in (11, 14, 18, 4, 25)), ids
    view['opening'] = ids
    play(creator)
    ui.wait_until(page, '([sel,n]) => document.querySelectorAll(sel).length === n', [OWN, len(tokens)])
    assert not page.locator('.board-selection-guide').count()
    journal = page.locator('#log-content').text_content()
    view['announcedTokens'] = journal.count('Vous invoquez ' + name)
    assert view['announcedTokens'] == len(tokens) and english not in journal, journal
    cards = page.locator(OWN).evaluate_all("""async nodes => Promise.all(nodes.map(async card => {
        const zone = card.closest('.player-m-zone')
        const image = zone.querySelector('img.holo-sprite')
        if (image) await image.decode()
        return {
            id:card.dataset.id, uid:card.dataset.uid, label:card.getAttribute('aria-label'),
            zone:Number(zone.dataset.index), zoneLabel:zone.getAttribute('aria-label'),
            defense:zone.classList.contains('defense-position'),
            title:card.querySelector('.card-print-title').textContent,
            atk:card.querySelector('.card-print-attack').textContent,
            def:card.querySelector('.card-print-defense').textContent,
            face:card.querySelector('.card-print-token[data-token-face="illustration"]')?.style.backgroundImage || null,
            publicName:zone.querySelector('.holo-stat-name').textContent,
            publicAtk:zone.querySelector('.atk .holo-value').textContent,
            publicDef:zone.querySelector('.def .holo-value').textContent,
            visual:zone.querySelector('.monster-hologram-entity').dataset.visual,
            projectedPath:image ? new URL(image.currentSrc).pathname : null, pixels:image?.naturalWidth || 0
        }
    }))""")
    view['cards'] = cards
    assert {row['id'] for row in cards} == set(tokens)
    assert len({row['uid'] for row in cards if row['uid']}) == len(tokens)
    assert {row['zone'] for row in cards} == set(view['placements'])
    assert page.locator('#player-gy-count').text_content() == '1'
    for card in cards:
        code = card['id']
        ref = f'/tokens/reference/{code}.jpg'
        assert card['defense'] == sheep
        if sheep:
            assert card['visual'] == 'reference' and card['pixels'] == 624
            assert card['projectedPath'] == ref and card['face'] == f'url("{ref}")', card
        else:
            assert card['visual'] == 'stats' and not card['face'] and not card['projectedPath'], card
        assert card['atk'] == f'ATK {points}' and card['def'] == f'DEF {points}'
        assert card['publicAtk'] == card['publicDef'] == points
        node = page.locator(f'{OWN}[data-id="{code}"]')
        node.focus()
        assert node.evaluate('e => e === document.activeElement')
        scan = f'/tokens/cards/{code}.jpg'
        ui.wait_until(page, """original => document.querySelector(
            '#inspector-display .inspector-token-name[lang=en]')?.textContent === original""",
            f'{english} · {code}')
        inspected = page.locator('#inspector-display').evaluate("""async panel => {
            const img = panel.querySelector('.inspector-image-wrapper img')
            if (img) await img.decode()
            const text = sel => panel.querySelector(sel)?.textContent.trim()
            return {title:text('.inspector-title'), original:text('.inspector-token-name[lang=en]'),
                    alt:img?.alt, scan:img ? new URL(img.currentSrc).pathname : null,
                    pixels:img?.naturalWidth || 0, atk:text('.inspector-stat-atk'),
                    def:text('.inspector-stat-def'), level:text('.inspector-stat-lvl')}
        }""")
        card['inspector'] = inspected
        assert inspected['atk'] == f'ATK {points}' and inspected['def'] == f'DEF {points}'
        assert inspected['level'] == '★' * level
        assert card['label'] == card['title'] == card['publicName'] == name, card
        assert name in card['zoneLabel'] and inspected['title'] == name
        if sheep:
            assert inspected['scan'] == scan and inspected['pixels'] == 813 and inspected['alt'] == name
        else:
            assert inspected['scan'] is None
            # The creator may be pictured in the player's hand but never on the Token.
            for host in ('.player-m-zone:has(.card-entity)', '#inspector-display .inspector-image-wrapper'):
                assert not page.locator(host + ' img').count()
                assert page.locator(host + ' .card-print-title').text_content() == name
                assert page.locator(host + ' .card-print-gem').get_attribute('data-reference') == code
                assert not page.locator(host).evaluate("""el => [el, ...el.querySelectorAll('*')]
                    .some(node => getComputedStyle(node).backgroundImage.includes('url('))""")
    board.capture(page, out, view['scenario'], view)
    assert not page.locator('.card-print-portrait, .card-print-sigil').count()
    play(HOLE)
    ui.wait_until(page, 'sel=>!document.querySelector(sel)', OWN)
    assert not page.locator('.player-m-zone .monster-hologram-entity').count()
    assert page.locator('#player-gy-count').text_content() == '2'
    assert page.locator('#player-banished-count').text_content() == '0'
    board.capture(page, out, 'cleared', view)
    click('#player-graveyard-zone')
    page.locator('#public-zone-modal').wait_for(state='visible')
    view['graveyard'] = page.locator('#public-zone-list .card-entity').evaluate_all(
        'cards => cards.map(c => c.dataset.id)')
    assert sorted(view['graveyard']) == sorted([creator, HOLE]), view['graveyard']
    click('#btn-close-public-zone')
    click('#btn-duel-recap')
    click('#duel-recap [data-filter="zone"]')
    rows = page.locator('#duel-recap .duel-recap-list li').all_inner_texts()
    view['tokenHistory'] = [row for row in rows if name in row]
    for event in ('Jeton invoqué', 'Jeton détruit'):
        entries = [row for row in view['tokenHistory'] if event in row]
        assert len(entries) == len(tokens) == len(set(entries)), (event, rows)
    assert not any(english in row for row in rows)
    board.capture(page, out, 'token-history', view)
    tab = '#duel-recap [data-filter="token"]'
    assert page.locator(tab).text_content() == f'Jetons · {2 * len(tokens)}'
    click(tab)
    assert page.locator(tab).get_attribute('aria-pressed') == 'true'
    view['tokenFilter'] = page.locator('#duel-recap .duel-recap-list li').all_inner_texts()
    assert view['tokenFilter'] == view['tokenHistory']
    side = page.get_by_role('combobox', name='Joueur concerné')
    turn = page.get_by_role('combobox', name='Tour du duel')
    controls = page.locator('#duel-recap .duel-recap-filters')
    entries = page.locator('#duel-recap .duel-recap-list li')
    turn.select_option('1', timeout=3000)
    side.select_option('player')
    view['tokenPlayerTurn1'] = entries.all_inner_texts()
    assert view['tokenPlayerTurn1'] == view['tokenHistory']
    assert controls.evaluate('el=>el.scrollWidth <= el.clientWidth')
    assert controls.locator('select, button').evaluate_all(
        'nodes=>nodes.every(el=>el.getBoundingClientRect().height >= 44)')
    board.capture(page, out, 'token-filter', view)
    side.select_option('opponent')
    assert entries.count() == 1 and 'Aucun résultat' in entries.first.inner_text()
    assert page.locator(tab).text_content() == 'Jetons · 0'
    assert controls.get_by_role('status').text_content() == '0 entrées'
    click('#duel-recap .duel-recap-clear')
    assert side.input_value() == turn.input_value() == ''
    all_tab = page.locator('#duel-recap [data-filter="all"]')
    assert all_tab.get_attribute('aria-pressed') == 'true'
    if not touch:
        all_tab.press('End')
        assert page.locator(tab).evaluate('el => document.activeElement === el')
        assert entries.all_inner_texts() == view['tokenHistory']
        page.keyboard.press('ArrowLeft')
        assert page.locator('#duel-recap [data-filter="zone"]').get_attribute('aria-pressed') == 'true'
    click('#duel-recap [data-filter="zone"]')
    assert page.locator('#duel-recap .duel-recap-list li').all_inner_texts() == rows
    click('#duel-recap .duel-recap-close')
    required = {f'/tokens/{kind}/{code}.jpg' for code in tokens for kind in ('cards', 'reference')}
    requested = set(view['requests'])
    assert (required <= requested) if sheep else required.isdisjoint(requested)
    assert not any(path.startswith(('/tokens/portraits/', '/portraits/', '/sigils/'))
                   or path == '/custom-card-back.png' for path in requested)
    assert not any(stage['bodyOverflow'] for stage in view['stages'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path, default=ROOT.parent / 'token-duel')
    parser.add_argument('--width', type=int, action='append')
    parser.add_argument('--scenario', choices=('sheep', 'adventurer'), default='sheep')
    parser.add_argument('--camera-tour', action='store_true', help='Check a live placement through all five 3D cameras.')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'assets': piles.fingerprints(args.dist), 'viewports': []}
    for code in (SHEEP if args.scenario == 'sheep' else []):
        for folder in ('cards', 'reference'):
            filename = f'tokens/{folder}/{code}.jpg'
            data = (args.dist / filename).read_bytes()
            assert data == (ROOT / 'public' / filename).read_bytes()
            report['assets'][filename] = hashlib.sha256(data).hexdigest()
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                    args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for width in args.width or [1440, 390, 320]:
                height, touch = (844, True) if width < 500 else (1000, False)
                view = {'width': width, 'height': height, 'touch': touch, 'scenario': args.scenario, 'cameraTour': args.camera_tour}
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion='reduce')
                page = context.new_page()
                page.set_default_timeout(30000)
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', args.output, view)
                    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == fixture(GOAT if args.scenario == 'sheep' else RITE)
                    view['cspViolations'] = page.evaluate('window.__auditCspViolations||[]')
                    assert not view['errors'] and not view['cspViolations']
                    print('Verified', width, flush=True)
                except Exception as error:
                    page.screenshot(path=str(args.output / f'failure-{width}.png'), animations='disabled')
                    view['failureState'] = board.facts(page)
                    view['failure'] = str(error)[:1000]
                    raise
                finally:
                    context.close()
            report['ok'] = True
        finally:
            browser.close()
            server.shutdown()
            (args.output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
