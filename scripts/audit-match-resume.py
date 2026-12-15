#!/usr/bin/env python3
"""Check timed and untimed Matches with real buttons and a Side Deck reload.

After npm run build, run python scripts/audit-match-resume.py --output PATH.
Requires Python Playwright with Chromium. Only the isolated local browser uses
a fixed opening seed, a one-request failure and simulated Side/round deadlines.
"""
import argparse
import functools
import hashlib
import importlib.util
import json
import shutil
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
    click(MAIN)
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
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
                                            ('cutoff', 1366, 900), ('untimed', 320, 700)]:
                    case = {'name': name, 'width': width, 'height': height, 'errors': []}
                    report['cases'].append(case)
                    context = browser.new_context(viewport={'width': width, 'height': height},
                                                  is_mobile=width < 600, has_touch=width < 600, reduced_motion='reduce')
                    page = context.new_page()
                    try:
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
