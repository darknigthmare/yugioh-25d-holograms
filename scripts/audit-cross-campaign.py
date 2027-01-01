#!/usr/bin/env python3
"""Transfer two suspended campaign Duels between browsers with existing notebooks.

Run with Playwright's three engines and --url pointing at a local game. Only
the initial save slots and source shuffle are fixtures. All actions including
discovering a souvenir, suspending, transferring and surrendering use the UI.
"""
import argparse
from contextlib import contextmanager
import importlib.util
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


spec = importlib.util.spec_from_file_location('arena', Path(__file__).with_name('audit-city-arena.py'))
arena = importlib.util.module_from_spec(spec)
spec.loader.exec_module(arena)
board, transfer = arena.board, arena.transfer
STORY = 'ygo_beacons_v1'
SOLO = 'ygo_solo_campaign_v1'
CITY = 'ygo_star_circuit_v1'
MISSION = 'first-formation'
DISTRICT = 'city-8-tribute-investment'
PORT = dict(x=1.8, z=7.85)
QUAY = dict(x=-130, z=-4.75)


def fixtures(case, source):
    # The receiving player already has a different story and a completed
    # tournament. Progress for the unrelated campaign must survive intact.
    city = arena.bay.record(not (source and case == 'city'))
    story = dict(arena.BEACONS)
    if source and case == 'story':
        story.update(spot=dict(x=-8.3, z=10.25), found=[])
    if not source and case == 'story':
        return {STORY: dict(story, found=[]), CITY: city}
    if source and case == 'city':
        city['practice'] = ['three-dragons-1', 'rank-four-2']
    return {STORY: story, SOLO: arena.SOLO, CITY: city}


@contextmanager
def profile(pw, options, case, engine, report, source=False):
    browser_type = getattr(pw, engine)
    path = options.chromium if engine == 'chromium' else browser_type.executable_path
    args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if engine == 'chromium' else []
    browser = browser_type.launch(executable_path=path, headless=True, args=args)
    try:
        report['versions'][engine] = browser.version
        page = browser.new_page(viewport=dict(width=1280, height=820), reduced_motion='reduce', service_workers='block')
        page.on('pageerror', lambda error: report['errors'].append(str(error)[:320]))
        page.route(re.compile('^(?!' + re.escape(options.url) + ')'), lambda route: route.abort())
        page.set_default_timeout(60000)
        if source:
            page.add_init_script(board.ui.RNG_FIXTURE)
        if case == 'city' or engine != 'chromium' or not options.webgl:
            page.add_init_script("""{
                const get = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function(type, ...args) {
                    return type.includes('webgl') ? null : get.call(this, type, ...args);
                };
            }""")
        page.add_init_script("""{
            localStorage.setItem('ygo_real_resolution','eco');
            for(const [key,value] of Object.entries(%s)) localStorage.setItem(key,JSON.stringify(value));
        }""" % json.dumps(fixtures(case, source)))
        page.goto(options.url, wait_until='domcontentloaded')
        page.wait_for_selector('#btn-start-duel')
        assert page.evaluate(arena.SAVE) is None
        yield page
        assert not report['errors'], report['errors']
    except Exception:
        print(page.locator('body').inner_text()[:1000], flush=True)
        page.screenshot(path=options.output / 'failure.jpg', quality=75)
        raise
    finally:
        browser.close()


def command(page, case, name):
    key = 'do' if case == 'story' else 'city'
    page.locator(f'#{case}-modal [data-{key}="{name}"]:visible').last.click()


def view(page, case, mode):
    page.wait_for_selector(f'#{case}-modal[data-view="{mode}"]:visible')


def main_phase(page):
    page.wait_for_selector('#player-hand .card-entity')
    board.settle(page, [], timeout=90)
    page.wait_for_selector('#btn-end-turn:visible:enabled')
    return page.evaluate("""()=>({
        hand:[...document.querySelectorAll('#player-hand .card-entity')].map(e=>e.dataset.id),
        field:[...document.querySelectorAll('.player-m-zone .card-entity')].map(e=>[e.closest('.player-m-zone').dataset.index, e.dataset.id]),
        status:document.querySelector('#campaign-duel-status').textContent,
        turn:document.querySelector('#duel-turn-number').textContent,
        counts:['#player-deck-count','#player-gy-count','#player-lp','#opponent-lp'].map(id=>document.querySelector(id).textContent)
    })""")


def start(page, case):
    page.click('#btn-' + case)
    if case == 'story':
        view(page, case, 'walk')
        command(page, case, 'act')
        view(page, case, 'talk')
        command(page, case, 'letter')
        command(page, case, 'route-0')
        command(page, case, 'follow')
        view(page, case, 'talk')
        command(page, case, 'deliver')
        assert 'Ruban de la jetée' in page.text_content('.voyage-talk')
        command(page, case, 'speak')
        command(page, case, 'brief')
    else:
        view(page, case, 'map')
        page.click('#city-modal [data-visit="8"]')
        view(page, case, 'talk')
        command(page, case, 'find-harbour')
        view(page, case, 'site')
        command(page, case, 'challenge-8')
        view(page, case, 'talk')
        command(page, case, 'prepare')
        view(page, case, 'prepare')
    command(page, case, 'duel')
    opening = main_phase(page)
    card = '14898066' if case == 'story' else '91152256'
    assert len(opening['hand']) == 5 and card in opening['hand']
    board.place(page, card, 'monster', False, [])
    original = main_phase(page)
    assert original['hand'] == [c for c in opening['hand'] if c != card]
    assert original['field'] == [['0', card]], original
    assert ('Première formation' if case == 'story' else 'Quai des départs') in original['status']
    page.click('#btn-settings')
    page.click('#btn-suspend-duel')
    page.wait_for_selector('#btn-resume-duel')
    payload = transfer.export_saved_duel(page)
    doc = json.loads(payload)
    saved = json.loads(doc['duel'].partition(':')[2])
    assert saved['mode'] == 'strict'
    assert saved['campaign']['id'] == (MISSION if case == 'story' else DISTRICT)
    if case == 'story':
        voyage = json.loads(doc['voyage'])
        assert voyage['travel']['letters']['memory-0']['delivered']
        assert voyage['travel']['spot'] == PORT
        assert voyage['campaign']['missions'][MISSION] == arena.SOLO['missions'][MISSION]
    else:
        city = json.loads(doc['circuit'])
        assert city['discoveries'] == ['harbour'] and city['spot'] == QUAY
        assert city['practice'] == ['three-dragons-1', 'rank-four-2']
    return payload, original


def notebook(page, case, count):
    page.click('#btn-' + case)
    if case == 'story':
        view(page, case, 'walk')
        command(page, case, 'map')
        view(page, case, 'map')
        panel = page.locator('.voyage-panel')
        assert f'{count}/12 lentilles · {count}/3 archives · {count}/3 souvenirs' in panel.text_content()
        command(page, case, 'quests')
        view(page, case, 'quests')
        assert ('Ruban de la jetée' in panel.text_content()) == bool(count)
        command(page, case, 'walk')
        page.keyboard.press('Escape')
    else:
        view(page, case, 'map')
        command(page, case, 'account')
        view(page, case, 'account')
        panel = page.locator('#city-modal .city-sheet')
        assert f'Souvenirs · {count}/4' in panel.text_content()
        assert ('Champion de la Cité' in panel.text_content()) == (count == 4)
        assert f'Entraînement · {2 if count == 1 else 0}/12' in panel.text_content()
        command(page, case, 'exit')
    page.wait_for_selector('#btn-start-duel')


def data(page):
    return page.evaluate("""keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k))]))""",
                         [CITY, STORY, SOLO])


def receive(page, case, payload, original):
    islands = case == 'story'
    page.evaluate('window.initialDocument = document')
    summary = page.locator('#campaign-summary' if islands else '#city-summary')
    old = summary.text_content()
    assert ('0/12 défis remportés' if islands else 'Champion · 10/10 étoiles') in old, old
    notebook(page, case, 0 if islands else 4)
    previous = data(page)
    # First reject the overwrite after native verification.
    page.once('dialog', lambda d: d.dismiss())
    transfer.upload_duel(page, payload)
    page.locator('#duel-transfer-status', has_text='annulé').wait_for()
    assert data(page) == previous and page.evaluate(arena.SAVE) is None
    assert summary.text_content() == old
    confirmations = []
    def accept(dialog):
        confirmations.append(dialog.message)
        dialog.accept()
    page.once('dialog', accept)
    transfer.upload_duel(page, payload)
    page.locator('#duel-transfer-status', has_text='importé').wait_for()
    assert len(confirmations) == 1 and ('le carnet des îles et les médailles' if islands else 'le tournoi et le gant') in confirmations[0]
    doc = json.loads(payload)
    ticket = json.loads(doc['duel'].partition(':')[2])['campaign']
    expected = previous.copy()
    if islands:
        voyage = json.loads(doc['voyage'])
        expected.update({STORY: voyage['travel'], SOLO: voyage['campaign']})
    else:
        expected[CITY] = json.loads(doc['circuit'])
    assert page.evaluate(arena.SAVE) == doc['duel'] and data(page) == expected
    updated = summary.text_content()
    expected_summary = '1/12 défis remportés · 1/36 médailles' if islands else 'Tournoi 3D · 2/10 étoiles · 0/6 fragments · Club 2/12'
    assert expected_summary in updated, updated
    notebook(page, case, 1)
    assert page.evaluate('window.initialDocument === document')
    assert data(page) == expected and page.evaluate(arena.SAVE) == doc['duel']
    exported = transfer.export_saved_duel(page)
    assert json.loads(exported) == doc
    page.click('#btn-resume-duel')
    restored = main_phase(page)
    assert restored == original, (restored, original)
    assert data(page) == expected
    page.once('dialog', lambda dialog: dialog.accept())
    page.click('#btn-reset')
    page.wait_for_selector('#btn-result-' + case)
    assert 'abandonné ce Duel' in page.inner_text('#gameover-text')
    stats = page.evaluate(arena.STATS)
    assert stats['duels'] == stats['losses'] == stats['reasons']['surrender'] == 1
    assert stats['last']['mode'] == 'strict'
    if islands:
        expected[SOLO]['missions'][MISSION]['attempts'] += 1
        expected[SOLO]['processedResultIds'].append(ticket['resultId'])
    else:
        expected[CITY]['history'].append(dict(id=DISTRICT, resultId=ticket['resultId'], stake=0, winner='opponent'))
    assert page.evaluate(arena.SAVE) is None and data(page) == expected
    page.click('#btn-result-' + case)
    view(page, case, 'talk')
    if islands:
        panel = page.locator('#story-modal .voyage-talk')
        assert 'Réessayer le duel' in panel.text_content() and 'Cadet de la salle' in panel.text_content()
        command(page, case, 'walk')
        view(page, case, 'walk')
        command(page, case, 'map')
        command(page, case, 'quests')
        assert 'Ruban de la jetée' in page.text_content('.voyage-panel')
    else:
        panel = page.locator('#city-modal .city-caption')
        assert all(text in panel.text_content() for text in ['Quai des départs', 'Bastion patient', 'sans perdre d’étoiles'])
        command(page, case, 'walk')
        command(page, case, 'account')
        view(page, case, 'account')
        panel = page.locator('#city-modal .city-sheet')
        assert all(text in panel.text_content() for text in ['Billet de nuit', 'Souvenirs · 1/4', 'Entraînement · 2/12'])
        assert panel.locator('details li').all_text_contents() == ['Quai des départs · Défaite · 0 ★']
    assert data(page) == expected and page.evaluate(arena.SAVE) is None
    assert page.evaluate('window.initialDocument === document')
    return exported, dict(summaryBefore=old, summaryImported=updated, noReload=True,
                          declineUnchanged=True, importedNotebook=True, otherCampaignIntact=True,
                          sameHandAndField=True, surrenderCount=1, spot=expected[STORY if islands else CITY]['spot'])


def audit(options):
    output = options.output
    output.mkdir(exist_ok=True, parents=True)
    options.url = options.url.rstrip('/') + '/'
    url = urlsplit(options.url)
    assert url.scheme in ('http', 'https') and url.hostname in ('localhost', '127.0.0.1')
    report = dict(versions={}, sources={}, transfers=[], errors=[])
    with sync_playwright() as pw:
        for case in options.case or ['story', 'city']:
            print('Source', case, flush=True)
            with profile(pw, options, case, 'chromium', report, source=True) as page:
                payload, original = start(page, case)
            report['sources'][case] = original
            # Re-export each accepted save before playing to the end. Each
            # browser receives a file downloaded by the previous browser.
            origin = 'chromium'
            for target in ['firefox', 'webkit', 'chromium', 'webkit', 'firefox', 'chromium']:
                print(case, origin, '→', target, flush=True)
                with profile(pw, options, case, target, report) as page:
                    payload, facts = receive(page, case, payload, original)
                    if origin == 'chromium':
                        page.screenshot(path=output / f'{case}-{target}.jpg', quality=78)
                report['transfers'].append(dict(campaign=case, origin=origin, target=target, **facts))
                (output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
                origin = target
    print(len(report['transfers']), 'transfers passed')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--url', default='http://127.0.0.1:5187/')
    args.add_argument('--output', type=Path, required=True)
    args.add_argument('--case', choices=['story', 'city'], action='append')
    args.add_argument('--webgl', action='store_true', help='Use WebGL for the island story in Chromium')
    args.add_argument('--chromium', default=shutil.which('chromium'))
    audit(args.parse_args())
