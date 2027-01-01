#!/usr/bin/env python3
"""Check timed and untimed Matches with real buttons and a Side Deck reload.

After npm run build, run python scripts/audit-match-resume.py --output PATH.
Requires Node.js and Python Playwright with Chromium. Only the isolated local browser uses
a fixed opening seed, a one-request failure and simulated Side/round deadlines.
The two Duel 3 paths start from production MatchController checkpoints.
"""
import argparse
import functools
import hashlib
import importlib.util
import json
import shutil
import subprocess
import tempfile
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('native_ui', ROOT / 'scripts/audit-native-duel-ui.py')
ui = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ui)

MAIN = '.side-deck-card[data-section="mainDeck"][data-index="0"]'
SIDE = '.side-deck-card[data-section="sideDeck"][data-index="0"]'
STARTER = 'input[name="next-first-player"][value="player"]'
OTHER = 'input[name="next-first-player"][value="opponent"]'
SAVED = 'localStorage.getItem("ygo_active_match_v1")'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fingerprints(dist):
    paths = [dist / 'index.html', dist / 'native/ocgcore.sync.wasm']
    for pattern in ('index-*.js', 'index-*.css', 'NativeDuelGame-*.js'):
        paths.extend(sorted((dist / 'assets').glob(pattern)))
    return {path.relative_to(dist).as_posix(): digest(path) for path in paths}


def run_case(page, url, output, case, captures):
    mobile = case['width'] < 600
    cutoff = case['name'] == 'cutoff'
    timed = case['name'] != 'untimed'

    def click(selector):
        button = page.locator(selector).first
        if mobile:
            button.tap()
        else:
            button.click()

    def capture(stage):
        path = output / f"{case['name']}-{stage}.png"
        page.screenshot(path=str(path), animations='disabled')
        captures[path.name] = digest(path)

    def ready():
        page.wait_for_selector('#player-hand .card-entity')
        ui.wait_until(page, '() => !document.querySelector("#btn-end-turn").disabled')
        page.evaluate('() => document.fonts.ready')

    def verify_header():
        score = page.locator('#match-status')
        case['sideCounts'] = score.get_attribute('data-side-counts')
        assert case['sideCounts'] == 'Side · Vous 5 · IA 5'
        assert case['sideCounts'] in score.evaluate('node => getComputedStyle(node, "::after").content')
        assert page.locator('#match-clock').is_visible() == timed
        metrics = page.evaluate("""timed => {
          const box = selector => document.querySelector(selector).getBoundingClientRect();
          const header = box('.header-bar'), title = box('.title-container'), score = box('.scoreboard');
          const selectors = timed ? ['#match-status', '#match-clock'] : ['#match-status'];
          const clipped = selectors.some(selector => {
            const node = document.querySelector(selector);
            const r = box(selector);
            return !r.width || r.top < header.top || r.bottom > header.bottom ||
              r.left < 0 || r.right > innerWidth || node.scrollWidth > node.clientWidth + 1;
          });
          return { width: innerWidth, headerHeight: header.height, titleHeight: title.height,
            clipped, overlap: title.right > score.left && title.bottom > score.top };
        }""", timed)
        assert not metrics['clipped'] and not metrics['overlap'], metrics
        return metrics

    summary = page.locator('.side-deck-summary')
    reset = '.side-deck-summary [data-reset="active"]'

    def verify_side(changed=True):
        assert summary.locator('strong').inner_text() == 'Side Deck · Vous 5 · IA 5'
        assert page.locator(reset).count() == int(changed)
        assert summary.locator('[data-reset="registered"]').count() == 0
        if changed:
            assert '1 échange depuis le dernier Duel' in summary.inner_text()
            changes = summary.locator('.side-deck-changes').inner_text()
            assert f"Sorties — {case['sidedOut']} · Entrées — {case['sidedIn']}" in changes
        else:
            assert 'Même composition qu’au dernier Duel' in summary.inner_text()
            assert summary.locator('.side-deck-changes').count() == 0
        assert page.locator(MAIN).inner_text() == case['sidedIn']
        assert page.locator(SIDE).inner_text() == case['sidedOut']
        assert page.locator(STARTER).is_checked()
        assert page.locator('#side-deck-score').inner_text() == case['sideScore']
        assert page.locator('#side-deck-order').inner_text() == 'Duel 2 · Vous commencez'
        assert page.locator('#side-deck-order').is_visible()
        assert 'Vous 0-1 IA' in page.locator('#match-status').inner_text()
        assert page.locator('#side-deck-clock').is_visible() == timed
        assert page.locator('#side-deck-countdown').is_visible() == timed

    page.set_default_timeout(45000)
    page.on('dialog', lambda dialog: dialog.accept())
    page.on('pageerror', lambda error: case['errors'].append(str(error)))
    page.add_init_script(ui.RNG_FIXTURE)
    if cutoff:
        page.clock.install()

    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'
    page.locator('input[name="duel-series"][value="match"]').check()
    page.locator('#match-time-limit').set_checked(timed)
    click('#btn-start-duel')
    page.get_by_role('button', name='JE COMMENCE', exact=True).click()
    ready()
    case['duel1'] = page.locator('#match-status').inner_text()
    assert 'DUEL 1' in case['duel1'] and 'Vous 0-0 IA' in case['duel1']
    case['header'] = [verify_header()]
    if not cutoff and timed:
        for width in ([320, 390] if mobile else [1051, 1520, 1366]):
            page.set_viewport_size({'width': width, 'height': case['height']})
            case['header'].append(verify_header())
    case['initialClock'] = page.locator('#match-clock').inner_text()
    click('#btn-reset')
    page.locator('#gameover-modal').wait_for(state='visible')
    case['resultScore'] = page.locator('#match-status').inner_text()
    assert 'Vous 0-1 IA' in case['resultScore']
    case['resultSide'] = page.locator('#result-side-clock').inner_text()
    result_clock = page.evaluate(f'() => JSON.parse({SAVED}).clock')
    if timed:
        assert 'SIDE DECK' in case['resultSide']
        assert 0 < result_clock['remainingMs'] - result_clock['sideEndsAtRemainingMs'] <= 180_000
    else:
        assert result_clock is None and not page.locator('#result-side-clock').is_visible()
    if cutoff:
        # The deadline starts at the previous Duel's result, before the
        # editor appears. Neither a reload nor an exchange resets it.
        page.clock.fast_forward(60_000)
    click('#btn-restart-duel')
    page.locator('#side-deck-modal').wait_for(state='visible')
    case['sideClock'] = page.locator('#side-deck-clock').inner_text()
    case['sideScore'] = page.locator('#side-deck-score').inner_text()
    assert 'Vous 0-1 IA' in case['sideScore'] and 'Balle de Match pour l’IA' in case['sideScore']
    assert page.locator('#side-deck-order').inner_text() == 'Duel 2 · Choisissez qui commence'
    assert page.locator('#btn-start-next-duel').is_disabled()
    assert ('SWISS TCG' in case['sideClock']) == timed
    case['sidedIn'] = page.locator(SIDE).inner_text()
    case['sidedOut'] = page.locator(MAIN).inner_text()
    assert case['sidedIn'] != case['sidedOut']
    click(OTHER)
    assert page.locator('#side-deck-order').inner_text() == 'Duel 2 · L’IA commence'
    assert page.locator('#btn-start-next-duel').is_enabled()
    click(STARTER)
    case['starter'] = page.locator('#side-deck-order').inner_text()
    page.locator('#first-player-choice').scroll_into_view_if_needed()
    assert page.locator('#side-deck-order').bounding_box()['y'] >= 0
    if not cutoff:
        capture('order')
    search = page.locator('.side-search')
    for query in ['dragon blanc aux yeux bleus', 'Blue-Eyes White Dragon', '89631139', 'CID 4007', 'LDD-F001']:
        search.fill(query)
        assert page.locator('.side-deck-card:not([hidden])').count() == 3, query
    search.fill('zzzzzz')
    assert page.locator('.side-result').inner_text() == 'Aucune carte trouvée'
    click('.side-clear')
    assert search.input_value() == ''
    search.fill('CID 4007')
    click(MAIN)
    assert search.input_value() == ''
    assert page.locator('.side-preview a').get_attribute('href').endswith('cid=4007&request_locale=fr')
    assert page.locator('.side-preview img').get_attribute('src') == '/cards/small/89631139.jpg'
    assert 'ATK 3000' in page.locator('.side-details').inner_text()
    click('.side-details summary')
    assert page.locator('.side-details p').inner_text()
    click('.side-only input')
    assert page.locator('.side-deck-card:not([hidden])').count() == 5
    assert page.locator('.side-deck-card:not([hidden]):not(.compatible)').count() == 0
    assert not page.locator('.side-deck-content').evaluate('el => el.scrollWidth > el.clientWidth')
    if not cutoff:
        page.locator('.side-preview').scroll_into_view_if_needed()
        capture('inspection')
    click('.side-target')
    assert page.locator(SIDE).evaluate('el => document.activeElement === el')
    case['inspection'] = {'queries':5, 'matches':3, 'compatible':5, 'cid':4007}
    assert page.locator(SIDE).get_attribute('data-destination') == 'Main'
    assert page.locator(SIDE).evaluate("el => el.classList.contains('compatible')")
    click(SIDE)
    verify_side()
    before = page.evaluate(f'() => JSON.parse({SAVED}).clock')
    if timed:
        assert before['sideEndsAtRemainingMs'] == result_clock['sideEndsAtRemainingMs']
    if cutoff:
        assert 0 < before['remainingMs'] - before['sideEndsAtRemainingMs'] <= 120_000
    case['csp'] = page.evaluate('() => window.__auditCspViolations || []')
    page.reload(wait_until='domcontentloaded')
    page.locator('#side-deck-modal').wait_for(state='visible')
    verify_side()
    case['resumeClock'] = page.locator('#side-deck-clock').inner_text()
    case['resumeMsg'] = page.locator('#side-deck-feedback').inner_text()
    assert 'Match restauré avant le Duel 2' in case['resumeMsg']
    case['overflow'] = page.evaluate("""() => {
      const modal = document.querySelector('.side-deck-content');
      return document.body.scrollWidth > innerWidth || modal.scrollWidth > modal.clientWidth ||
        [...modal.querySelectorAll('.side-deck-card')].some(el => el.scrollWidth > el.clientWidth + 1);
    }""")
    assert not case['overflow']
    after = page.evaluate(f'() => JSON.parse({SAVED}).clock')
    if timed:
        case['elapsedMs'] = before['remainingMs'] - after['remainingMs']
        assert case['elapsedMs'] > 0
        assert after['deadlineEpochMs'] <= before['deadlineEpochMs']
        assert before['sideEndsAtRemainingMs'] == after['sideEndsAtRemainingMs']
    else:
        assert before is None and after is None
    case['sideTimeAfterReload'] = page.locator('#side-deck-countdown').inner_text()
    capture('reload')

    compact = page.evaluate(f'() => JSON.parse(JSON.parse({SAVED}).controller)')
    assert compact['catalogueRequired']
    for decks in (compact['engine']['state']['registeredDecks'], compact['engine']['state']['activeDecks'],
                  compact['controller']['stagedDecks']):
        assert all(list(card) == ['id'] for deck in decks.values() for cards in deck.values() for card in cards)
    assert 'sauvegardée' in page.locator('#side-save-status').inner_text()
    case['checkpointBytes'] = page.evaluate(f'() => new TextEncoder().encode({SAVED}).length')

    if cutoff:
        page.clock.fast_forward(120_000)
        page.locator('#side-deck-alert').wait_for(state='visible')
        verify_side()
        case['sideReminder'] = page.locator('#side-deck-alert').inner_text()
        assert 'trois minutes' in case['sideReminder']
        assert '00:00' in page.locator('#side-deck-countdown').inner_text()
        assert page.locator('#btn-start-next-duel').is_enabled()
        assert not page.locator('#gameover-modal').is_visible()
        capture('side-warning')
        # No automatic loss or Side lock. Change a pair, then reload once
        # more and verify the warning persists along with the latest draft.
        click(MAIN)
        click(SIDE)
        case['sidedIn'], case['sidedOut'] = case['sidedOut'], case['sidedIn']
        verify_side(changed=False)
        page.reload(wait_until='domcontentloaded')
        page.locator('#side-deck-alert').wait_for(state='visible')
        verify_side(changed=False)
        page.clock.fast_forward(50 * 60 * 1000)
        page.locator('#gameover-modal').wait_for(state='visible')
        case['final'] = page.locator('#gameover-title').inner_text()
        case['detail'] = page.locator('#gameover-text').inner_text()
        assert 'DOUBLE DÉFAITE' in case['final']
        assert 'Vous 0 — 1 Adversaire' in case['detail']
        capture('expired')
    else:
        summary.scroll_into_view_if_needed()
        capture('review')
        click(reset)
        assert page.locator(MAIN).inner_text() == case['sidedOut']
        assert page.locator(SIDE).inner_text() == case['sidedIn']
        case['reset'] = summary.inner_text()
        assert 'Même composition qu’au dernier Duel' in case['reset']
        assert page.locator(STARTER).is_checked()
        restored = page.evaluate(f'() => JSON.parse({SAVED})')
        assert 'player' not in json.loads(restored['controller'])['controller']['stagedDecks']
        if timed:
            assert restored['clock']['sideEndsAtRemainingMs'] == before['sideEndsAtRemainingMs']
        click(SIDE)
        assert page.locator(MAIN).evaluate("el => el.classList.contains('compatible')")
        assert page.locator('.side-deck-card[data-section="extraDeck"].incompatible').count() == 3
        click(MAIN)
        verify_side()
        if not mobile:
            # Intercept only the first import of the native engine after reload.
            page.route('**/assets/NativeDuelGame-*.js', lambda route: route.abort('failed'), times=1)
            click('#btn-start-next-duel')
            ui.wait_until(page, """() => document.querySelector('#side-deck-modal').checkVisibility()
                && document.querySelector('#side-deck-feedback').textContent.includes('Réessayez')""")
            verify_side()
            assert page.evaluate(f'() => JSON.parse({SAVED}).clock.sideEndsAtRemainingMs') == before['sideEndsAtRemainingMs']
            assert page.evaluate(f'() => JSON.parse(JSON.parse({SAVED}).controller).engine.state.status') == 'between_games'
            case['errorRecovery'] = page.locator('#side-deck-feedback').inner_text()
            capture('recovered')
        click('#btn-start-next-duel')
        ready()
        assert page.evaluate(SAVED) is None
        case['duel2'] = page.locator('#match-status').inner_text()
        assert 'DUEL 2' in case['duel2'] and 'Vous 0-1 IA' in case['duel2']
        verify_header()
        case['hand2'] = page.locator('#player-hand .card-entity').count()
        case['clock2'] = page.locator('#match-clock').inner_text()
        assert case['hand2'] == 5
        capture('duel2')
        click('#btn-reset')
        page.locator('#gameover-modal').wait_for(state='visible')
        case['final'] = page.locator('#gameover-title').inner_text()
        assert 'MATCH PERDU' in case['final']

    case['finalScore'] = page.locator('#match-status').inner_text()
    assert ('DOUBLE DÉFAITE' if cutoff else 'MATCH PERDU') in case['finalScore']
    assert ('Vous 0-1 IA' if cutoff else 'Vous 0-2 IA') in case['finalScore']
    assert not page.locator('#match-clock').is_visible()
    assert not page.locator('#result-side-clock').is_visible()
    assert not page.locator('#result-side-alert').is_visible()
    assert page.evaluate(SAVED) is None
    case['csp'].extend(page.evaluate('() => window.__auditCspViolations || []'))
    assert not case['errors'] and not case['csp'], case
    case['passed'] = True


def run_duel_three(page, url, output, case, captures, fixture):
    """Load a real controller save and play the preparation before Duel 3."""
    draw = case['name'] == 'duel3-draw'
    mobile = case['width'] < 600
    initial = json.loads(fixture['controller'])
    opponent = initial['controller']['stagedDecks']['opponent']
    player = initial['controller']['stagedDecks']['player']
    score = 'Vous 0-1 IA' if draw else 'Vous 1-1 IA'
    extra = '.side-deck-card[data-section="extraDeck"][data-index="0"]'
    side_extra = '.side-deck-card[data-section="sideDeck"][data-index="1"]'
    summary = page.locator('.side-deck-summary')
    initial_label = summary.locator('.side-deck-registration')
    active_reset = summary.locator('[data-reset="active"]')
    registered_reset = summary.locator('[data-reset="registered"]')

    def capture(stage):
        path = output / f"{case['name']}-{stage}.png"
        page.screenshot(path=str(path), animations='disabled')
        captures[path.name] = digest(path)

    def click(target):
        target.tap() if mobile else target.click()

    def codes(deck):
        return {zone: [int(c['id']) for c in cards] for zone, cards in deck.items()}

    def checkpoint():
        saved = page.evaluate(f'() => JSON.parse({SAVED})')
        state = json.loads(saved['controller'])
        assert state['engine']['state']['status'] == 'between_games'
        assert state['engine']['state']['games'] == initial['engine']['state']['games']
        assert state['controller']['pendingFirstPlayerDecision'] == initial['controller']['pendingFirstPlayerDecision']
        assert codes(state['controller']['stagedDecks']['opponent']) == codes(opponent)
        assert saved['clock']['sideEndsAtRemainingMs'] == fixture['clock']['sideEndsAtRemainingMs']
        assert saved['clock']['deadlineEpochMs'] <= fixture['clock']['deadlineEpochMs']
        assert 0 < saved['clock']['remainingMs'] <= fixture['clock']['remainingMs']
        return state['controller']['stagedDecks'].get('player')

    def verify():
        page.locator('#side-deck-modal').wait_for(state='visible')
        assert score in page.locator('#side-deck-score').inner_text()
        assert ('Duel nul' in page.locator('#side-deck-score').inner_text()) == draw
        assert ('Vous avez gagné le tirage au sort.' in page.locator('#side-deck-score').inner_text()) == draw
        assert page.locator('#side-deck-order').inner_text() == 'Duel 3 · Vous commencez'
        assert page.locator(STARTER).is_visible() == draw
        assert page.locator(STARTER).is_checked()
        assert page.locator(MAIN).inner_text() == player['mainDeck'][0]['name']
        assert page.locator(extra).inner_text() == player['extraDeck'][0]['name']
        assert '1 échange depuis le dernier Duel' in summary.inner_text()
        assert initial_label.inner_text() == '2 échanges par rapport au Duel 1'
        assert summary.locator('[data-baseline="active"]').count() == 1
        registered = summary.locator('[data-baseline="registered"]')
        assert registered.count() == 2
        assert player['mainDeck'][0]['name'] in registered.nth(0).inner_text()
        assert player['extraDeck'][0]['name'] in registered.nth(1).inner_text()
        assert codes(checkpoint()) == codes(player)
        assert not page.evaluate("""() => {
            const content = document.querySelector('.side-deck-content');
            return document.body.scrollWidth > innerWidth || content.scrollWidth > content.clientWidth;
        }""")

    page.set_default_timeout(20000)
    page.on('dialog', lambda dialog: dialog.accept())
    page.on('pageerror', lambda error: case['errors'].append(str(error)))
    page.add_init_script(ui.RNG_FIXTURE)
    response = page.goto(url, wait_until='domcontentloaded')
    assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
    assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'
    verify()
    case['fixture'] = 'MatchController • Duel 2 nul' if draw else 'MatchController • 1-1'
    case['initial'] = summary.inner_text()
    summary.scroll_into_view_if_needed()
    capture('initial')
    click(registered_reset)
    assert initial_label.inner_text() == 'Composition du Duel 1 rétablie'
    assert codes(checkpoint()) == codes(initial['engine']['state']['registeredDecks']['player'])
    page.reload(wait_until='domcontentloaded')
    page.locator('#side-deck-modal').wait_for(state='visible')
    assert initial_label.inner_text() == 'Composition du Duel 1 rétablie'
    assert registered_reset.count() == 0
    click(active_reset)
    assert 'Même composition qu’au dernier Duel' in summary.inner_text()
    assert initial_label.inner_text() == '1 échange par rapport au Duel 1'
    assert checkpoint() is None
    click(page.locator(extra))
    assert page.locator(side_extra).get_attribute('data-destination') == 'Extra'
    click(page.locator(side_extra))
    verify()
    case['csp'] = page.evaluate('() => window.__auditCspViolations || []')
    page.reload(wait_until='domcontentloaded')
    verify()
    case['restored'] = page.locator('#side-deck-feedback').inner_text()
    assert 'Match restauré avant le Duel 3' in case['restored']
    undo = summary.locator('[data-history="undo"]')
    redo = summary.locator('[data-history="redo"]')
    assert undo.is_enabled() and redo.is_disabled()
    # Throw once, before setItem, leaving the last complete checkpoint intact.
    page.evaluate('''() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            if (key !== 'ygo_active_match_v1') return original.call(this, key, value);
            Storage.prototype.setItem = original;
            throw new DOMException('fixture', 'QuotaExceededError');
        };
    }''')
    if mobile:
        click(undo)
    else:
        undo.focus()
        page.keyboard.press('Control+z')
    retry = page.locator('#side-save-retry')
    assert retry.is_visible() and redo.is_enabled()
    assert 'Même composition qu’au dernier Duel' in summary.inner_text()
    assert codes(checkpoint()) == codes(player)
    case['storageWarning'] = page.locator('#side-save-status').inner_text()
    assert 'non sauvegardées' in case['storageWarning']
    click(retry)
    assert retry.is_hidden() and checkpoint() is None
    page.reload(wait_until='domcontentloaded')
    page.locator('#side-deck-modal').wait_for(state='visible')
    assert 'Même composition qu’au dernier Duel' in summary.inner_text()
    assert redo.is_enabled()
    if mobile:
        click(redo)
    else:
        redo.focus()
        page.keyboard.press('Control+Shift+z')
    verify()
    assert redo.is_disabled()
    case['history'] = {'input': 'touch' if mobile else 'keyboard', 'restoredAfterRetry': True}
    if not mobile:
        page.route('**/assets/NativeDuelGame-*.js', lambda route: route.abort('failed'), times=1)
        click(page.locator('#btn-start-next-duel'))
        ui.wait_until(page, """() => document.querySelector('#side-deck-feedback').textContent.includes('Réessayez')""")
        verify()
        case['retry'] = page.locator('#side-deck-feedback').inner_text()
    click(page.locator('#btn-start-next-duel'))
    page.wait_for_selector('#player-hand .card-entity')
    ui.wait_until(page, '() => !document.querySelector("#btn-end-turn").disabled')
    case['score'] = page.locator('#match-status').inner_text()
    assert 'DUEL 3' in case['score'] and score in case['score']
    assert page.locator('#match-clock').is_visible()
    assert page.locator('#player-hand .card-entity').count() == 5
    assert page.evaluate(SAVED) is None
    capture('duel')
    click(page.locator('#btn-reset'))
    page.locator('#gameover-modal').wait_for(state='visible')
    case['result'] = page.locator('#match-status').inner_text()
    assert 'MATCH PERDU' in case['result']
    assert ('Vous 0-2 IA' if draw else 'Vous 1-2 IA') in case['result']
    assert page.evaluate(SAVED) is None
    case['csp'].extend(page.evaluate('() => window.__auditCspViolations || []'))
    assert not case['errors'] and not case['csp'], case
    case['passed'] = True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--third-duel-only', action='store_true', help='Only check the two saved Duel 3 preparations')
    parser.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('chromium-browser'))
    args = parser.parse_args()
    output = args.output or Path(tempfile.mkdtemp(prefix='match-resume-'))
    output.mkdir(parents=True, exist_ok=True)
    report = {'ok': False, 'assets': fingerprints(args.dist), 'cases': [], 'captures': {}}
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=args.chromium, headless=True)
                for name, width, height in [('desktop', 1366, 900), ('mobile', 390, 844),
                                            ('cutoff', 1366, 900), ('untimed', 320, 700),
                                            ('duel3', 1366, 900), ('duel3-draw', 390, 844)]:
                    if args.third_duel_only and not name.startswith('duel3'):
                        continue
                    case = {'name': name, 'width': width, 'height': height, 'errors': []}
                    report['cases'].append(case)
                    fixture = storage = None
                    if name.startswith('duel3'):
                        args3 = ['node', ROOT / 'scripts/match-duel3-fixture.mjs']
                        if name == 'duel3-draw':
                            args3.append('--draw')
                        fixture = json.loads(subprocess.check_output(args3, cwd=ROOT))
                        storage = {'cookies': [], 'origins': [{'origin': url.rstrip('/'), 'localStorage': [
                            {'name': 'ygo_active_match_v1', 'value': json.dumps(fixture)}]}]}
                    context = browser.new_context(storage_state=storage, viewport={'width': width, 'height': height},
                                                  is_mobile=width < 600, has_touch=width < 600, reduced_motion='reduce')
                    page = context.new_page()
                    try:
                        if fixture:
                            run_duel_three(page, url, output, case, report['captures'], fixture)
                        else:
                            run_case(page, url, output, case, report['captures'])
                    except Exception as error:
                        case['failure'] = repr(error)
                        page.screenshot(path=str(output / f'{name}-failure.png'), animations='disabled')
                        raise
                    finally:
                        context.close()
                browser.close()
            assert report['assets'] == fingerprints(args.dist)
            report['ok'] = True
        finally:
            server.shutdown()
            path = output / 'report.json'
            path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            print(path)


if __name__ == '__main__':
    main()
