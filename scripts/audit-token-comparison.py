#!/usr/bin/env python3
"""Exercise the local Token comparison in a production build with Chromium."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('actions', Path(__file__).with_name('audit-token-actions.py'))
actions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actions)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)[:220]))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.csp = []; addEventListener('securitypolicyviolation',
        event => csp.push([event.effectiveDirective, event.blockedURI]));""")
    page.set_default_timeout(30000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-token-atlas')
    stage = page.locator('#token-atlas-preview')
    stage.locator('canvas').wait_for()
    panel = page.locator('#token-atlas-source-panel')
    zoom = page.locator('#token-atlas-zoom')
    mix = page.locator('#token-atlas-mix')
    page.select_option('#token-atlas-kind', 'duel')

    def select(code):
        page.fill('#token-atlas-search', code)
        page.wait_for_selector(f'#token-atlas-preview[data-token-card-id="{code}"] canvas')
        stage.scroll_into_view_if_needed()
        page.wait_for_selector('[data-token-action="attack"]:enabled')

    def capture(label):
        page.locator('#token-atlas-detail').evaluate("el => el.scrollIntoView({block:'start'})")
        assert page.evaluate("""() => Array.from(document.querySelectorAll(
            '.token-atlas-dialog,.token-atlas-detail,.token-atlas-stage-wrap,#token-atlas-comparison,'
            +'.token-atlas-comparison-modes,.token-atlas-view-controls,.token-atlas-rotation-buttons'
        )).every(node => node.scrollWidth <= node.clientWidth + 1)""")
        assert stage.locator('canvas').count() == 1
        page.screenshot(path=output / f'{label}-{width}.png', animations='disabled')

    def portrait():
        assert panel.get_attribute('data-source') == 'portrait'
        cell = panel.locator('[data-token-face="portrait"]')
        assert cell.get_attribute('role') == 'img' and cell.get_attribute('aria-label')
        return cell.evaluate("""async el => {
            const s = getComputedStyle(el);
            const img = new Image(); img.src = s.backgroundImage.slice(5, -2); await img.decode();
            if (!img.naturalWidth || el.offsetWidth < 96) throw new Error('Missing portrait');
            return [s.backgroundImage, s.backgroundPosition];
        }""")

    select('1799465')
    page.press('#token-atlas-compare', 'Enter')
    first = portrait()
    select('2625940')
    second = portrait()
    assert first[0] == second[0] and first[1] != second[1], (first, second)
    assert panel.bounding_box()['x'] < stage.bounding_box()['x']
    click('#token-atlas-creator')
    assert panel.get_attribute('data-source') == 'generator'
    assert 'Spool Code' in panel.inner_text()
    select('69811711')
    assert portrait()[0] != first[0]
    assert not page.is_visible('#token-atlas-creator')
    capture('portrait')
    original = stage.locator('canvas').element_handle()
    click('#token-atlas-overlay')
    assert panel.bounding_box()['x'] == stage.bounding_box()['x']
    click('#token-atlas-align')
    assert stage.get_attribute('data-token-camera') == 'portrait'
    assert stage.get_attribute('data-token-atlas-angle') == '-18'
    mix.press('End')
    assert panel.locator('.token-atlas-image').evaluate('e=>getComputedStyle(e).opacity') == '0'
    mix.press('Home')
    assert panel.locator('.token-atlas-image').evaluate('e=>getComputedStyle(e).opacity') == '1'
    for _ in range(10):
        mix.press('ArrowRight')
    assert mix.input_value() == '50'
    capture('superposition')
    zoom.press('ArrowRight')
    assert zoom.input_value() == '105'
    stage.press('ArrowLeft')
    assert stage.get_attribute('data-token-atlas-angle') != '-18'
    click('[data-token-action="summon"]')
    assert stage.get_attribute('data-effect') == 'special-summon'
    click('#token-atlas-overlay')
    assert stage.get_attribute('data-effect') == 'special-summon'
    stage.press('Home')
    assert not stage.get_attribute('data-effect')
    assert zoom.input_value() == '100'
    assert stage.get_attribute('data-token-camera') == 'free'
    assert original.evaluate('el => el.isConnected')
    original.dispose()
    select('73915053')
    assert panel.get_attribute('data-source') == 'illustration'
    assert panel.get_attribute('data-reference-path') == '/tokens/reference/73915053.jpg'
    assert not page.is_visible('#token-atlas-align')
    panel.locator('img').evaluate('img=>img.decode()')
    capture('illustration')
    select('645088')
    assert panel.get_attribute('data-reference-path') == '/tokens/reviewed/645088.png'
    page.fill('#token-atlas-search', 'zzznomatch')
    assert not page.is_visible('#token-atlas-detail')
    assert not panel.get_attribute('data-reference-path')
    select('48068379')
    assert portrait()
    click('#token-atlas-compare')
    assert not panel.is_visible() and not zoom.is_visible()
    page.select_option('#token-atlas-kind', 'placeholder')
    page.fill('#token-atlas-search', '')
    assert page.is_visible('#token-atlas-no-model')
    assert not page.is_visible('#token-atlas-compare')
    assert not stage.locator('canvas').count()
    click('#token-atlas-close')
    assert not stage.locator('canvas').count()
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, adjacentPortraits=True, overlay=True, framing=True,
                keyboard=True, directArt=True, generator=True, errors=errors)


if __name__ == '__main__':
    actions.run_browser(check, __doc__)
