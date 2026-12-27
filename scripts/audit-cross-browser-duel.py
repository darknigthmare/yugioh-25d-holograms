#!/usr/bin/env python3
"""Round-trip pending native Duel choices between clean profiles via actual downloads and imports."""
import argparse
from contextlib import contextmanager, ExitStack
import importlib.util
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def script(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name+'.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


xyz = script('audit-board-xyz')
transfer = script('audit-duel-transfer')
board, ui = xyz.board, xyz.ui
STORE = "localStorage.getItem('ygo_active_duel_v1')"


def saved(page):
    raw = page.evaluate(STORE)
    assert raw
    return json.loads(raw.partition(':')[2])


def pending(page, case):
    state = saved(page)
    record, selection = state['record'], state.get('selection')
    if case == 'targets':
        # The core consumes each SELECT_UNSELECT_CARD click. No UI draft
        # may duplicate the first answer or submit the second target.
        assert state['mode'] == 'strict' and not selection and record['pending'] == 26
        assert record['steps'][-1][1] == dict(type=7, index=0)
        assert page.locator('#btn-end-turn').is_disabled()
        assert page.locator('.player-m-zone[data-index="0"].board-decision-selected').count() == 1
        assert page.locator('.opponent-m-zone[data-index="0"].board-decision-target[aria-pressed=false]').count() == 1
        assert page.locator('.board-pick').count() == 1
        return record, selection
    assert state['mode'] == 'strict' and record['trace'] == selection['trace']
    assert selection['kind'] == 'SELECT_CARD' and page.locator('#btn-end-turn').is_disabled()
    if case == 'xyz':
        item = page.locator('.board-xyz-material[aria-pressed=true]')
        assert item.count() == 1 and item.get_attribute('data-number') == '2'
        assert 'Mammoth Graveyard' in item.get_attribute('aria-label')
        assert page.locator('.board-xyz-confirm').is_enabled()
        assert 'Adv. M1 → M1' in page.locator('.board-xyz-confirm').text_content()
        assert page.locator('.public-xyz-badge').all_text_contents() == ['Xyz 2', 'Xyz 2']
        assert len(selection['values']) == 1
    else:
        if not page.locator('.board-pile-option').count():
            board.click(page, '#player-deck-zone.board-decision-target')
        order = page.locator('.board-pile-option[aria-pressed=true]').evaluate_all('els=>els.map(e=>e.dataset.decisionOrder)')
        assert order == ['2', '1'], order
        assert page.locator('.board-decision-confirm').is_enabled()
        assert page.locator('#player-deck-count').inner_text() == '35'
        assert len(selection['values']) == 2
    return record, selection


def download(page, case):
    before = pending(page, case)
    page.reload(wait_until='domcontentloaded')
    payload = transfer.export_saved_duel(page)
    state = saved(page)
    assert (state['record'], state.get('selection')) == before
    return payload, before


def start(page, case, url, output):
    if case in ('targets', 'xyz'):
        view = dict(width=1440, height=1000, touch=False, transfer='cross', resumeMaterial=False,
                    exportFirstTarget=case == 'targets')
        return xyz.run(page, url, output, view, export_pending=lambda p: download(p, case))
    deck = xyz.piles.fixture(True)
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(deck))});")
    page.goto(url, wait_until='domcontentloaded')
    page.check('input[name="game-mode"][value="strict"]')
    board.click(page, '[data-deck-id="custom"]')
    ui.wait_until(page, '()=>!document.querySelector("#btn-start-duel").disabled', timeout=60)
    assert page.inner_text('#deck-validity-badge') == 'Deck valide'
    board.click(page, '#btn-start-duel')
    board.click(page, '#decision-options button:has-text("JE COMMENCE")')
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page, [])
    board.click(page, '#btn-native-actions')
    board.click(page, '#player-hand .board-decision-target[data-id="31786629"]')
    board.wait_dock(page, 'CHOISIR LES CARTES')
    board.click(page, '#player-deck-zone.board-decision-target')
    choices = page.locator('.board-pile-option')
    choices.nth(1).click()
    choices.nth(0).click()
    return download(page, case)


def resolve(page, case):
    if case == 'targets':
        other = '.opponent-m-zone[data-index="0"].board-decision-target'
        board.click(page, other)
        board.wait_dock(page, 'PILE DE DÉPART')
        board.click(page, other)
        board.click(page, '.board-decision-confirm')
        board.wait_dock(page, 'TRANSFERT XYZ · Adv. M1 → M1')
        board.click(page, other)
        board.click(page, '.board-xyz-material[data-number="2"]')
        pending(page, 'xyz')
    if case in ('targets', 'xyz'):
        page.click('.board-xyz-confirm')
        board.settle(page, [])
        stacks = []
        for side in ['player', 'opponent']:
            host = page.locator(f'.{side}-m-zone[data-index="0"]')
            host.focus()
            names = page.locator('#inspector-display .public-material-list li').all_text_contents()
            assert host.locator('.public-xyz-badge').inner_text().strip() == f'Xyz {len(names)}'
            stacks.append(names)
        assert [len(stack) for stack in stacks] == [3, 1], stacks
        assert 'Mammoth Graveyard' in stacks[0][2]
        notices = [s for s in page.locator('.duel-zone-record li').all_text_contents() if 'Transfert de Matériel Xyz' in s]
        assert len(notices) == 1 and 'sans effet' not in notices[0], notices
        return dict(stacks=[3, 1], material=2, receipts=len(notices))
    page.click('.board-decision-confirm')
    board.settle(page, [])
    assert page.locator('#player-hand .card-entity[data-id="31786629"]').count() == 2
    assert page.inner_text('#player-deck-count') == '33' and page.inner_text('#player-gy-count') == '1'
    return dict(order=[2, 1], copies=2, deck=33)


def verify_response(page, case, before):
    # Check the ordered native answer itself. A UI-only check could miss
    # swapped copies of the same card or repeated confirmation on resume.
    record, selection = before
    state = saved(page)
    assert not state.get('selection')
    after = state['record']['steps']
    n = len(record['steps'])
    assert after[:n] == record['steps'] and after[n][0] == record['trace']
    replies = [entry[1] for entry in after[n:]]
    if case == 'targets':
        assert replies[0] == dict(type=7,index=0)
        assert [r['indicies'] for r in replies if r['type'] == 5] == [[1],[1]]
    else:
        expected = [int(i) for i in selection['values']]
        assert replies[0] == dict(type=5,indicies=expected)
        assert sum(r['type'] == 5 for r in replies) == 1
    return state['record']['trace']


def audit(options, report):
    url = options.url.rstrip('/')+'/'
    assert urlsplit(url).scheme in ('http', 'https') and urlsplit(url).hostname in ('localhost','127.0.0.1')
    output = options.output
    with sync_playwright() as pw, ExitStack() as stack:
        browsers = {}
        for name in ['chromium', 'firefox', 'webkit']:
            engine = getattr(pw, name)
            executable = options.chromium if name == 'chromium' else engine.executable_path
            args = ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if name == 'chromium' else []
            browser = engine.launch(headless=True, executable_path=executable, args=args)
            stack.callback(browser.close)
            browsers[name] = browser
            report['versions'][name] = browser.version

        @contextmanager
        def profile(name, label):
            print(label, flush=True)
            ctx = browsers[name].new_context(viewport=dict(width=1440,height=1000), reduced_motion='reduce', service_workers='block')
            try:
                page = ctx.new_page()
                page.set_default_timeout(100000)
                page.on('pageerror', lambda e: report['errors'].append(str(e)[:320]))
                page.route(re.compile('^(?!'+re.escape(url)+')'), lambda r: r.abort())
                page.add_init_script("localStorage.setItem('ygo_real_resolution','eco')")
                yield page
                assert not report['errors'], report['errors']
            except Exception:
                print(page.evaluate("""()=>['duel-transfer-status','duel-resume-error','board-decision-title','board-decision-status'].map(id=>document.getElementById(id)?.textContent)"""), flush=True)
                page.screenshot(path=output/'failure.jpg', quality=82)
                raise
            finally:
                ctx.close()

        for case in options.case or ['pair', 'xyz', 'targets']:
            if options.reuse:
                payload = (output/(case+'.json')).read_bytes()
                src = json.loads(json.loads(payload)['duel'].partition(':')[2])
                before = src['record'], src.get('selection')
            else:
                with profile('chromium', 'Preparing '+case) as page:
                    payload, before = start(page, case, url, output)
                    (output/(case+'.json')).write_bytes(payload)
            ready = {'pair':'#player-deck-zone.board-decision-target', 'xyz':'.board-xyz-material',
                     'targets':'.player-m-zone[data-index="0"].board-decision-selected'}[case]
            resolved = None
            # Every import is in a new empty profile. Reload without confirming
            # to carry the exact same pending decision to the next browser.
            for cycle in [('firefox','webkit'),('webkit','firefox')]:
                incoming = payload
                origin = 'chromium'
                for target in (*cycle, 'chromium'):
                    name = f'{case}-{origin}-{target}'
                    with profile(target, name) as page:
                        page.goto(url, wait_until='domcontentloaded')
                        page.wait_for_selector('#btn-start-duel')
                        assert page.evaluate(STORE) is None
                        page.once('dialog', lambda d: d.accept())
                        transfer.upload_duel(page, incoming)
                        page.wait_for_selector('#btn-resume-duel')
                        assert page.evaluate(STORE) == json.loads(incoming)['duel']
                        page.click('#btn-resume-duel')
                        page.wait_for_selector('#start-modal', state='hidden')
                        page.wait_for_selector(ready)
                        assert pending(page, case) == before
                        page.screenshot(path=output/(name+'.jpg'), quality=82)
                        if target != 'chromium':
                            incoming, check = download(page, case)
                            assert check == before
                            page.click('#btn-resume-duel')
                            page.wait_for_selector('#start-modal', state='hidden')
                            page.wait_for_selector(ready)
                            assert pending(page, case) == before
                        result = resolve(page, case)
                        trace = verify_response(page, case, before)
                        assert resolved is None or resolved == trace, (resolved, trace)
                        resolved = trace
                        report['checks'].append(dict(case=case, origin=origin, target=target,
                                                     trace=before[0]['trace'], resolved=trace, **result))
                        origin = target


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--url', default='http://127.0.0.1:5187/')
    args.add_argument('--output', type=Path, required=True)
    args.add_argument('--case', choices=['pair','xyz','targets'], action='append')
    args.add_argument('--chromium', default=shutil.which('chromium'))
    args.add_argument('--reuse', action='store_true', help='Use previously exported local test fixtures')
    options = args.parse_args()
    options.output.mkdir(exist_ok=True,parents=True)
    report = dict(ok=False, versions={}, checks=[], errors=[])
    try:
        audit(options, report)
        report['ok'] = True
    finally:
        (options.output/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
