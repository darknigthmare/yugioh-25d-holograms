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
    page.on('console', lambda m: errors.append(m.text)
            if 'WebGL: INVALID_' in m.text or 'Shader Error' in m.text else None)
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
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
    surface = panel.locator('#arena-surface')
    assert surface.is_checked()
    if width == 320:
        surface.uncheck()
    atmosphere = panel.locator('#arena-atmosphere')
    assert atmosphere.is_checked()
    if width == 320:
        atmosphere.uncheck()
    mixed = panel.locator('#arena-mixed')
    if width != 1440:
        mixed.check()
    pulses = panel.locator('#arena-pulses')
    assert not pulses.is_checked()
    start.click()
    canvas.wait_for()
    assert mixed.is_disabled() and pulses.is_disabled() and atmosphere.is_disabled() and surface.is_disabled()
    page.wait_for_function("() => document.querySelector('#arena-performance progress').value > .07")
    page.wait_for_function("() => document.querySelector('#arena-performance progress').hidden")
    assert ready.is_visible(), panel.locator('[role=status]').inner_text()
    panel.screenshot(path=output / f'arena-{width}.png')
    assert canvas.count() == 0
    assert panel.evaluate("e => e.scrollWidth <= e.clientWidth+1")
    with page.expect_download() as download:
        ready.click()
    result = json.loads(download.value.path().read_text())
    assert result.keys() == {'version', 'scene', 'samples', 'reducedMotion', 'atmosphere', 'surface', 'quality', 'shaftSamples'}
    assert result['quality'] == 'standard' and result['surface'] == (width != 320)
    assert result['shaftSamples'] == {320:0,390:3,1440:5}[width]
    assert result['atmosphere'] == (width != 320) and atmosphere.is_enabled()
    assert result['scene'] == ('arena-three-effects' if width == 1440 else 'arena-six-mixed')
    assert result['version'] == 4 and mixed.is_enabled()
    assert result['reducedMotion'] == (width == 320)
    assert [sample['pixelRatio'] for sample in result['samples']] == ([1.5, 1] if width == 390 else [1])
    assert sum('Adaptatif' in sample['label'] for sample in result['samples']) == 1
    assert 'Adaptatif' in result['samples'][-1]['label']
    def check_transitions(samples):
        for i, sample in enumerate(samples):
            change = sample['transition']
            if i == 0:
                assert change is None
            else:
                assert change['from'] == samples[i-1]['pixelRatio'] and change['to'] == sample['pixelRatio']
                assert change['resizeMs'] >= 0 and change['frameMs'] > 0
        if len(samples) > 1:
            assert 'changement de résolution' in panel.inner_text()
    check_transitions(result['samples'])
    for sample in result['samples']:
        assert 0 < sample['drawCalls'] < (24 if width == 1440 else 41)
        assert sample['triangles'] > 0
        assert sample['frames'] >= 5 and sample['elapsedMs'] >= 2399
        assert sample['worstMs'] >= sample['p95Ms']
        assert sample['gpu'] is None or sample['gpu']['frames'] >= 3 and sample['gpu']['p95Ms'] >= 0
        assert sample['fps'] > 0 and sample['p95Ms'] > 0 and 0 <= sample['slowPercent'] <= 100
    # Repeat with the same effects and pixel ratios. Compare the number of
    # calls, independent of host timing, on the full twelve-zone board.
    # Playwright restores the context's device scale after full-panel captures.
    # Configure the scale on the context itself so the two runs are comparable.
    assert page.evaluate('devicePixelRatio') == (2 if width == 390 else 1)
    pulses.check()
    start.click()
    canvas.wait_for()
    assert pulses.is_disabled() and mixed.is_disabled() and not ready.is_visible()
    page.wait_for_function("() => document.querySelector('#arena-performance progress').value > .07")
    anchors = panel.locator('[data-field-effect-anchors]').evaluate('e => JSON.parse(e.dataset.fieldEffectAnchors)')
    assert len(anchors) == 12 and all(a['cardId'] == '' for a in anchors)
    assert len({(a['owner'], a['zoneType'], a['zoneIndex']) for a in anchors}) == 12
    assert {a['zoneIndex'] for a in anchors if a['zoneType'] == 'extra'} == {0, 1}
    page.wait_for_function("() => document.querySelector('#arena-performance progress').hidden")
    assert ready.is_visible() and pulses.is_enabled() and mixed.is_enabled(), panel.locator('[role=status]').inner_text()
    assert canvas.count() == 0 and panel.evaluate("e => e.scrollWidth <= e.clientWidth+1")
    assert '12 zones occupées, 6 en réaction' in panel.locator('[role=status]').inner_text()
    panel.screenshot(path=output / f'arena-pulses-{width}.png')
    with page.expect_download() as download:
        ready.click()
    occupied = json.loads(download.value.path().read_text())
    check_transitions(occupied['samples'])
    assert occupied['atmosphere'] == result['atmosphere']
    assert occupied['version'] == 4 and occupied['scene'] == result['scene'] + '-pulses'
    assert occupied['occupiedZones'] == 12 and occupied['reactingZones'] == 6
    assert occupied['reducedMotion'] == result['reducedMotion']
    assert len(occupied['samples']) == len(result['samples'])
    for base, full in zip(result['samples'], occupied['samples']):
        assert all(full[k] == base[k] for k in ['label', 'pixelRatio', 'width', 'height'])
        assert full['drawCalls'] == base['drawCalls'] + 2, (base, full)
        assert full['triangles'] > base['triangles']
        assert full['frames'] >= 5 and full['elapsedMs'] >= 2399
        assert full['worstMs'] >= full['p95Ms']
        assert full['gpu'] is None or full['gpu']['frames'] >= 3 and full['gpu']['p95Ms'] >= 0
        assert full['fps'] > 0 and full['p95Ms'] > 0 and 0 <= full['slowPercent'] <= 100
    atmosphere.uncheck()
    panel.locator('select').first.select_option('adaptive')
    page.reload(wait_until='domcontentloaded')
    click('#arena-performance summary')
    assert panel.locator('select').first.input_value() == 'adaptive'
    assert not atmosphere.is_checked() and surface.is_checked() == (width != 320)
    start.click()
    ready.wait_for()
    with page.expect_download() as download:
        ready.click()
    adaptive = json.loads(download.value.path().read_text())
    dynamic = adaptive['samples'][-1]
    assert adaptive['quality'] == 'adaptive' and dynamic['label'] == 'Adaptatif'
    assert dynamic['maxCpuRenderMs'] >= 0 and dynamic['frames'] >= 5
    assert dynamic['steps'][0]['elapsedMs'] == 0 and dynamic['steps'][0]['level'] == 0
    assert dynamic['steps'][-1]['ratio'] == dynamic['pixelRatio']
    assert all(0 <= step['level'] <= 3 and 0 < step['ratio'] <= 1.5 for step in dynamic['steps'])
    assert all(a['elapsedMs'] < b['elapsedMs'] and abs(a['level']-b['level']) == 1
               for a, b in zip(dynamic['steps'], dynamic['steps'][1:]))
    assert 'changements de palier' in panel.inner_text()
    surface.check()
    atmosphere.check()
    panel.locator('select').first.select_option('eco')
    page.reload(wait_until='domcontentloaded')
    click('#arena-performance summary')
    assert panel.locator('select').first.input_value() == 'eco'
    assert atmosphere.is_checked()
    assert surface.is_checked()
    attacks = panel.locator('#arena-attacks')
    speed = panel.locator('#arena-speed')
    assert speed.is_disabled()
    if width == 390:
        panel.locator('select').first.select_option('standard')
    attacks.check()
    assert mixed.is_disabled() and speed.is_enabled()
    speed.select_option('2' if width == 1440 else '0.5')
    start.click()
    canvas.wait_for()
    assert speed.is_disabled() and attacks.is_disabled()
    page.wait_for_function("() => document.querySelector('#arena-performance progress').value > .07")
    page.wait_for_function("() => document.querySelector('#arena-performance progress').hidden")
    with page.expect_download() as download:
        ready.click()
    elemental = json.loads(download.value.path().read_text())
    assert elemental['scene'] == 'arena-elemental'
    assert elemental['bloomEnabled'] == (width == 390)
    assert elemental['shaftSamples'] == (3 if width == 390 else 2)
    assert elemental['speed'] == {320:0,390:.5,1440:2}[width]
    assert all(s['drawCalls'] > 0 and s['frames'] >= 5 for s in elemental['samples'])
    panel.screenshot(path=output / f'arena-impacts-{width}.png')
    attacks.uncheck()
    assert mixed.is_enabled() and speed.is_disabled()
    page.evaluate("HTMLCanvasElement.prototype.getContext = function(){return null}")
    start.click()
    page.get_by_text('WebGL indisponible', exact=False).first.wait_for()
    assert canvas.count() == 0 and not ready.is_visible() and not errors, errors
    return dict(width=width, renderer='Chromium SwiftShader', physicalDevice=False,
                cancel=True, close=True, noWebgl=True, adaptiveSaved=True, adaptive=adaptive, saved=True, pulses=occupied, elemental=elemental, **result)


if __name__ == '__main__':
    browser.run_browser(check, __doc__, high_density_mobile=True)
