#!/usr/bin/env python3
"""Exercise a real Deck exchange and verify persistence and refusal, with production headers."""
from pathlib import Path
import importlib.util
import json

spec = importlib.util.spec_from_file_location('ui', Path(__file__).with_name('audit-token-actions.py'))
ui = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ui)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.csp = [];
        addEventListener('securitypolicyviolation', e => csp.push(e.effectiveDirective));""")
    page.set_default_timeout(30000)
    click = page.tap if width < 500 else page.click
    page.goto(url, wait_until='domcontentloaded')
    click('[data-deck-id="custom"]')
    click('[data-builder-preset="kaiba"]')
    page.wait_for_function("() => document.querySelector('#builder-catalogue-status').textContent.includes('19/10/2026')")
    assert 'manquantes' not in page.inner_text('#builder-image-count')
    click('#builder-images')
    page.wait_for_selector('#al-scope')
    assert page.input_value('#al-scope') == 'deck' and page.input_value('#al-filter') == 'all'
    click('#al-close')
    page.wait_for_function("() => document.activeElement.id === 'builder-images'")
    click('#ydk-panel summary')
    read = lambda: page.evaluate("JSON.parse(localStorage.getItem('ygo_custom_deck'))")
    kaiba = read()
    assert [len(kaiba[k]) for k in ('main', 'extra', 'side')] == [40, 3, 5]
    with page.expect_download() as downloading:
        click('#ydk-export')
    content = downloading.value.path().read_text()
    assert content.count('#main') == content.count('#extra') == content.count('!side') == 1
    assert content.splitlines()[2] == '89631139'
    click('[data-builder-preset="yugi"]')
    original = read()
    assert original != kaiba
    field = page.locator('#ydk-text')
    for candidate, fragment in [
            (content.replace('89631139', '999999999', 1), 'inconnu'),
            (content + '68462976\n', 'interdite'),
            (content + '89631139\n', 'exemplaires')]:
        field.fill(candidate)
        click('#ydk-check')
        page.wait_for_function("s=>document.querySelector('#ydk-panel').innerText.includes(s)", arg=fragment)
        assert not page.is_visible('#ydk-apply') and read() == original
    page.set_input_files('#ydk-file', dict(name='kaiba.ydk',mimeType='text/plain',buffer=content.encode()))
    page.wait_for_selector('#ydk-apply')
    assert read() == original
    assert page.eval_on_selector('#ydk-panel', 'el=>el.scrollWidth <= el.clientWidth+1')
    page.locator('#ydk-panel').screenshot(path=output / f'import-{width}.png',animations='disabled')
    click('#ydk-apply')
    assert read() == kaiba
    assert page.inner_text('#deck-validity-badge') == 'Deck valide'
    assert page.locator('#builder-my-deck-list .builder-card-item').count() == 48
    page.reload(wait_until='domcontentloaded')
    click('[data-deck-id="custom"]')
    assert read() == kaiba
    click('#ydk-panel summary')
    field.fill(content)
    click('#ydk-check')
    page.wait_for_selector('#ydk-apply')
    click('[data-builder-preset="yugi"]')
    click('#ydk-apply')
    assert 'changé' in page.inner_text('#ydk-status') and read() == original
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, preservedAfterInvalid=3, main=40, extra=3, side=5,
                guardedAgainstEdits=True, recoveredOnReload=True, errors=errors)


if __name__ == '__main__':
    ui.run_browser(check, __doc__)
