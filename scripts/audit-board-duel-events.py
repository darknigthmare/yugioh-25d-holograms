#!/usr/bin/env python3
"""Play native TCG decisions through rendered controls, including the touch layout.
Uses only a legal registered Deck and the shared pre-duel random fixture.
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

JINN, GROUND, MST = '97590747', '90502999', '5318639'
BOOK, RUSH, LANCE = '14087893', '70046172', '27243130'
TOKUSANO, SKULL, TOMATO, BLUE = '50357013', '70781052', '83011277', '89631139'
PYRON, FOOLISH, REBORN = '20438745', '81439173', '83764718'
TOON, GOBLIN, DICE, CUP = '15259703', '45311864', '74137509', '37812118'
TIGER = '83986578'
DESTRUCTION, SNAKE, JACKALOPE, MOTHMAN = '72892473', '99745551', '43694650', '52350806'
OPENING = {
    'hud': [JINN, TOON, GOBLIN, DICE, CUP],
    'zones': [GROUND, JINN, MST, '48305365', '48976825'],
    'chain': [JINN, BOOK, RUSH, LANCE, '48976825'],
    'simultaneous': [DESTRUCTION, SNAKE, JACKALOPE, JINN, BLUE],
    'triple': [DESTRUCTION, SNAKE, JACKALOPE, TIGER, BLUE],
    'payment': [TOKUSANO, SKULL, TOMATO, BLUE, TOON],
    'cost': [TOKUSANO, SKULL, TOMATO, BLUE, '48976825'],
    'trigger': ['76812113', '81439173', '83764718', '75500286', '48976825'],
    'gemini': [JINN, FOOLISH, REBORN, '75500286', '48976825'],
}


def fixture(scenario):
    deck = piles.fixture(False)
    for index, code in zip([11, 14, 18, 4, 25], OPENING[scenario]):
        deck['main'][index] = code
    if scenario == 'trigger':
        deck['main'][28] = '18940725'
    elif scenario in ('simultaneous','triple'):
        deck['main'][28] = MOTHMAN
    elif scenario == 'gemini':
        deck['main'][28] = PYRON
    return deck


def run(page, url, out, view, scenario):
    from board_resume_check import capture_transition, resume_transition
    transitions = view.get('transitionsRequested')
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

    def confirm(selector, number, kind):
        if view.get('resumeRequested'):
            from board_resume_check import capture_confirmation, resume_confirmation
            capture_confirmation(page, number)
        click(selector)
        if view.get('resumeRequested'):
            resume_confirmation(page, click, view, kind)

    def settle():
        board.settle(page, view['trace'], touch)

    def capture(stage):
        assert not page.locator('#decision-modal, #public-zone-modal, #extra-deck-modal').filter(visible=True).count()
        assert not page.evaluate('document.body.scrollWidth > innerWidth')
        board.capture(page, out, stage, view)

    def count(pile):
        return int(page.locator(f'#player-{pile}-count').inner_text())

    def resume(kind, side):
        # Keep the draft and the same latest confirmed response, even when
        # filters change in the middle of an unconfirmed zone selection.
        def checkpoint():
            return page.evaluate("""() => {
              const raw = localStorage.getItem('ygo_active_duel_v1');
              const {selection,filters,record} = JSON.parse(raw.slice(raw.indexOf(':')+1));
              return {selection,filters,trace:record.trace,answers:record.steps.length};
            }""")

        button = f'#duel-recap [data-filter="{kind}"]'
        rows = page.locator('#duel-recap .duel-recap-list li')
        zones = page.locator('.duel-zone-record li')
        results = page.locator('#duel-record li')
        click('#btn-duel-recap')
        full = rows.all_text_contents()
        all_zones, all_results = zones.all_text_contents(), results.all_text_contents()
        draft = checkpoint().get('selection')
        click(button)
        page.locator('.duel-recap-side').select_option(side)
        page.locator('.duel-recap-turn').select_option('1')
        filtered = rows.all_text_contents()
        before = checkpoint()
        assert before['filters'] == {'kind':kind, 'side':side, 'turn':1}
        assert before.get('selection') == draft
        if scenario == 'zones':
            assert draft['kind'] == 'SELECT_DISFIELD' and len(draft['values']) == 1
        else:
            assert len(all_results) == 5 and len(filtered) >= 1
        page.reload(wait_until='domcontentloaded')
        click('#btn-resume-duel')
        page.locator('#start-modal').wait_for(state='hidden')
        if draft:
            board.wait_dock(page)
        else:
            settle()
        assert checkpoint() == before
        assert zones.all_text_contents() == all_zones and results.all_text_contents() == all_results
        assert not page.locator('#duel-roll-notice').is_visible()
        assert page.locator('#board-fx-announcer').text_content() == ''
        click('#btn-duel-recap')
        assert page.locator(button).get_attribute('aria-pressed') == 'true'
        assert page.locator('.duel-recap-side').input_value() == side
        assert page.locator('.duel-recap-turn').input_value() == '1'
        assert rows.all_text_contents() == filtered
        capture('resumed-filter')
        click('.duel-recap-clear')
        assert rows.all_text_contents() == full
        assert checkpoint()['filters'] == {'kind':'all', 'side':'', 'turn':None}
        assert checkpoint().get('selection') == draft
        click('.duel-recap-close')
        view['resume'] = dict(filters=before['filters'], entries=len(full), filtered=len(filtered),
                              results=len(all_results), zones=len(all_zones), answers=before['answers'],
                              selection=draft and draft['kind'])

    if scenario == 'hud':
        click('.coverage-disclosure summary')
        page.locator('#duel-coverage').scroll_into_view_if_needed()
        rows = page.locator('#duel-coverage meter')
        expected = json.loads((ROOT / 'src/ui/DuelProgressSnapshot.json').read_text())['metrics']
        assert rows.evaluate_all('nodes=>nodes.map(n=>[n.value,n.max])') == [m[2:] for m in expected]
        assert page.locator('#duel-coverage').evaluate('e=>e.scrollWidth <= e.clientWidth')
        page.screenshot(path=str(out / f'coverage-{view["width"]}.png'), animations='disabled')
        click('.coverage-disclosure summary')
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

    def hand():
        return Counter(page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)'))

    assert hand() == Counter(OPENING[scenario])

    def held(code):
        return f'#player-hand .card-entity[data-id="{code}"]'

    def play(code, creature=False):
        click(held(code))
        dest = '.player-m-zone' if creature else '.player-s-zone'
        click(dest + '.active-zone')
        click('#btn-action-faceup')
        page.locator('#action-modal').wait_for(state='hidden')
        ui.wait_until(page, """sel => !document.querySelector(sel)
            || document.querySelector('#board-decision-prompt').checkVisibility()""", held(code))
        if board.dock_title(page) == 'CHOISIR LA ZONE' and page.locator(dest + '.board-decision-target').count():
            click(dest + '.board-decision-target')
            click('.board-decision-confirm')

    def dock():
        board.wait_dock(page)
        view.setdefault('prompts', []).append(page.locator('#board-decision-prompt').inner_text())
        assert page.locator('#btn-end-turn').is_disabled()
        assert page.locator('#btn-shuffle-hand').is_disabled()

    if scenario == 'hud':
        assert page.locator('#duel-turn-number').inner_text().lower() == 'tour 1'
        assert page.locator('#duel-turn-phase').inner_text().lower() == 'main 1'
        assert page.locator('#player-hand-total').text_content().endswith('5')
        assert page.locator('#opponent-hand-total').text_content().endswith('5')

        # Exercise the two real range controls, and ensure that mute is independent.
        click('#btn-settings')
        for channel, value in [('music', 35), ('sfx', 70)]:
            slider = page.locator('#mix-' + channel)
            slider.focus()
            slider.press('Home')
            for _ in range(value // 10):
                slider.press('PageUp')
            for _ in range(value % 10):
                slider.press('ArrowRight')
            assert slider.input_value() == str(value)
        saved = {'music': .35, 'sfx': .7}
        stored = 'JSON.parse(localStorage.getItem("ygo_audio_mix_v1"))'
        assert page.evaluate(stored) == saved
        assert page.locator('#settings-modal .modal-content').evaluate('e=>e.scrollWidth <= e.clientWidth')
        page.locator('.duel-mix').scroll_into_view_if_needed()
        board.capture(page, out, 'mix', view)
        click('#btn-close-settings')
        click('#btn-mute')
        assert page.locator('#btn-mute').get_attribute('aria-pressed') == 'true'
        click('#btn-mute')
        assert page.evaluate(stored) == saved
        play(JINN, True)
        settle()
        play(TOON)
        settle()
        life = page.locator('#duel-record li')
        assert life.first.get_attribute('data-outcome') == 'cost'
        assert page.locator('#player-lp').text_content() == '7000'
        assert page.locator('#player-life-fill').evaluate('e=>e.style.width') == '87.5%'
        capture('cost')
        play(GOBLIN)
        settle()
        assert page.locator('#player-lp').text_content() == '7500'
        assert page.locator('#opponent-lp').text_content() == '7500'
        assert set(life.evaluate_all('a=>a.map(e=>e.dataset.outcome)')) == {'cost', 'damage', 'recover'}
        assert page.locator('#player-life-fill').evaluate('e=>e.style.width') == '93.75%'
        assert page.locator('#player-hand-total').text_content().endswith('2')
        capture('heal')
        for code, kind in [(DICE, 'dice'), (CUP, 'coin')]:
            play(code)
            settle()
            assert life.first.get_attribute('data-outcome') == kind
            result = page.locator('#duel-roll-notice')
            assert result.get_attribute('data-roll') == kind
            content = result.locator('strong').all_text_contents()
            assert len(content) == 1
            assert content[0] in (list('123456') if kind == 'dice' else ['Face', 'Pile'])
            assert content[0] in life.first.text_content()
            assert result.evaluate('''e=>{
                const r=e.getBoundingClientRect()
                return ![...document.querySelectorAll('.header-controls button, .command-panel button, .duel-life-change, .lp-value')].some(b=>{
                    const t=b.getBoundingClientRect()
                    return t.width && t.height && t.left<r.right && t.right>r.left && t.top<r.bottom && t.bottom>r.top
                })
            }''')
            capture(kind)
        assert life.count() == 5
        click('#duel-record summary')
        view['outcomes'] = life.all_text_contents()
        capture('ledger')
        if view.get('resumeRequested'):
            resume('result','player')
        page.reload(wait_until='domcontentloaded')
        for channel, value in saved.items():
            assert page.locator('#mix-' + channel).input_value() == str(int(value * 100))
        assert page.locator('#duel-record').is_hidden()
        return

    if scenario == 'gemini':
        # Reborn does not consume the turn's Normal Summon. Use it on the
        # revived Gemini and verify the effect becomes available in place.
        pyron = '.board-pile-option[aria-label*="Pyron"]'
        zone = '.player-m-zone[data-index="2"]'
        monster = f'{zone} .card-entity[data-id="{PYRON}"]'
        effect = '.board-decision-option:has-text("ACTIVER L’EFFET")'
        gemini = '.board-decision-option:has-text("Gémeau")'

        play(FOOLISH)
        dock()
        click('#player-deck-zone.board-decision-target')
        page.locator('#board-decision-prompt input[type="search"]').fill('Pyron')
        assert page.locator('.board-pile-option:visible').count() == 1
        click(pyron)
        click('.board-decision-confirm')
        settle()
        assert count('gy') == 2 and count('deck') == 34
        play(REBORN)
        dock()
        click('#player-graveyard-zone.board-decision-target')
        assert page.locator('.board-pile-option').count() == 1
        click(pyron)
        capture('graveyard')
        click('.board-decision-confirm')
        board.wait_dock(page, 'CHOISIR LA ZONE')
        click(zone + '.board-decision-target')
        click('.board-decision-confirm')
        click('.board-decision-option:has-text("ATTAQUE FACE RECTO")')
        settle()
        assert count('gy') == 2 and page.locator(monster).count() == 1
        uid = page.locator(monster).get_attribute('data-uid')
        assert uid and hand()[JINN] == 1
        click(monster)
        dock()
        assert page.locator(gemini).count() == 1 and not page.locator(effect).count()
        capture('gemini')
        click(gemini)
        settle()
        assert page.locator(monster).get_attribute('data-uid') == uid
        assert page.locator('#opponent-lp').inner_text().strip() == '8000'
        click(monster)
        dock()
        assert not page.locator(gemini).count() and page.locator(effect).count() == 1
        capture('effect')
        click(effect)
        ui.wait_until(page, "()=>document.querySelector('#opponent-lp').textContent.trim()==='7000'")
        settle()
        assert page.locator(monster).get_attribute('data-uid') == uid
        assert count('gy') == 2 and hand()[JINN] == 1
        capture('resolved')
        return

    if scenario == 'payment':
        if transitions:
            capture_transition(page,1,'payment',1,1)
        play(TOON)
        if transitions:
            resume_transition(page,click,view,(1,'paid',1,1))
            resume_transition(page,click,view)
        settle()
        assert page.locator('#player-lp').text_content()=='7000'
        assert count('gy')==0 and count('deck')==35
        capture('lp')
        play(TOKUSANO)
        dock()
        click(held(SKULL))
        assert page.locator('.board-decision-confirm').is_disabled()
        if transitions:
            from board_resume_check import reload_prompt
            selection=page.evaluate('''() => {
              const text=localStorage.getItem('ygo_active_duel_v1');
              return JSON.parse(text.slice(text.indexOf(':')+1)).selection.values;
            }''')
            assert len(selection)==1
            reload_prompt(page,click,view,'SELECT_SUM',selection)
            assert page.locator(held(SKULL)).get_attribute('aria-pressed') == 'true'
        click(held(TOMATO))
        assert page.locator('.board-decision-confirm').is_enabled()
        capture('payment')
        if transitions:
            capture_transition(page,2,'payment',1,1)
        click('.board-decision-confirm')
        if transitions:
            resume_transition(page,click,view,(2,'payment',1,2))
            resume_transition(page,click,view,(2,'paid',1,2))
            resume_transition(page,click,view)
        settle()
        assert page.locator('#player-lp').text_content()=='7000'
        assert page.locator('#duel-record li[data-outcome="cost"]').count()==1
        assert count('gy')==3 and count('deck')==33 and hand()[BLUE]>=1
        view['paid']={'lp':7000,'graveyard':count('gy'),'deck':count('deck')}
        capture('resolved')
        return

    if scenario == 'cost':
        shuffle = page.locator('#btn-shuffle-hand')
        assert shuffle.is_visible()
        old = page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.uid)')
        click('#btn-shuffle-hand')
        ui.wait_until(page, """ids=>[...document.querySelectorAll('#player-hand .card-entity')]
            .every(e=>!ids.includes(e.dataset.uid))""", old)
        settle()
        assert hand() == Counter(OPENING[scenario])
        capture('shuffled')
        play(TOKUSANO)
        dock()
        assert page.locator(held(BLUE)).get_attribute('aria-disabled') == 'true'
        capture('cost')
        click(held(SKULL))
        assert page.locator('.board-decision-confirm').is_disabled()
        click('.board-decision-fallback')
        assert page.locator('#decision-options .decision-card-option:disabled').count() == 1
        assert page.locator('.decision-return-board').bounding_box()['height'] >= 44
        click('.decision-return-board')
        assert page.locator(held(SKULL)).get_attribute('aria-pressed') == 'true'
        click(held(TOMATO))
        capture('pay')
        click('.board-decision-confirm')
        settle()
        capture('resolved')
        assert count('gy') == 3 and count('deck') == 33 and hand()[BLUE] >= 1
        return

    if scenario == 'zones':
        play(GROUND)
        dock()
        own = '.player-m-zone[data-index="1"]'
        other = '.opponent-m-zone[data-index="4"]'
        away = page.locator('.board-placement-row').first.locator('.board-placement-slot')
        assert away.all_text_contents() == ['5', '4', '3', '2', '1']
        click(own + '.board-decision-target')
        if view.get('resumeRequested'):
            resume('chain','player')
            assert page.locator(own + '.board-decision-selected').count() == 1
            assert page.locator('.board-placement-slot[aria-pressed="true"]').count() == 1
            capture('resumed-zone')
        assert page.locator('.board-decision-confirm').is_disabled()
        click('.board-placement-slot[aria-label="Adversaire — Zone Monstre 5"]')
        assert page.locator(other + '.board-decision-selected').count() == 1
        assert page.locator('.board-placement-slot[aria-pressed="true"]').count() == 2
        click('.board-selection-undo')
        assert page.locator('.board-decision-confirm').is_disabled()
        assert page.locator(own + '.board-decision-selected').count() == 1
        click(other + '.board-decision-target')
        assert away.first.get_attribute('aria-pressed') == 'true'
        view['mirroredColumns'] = away.all_text_contents()
        capture('choose')
        click('.board-decision-confirm')
        settle()
        view['locked'] = page.locator('[data-zone-locked]').evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))')
        assert all('zone condamnée' in text for text in view['locked'])
        assert page.locator('[data-zone-locked]').count() == 2
        click(held(JINN))
        assert page.locator('.player-m-zone.active-zone').count() == 4
        assert page.locator(own).get_attribute('data-zone-locked') and page.locator(other).get_attribute('data-zone-locked')
        capture('blocked')
        click(held(JINN))
        play(MST)
        dock()
        click(f'.player-s-zone.board-decision-target:has(.card-entity[data-id="{GROUND}"])')
        click('.board-decision-confirm')
        settle()
        click(held(JINN))
        assert page.locator('[data-zone-locked]').count() == 0
        assert page.locator('.player-m-zone.active-zone').count() == 5
        capture('available')
        click(own)
        click('#btn-action-faceup')
        settle()
        assert page.locator(own + ' .card-entity').count() == 1
        return

    if scenario in ('simultaneous','triple'):
        triple = scenario == 'triple'
        if triple:
            play(TIGER,creature=True)
            settle()
        # Two different optional triggers offered together after a single
        # discard. The remaining trigger may be declined independently.
        if transitions:
            capture_transition(page,1,'end',0)
        play(DESTRUCTION)
        if transitions:
            resume_transition(page,click,view)
        board.wait_dock(page, 'EFFETS DÉCLENCHEURS OPTIONNELS')
        pile = '#player-graveyard-zone'
        decline = page.locator('.board-trigger-decline')
        assert decline.inner_text() == 'RENONCER AUX EFFETS RESTANTS'
        assert not page.locator('.board-priority-pass').count()
        assert page.locator(pile).get_attribute('data-board-response') == '2 EFFETS'
        click(pile)
        capture('simultaneous')
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        assert decline.is_visible() and not page.locator('.board-pile-option').count()
        click(pile)
        if transitions:
            capture_transition(page,2,'start',1)
        click('.board-pile-option[aria-label*="Tsuchinoko"]')
        if transitions:
            resume_transition(page,click,view)
        page.locator('.board-trigger-decline:has-text("CET EFFET")').wait_for()
        assert page.locator(pile).get_attribute('data-board-response') == 'EFFET'
        if view.get('resumeRequested'):
            from board_resume_check import reload_prompt
            reload_prompt(page,click,view,'SELECT_CHAIN')
            page.locator('.board-trigger-decline:has-text("CET EFFET")').wait_for()
            assert page.locator(pile).get_attribute('data-board-response') == 'EFFET'
        capture('remaining')
        if transitions:
            capture_transition(page,2,'solving',1)
        confirm('.board-trigger-decline',16,'SELECT_CHAIN')
        if transitions:
            resume_transition(page,click,view)
        board.wait_dock(page)
        if board.dock_title(page) == 'CHOISIR LA ZONE':
            click('.player-m-zone.board-decision-target')
            click('.board-decision-confirm')
            board.wait_dock(page)
        if board.dock_title(page) == 'CHOISIR LA POSITION':
            if transitions:
                capture_transition(page,2,'resolved',1)
            confirm('.board-decision-option:has-text("DÉFENSE FACE RECTO")',19,'SELECT_POSITION')
        if transitions:
            resume_transition(page,click,view,(2,'end',0))
            if triple:
                for point in [(3,'start',1),(3,'solving',1),(3,'resolved',1),(3,'end',0)]:
                    resume_transition(page,click,view,point)
            resume_transition(page,click,view)
        settle()
        assert page.locator(f'.player-m-zone .card-entity[data-id="{SNAKE}"]').count() == (0 if triple else 1)
        assert not page.locator('[data-board-response]').count()
        assert sum(hand().values()) == (3 if triple else 4) and count('gy') == 4
        if triple:
            assert page.locator(f'.player-m-zone .card-entity[data-id="{TIGER}"]').count()==1
            view['resolved']={'hand':sum(hand().values()),'graveyard':count('gy'),'deck':count('deck')}
        capture('resolved')
        return

    if scenario == 'chain':
        play(JINN, creature=True)
        settle()
        play(BOOK)
        dock()

        def target():
            click('.player-m-zone.board-decision-target')
            confirm('.board-decision-confirm',15,'SELECT_CARD')

        target()
        dock()
        assert page.locator('.duel-chain-current .duel-link').count() == 1
        assert page.locator('.player-m-zone[data-chain-target="1"]').count() == 1
        for code in (RUSH, LANCE):
            assert page.locator(held(code) + '[data-board-response="EFFET"]').count() == 1
        assert page.locator('.board-priority-pass').is_visible()
        assert not page.locator('.board-trigger-decline').count()
        assert page.locator('.chain-guide [data-link="1"] .chain-guide-beam').count() == 1
        capture('chain1')
        confirm(held(RUSH) + '.board-decision-target',16,'SELECT_CHAIN')
        dock()
        if board.dock_title(page) == 'CHOISIR LA ZONE':
            click('.player-s-zone.board-decision-target')
            click('.board-decision-confirm')
            dock()
        target()
        dock()
        assert page.locator('.duel-chain-current .duel-link-index').all_text_contents() == ['2', '1']
        assert page.locator('.player-m-zone[data-chain-target="2·1"]').count() == 1
        assert page.locator('.player-s-zone[data-chain-source]').count() == 2
        assert page.locator(held(LANCE) + '.board-decision-target').count() == 1
        def guides():
            page.wait_for_function('''() => {
              const svg = document.querySelector('.chain-guide')
              if (!svg || getComputedStyle(svg).pointerEvents !== 'none') return false
              const lines = [...svg.querySelectorAll('.chain-guide-beam')]
              const end = document.querySelector('[data-chain-target="2·1"]').getBoundingClientRect()
              const inside = (p, r) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
              return lines.length === 2 && lines.every(path => {
                const source = document.querySelector('[data-chain-source="' + path.parentNode.dataset.link + '"]')
                const point = t => path.getPointAtLength(t * path.getTotalLength()).matrixTransform(path.getScreenCTM())
                return source && path.getTotalLength() > 5 &&
                  inside(point(0), source.getBoundingClientRect()) && inside(point(1), end)
              })
            }''', timeout=6500)
        guides()
        if view.get('resumeRequested'):
            from board_resume_check import reload_prompt
            reload_prompt(page,click,view,'SELECT_CHAIN')
            assert page.locator('.duel-chain-current .duel-link-index').all_text_contents() == ['2','1']
            assert page.locator('.player-m-zone[data-chain-target="2·1"]').count() == 1
        capture('chain2')
        view['projectedLinks'] = 2
        view['guideViews'] = []
        for mode in ('arena','real','compact'):
            click('.board-chain-view' if touch else '#btn-toggle-view')
            ui.wait_until(page, '''mode => {
              const toggle = document.querySelector('#btn-toggle-view')
              return toggle.dataset.viewMode === mode && toggle.getAttribute('aria-busy') !== 'true'
            }''', mode, timeout=60)
            page.wait_for_function('''() => !document.querySelector('#duel-board')
              .getAnimations({subtree:true}).some(a => a.transitionProperty === 'height' && a.playState === 'running')''')
            guides()
            assert page.locator(held(LANCE) + '.board-decision-target').count() == 1
            assert page.locator('.duel-chain-current .duel-link-index').all_text_contents() == ['2', '1']
            view['guideViews'].append(mode)
            if mode != 'compact':
                capture('chain-' + mode)
        if transitions:
            capture_transition(page,1,'solving',2)
        confirm('.board-priority-pass:has-text("PASSER LA PRIORITÉ")',16,'SELECT_CHAIN')
        if transitions:
            for point in [(1,'resolved',2),(1,'solving',1),(1,'resolved',1),(1,'end',0),None]:
                resume_transition(page,click,view,point)
        settle()
        click('#duel-chain-history summary')
        capture('history')
        history = page.locator('#duel-chain-history')
        view['history'] = history.inner_text()
        assert history.locator('[data-resolution=resolved]').count() == 2
        assert history.locator('.duel-link-index').all_text_contents() == ['2', '1']
        assert not page.locator('[data-chain-source], [data-chain-target], .duel-chain-current, [data-board-response], .chain-guide').count()
        assert page.locator('.player-m-zone .placed-facedown').count() == 1
        assert hand()[LANCE] == 1 and count('gy') == 2
        return

    gold, harpie, robina = '75500286', '76812113', '18940725'
    assert hand()[gold] and hand()[harpie] and not hand()[robina]
    click(f'#player-hand .card-entity[data-id="{gold}"]')
    click('.player-s-zone.active-zone')
    click('#btn-action-faceup')
    board.wait_dock(page, 'CHOISIR LES CARTES')
    click('#player-deck-zone.board-decision-target')
    search = page.locator('#board-decision-prompt input[type="search"]')
    search.fill('Robina')
    click('.board-pile-option[aria-label*="Robina"]')
    click('.board-decision-confirm')
    settle()
    assert count('banished') == 1 and not hand()[robina]
    capture('banished')
    click(f'#player-hand .card-entity[data-id="{harpie}"]')
    click('.player-m-zone.active-zone')
    click('#btn-action-faceup')
    board.wait_dock(page)
    capture('trigger')
    panel = page.locator('#board-decision-prompt')
    view['prompt'] = panel.inner_text()
    assert 'Robina' in view['prompt'] and 'déclencheur' in view['prompt']
    assert page.locator('#player-banished-zone.board-decision-target').count() == 1
    click('#player-banished-zone.board-decision-target')
    assert page.locator('.board-effect-accept').evaluate('e => e === document.activeElement')
    assert not page.locator('[data-board-response]').count()
    capture('offered')
    assert count('banished') == 1 and not hand()[robina]
    click('.board-decision-option:has-text("OUI")')
    settle()
    capture('resolved')
    assert hand()[robina] == 1 and count('banished') == 0
    assert page.locator(f'.player-m-zone .card-entity[data-id="{harpie}"]').count() == 1
    assert count('gy') == 1 and count('deck') == 34


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, action='append')
    parser.add_argument('--resume', action='store_true', help='Reload with a journal filter or a pending Chain response')
    parser.add_argument('--transitions', action='store_true', help='Reload successively while the Chain resolves')
    parser.add_argument('scenario', choices=OPENING)
    args = parser.parse_args()
    scenario = args.scenario
    if args.transitions and (args.resume or scenario not in ('chain','simultaneous','triple','payment')):
        parser.error('--transitions requires chain, simultaneous, triple or payment without --resume')
    if args.resume and scenario not in ('hud','zones','chain','simultaneous'):
        parser.error('--resume requires hud, zones, simultaneous or chain')
    args.output = args.output or ROOT.parent / f'board-{scenario}-audit'
    args.output.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'scenario': scenario, 'assets': piles.fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                    args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for width in args.width or ([1440, 390, 320] if scenario == 'hud' else [1440, 390]):
                height, touch = (844, True) if width < 500 else (1000, False)
                view = {'width': width, 'height': height, 'touch': touch}
                if args.transitions:
                    view['transitionsRequested'] = True
                if args.resume:
                    view['resumeRequested'] = True
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion='reduce')
                page = context.new_page()
                page.set_default_timeout(45000)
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
