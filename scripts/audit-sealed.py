#!/usr/bin/env python3
"""Open sealed products through the production UI, persist pulls and import a Deck.

Build first. Requires Python 3, Playwright and Chromium. Each viewport starts in
a new profile under the app's actual CSP. Uses real draws and controls only.
Pass --all-products to test each edition, otherwise one per packaging family.
"""
import argparse
from collections import Counter
import functools
import hashlib
from http.server import ThreadingHTTPServer
import importlib.util
import json
from pathlib import Path
import re
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('piles', ROOT / 'scripts/audit-board-piles.py')
piles = importlib.util.module_from_spec(spec)
spec.loader.exec_module(piles)
ui = piles.ui
KINDS = ('booster', 'tuck', 'box', 'tin', 'blister', 'calendar', 'display', 'deck')
PRODUCT = '#sealed-modal [data-product-id][data-kind]'
REVEAL = '#se-reveal .foil-card'
PRINT = '#sealed-modal .se-print'


class SealedServer(ui.AuditServer):
    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (ConnectionResetError, BrokenPipeError):
            # Changing the receipt or closing the page cancels offscreen scans.
            pass


def run(page, url, out, view, all_products):
    width = view['width']
    view.update(pageErrors=[], cspViolations=[], failedResponses=[], stages=[], opened=[])
    page.on('pageerror', lambda error: view['pageErrors'].append(str(error)[:500]))
    page.on('response', lambda r: view['failedResponses'].append([r.status, urlsplit(r.url).path])
            if r.status >= 400 else None)
    page.add_init_script("""window.addEventListener('securitypolicyviolation', e => {
        (window.__auditCspViolations ||= []).push([e.effectiveDirective, e.blockedURI]);
    })""")

    def click(selector):
        piles.board.click(page, selector, view['touch'])

    def capture(stage):
        overflow = page.evaluate("""() => [...document.querySelectorAll('body, #sealed-modal, #se-inspect')]
            .filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.localName)""")
        assert not overflow, (stage, overflow)
        page.screenshot(path=str(out / f'{stage}-{width}.png'), animations='disabled')
        view['stages'].append(stage)

    def owned(total):
        ui.wait_until(page, "n=>document.querySelector('#se-owned')?.dataset.total===String(n)", total, timeout=6)

    def enter(total):
        response = page.goto(url, wait_until='domcontentloaded') if not total else page.reload()
        assert response.header_value('content-security-policy') == ui.production_headers()['Content-Security-Policy']
        assert page.evaluate('typeof window.__YGO_QA__') == 'undefined'
        click('#btn-open-sealed')
        page.locator(PRODUCT).first.wait_for()
        owned(total)

    def prints(selector):
        cards = page.locator(selector).evaluate_all('els=>els.map(e=>[e.dataset.passcode,e.dataset.rarity])')
        assert cards and all(code and code.isdecimal() and finish for code, finish in cards), (selector, cards)
        return [(int(code), finish) for code, finish in cards]

    def saved_deck():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_custom_deck'))")

    def check_finishes():
        click('#se-guide')
        finishes = page.locator('.se-swatch').evaluate_all('els=>els.map(e=>e.dataset.finish)')
        assert len(set(finishes)) == len(finishes) >= 20
        view['finishes'] = finishes
        for key in finishes:
            click(f'.se-swatch[data-finish="{key}"]')
            identity, rarity = prints('.se-demo .foil-card')[0]
            assert rarity == key
            assert 'Finition libre' not in page.locator('.se-demo .se-proxy').inner_text()
            assert int(page.locator('.se-example select').last.input_value()) == identity
        card = page.locator('.se-demo .foil-card')
        card.scroll_into_view_if_needed()
        if not view['touch']:
            card.hover()
            assert card.get_attribute('data-lit') == 'true'
        capture('finishes')
        page.locator('.se-example select').first.select_option('same')
        chosen = prints('.se-demo .foil-card')[0][0]
        click('.se-swatch[data-finish="common"]')
        assert prints('.se-demo .foil-card') == [(chosen, 'common')]
        click('#se-back')

    def check_product_guide():
        click('#se-product-guide')
        slot = page.locator('.se-slot')
        click('.se-swatch[data-finish="secret"]')
        assert slot.inner_text().replace('\xa0',' ').endswith('2 %')
        assert 'Position 5' in slot.inner_text()
        assert page.locator('.se-example select').last.locator('option').count() == 11
        click('#se-compare')
        card = page.locator('.se-demo .foil-card')
        matte = card.locator('.se-matte img')
        assert matte.get_attribute('src') == card.locator('.foil-surface > img').get_attribute('src')
        assert matte.evaluate('e=>e.decode().then(()=>e.naturalWidth)') > 0
        degree = page.locator('.se-lamp input')
        degree.press('End')
        assert page.locator('.se-lamp output').inner_text() == '+60°'
        split = page.locator('.se-split input')
        split.press('ArrowLeft')
        assert split.input_value() == '49'
        assert '51%' in card.locator('.se-matte').evaluate('e=>getComputedStyle(e).clipPath')
        capture('comparison')
        for change, expected in [('classic',28),('standard',11)]:
            click('#se-settings')
            page.locator('select[aria-label="Mode de tirage"]').select_option(change)
            click('#se-pref-close')
            assert page.locator('.se-example select').last.locator('option').count() == expected
            assert split.input_value() == '49' and matte.count() == 1
            assert 'Position 5' in slot.inner_text()
        click('.se-swatch[data-finish="common"]')
        assert not matte.count() and not page.locator('#se-compare').is_visible()
        click('.se-swatch[data-finish="ultra"]')
        assert matte.count() == 1
        click('#se-back')
        click(f'{PRODUCT}[data-product-id="calendar"]')
        click('#se-product-guide')
        lots = page.locator('.se-example select').first
        assert lots.locator('option').count() == 24
        lots.select_option('23')
        assert prints('.se-demo .foil-card') == [(10000020,'quarter')]
        assert page.locator('.se-swatch').count() == 1
        assert '100' in slot.inner_text()
        owned(0)
        capture('calendar-guide')
        click('#se-back')
        view['productGuide'] = 'ok'

    def check_settings():
        def logo():
            return page.evaluate("document.documentElement.dataset.pkgLogo || ''")

        click('#se-settings')
        mode = page.locator('select[aria-label="Mode de tirage"]')
        assert mode.input_value() == 'standard'
        mode.select_option('classic')
        logo_input = page.locator('#se-logo')
        logo_input.set_input_files({'name':'invalid.png', 'mimeType':'image/png', 'buffer':b'<svg/>'})
        page.locator('#se-preferences [role=status]').filter(has_text='valide').wait_for()
        assert not logo()
        logo_input.set_input_files(str(ROOT / 'public/sealed/marque-fr.webp'))
        ui.wait_until(page, "()=>document.documentElement.dataset.pkgLogo==='custom'")
        assert page.locator('.se-logo-preview').evaluate('img=>img.decode().then(()=>img.naturalWidth)') > 0
        capture('settings')
        click('#se-pref-close')
        enter(0)
        assert logo() == 'custom'
        click('#se-settings')
        assert mode.input_value() == 'classic'
        mode.select_option('standard')
        click('#se-logo-reset')
        assert not logo()
        click('#se-pref-close')
        view['settings'] = 'ok'

    def library(pulled):
        click('#se-library')
        page.locator(PRINT).first.wait_for()
        entries = prints(PRINT + ' .foil-card')
        counts = [int(qty.removeprefix('×')) for qty in page.locator('.se-qty').all_inner_texts()]
        assert len(counts) == len(entries) == len(set(pulled))
        assert dict(zip(entries, counts)) == Counter(pulled)
        view['persistedCards'] = sum(counts)
        capture('library')
        code, finish = entries[0]
        search = page.locator('.se-tools [type=search]')
        by_print = page.locator('select[aria-label="Filtrer par impression"]')
        by_print.select_option('listed')
        badge = page.locator(PRINT + ' .se-proxy').first.inner_text()
        assert 'Finition libre' not in badge and 'Proxy · ' in badge
        printing = badge.split(' · ')[-1]
        search.fill(printing)
        assert page.locator(PRINT).count() > 0
        search.fill('')
        by_print.select_option('free')
        assert all('Finition libre' in badge for badge in page.locator(PRINT + ' .se-proxy').all_inner_texts())
        by_print.select_option('')
        view['editionSearch'] = printing
        search.fill(str(code).zfill(8))
        page.locator('.se-tools select[aria-label="Filtrer par rareté"]').select_option(finish)
        assert prints(PRINT + ' .foil-card') == [(code, finish)]
        inspect('library-detail')
        click('#se-last')

    def receipt(cards, record, total):
        picker = page.locator('.se-receipt select')
        verified = list(cards)
        if picker.count():
            record['batches'] = picker.locator('option').count()
            for index in range(1, record['batches']):
                picker.select_option(str(index))
                verified.extend(prints(PRINT + ' .foil-card'))
                owned(total)
            picker.select_option('0')
            assert prints(PRINT + ' .foil-card') == cards
        else:
            record['batches'] = 1
        assert len(verified) == record['count'], record
        record['finishes'] = dict(Counter(r for _, r in verified))

    def inspect(stage):
        first = prints(PRINT + ' .foil-card')[0]
        click(PRINT)
        page.locator('#se-inspect .foil-card').first.wait_for()
        assert prints('#se-inspect .foil-card') == [first]
        if not view['touch']:
            page.locator('#se-inspect .foil-card').hover()
        capture(stage)
        assert page.locator('#se-inspect .se-text').inner_text()
        click('#se-inspect .se-sources summary')
        assert page.locator('#se-inspect .se-sources li').count() > 0
        capture(stage + '-editions')
        click('#se-inspect .se-sources summary')
        if stage == 'library-detail':
            click('#se-add')
            ui.wait_until(page, "()=>document.querySelector('#se-inspect [role=status]')?.textContent")
            saved = saved_deck()
            assert [int(code) for code in saved['main'] + saved['extra']] == [first[0]]
            view['added'] = first[0]
        click('#se-inspect-close')
        page.locator('#se-inspect').wait_for(state='hidden')

    def reveal(total, stage=None):
        page.locator(REVEAL).first.wait_for()
        card = prints(REVEAL)[0]
        owned(total)
        if stage:
            capture(stage)
        return card

    def recap(total):
        click('#se-all')
        page.locator(PRINT).first.wait_for()
        owned(total)
        return prints(PRINT + ' .foil-card')

    enter(0)
    check_settings()
    check_finishes()
    check_product_guide()
    products = page.locator(PRODUCT).evaluate_all("""buttons => buttons.map(({dataset:d}) =>
        ({id:d.productId, kind:d.kind, count:Number(d.count)}))""")
    view['catalogueSize'] = len(products)
    assert len(products) == len({p['id'] for p in products})
    assert all(re.fullmatch('[a-zA-Z0-9_-]+', p['id']) and p['count'] > 0 for p in products)
    groups = {kind: [p for p in products if p['kind'] == kind] for kind in KINDS}
    assert set(groups) == {p['kind'] for p in products}
    click('.se-filter[data-filter="deck"]')
    assert page.locator(PRODUCT).count() == len(groups['deck'])
    click('.se-filter[data-filter="all"]')
    queue = [p for group in groups.values() for p in (group if all_products else group[:1])]
    # A Structure Deck exercises both Main and Extra slots on the full sweep.
    target = 'structure' if all_products else 'starter'
    queue.sort(key=lambda p: p['id'] == target)
    assert queue[-1]['id'] == target and queue[0]['count'] == 9
    total = 0
    for i, product in enumerate(queue):
        kind, count = product['kind'], product['count']
        first = product == groups[kind][0]
        click(f'{PRODUCT}[data-product-id="{product["id"]}"]')
        page.locator('.se-hero .packaging').wait_for()
        if first:
            capture(kind)
        click('#se-open' if i else '.se-hero')
        total += count
        lead = reveal(total, 'reveal' if i == 0 else None)
        if i == 0:
            click('#se-next-c')
            second = reveal(total)
        cards = recap(total)
        assert all('Finition libre' not in label for label in page.locator(PRINT + ' .se-proxy').all_inner_texts())
        assert lead == cards[0] and 0 < len(cards) <= count
        record = dict(product, firstBatch=len(cards))
        view['opened'].append(record)
        receipt(cards, record, total)

        if i == 0:
            assert len(cards) == 9 and cards[1] == second
            capture('pull')
            inspect('inspect')
            click('#se-repeat')
            total += count
            reveal(total)
            repeated = recap(total)
            assert len(repeated) == 9
            view['repeatedCards'] = len(repeated)
            click('#se-close')
            page.locator('#sealed-modal').wait_for(state='hidden')
            view['cspViolations'].extend(page.evaluate('window.__auditCspViolations || []'))
            enter(total)
            library(cards + repeated)
            assert prints(PRINT + ' .foil-card') == repeated
            owned(total)
        if kind == 'display' and first:
            assert len(cards) < count
            click('#se-next-batch')
            lead = reveal(total, 'second-batch')
            another = recap(total)
            assert lead in another and len(cards) + len(another) <= count
            record['secondBatch'] = len(another)
        if i < len(queue) - 1:
            click('#se-back')
            page.locator(PRODUCT).first.wait_for()

    # End on a single Deck to verify the builder receives exactly the shown cards.
    assert kind == 'deck'
    click('#se-import')
    page.locator('#se-confirm').wait_for()
    page.keyboard.press('Escape')
    page.locator('#se-replace').wait_for(state='hidden')
    saved = saved_deck()
    assert [int(code) for code in saved['main'] + saved['extra']] == [view['added']]
    click('#se-import')
    click('#se-confirm')
    page.locator('#sealed-modal').wait_for(state='hidden')
    page.locator('#deck-builder-section').wait_for()
    ui.wait_until(page, "() => document.querySelector('#deck-validity-badge').textContent === 'Deck valide'")
    assert page.locator('input[name="game-mode"][value="strict"]').is_checked()
    assert page.locator('#btn-start-duel').is_enabled()
    saved = saved_deck()
    assert 40 <= len(saved['main']) <= 60 and len(saved['extra']) <= 15 and not saved['side']
    assert len(saved['extra']) == (2 if all_products else 0)
    assert list(map(int, saved['main'])) == [code for code, _ in cards[:40]]
    assert list(map(int, saved['extra'])) == [code for code, _ in cards[40:]]
    page.wait_for_load_state('networkidle')
    page.locator('#deck-size-val').scroll_into_view_if_needed()
    view['deck'] = {k: len(v) for k, v in saved.items()}
    view['total'] = total
    view['verifiedBatches'] = sum(p['batches'] for p in view['opened'])
    view['verifiedCards'] = sum(p['count'] for p in view['opened'])
    assert view['verifiedCards'] + view['repeatedCards'] == total
    capture('import')
    view['cspViolations'].extend(page.evaluate('window.__auditCspViolations || []'))
    assert not any(view[key] for key in ('pageErrors', 'cspViolations', 'failedResponses'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--output', type=Path, default=ROOT.parent / 'sealed-audit')
    parser.add_argument('--width', type=int, action='append')
    parser.add_argument('--all-products', action='store_true')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    SealedServer.headers_to_add = ui.production_headers()
    handler = functools.partial(SealedServer, directory=str(args.dist))
    assets = piles.fingerprints(args.dist)
    for path in sorted((args.dist / 'sealed').glob('*.webp')):
        assets[str(path.relative_to(args.dist))] = hashlib.sha256(path.read_bytes()).hexdigest()
    report = {'ok': False, 'assets': assets, 'allProducts': args.all_products, 'viewports': []}
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
        try:
            for width in args.width or [1440, 390, 320]:
                touch = width < 500
                height = 700 if width <= 320 else 844 if touch else 1000
                motion = 'reduce' if touch or args.all_products else 'no-preference'
                view = {'width': width, 'height': height, 'touch': touch, 'motion': motion}
                report['viewports'].append(view)
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              has_touch=touch, reduced_motion=motion)
                page = context.new_page()
                page.set_default_timeout(15000)
                try:
                    run(page, f'http://127.0.0.1:{server.server_port}', args.output, view, args.all_products)
                except Exception as error:
                    view['failure'] = str(error)[:1000]
                    page.screenshot(path=str(args.output / f'failure-{width}.png'), animations='disabled')
                    raise
                finally:
                    context.close()
                print(f"{width}px: verified {len(view['opened'])} products, {view['total']} cards.", flush=True)
            report['ok'] = True
        finally:
            browser.close()
            server.shutdown()
            (args.output / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
