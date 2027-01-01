"""Exercise the projector arena through the public city interface."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    height = 390 if width == 742 else 820 if width < 850 else 790
    touch = width < 850
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=touch,
                            reduced_motion='reduce')
    page.set_default_timeout(120_000)
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('console', lambda e: issues.append(e.text[:600]) if e.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.goto(url, wait_until='domcontentloaded')
    saved = dict(format='star-circuit', version=1, intro=True, deck='tribute-investment',
                 finish='classic', discoveries=[], spot=dict(x=0, z=10), history=[])
    page.evaluate('''saved=>{
      localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(saved));
      localStorage.setItem('ygo_city_quality','eco');
      localStorage.setItem('ygo_real_resolution','eco');
    }''', saved)
    page.reload(wait_until='domcontentloaded')
    root = page.locator('#city-modal')

    def hit(node):
        if touch:
            node.tap()
        else:
            node.focus()
            node.press('Enter')

    def cmd(name):
        hit(root.locator('[data-city="'+name+'"]:visible').last)

    try:
        hit(page.locator('#btn-city'))
        cmd('map')
        cmd('arena-enter')
        page.locator('#city-modal[data-view=arena]:visible').wait_for()
        assert root.locator('canvas').evaluate("el=>!!el.getContext('webgl2')")
        assert not root.locator('[data-city=arena-duel]').is_enabled()
        for node in root.locator('.arena-visit button').all():
            assert node.evaluate('el=>el.getBoundingClientRect().height>=42')
        cmd('arena-power')
        assert root.locator('[data-city=arena-power]').get_attribute('aria-pressed') == 'true'
        page.screenshot(path=output/f'{width}-entree.jpg', quality=91)
        for station, title in [('player','Pupitre du joueur'), ('opponent','Pupitre adverse'),
                               ('projector','Projecteur holographique')]:
            cmd('arena-'+station)
            page.wait_for_function('title=>document.querySelector("[data-arena-location]")?.textContent===title',
                                   arg=title)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not issues, issues
            page.screenshot(path=output/f'{width}-{station}.jpg', quality=91)
        cmd('arena-walk')
        page.keyboard.down('w')
        page.wait_for_timeout(300)
        page.keyboard.up('w')
        page.keyboard.press('v')
        assert root.locator('[data-city=arena-view]').get_attribute('aria-pressed') == 'true'
        page.screenshot(path=output/f'{width}-subjective.jpg', quality=91)
        page.keyboard.press('v')
        assert root.locator('[data-city=arena-view]').get_attribute('aria-pressed') == 'false'
        if touch:
            pad = root.locator('.arena-stick').bounding_box()
            assert pad
            x, y = pad['x']+pad['width']/2, pad['y']+pad['height']/2
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+22, y)
            page.wait_for_timeout(180)
            page.mouse.up()
        cmd('arena-overview')
        cmd('arena-power')
        assert root.locator('[data-city=arena-power]').get_attribute('aria-pressed') == 'false'
        cmd('arena-mode-double')
        assert root.locator('[data-city=arena-mode-double]').get_attribute('aria-pressed') == 'true'
        assert root.locator('h2').last.inner_text() == 'Arène double · Labyrinthe'
        assert not root.locator('[data-city=arena-duel]').is_enabled()
        page.screenshot(path=output/f'{width}-double-overview.jpg', quality=91)
        for station, title in [('player','Équipe bleue · 1'),('blue-second','Équipe bleue · 2'),
                               ('opponent','Équipe rouge · 1'),('red-second','Équipe rouge · 2')]:
            cmd('arena-'+station)
            page.wait_for_function('title=>document.querySelector("[data-arena-location]")?.textContent===title',
                                   arg=title)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not issues, issues
            page.screenshot(path=output/f'{width}-double-{station}.jpg', quality=91)
        cmd('arena-mode-classic')
        assert root.locator('[data-city=arena-mode-classic]').get_attribute('aria-pressed') == 'true'
        assert root.locator('h2').last.inner_text() == 'Arène classique'
        cmd('walk')
        page.locator('#city-modal[data-view=walk]:visible').wait_for()
        after = page.evaluate('JSON.parse(localStorage.getItem("ygo_star_circuit_v1"))')
        assert after['spot'] == saved['spot'] and after['history'] == saved['history'], after
        assert not issues, issues
        print(width, 'passed', flush=True)
        return dict(width=width, height=height, variants=['classic','double'], stations=7, touch=touch, keyboard=True,
                    power=True, firstPerson=True, joystick=touch, preserved=True)
    finally:
        if issues:
            print(issues, flush=True)
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:5295/')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width', type=int, action='append')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1'):
        raise SystemExit('Use the local game server for this isolated profile audit.')
    args.url = args.url.rstrip('/')+'/'
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
          args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        report = [run(browser,args.url,args.output,w) for w in (args.width or [390,742,1280])]
        browser.close()
    (args.output/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
