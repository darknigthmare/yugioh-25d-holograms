#!/usr/bin/env python3
"""Check French title reviews, the five missing Field images and their filtered exports offline."""
import base64
import csv
import importlib.util
import io
from pathlib import Path
from urllib.parse import parse_qs, urlparse

spec = importlib.util.spec_from_file_location('browser', Path(__file__).with_name('audit-token-actions.py'))
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)
spec = importlib.util.spec_from_file_location('fields', Path(__file__).with_name('audit-supplementary-fields.py'))
fields = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fields)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("window.csp=[]; addEventListener('securitypolicyviolation',e=>csp.push(e.effectiveDirective))")
    page.set_default_timeout(45000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-artwork')
    page.wait_for_selector('#al-search')

    def layout():
        assert page.evaluate("""() => {
          const panel=document.querySelector('#artwork-modal');
          return panel.scrollWidth<=panel.clientWidth+1;
        }""")
        assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]

    page.select_option('#al-scope', 'missingFrCid')
    assert page.inner_text('#al-results').endswith('sur 116')
    assert page.is_disabled('#al-review-prev') and page.is_enabled('#al-review-next')
    assert '26/12/2026' in page.inner_text('#al-reviewed')
    with page.expect_download() as downloaded:
        click('#al-export-fr')
    csv_rows = list(csv.reader(io.StringIO(downloaded.value.path().read_text(encoding='utf-8-sig')), delimiter=';'))
    assert csv_rows[0] == ['Identifiant', 'Nom du jeu', 'Numéro imprimé', 'Catalogue', 'Éditions',
                           'CID', 'Référence', 'Vérification en français']
    linked = csv_rows[1:]
    assert len(linked) == len({row[5] for row in linked}) == 116
    for row in linked:
        query = parse_qs(urlparse(row[-1]).query)
        assert query['request_locale'] == ['fr'] and query['cid'] == [row[5]]
    # Exercise pointer/touch movement in both directions across a grid boundary.
    click('#al-grid button:last-child')
    assert page.inner_text('#al-review-position') == 'Fiche 12 / 116'
    click('#al-review-next')
    assert page.inner_text('#al-review-position') == 'Fiche 13 / 116'
    assert page.locator('#al-grid button[aria-pressed=true]').get_attribute('data-card') == linked[12][0]
    assert page.locator('#al-review').get_attribute('href') == linked[12][-1]
    assert page.locator('#al-review').evaluate('e=>e===document.activeElement')
    layout()
    page.screenshot(path=output / f'french-cid-{width}.png')
    click('#al-review-prev')
    assert page.inner_text('#al-review-position') == 'Fiche 12 / 116'
    assert page.locator('#al-grid button[aria-pressed=true]').get_attribute('data-card') == linked[11][0]
    click('#al-grid button:first-child')

    def tour():
        return page.evaluate("""() => {
          const get=id=>document.getElementById('al-'+id);
          const records=[];
          while (records.length<122) {
            records.push([get('grid').querySelector('[aria-pressed=true]').dataset.card,
              get('review').href, get('reviewed').textContent, get('review-position').textContent]);
            if (get('review-next').disabled) break;
            get('review-next').click();
          }
          return records;
        }""")

    records = tour()
    assert len(records) == 116 and page.is_disabled('#al-review-next')
    for index, (entry, row) in enumerate(zip(records, linked), 1):
        assert entry[0] == row[0] and entry[1] == row[-1]
        assert '26/12/2026' in entry[2] and 'Aucun titre publié' in entry[2]
        assert entry[3] == f'Fiche {index} / 116'
    page.fill('#al-search', 'CID ' + linked[43][5])
    assert page.inner_text('#al-review-position') == 'Fiche 1 / 1'
    assert page.is_disabled('#al-review-prev') and page.is_disabled('#al-review-next')
    page.fill('#al-search', 'PID 99999999')
    assert page.is_visible('#al-empty') and not page.is_visible('#al-review-nav')
    page.fill('#al-search', '')
    page.select_option('#al-scope', 'missingFrNoCid')
    assert page.is_visible('#al-review-nav')
    no_cid = tour()
    assert len(no_cid) == len({row[0] for row in no_cid}) == 6
    for i, (_, href, text, position) in enumerate(no_cid, 1):
        assert '26/12/2026' in text and 'CID non confirmé' in text and 'Aucun titre publié' not in text
        query = parse_qs(urlparse(href).query)
        assert query['request_locale'] == ['fr'] and 'cid' not in query
        assert position == f'Fiche {i} / 6'
    page.locator('#al-reviewed').scroll_into_view_if_needed()
    page.screenshot(path=output / f'french-no-cid-{width}.png')
    layout()
    page.select_option('#al-scope', 'missingFrTcg')
    assert page.is_visible('#al-review-nav')
    tcg = tour()
    assert len(tcg) == len({row[0] for row in tcg}) == 8
    for i, (_, href, text, position) in enumerate(tcg, 1):
        assert '26/12/2026' in text and position == f'Fiche {i} / 8'
        assert parse_qs(urlparse(href).query)['request_locale'] == ['fr']
    page.select_option('#al-scope', 'missingFields')
    assert page.is_visible('#al-review-nav') and not page.is_visible('#al-export-fr')

    def export_fields():
        with page.expect_download() as downloaded:
            click('#al-export-selection')
        assert downloaded.value.suggested_filename == 'illustrations-manquantes-selection.csv'
        data = downloaded.value.path().read_text(encoding='utf-8-sig')
        return list(csv.reader(io.StringIO(data), delimiter=';'))[1:]

    missing = export_fields()
    assert {row[0] for row in missing} == set(fields.FIELDS) and len(missing) == 5
    for i, row in enumerate(missing, 1):
        if i > 1:
            click('#al-review-next')
        assert page.inner_text('#al-review-position') == f'Fiche {i} / 5'
        assert page.locator('#al-grid button[aria-pressed=true]').get_attribute('data-card') == row[0]
        number, edition, cid = fields.FIELDS[row[0]]
        assert row[2] == row[0] + '.jpg' and row[4:7] == [number, edition, str(cid)]
        assert all(v in page.inner_text('#al-field-check') for v in [row[2], number, edition, str(cid)])
        assert page.get_attribute('#al-review', 'href') == row[8]
        assert urlparse(row[8]).hostname == 'www.db.yugioh-card.com'
        query = parse_qs(urlparse(row[8]).query)
        assert query['request_locale'] == ['ja'] and query['cid'] == [str(cid)]
        layout()
    assert page.is_disabled('#al-review-next')
    page.screenshot(path=output / f'field-references-{width}.png')
    page.fill('#al-search', 'CID 23882')
    assert page.inner_text('#al-review-position') == 'Fiche 1 / 1'
    assert [row[0] for row in export_fields()] == ['101403071']
    page.select_option('#al-filter', 'local')
    assert page.is_visible('#al-empty') and not page.is_visible('#al-export-selection')
    page.fill('#al-search', '')
    page.select_option('#al-filter', 'all')
    page.select_option('#al-scope', 'fr')
    assert not page.is_visible('#al-field-check')
    assert not page.is_visible('#al-reviewed') and not page.is_visible('#al-review-nav')
    assert not page.is_visible('#al-review') and not page.is_visible('#al-export-fr')
    layout()
    # Disposable offline browser. No real scan is introduced by this test.
    click('#al-inventory summary')
    click('#al-inventory-save')
    page.wait_for_function("() => document.querySelector('#al-inventory-count').textContent.includes('0 fiche')")
    assert not page.is_visible('#al-inventory-export')
    blank = page.evaluate("""() => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        return c.toDataURL().split(',')[1];
    }""")
    page.set_input_files('#al-files', dict(name='IMPH-JP071.png', mimeType='image/png', buffer=base64.b64decode(blank)))
    page.wait_for_selector('#al-inventory-show')
    assert '1 fiche modifiée' in page.inner_text('#al-inventory-count')
    click('#al-close')
    page.reload(wait_until='domcontentloaded')
    click('#btn-open-artwork')
    page.wait_for_selector('#al-inventory summary')
    click('#al-inventory summary')
    click('#al-inventory-show')
    assert page.input_value('#al-scope') == 'inventory'
    assert page.locator('#al-grid button').count() == 1
    assert 'IMPH-JP071' in page.inner_text('#al-delta')
    layout()
    page.screenshot(path=output / f'inventory-{width}.png')
    with page.expect_download() as downloaded:
        click('#al-inventory-export')
    lines = list(csv.reader(io.StringIO(downloaded.value.path().read_text(encoding='utf-8-sig')),delimiter=';'))
    assert len(lines)==3 and all(r[0]=='101403071' for r in lines[1:])
    assert 'import personnel' in lines[1][2] and 'IMPH-JP071' in lines[2][2]
    page.once('dialog',lambda dialog:dialog.dismiss())
    click('#al-inventory-save')
    assert page.is_visible('#al-inventory-show')
    page.once('dialog',lambda dialog:dialog.accept())
    click('#al-inventory-save')
    page.wait_for_selector('#al-inventory-show',state='hidden')
    assert page.input_value('#al-scope') == 'all' and not page.is_visible('#al-inventory-export')
    assert page.inner_text('#al-ratio').startswith('499')
    layout()
    return dict(inventory=True,width=width, dated=122, direct=len(records), noCid=6, csv=len(linked),
                tcg=len(tcg), fields=len(missing), fieldCsv=len(missing), filteredCsv=1,
                forward=True, backward=True, filtered=True, empty=True, layout=True)


if __name__ == '__main__':
    browser.run_browser(check, __doc__)
