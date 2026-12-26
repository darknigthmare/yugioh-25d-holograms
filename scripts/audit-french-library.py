#!/usr/bin/env python3
"""Check all dated entries, the 116 direct references and cross-page controls offline."""
import csv
import importlib.util
import io
from pathlib import Path
from urllib.parse import parse_qs, urlparse

spec = importlib.util.spec_from_file_location('browser', Path(__file__).with_name('audit-token-actions.py'))
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)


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
    assert not page.is_visible('#al-review-nav')
    assert page.locator('#al-grid button').count() == 6
    for i in range(6):
        page.locator('#al-grid button').nth(i).click()
        text = page.inner_text('#al-reviewed')
        assert '26/12/2026' in text and 'CID non confirmé' in text and 'Aucun titre publié' not in text
        query = parse_qs(urlparse(page.get_attribute('#al-review', 'href')).query)
        assert query['request_locale'] == ['fr'] and 'cid' not in query
    page.locator('#al-reviewed').scroll_into_view_if_needed()
    page.screenshot(path=output / f'french-no-cid-{width}.png')
    layout()
    page.select_option('#al-scope', 'fr')
    assert not page.is_visible('#al-reviewed') and not page.is_visible('#al-review-nav')
    assert not page.is_visible('#al-review') and not page.is_visible('#al-export-fr')
    layout()
    return dict(width=width, dated=122, direct=len(records), noCid=6, csv=len(linked),
                forward=True, backward=True, filtered=True, empty=True, layout=True)


if __name__ == '__main__':
    browser.run_browser(check, __doc__)
