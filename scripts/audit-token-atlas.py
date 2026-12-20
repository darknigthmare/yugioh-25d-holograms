#!/usr/bin/env python3
"""Check real Token sources, printed fronts, search, missing art and creator boundaries."""
from pathlib import Path
import importlib.util

spec = importlib.util.spec_from_file_location('actions', Path(__file__).with_name('audit-token-actions.py'))
actions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actions)


def check(page, url, width, output):
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on('request', lambda r: requests.append(r.url))
    page.add_init_script("""window.csp = [];
      addEventListener('securitypolicyviolation', e => csp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(30000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-token-atlas')
    page.wait_for_selector('#token-atlas-search')
    modal = page.locator('#token-atlas-modal')
    detail = page.locator('#token-atlas-detail')
    media = page.locator('#token-atlas-media')
    search = page.locator('#token-atlas-search')

    def check_layout(label):
        assert page.evaluate("""() => [...document.querySelectorAll(
            '.token-atlas-dialog,.token-atlas-detail,.token-atlas-body,.token-atlas-tools,.token-atlas-card'
            )].every(node => node.scrollWidth <= node.clientWidth + 1)""")
        assert not modal.locator('canvas,[data-token-face="portrait"],img[src*="/portraits/"]').count()
        assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
        page.screenshot(path=output / f'{label}-{width}.png', animations='disabled')

    def image(path):
        img = page.locator('#token-atlas-reference-image')
        assert img.get_attribute('src') == path
        img.evaluate('e => e.decode()')
        assert img.evaluate('e => e.naturalWidth > 0 && e.naturalHeight > 0')

    assert '364' in page.inner_text('#token-atlas-results')
    page.select_option('#token-atlas-kind', 'duel')
    page.select_option('#token-atlas-source', 'missing')
    assert '97' in page.inner_text('#token-atlas-results')
    assert not modal.locator('img').count()
    page.select_option('#token-atlas-source', 'all')
    for query in ['Transcigale', 'CID 14839', 'IGAS-FR030', '01799464', '1799465']:
        search.fill(query)
        assert detail.get_attribute('data-token-card-id') == '1799465'
        assert not modal.locator('img').count()
        assert 'cid=14839' in detail.locator('a').first.get_attribute('href')
    assert 'indisponible' in media.inner_text()
    click('#token-atlas-creator')
    image('/tokens/generators/1799464.jpg')
    assert not media.locator('img').count()
    assert 'Transcigale' in page.inner_text('#token-atlas-generator')
    check_layout('generatrice')
    search.fill('69811711')
    assert not modal.locator('img').count() and not page.locator('#token-atlas-creator').count()
    assert 'World Legacy Token' in detail.inner_text()
    check_layout('sans-image')
    search.fill('CID 4818')
    assert page.locator('#token-atlas-list button').count() == 4
    page.locator('#token-atlas-list button').first.press('ArrowDown')
    assert detail.get_attribute('data-token-card-id') == '73915053'
    image('/tokens/reference/73915053.jpg')
    click('#token-atlas-print')
    image('/tokens/cards/73915053.jpg')
    click('#token-atlas-zoom')
    assert page.locator('#token-atlas-zoom').get_attribute('aria-pressed') == 'true'
    check_layout('carte')
    click('#token-atlas-print')
    image('/tokens/reference/73915053.jpg')
    assert page.locator('#token-atlas-zoom').get_attribute('aria-pressed') == 'false'
    search.fill('645088')
    image('/tokens/reviewed/645088.png')
    assert not page.locator('#token-atlas-print').count()
    search.fill('9995767')
    assert detail.is_hidden()
    click('#token-atlas-reset-filters')
    search.fill('LDK2-ENT01')
    image('/tokens/commemorative/LDK2-ENT01.png')
    assert not page.locator('.token-atlas-stats').count()
    check_layout('edition')
    click('#token-atlas-close')
    assert modal.is_hidden()
    assert not [u for u in requests if '/tokens/portraits/' in u]
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return {'width': width, 'duel': 240, 'printed': 124, 'missing': 97, 'creatorSeparated': True,
            'portraitRequests': 0, 'errors': errors}


if __name__ == '__main__':
    actions.run_browser(check, __doc__)
