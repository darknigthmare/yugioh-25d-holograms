#!/usr/bin/env python3
"""Play district Duels from a local game, transfer between profiles, and return after a loss.

Example: python3 scripts/audit-city-arena.py --url http://127.0.0.1:5187/ --output /tmp/arena

The initial fixture places the player at the venue. For a first visit,
unlock the Duel by walking to the local souvenir. A rematch starts with
a previously won tournament fixture. The tested loss is always played
through game controls, without invoking game hooks.

Use --valley to exercise the six invitations instead, starting with the
18 trials and the sluice completed. Suspend, transfer to a second browser
profile, surrender there, and check the restored position and rewards.
"""
import argparse
from contextlib import contextmanager
import importlib.util
import json
from pathlib import Path
import re
import shutil
import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def script(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


bay = script('audit-city-bay')
transfer = script('audit-duel-transfer')
board = script('audit-board-gameplay-2026-10-15')
ARENAS = {
    8: ('Quai des départs', 'Bastion patient', 'harbour', -130, -4.75),
    9: ('Forge des médailles', 'Sentinelle de pierre', 'mill', -130, 13.25),
    10: ('Galerie des lucioles', 'Tacticien des échanges', 'garden', 130, -4.75),
    11: ('Rosace des prismes', 'Briseur de formations', 'prism', 130, 13.25),
}
VALLEY = {
    12: ('Arène · Yami', 'Cercle des mages', '59197169', -94, -69.25),
    13: ('Arène · Umi', 'Géomètre des plaines', '22702055', -54, -69.25),
    14: ('Arène · Terre Dévastée', 'Sentinelle de pierre', '23424603', -17, -69.25),
    15: ('Arène · Sogen', 'Cadet de la salle', '86318356', 17, -69.25),
    16: ('Arène · Forêt', 'Gardien des remparts', '87430998', 54, -69.25),
    17: ('Arène · Montagne', 'Escadre draconique', '50913601', 94, -69.25),
}
CIRCUIT = "JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))"
SAVE = "localStorage.getItem('ygo_active_duel_v1')"
STATS = "JSON.parse(localStorage.getItem('ygo_duel_statistics'))"
OTHER = "['ygo_beacons_v1','ygo_solo_campaign_v1'].map(k=>localStorage.getItem(k))"
# The receiving profile also has unrelated solo progress to preserve.
SOLO = dict(version=1, processedResultIds=['solo-01'], missions={
    'first-formation': dict(attempts=1, wins=1, bestMedal=1, bestPlayerLP=800, bestTurnCount=9),
})
BEACONS = dict(version=1, intro=True, found=['memory-0'], ending=None, spot=dict(x=0, z=10.7))


def lose_by_battle(page):
    # Decline every optional effect and end our turns. The native AI chooses
    # its actual summons, battle targets and attacks. No LP or state edits.
    deadline = time.monotonic() + 210
    lps = []
    while time.monotonic() < deadline:
        if page.locator('#btn-result-city').is_visible():
            return lps
        if page.locator('#board-decision-prompt').is_visible():
            title = board.dock_title(page)
            if title == 'CARTES À DÉFAUSSER':
                card = page.locator('#player-hand .board-decision-target:not(.board-decision-selected)').first
                confirm = page.locator('.board-decision-confirm')
                for _ in range(8):
                    if confirm.is_enabled():
                        break
                    card.scroll_into_view_if_needed()
                    card.click()
                confirm.click()
            else:
                decline = page.locator('#board-decision-prompt button').filter(
                    has_text=re.compile('^(PASSER LA PRIORITÉ|NON)$'))
                if decline.count():
                    decline.first.click()
                else:
                    page.locator('.board-decision-cancel:visible').click(timeout=5000)
        elif page.locator('#decision-modal').is_visible():
            decline = page.locator('#decision-options button').filter(has_text=re.compile('^(PASSER LA PRIORITÉ|NON)$'))
            if decline.count():
                decline.first.click()
            else:
                page.click('#btn-decision-cancel:visible', timeout=5000)
        elif page.locator('#btn-end-turn:visible:enabled').count():
            lps.append(page.inner_text('#player-lp'))
            page.click('#btn-end-turn')
        page.wait_for_timeout(200)
    raise AssertionError(('AI did not finish in time', lps))


def exercise(browser, url, output, venue, rematch, battle):
    valley = venue in VALLEY
    title, opponent, site, x, z = (VALLEY if valley else ARENAS)[venue]
    round_name = 'Duel de la Vallée' if valley else 'Défi de quartier'
    loss_message = 'Votre sceau et vos étoiles sont conservés' if valley else 'sans perdre d’étoiles'
    deck = bay.DECKS[(venue - 8) % 3 + (3 if rematch else 0)]
    duel_id = f'city-{venue}-{deck}'
    gate = dict(x=x, z=z)
    champion = rematch or valley
    state = bay.record(champion)
    if valley:
        state['seals'] = [f'{v[2]}-{n}' for v in VALLEY.values() for n in (1, 2, 3)]
        state['sluice'] = True
    state['practice'] = ['three-dragons-1', 'rank-four-2']
    state['spot'] = gate
    stars = 10 if champion else 2
    errors, unexpected, missing = [], [], []

    @contextmanager
    def profile(label):
        print(duel_id, label, flush=True)
        page = browser.new_page(viewport=dict(width=1280, height=820), reduced_motion='reduce', service_workers='block')
        page.set_default_timeout(100000)
        page.on('pageerror', lambda e: errors.append(str(e)[:320]))
        wasm = []

        def response(r):
            if r.status >= 400:
                missing.append(r.url)
            if r.ok and urlsplit(r.url).path.endswith('/native/ocgcore.sync.wasm'):
                wasm.append(r.url)

        page.on('response', response)

        def block(route):
            unexpected.append(route.request.url)
            route.abort()

        page.route(re.compile('^(?!' + re.escape(url) + ')'), block)
        page.add_init_script("localStorage.setItem('ygo_real_resolution','eco')")
        if label == 'import':
            page.add_init_script("""if (!sessionStorage.getItem('fixture')) {
                localStorage.setItem('ygo_beacons_v1', JSON.stringify(%s))
                localStorage.setItem('ygo_solo_campaign_v1', JSON.stringify(%s))
                sessionStorage.setItem('fixture', 'done')
            }""" % (json.dumps(BEACONS), json.dumps(SOLO)))
            page.add_init_script("""addEventListener('securitypolicyviolation', e =>
                (window.__auditCspViolations ||= []).push(e.effectiveDirective))""")
        try:
            page.goto(url, wait_until='domcontentloaded')
            page.wait_for_selector('#btn-start-duel')
            assert page.evaluate(SAVE) is None and page.evaluate(CIRCUIT) is None
            yield page
            assert wasm, 'Native Duel engine was not loaded'
            assert not page.evaluate('window.__auditCspViolations || []')
            assert not (errors or unexpected or missing), (errors, unexpected, missing)
        except Exception:
            print(duel_id, errors, unexpected, missing, page.evaluate("""()=>[
              'duel-transfer-status','duel-resume-error','board-decision-title','campaign-duel-status',
              'duel-turn-number','duel-turn-phase','player-lp','gameover-text'
            ].map(id=>document.getElementById(id)?.textContent)"""), flush=True)
            print(page.locator('#city-modal').inner_text(timeout=3000)[:360], flush=True)
            page.screenshot(path=output / (duel_id + '-failure.jpg'), quality=80)
            raise
        finally:
            page.close()

    def view(page, mode):
        page.wait_for_selector(f'#city-modal[data-view="{mode}"]:visible canvas')

    def cmd(page, name):
        page.locator(f'#city-modal [data-city="{name}"]:visible').last.click()

    def enter(page):
        cmd(page, 'action')
        if valley:
            view(page, 'valley')
            panel = page.locator('#city-modal .city-caption')
            assert panel.locator('h2').text_content() == title.removeprefix('Arène · ')
            assert '3/3 épreuves · 6/6 sceaux' in panel.text_content()
            assert panel.locator('.valley-sign img').evaluate('el => el.complete && el.naturalWidth > 0')
            cmd(page, 'challenge-' + str(venue))
        view(page, 'talk')

    def picture(page, stage):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=output / (duel_id + '-' + stage + '.jpg'), quality=80)
        print(duel_id, stage, flush=True)

    def main_phase(page):
        page.wait_for_selector('#player-hand .card-entity')
        board.settle(page, [], timeout=90)
        page.wait_for_selector('#btn-end-turn:visible:enabled')
        status = page.text_content('#campaign-duel-status')
        assert (title in status and round_name in status
                and f'{stars}/10' in status and 'Mise' not in status), status
        return page.evaluate("""()=>({
            hand:[...document.querySelectorAll('#player-hand .card-entity')].map(e=>e.dataset.id),
            status:document.querySelector('#campaign-duel-status').textContent,
            field:[...document.querySelectorAll('.card-zone .card-entity')].map(e=>{
                const zone=e.closest('.card-zone').dataset
                return [zone.side, zone.zoneType, zone.index, e.dataset.id, e.dataset.concealed]
            }),
            turn:document.querySelector('#duel-turn-number').textContent,
            counts:['#player-deck-count','#player-gy-count','#player-lp','#opponent-lp'].map(id=>document.querySelector(id)?.textContent)
        })""")

    with profile('start') as page:
        page.add_init_script(board.ui.RNG_FIXTURE)
        page.evaluate("state=>localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(state))", state)
        page.reload(wait_until='domcontentloaded')
        page.click('#btn-city')
        view(page, 'walk')
        enter(page)
        panel = page.locator('#city-modal')
        assert title in panel.text_content() and opponent in panel.text_content()
        if not rematch and not valley:
            assert not panel.locator('[data-city=prepare]').count()
            cmd(page, 'find-' + site)
            view(page, 'site')
            assert page.evaluate(CIRCUIT)['discoveries'] == [site]
            cmd(page, 'challenge-' + str(venue))
            view(page, 'talk')
        assert ('Revanche' in panel.text_content()) == rematch
        cmd(page, 'prepare')
        view(page, 'prepare')
        available = panel.locator('[name=city-deck]').evaluate_all('els=>els.map(e=>e.value)')
        assert available == (bay.DECKS if rematch else bay.DECKS[:3])
        assert 'Sans mise' in panel.text_content() and not panel.locator('[name=stake]').count()
        page.check(f'#city-modal [name=city-deck][value="{deck}"]')
        picture(page, 'ready')
        cmd(page, 'duel')
        original = main_phase(page)
        assert len(original['hand']) == (6 if venue % 2 else 5) and all(original['hand'])
        assert not page.evaluate('window.__auditCspViolations || []')
        page.click('#btn-settings')
        page.click('#btn-suspend-duel')
        page.wait_for_selector('#btn-resume-duel')
        assert ('Tournoi' in page.text_content('#duel-resume-detail')
                and title in page.text_content('#duel-resume-detail'))
        before = page.evaluate(CIRCUIT)
        assert before['history'] == state['history'] and before['spot'] == gate and before['deck'] == deck
        assert before['practice'] == state['practice'] and before['finish'] == state['finish']
        if valley:
            assert before['seals'] == state['seals'] and before['sluice'] is True
        raw = page.evaluate(SAVE)
        saved = json.loads(raw.partition(':')[2])
        ticket = saved['campaign']
        assert ticket['id'] == duel_id and ticket['stake'] == 0 and ticket['round'] == len(before['history'])
        assert saved['mode'] == 'strict' and saved['difficulty'] == 'hard'
        assert saved['record']['startingPlayer'] == ('opponent' if venue % 2 else 'player')
        payload = transfer.export_saved_duel(page)
        assert json.loads(json.loads(payload)['circuit']) == before

    with profile('import') as page:
        other = page.evaluate(OTHER)
        assert list(map(json.loads, other)) == [BEACONS, SOLO]
        page.once('dialog', lambda dialog: dialog.accept())
        transfer.upload_duel(page, payload)
        page.wait_for_selector('#btn-resume-duel')
        assert page.evaluate(SAVE) == raw and page.evaluate(CIRCUIT) == before
        assert page.evaluate(OTHER) == other
        page.click('#btn-resume-duel')
        restored = main_phase(page)
        assert restored == original, (restored, original)
        picture(page, 'resume')
        assert page.evaluate(CIRCUIT) == before
        if battle:
            lps = lose_by_battle(page)
            reason = 'lp_zero'
        else:
            lps = []
            page.once('dialog', lambda dialog: dialog.accept())
            page.click('#btn-reset')
            reason = 'surrender'
        page.wait_for_selector('#btn-result-city')
        result = page.inner_text('#gameover-text')
        assert ('Life Points ont atteint zéro' if battle else 'abandonné ce Duel') in result, result
        assert loss_message in result, result
        assert page.locator('#btn-restart-duel').is_hidden() and page.locator('#btn-result-story').is_hidden()
        stats = page.evaluate(STATS)
        assert (stats['duels'] == stats['losses'] == stats['reasons'][reason] == 1
                and stats['last']['reason'] == reason), stats
        assert stats['last']['mode'] == 'strict' and stats['last']['difficulty'] == 'hard'
        expected = {**before, 'history': [
            *before['history'],
            dict(id=duel_id, resultId=ticket['resultId'], stake=0, winner='opponent')
        ]}
        assert page.evaluate(SAVE) is None and page.evaluate(CIRCUIT) == expected
        picture(page, 'loss')
        page.click('#btn-result-city')
        view(page, 'talk')
        panel = page.locator('#city-modal')
        assert (title in panel.text_content() and opponent in panel.text_content()
                and loss_message in panel.inner_text())
        picture(page, 'return')
        cmd(page, 'walk')
        view(page, 'walk')
        cmd(page, 'glove')
        view(page, 'glove')
        assert f'{stars} / 10' in panel.inner_text()
        assert ('Titre remporté' in panel.inner_text()) == champion
        cmd(page, 'walk')
        if valley:
            cmd(page, 'account')
            view(page, 'account')
            cmd(page, 'workshop')
            view(page, 'workshop')
            assert 'Pierres de la Vallée · 0/6' in panel.inner_text()
            assert panel.locator(f'[data-city="land-{site}"]').inner_text().startswith('◇ ')
        cmd(page, 'account')
        view(page, 'account')
        panel.locator('details summary').click()
        assert panel.locator('details li').first.text_content() == title + ' · Défaite · 0 ★'
        assert page.evaluate(CIRCUIT) == expected and page.evaluate(OTHER) == other
        assert not page.evaluate('window.__auditCspViolations || []')
        page.reload(wait_until='domcontentloaded')
        page.click('#btn-city')
        view(page, 'walk')
        enter(page)
        assert title in panel.text_content() and ('Revanche' in panel.text_content()) == rematch
        cmd(page, 'prepare')
        view(page, 'prepare')
        assert panel.locator('[name=city-deck]:checked').input_value() == deck
        assert panel.locator('[name=city-deck]').count() == len(available)
        assert page.evaluate(SAVE) is None and page.evaluate(CIRCUIT) == expected and page.evaluate(STATS) == stats
        assert page.evaluate(OTHER) == other
        return dict(id=duel_id, rematch=rematch, fixtureWins=len(before['history']), deckChoices=len(available),
                    turn=saved['turn'], handCount=len(original['hand']), spot=gate, stars=stars, stake=0,
                    reason=reason, lpBeforeEndTurn=lps, oneNewLoss=True, reopened=True,
                    practice=len(before['practice']), fieldCount=len(original['field']), otherSavesPreserved=True,
                    wasmBothProfiles=True,
                    **(dict(field=site, sealsPreserved=len(before['seals']), sluicePreserved=True,
                            stones=0) if valley else {}))


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--url', default='http://127.0.0.1:5187/')
    args.add_argument('--output', type=Path, required=True)
    args.add_argument('--valley', action='store_true', help='check the six Valley guests instead of the district arenas')
    args.add_argument('--venue', type=int, choices=[*ARENAS, *VALLEY], action='append')
    args.add_argument('--only', choices=['first', 'rematch'])
    args.add_argument('--battle', choices=['none', 'rematch', 'all'], default='rematch')
    args.add_argument('--chromium', default=shutil.which('chromium'))
    options = args.parse_args()
    venues = VALLEY if options.valley else ARENAS
    if options.venue and not all(v in venues for v in options.venue):
        args.error('choose venues 12–17 with --valley, or venues 8–11 without it')
    if options.valley and (options.only == 'rematch' or options.battle == 'all'):
        args.error('--valley tests first invitations by surrender only')
    url = options.url.rstrip('/') + '/'
    assert urlsplit(url).scheme in ('http', 'https') and urlsplit(url).hostname in ('localhost', '127.0.0.1')
    options.output.mkdir(exist_ok=True, parents=True)
    report = dict(ok=False, checks=[])
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=options.chromium, headless=True,
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        )
        report['version'] = browser.version
        try:
            for venue in options.venue or venues:
                for rematch in ([False] if options.valley else [False, True]):
                    if options.only and options.only != ('rematch' if rematch else 'first'):
                        continue
                    battle = options.battle == 'all' or (options.battle == 'rematch' and rematch)
                    row = exercise(browser, url, options.output, venue, rematch, battle)
                    report['checks'].append(row)
            report['ok'] = True
        finally:
            (options.output / 'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n')
            browser.close()
