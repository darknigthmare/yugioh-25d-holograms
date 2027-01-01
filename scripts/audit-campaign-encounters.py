"""Play the pre-duel scenes in both campaigns from fresh, offline profiles."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width, city):
    story = 'city' if city else 'story'
    root = '#' + story + '-modal'
    attr = 'data-city' if city else 'data-do'
    page = browser.new_page(viewport=dict(width=width, height=844 if width < 600 else 795),
                            has_touch=width < 600, reduced_motion='no-preference')
    page.set_default_timeout(85_000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.add_init_script("""localStorage.setItem('ygo_real_resolution','eco');
        window.shown=[];
        new MutationObserver(records=>records.forEach(e=>{
            if(e.target.dataset.view==='versus')window.shown.push(performance.now());
        })).observe(document,{subtree:true,attributes:true,attributeFilter:['data-view']})""")
    page.goto(url, wait_until='domcontentloaded')

    def cmd(name):
        page.locator(f'{root} [{attr}="{name}"]:visible').first.click()

    def view(mode):
        page.locator(f'{root}[data-view="{mode}"]:visible').wait_for()

    def photo(name):
        page.screenshot(path=output / f'{width}-{story}-{name}.jpg', quality=92)

    try:
        # Both routes use the default save. Walking towards the first
        # opponent may take a little while at software rendering speeds.
        page.locator('#btn-' + story).click()
        view('film')
        cmd('walk' if city else 'next')
        view('walk')
        if not city:
            cmd('map')
            page.locator('[data-go="first-formation"]:visible').click()
        else:
            cmd('action')
        view('talk')
        cmd('prepare' if city else 'brief')
        if city:
            page.locator('[name=stake][value="2"]').check()
            page.locator('[value="three-dragons"]').check()
        cmd('duel')
        view('versus')
        if width < 600:
            cmd('prepare' if city else 'abort')
        else:
            page.keyboard.press('Escape')
        view('prepare' if city else 'talk')
        if city:
            assert page.locator('[name=stake][value="2"]').is_checked()
            assert page.locator('[value="three-dragons"]').is_checked()
            assert page.evaluate('JSON.parse(localStorage.ygo_star_circuit_v1).history.length===0')
        assert page.evaluate('!localStorage.ygo_active_duel_v1')
        cmd('duel')
        view('versus')
        manual = (width < 600) == city
        labels = page.locator(root+' .encounter-cards span').all_text_contents()
        assert len(labels) == 2 and 'Gardien Celtique' == labels[0], labels
        assert page.locator(root+' .encounter-cards').evaluate(
            '(e)=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().bottom<=innerHeight')
        if manual:
            cmd('engage' if city else 'next')
        else:
            page.wait_for_function("""root=>{
                const p=document.querySelector(root+'[data-view=versus] progress');
                return p&&p.position>.45;
            }""", arg=root)
            photo('duel')
        page.locator('#player-hand .card-entity').first.wait_for()
        assert page.locator(root).is_hidden()
        page.wait_for_selector('#parallax-container[data-campaign-site]')
        scene = page.locator('#parallax-container').get_attribute('data-campaign-site')
        assert scene == ('centre' if city else 'coast'), scene
        assert page.evaluate('window.shown.length') == 2
        status = page.locator('#campaign-duel-status').inner_text()
        if city:
            assert 'Mise 2' in status, status
        photo('table')
        assert not errors, errors
        print(width, story, labels, flush=True)
        return dict(width=width, campaign=story, labels=labels, cancelled=True, automatic=not manual,
                    board=scene, started=True, status=status)
    except Exception:
        photo('error')
        print(page.locator('body').inner_text()[:750], errors, flush=True)
        raise
    finally:
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width', type=int, action='append')
    options = parser.parse_args()
    options.url = options.url.rstrip('/')+'/'
    assert urlsplit(options.url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
            args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader',
                  '--disable-dev-shm-usage','--disk-cache-size=1'])
        result = [run(browser, options.url, options.output, w, city)
                  for w in options.width or [390,1280] for city in [True,False]]
        browser.close()
    (options.output / 'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
