#!/usr/bin/env python3
"""Exercise direct Extra Deck and Graveyard actions in a native TCG Advanced duel.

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
import runpy
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

spec = importlib.util.spec_from_file_location('xyz', ROOT / 'scripts/audit-board-xyz.py')
xyz = importlib.util.module_from_spec(spec)
spec.loader.exec_module(xyz)
board, ui = xyz.board, xyz.ui
COWBOY = xyz.COWBOY
UTOPIA = '84013237'
ULTIMATE = '23995346'
GENTRUDE = '21949879'
TYPHOON = '5318639'
ANCHAMOUFRITE = '52296675'
FOOLISH = '81439173'
TOKUSANO, SKULL, BEAST, DRAGON = '50357013', '70781052', '83011277', '89631139'
PAYMENT_OPENING = [TOKUSANO, SKULL, BEAST, DRAGON, BEAST]
# Time Wizard (2) and three interchangeable copies of Mystic Tomato (4).
WIZARD = '71625222'
TRIPLE_OPENING = [TOKUSANO, BEAST, WIZARD, BEAST, BEAST]
# Two Pot of Greed draws in Duel libre leave six monsters to choose from.
# Kuriboh (1), Time Wizard (2), Slime Toad (2), Mammoth Graveyard (3).
POT, KURIBOH, TOAD, MAMMOTH = '55144522', '40640057', '68638985', '40374923'
LONG_OPENING = [TOKUSANO, POT, POT, WIZARD, WIZARD]
LONG_DRAWS = [TOAD, KURIBOH, MAMMOTH, WIZARD]
SHELL = '33365932'
EFFECT_OPENING = [GENTRUDE, TYPHOON, ANCHAMOUFRITE, *xyz.OPENING[3:]]
GY_OPENING = [*xyz.OPENING[:2], FOOLISH, *xyz.OPENING[3:]]


def fixture(scenario):
    if scenario == 'pendulum':
        return runpy.run_path(str(ROOT / 'scripts/audit-native-pendulum-ui.py'))['fixture']()
    deck = xyz.fixture()
    # Two independent copies, a legal alternative, and a Fusion which cannot
    # be summoned in this position. Both Xyz monsters need two Level 4s.
    deck['extra'] = [COWBOY, UTOPIA, ULTIMATE, COWBOY]
    if scenario in ('payment', 'triple'):
        opening = TRIPLE_OPENING if scenario == 'triple' else PAYMENT_OPENING
        for index, code in zip([11, 14, 18, 4, 25], opening):
            deck['main'][index] = code
    elif scenario in ('four', 'five'):
        for index, code in zip([11, 14, 18, 4, 25, 24, 26, 39, 10], LONG_OPENING + LONG_DRAWS):
            deck['main'][index] = code
        if scenario == 'four':
            deck['main'][26] = BEAST
        assert max(Counter(deck['main']).values()) <= 3
    elif scenario == 'extra-effect':
        for index, code in zip([11, 14, 18], EFFECT_OPENING):
            deck['main'][index] = code
    elif scenario == 'graveyard':
        deck['main'][18] = FOOLISH
        for index in (24, 26, 28):
            deck['main'][index] = SHELL
    return deck


def run(page, url, out, view, scenario):
    deck = fixture(scenario)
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

    def zone(selector):
        board.wait_dock(page, 'CHOISIR LA ZONE')
        click(f'{selector}.board-decision-target')
        assert page.locator(f'{selector}.board-decision-selected').count() == 1
        click('.board-decision-confirm')

    mode = 'native' if scenario in ('four', 'five') else 'strict'
    page.locator(f'input[name="game-mode"][value="{mode}"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    assert page.locator(f'input[name="game-mode"][value="{mode}"]').is_checked()
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    settle()

    def hand():
        return Counter(page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)'))

    def state():
        return page.evaluate("""() => ({
            cards:[...document.querySelectorAll('#player-hand .card-entity, #duel-board .card-entity[data-id]')]
                .map(e=>[e.parentElement.dataset.index, e.dataset.id, e.dataset.uid]),
            status:['turn-status', 'player-lp', 'opponent-lp', 'player-gy-count', 'player-banished-count',
                'player-deck-count', 'player-extra-count'].map(id=>document.getElementById(id).textContent)
        })""")

    actions = page.locator('#board-decision-prompt .board-pile-option')

    def captions():
        # A locally drawn card face may also contain text in its illustration.
        return actions.evaluate_all("els=>els.map(e=>e.lastElementChild.textContent)")

    def reveal_duplicate():
        # Locator.tap() auto-scrolls. Send a real Chromium touch gesture first
        # to verify a player can reach the offscreen copy in the narrow strip.
        strip = page.locator('#board-decision-prompt .board-pile-cards')
        if not strip.evaluate("e=>e.scrollWidth > e.clientWidth"):
            return
        rect = strip.bounding_box()
        client = page.context.new_cdp_session(page)
        try:
            for step in range(9):
                point = {'x': rect['x'] + rect['width'] * (.88 - .095 * step),
                         'y': rect['y'] + rect['height'] / 2}
                client.send('Input.dispatchTouchEvent', {
                    'type': 'touchStart' if step == 0 else 'touchMove', 'touchPoints': [point]})
            client.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        finally:
            client.detach()
        ui.wait_until(page, """() => {
            const strip = document.querySelector('#board-decision-prompt .board-pile-cards');
            const r = strip.querySelector('[aria-label*="Exemplaire 2"]').getBoundingClientRect();
            const bounds = strip.getBoundingClientRect();
            return strip.scrollLeft > 0 && r.left >= bounds.left - 1 && r.right <= bounds.right + 1;
        }""", timeout=8)
        view['swipe'] = strip.evaluate("e=>({offset:e.scrollLeft,width:e.clientWidth,total:e.scrollWidth})")
        capture('duplicate')

    def open_actions(size, pile='extra'):
        click(f'#player-{pile}-zone')
        actions.first.wait_for(state='visible', timeout=8000)
        assert page.locator('#btn-end-turn').is_disabled()
        assert not page.locator('#extra-deck-modal, #public-zone-modal, #decision-modal').filter(visible=True).count()
        labels = actions.evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
        assert len(labels) == len(set(labels)) == size, labels
        assert captions() == labels
        assert page.locator('.board-pile-view-all').is_visible()
        return labels

    def extra_cards():
        page.locator('#extra-deck-modal').wait_for(state='visible', timeout=6000)
        return page.locator('#extra-deck-list .card-entity').evaluate_all("""els=>els.map(e=>({
            id:e.dataset.id, uid:e.dataset.uid, enabled:e.getAttribute('aria-disabled')==='false'
        }))""")

    if scenario in ('four', 'five'):
        assert hand() == Counter(LONG_OPENING)
        for _ in range(2):
            board.place(page, POT, 'spell', touch, view['trace'])
        drawn = [TOAD, KURIBOH if scenario == 'five' else BEAST, MAMMOTH, WIZARD]
        assert hand() == Counter([TOKUSANO, WIZARD, WIZARD, *drawn]), hand()
        click(f'#player-hand .card-entity[data-id="{TOKUSANO}"]')
        click('.player-s-zone.active-zone')
        click('#btn-action-faceup')
        board.wait_dock(page, 'CHOISIR LES MATÉRIELS')
        target = '#player-hand .board-decision-target'
        copies = page.locator(target + f'[data-id="{WIZARD}"]')
        ids = copies.evaluate_all('els=>els.map(e=>e.dataset.uid)')
        assert len(set(ids)) == 3
        def choose(item):
            item.scroll_into_view_if_needed()
            item.tap() if touch else item.click()
        def monster(code):
            return page.locator(target + f'[data-id="{code}"]')
        def ranks():
            return copies.evaluate_all('els=>els.map(e=>e.dataset.decisionOrder||null)')
        cards = [monster(MAMMOTH), copies.first, monster(TOAD), copies.nth(1)]
        if scenario == 'five':
            cards.insert(0,monster(KURIBOH))
        else:
            cards[0] = monster(BEAST)
        confirm = page.locator('.board-decision-confirm')
        for item in cards:
            assert confirm.is_disabled()
            choose(item)
        assert confirm.is_enabled()
        rank = 3 if scenario == 'five' else 2
        expected = '1 + 3 + 2 + 2 + 2 = 10' if scenario == 'five' else '4 + 2 + 2 + 2 = 10'
        assert expected in page.inner_text('.board-decision-status')
        assert ranks() == [str(rank), str(len(cards)), None]
        swaps = page.locator('.board-pick-swap')
        assert swaps.count() == len(cards)
        layout = page.locator('.board-picks').evaluate('''s=>({
            width:s.clientWidth,total:s.scrollWidth, height:s.clientHeight, rows:s.scrollHeight,
            controls:[...s.querySelectorAll('button')].map(e=>[e.offsetWidth,e.offsetHeight])
        })''')
        view.update(layout=layout, selected=len(cards), equation=expected)
        capture(scenario+'-payment')
        if touch:
            assert layout['width'] >= layout['total'] - 1 and layout['height'] >= layout['rows'] - 1, layout
            assert len(layout['controls']) == len(cards) * 2 and all(min(size) >= 44 for size in layout['controls'])
        choose(swaps.nth(rank-1))
        assert confirm.is_disabled() and copies.last.get_attribute('data-payment-ready') == 'true'
        choose(copies.last)
        assert ranks() == [None, str(len(cards)), str(rank)]
        click('.board-selection-undo')
        assert ranks() == [str(rank), str(len(cards)), None]
        choose(swaps.nth(rank-1))
        choose(copies.last)
        assert confirm.is_enabled() and count('gy') == 2
        choose(confirm)
        settle()
        assert count('gy') == 3 + len(cards) and count('deck') == 29 and sum(hand().values()) == 8 - len(cards)
        remaining = page.locator(f'#player-hand .card-entity[data-id="{WIZARD}"]').get_attribute('data-uid')
        assert remaining == ids[0]
        view.update(initialCopies=ids, retained=remaining)
        return
    if scenario == 'triple':
        assert hand() == Counter(TRIPLE_OPENING)
        click(f'#player-hand .card-entity[data-id="{TOKUSANO}"]')
        click('.player-s-zone.active-zone')
        click('#btn-action-faceup')
        board.wait_dock(page, 'CHOISIR LES MATÉRIELS')
        hand_zone = '#player-hand .board-decision-target'
        copies = page.locator(hand_zone + f'[data-id="{BEAST}"]')
        wizard = page.locator(hand_zone + f'[data-id="{WIZARD}"]')
        confirm = page.locator('.board-decision-confirm')
        ids = copies.evaluate_all('els=>els.map(e=>e.dataset.uid)')
        assert len(set(ids)) == 3 and wizard.get_attribute('data-payment-value') == '2'
        def press(item):
            item.tap() if touch else item.click()

        def ranks():
            return copies.evaluate_all('els=>els.map(e=>e.dataset.decisionOrder||null)')

        press(wizard)
        press(copies.nth(1))
        assert confirm.is_disabled() and copies.first.get_attribute('data-payment-ready') == 'true'
        press(copies.nth(2))
        assert confirm.is_enabled() and ranks() == [None, '2', '3']
        assert '2 + 4 + 4 = 10' in page.inner_text('.board-decision-status')
        if touch:
            layout = page.locator('.board-picks').evaluate('''s => ({
                visible:s.clientWidth, total:s.scrollWidth, controls:[...s.querySelectorAll('button')]
                    .map(el => [el.offsetWidth, el.offsetHeight])
            })''')
            assert layout['visible'] >= layout['total'] - 1
            assert len(layout['controls']) == 6 and all(min(size) >= 44 for size in layout['controls'])
            view['layout'] = layout
        capture('triple')
        swaps = page.locator('.board-pick-swap')
        assert swaps.count() == 3
        press(swaps.nth(1))
        assert confirm.is_disabled() and wizard.get_attribute('aria-disabled') == 'true'
        assert copies.first.get_attribute('data-payment-ready') == 'true'
        capture('triple-edit')
        press(copies.first)
        assert ranks() == ['2', None, '3'] and confirm.is_enabled()
        assert count('gy') == 0
        capture('triple-changed')
        click('.board-selection-undo')
        assert ranks() == [None, '2', '3'] and confirm.is_enabled()
        press(swaps.nth(1))
        press(copies.first)
        assert ranks() == ['2', None, '3'] and count('gy') == 0
        press(confirm)
        settle()
        assert count('gy') == 4 and count('deck') == 33 and sum(hand().values()) == 3
        assert not page.locator('[data-payment-value], .board-pick, .board-pick-swap').count()
        remaining = page.locator(f'#player-hand .card-entity[data-id="{BEAST}"]').get_attribute('data-uid')
        assert remaining == ids[1]
        view.update(initialCopies=ids, retained=remaining)
        capture('triple-resolved')
        return
    if scenario == 'payment':
        # A real exact Level-10 payment from the hand. The two Level 4s
        # have the same name and passcode, but only one copy may be spent.
        assert hand() == Counter(PAYMENT_OPENING)
        click(f'#player-hand .card-entity[data-id="{TOKUSANO}"]')
        click('.player-s-zone.active-zone')
        click('#btn-action-faceup')
        board.wait_dock(page, 'CHOISIR LES MATÉRIELS')
        selectors = '#player-hand .board-decision-target'
        assert page.locator(selectors).count() == 4
        beasts = page.locator(selectors + f'[data-id="{BEAST}"]')
        copies = beasts.evaluate_all('els=>els.map(e=>e.dataset.uid)')
        assert len(set(copies)) == 2
        assert page.locator(selectors + f'[data-id="{DRAGON}"]').get_attribute('aria-disabled') == 'true'
        assert beasts.last.get_attribute('data-payment-value') == '4'
        assert page.locator(selectors + f'[data-id="{SKULL}"]').get_attribute('data-payment-value') == '6'
        confirm = page.locator('.board-decision-confirm')
        assert confirm.is_disabled()
        capture('payment-start')
        # Raw input verifies a disabled offer is inert. Locator.tap would
        # correctly wait for it to become enabled before sending any event.
        dragon = page.locator(selectors + f'[data-id="{DRAGON}"]')
        dragon.scroll_into_view_if_needed()
        rect = dragon.bounding_box()
        (page.touchscreen.tap if touch else page.mouse.click)(rect['x'] + rect['width'] / 2,
                                                              rect['y'] + rect['height'] / 2)
        assert not page.locator('.board-pick').count()
        beasts.last.tap() if touch else beasts.last.click()
        assert beasts.first.get_attribute('aria-disabled') == 'true'
        assert 'Il manque 6' in page.locator('.board-decision-status').inner_text()
        skull = page.locator(selectors + f'[data-id="{SKULL}"]')
        assert skull.get_attribute('data-payment-ready') == 'true'
        click(selectors + f'[data-id="{SKULL}"]')
        assert confirm.is_enabled() and page.locator('.board-pick').count() == 2
        assert 'Coût atteint' in page.locator('.board-decision-status').inner_text()
        capture('payment-pair')
        # Swap the first payment in place, keeping the second choice locked.
        # Cancelling an edit must never cancel or submit the underlying prompt.
        swap = page.locator('.board-pick-swap').first
        assert swap.bounding_box()['width'] >= 44 and swap.bounding_box()['height'] >= 44
        click('.board-pick-swap')
        assert confirm.is_disabled() and skull.get_attribute('aria-disabled') == 'true'
        assert beasts.first.get_attribute('data-payment-ready') == 'true'
        assert dragon.get_attribute('aria-disabled') == 'true'
        capture('payment-replace')
        click('.board-selection-undo') if touch else page.keyboard.press('Escape')
        assert confirm.is_enabled() and beasts.last.get_attribute('data-decision-order') == '1'
        click('.board-pick-swap')
        beasts.first.tap() if touch else beasts.first.click()
        assert confirm.is_enabled() and beasts.first.get_attribute('data-decision-order') == '1'
        assert skull.get_attribute('data-decision-order') == '2'
        assert beasts.last.get_attribute('aria-pressed') == 'false' and count('gy') == 0
        view['replacement'] = beasts.first.get_attribute('data-uid')
        capture('payment-changed')
        click('.board-pick')
        assert confirm.is_disabled() and page.locator('.board-pick').count() == 1
        assert 'Il manque 4' in page.locator('.board-decision-status').inner_text()
        assert page.locator('#player-gy-count').inner_text() == '0'
        beasts.last.tap() if touch else beasts.last.click()
        assert confirm.is_enabled()
        assert beasts.last.get_attribute('data-decision-order') == '2'
        assert beasts.first.get_attribute('aria-pressed') == 'false'
        click('.board-decision-confirm')
        settle()
        assert count('gy') == 3 and count('deck') == 33 and sum(hand().values()) == 4
        assert not page.locator('[data-payment-value], [data-payment-ready], .board-pick, .board-pick-swap').count()
        remaining = page.locator(f'#player-hand .card-entity[data-id="{BEAST}"]').get_attribute('data-uid')
        assert remaining == copies[0]
        view.update(initialCopies=copies, retained=remaining)
        capture('payment-resolved')
        return

    if scenario == 'pendulum':
        odd, high, low = '16178681', '20409757', '94415058'
        assert hand() == Counter([odd, high, low, TYPHOON, xyz.JINN])

        def activate(code, index):
            click(f'#player-hand .card-entity[data-id="{code}"]')
            click(f'.player-s-zone[data-index="{index}"].active-zone')
            click('#btn-action-faceup')

        activate(odd, 0)
        settle()
        activate(high, 4)
        settle()
        activate(TYPHOON, 2)
        board.wait_dock(page, 'CHOISIR LES CARTES')
        click(f'.player-s-zone.board-decision-target:has(.card-entity[data-id="{odd}"])')
        click('.board-decision-confirm')
        settle()
        assert count('gy') == 1 and count('extra') == 2
        click('#player-extra-zone')
        assert len(extra_cards()) == 2
        assert page.locator(f'#extra-deck-list .face-up-extra-card[data-id="{odd}"]').count() == 1
        assert not page.locator('.native-extra-pendulum-action').count()
        click('#close-extra-modal')

        # The low scale enables a procedure. Opening it must not preselect
        # the face-up card just because the player used the Extra Deck.
        activate(low, 0)
        settle()
        labels = view['actions'] = open_actions(1)
        assert 'Pendule' in labels[0], labels
        capture('pendulum')
        click('.board-pile-option[aria-label*="Pendule"]')
        board.wait_dock(page, 'CHOISIR LES CARTES')
        jinn = page.locator(f'#player-hand .board-decision-target[data-id="{xyz.JINN}"]')
        assert jinn.get_attribute('aria-label').startswith('AJOUTER')
        assert page.locator('#player-extra-zone.board-decision-target').count() == 1
        capture('candidates')
        jinn.tap() if touch else jinn.click()
        assert jinn.get_attribute('aria-label').startswith('RETIRER')
        assert jinn.get_attribute('aria-pressed') == 'true'
        assert page.locator('.board-pick').count() == 1
        assert page.locator('.board-decision-confirm').is_enabled()
        # Escape is not a synonym for committing a finishable material group.
        page.keyboard.press('Escape')
        assert jinn.get_attribute('aria-pressed') == 'true'
        click('.board-pick')
        assert jinn.get_attribute('aria-pressed') == 'false'
        assert not page.locator('.board-decision-confirm').count()
        assert hand()[xyz.JINN] == 1 and count('extra') == 2
        jinn.tap() if touch else jinn.click()
        assert jinn.get_attribute('aria-pressed') == 'true'
        click('#player-extra-zone.board-decision-target')
        assert actions.count() == 1
        label = view['extraChoice'] = actions.first.get_attribute('aria-label')
        assert label.startswith('AJOUTER') and 'Odd-Eyes' in label and 'face recto' in label, label
        capture('face-up')
        click('.board-pile-option[aria-label*="Odd-Eyes"]')

        # With no Link arrows the face-up Extra card can only go to one
        # of the two shared zones. The monster from hand has all five mains.
        for selector, size in (('.extra-m-zone', 2), ('.player-m-zone', 5)):
            board.wait_dock(page, 'CHOISIR LA ZONE')
            targets = page.locator(f'{selector}.board-decision-target')
            assert targets.count() == page.locator('.board-decision-target').count() == size
            view.setdefault('placements', []).append(targets.evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))"))
            zone(f'{selector}[data-index="0"]')
            click('.board-decision-option:has-text("ATTAQUE FACE RECTO")')
        settle()
        assert page.locator(f'.extra-m-zone.player-controlled[data-index="0"] .card-entity[data-id="{odd}"]').count() == 1
        assert page.locator(f'.player-m-zone[data-index="0"] .card-entity[data-id="{xyz.JINN}"]').count() == 1
        assert not hand() and count('gy') == 1 and count('extra') == 1
        capture('pendulum-resolved')
        click('#player-extra-zone')
        assert len(extra_cards()) == 1
        assert not page.locator('#extra-deck-list .face-up-extra-card, .native-extra-pendulum-action').count()
        click('#close-extra-modal')
        button = page.locator('#btn-pendulum-summon')
        assert not button.is_visible() or button.is_disabled()
        return

    if scenario == 'graveyard':
        # Volcanic Shell pays 500 LP to add one of its two remaining copies.
        # The third copy keeps the once-per-turn restriction observable.
        assert hand() == Counter(GY_OPENING)
        click(f'#player-hand .card-entity[data-id="{FOOLISH}"]')
        click('.player-s-zone.active-zone')
        click('#btn-action-faceup')
        board.wait_dock(page, 'CHOISIR LES CARTES')
        click('#player-deck-zone.board-decision-target')
        page.locator('#board-decision-prompt input[type="search"]').fill('Volcanic Shell')
        assert page.locator('.board-pile-option:visible').count() == 3
        click('.board-pile-option[aria-label*="Volcanic Shell"]')
        capture('burial')
        click('.board-decision-confirm')
        settle()
        assert count('gy') == 2 and count('deck') == 34
        labels = view['actions'] = open_actions(1, 'graveyard')
        assert 'Activer Volcanic Shell' in labels[0], labels
        capture('graveyard-effect')
        click('.board-pile-view-all')
        page.locator('#public-zone-modal').wait_for(state='visible')
        cards = page.locator('#public-zone-list .card-entity')
        entries = view['graveyard'] = cards.evaluate_all('els=>els.map(e=>[e.dataset.id,e.dataset.uid])')
        assert [code for code, uid in entries] == [SHELL, FOOLISH], entries
        click('#btn-close-public-zone')
        assert page.locator('#player-lp').inner_text().strip() == '8000'
        assert open_actions(1, 'graveyard') == labels
        click('.board-pile-option[aria-label*="Volcanic Shell"]')
        settle()
        ui.wait_until(page, "()=>document.querySelector('#player-lp').textContent.trim()==='7500'")
        assert count('gy') == 2 and count('deck') == 33 and hand()[SHELL] == 1
        assert page.locator(f'#player-hand .card-entity[data-id="{SHELL}"]').get_attribute('data-uid') != entries[0][1]
        capture('added')
        click('#player-graveyard-zone')
        page.locator('#public-zone-modal').wait_for(state='visible', timeout=6000)
        assert cards.evaluate_all('els=>els.map(e=>[e.dataset.id,e.dataset.uid])') == entries
        click('#btn-close-public-zone')
        return

    assert hand() == Counter(EFFECT_OPENING if scenario == 'extra-effect' else xyz.OPENING)
    # With no legal action, clicking the pile should still allow inspection.
    click('#player-extra-zone')
    opening = view['opening'] = extra_cards()
    assert Counter(card['id'] for card in opening) == Counter(deck['extra'])
    assert not any(card['enabled'] for card in opening)
    click('#close-extra-modal')
    page.locator('#extra-deck-modal').wait_for(state='hidden')

    if scenario == 'extra-effect':
        # A destroyed Pendulum Scale moves to the face-up Extra Deck. Gentrude
        # can activate there by discarding another Pendulum Monster as cost.
        board.place(page, GENTRUDE, 'spell', touch, view['trace'])
        capture('scale')
        click(f'#player-hand .card-entity[data-id="{TYPHOON}"]')
        click('.player-s-zone.active-zone')
        click('#btn-action-faceup')
        board.wait_dock(page, 'CHOISIR LES CARTES')
        click(f'.player-s-zone.board-decision-target:has(.card-entity[data-id="{GENTRUDE}"])')
        click('.board-decision-confirm')
        settle()
        assert count('extra') == 5 and count('gy') == 1 and not hand()[GENTRUDE]
        labels = view['actions'] = open_actions(1)
        assert all(text in labels[0] for text in ('Gentrude', 'Activer', 'Face recto')), labels
        capture('extra-effect')
        click('.board-pile-option[aria-label*="Gentrude"]')
        board.wait_dock(page, 'CHOISIR LES CARTES')
        click(f'#player-hand .board-decision-target[data-id="{ANCHAMOUFRITE}"]')
        capture('discard-cost')
        click('.board-decision-confirm')
        settle()
        assert count('extra') == 4 and count('gy') == 2
        assert hand() == Counter([GENTRUDE, *xyz.OPENING[3:]])
        capture('returned')
        click('#player-graveyard-zone')
        page.locator('#public-zone-modal').wait_for(state='visible')
        ids = page.locator('#public-zone-list .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')
        assert ids == [TYPHOON, ANCHAMOUFRITE], ids
        view['graveyard'] = ids
        click('#btn-close-public-zone')
        return

    board.place(page, xyz.DOUBLE, 'spell', touch, view['trace'])
    board.place(page, xyz.JINN, 'monster', touch, view['trace'])
    click(f'#player-hand .card-entity[data-id="{xyz.VORSE}"]')
    click('.player-m-zone[data-index="1"].active-zone')
    click('#btn-action-faceup')
    if board.dock_title(page) == 'CHOISIR LA ZONE':
        zone('.player-m-zone[data-index="1"]')
    settle()
    capture('pair')
    before = view['before'] = state()
    labels = view['actions'] = open_actions(3)
    cowboys = [label for label in labels if 'Gagaga Cowboy' in label]
    assert len(cowboys) == 2 and all(f'Exemplaire {i}' in label for i, label in enumerate(cowboys, 1)), labels
    assert sum('Utopi' in label for label in labels) == 1, labels
    capture('actions')
    click('.board-decision-cancel')
    page.locator('#board-decision-prompt').wait_for(state='hidden')
    assert page.locator('#btn-end-turn').is_enabled()
    assert state() == before

    # The conventional list of legal commands differs from the full collection
    # of cards. Neither round trip should spend the materials or start a summon.
    assert open_actions(3) == labels
    click('.board-decision-fallback')
    page.locator('#decision-modal').wait_for(state='visible')
    assert page.locator('#decision-options .decision-choice-list button').all_text_contents() == labels
    click('.decision-return-board')
    page.locator('#decision-modal').wait_for(state='hidden')
    actions.first.wait_for(state='visible')
    assert captions() == labels and state() == before
    click('.board-pile-view-all')
    available = view['available'] = extra_cards()
    assert available == [dict(card, enabled=card['id'] != ULTIMATE) for card in opening], available
    board.capture(page, out, 'full-list', view)
    click('#close-extra-modal')
    page.locator('#extra-deck-modal').wait_for(state='hidden')
    assert state() == before

    # Preserve the actual selected instance through the native summon.
    assert open_actions(3) == labels
    copies = [card['uid'] for card in available if card['id'] == COWBOY]
    assert all(copies) and len(set(copies)) == 2
    if touch:
        reveal_duplicate()
    click('.board-pile-option[aria-label*="Gagaga Cowboy"][aria-label*="Exemplaire 2"]')
    board.wait_dock(page, 'CHOISIR LES MATÉRIELS')
    click(f'.player-m-zone.board-decision-target:has(.card-entity[data-id="{xyz.JINN}"])')
    capture('materials')
    click(f'.player-m-zone.board-decision-target:has(.card-entity[data-id="{xyz.VORSE}"])')

    host = '.extra-m-zone[data-index="0"]' if touch else '.player-m-zone[data-index="2"]'
    zone(host)
    click('.board-decision-option:has-text("DÉFENSE FACE RECTO")')
    settle()
    assert page.locator(f'{host} .card-entity[data-id="{COWBOY}"]').count() == 1
    summoned = view['summoned'] = page.locator(f'{host} .card-entity[data-id="{COWBOY}"]').get_attribute('data-uid')
    assert summoned == copies[1], (summoned, copies)
    assert count('extra') == 3 and count('gy') == 1
    assert page.locator(f'{host} .public-xyz-badge').text_content() == 'Xyz 2'
    capture('summoned')
    click('#player-extra-zone')
    remaining = view['remaining'] = extra_cards()
    assert remaining == [card for card in opening if card['uid'] != summoned], remaining
    click('#close-extra-modal')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, action='append')
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--four', dest='scenario', action='store_const', const='four',
                       help='Pay with four materials in Duel libre')
    modes.add_argument('--five', dest='scenario', action='store_const', const='five',
                       help='Pay with five materials in Duel libre')
    modes.add_argument('--triple', dest='scenario', action='store_const', const='triple',
                       help='Pay with three cards and replace the middle choice by an identical copy')
    modes.add_argument('--payment', dest='scenario', action='store_const', const='payment',
                       help='Pay an exact Level total with one of two identical cards in hand')
    modes.add_argument('--effect', dest='scenario', action='store_const', const='extra-effect',
                       help='Activate Gentrude from the face-up Extra Deck instead')
    modes.add_argument('--graveyard', dest='scenario', action='store_const', const='graveyard',
                       help='Activate Volcanic Shell from the Graveyard instead')
    modes.add_argument('--pendulum', dest='scenario', action='store_const', const='pendulum',
                       help='Pendulum Summon from both the hand and face-up Extra Deck')
    args = parser.parse_args()
    scenario = args.scenario or 'extra'
    args.output = args.output or ROOT.parent / f'board-{scenario}-audit'
    args.output.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'scenario': scenario, 'assets': xyz.piles.fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                    args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for width in args.width or [1440, 390]:
                height, touch = (844, True) if width < 500 else (1000, False)
                view = {'width': width, 'height': height, 'touch': touch}
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion='reduce')
                page = context.new_page()
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', args.output, view, scenario)
                    assert not page.locator('.board-decision-target, .board-pile-option').count()
                    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == fixture(scenario)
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
    print(f"{scenario} verified on {len(report['viewports'])} viewport(s).")


if __name__ == '__main__':
    main()
