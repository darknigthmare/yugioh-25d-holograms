#!/usr/bin/env python3
"""Verify local image inspection, including broken storage, with disposable blank PNGs."""
import base64
import csv
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('browser', Path(__file__).with_name('audit-token-actions.py'))
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("window.csp=[]; addEventListener('securitypolicyviolation',e=>csp.push(e.effectiveDirective))")
    page.set_default_timeout(30000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-artwork')
    page.wait_for_selector('#al-search')
    ids = [483, 2511, 10000, 27551, 32864, 35699]
    blank = page.evaluate("""() => [250,250,251,252,253,254].map(size=>{
        const c = document.createElement('canvas')
        c.width = c.height = size
        return c.toDataURL().split(',')[1]
    })""")
    page.set_input_files('#al-files', [
        dict(name='lodt-en063.png' if code == 27551 else f'{code}.png', mimeType='image/png', buffer=base64.b64decode(image))
        for code, image in zip(ids, blank)
    ])
    page.wait_for_selector('#al-check:enabled')
    assert '6 ajouts' in page.inner_text('#al-info'), page.inner_text('#al-info')
    # Damage three records directly in this isolated browser context.
    page.evaluate("""async () => {
        const c = document.createElement('canvas')
        c.width = c.height = 256
        const resized = await new Promise(resolve=>c.toBlob(resolve))
        await new Promise((resolve,reject) => {
            const req = indexedDB.open('duel-local-artwork')
            req.onerror = () => reject(req.error)
            req.onsuccess = () => {
                const db = req.result
                const tx = db.transaction('images','readwrite')
                const store = tx.objectStore('images')
                store.put(new Blob(['bad']),27551)
                store.delete(32864)
                store.put(resized,35699)
                tx.oncomplete = () => { db.close(); resolve() }
                tx.onabort = () => reject(tx.error)
            }
        })
    }""")
    click('#al-check')
    page.wait_for_selector('#al-report:enabled')
    assert page.input_value('#al-filter') == 'issues', page.inner_text('#al-info')
    assert page.inner_text('#al-results').endswith('sur 5'), page.inner_text('#al-results')
    with page.expect_download() as downloaded:
        click('#al-report')
    with open(downloaded.value.path(), encoding='utf-8-sig', newline='') as f:
        rows = list(csv.DictReader(f, delimiter=';'))
    result = {int(r['Identifiant']):r['Vérification'] for r in rows}
    editions = {int(row['Identifiant']):row['Édition déclarée'] for row in rows if row['Édition déclarée']}
    assert editions == {27551:'LODT-EN063'}
    assert sorted(result) == ids and len(rows) == len(ids), result
    assert 'même fichier que 2511' in result[483] and 'même fichier que 483' in result[2511]
    assert result[10000] == 'Fichier lisible'
    assert result[27551] == 'Image illisible' and result[32864] == 'Fichier absent'
    assert 'dimensions modifiées' in result[35699]
    page.fill('#al-search','483')
    page.wait_for_function("() => document.querySelector('#al-finding').textContent.includes('2511')")
    page.screenshot(path=output / f'inspection-{width}.png')
    page.once('dialog', lambda d: d.accept())
    click('#al-remove')
    page.wait_for_selector('#al-check:enabled')
    assert page.input_value('#al-filter') == 'personal' and not page.is_visible('#al-report')
    click('#al-check')
    page.wait_for_selector('#al-report:enabled')
    assert page.inner_text('#al-results').endswith('sur 3'), page.inner_text('#al-info')
    # Keep the original CSV and removal checks. Only the absent and
    # unreadable entries may now be repaired, each with its own file.
    def choose(code):
        page.fill('#al-search',str(code))
        page.wait_for_selector(f'#al-grid button[data-card="{code}"][aria-pressed=true]')

    def replace(name, data, expected):
        with page.expect_file_chooser() as picker:
            click('#al-repair')
        picker.value.set_files(dict(name=name, mimeType='image/png', buffer=data))
        page.wait_for_function("msg => document.querySelector('#al-info').textContent.includes(msg)", arg=expected)
        page.wait_for_selector('#al-check:enabled')

    choose(35699)
    assert not page.is_visible('#al-repair')
    choose(27551)
    good = base64.b64decode(blank[3])
    replace('32864.png',good,'nom du fichier')
    assert page.input_value('#al-edition') == 'LODT-EN063'
    assert 'Code du fichier conforme' in page.inner_text('#al-edition-note')
    page.select_option('#al-edition','LODT-FR063')
    assert 'autre édition (LODT-EN063)' in page.inner_text('#al-edition-note')
    page.locator('#al-edition-note').scroll_into_view_if_needed()
    page.screenshot(path=output / f'edition-{width}.png')
    replace('LODT-FR063.png',good,'Édition différente')
    replace('LODT-EN063.png',b'bad','Image invalide')
    replace('LODT-EN063.png',good,'27551 réparée')
    assert not page.is_visible('#al-repair') and not page.is_visible('#al-report')
    click('#al-check')
    page.wait_for_selector('#al-report:enabled')
    assert page.inner_text('#al-results').endswith('sur 2')
    choose(32864)
    replace('00032864.png',base64.b64decode(blank[4]),'32864 réparée')
    click('#al-check')
    page.wait_for_selector('#al-report:enabled')
    assert page.inner_text('#al-results').endswith('sur 1')
    page.select_option('#al-filter','personal')
    for code in (27551,32864,10000):
        choose(code)
        assert page.inner_text('#al-finding') == 'Fichier lisible'
        assert not page.is_visible('#al-repair')
    # A second tab fixes a damaged file after inspection. Force a stale
    # selector, then verify the racing tab's valid blob wins unchanged.
    def write_other_tab(broken):
        page.evaluate("""async broken => {
          const c = document.createElement('canvas')
          c.width = c.height = 359
          const blob = broken ? new Blob(['bad']) : await new Promise(resolve=>c.toBlob(resolve))
          await new Promise((resolve,reject) => {
            const req = indexedDB.open('duel-local-artwork')
            req.onsuccess = () => {
                const db = req.result
                const tx = db.transaction('images','readwrite')
                tx.objectStore('images').put(blob,27551)
                tx.oncomplete = () => {db.close(); resolve()}
                tx.onabort = () => reject(tx.error)
            }
          })
        }""", broken)
    write_other_tab(True)
    click('#al-check')
    page.wait_for_selector('#al-report:enabled')
    choose(27551)
    write_other_tab(False)
    replace('LODT-EN063.png',good,'import a changé')
    click('#al-check')
    page.wait_for_selector('#al-report:enabled')
    choose(27551)
    assert 'dimensions modifiées' in page.inner_text('#al-finding')
    assert not page.is_visible('#al-repair')
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, files=len(ids), flagged=5, afterRemoval=3, csv=result,
                repaired=2, afterRepair=1, staleWriteRejected=True, editionMatched=True, wrongEditionRejected=True, editionExported=True, errors=errors)


if __name__ == '__main__':
    browser.run_browser(check, __doc__)
