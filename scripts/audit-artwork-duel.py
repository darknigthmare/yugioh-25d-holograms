#!/usr/bin/env python3
"""Verify the bundled art on a real hand, a Normal Summon and a face-down Trap."""
import importlib.util
import json
from pathlib import Path


def helper(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name+'.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


actions = helper('audit-token-actions')
piles = helper('audit-board-piles')
board = piles.board


def check(page, url, width, output):
    deck = piles.fixture(False)
    codes = ['645087','14470845','904185','1799464','2625939']
    for index, code in zip([11,14,18,4,25],codes):
        deck['main'][index] = code
    errors, trace = [], []
    touch = width < 500
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(piles.ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(deck))});")
    page.add_init_script("""window.csp = [];
      addEventListener('securitypolicyviolation', e => csp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(60000)
    page.goto(url, wait_until='domcontentloaded')

    def click(selector):
        board.click(page,selector,touch)

    def verify():
        assert not errors and not page.evaluate('csp'), [errors,page.evaluate('csp')]
        assert not page.locator('#opponent-hand .local-artwork, .concealed-card .local-artwork, .face-down .local-artwork').count()

    page.locator('input[name="game-mode"][value="strict"]').check()
    click('[data-deck-id="custom"]')
    page.wait_for_selector('#btn-start-duel:enabled')
    assert page.inner_text('#deck-validity-badge') == 'Deck valide'
    assert page.locator('#builder-my-deck-list .local-artwork[data-source="bundled"]').count() == 5
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page,trace,touch)
    for code in codes:
        node = page.locator(f'#player-hand .card-entity[data-id="{code}"] .local-artwork')
        assert node.count() == 1, code
        assert code+'.jpg' in node.evaluate("e=>getComputedStyle(e).backgroundImage")
    verify()
    page.screenshot(path=output/f'main-{width}.png',animations='disabled')
    board.place(page,'645087','monster',touch,trace)
    unit = '.card-zone[data-side=player] .card-entity[data-id="645087"] .local-artwork'
    assert page.locator(unit).count() == 1
    click('#player-hand .card-entity[data-id="14470845"]')
    zone = '.card-zone[data-side="player"].active-zone'
    click(zone)
    page.wait_for_selector('#action-modal')
    click('#btn-action-facedown')
    page.locator('#action-modal').wait_for(state='hidden')
    board.settle(page,trace,touch)
    verify()
    assert page.locator('#player-hand .card-entity').count() == 3
    assert page.locator('.card-zone[data-side=player] .card-inner.face-down').count() == 1
    assert page.locator(unit).count() == 1
    page.screenshot(path=output/f'plateau-{width}.png',animations='disabled')
    return dict(width=width, hand=codes, summoned='645087', setTrapMasked=True, errors=errors)


if __name__ == '__main__':
    actions.run_browser(check, __doc__)
