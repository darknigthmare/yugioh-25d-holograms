#!/usr/bin/env python3
"""Run the in-game benchmark in Chromium/SwiftShader. This is not phone hardware."""
import importlib.util
import json
from pathlib import Path

spec = importlib.util.spec_from_file_location('browser', Path(__file__).with_name('audit-token-actions.py'))
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)


def check(page, url, width, output):
    errors = []
    page.set_default_timeout(65000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    if width == 390:
        page.context.new_cdp_session(page).send('Emulation.setDeviceMetricsOverride', {
            'width': width, 'height': 844, 'deviceScaleFactor': 2, 'mobile': True})
    if width != 320:
        page.emulate_media(reduced_motion='no-preference')
    page.goto(url, wait_until='domcontentloaded')
    panel = page.locator('#arena-performance')
    start = panel.locator('#arena-start')
    canvas = panel.locator('canvas')
    ready = panel.locator('#arena-download')
    click = page.tap if width < 500 else page.click
    click('#arena-performance summary')
    start.click()
    canvas.wait_for()
    start.click()
    assert canvas.count() == 0 and not ready.is_visible()
    start.click()
    canvas.wait_for()
    click('#arena-performance summary')
    canvas.wait_for(state='detached')
    click('#arena-performance summary')
    mixed = panel.locator('#arena-mixed')
    if width != 1440:
        mixed.check()
    start.click()
    canvas.wait_for()
    assert mixed.is_disabled()
    page.wait_for_function("() => document.querySelector('#arena-performance progress').value > .07")
    page.wait_for_function("() => document.querySelector('#arena-performance progress').hidden")
    assert ready.is_visible(), panel.locator('[role=status]').inner_text()
    panel.screenshot(path=output / f'arena-{width}.png')
    assert canvas.count() == 0
    assert panel.evaluate("e => e.scrollWidth <= e.clientWidth+1")
    with page.expect_download() as download:
        ready.click()
    result = json.loads(download.value.path().read_text())
    assert result.keys() == {'version', 'scene', 'samples', 'reducedMotion'}
    assert result['scene'] == ('arena-three-effects' if width == 1440 else 'arena-six-mixed')
    assert result['version'] == 2 and mixed.is_enabled()
    assert result['reducedMotion'] == (width == 320)
    assert [sample['pixelRatio'] for sample in result['samples']] == ([1.5, 1] if width == 390 else [1])
    assert sum('Adaptatif' in sample['label'] for sample in result['samples']) == 1
    assert 'Adaptatif' in result['samples'][-1]['label']
    for sample in result['samples']:
        assert 0 < sample['drawCalls'] < (24 if width == 1440 else 41)
        assert sample['triangles'] > 0
        assert sample['frames'] >= 5 and sample['elapsedMs'] >= 2399
        assert sample['fps'] > 0 and sample['p95Ms'] > 0 and 0 <= sample['slowPercent'] <= 100
    panel.locator('select').select_option('adaptive')
    page.reload(wait_until='domcontentloaded')
    click('#arena-performance summary')
    assert panel.locator('select').input_value() == 'adaptive'
    panel.locator('select').select_option('eco')
    page.reload(wait_until='domcontentloaded')
    click('#arena-performance summary')
    assert panel.locator('select').input_value() == 'eco'
    page.evaluate("HTMLCanvasElement.prototype.getContext = function(){return null}")
    start.click()
    page.get_by_text('WebGL indisponible', exact=False).first.wait_for()
    assert canvas.count() == 0 and not ready.is_visible() and not errors, errors
    return dict(width=width, renderer='Chromium SwiftShader', physicalDevice=False,
                cancel=True, close=True, noWebgl=True, adaptiveSaved=True, saved=True, **result)


if __name__ == '__main__':
    browser.run_browser(check, __doc__)
