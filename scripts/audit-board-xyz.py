#!/usr/bin/env python3
"""Exercise Xyz Summon, detaching and transferring chosen materials in a native TCG Advanced duel.

Use a local production bundle, no application hooks or injected duel commands.
Only the deterministic shuffle and a legal custom Deck are fixtures.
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
COWBOY = '12014404'
JINN = '97590747'
VORSE = '14898066'
DOUBLE = '43422537'
CYCLONE = '69176131'
OPENING = [JINN, VORSE, DOUBLE, CYCLONE, '48976825']


GILA = '45894482'
MAMMOTH = '40374923'
SHADOW = '63125616'
DRAGON = '33113958'
SHARK = '59479050'
SPY = '7672244'
WOK = '80161395'
BOOK = '14087893'


def opening(transfer):
    if not transfer:
        return OPENING
    last = {'cross': SPY, 'long': SPY, 'interrupt': WOK, 'book': BOOK}.get(transfer, '48976825')
    return [GILA, GILA, GILA, SHADOW if transfer == 'long' else MAMMOTH, last]


def fixture(transfer=False):
    deck = piles.fixture(False)
    for index, code in zip([11, 14, 18, 4, 25], opening(transfer)):
        deck['main'][index] = code
    deck['extra'] = [DRAGON, SHARK] if transfer else [COWBOY]
    assert len(deck['main']) == 40 and max(Counter(deck['main']).values()) <= 3
    return deck


def restore_on_target(page, target):
    """Interrupt WebGL, without submitting the player's pending Book of Moon target."""
    before = board.facts(page)
    assert page.locator(target + '.board-decision-selected').count() == 1
    assert page.locator('.board-decision-confirm').is_enabled()
    assert page.locator('#btn-end-turn').is_disabled()
    result = page.locator('canvas.real-duel-scene-3d-canvas').evaluate("""async (canvas, target) => {
        const gl = canvas.getContext('webgl2');
        const ext = gl.getExtension('WEBGL_lose_context');
        const checkpoint = localStorage.getItem('ygo_active_duel_v1');
        const selected = document.querySelector(target);
        const confirm = document.querySelector('.board-decision-confirm');
        const focus = document.activeElement;
        function unchanged() {
            return checkpoint && checkpoint === localStorage.getItem('ygo_active_duel_v1')
                && selected === document.querySelector(target) && selected.matches('.board-decision-selected')
                && !confirm.disabled && confirm.isConnected && focus === document.activeElement;
        }
        const event = name => new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(Error(name)), 15000);
            canvas.addEventListener(name, () => { clearTimeout(timeout); resolve(); }, { once:true });
        });
        const lost = event('webglcontextlost');
        ext.loseContext();
        await lost;
        if (!gl.isContextLost() || !unchanged()) throw Error('Target missing during WebGL loss');
        const notice = document.querySelector('.real-duel-context-notice[role="status"]');
        if (!notice?.checkVisibility() || getComputedStyle(notice).pointerEvents !== 'none'
            || notice.getBoundingClientRect().right > innerWidth) throw Error('Missing or blocking loss notice');
        gl.getError();
        await new Promise(resolve => setTimeout(resolve, 150));
        const restored = event('webglcontextrestored');
        ext.restoreContext();
        await restored;
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let visible = 0;
        for (let i=3; i<pixels.length; i+=4) if (pixels[i]) visible++;
        if (gl.isContextLost() || gl.getError() || !visible || !unchanged())
            throw Error('WebGL frame or pending choice not restored');
        if (!notice.classList.contains('sr-only')) throw Error('Stale loss notice');
        return {width:w, height:h, visible, checkpointPreserved:true, focusPreserved:true, noticeCleared:true};
    }""", target)
    assert board.facts(page) == before
    return result


def run(page, url, out, view, export_pending=None):
    deck = fixture(view.get('transfer'))
    touch = view['touch']
    view.update(stages=[], pageErrors=[], nativeFailures=[], trace=[])
    page.on('pageerror', lambda error: view['pageErrors'].append(str(error)[:500]))
    page.on('requestfailed', lambda r: view['nativeFailures'].append(urlsplit(r.url).path)
            if '/native/' in r.url else None)
    page.add_init_script(ui.RNG_FIXTURE)
    page.add_init_script(f"localStorage.setItem('ygo_custom_deck',{json.dumps(json.dumps(deck))});")
    response = page.goto(url, wait_until='domcontentloaded')
    if export_pending is None or response.header_value('content-security-policy'):
        assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
        assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'

    def click(selector):
        board.click(page, selector, touch)

    def settle():
        board.settle(page, view['trace'], touch)

    def capture(stage):
        assert not page.locator('#decision-modal, #public-zone-modal, #extra-deck-modal').filter(visible=True).count()
        assert not page.evaluate('document.body.scrollWidth > innerWidth')
        if export_pending is None:
            board.capture(page, out, stage, view)

    def count(pile):
        return int(page.locator(f'#player-{pile}-count').inner_text())

    def check_pile(pile, title, expected):
        # Real clicks and taps must reach public piles outside a decision too.
        click(f'#{pile}-zone')
        page.locator('#public-zone-modal').wait_for(state='visible', timeout=6000)
        assert page.locator('#public-zone-title').inner_text() == f'{title} ({len(expected)})'
        cards = page.locator('#public-zone-list .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')
        view.setdefault('publicPiles', []).append({'pile': pile, 'cards': cards})
        assert cards == expected, cards
        click('#btn-close-public-zone')

    def zone(selector):
        board.wait_dock(page, 'CHOISIR LA ZONE')
        click(f'{selector}.board-decision-target')
        assert page.locator(f'{selector}.board-decision-selected').count() == 1
        click('.board-decision-confirm')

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

    assert Counter(page.locator('#player-hand .card-entity').evaluate_all('els=>els.map(e=>e.dataset.id)')) == Counter(opening(view.get('transfer')))
    if view.get('transfer'):
        material_id = opening(view['transfer'])[3]
        material_name = 'The Shadow Who Controls the Dark' if material_id == SHADOW else 'Mammoth Graveyard'
        # Three Special Summons and one Normal Summon let the native engine
        # offer both Rank 3 Xyz Monsters on the first turn.
        for i in range(3):
            click('#btn-native-actions')
            board.wait_dock(page, 'EFFETS ET INVOCATIONS')
            click(f'#player-hand .board-decision-target[data-id="{GILA}"]')
            click('.board-decision-option:has-text("Invoquer spécialement")')
            zone(f'.player-m-zone[data-index="{i}"]')
            board.wait_dock(page, 'CHOISIR LA POSITION')
            click('.board-decision-option[data-stance="1"]')
            settle()
        click(f'#player-hand .card-entity[data-id="{material_id}"]')
        click('.player-m-zone[data-index="3"].active-zone')
        click('#btn-action-faceup')
        if board.dock_title(page) == 'CHOISIR LA ZONE':
            zone('.player-m-zone[data-index="3"]')
        settle()
        hosts = ['.extra-m-zone[data-index="0"]' if touch else '.player-m-zone[data-index="0"]',
                 '.player-m-zone[data-index="1"]']
        for i, label in enumerate(['LeVirtue Dragon', 'Rebarian Shark']):
            click('#btn-native-actions')
            board.wait_dock(page, 'EFFETS ET INVOCATIONS')
            click('#player-extra-zone.board-decision-target')
            if page.locator('.board-pile-option').count():
                click(f'.board-pile-option[aria-label*="{label}"]')
            board.wait_dock(page, 'CHOISIR LES MATÉRIELS')
            for n in (2*i, 2*i+1):
                click(f'.player-m-zone[data-index="{n}"].board-decision-target')
            zone(hosts[i])
            board.wait_dock(page, 'CHOISIR LA POSITION')
            click('.board-decision-option[data-stance="1"]')
            settle()

        def stacks(counts):
            lists = []
            for selector, total in zip(hosts, counts):
                page.locator(selector).focus()
                assert page.locator(f'{selector} .public-xyz-badge').text_content().strip() == f'Xyz {total}'
                names = page.locator('#inspector-display .public-material-list li').all_text_contents()
                assert len(names) == total, names
                lists.append(names)
            view.setdefault('materials', []).append(counts)
            view.setdefault('inspector', []).append(lists)
            return lists

        assert material_name in stacks([2, 2])[1][1]
        capture('two-stacks')
        cross = view['transfer'] in ('cross','long')
        interrupt = view['transfer'] == 'interrupt'
        if cross:
            click(f'#player-hand .card-entity[data-id="{SPY}"]')
            click('.player-s-zone.active-zone')
            click('#btn-action-faceup')
            board.wait_dock(page, 'CHOISIR LES CARTES')
            click(hosts[1] + '.board-decision-target')
            click('.board-decision-confirm')
            hosts[1] = '.opponent-m-zone[data-index="0"]'
            zone(hosts[1])
            settle()
            assert material_name in stacks([2, 2])[1][1]
            capture('control')
        click('#btn-native-actions')
        board.wait_dock(page, 'EFFETS ET INVOCATIONS')
        click(hosts[0] + '.board-decision-target')
        click('.board-decision-option:has-text("Transférer")')
        click(hosts[0] + '.board-decision-target')
        if export_pending is not None and view.get('exportFirstTarget'):
            page.wait_for_selector(hosts[0] + '.board-decision-selected')
            return export_pending(page)
        click(hosts[1] + '.board-decision-target')
        covered = view['transfer'] == 'book'
        if covered:
            # Turning the target face-down does not make it leave the field.
            # The engine must still offer the correct physical pile.
            click(f'#player-hand .board-decision-target[data-id="{BOOK}"]')
            zone('.player-s-zone[data-index="0"]')
            board.wait_dock(page, 'CHOISIR LES CARTES')
            if view.get('loseContext'):
                for mode in ('arena', 'real'):
                    click('#btn-toggle-view')
                    page.locator(f'#btn-toggle-view[data-view-mode="{mode}"]:not([aria-busy="true"])').wait_for()
            click(hosts[1] + '.board-decision-target')
            if view.get('loseContext'):
                view['restoredTarget'] = restore_on_target(page, hosts[1])
                capture('restored-target')
            click('.board-decision-confirm')
            board.wait_dock(page, 'PILE DE DÉPART')
            if view.get('loseContext'):
                click('#btn-toggle-view')
                page.locator('#btn-toggle-view[data-view-mode="compact"]').wait_for()
            assert page.locator(hosts[1]+' .placed-facedown').count() == 1
            assert not page.locator(hosts[1]+' .public-xyz-badge').count()
            view['concealed'] = True
            capture('covered')
        if interrupt:
            # The second Chain Link pays the cost by tributing a target.
            # No choice of a donor or material should follow.
            click(f'#player-hand .board-decision-target[data-id="{WOK}"]')
            zone('.player-s-zone[data-index="0"]')
            click(hosts[0] + '.board-decision-target')
            settle()
            log = page.locator('#log-content .log-entry').all_text_contents()
            notices = page.locator('.duel-zone-record li').all_text_contents()
            view['interruption'] = [x for x in notices if 'Transfert Xyz' in x]
            assert len(view['interruption']) == 1 and 'sans effet' in view['interruption'][0], notices
            assert sum('Transfert Xyz sans effet' in x for x in log) == 1
            assert page.locator(hosts[1] + ' .public-xyz-badge').text_content().strip() == 'Xyz 2'
            assert not page.locator('.board-transfer-marker, .board-xyz-stack').count()
            assert count('gy') == 4 and count('extra') == 0
            capture('interrupted')
            # The replay must restore the receipt once, without re-announcing it
            # or reconstructing a card from the current occupant of the slot.
            page.reload(wait_until='domcontentloaded')
            click('#btn-resume-duel')
            page.locator('#start-modal').wait_for(state='hidden')
            settle()
            assert page.locator('.duel-zone-record li').all_text_contents() == notices
            assert not page.locator('#board-fx-announcer').text_content()
            assert count('gy') == 4 and count('extra') == 0
            click('#btn-duel-recap')
            click('#duel-recap [data-filter="zone"]')
            rows = page.locator('#duel-recap .duel-recap-list li').all_text_contents()
            view['interruptionResumed'] = [x for x in rows if 'Transfert Xyz' in x]
            assert len(view['interruptionResumed']) == 1 and 'sans effet' in view['interruptionResumed'][0], rows
            capture('resumed-recap')
            click('.duel-recap-close')
            return
        board.wait_dock(page, 'PILE DE DÉPART')
        capture('pair')
        route = ('Adv. M1' if cross else 'M2') + ' → ' + ('Extra 1' if touch else 'M1')
        if cross:
            click(hosts[0] + '.board-decision-target')
            assert ' → Adv. M1' in page.locator('#board-decision-status').text_content()
        click(hosts[1] + '.board-decision-target')
        assert route in page.locator('#board-decision-status').text_content()
        assert route in page.locator('.board-direct-confirm').get_attribute('aria-label')
        markers = page.locator('.board-transfer-marker')
        assert markers.all_text_contents() == ['Départ', 'Arrivée']
        view['markers'] = markers.evaluate_all('els=>els.map(e=>({label:e.textContent,visible:!e.hidden,bearing:e.dataset.bearing}))')
        assert all(m['visible'] for m in view['markers']), view['markers']
        capture('preview')
        if cross or covered:
            # Reload with an unconfirmed donor. The native engine must offer
            # the same pair again before the route or confirm button returns.
            page.reload(wait_until='domcontentloaded')
            click('#btn-resume-duel')
            page.locator('#start-modal').wait_for(state='hidden')
            board.wait_dock(page, 'PILE DE DÉPART')
            assert page.locator(hosts[1] + '.board-decision-selected').count() == 1
            view['routeResumed'] = page.locator('#board-decision-status').text_content()
            assert route in view['routeResumed']
            assert route in page.locator('.board-direct-confirm').get_attribute('aria-label')
            assert markers.all_text_contents() == ['Départ', 'Arrivée']
            capture('resumed-preview')
            view['resumedMarkers'] = markers.evaluate_all('''els=>els.map(e=>{
                const arrow=getComputedStyle(e,'::after');
                return {visible:!e.hidden,bearing:e.dataset.bearing,arrow:arrow.clipPath !== 'none'};
            })''')
            assert all(m['visible'] for m in view['resumedMarkers']), view['resumedMarkers']
            assert view['resumedMarkers'][0]['bearing'] == ''
            assert all(not m['bearing'] or m['arrow'] for m in view['resumedMarkers'])
        click('.board-decision-confirm')
        assert not markers.count()
        click(hosts[1] + '.board-decision-target')
        board.wait_dock(page, 'TRANSFERT XYZ · ' + route)
        confirm = page.locator('.board-xyz-confirm')
        assert confirm.is_disabled()
        assert route in confirm.text_content()
        tray = page.locator('.board-xyz-stack')
        tray.wait_for(state='visible', timeout=6500)
        view['tray'] = tray.evaluate("""e=>{
            const r=e.getBoundingClientRect(),dock=document.querySelector('#board-decision-prompt').getBoundingClientRect();
            const z=document.querySelector('.board-decision-target').getBoundingClientRect();
            return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,dock:dock.top,
                overlapsHost:r.left<z.right && r.right>z.left && r.top<z.bottom && r.bottom>z.top};
        }""")
        rect = view['tray']
        assert 0 <= rect['left'] < rect['right'] <= view['width'] and 0 <= rect['top'] < rect['bottom'] <= view['height']
        assert not rect['overlapsHost'] and (not touch or rect['bottom'] <= rect['dock']+1)
        click('.board-xyz-material[data-number="1"]')
        if touch:
            click('.board-xyz-material[data-number="2"]')
        else:
            page.keyboard.press('ArrowRight')
            page.keyboard.press('Enter')
        assert page.locator(f'.board-xyz-material[aria-pressed="true"][aria-label*="{material_name}"]').count() == 1
        view['route'] = route
        view['buttons'] = page.locator('.board-xyz-stack button').evaluate_all('''items=>items.map(e=>{
            const r=e.getBoundingClientRect();
            return {w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
        })''')
        assert len(view['buttons']) == 3 and all(b['w']>=44 and b['h']>=44 and b['hit'] for b in view['buttons']), view
        if view['transfer'] == 'long':
            view['labels'] = page.locator('.board-pile-option > span:last-child, .board-xyz-material > span, .board-pick span:first-child').evaluate_all('''items=>items.map(e=>({
                text:e.textContent, w:e.clientWidth, h:e.clientHeight, sw:e.scrollWidth, sh:e.scrollHeight,
                fits: e.clientWidth > 0 && e.clientHeight > 0 && e.scrollWidth <= e.clientWidth+1 && e.scrollHeight <= e.clientHeight+1
            }))''')
            assert len(view['labels']) == 5 and all(item['fits'] for item in view['labels']), view['labels']
            assert sum(material_name in item['text'] for item in view['labels']) == 3
            assert page.locator('.board-pile-cards').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            # The selection chip must not cover the chosen name on the board.
            assert page.locator('.board-xyz-material[aria-pressed="true"]').evaluate('''button=>{
                const chip=getComputedStyle(button,'::after');
                return parseFloat(chip.top)+parseFloat(chip.height)+parseFloat(chip.paddingTop)+parseFloat(chip.paddingBottom)
                    <= button.querySelector('span').getBoundingClientRect().top-button.getBoundingClientRect().top
            }''')
        if export_pending is not None:
            return export_pending(page)
        capture('transfer')
        if (cross or covered) and view['resumeMaterial']:
            # Resume the second choice independently. The native ordinal and
            # stack must be restored without submitting the answer.
            page.reload(wait_until='domcontentloaded')
            click('#btn-resume-duel')
            page.locator('#start-modal').wait_for(state='hidden')
            board.wait_dock(page, 'TRANSFERT XYZ · ' + route)
            tray.wait_for(state='visible',timeout=6500)
            restored = tray.locator('.board-xyz-material[aria-pressed="true"]')
            assert restored.count() == 1 and material_name in restored.get_attribute('aria-label')
            assert confirm.is_enabled() and route in confirm.text_content()
            view['materialResumed'] = restored.evaluate("""e=>{
                const r=e.getBoundingClientRect();
                return {number:e.dataset.number,focus:e===document.activeElement,
                    hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
            }""")
            assert view['materialResumed']['number'] == '2' and view['materialResumed']['hit'], view
            if not touch:
                assert view['materialResumed']['focus'], view
            capture('resumed-material')
        if touch:
            click('.board-xyz-confirm')
        else:
            page.keyboard.press('End')
            assert confirm.evaluate('e=>document.activeElement===e')
            page.keyboard.press('Enter')
        settle()
        assert not confirm.count() and count('gy') == int(cross or covered) and count('extra') == 0
        if covered:
            page.locator(hosts[0]).focus()
            assert page.locator(hosts[0]+' .public-xyz-badge').text_content().strip() == 'Xyz 3'
            names = page.locator('#inspector-display .public-material-list li').all_text_contents()
            assert len(names) == 3 and material_name in names[2]
            assert page.locator(hosts[1]+' .placed-facedown').count() == 1
            assert not page.locator(hosts[1]+' .public-xyz-badge').count()
            view['delivered'] = len(names)
            view['transferNotices'] = [x for x in page.locator('.duel-zone-record li').all_text_contents() if 'Transfert de Matériel Xyz' in x]
            assert len(view['transferNotices']) == 1 and 'sans effet' not in view['transferNotices'][0]
        else:
            assert material_name in stacks([3, 1])[0][2]
        capture('after')
        return
    if not view['positionOnly']:
        check_pile('opponent-graveyard', 'CIMETIÈRE ADVERSE', [])
        check_pile('opponent-banished', 'CARTES BANNIES ADVERSES', [])
        check_pile('player-banished', 'VOS CARTES BANNIES', [])
        check_pile('player-graveyard', 'VOTRE CIMETIÈRE', [])
    board.place(page, DOUBLE, 'spell', touch, view['trace'])
    board.place(page, JINN, 'monster', touch, view['trace'])
    click(f'#player-hand .card-entity[data-id="{VORSE}"]')
    click('.player-m-zone[data-index="1"].active-zone')
    click('#btn-action-faceup')
    if board.dock_title(page) == 'CHOISIR LA ZONE':
        zone('.player-m-zone[data-index="1"]')
    settle()
    capture('pair')
    click('#btn-native-actions')
    board.wait_dock(page, 'EFFETS ET INVOCATIONS')
    click('#player-extra-zone.board-decision-target')
    click('.board-pile-option[aria-label*="Gagaga Cowboy"]')
    board.wait_dock(page, 'CHOISIR LES MATÉRIELS')
    click(f'.player-m-zone.board-decision-target:has(.card-entity[data-id="{JINN}"])')
    click(f'.player-m-zone.board-decision-target:has(.card-entity[data-id="{VORSE}"])')

    # The same overlay selector must work in a Main and a shared Extra Zone.
    host = '.extra-m-zone[data-index="0"]' if touch else '.player-m-zone[data-index="2"]'
    zone(host)
    board.wait_dock(page, 'CHOISIR LA POSITION')
    positions = page.locator('.board-decision-option[data-stance]')
    assert positions.all_inner_texts() == ['ATTAQUE FACE RECTO', 'DÉFENSE FACE RECTO']
    assert positions.evaluate_all("""items => items.every(button => {
        const r = button.getBoundingClientRect();
        return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth
          && button.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))
    })""")
    assert page.locator(host).get_attribute('data-position-preview') == '1'
    assert not page.locator(f'{host} .card-entity').count()
    if not touch:
        page.keyboard.press('ArrowRight')
        assert page.locator(host).get_attribute('data-position-preview') == '4'
        page.keyboard.press('Escape')
        assert positions.last.evaluate('e=>e===document.activeElement')
    capture('position')
    if touch:
        click('.board-decision-option[data-stance="4"]')
    else:
        page.keyboard.press('Enter')
    settle()
    assert not page.locator('[data-position-preview]').count()
    assert page.locator(f'{host} .card-entity[data-id="{COWBOY}"]').count() == 1
    assert count('extra') == 0 and count('gy') == 1

    def check_badge(total):
        # Focusing the public host updates the inspector without issuing a duel
        # command. Inspect names independently of the native choice labels.
        page.locator(host).focus()
        badge = page.locator(f'{host} .public-xyz-badge')
        assert badge.is_visible() and badge.text_content().strip() == f'Xyz {total}'
        assert not page.locator(f'{host} .public-counter-badge').count()
        assert f'{total} Matériel' in page.locator(host).get_attribute('aria-label')
        names = page.locator('#inspector-display .public-material-list li').all_text_contents()
        assert len(names) == total, names
        if total:
            assert 'La Jinn' in names[0], names
        if total == 2:
            assert 'Vorse Raider' in names[1], names
        view.setdefault('inspector', []).append(names)
        view.setdefault('materials', []).append(total)

        # Measure the flat card, not its upright hologram. Desktop perspective
        # foreshortens even an attacking card, so compare against its zone too.
        card = page.locator(f'{host}.defense-position > .card-flat-on-board[data-id="{COWBOY}"]')
        # Measure in place. Waiting for a moving 3D board to stop before
        # scrolling a non-interactive card races the material animation.
        card.wait_for(state='visible')
        dimensions = card.evaluate("""async card => {
            const transitions = card.getAnimations().filter(a =>
                ['rotate', 'transform', 'scale'].includes(a.transitionProperty));
            await Promise.allSettled(transitions.map(a => a.finished));
            const {width, height} = card.getBoundingClientRect();
            const zone = card.parentElement.getBoundingClientRect();
            return {width, height, zoneWidth:zone.width, zoneHeight:zone.height};
        }""")
        view.setdefault('defenseCards', []).append(dimensions)
        assert card.is_visible() and dimensions['width'] > dimensions['height'] > 0, dimensions
        assert dimensions['width'] / dimensions['height'] > dimensions['zoneWidth'] / dimensions['zoneHeight'], dimensions

    def detach(name, size, stage):
        board.wait_dock(page, 'CHOISIR LES CARTES')
        assert not page.locator('#decision-modal').is_visible()
        assert page.locator('#btn-end-turn').is_disabled()
        target = f'{host}.board-decision-target'
        click(target)
        options = page.locator('.board-pile-option')
        options.first.wait_for(state='visible')
        labels = options.evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
        view.setdefault('choices', []).append(labels)
        assert len(labels) == size and all('Matériel Xyz' in label for label in labels)
        assert any('La Jinn' in label for label in labels)
        assert any('Vorse Raider' in label for label in labels) == (size == 2)
        assert page.locator(target).get_attribute('aria-expanded') == 'true'
        assert page.locator('.board-decision-confirm').is_disabled()
        ui.wait_until(page, """size => {
            const images = [...document.querySelectorAll('.board-pile-option img')];
            return images.length === size && images.every(img => img.complete && img.naturalWidth > 0
                && new URL(img.src).origin === location.origin);
        }""", size, timeout=8)
        tray = page.locator('.board-xyz-stack')
        tray.wait_for(state='visible', timeout=4000)
        cards = tray.locator('.board-xyz-material')
        numbers = cards.evaluate_all('els=>els.map(e=>Number(e.dataset.number))')
        assert numbers == list(range(1, size+1))
        assert cards.evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))') == labels
        assert tray.locator('.board-xyz-confirm').is_disabled()
        if size == 2:
            click('.board-xyz-material[data-number="1"]')
            assert page.locator('.board-pick[aria-label*="Carte 1"]').count() == 1
            assert page.locator('.board-xyz-confirm').is_enabled()
            if touch:
                click('.board-xyz-material[data-number="2"]')
            else:
                page.keyboard.press('ArrowRight')
                assert cards.last.evaluate('e=>document.activeElement===e')
                page.keyboard.press('Enter')
            assert page.locator('.board-pick[aria-label*="Carte 2"]').count() == 1
        else:
            click('.board-xyz-material[data-number="1"]')
        assert tray.locator(f'[aria-pressed="true"][aria-label*="{name}"]').count() == 1
        assert page.locator('.board-pile-option[aria-pressed="true"]').count() == 1
        assert page.locator('.board-decision-confirm').is_enabled()
        assert count('gy') == 3 - size
        buttons = tray.locator('button').evaluate_all('''items=>items.map(e=>{
            const r=e.getBoundingClientRect();
            return {w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
        })''')
        assert all(b['w']>=44 and b['h']>=44 and b['hit'] for b in buttons), buttons
        view.setdefault('stacks', []).append(dict(numbers=numbers,buttons=buttons,chosen=name))
        capture(stage)
        if touch:
            click('.board-xyz-confirm')
        else:
            page.keyboard.press('End')
            assert tray.locator('.board-xyz-confirm').evaluate('e=>document.activeElement===e')
            page.keyboard.press('Enter')
        settle()
        assert not tray.count()

    check_badge(2)
    capture('cowboy')
    if view['positionOnly']:
        return
    # The cost removes just the second material. In Defense Position the
    # Cowboy effect inflicts exactly 800 damage even on the first turn.
    click('#btn-native-actions')
    board.wait_dock(page, 'EFFETS ET INVOCATIONS')
    click(f'{host}.board-decision-target')
    detach('Vorse Raider', 2, 'choose-second')
    ui.wait_until(page, "()=>document.querySelector('#opponent-lp').textContent.trim()==='7200'")
    check_badge(1)
    capture('one-left')
    check_pile('player-graveyard', 'VOTRE CIMETIÈRE', [DOUBLE, VORSE])

    # Space Cyclone first selects the host, then the remaining material.
    # This is a new native choice from the effect, not an old selection.
    click(f'#player-hand .card-entity[data-id="{CYCLONE}"]')
    click('.player-s-zone.active-zone')
    click('#btn-action-faceup')
    board.wait_dock(page, 'CHOISIR LES CARTES')
    click(f'{host}.board-decision-target')
    click('.board-decision-confirm')
    detach('La Jinn', 1, 'last-material')
    check_badge(0)
    assert page.locator(f'{host} .card-entity[data-id="{COWBOY}"]').count() == 1
    assert count('gy') == 4 and count('extra') == 0 and count('deck') == 35
    assert page.locator('#opponent-lp').inner_text().strip() == '7200'
    assert page.locator('#player-lp').inner_text().strip() == '8000'
    check_pile('player-graveyard', 'VOTRE CIMETIÈRE', [DOUBLE, VORSE, JINN, CYCLONE])
    capture('empty')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, action='append')
    parser.add_argument('--short', action='store_true', help='Use 568 and 667 px heights on small phones')
    parser.add_argument('--resume-material', action='store_true', help='Reload with the chosen material before final confirmation')
    scenario = parser.add_mutually_exclusive_group()
    scenario.add_argument('--transfer', nargs='?', choices=['same','cross','interrupt','long','book'], const='same', help='Transfer one chosen material between two field stacks')
    parser.add_argument('--no-webgl', action='store_true', help='Exercise the compact board without hardware graphics')
    scenario.add_argument('--position-only', action='store_true', help='Stop after the position and material checks')
    parser.add_argument('--lose-context', action='store_true', help='Lose WebGL with a pending target during --transfer book')
    args = parser.parse_args()
    if args.lose_context and (args.transfer != 'book' or args.no_webgl):
        parser.error('--lose-context requires --transfer book and WebGL')
    args.output = args.output or ROOT.parent / 'board-xyz-audit'
    args.output.mkdir(parents=True, exist_ok=True)
    ui.AuditServer.headers_to_add = ui.production_headers()
    handler = functools.partial(ui.AuditServer, directory=str(args.dist))
    report = {'ok': False, 'scenario': 'xyz-transfer' if args.transfer else 'xyz', 'assets': piles.fingerprints(args.dist), 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                    args=['--no-sandbox','--disable-webgl'] if args.no_webgl else ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for width in args.width or [1440, 390]:
                height, touch = (844, True) if width < 500 else (1000, False)
                if args.short and touch:
                    height = 568 if width <= 320 else 667
                view = {'width': width, 'height': height, 'resumeMaterial':args.resume_material, 'touch': touch, 'positionOnly': args.position_only, 'transfer': args.transfer, 'webglDisabled': args.no_webgl, 'loseContext': args.lose_context}
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion='reduce')
                page = context.new_page()
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', args.output, view)
                    assert not page.locator('.board-decision-target, .board-pile-option').count()
                    assert page.evaluate('JSON.parse(localStorage.getItem("ygo_custom_deck"))') == fixture(args.transfer)
                    view['cspViolations'] = page.evaluate('window.__auditCspViolations||[]')
                    assert not any(view[key] for key in ('pageErrors', 'nativeFailures', 'cspViolations'))
                except Exception as error:
                    page.screenshot(path=str(args.output / f'failure-{width}.png'), animations='disabled')
                    if page.locator('#board-decision-prompt').count():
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
    print(f"Xyz materials verified on {len(report['viewports'])} viewport(s).")


if __name__ == '__main__':
    main()
