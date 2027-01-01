"""Exercise the motorcycle inspector and numerical workshop in the real city UI.

No external assets are loaded. This checks city integration; native exhibitions
remain covered by audit-star-riding.mjs and are not Speed World Duels.
"""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    height = 390 if width == 742 else 820 if width < 850 else 790
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=width < 850,
                            reduced_motion='reduce')
    page.set_default_timeout(120_000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:600]) if e.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    saved = dict(format='star-circuit', version=1, intro=True, deck='tribute-investment', finish='classic',
                 discoveries=[], spot=dict(x=0, z=10), history=[])
    root = page.locator('#city-modal')

    def hit(node):
        if width < 850:
            node.tap()
        else:
            node.focus()
            node.press('Enter')

    def cmd(name):
        hit(root.locator('[data-city="' + name + '"]:visible').last)

    def rules():
        detail = root.locator('.ride-rules')
        if detail.get_attribute('open') is None:
            hit(detail.locator('summary'))

    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate('''saved=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(saved));
          localStorage.setItem('ygo_city_quality','eco');
          localStorage.setItem('ygo_real_resolution','eco');
          localStorage.setItem('ygo_riding_machine_v1','yusei-go');
          localStorage.removeItem('ygo_speed_world_lessons_v1');
        }''', saved)
        page.reload(wait_until='domcontentloaded')
        hit(page.locator('#btn-city'))
        cmd('map')
        cmd('ride-enter')
        root.locator('[data-ride-machine]').wait_for()
        initial = page.evaluate('localStorage.getItem("ygo_star_circuit_v1")')
        print(width, 'inspect', flush=True)
        cmd('ride-inspect')
        root.locator('.riding-hud[data-inspection=true]').wait_for()
        assert not root.locator('.ride-instruments').is_visible()
        assert not root.locator('[data-city=ride-duel]').is_visible()
        page.wait_for_function('document.querySelector("[data-ride-dimensions]")?.textContent.includes(" m")')
        views = []
        for machine in ['yusei-go', 'blackbird', 'delta-eagle', 'trinidart-ouroboros', 'bloody-kiss']:
            root.locator('[data-ride-machine]').select_option(machine)
            page.wait_for_function('document.querySelector("[data-ride-dimensions]")?.textContent.includes(" m")')
            for angle in range(4):
                cmd('ride-angle-' + str(angle))
                page.wait_for_timeout(120)
                assert root.locator('.riding-hud[data-inspection=true]').count() == 1
                assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
                assert root.locator('[data-city=ride-angle-' + str(angle) + ']').is_visible()
                for control in root.locator('.ride-inspection-actions button').all():
                    box = control.bounding_box()
                    assert box and box['x'] >= 0 and box['x'] + box['width'] <= width + 1
                    assert box['height'] >= 44 and box['y'] + box['height'] <= height + 1
                if angle == 3:
                    page.screenshot(path=output / f'{width}-{machine}-inspection.jpg', quality=90)
                views.append(dict(machine=machine, angle=angle,
                                  dimensions=root.locator('[data-ride-dimensions]').inner_text()))
        cmd('ride-zoom-in')
        cmd('ride-zoom-out')
        cmd('ride-inspect-reset')
        page.keyboard.press('2')
        assert root.locator('.ride-inspection-readout strong').inner_text() == 'Profil droit'
        page.keyboard.press('Escape')
        assert root.locator('.riding-hud[data-inspection=false]').count() == 1
        rules()
        cmd('ride-speed-lab')
        root.locator('.speed-world-lab').wait_for()
        print(width, 'lessons', flush=True)
        for i in range(10):
            cmd('speed-lesson-' + str(i))
            if i == 0:
                cmd('speed-answer-1')
                assert root.locator('.speed-feedback[data-correct=false]').count() == 1
                assert page.evaluate('localStorage.getItem("ygo_speed_world_lessons_v1")') is None
            cmd('speed-answer-' + str(i % 3))
            assert root.locator('.speed-feedback[data-correct=true]').count() == 1
            assert len(page.evaluate('JSON.parse(localStorage.getItem("ygo_speed_world_lessons_v1"))')) == i + 1
        page.screenshot(path=output / f'{width}-workshop-complete.jpg', quality=90)
        cmd('speed-return')
        assert root.locator('[data-ride-machine]').input_value() == 'bloody-kiss'
        rules()
        cmd('ride-speed-lab')
        assert '10/10' in root.locator('.speed-world-lab header').inner_text()
        page.keyboard.press('Tab')
        assert page.evaluate('document.activeElement?.tagName') in ['BUTTON', 'A']
        page.keyboard.press('Escape')
        assert root.locator('.riding-hud').count() == 1
        assert page.evaluate('localStorage.getItem("ygo_star_circuit_v1")') == initial
        cmd('ride-exit')
        page.locator('#city-modal[data-view=walk]').wait_for()
        assert not errors, errors
        return dict(width=width, height=height, views=views, lessons=10,
                    retry=True, completionPersists=True, savesPreserved=True,
                    keyboardButtons=width >= 850, errors=errors)
    except Exception:
        page.screenshot(path=output / f'{width}-failure.jpg', quality=90)
        print(errors, flush=True)
        raise
    finally:
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:5295/')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width', type=int, action='append')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost', '127.0.0.1'):
        raise SystemExit('Use the isolated local game server.')
    args.url = args.url.rstrip('/') + '/'
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
            args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        report = [run(browser, args.url, args.output, w) for w in (args.width or [390, 1280])]
        browser.close()
    (args.output / 'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False))
    print(json.dumps(dict(widths=len(report), views=sum(len(r['views']) for r in report),
                         lessons=sum(r['lessons'] for r in report), errors=0)))
