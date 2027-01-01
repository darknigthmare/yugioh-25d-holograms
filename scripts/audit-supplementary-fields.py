#!/usr/bin/env python3
"""Verify the five supplied Field fronts, projections and Deck limits."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('browser', Path(__file__).with_name('audit-token-actions.py'))
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)

FIELDS = {
    '24056179': ('24056179', 'VJMP-JP291', 23409),
    '101403056': ('10177359', 'IMPH-JP056', 23867),
    '101403059': ('19954877', 'IMPH-JP059', 23870),
    '101403062': ('19832229', 'IMPH-JP062', 23873),
    '101403071': ('06771402', 'IMPH-JP071', 23882),
}


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("window.csp=[]; addEventListener('securitypolicyviolation',e=>csp.push(e.effectiveDirective))")
    page.set_default_timeout(39000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    search = '#field-atlas-search'
    scope = '#field-atlas-scope'
    add = '#field-atlas-add'
    detail = page.locator('#field-atlas-detail')
    feedback = page.locator('#field-atlas-feedback')

    def wait_total(n):
        page.wait_for_function("n=>document.querySelector('#field-atlas-results').textContent.startsWith(n+' ')", arg=n)

    def capture(label):
        assert page.evaluate("""() => [...document.querySelectorAll(
            '.field-atlas-tools,.field-atlas-detail,.field-atlas-text-list,.field-atlas-content'
        )].every(e=>e.scrollWidth<=e.clientWidth+1)""")
        page.screenshot(path=output / f'{label}-{width}.png', animations='disabled')

    def copies():
        return page.evaluate("""() => (JSON.parse(localStorage.getItem('ygo_custom_deck'))?.main || [])
            .map(Number).filter(n=>n===101403062 || n===1295111).length""")

    click('#btn-open-field-atlas')
    wait_total(339)
    assert page.input_value(scope) == 'illustrated'
    page.fill(search, '06771402')
    click('#field-atlas-expand')
    wait_total(1)
    assert page.input_value(scope) == 'complete'
    assert page.inner_text('#field-atlas-name') == 'Autumn'
    page.fill(search, '')
    wait_total(344)
    for status, n in [('outside', 15), ('forbidden', 2), ('eligible', 327), ('three-plus', 344)]:
        page.select_option('#field-atlas-filter', status)
        wait_total(n)
    page.select_option(scope, 'text')
    wait_total(0)
    assert not page.locator('#field-atlas-list img').count()
    page.select_option(scope, 'complete')
    wait_total(344)
    assert '344 illustrés' in page.inner_text('#field-atlas-summary')
    for card, (code, edition, cid) in FIELDS.items():
        page.fill(search,code)
        wait_total(1)
        click(f'[data-field-id="{card}"]')
        assert page.is_disabled(add)
        assert page.is_visible('.field-atlas-mode')
        for node, folder in [('source','environments/field-art'),('scan','cards/reference')]:
            image = page.locator('#field-atlas-'+node)
            assert image.get_attribute('src') == f'/{folder}/{card}.jpg'
            assert image.evaluate('async img=>{await img.decode();return img.naturalWidth>0}')
        assert not detail.locator('canvas').count()
        assert not page.is_visible('.field-atlas-cameras')
        assert not page.is_visible('.field-atlas-fx')
        assert 'Passcode ' + code in page.inner_text('#field-atlas-passcode')
        assert edition in page.inner_text('#field-atlas-publication')
        assert f'cid={cid}&' in page.get_attribute('#field-atlas-rules-link', 'href')
        assert len(page.inner_text('#field-atlas-effect')) > 100
        assert '3 scénarios' in page.inner_text('#field-atlas-scenarios')
        click('#field-atlas-checks summary')
        assert detail.locator('li:visible').count() == 3
        if card == '101403059':
            detail.evaluate("e=>e.scrollIntoView({block:'start'})")
            capture('scenarios')
    for announced in ['Forêt Profonde du Corbeau d’Hiver', 'Temple Salamangrande']:
        page.fill(search, announced)
        wait_total(1)
        assert announced in page.inner_text('#field-atlas-publication')
    page.fill(search, 'CID 23873')
    wait_total(1)
    assert page.is_disabled(add) and copies() == 0
    click('#btn-close-field-atlas')
    page.locator('input[name="game-mode"][value="native"]').check()
    click('#btn-open-field-atlas')
    page.wait_for_selector('#field-atlas-source')
    page.wait_for_selector('#field-atlas-add:enabled')
    assert 'libre' in page.inner_text(add)
    for index in range(1, 4):
        click(add)
        page.wait_for_function("() => !document.querySelector('#field-atlas-add').disabled")
        assert 'ajoutée' in feedback.inner_text(), feedback.inner_text()
        assert copies() == index
    # Shrines and Sanctuaries share the permanent copy identity.
    for query in ['19832229', '1295111']:
        page.select_option(scope, 'complete')
        page.fill(search, query)
        wait_total(1)
        click(add)
        page.wait_for_function("()=>document.querySelector('#field-atlas-feedback').textContent.includes('3 copies')")
        assert copies() == 3
    page.wait_for_selector('#field-atlas-source')
    assert page.is_visible('[data-atlas-mode="duel"]')
    assert not page.is_visible('#field-atlas-checks')
    click('[data-atlas-mode="duel"]')
    page.wait_for_selector('#field-atlas-canvas canvas')
    page.fill(search, 'IMPH-JP062')
    wait_total(1)
    assert detail.locator('canvas').count() == 1
    layer = page.locator('#field-atlas-canvas [data-projected]')
    assert '/environments/field-art/101403062.jpg' in layer.evaluate('e=>e.style.backgroundImage')
    assert page.is_visible('[data-atlas-mode="duel"]')
    assert not feedback.inner_text()
    click('#btn-close-field-atlas')
    page.locator('input[name="game-mode"][value="strict"]').check()
    click('#btn-open-field-atlas')
    page.wait_for_selector('#field-atlas-source[src="/environments/field-art/101403062.jpg"]',state='attached')
    page.wait_for_selector('#field-atlas-add:disabled')
    assert copies() == 3
    click('#btn-close-field-atlas')
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, dedicatedModels=339, illustrated=344, complete=344, textOnly=0, freeCopies=3,
                sharedAliasBlocked=True, strictBlocked=True, checkedCases=15, errors=errors)


if __name__ == '__main__':
    browser.run_browser(check, __doc__)
