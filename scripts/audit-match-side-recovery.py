#!/usr/bin/env python3
"""Play a whole Match across tabs, two Side preparations and a suspended Duel.

Run after npm run build with --output PATH or supply --url http://127.0.0.1:PORT/.
The desktop case also exports Duel 3 to an isolated touch profile. Use
--engine webkit [--executable PATH] for a second browser (needs openssl
for an ephemeral HTTPS loopback server with production CSP). A touch viewport
exercises the mobile layout but does not measure a particular physical device.
Only opening randomness is fixed in the test browser. No saved Match, scripted
result, runtime hook or hidden-card printout is used to advance a Duel.
"""
import argparse
import functools
import importlib.util
import json
import shutil
import ssl
import subprocess
import tempfile
import threading
from contextlib import contextmanager
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location('whole', Path(__file__).with_name('audit-match-full.py'))
whole = importlib.util.module_from_spec(spec)
spec.loader.exec_module(whole)
audit, ui = whole.audit, whole.ui
spec = importlib.util.spec_from_file_location('portable', Path(__file__).with_name('audit-duel-transfer.py'))
portable = importlib.util.module_from_spec(spec)
spec.loader.exec_module(portable)

DECK = dict(whole.DECK, extra=['44508094'], side=['33396948', '77637979'])
CARDS = json.loads((audit.ROOT / 'src/ui/CardIdentity.json').read_text(encoding='utf-8'))
MAIN = '.side-deck-card[data-section="mainDeck"][data-index="35"]'
EXTRA = '.side-deck-card[data-section="extraDeck"][data-index="0"]'
SPARE = '.side-deck-card[data-section="sideDeck"][data-index="1"]'
NEXT = '#btn-start-next-duel'
UNDO, REDO = '[data-history="undo"]', '[data-history="redo"]'
ACTIVE = 'localStorage.getItem("ygo_active_duel_v1")'
SIZES = {1366: 900, 390: 844, 320: 700, 740: 390}


def codes(deck):
    return [[int(card['id']) for card in deck[zone]] for zone in ['mainDeck', 'extraDeck', 'sideDeck']]


def swap(deck, zone, slot, reserve):
    result = [list(row) for row in deck]
    result[zone][slot], result[2][reserve] = result[2][reserve], result[zone][slot]
    return result


@contextmanager
def application(args):
    if args.url:
        yield args.url
        return
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        # WebKit also upgrades subresources on loopback with production CSP.
        # Keep that policy intact. The local certificate lives only in this test.
        protocol = 'http'
        if args.engine == 'webkit':
            protocol = 'https'
            tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            with tempfile.TemporaryDirectory(dir=args.output) as directory:
                cert, key = Path(directory) / 'cert.pem', Path(directory) / 'key.pem'
                subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
                                '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1',
                                '-days', '1', '-keyout', str(key), '-out', str(cert)], check=True,
                               stderr=subprocess.DEVNULL)
                tls.load_cert_chain(cert, key)
            server.socket = tls.wrap_socket(server.socket, server_side=True)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'{protocol}://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()


def play(context, url, output, case, production):
    width, timed = case['width'], case['timed']
    registered = [list(map(int, DECK[key])) for key in ['main', 'extra', 'side']]
    extra_only = swap(registered, 1, 0, 1)
    both = swap(extra_only, 0, 35, 0)
    probes, terms = [], set()
    deadlines, remaining = {}, []
    context.set_default_timeout(45000)
    context.add_init_script(whole.RNG)

    def loaded(tab, response):
        if production:
            assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
            assert tab.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def open_tab(profile=context):
        tab = profile.new_page()
        tab.on('dialog', lambda dialog: dialog.accept())
        tab.on('pageerror', lambda error: case['errors'].append(type(error).__name__))
        loaded(tab, tab.goto(url, wait_until='domcontentloaded'))
        return tab

    def hit(selector):
        button = page.locator(selector) if isinstance(selector, str) else selector
        button.tap() if case['touch'] else button.click()

    def check_tab(tab):
        assert not tab.evaluate('window.__auditCspViolations || []')
        assert not case['errors']

    def capture(step):
        check_tab(page)
        path = output / f'{width}-{step}.jpg'
        page.screenshot(path=str(path), quality=86, animations='disabled')
        case['captures'].append(path.name)
        print(width, step, flush=True)

    def private_ui():
        # Inspect text and attributes, including aria-label, title, alt, data
        # and asset paths. Exclude the public battlefield and public log.
        leaked = page.evaluate("""terms => {
          const surfaces = ['#side-deck-modal', '#gameover-modal', '#match-status', '#sr-announcer',
            '#duel-resume', '#duel-transfer-status', '#opponent-hand-total', '.concealed-card'];
          const text = [...document.querySelectorAll(surfaces.join(','))].flatMap(root =>
            [root.textContent, ...[root,...root.querySelectorAll('*')].flatMap(el =>
              [...el.attributes].map(attribute => attribute.value))]).join('\\n').toLowerCase();
          return terms.some(term => text.includes(term.toLowerCase()));
        }""", sorted(terms))
        assert not leaked, 'Private opposing card identity found in the interface'
        ui.verify_concealment(page)
        case['privacyChecks'] += 1

    def time_budget(clock, duel=None):
        if not timed:
            assert clock is None
            return
        assert clock and 0 < clock['remainingMs'] <= 3_000_000
        current = (clock['remainingMs'], clock['deadlineEpochMs'])
        if remaining:
            assert all(now <= prior for now, prior in zip(current, remaining[-1]))
        remaining.append(current)
        if duel is not None:
            threshold = clock['sideEndsAtRemainingMs']
            assert deadlines.setdefault(duel, threshold) == threshold
            assert threshold < clock['remainingMs'] <= threshold + 180_000
        else:
            assert 'sideEndsAtRemainingMs' not in clock

    def side(duel, deck, starter, *, restored=False):
        page.locator('#side-deck-modal').wait_for(state='visible')
        assert page.evaluate(ACTIVE) is None
        save = json.loads(page.evaluate(audit.SAVED))
        assert save['selectedDeckId'] == 'custom'
        time_budget(save['clock'], duel)
        checkpoint = json.loads(save['controller'])
        state, controller = checkpoint['engine']['state'], checkpoint['controller']
        assert checkpoint['catalogueRequired'] and state['status'] == 'between_games'
        assert len(state['games']) == state['gameNumber'] == duel-1
        assert state['scores'] == {'player': duel-2, 'opponent': 1}
        assert codes(state['registeredDecks']['player']) == registered
        active = state['activeDecks']['player']
        assert codes(active) == (registered if duel == 2 else both)
        assert codes(controller['stagedDecks'].get('player', active)) == deck
        decision = controller['pendingFirstPlayerDecision']
        assert decision['firstPlayerId'] == starter
        assert decision['chooserPlayerId'] == ('player' if duel == 2 else 'opponent')
        assert page.locator(NEXT).is_enabled() == bool(starter)
        assert page.locator('#first-player-choice').is_visible() == (duel == 2)
        assert page.locator(audit.STARTER).is_checked() == (starter == 'player')
        assert page.locator(audit.OTHER).is_checked() == (starter == 'opponent')
        assert f'Vous {duel-2}-1 IA' in page.locator('#side-deck-score').inner_text()
        assert page.locator('#side-deck-countdown').is_visible() == timed
        assert page.locator('.side-deck-card').count() == 43
        assert not page.locator('.side-deck-content').evaluate('el => el.scrollWidth > el.clientWidth+1')
        if restored:
            assert f'Match restauré avant le Duel {duel}' in page.locator('#side-deck-feedback').inner_text()
            assert page.locator('.side-search').input_value() == ''
            assert not page.locator('.side-deck-card.selected').count()
            case['restoredSides'].append(duel)
        if not probes:
            other = codes(state['registeredDecks']['opponent'])
            probes.extend(sorted(set(sum(other, [])) - set(sum(registered, []))))
            assert probes
            for code in probes:
                row = CARDS[str(code)]
                terms.update(str(s) for s in [code, *row[1:4]] if s)
            case['opposingIdentities'] = len(probes)
        private_ui()
        return checkpoint

    def reload_side(duel, deck, starter):
        check_tab(page)
        loaded(page, page.reload(wait_until='domcontentloaded'))
        return side(duel, deck, starter, restored=True)

    def stats(duels):
        data = page.evaluate('JSON.parse(localStorage.getItem("ygo_duel_statistics"))')
        assert data['duels'] == duels and data['draws'] == 0
        assert data['wins'] == data['reasons']['exodia'] == int(duels > 1)
        assert data['losses'] == data['reasons']['surrender'] == (2 if duels == 3 else 1)

    def result(duel, title, score):
        page.locator('#gameover-modal').wait_for(state='visible')
        assert title in page.locator('#gameover-title').inner_text()
        assert f'Vous {score} IA' in page.locator('#match-status').inner_text()
        assert page.evaluate(ACTIVE) is None
        stats(duel)
        case['scores'].append(score)

    def active(imported=False):
        ui.wait_until(page, f"() => !({audit.SAVED}) && Boolean({ACTIVE}) && "
                            "document.querySelector('#player-hand .card-entity') !== null", timeout=45)
        ui.await_player_main(page)
        assert page.evaluate(audit.SAVED) is None
        assert 'DUEL 3' in page.locator('#match-status').inner_text()
        assert 'Vous 1-1 IA' in page.locator('#match-status').inner_text()
        raw = page.evaluate(ACTIVE)
        saved = json.loads(raw.split(':', 1)[1])
        time_budget(saved['clock'])
        record = saved['record']
        assert record['startingPlayer'] == 'opponent'
        match = json.loads(saved['match'])
        state = match['engine']['state']
        assert state['status'] == 'active' and state['gameNumber'] == 3
        assert len(state['games']) == 2 and state['scores'] == {'player': 1, 'opponent': 1}
        assert codes(state['registeredDecks']['player']) == registered
        assert codes(state['activeDecks']['player']) == extra_only
        assert not match['controller']['stagedDecks'] and not match['controller']['sideHistory']
        for i, seat in enumerate(['player', 'opponent']):
            main, extra, _ = codes(state['activeDecks'][seat])
            assert record['main'][i] == main and record['extra'][i] == extra
        assert record['steps']
        if imported:
            assert page.evaluate('localStorage.getItem("ygo_duel_statistics")') is None
        else:
            stats(2)
        ui.verify_concealment(page)
        board = page.evaluate("""() => ({
          hand: [...document.querySelectorAll('#player-hand .card-entity')].map(card => card.dataset.id),
          occupied: [...document.querySelectorAll('.card-zone')].map(zone => !!zone.querySelector('.card-entity')),
          lp: ['player','opponent'].map(side => document.getElementById(side+'-lp').textContent)
        })""")
        return board, saved['turn'], record['trace'], saved['match']

    def transfer_to_phone():
        nonlocal page
        source = page
        raw = source.evaluate(ACTIVE)
        payload = portable.export_saved_duel(source)
        target = context.browser.new_context(viewport={'width': 390, 'height': 844},
                                             has_touch=True, is_mobile=True, reduced_motion='reduce',
                                             ignore_https_errors=production and url.startswith('https:'))
        try:
            page = open_tab(target)
            assert page.evaluate(ACTIVE) is None and page.evaluate(audit.SAVED) is None
            portable.upload_duel(page, payload[:-8])
            page.locator('#duel-transfer-status', has_text='impossible').wait_for()
            assert page.evaluate(ACTIVE) is None
            portable.upload_duel(page, payload)
            page.locator('#btn-resume-duel').wait_for(state='visible')
            assert page.evaluate(ACTIVE) == raw
            assert 'Duel 3 · Vous 1-1 IA' in page.locator('#duel-resume-detail').inner_text()
            private_ui()
            page.locator('#btn-resume-duel').tap()
            assert active(imported=True) == before
            capture('transfer-phone')
            assert source.evaluate(ACTIVE) == raw
            case['transfer'] = {'width': 390, 'refusedTruncation': True, 'sameBoard': True}
        finally:
            target.close()
            page = source

    page = open_tab()
    # WebKit can paint the setup page before the deferred game module
    # installs the form handlers. Wait for the initialized mode description.
    ui.wait_until(page, "() => document.querySelector('#mode-description').textContent.includes('semi-limitées')")
    hit('label:has(input[name="duel-series"][value="match"])')
    page.locator('#match-time-limit:enabled').wait_for()
    if page.locator('#match-time-limit').is_checked() != timed:
        hit('label:has(#match-time-limit)')
        assert page.locator('#match-time-limit').is_checked() == timed
    hit('[data-deck-id="custom"]')
    ui.wait_until(page, "() => document.querySelector('#deck-validity-badge').innerText === 'Deck valide'")
    hit('#btn-start-duel')
    hit(page.get_by_role('button', name='JE COMMENCE', exact=True))
    ui.await_player_main(page)
    hit('#btn-reset')
    result(1, 'DUEL 1 PERDU', '0-1')
    hit('#btn-restart-duel')
    side(2, registered, None)

    # An Extra cannot replace a Main. A rejected click must leave no history.
    hit(MAIN)
    hit(SPARE)
    assert 'Main Deck' in page.locator('#side-deck-feedback').inner_text()
    assert not page.locator(UNDO).count()
    hit(EXTRA)
    hit(SPARE)
    side(2, extra_only, None)
    hit(audit.SIDE)
    hit(MAIN)
    side(2, both, None)
    hit(audit.MAIN)
    reload_side(2, both, None)
    hit(UNDO)
    side(2, extra_only, None)
    hit(REDO)
    hit(audit.STARTER)
    second = side(2, both, 'player')
    # Only the local registration is searchable in the Side editor.
    for code in probes:
        page.locator('.side-search').fill(str(code))
        assert page.locator('.side-result').inner_text() == 'Aucune carte trouvée'
    hit('.side-clear')
    capture('side-2')

    # A second tab may refresh the Swiss clock. Once a choice or swap
    # changes, an older tab must neither start nor overwrite that Match.
    older, page = page, open_tab()
    assert side(2, both, 'player', restored=True) == second
    hit(audit.OTHER)
    side(2, both, 'opponent')
    older.locator('#side-save-retry').wait_for(state='visible')
    assert older.locator(NEXT).is_disabled()
    older, page = page, older
    page.bring_to_front()
    assert 'autre onglet' in page.locator('#side-save-status').inner_text()
    assert page.locator('#side-deck-editor').evaluate('el => el.inert')
    capture('conflict')
    hit('#side-save-retry')
    assert not page.locator('#side-deck-editor').evaluate('el => el.inert')
    side(2, both, 'opponent', restored=True)
    hit(audit.STARTER)
    second = side(2, both, 'player')
    older.locator('#side-save-retry').wait_for(state='visible')
    assert older.locator('#btn-abandon-match').is_disabled()
    check_tab(older)
    older.goto('about:blank')
    older.close()
    assert side(2, both, 'player') == second
    cross = width in [390, 740]
    if cross:
        # Leave one tab on the old score until the next Duel has ended.
        older, page = page, open_tab()
        assert side(2, both, 'player', restored=True) == second
    hit(NEXT)
    result(2, 'DUEL 2 GAGNÉ', '1-1')
    assert 'Exodia' in page.locator('#gameover-text').inner_text()
    private_ui()
    capture('result-2')

    # Close the live tab at the result. The opponent won the right to choose.
    page.close()
    if cross:
        page = older
        page.bring_to_front()
        page.locator('#side-save-retry').wait_for(state='visible')
        assert page.locator(NEXT).is_disabled()
        hit('#side-save-retry')
        assert not page.locator('#player-hand .card-entity').count()
        assert not page.locator('#log-content').text_content()
        case['refreshedScore'] = True
    else:
        page = open_tab()
    third = side(3, both, 'opponent', restored=True)
    assert not third['controller']['sideHistory']
    assert '2 échanges par rapport au Duel 1' in page.locator('.side-deck-registration').inner_text()
    hit('[data-reset="registered"]')
    side(3, registered, 'opponent')
    hit(EXTRA)
    hit(SPARE)
    side(3, extra_only, 'opponent')
    hit(UNDO)
    third = side(3, registered, 'opponent')
    assert reload_side(3, registered, 'opponent') == third
    hit(REDO)
    side(3, extra_only, 'opponent')
    capture('side-3')
    older, page = page, open_tab()
    side(3, extra_only, 'opponent', restored=True)
    hit(NEXT)
    before = active()
    older.locator('#side-save-retry').wait_for(state='visible')
    assert older.locator(NEXT).is_disabled()
    check_tab(older)
    older.goto('about:blank')
    older.close()
    assert page.evaluate(audit.SAVED) is None
    assert active() == before
    case['staleTabs'] = ['updated', 'consumed']
    hit('#btn-settings')
    hit('#btn-suspend-duel')
    page.locator('#btn-resume-duel').wait_for(state='visible')
    private_ui()
    assert not page.locator('#player-hand .card-entity, #side-deck-editor .side-deck-card').count()
    assert not page.locator('#log-content').text_content()
    check_tab(page)
    page.close()
    page = open_tab()
    page.locator('#btn-resume-duel').wait_for(state='visible')
    private_ui()
    assert 'Match TCG · Duel 3 · Vous 1-1 IA' in page.locator('#duel-resume-detail').inner_text()
    assert page.locator('#duel-resume').evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    capture('resume-3')
    if not case['touch']:
        transfer_to_phone()
    hit('#btn-resume-duel')
    assert active() == before
    case['resumedTurn'] = before[1]
    capture('duel-3')
    hit('#btn-reset')
    result(3, 'MATCH PERDU', '1-2')
    capture('complete')
    assert page.evaluate(audit.SAVED) is None
    loaded(page, page.reload(wait_until='domcontentloaded'))
    page.locator('#start-modal').wait_for(state='visible')
    assert page.locator('#duel-resume').is_hidden()
    assert page.evaluate(ACTIVE) is None and page.evaluate(audit.SAVED) is None
    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == DECK
    stats(3)
    check_tab(page)
    case['swissChecks'] = len(remaining)
    case['ok'] = True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=audit.ROOT / 'dist')
    parser.add_argument('--url')
    parser.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--executable')
    parser.add_argument('--width', type=int, action='append', choices=SIZES)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    executable = args.executable or (shutil.which('chromium') if args.engine == 'chromium' else None)
    report = {'ok': False, 'engine': args.engine, 'assets': None if args.url else audit.fingerprints(args.dist),
              'device': 'browser viewport', 'cases': []}
    try:
        with application(args) as url, sync_playwright() as pw:
            address = urlsplit(url)
            assert address.hostname in ['localhost', '127.0.0.1']
            report['protocol'] = address.scheme
            origin = f'{address.scheme}://{address.netloc}'
            browser = getattr(pw, args.engine).launch(executable_path=executable, headless=True)
            report['version'] = browser.version
            for width in args.width or [1366, 390, 320, 740]:
                touch = width < 1000
                case = {'width': width, 'height': SIZES[width], 'touch': touch, 'timed': width != 320,
                        'ok': False, 'scores': [], 'restoredSides': [], 'privacyChecks': 0, 'errors': [], 'captures': []}
                report['cases'].append(case)
                storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
                    {'name': 'ygo_custom_deck', 'value': json.dumps(DECK)}]}]}
                context = browser.new_context(storage_state=storage, reduced_motion='reduce', is_mobile=touch,
                                              ignore_https_errors=not args.url and args.engine == 'webkit',
                                              has_touch=touch, viewport={'width': width, 'height': SIZES[width]})
                try:
                    play(context, url, args.output, case, not args.url)
                finally:
                    context.close()
            browser.close()
            if not args.url:
                assert report['assets'] == audit.fingerprints(args.dist)
            report['ok'] = True
    finally:
        (args.output / 'report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
