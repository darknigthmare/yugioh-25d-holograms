#!/usr/bin/env python3
"""Exercise the local library in isolated profiles, with the site's production headers."""
from pathlib import Path
import base64
import csv
import importlib.util
import io
import json

spec = importlib.util.spec_from_file_location('actions', Path(__file__).with_name('audit-token-actions.py'))
actions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actions)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.csp = [];
      addEventListener('securitypolicyviolation', e => csp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(90000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click

    def open_library():
        click('#btn-open-artwork')
        page.wait_for_selector('#al-search')

    def check_layout():
        assert page.evaluate("""() => {
          const modal=document.querySelector('#artwork-modal');
          return modal.scrollWidth <= modal.clientWidth + 1;
        }""")
        assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]

    open_library()
    check_layout()
    assert page.inner_text('#al-ratio').startswith('497'), page.inner_text('#al-ratio')
    page.screenshot(path=output / f'bibliotheque-{width}.png')
    page.select_option('#al-filter','variants')
    assert page.inner_text('#al-results').endswith('18')
    page.fill('#al-search','89631139')
    assert page.locator('#al-version option').count() == 8
    page.select_option('#al-version',index=2)
    page.eval_on_selector('#al-preview img', 'i=>i.decode()')
    assert page.eval_on_selector('#al-preview img', 'i=>i.naturalWidth') == 624
    assert '89631139' in page.inner_text('#al-code')
    check_layout()
    page.screenshot(path=output / f'variantes-{width}.png')
    page.fill('#al-search','')
    page.select_option('#al-filter','bundled')
    assert page.inner_text('#al-results').endswith('91')
    assert page.locator('#al-preview .local-artwork[data-source="bundled"]').count() == 1
    click('#al-next')
    assert page.inner_text('#al-results').startswith('13')
    page.screenshot(path=output / f'illustrations-{width}.png')
    click('#al-prev')
    page.select_option('#al-filter','all')
    page.fill('#al-search','00000483')
    assert page.inner_text('#al-name') == 'Téléportation Parallèle'
    assert page.inner_text('#al-origin') == 'Illustration absente'
    assert 'ope=2&cid=21470&request_locale=fr' in page.get_attribute('#al-link','href')
    assert page.inner_text('#al-en') == 'Parallel Teleport'
    assert page.locator('#al-edition').input_value() == 'DUAD-FR059'
    assert page.eval_on_selector('#al-preview .card-print-sigil', 'n=>getComputedStyle(n).display') == 'none'
    assert page.get_attribute('#al-preview .card-print-gem','data-reference') == '00000483'
    click('#al-proxies')
    assert page.eval_on_selector('#al-preview .card-print-sigil', 'n=>getComputedStyle(n).display') != 'none'
    click('#al-proxies')
    click('#al-text summary')
    check_layout()
    page.screenshot(path=output / f'fiche-{width}.png')
    page.fill('#al-search','DUAD-FR054')
    assert '21465' in page.inner_text('#al-reference')
    page.fill('#al-search','cid 21466')
    assert page.inner_text('#al-name') == 'Théoréalisation'
    page.fill('#al-search','77699839')
    assert '131313131' in page.inner_text('#al-reference')
    page.fill('#al-search','68811206')
    assert 'ope=1' in page.get_attribute('#al-link','href')
    assert page.get_attribute('#al-community','href') == 'https://ygoprodeck.com/card/5779'
    assert page.is_visible('#al-community')
    assert 'TYL-EN001' == page.locator('#al-edition').input_value()
    page.fill('#al-search','teleportation parallele')
    assert '21470' in page.inner_text('#al-reference')
    assert not page.is_visible('#al-community') and page.get_attribute('#al-community','href') is None
    click('#al-add')
    page.wait_for_function("() => document.querySelector('#al-info').textContent.includes('ajoutée')")
    page.select_option('#al-scope','deck')
    assert page.inner_text('#al-name') == 'Téléportation Parallèle'
    click('.al-load summary')

    # A disposable image in an isolated browser profile, never packaged.
    raw = page.evaluate("""() => {
      const c=document.createElement('canvas');
      c.width=250; c.height=360;
      c.getContext('2d').fillRect(0,0,c.width,c.height);
      return c.toDataURL();
    }""")
    image = base64.b64decode(raw.split(',')[1])
    fixtures = [dict(name=name, mimeType='image/png', buffer=image) for name in
                ['00000483.png','483.png','00000000.png','645087.png']]
    fixtures.append(dict(name='2511.png',mimeType='image/png',buffer=b'<svg/>'))
    page.set_input_files('#al-files', fixtures)
    page.wait_for_selector('#al-preview .card-print > .local-artwork > img')
    text = page.inner_text('#al-info')
    assert '1 ajout' in text and '2 déjà' in text and '1 numéro' in text and '1 image' in text, text
    assert '498' in page.inner_text('#al-ratio')
    assert page.eval_on_selector('#al-preview img', 'i=>i.naturalWidth') == 250
    check_layout()
    with page.expect_download() as download:
        click('#al-export')
    rows = list(csv.reader(io.StringIO(download.value.path().read_text(encoding='utf-8-sig')),delimiter=';'))
    assert len(rows) == 13859 and not any(r[0] == '483' for r in rows)
    page.keyboard.press('Escape')
    page.wait_for_selector('#artwork-modal.hidden',state='attached')
    page.wait_for_function("() => document.activeElement.id === 'btn-open-artwork'")
    page.reload(wait_until='domcontentloaded')
    open_library()
    page.select_option('#al-filter','personal')
    page.wait_for_selector('#al-preview img')
    assert page.inner_text('#al-name') == 'Téléportation Parallèle'
    assert 'Scan' in page.inner_text('#al-origin')
    page.once('dialog',lambda dialog:dialog.accept())
    click('#al-remove')
    page.wait_for_selector('#al-empty')
    assert page.inner_text('#al-ratio').startswith('497')
    page.select_option('#al-filter','all')
    page.fill('#al-search','483')
    assert page.inner_text('#al-origin') == 'Illustration absente'
    page.select_option('#al-scope','deck')
    assert page.inner_text('#al-name') == 'Téléportation Parallèle'
    check_layout()
    click('#al-close')
    click('[data-deck-id="custom"]')
    page.fill('#builder-card-search','DUAD-FR059')
    page.wait_for_selector('#library-cards-list [data-card-id="483"]')
    page.fill('#builder-card-search','teleportation parallele')
    page.wait_for_selector('#library-cards-list [data-card-id="483"]')
    page.fill('#builder-card-search','cid 21465')
    page.wait_for_selector('#library-cards-list [data-card-id="74733322"]')
    check_layout()
    return dict(width=width, initial=497, saved=498, afterRemoval=497, missingCsv=len(rows)-1,
                localOnly=True, persisted=True, importedDeck=True, errors=errors)


if __name__ == '__main__':
    actions.run_browser(check, __doc__)
