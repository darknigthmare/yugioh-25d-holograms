#!/usr/bin/env python3
"""Check direct and targeted attacks against a live opposing monster in TCG Advanced.

Only the registered Deck and isolated shuffle are deterministic. All choices are
made through the compiled game's controls, with no engine access or hidden reads.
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

JINZO, NORMAL, TIMEGAZER = '32809211', '97590747', '20409757'
OPENING = [JINZO, NORMAL, '46986414', '89631139', '72989439', '74677422']
DIRECT = '#btn-attack-direct'
DEFENDER = f'.opponent-m-zone .card-entity[data-id="{TIMEGAZER}"]'
TARGET = '.opponent-m-zone.can-target'
PROMPTS = '#decision-modal, #board-decision-prompt, #action-modal'
# Direct Jinzo #7, Jinzo #7 into Timegazer Magician, La Jinn into Timegazer.
LIFE = {'direct': [8000, 7500], 'target': [7300, 8000], 'normal': [8000, 7400], 'mirror': [8000, 8000]}


def fixture(scenario):
    deck = piles.fixture(False)
    indices = [11, 14, 18, 4, 25, 24] if scenario == 'mirror' else [29, 28, 33, 36, 20, 30]
    for index, code in zip(indices, OPENING):
        deck['main'][index] = code
    assert len(deck['main']) == 40 and max(Counter(deck['main']).values()) <= 3
    return deck


def geometry(page):
    return page.locator(DIRECT).evaluate("""button => {
        const rect = button.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(button);
        const label = range.getBoundingClientRect();
        const lp = document.querySelector('#opponent-lp').getBoundingClientRect();
        const brand = document.querySelector('.title-container h1').getBoundingClientRect();
        const inside = r => r.left >= rect.left && r.right <= rect.right
            && r.top >= rect.top && r.bottom <= rect.bottom;
        const separate = (a, b) => a.right <= b.left || b.right <= a.left
            || a.bottom <= b.top || b.bottom <= a.top;
        return {
            width: innerWidth, rect: rect.toJSON(), label: label.toJSON(), lp: lp.toJSON(),
            titleClear: separate(brand, rect), labelClear: separate(label, lp),
            fits: inside(label) && inside(lp) && rect.left >= 0 && rect.right <= innerWidth,
            clickable: button.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)),
            bodyOverflow: document.body.scrollWidth > innerWidth,
        };
    }""")


def check_geometry(layout):
    assert layout['clickable'] and layout['rect']['height'] >= 44, layout
    assert layout['labelClear'] and layout['titleClear'], layout
    assert not layout['bodyOverflow'] and layout['fits'], layout


def drag_attack(page, monster, out, view):
    touch = view['touch']
    direct = view['scenario'] in ('direct', 'mirror')
    cdp = page.context.new_cdp_session(page) if touch else None
    def center(selector):
        r = page.locator(selector).bounding_box()
        return (r['x'] + r['width']/2, r['y'] + r['height']/2)

    def send(action, x=0, y=0):
        if touch:
            cdp.send('Input.dispatchTouchEvent', dict(type=action,
                touchPoints=[] if action in ('touchEnd', 'touchCancel') else [dict(x=x, y=y)]))
        elif action == 'touchStart':
            page.mouse.move(x, y)
            page.mouse.down()
        elif action == 'touchMove':
            page.mouse.move(x, y, steps=4)
        else:
            if action == 'touchCancel':
                page.keyboard.press('Escape')
            page.mouse.up()

    for cancel in (True, False):
        page.locator(monster).scroll_into_view_if_needed()
        x, y = center(monster)
        send('touchStart', x, y)
        send('touchMove', x+24, y-15)
        page.locator('.attack-guide').wait_for(timeout=3000)
        if cancel:
            send('touchCancel')
            assert not page.locator('.attack-guide, .attack-readout, .attacker-active, .can-target').count()
            assert page.locator('#opponent-lp').inner_text() == '8000'
            continue
        dest = DIRECT if direct else TARGET
        if touch and not direct:
            # A finger can pan the board at its edges while the destination
            # remains outside the narrow screen. Stop with the target in view.
            page.locator(dest).scroll_into_view_if_needed()
        send('touchMove', *center(dest))
        page.locator('.attack-guide.aimed').wait_for(timeout=3000)
        caption = page.locator('.attack-readout')
        view['readout'] = caption.inner_text()
        assert view['readout'] == {'direct': 'ATK 500 → Attaque directe', 'mirror': 'ATK 500 → Attaque directe',
                                  'target': 'ATK 500 → ATK 1200',
                                  'normal': 'ATK 1800 → ATK 1200'}[view['scenario']], view['readout']
        assert caption.evaluate('e => e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= innerWidth')
        assert page.locator(dest).evaluate("el=>el.classList.contains('attack-drop')")
        board.capture(page, out, view['scenario'] + '-aimed', view)
        send('touchEnd')
        assert not page.locator('.attack-guide, .attack-drop, .attack-readout').count()
    if cdp:
        cdp.detach()


def run(page, url, out, view, sweep):
    scenario, touch = view['scenario'], view['touch']
    attacker = NORMAL if scenario == 'normal' else JINZO
    monster = f'.player-m-zone .card-entity[data-id="{attacker}"]'
    page.on('pageerror', lambda error: view['errors'].append(str(error)[:500]))
    page.on('requestfailed', lambda r: view['errors'].append(urlsplit(r.url).path)
            if '/native/' in r.url else None)
    # The original shuffle gives the opponent Mirror Force. A second seed
    # keeps Timegazer in play without interrupting the normal damage step.
    page.add_init_script(ui.RNG_FIXTURE if scenario == 'mirror' else ui.RNG_FIXTURE.replace('0x9e3779b9', '571'))
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(fixture(scenario)))});")
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def hidden():
        button = page.locator(DIRECT)
        assert not button.is_visible() and button.is_disabled()
        assert button.get_attribute('data-attacker') is None

    def capture(stage):
        assert not page.locator(PROMPTS).filter(visible=True).count()
        assert not page.evaluate('document.body.scrollWidth > innerWidth')
        board.capture(page, out, f'{scenario}-{stage}', view)

    page.locator('input[name="game-mode"][value="strict"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    assert page.locator('input[name="game-mode"][value="strict"]').is_checked()
    click('#btn-start-duel')
    click('#decision-options button:has-text("ADVERSAIRE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page, view['trace'], touch)
    hand = page.locator('#player-hand .card-entity').evaluate_all('cards=>cards.map(c=>c.dataset.id)')
    assert Counter(hand) == Counter(OPENING), hand
    assert page.locator(DEFENDER).count() == 1
    hidden()
    board.place(page, attacker, 'monster', touch, view['trace'])
    assert page.locator(monster).count() == 1
    assert page.locator('#phase-main1[aria-current="step"]').count() == 1
    assert page.locator('#phase-main2').is_disabled()
    assert page.locator('#phase-battle').is_enabled()
    click('#phase-battle')
    board.settle(page, view['trace'], touch)
    assert page.locator('#phase-battle.active').count() == 1
    hidden()
    click(monster)
    assert page.locator('.attacker-active[aria-pressed="true"]').count() == 1
    assert page.locator('.can-target').count() == 1
    assert page.locator(f'{TARGET} .card-entity[data-id="{TIMEGAZER}"]').count() == 1
    view['targetLabel'] = page.locator(TARGET).get_attribute('aria-label')
    assert 'cible d’attaque légale' not in view['targetLabel']
    if scenario == 'normal':
        hidden()
    else:
        button = page.locator(DIRECT)
        assert button.is_visible() and button.is_enabled()
        assert 'Jinzo #7' in button.get_attribute('aria-label')
        assert button.get_attribute('data-attacker') == page.locator(monster).get_attribute('data-uid')
        click(monster)
        hidden()
        assert page.locator('.attacker-active, .can-target').count() == 0
        click(monster)
        if sweep and not touch and scenario == 'direct':
            view['geometry'] = []
            for width in (1920, 1440, 1366, 1351, 1350, 1280, 1100, 1051, 1050, 1024,
                          900, 768, 610, 601, 600, 500, 390, 360, 320):
                page.set_viewport_size({'width': width, 'height': 1000})
                page.wait_for_timeout(160)
                view['geometry'].append(geometry(page))
            page.set_viewport_size({'width': view['width'], 'height': view['height']})
            page.wait_for_timeout(300)
        view['layout'] = geometry(page)
        for layout in [view['layout'], *view.get('geometry', [])]:
            check_geometry(layout)
    capture('selected')
    if view['aim']:
        bar = page.locator('.battle-aim')
        source = page.locator('.attacker-active')
        stats = bar.locator('.battle-aim-stats')
        previous = bar.locator('.battle-aim-prev')
        step = bar.locator('.battle-aim-next')
        attack = bar.locator('.battle-aim-attack')
        expected = 'ATK 1800 → ATK 1200' if scenario == 'normal' else 'ATK 500 → ATK 1200'
        assert stats.inner_text() == expected
        assert page.locator(TARGET + '.battle-aimed').count() == 1
        assert step.is_visible() == previous.is_visible() == (scenario != 'normal')
        assert page.locator(TARGET).evaluate("""e=>{
            const r=e.getBoundingClientRect(),p=e.closest('#parallax-container').getBoundingClientRect();
            return r.left>=p.left && r.right<=p.right && r.top>=p.top && r.bottom<=p.bottom;
        }""")
        assert bar.evaluate("""e=>[...e.querySelectorAll('button:not([hidden])')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth
              && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })""")
        if touch:
            click('.battle-aim-cancel')
        else:
            source.focus()
            page.keyboard.press('Escape')
        assert not bar.is_visible() and not page.locator('.attacker-active, .battle-aimed').count()
        assert page.locator('#opponent-lp').inner_text() == '8000'
        if touch:
            click(monster)
        else:
            assert page.locator('.player-m-zone').filter(has=page.locator('[data-id="' + attacker + '"]')).evaluate(
                'e=>e===document.activeElement')
            page.keyboard.press('Enter')
            page.keyboard.press('Home')
            assert attack.evaluate('e=>e===document.activeElement')
        if scenario != 'normal':
            click('.battle-aim-next') if touch else page.keyboard.press('ArrowRight')
            assert stats.inner_text() == 'ATK 500 → Attaque directe'
            assert page.locator(DIRECT + '.battle-aimed').count() == 1
            capture('preview-direct')
            click('.battle-aim-prev') if touch else page.keyboard.press('ArrowLeft')
            assert stats.inner_text() == expected
            if scenario in ('direct', 'mirror'):
                click('.battle-aim-next') if touch else page.keyboard.press('End')
        view['aimReadout'] = stats.inner_text()
        assert page.locator('#opponent-lp').inner_text() == '8000'
        assert page.locator('#player-lp').inner_text() == '8000'
        click('.battle-aim-attack') if touch else page.keyboard.press('Enter')
        assert not bar.is_visible() and not page.locator('.battle-aimed').count()
    elif view['drag']:
        click(monster)
        drag_attack(page, monster, out, view)
    else:
        click(DIRECT if scenario in ('direct', 'mirror') else TARGET)
    if scenario == 'mirror':
        page.locator('#log-content .log-entry').filter(has_text='Attaque interrompue').last.wait_for(state='attached')
        view['interruption'] = board.facts(page)['publicLog']
        assert any('activation Force de Miroir' in line for line in view['interruption'])
    # No second yes/no or target prompt should intervene. Never supply one.
    ui.wait_until(page, """expected => ['player','opponent'].every((side, index) =>
        Number(document.querySelector('#'+side+'-lp').textContent) === expected[index])
        || document.querySelector('#board-decision-prompt')?.checkVisibility()
        || document.querySelector('#decision-modal').checkVisibility()""", LIFE[scenario], timeout=12)
    assert not page.locator(PROMPTS).filter(visible=True).count()
    board.settle(page, view['trace'], touch)
    assert [int(page.locator(f'#{side}-lp').inner_text()) for side in ('player', 'opponent')] == LIFE[scenario]
    hidden()
    assert not page.locator('.can-target, .attacker-active').count()
    assert page.locator(DEFENDER).count() == (scenario != 'normal')
    assert page.locator(monster).count() == (scenario not in ('target', 'mirror'))
    if scenario == 'direct':
        click(monster)
        hidden()
        assert not page.locator('.can-target, .attacker-active').count()
        assert page.locator('#opponent-lp').inner_text() == '7500'
    capture('resolved')
    if scenario == 'normal':
        assert page.locator('#phase-battle').is_disabled()
        assert page.locator('#phase-main2').is_enabled()
        click('#phase-main2')
        board.settle(page, view['trace'], touch)
        assert page.locator('#phase-main2[aria-current="step"]').count() == 1
        assert page.locator('#phase-end').is_enabled()
        assert not page.locator('button.phase-step:enabled:not(#phase-end)').count()
        capture('main2')
        view['phases'] = ['main1', 'battle', 'main2']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path, default=ROOT.parent / 'board-direct')
    parser.add_argument('--width', type=int, action='append')
    parser.add_argument('--scenario', choices=LIFE, action='append')
    parser.add_argument('--sweep', action='store_true')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--drag', action='store_true')
    mode.add_argument('--aim', action='store_true', help='Use the touch controls or keyboard to compare and choose targets')
    args = parser.parse_args()
    out = args.output
    out.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'assets': piles.fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
        try:
            for scenario in args.scenario or LIFE:
                for width in args.width or [1440, 390]:
                    height, touch = (844, True) if width < 500 else (1000, False)
                    view = {'scenario': scenario, 'width': width, 'height': height, 'touch': touch, 'drag': args.drag, 'aim': args.aim,
                            'stages': [], 'trace': [], 'errors': []}
                    report['viewports'].append(view)
                    context = browser.new_context(viewport={'width': width, 'height': height},
                                                  has_touch=touch, reduced_motion='reduce')
                    page = context.new_page()
                    try:
                        run(page, f'http://127.0.0.1:{server.server_port}', out, view, args.sweep)
                        assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == fixture(scenario)
                        view['cspViolations'] = page.evaluate('window.__auditCspViolations||[]')
                        assert not view['errors'] and not view['cspViolations']
                    except Exception as error:
                        page.screenshot(path=str(out / f'{scenario}-failure-{width}.png'), animations='disabled')
                        view['failureState'] = board.facts(page)
                        view['failure'] = str(error)[:1000]
                        raise
                    finally:
                        context.close()
            report['ok'] = True
        finally:
            browser.close()
            server.shutdown()
            (out / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(f"Verified {len(report['viewports'])} attack scenarios.")


if __name__ == '__main__':
    main()
