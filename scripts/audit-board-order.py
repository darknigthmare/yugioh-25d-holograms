#!/usr/bin/env python3
"""Reorder the top six cards in a TCG Advanced duel, then draw them in pairs.

Only the registered Deck and the isolated browser's RNG are deterministic.
The test never reads the Deck, issues a core command or calls an application hook.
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
MELT, TRADE, BLUE = '66059345', '38120068', '89631139'
OPENING = [MELT, BLUE, TRADE, TRADE, TRADE]
TOP = ['5405694', '97590747', '72989439', '14898066', '46986414', '74677422']
ORDER = [2, 5, 0, 4, 1, 3]
DOCK = '#board-decision-prompt'
PILE = '.board-pile-option'
CONFIRM = f'{DOCK} .board-decision-confirm'
KEEP = f'{DOCK} .board-order-keep'
UNDO = f'{DOCK} .board-order-undo'
DECK = '#player-deck-zone.board-decision-target'
TITLE = 'ORDONNER LES CARTES'


def fixture():
    deck = piles.fixture(False)
    # The deterministic opening is followed by these six excavated cards.
    # Both of the first two pairs include a Level 8 to discard for the
    # next Trade-In, even after our permutation.
    for index, code in zip([25, 4, 18, 14, 11, 24, 26, 39, 10, 15, 17], OPENING + TOP):
        deck['main'][index] = code
    assert len(deck['main']) == 40 and max(Counter(deck['main']).values()) <= 3
    return deck


def luminance(rgb):
    """WCAG relative luminance for the button's opaque sRGB foreground and background."""
    assert rgb.startswith('rgb('), rgb
    channels = [int(n) / 255 for n in rgb[4:-1].split(',')]
    return sum(weight * (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)
               for weight, v in zip((.2126, .7152, .0722), channels))


def run(page, url, out, view, baseline, keep):
    touch = view['touch']
    page.set_default_timeout(45000)
    view.update(stages=[], pageErrors=[], nativeFailures=[], trace=[], draws=[])
    page.on('pageerror', lambda error: view['pageErrors'].append(str(error)[:500]))
    page.on('requestfailed', lambda request: view['nativeFailures'].append(urlsplit(request.url).path)
            if '/native/' in request.url else None)
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(fixture()))});")
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def capture(stage):
        assert not page.locator('#decision-modal, #public-zone-modal, #extra-deck-modal').filter(visible=True).count()
        assert not page.evaluate('document.body.scrollWidth > innerWidth')
        board.capture(page, out, stage, view)
        if page.locator(PILE).count():
            layout = page.locator(DOCK).evaluate("""dock => {
                const limits = dock.getBoundingClientRect();
                const button = dock.querySelector('.board-decision-confirm');
                const confirm = button?.getBoundingClientRect();
                const clipped = [...dock.querySelectorAll('.board-pile-option')].filter(button => {
                    const rect = button.getBoundingClientRect();
                    return [...button.children].some(child => {
                        const r = child.getBoundingClientRect();
                        return r.top < rect.top - 1 || r.bottom > rect.bottom + 1 ||
                            r.left < rect.left - 1 || r.right > rect.right + 1;
                    });
                }).map(button => button.getAttribute('aria-label'));
                const confirmVisible = confirm && confirm.top >= Math.max(0, limits.top - 1)
                    && confirm.bottom <= Math.min(innerHeight, limits.bottom + 1)
                    && confirm.left >= Math.max(0, limits.left - 1)
                    && confirm.right <= Math.min(innerWidth, limits.right + 1);
                const confirmClickable = confirmVisible && button.contains(document.elementFromPoint(
                    confirm.left + confirm.width / 2, confirm.top + confirm.height / 2));
                const style = button && getComputedStyle(button);
                return {clipped, confirmVisible, confirmClickable,
                    text: style?.color, surface: style?.backgroundColor};
            }""")
            view['stages'][-1]['layout'] = layout
            if not baseline:
                assert not layout['clipped'], layout
            if stage == 'complete':
                # A Playwright click auto-scrolls its target into view and
                # could otherwise hide an inaccessible confirmation button.
                assert layout['confirmVisible'] and layout['confirmClickable'], layout
                light, dark = sorted((luminance(layout['text']), luminance(layout['surface'])), reverse=True)
                layout['contrast'] = (light + 0.05) / (dark + 0.05)
                assert layout['contrast'] >= 4.5, layout

    def count(name):
        return int(page.locator(f'#player-{name}-count').inner_text())

    def hand():
        return page.locator('#player-hand .card-entity').evaluate_all('cards=>cards.map(c=>String(Number(c.dataset.id)))')

    def activate(code, zone):
        click(f'#player-hand .card-entity[data-id="{code}"]')
        destination = f'.card-zone[data-side="player"][data-zone-type="{zone}"]'
        click(destination + '.active-zone')
        click('#btn-action-faceup')
        page.locator('#action-modal').wait_for(state='hidden')
        board.wait_dock(page)
        if board.dock_title(page) == 'CHOISIR LA ZONE':
            click(destination + '.board-decision-target')
            click(CONFIRM)

    def buttons():
        return page.locator(PILE).evaluate_all("""buttons=>buttons.map(b=>({
            name:b.getAttribute('aria-label'), id:b.querySelector('img')?.src.split('/').pop().split('.')[0],
            pressed:b.getAttribute('aria-pressed'), order:b.dataset.decisionOrder
        }))""")

    def open_pile(remaining):
        page.locator(DECK).wait_for(state='visible')
        if not page.locator(PILE).count():
            click(DECK)
        page.locator(PILE).first.wait_for(state='visible')
        data = buttons()
        assert Counter(item['id'] for item in data) == Counter(remaining), data
        assert all(item['name'] for item in data)
        ui.wait_until(page, """() => [...document.querySelectorAll('.board-pile-option img')].every(
            img => img.complete && img.naturalWidth > 0 && new URL(img.src).origin === location.origin)""")
        assert page.locator(DECK).get_attribute('aria-expanded') == 'true'
        assert page.locator('#btn-end-turn').is_disabled() and page.locator('#btn-next-phase').is_disabled()
        assert not page.locator('#decision-modal').is_visible()

    def choose(code):
        click(f'{PILE}:has(img[src$="/{code}.jpg"])')

    def sequential():
        remaining = TOP.copy()
        for index, code in enumerate(expected):
            board.wait_dock(page, TITLE)
            open_pile(remaining)
            if not index:
                capture('sequential')
            view['trace'].append({'position': index + 1, 'code': code})
            choose(code)
            remaining.remove(code)

    def check_ranks(chosen):
        items = buttons()
        assert len(items) == 6
        assert page.locator(CONFIRM).is_enabled() == (len(chosen) == 6)
        assert page.locator(KEEP).is_enabled() == (len(chosen) == 0)
        assert page.locator(UNDO).is_enabled() == bool(chosen)
        assert page.locator('#btn-end-turn').is_disabled()
        assert not page.locator('#decision-modal').is_visible()
        assert count('deck') == 35 and count('gy') == 0
        preview = page.locator(f'{DOCK} .board-order-entry').all_text_contents()
        assert preview == [labels[code] for code in chosen], preview
        for item in items:
            code = item['id']
            assert item['pressed'] == ('true' if code in chosen else 'false'), item
            rank = str(chosen.index(code) + 1) if code in chosen else None
            assert item.get('order') == rank, item
            if rank:
                assert f'position {rank}' in item['name'], item
        view['trace'].append({'ranks': chosen.copy()})

    def reorder():
        open_pile(TOP)
        labels.update({item['id']: item['name'] for item in buttons()})
        check_ranks([])
        capture('excavated')
        choose(expected[-1])
        check_ranks([expected[-1]])
        click(UNDO)
        check_ranks([])
        if keep:
            click(KEEP)
            return
        for rank, code in enumerate(expected, 1):
            if rank == 2:
                # A third card inserted in the middle can be removed. Ranks
                # and the accessible summary must close the gap immediately.
                choose(expected[-1])
                choose(code)
                check_ranks([expected[0], expected[-1], code])
                choose(expected[-1])
            else:
                choose(code)
            check_ranks(expected[:rank])
            if rank == 2:
                if view.get('resumeRequested'):
                    from board_resume_check import reload_prompt
                    reload_prompt(page,click,view,'SORT_CARD',ORDER[:rank])
                    board.wait_dock(page,TITLE)
                    open_pile(TOP)
                    check_ranks(expected[:rank])
                capture('partial')
                # Closing the pile is a navigation action, never a payment or
                # a request to keep the original order.
                if touch:
                    click('.board-decision-back')
                else:
                    page.keyboard.press('Escape')
                    page.keyboard.press('Escape')
                assert board.dock_title(page) == TITLE
                assert not page.locator(PILE).count()
                open_pile(TOP)
                check_ranks(expected[:rank])
            if rank == 3 and not touch:
                # The optional list shares the in-progress permutation. Make
                # a genuine edit there, then finish on the playmat.
                click('.board-decision-fallback')
                page.locator('#decision-modal').wait_for(state='visible')
                assert page.locator('#decision-options .board-order-entry').all_text_contents() == [
                    labels[item] for item in expected[:rank]]
                assert page.locator('#decision-options .board-decision-confirm').is_disabled()
                assert not page.locator('#btn-decision-cancel').is_visible()
                click('#decision-options .board-order-undo')
                if view.get('resumeRequested'):
                    from board_resume_check import reload_prompt
                    reload_prompt(page,click,view,'SORT_CARD',ORDER[:rank-1])
                    board.wait_dock(page,TITLE)
                else:
                    click('.decision-return-board')
                page.locator('#decision-modal').wait_for(state='hidden')
                open_pile(TOP)
                check_ranks(expected[:rank - 1])
                choose(code)
                check_ranks(expected[:rank])
        if touch:
            assert not page.locator('#decision-options .board-order-list').count()
        capture('complete')
        if view.get('resumeRequested'):
            from board_resume_check import capture_confirmation, resume_confirmation
            capture_confirmation(page,25)
        click(CONFIRM)
        if view.get('resumeRequested'):
            resume_confirmation(page,click,view,'SORT_CARD')

    page.locator('input[name="game-mode"][value="strict"]').check()
    click('[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.locator('#deck-validity-badge').inner_text() == 'Deck valide'
    assert page.locator('input[name="game-mode"][value="strict"]').is_checked()
    click('#btn-start-duel')
    click('#decision-options button:has-text("JE COMMENCE")')
    page.locator('#start-modal').wait_for(state='hidden')
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page, view['trace'], touch)
    assert Counter(hand()) == Counter(OPENING), hand()
    activate(MELT, 'field')
    board.wait_dock(page, TITLE)
    expected = view['expected'] = TOP if keep else [TOP[index] for index in ORDER]
    labels = {}
    assert count('deck') == 35
    if baseline:
        sequential()
    else:
        reorder()
    board.settle(page, view['trace'], touch)
    assert count('deck') == 35 and count('gy') == 0
    assert page.locator(f'.card-zone[data-side="player"][data-zone-type="field"] .card-entity[data-id="{MELT}"]').count() == 1
    capture('ordered')

    for index in range(3):
        cost = BLUE if index == 0 else expected[2 * index - 2]
        before = hand()
        before.remove(TRADE)
        before.remove(cost)
        activate(TRADE, 'spell')
        board.wait_dock(page, 'CHOISIR LES CARTES' if baseline else 'CARTES À DÉFAUSSER')
        target = '#player-hand .board-decision-target'
        assert page.locator(target).count() == 1
        assert str(int(page.locator(target).get_attribute('data-id'))) == cost
        click(target)
        if view.get('resumeRequested'):
            from board_resume_check import capture_confirmation, resume_confirmation
            capture_confirmation(page,15)
        click(CONFIRM)
        if view.get('resumeRequested'):
            resume_confirmation(page,click,view,'SELECT_CARD')
            assert view['confirmed'][-1]['action'] == 'discard'
        board.settle(page, view['trace'], touch)
        after = hand()
        drawn = [code for code in after if code not in before]
        view['draws'].append({'cost': cost, 'hand': after, 'drawn': drawn})
        assert Counter(after) == Counter(before + expected[2 * index:2 * index + 2]), view['draws']
        assert drawn == expected[2 * index:2 * index + 2], view['draws']
        assert count('deck') == 33 - 2 * index and count('gy') == 2 * (index + 1)
        capture(f'draw-{index + 1}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, action='append')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--baseline', action='store_true', help='Check the former sequential interface')
    mode.add_argument('--resume', action='store_true', help='Reload with a partial card order')
    mode.add_argument('--keep', action='store_true', help='Keep the original order instead of rearranging it')
    args = parser.parse_args()
    scenario = 'sequential' if args.baseline else 'keep' if args.keep else 'reorder'
    out = args.output or ROOT.parent / f'board-order-{scenario}'
    out.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'scenario': scenario, 'assets': piles.fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                    args=['--no-sandbox'])
        try:
            for width in args.width or [1440, 390]:
                height, touch = (844, True) if width < 500 else (1000, False)
                view = {'width': width, 'height': height, 'touch': touch}
                if args.resume: view['resumeRequested'] = True
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion='reduce')
                page = context.new_page()
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', out, view, args.baseline, args.keep)
                    assert not page.locator('.board-decision-target, .board-pile-option').count()
                    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == fixture()
                    view['cspViolations'] = page.evaluate('window.__auditCspViolations||[]')
                    assert not any(view[key] for key in ('pageErrors', 'nativeFailures', 'cspViolations'))
                except Exception as error:
                    page.screenshot(path=str(out / f'failure-{width}.png'), animations='disabled')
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
    print(f"Verified {scenario} and all six draws on {len(report['viewports'])} viewport(s).")


if __name__ == '__main__':
    main()
