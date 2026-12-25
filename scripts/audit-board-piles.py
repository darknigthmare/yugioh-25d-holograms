#!/usr/bin/env python3
"""Exercise all four piles in a compiled TCG Advanced duel, using real controls.

Build first. Only a legal local deck and the shared deterministic shuffle enter
the isolated browser. No application hook, engine input or private opponent data.
"""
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
spec = importlib.util.spec_from_file_location('board', ROOT / 'scripts/audit-board-gameplay-2026-10-15.py')
board = importlib.util.module_from_spec(spec)
spec.loader.exec_module(board)
ui = board.ui
OPENING = ['97590747', '81439173', '83764718', '75500286', '48976825']
THUNDER_DRAGON = '31786629'


def fixture(multiple):
    # Pin the legal deck independently of new cards entering the catalogue.
    # The shared shuffle draws indices 11, 14, 18, 4 and 25. Blue-Eyes is
    # searchable and Link Spider can be summoned with one Normal Monster.
    main = """
        13039848 269012 13039848 269012 75500286 269012 14898066 269510 14898066 269510
        89631139 97590747 15025844 295517 81439173 295517 15025844 295517 83764718 575512
        20721928 575512 20721928 575512 23115241 48976825 23115241 675319 23115241 675319
        32452818 712559 32452818 712559 32452818 712559 39552864 885016 39552864 885016
    """.split()
    if multiple:
        # The discarded copy can fetch one or both remaining copies.
        main[24:27] = [THUNDER_DRAGON] * 3
    assert len(main) == 40 and max(Counter(main).values()) <= 3
    return {'main': main, 'extra': ['98978921', '23995346'], 'side': []}


def fingerprints(dist):
    files = [dist / file for file in ('index.html', 'native/ocgcore.sync.wasm',
                                      'native/card-data.json', 'native/scripts.json')]
    files.extend(sorted((dist / 'assets').glob('*.js')))
    files.extend(sorted((dist / 'assets').glob('*.css')))
    return {str(file.relative_to(dist)): hashlib.sha256(file.read_bytes()).hexdigest() for file in files}


def check_geometry(page, out, view):
    """Sweep the real mouse parallax across each non-panning board size."""
    page.emulate_media(reduced_motion='no-preference')
    looks = view['geometry'] = []
    for mode in ('compact', 'arena'):
        if mode == 'arena':
            board.click(page, '#btn-toggle-view')
            page.locator('#duel-board.arena-mode').wait_for()
            page.wait_for_timeout(850)  # 600 ms arena expansion
        for width, height in ((1920, 1080), (1440, 1000), (1366, 768), (1280, 800),
                              (1100, 720), (1051, 900), (1010, 875), (768, 1024), (610, 830)):
            page.set_viewport_size({'width': width, 'height': height})
            field = page.locator('#parallax-container')
            field.scroll_into_view_if_needed()
            page.wait_for_timeout(320)
            rect = field.bounding_box()
            for x, y in ((.5, .5), (.03, .03), (.97, .03), (.03, .97), (.97, .97)):
                page.mouse.move(rect['x'] + x * rect['width'], rect['y'] + y * rect['height'])
                # Rendering load can delay one frame beyond the CSS transition.
                # Wait for the actual requested tilt to settle, without mutating it.
                ui.wait_until(page, """([x, y]) => {
                    const board = document.querySelector('#duel-board');
                    const m = new DOMMatrixReadOnly(getComputedStyle(board).transform);
                    const pitch = Math.atan2(-m.m32, m.m33) * 180 / Math.PI;
                    const roll = Math.atan2(-m.m21, m.m11) * 180 / Math.PI;
                    return Math.abs(roll - (2*x-1)*10) < .1 && Math.abs(pitch - (52-(2*y-1)*8)) < .1;
                }""", [x, y], timeout=10)
                measure = page.evaluate("""() => {
                    const field = document.querySelector('#parallax-container').getBoundingClientRect();
                    const zones = document.querySelectorAll('.card-zone,.deck-zone,.graveyard-zone,.banished-zone,.extra-deck-zone');
                    const clipped = [...zones].filter(e => {
                        const r = e.getBoundingClientRect();
                        return r.left < field.left - .5 || r.right > field.right + .5 ||
                            r.top < field.top - .5 || r.bottom > field.bottom + .5 || !r.width || !r.height;
                    }).map(e => e.id || e.className);
                    // A projected zone can fit yet still be behind an inert
                    // ancestor in Chromium's 3D hit test.
                    const blocked = [...zones].filter(e => {
                        const r = e.getBoundingClientRect();
                        const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
                        return !e.contains(hit);
                    }).map(e => e.id || e.className);
                    return {zoneCount:zones.length, clipped, blocked, overflow:document.body.scrollWidth > innerWidth,
                        transform:getComputedStyle(document.querySelector('#duel-board')).transform};
                }""")
                looks.append(dict(mode=mode, width=width, height=height, x=x, y=y, **measure))
                if x == .5 and width in (1440, 1366, 1100, 768):
                    page.screenshot(path=str(out / f'{mode}-{width}.png'), animations='disabled')
            page.mouse.move(0, 0)
        page.set_viewport_size({'width': view['width'], 'height': view['height']})
        page.wait_for_timeout(500)
    assert len(looks) == 90
    assert all(s['zoneCount'] == 32 and not s['clipped'] and not s['blocked'] and not s['overflow'] for s in looks)
    assert all(len({s['transform'] for s in looks[start:start + 5]}) == 5 for start in range(0, len(looks), 5))


def run(page, url, out, view, geometry=False, multiple=False):
    deck = fixture(multiple)
    touch = view['touch']
    view.update(stages=[], pageErrors=[], nativeFailures=[], trace=[])
    page.on('pageerror', lambda error: view['pageErrors'].append(str(error)[:500]))
    page.on('requestfailed', lambda r: view['nativeFailures'].append(urlsplit(r.url).path)
            if '/native/' in r.url else None)
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(deck))});")
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def settle():
        board.settle(page, view['trace'], touch)

    def capture(stage):
        assert not page.locator('#decision-modal, #public-zone-modal, #extra-deck-modal').filter(visible=True).count()
        assert not page.evaluate('document.body.scrollWidth > innerWidth')
        board.capture(page, out, stage, view)

    def count(pile):
        return int(page.locator(f'#player-{pile}-count').inner_text())

    def activate(code):
        click(f'#player-hand .card-entity[data-id="{code}"]')
        click('.player-s-zone.active-zone')
        click('#btn-action-faceup')
        board.wait_dock(page, 'CHOISIR LES CARTES')
        assert page.locator('#btn-end-turn').is_disabled()
        assert page.locator('.board-decision-confirm').is_disabled()

    def open_pile(name, size, shortcut=False):
        selector = f'#player-{name}-zone.board-decision-target'
        page.locator(selector).wait_for(state='visible')
        click('.board-pile-shortcut' if shortcut else selector)
        page.locator('.board-pile-option').first.wait_for(state='visible', timeout=5000)
        assert page.locator('.board-pile-option').count() == size
        assert page.locator(selector).get_attribute('aria-expanded') == 'true'
        assert not page.locator('#decision-modal, #public-zone-modal, #extra-deck-modal').filter(visible=True).count()

    def choose(label):
        click(f'.board-pile-option[aria-label*="{label}"]')
        assert page.locator('.board-pile-option[aria-pressed="true"]').count() == 1
        assert page.locator('.board-decision-confirm').is_enabled()

    def zone(selector):
        board.wait_dock(page, 'CHOISIR LA ZONE')
        click(f'{selector}.board-decision-target')
        assert page.locator(f'{selector}.board-decision-selected').count() == 1
        click('.board-decision-confirm')

    page.locator('input[name="game-mode"][value="strict"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    assert page.locator('input[name="game-mode"][value="strict"]').is_checked()
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    settle()
    expected = OPENING[:-1] + [THUNDER_DRAGON] if multiple else OPENING
    assert Counter(page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')) == Counter(expected)

    if geometry:
        check_geometry(page, out, view)
        return

    if multiple:
        # Thunder Dragon. Test two different legal selection sizes, a round
        # trip to the optional list, then both copies added to the hand.
        click('#btn-native-actions')
        board.wait_dock(page, 'EFFETS ET INVOCATIONS')
        click(f'#player-hand .card-entity.board-decision-target[data-id="{THUNDER_DRAGON}"]')
        board.wait_dock(page, 'CHOISIR LES CARTES')
        open_pile('deck', 2)
        assert count('gy') == 1 and count('deck') == 35
        assert page.locator('.board-decision-confirm').is_disabled()
        click('.board-pile-option')
        assert page.locator('.board-decision-confirm').is_enabled()
        capture('one')
        click('.board-pile-option[aria-pressed="false"]')
        selected = page.locator('.board-pile-option[aria-pressed="true"]')
        assert selected.count() == 2 and page.locator('.board-decision-confirm').is_enabled()
        assert selected.evaluate_all("buttons => buttons.map(b => b.dataset.decisionOrder)") == ['1', '2']
        assert page.locator('.board-decision-target[data-decision-order="2"]').count() == 1
        capture('two')
        click('.board-decision-back')
        click('.board-selection-undo')
        assert page.locator('.board-decision-target[data-decision-order="1"]').count() == 1
        assert count('deck') == 35
        open_pile('deck', 2, shortcut=True)
        assert selected.count() == 1
        click('.board-pile-option[aria-pressed="false"]')
        assert selected.count() == 2
        click('.board-decision-fallback')
        page.locator('#decision-modal').wait_for(state='visible')
        assert page.locator('.decision-card-option[aria-pressed="true"]').count() == 2
        click('.decision-return-board')
        page.locator('#decision-modal').wait_for(state='hidden')
        open_pile('deck', 2, shortcut=True)
        assert selected.count() == 2 and count('deck') == 35
        click('.board-decision-confirm')
        settle()
        assert page.locator(f'#player-hand .card-entity[data-id="{THUNDER_DRAGON}"]').count() == 2
        assert count('deck') == 33 and count('gy') == 1
        capture('added')
        return

    # Foolish Burial. Toggle the unique target and close/reopen the pile without
    # resolving the prompt or changing the response selected by the player.
    activate('81439173')
    open_pile('deck', 17)
    assert page.locator('.board-pile-option').evaluate_all('''els => {
      const collator = new Intl.Collator('fr', {numeric:true, sensitivity:'base'});
      const names = els.map(e => e.getAttribute('aria-label'));
      return names.every((name, i) => !i || collator.compare(names[i-1], name) <= 0);
    }'''), 'The interface must not publish the original order of the Deck'
    search = page.locator('#board-decision-prompt input[type="search"]')
    search.fill('eLFe mystique')
    assert page.locator('.board-pile-option:visible').count() == 2
    search.fill('dragon blanc')
    assert page.locator('.board-pile-option:visible').count() == 1
    choose('Dragon Blanc')
    click('.board-pile-option[aria-pressed="true"]')
    assert page.locator('.board-decision-confirm').is_disabled()
    choose('Dragon Blanc')
    ui.wait_until(page, """() => {
        const img = document.querySelector('.board-pile-option[aria-pressed="true"] img');
        return img?.complete && img.naturalWidth > 0 && new URL(img.src).origin === location.origin;
    }""")
    capture('deck')
    if touch:
        click('.board-decision-back')
    else:
        page.keyboard.press('Escape')
    assert not page.locator('.board-pile-option').count()
    assert count('gy') == 0 and count('deck') == 35
    open_pile('deck', 17, shortcut=True)
    assert page.locator('.board-pile-option[aria-label*="Dragon Blanc"][aria-pressed="true"]').count() == 1
    click('.board-decision-confirm')
    settle()
    assert count('gy') == 2 and count('deck') == 34

    # Mixed hand and Extra Deck actions. Only one of the two Extra cards can be
    # summoned. Choose its real material, then click a shared Extra Monster Zone.
    board.place(page, '97590747', 'monster', touch, view['trace'])
    click('#btn-native-actions')
    board.wait_dock(page, 'EFFETS ET INVOCATIONS')
    assert page.locator('#player-hand .board-decision-target').count() == 3
    open_pile('extra', 1)
    capture('mixed-extra')
    click('.board-pile-option[aria-label*="Link Spider"]')
    click('.player-m-zone.board-decision-target')
    zone('.extra-m-zone')
    settle()
    assert page.locator('.extra-m-zone .card-entity[data-id="98978921"]').count() == 1
    assert count('extra') == 1 and count('gy') == 3

    # Monster Reborn. Both La Jinn and Blue-Eyes are legal. The latter must
    # enter the actual selected zone after the position decision.
    activate('83764718')
    open_pile('graveyard', 2)
    assert page.locator('.board-pile-option[aria-label*="La Jinn"]').count() == 1
    choose('Dragon Blanc')
    # Reborn permits only a single target. A second pick must be rejected
    # without submitting the decision or silently swapping the selected card.
    click('.board-pile-option[aria-label*="La Jinn"]')
    assert page.locator('.board-pile-option[aria-label*="La Jinn"]').get_attribute('aria-pressed') == 'false'
    assert page.locator('.board-pile-option[aria-label*="Dragon Blanc"]').get_attribute('aria-pressed') == 'true'
    capture('graveyard')
    # A trip through the optional list and back must keep the very same target
    # and pending decision. The list cannot submit the answer on its own.
    click('.board-decision-fallback')
    page.locator('#decision-modal').wait_for(state='visible')
    assert page.locator('.decision-card-option[aria-pressed="true"]:has-text("Dragon Blanc")').count() == 1
    click('.decision-return-board')
    page.locator('#decision-modal').wait_for(state='hidden')
    assert count('gy') == 3 and page.locator('#btn-end-turn').is_disabled()
    open_pile('graveyard', 2, shortcut=True)
    assert page.locator('.board-pile-option[aria-label*="Dragon Blanc"][aria-pressed="true"]').count() == 1
    click('.board-decision-confirm')
    zone('.player-m-zone')
    click('.board-decision-option:has-text("ATTAQUE")')
    settle()
    assert page.locator('.player-m-zone[data-index="0"] .card-entity[data-id="89631139"]').count() == 1
    assert count('gy') == 3

    # Gold Sarcophagus has 34 options including two copies of Vorse Raider.
    # Burial from a Different Dimension returns the chosen card to the GY.
    activate('75500286')
    open_pile('deck', 34)
    copies = page.locator('.board-pile-option[aria-label*="Vorse Raider"]')
    assert copies.count() == 2
    page.locator('#board-decision-prompt input[type="search"]').fill('Vorse Raider')
    assert page.locator('.board-pile-option:visible').count() == 2
    copies.nth(1).tap() if touch else copies.nth(1).click()
    assert copies.nth(1).get_attribute('aria-pressed') == 'true'
    capture('deck-duplicates')
    # While a duplicate is selected, move the board into the CSS3D view and
    # back. Counters, highlights and the pending confirmation must survive.
    for mode in ('arena', 'real', 'compact'):
        click('#btn-toggle-view')
        ui.wait_until(page, '''mode=>{
          const button=document.querySelector('#btn-toggle-view');
          return button.dataset.viewMode === mode && button.getAttribute('aria-busy') !== 'true';
        }''', mode, timeout=60)
        if mode == 'real':
            # Measure immediately. A screenshot or resize can finish an ongoing
            # layout transition and conceal an incorrectly sized first frame.
            alignment = view['realAlignment'] = page.evaluate("""() => {
                const canvas = document.querySelector('canvas.real-duel-scene-3d-canvas');
                const root = document.querySelector('.real-duel-css3d-root');
                const zone = root.querySelector('.player-m-zone[data-index="2"]');
                const size = el => ({clientWidth:el.clientWidth, clientHeight:el.clientHeight});
                const centerX = el => {
                    const r = el.getBoundingClientRect();
                    return r.left + r.width / 2;
                };
                const canvasX = centerX(canvas), zoneX = centerX(zone);
                return {canvas:size(canvas), css3d:size(root), canvasX, zoneX, offsetX:Math.abs(zoneX - canvasX)};
            }""")
            capture('real-selected')
            assert alignment['offsetX'] <= 1, alignment
            assert alignment['css3d'] == alignment['canvas'] and min(alignment['canvas'].values()) > 0, alignment
        assert copies.evaluate_all('els=>els.map(e=>e.getAttribute("aria-pressed"))') == ['false', 'true']
        assert page.locator('.board-decision-confirm').is_enabled()
        assert count('deck') == 34 and count('banished') == 0
    click('.board-decision-confirm')
    settle()
    assert count('banished') == 1 and count('deck') == 33
    activate('48976825')
    open_pile('banished', 1)
    choose('Vorse Raider')
    capture('banished')
    click('.board-decision-confirm')
    settle()
    view['finalPiles'] = {name: count(name) for name in ('deck', 'extra', 'gy', 'banished')}
    assert view['finalPiles'] == {'deck': 33, 'extra': 1, 'gy': 6, 'banished': 0}
    assert not page.locator('#player-hand .card-entity').count()
    capture('resolved')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, action='append')
    scenarios = parser.add_mutually_exclusive_group()
    scenarios.add_argument('--geometry', action='store_true', help='Measure all 32 zones in 90 desktop projections instead')
    scenarios.add_argument('--multiple', action='store_true', help='Fetch both copies of Thunder Dragon instead')
    args = parser.parse_args()
    scenario = 'geometry' if args.geometry else 'multiple' if args.multiple else 'pile'
    args.output = args.output or ROOT.parent / f'board-{scenario}-audit'
    args.output.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'scenario': scenario, 'assets': fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                    args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for width in ([1440] if args.geometry else args.width or [1440, 390]):
                height, touch = (844, True) if width < 500 else (1000, False)
                view = {'width': width, 'height': height, 'touch': touch}
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion='reduce')
                page = context.new_page()
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', args.output, view, args.geometry, args.multiple)
                    assert not page.locator('.board-decision-target, .board-pile-option').count()
                    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == fixture(args.multiple)
                    view['cspViolations'] = page.evaluate('window.__auditCspViolations||[]')
                    assert not any(view[key] for key in ('pageErrors', 'nativeFailures', 'cspViolations'))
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
    if args.geometry:
        print('90 projections verified.')
    else:
        label = 'Thunder Dragon' if args.multiple else 'All four piles'
        print(f"{label} verified on {len(report['viewports'])} viewport(s).")


if __name__ == '__main__':
    main()
