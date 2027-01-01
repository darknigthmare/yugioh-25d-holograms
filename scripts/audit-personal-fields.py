#!/usr/bin/env python3
"""Check all five supplemental Field imports with disposable, blank test buffers."""
import base64
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('fields', Path(__file__).with_name('audit-supplementary-fields.py'))
fields = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fields)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("window.csp=[]; addEventListener('securitypolicyviolation',e=>csp.push(e.effectiveDirective))")
    page.set_default_timeout(30000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-field-atlas')
    scope = '#field-atlas-scope'
    search = '#field-atlas-search'
    page.select_option(scope,'complete')
    page.fill(search,'24056179')
    page.wait_for_selector('#field-atlas-import')
    assert page.get_attribute('#field-atlas-scan','src') == '/cards/reference/24056179.jpg'
    files = []
    for i, (code, edition, cid) in enumerate(fields.FIELDS.values()):
        data = page.evaluate("""i => {
          const c = document.createElement('canvas');
          c.width = 250 + i;
          c.height = i % 2 ? 365 : c.width;
          return c.toDataURL();
        }""", i)
        files.append(dict(name=code+'.png', mimeType='image/png', buffer=base64.b64decode(data.split(',')[1])))
    picker = '#field-atlas-file'
    message = '#field-atlas-report'
    page.set_input_files(picker,files[1])
    page.wait_for_function("() => document.querySelector('#field-atlas-report').textContent.includes('différent')")
    page.set_input_files(picker,dict(files[0],buffer=b'bad file'))
    page.wait_for_function("() => document.querySelector('#field-atlas-report').textContent.includes('illisibles')")
    files[1]['name'] = 'CID-23867.png'
    files[2]['name'] = 'IMPH-JP059.png'
    page.set_input_files(picker,[*files,files[0],dict(files[0],name='89631139.png')])
    page.wait_for_function("() => document.querySelector('#field-atlas-report').textContent.includes('réussis')")
    assert 'réussis · 5' in page.inner_text(message) and 'présents · 1' in page.inner_text(message)
    assert 'Hors des cinq Terrains · 1' in page.inner_text(message)
    page.wait_for_selector('#field-atlas-remove')
    assert page.input_value(scope) == 'complete' and page.input_value(search) == '24056179'
    page.once('dialog', lambda dialog: dialog.dismiss())
    click('#field-atlas-remove')
    assert page.is_visible('#field-atlas-remove')
    page.once('dialog', lambda dialog: dialog.accept())
    click('#field-atlas-remove')
    page.wait_for_selector('#field-atlas-import')
    assert page.get_attribute('#field-atlas-scan','src') == '/cards/reference/24056179.jpg'
    page.set_input_files(picker,files[0])
    page.wait_for_selector('#field-atlas-remove')
    # Reload must also find files persisted by the Atlas.
    page.reload(wait_until='domcontentloaded')
    click('#btn-open-field-atlas')
    page.wait_for_function("() => document.querySelector('#field-atlas-results').textContent.startsWith('344 ')")
    page.select_option(scope,'text')
    assert page.inner_text('#field-atlas-results').startswith('0 ')
    page.select_option(scope,'complete')
    source = '#field-atlas-detail figure:first-child .atlas-import img'
    background = '#field-atlas-canvas .personal-field img'
    for i, (game_id,(code,edition,cid)) in enumerate(fields.FIELDS.items()):
        page.fill(search,code)
        page.wait_for_selector(f'[data-field-id="{game_id}"] .atlas-import img')
        click('[data-atlas-mode="study"]')
        page.wait_for_selector(source)
        assert not page.locator('#field-atlas-scan[src],#field-atlas-source[src]').count()
        assert page.eval_on_selector(source,'e=>e.naturalWidth') == 250+i
        assert page.is_visible('#field-atlas-print') == bool(i%2)
        assert code in page.inner_text('#field-atlas-passcode')
        assert edition in page.inner_text('#field-atlas-publication')
        assert page.locator('#field-atlas-checks li').count() == 3
        click('[data-atlas-mode="duel"]')
        page.wait_for_selector(background)
        assert page.eval_on_selector(background, 'e=>e.naturalWidth') == 250+i
        assert page.eval_on_selector(background, "e=>e.parentNode.hasAttribute('data-crop')") == bool(i%2)
        cameras = page.locator('[data-atlas-camera]').all()
        transforms = set()
        for cam in cameras:
            cam.click()
            transforms.add(page.eval_on_selector(background, "e=>e.closest('[data-projected]').style.transform"))
        assert len(transforms) == len(cameras) and all(t.startswith('matrix3d(') for t in transforms)
        assert page.locator('#field-atlas-canvas canvas').count() == 1
        assert page.is_disabled('#field-atlas-add')
    click('#btn-close-field-atlas')
    assert not page.locator('#field-atlas-modal .local-artwork').count()
    click('#btn-open-field-atlas')
    page.wait_for_selector(background)
    page.fill(search,'1295111')
    page.wait_for_selector('#field-atlas-canvas canvas')
    assert not page.locator('#field-atlas-detail .local-artwork').count()
    click('#btn-close-field-atlas')
    click('#btn-open-artwork')
    page.fill('#al-search',code)
    page.wait_for_selector('#al-preview .local-artwork img')
    assert 'Import personnel' in page.inner_text('#al-origin')
    page.once('dialog', lambda dialog: dialog.accept())
    click('#al-remove')
    page.wait_for_selector('#al-remove',state='hidden')
    click('#al-close')
    click('#btn-open-field-atlas')
    page.fill(search,code)
    page.select_option(scope,'complete')
    page.wait_for_selector('#field-atlas-scan[src="/cards/reference/101403071.jpg"]',state='attached')
    assert not page.locator('#field-atlas-detail .local-artwork').count()
    page.fill(search,'')
    page.select_option(scope,'text')
    assert page.inner_text('#field-atlas-results').startswith('0 ')
    assert not page.is_visible('#field-atlas-detail')
    assert not page.locator('#field-atlas-detail .local-artwork,#field-atlas-detail canvas').count()
    assert not errors and not page.evaluate('csp'), [errors,page.evaluate('csp')]
    return dict(width=width, files=5, projections=len(cameras)*5, deleted=2, rejected=3, duplicates=1, errors=errors)


if __name__ == '__main__':
    fields.browser.run_browser(check, __doc__)
