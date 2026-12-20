#!/usr/bin/env python3
"""Check all five duel cameras, live Field selection and TCG Deck limits in Chromium."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('browser', Path(__file__).with_name('audit-token-actions.py'))
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:260]))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("window.csp=[]; addEventListener('securitypolicyviolation',e=>csp.push(e.effectiveDirective))")
    page.set_default_timeout(39000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    click('#btn-open-field-atlas')
    stage = page.locator('#field-atlas-canvas')
    page.wait_for_selector('#field-atlas-scan')
    search, select = '#field-atlas-search', '#field-atlas-filter'
    button = page.locator('#field-atlas-add')
    stats = {}
    for kind, expected in [('eligible', 327), ('restricted', 5), ('outside', 10), ('forbidden', 2)]:
        page.select_option(select, kind)
        page.wait_for_function("n => document.querySelector('#field-atlas-results').textContent.startsWith(n + ' ')", arg=expected)
        stats[kind] = int(page.text_content('#field-atlas-results').split()[0])
        assert stats[kind] == expected, stats
        assert button.is_disabled() == (kind in ['outside', 'forbidden'])
    page.select_option(select, 'all')
    page.fill(search, '067616300')
    assert page.locator('[data-field-id]').count() == 1
    assert '1 exemplaire' in page.inner_text('#field-atlas-limit')
    assert '4 scénarios' in page.inner_text('#field-atlas-scenarios')
    click('#field-atlas-add')
    page.wait_for_function("() => document.querySelector('#field-atlas-feedback').textContent.includes('ajoutée')")
    click('#field-atlas-add')
    page.wait_for_function("""() => {
      const t = document.querySelector('#field-atlas-feedback').textContent;
      return t && !/ajoutée|Vérification/.test(t)
    }""")
    rejection = page.inner_text('#field-atlas-feedback')
    assert not page.locator('#field-atlas-feedback').is_hidden()
    assert 'impossible' not in rejection.lower() and '1' in rejection, rejection
    click('[data-atlas-mode="duel"]')
    layer = stage.locator('[data-projected]')
    layer.wait_for()
    stage.locator('.real-duel-scene-3d canvas').wait_for()
    assert stage.locator('canvas').count() == 1
    handle = stage.locator('canvas').element_handle()
    transforms = {}
    for camera in ['player', 'diagonal-left', 'diagonal-right', 'console', 'overview']:
        click(f'[data-atlas-camera="{camera}"]')
        page.wait_for_selector(f'#field-atlas-canvas [data-camera-preset="{camera}"]')
        page.locator('#field-atlas-detail').evaluate("e=>e.scrollIntoView({block:'start'})")
        transform = layer.evaluate("""el => {
            const s=getComputedStyle(el);
            if (!s.backgroundImage.includes('67616300.jpg') || s.backgroundSize!=='contain' ||
                s.opacity!=='1' || s.visibility!=='visible') throw Error(s.backgroundImage+' '+s.opacity);
            return el.style.transform;
        }""")
        assert transform.startswith('matrix3d(') and 'NaN' not in transform
        transforms[camera] = transform
        page.screenshot(path=output / f'{camera}-{width}.png', animations='disabled')
    assert len(set(transforms.values())) == 5
    click('#field-atlas-play')
    picker = page.locator('#field-atlas-time')
    assert picker.input_value() == '50' and stage.get_attribute('data-effect') == 'field-activation:67616300'
    picker.press('ArrowRight')
    assert picker.input_value() == '51'
    page.locator('#field-atlas-detail').evaluate("e=>e.scrollIntoView({block:'start'})")
    page.screenshot(path=output / f'activation-{width}.png', animations='disabled')
    page.fill(search, 'Monde Zombie')
    assert not stage.get_attribute('data-effect') and picker.input_value() == '0'
    page.wait_for_function("()=>document.querySelector('#field-atlas-canvas [data-projected]')?.style.backgroundImage.includes('4064256.jpg')")
    assert handle.evaluate("node=>node.isConnected")
    assert page.locator('[data-atlas-camera="overview"]').get_attribute('aria-pressed') == 'true'
    assert page.inner_text('#field-atlas-feedback') == ''
    page.emulate_media(reduced_motion='no-preference')
    click('#field-atlas-play')
    page.wait_for_function("() => !document.querySelector('#field-atlas-canvas').dataset.effect")
    page.emulate_media(reduced_motion='reduce')
    overflow = page.evaluate("""() => Array.from(document.querySelectorAll(
      '.field-atlas-content,.field-atlas-detail,.field-atlas-focus,.field-atlas-cameras,.field-atlas-mode'
    )).map(e => e.scrollWidth-e.clientWidth)""")
    assert max(overflow) <= 1, overflow
    click('[data-atlas-mode="study"]')
    page.wait_for_selector('#field-atlas-scan')
    assert not handle.evaluate('node=>node.isConnected')
    handle.dispose()
    click('[data-atlas-focus="art"]')
    page.locator('#field-atlas-detail').evaluate("e=>e.scrollIntoView({block:'start'})")
    page.screenshot(path=output / f'etude-{width}.png', animations='disabled')
    page.fill(search, '00000000')
    assert page.is_visible('#field-atlas-empty') and not stage.locator('canvas').count()
    page.fill(search, '4064256')
    page.wait_for_selector('#field-atlas-source')
    click('#btn-close-field-atlas')
    assert not stage.locator('canvas').count()
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, filters=stats, restriction=rejection, views=transforms, activation=True, overflow=overflow, errors=errors)


if __name__ == '__main__':
    browser.run_browser(check, __doc__)
