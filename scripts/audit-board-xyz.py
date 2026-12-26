#!/usr/bin/env python3
"""Exercise Xyz Summon and detaching chosen materials in a native TCG Advanced duel.

Use a local production bundle, no application hooks or injected duel commands.
Only the deterministic shuffle and a legal custom Deck are fixtures.
"""
import argparse
from collections import Counter
import functools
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
COWBOY = '12014404'
JINN = '97590747'
VORSE = '14898066'
DOUBLE = '43422537'
CYCLONE = '69176131'
OPENING = [JINN, VORSE, DOUBLE, CYCLONE, '48976825']


def fixture():
    deck = piles.fixture(False)
    for index, code in zip([11, 14, 18, 4, 25], OPENING):
        deck['main'][index] = code
    deck['extra'] = [COWBOY]
    assert len(deck['main']) == 40 and max(Counter(deck['main']).values()) <= 3
    return deck


def run(page, url, out, view):
    deck = fixture()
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

    def check_pile(pile, title, expected):
        # Real clicks and taps must reach public piles outside a decision too.
        click(f'#{pile}-zone')
        page.locator('#public-zone-modal').wait_for(state='visible', timeout=6000)
        assert page.locator('#public-zone-title').inner_text() == f'{title} ({len(expected)})'
        cards = page.locator('#public-zone-list .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')
        view.setdefault('publicPiles', []).append({'pile': pile, 'cards': cards})
        assert cards == expected, cards
        click('#btn-close-public-zone')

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

    assert Counter(page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')) == Counter(OPENING)
    if not view['positionOnly']:
        check_pile('opponent-graveyard', 'CIMETIÈRE ADVERSE', [])
        check_pile('opponent-banished', 'CARTES BANNIES ADVERSES', [])
        check_pile('player-banished', 'VOS CARTES BANNIES', [])
        check_pile('player-graveyard', 'VOTRE CIMETIÈRE', [])
    board.place(page, DOUBLE, 'spell', touch, view['trace'])
    board.place(page, JINN, 'monster', touch, view['trace'])
    click(f'#player-hand .card-entity[data-id="{VORSE}"]')
    click('.player-m-zone[data-index="1"].active-zone')
    click('#btn-action-faceup')
    if board.dock_title(page) == 'CHOISIR LA ZONE':
        zone('.player-m-zone[data-index="1"]')
    settle()
    capture('pair')
    click('#btn-native-actions')
    board.wait_dock(page, 'EFFETS ET INVOCATIONS')
    click('#player-extra-zone.board-decision-target')
    click('.board-pile-option[aria-label*="Gagaga Cowboy"]')
    board.wait_dock(page, 'CHOISIR LES MATÉRIELS')
    click(f'.player-m-zone.board-decision-target:has(.card-entity[data-id="{JINN}"])')
    click(f'.player-m-zone.board-decision-target:has(.card-entity[data-id="{VORSE}"])')

    # The same overlay selector must work in a Main and a shared Extra Zone.
    host = '.extra-m-zone[data-index="0"]' if touch else '.player-m-zone[data-index="2"]'
    zone(host)
    board.wait_dock(page, 'CHOISIR LA POSITION')
    positions = page.locator('.board-decision-option[data-stance]')
    assert positions.all_inner_texts() == ['ATTAQUE FACE RECTO', 'DÉFENSE FACE RECTO']
    assert positions.evaluate_all("""items => items.every(button => {
        const r = button.getBoundingClientRect();
        return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth
          && button.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))
    })""")
    assert page.locator(host).get_attribute('data-position-preview') == '1'
    assert not page.locator(f'{host} .card-entity').count()
    if not touch:
        page.keyboard.press('ArrowRight')
        assert page.locator(host).get_attribute('data-position-preview') == '4'
        page.keyboard.press('Escape')
        assert positions.last.evaluate('e=>e===document.activeElement')
    capture('position')
    if touch:
        click('.board-decision-option[data-stance="4"]')
    else:
        page.keyboard.press('Enter')
    settle()
    assert not page.locator('[data-position-preview]').count()
    assert page.locator(f'{host} .card-entity[data-id="{COWBOY}"]').count() == 1
    assert count('extra') == 0 and count('gy') == 1

    def check_badge(total):
        # Focusing the public host updates the inspector without issuing a duel
        # command. Inspect names independently of the native choice labels.
        page.locator(host).focus()
        badge = page.locator(f'{host} .public-xyz-badge')
        assert badge.is_visible() and badge.text_content().strip() == f'Xyz {total}'
        assert not page.locator(f'{host} .public-counter-badge').count()
        assert f'{total} Matériel' in page.locator(host).get_attribute('aria-label')
        names = page.locator('#inspector-display .public-material-list li').all_text_contents()
        assert len(names) == total, names
        if total:
            assert 'La Jinn' in names[0], names
        if total == 2:
            assert 'Vorse Raider' in names[1], names
        view.setdefault('inspector', []).append(names)
        view.setdefault('materials', []).append(total)

        # Measure the flat card, not its upright hologram. Desktop perspective
        # foreshortens even an attacking card, so compare against its zone too.
        card = page.locator(f'{host}.defense-position > .card-flat-on-board[data-id="{COWBOY}"]')
        # Measure in place. Waiting for a moving 3D board to stop before
        # scrolling a non-interactive card races the material animation.
        card.wait_for(state='visible')
        dimensions = card.evaluate("""async card => {
            const transitions = card.getAnimations().filter(a =>
                ['rotate', 'transform', 'scale'].includes(a.transitionProperty));
            await Promise.allSettled(transitions.map(a => a.finished));
            const {width, height} = card.getBoundingClientRect();
            const zone = card.parentElement.getBoundingClientRect();
            return {width, height, zoneWidth:zone.width, zoneHeight:zone.height};
        }""")
        view.setdefault('defenseCards', []).append(dimensions)
        assert card.is_visible() and dimensions['width'] > dimensions['height'] > 0, dimensions
        assert dimensions['width'] / dimensions['height'] > dimensions['zoneWidth'] / dimensions['zoneHeight'], dimensions

    def detach(name, size, stage):
        board.wait_dock(page, 'CHOISIR LES CARTES')
        assert not page.locator('#decision-modal').is_visible()
        assert page.locator('#btn-end-turn').is_disabled()
        target = f'{host}.board-decision-target'
        click(target)
        options = page.locator('.board-pile-option')
        options.first.wait_for(state='visible')
        labels = options.evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
        view.setdefault('choices', []).append(labels)
        assert len(labels) == size and all('Matériel Xyz' in label for label in labels)
        assert any('La Jinn' in label for label in labels)
        assert any('Vorse Raider' in label for label in labels) == (size == 2)
        assert page.locator(target).get_attribute('aria-expanded') == 'true'
        assert page.locator('.board-decision-confirm').is_disabled()
        ui.wait_until(page, """size => {
            const images = [...document.querySelectorAll('.board-pile-option img')];
            return images.length === size && images.every(img => img.complete && img.naturalWidth > 0
                && new URL(img.src).origin === location.origin);
        }""", size, timeout=8)
        tray = page.locator('.board-xyz-stack')
        tray.wait_for(state='visible', timeout=4000)
        cards = tray.locator('.board-xyz-material')
        numbers = cards.evaluate_all('els=>els.map(e=>Number(e.dataset.number))')
        assert numbers == list(range(1, size+1))
        assert cards.evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))') == labels
        assert tray.locator('.board-xyz-confirm').is_disabled()
        if size == 2:
            click('.board-xyz-material[data-number="1"]')
            assert page.locator('.board-pick[aria-label*="Carte 1"]').count() == 1
            assert page.locator('.board-xyz-confirm').is_enabled()
            if touch:
                click('.board-xyz-material[data-number="2"]')
            else:
                page.keyboard.press('ArrowRight')
                assert cards.last.evaluate('e=>document.activeElement===e')
                page.keyboard.press('Enter')
            assert page.locator('.board-pick[aria-label*="Carte 2"]').count() == 1
        else:
            click('.board-xyz-material[data-number="1"]')
        assert tray.locator(f'[aria-pressed="true"][aria-label*="{name}"]').count() == 1
        assert page.locator('.board-pile-option[aria-pressed="true"]').count() == 1
        assert page.locator('.board-decision-confirm').is_enabled()
        assert count('gy') == 3 - size
        buttons = tray.locator('button').evaluate_all('''items=>items.map(e=>{
            const r=e.getBoundingClientRect();
            return {w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
        })''')
        assert all(b['w']>=44 and b['h']>=44 and b['hit'] for b in buttons), buttons
        view.setdefault('stacks', []).append(dict(numbers=numbers,buttons=buttons,chosen=name))
        capture(stage)
        if touch:
            click('.board-xyz-confirm')
        else:
            page.keyboard.press('End')
            assert tray.locator('.board-xyz-confirm').evaluate('e=>document.activeElement===e')
            page.keyboard.press('Enter')
        settle()
        assert not tray.count()

    check_badge(2)
    capture('cowboy')
    if view['positionOnly']:
        return
    # The cost removes just the second material. In Defense Position the
    # Cowboy effect inflicts exactly 800 damage even on the first turn.
    click('#btn-native-actions')
    board.wait_dock(page, 'EFFETS ET INVOCATIONS')
    click(f'{host}.board-decision-target')
    detach('Vorse Raider', 2, 'choose-second')
    ui.wait_until(page, "()=>document.querySelector('#opponent-lp').textContent.trim()==='7200'")
    check_badge(1)
    capture('one-left')
    check_pile('player-graveyard', 'VOTRE CIMETIÈRE', [DOUBLE, VORSE])

    # Space Cyclone first selects the host, then the remaining material.
    # This is a new native choice from the effect, not an old selection.
    click(f'#player-hand .card-entity[data-id="{CYCLONE}"]')
    click('.player-s-zone.active-zone')
    click('#btn-action-faceup')
    board.wait_dock(page, 'CHOISIR LES CARTES')
    click(f'{host}.board-decision-target')
    click('.board-decision-confirm')
    detach('La Jinn', 1, 'last-material')
    check_badge(0)
    assert page.locator(f'{host} .card-entity[data-id="{COWBOY}"]').count() == 1
    assert count('gy') == 4 and count('extra') == 0 and count('deck') == 35
    assert page.locator('#opponent-lp').inner_text().strip() == '7200'
    assert page.locator('#player-lp').inner_text().strip() == '8000'
    check_pile('player-graveyard', 'VOTRE CIMETIÈRE', [DOUBLE, VORSE, JINN, CYCLONE])
    capture('empty')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, action='append')
    parser.add_argument('--position-only', action='store_true', help='Stop after the position and material checks')
    args = parser.parse_args()
    args.output = args.output or ROOT.parent / 'board-xyz-audit'
    args.output.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'scenario': 'xyz', 'assets': piles.fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                    args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for width in args.width or [1440, 390]:
                height, touch = (844, True) if width < 500 else (1000, False)
                view = {'width': width, 'height': height, 'touch': touch, 'positionOnly': args.position_only}
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion='reduce')
                page = context.new_page()
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', args.output, view)
                    assert not page.locator('.board-decision-target, .board-pile-option').count()
                    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == fixture()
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
    print(f"Xyz materials verified on {len(report['viewports'])} viewport(s).")


if __name__ == '__main__':
    main()
