"""Use the city map to plan and complete trips without touching the actual tournament."""
import argparse
import json
from pathlib import Path
import runpy
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


record = runpy.run_path(str(Path(__file__).with_name('audit-city-bay.py')))['record']


def exercise(browser, url, output, case):
    flat, mobile = case == 'flat', case != 'desktop'
    width, height = {'flat': (320, 570), 'mobile': (390, 844), 'desktop': (1100, 770)}[case]
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile,
                            reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(120_000)
    errors, missing, trips = [], [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error'
            and not (flat and 'webgl' in e.text.lower()) else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response', lambda r: missing.append(r.url) if r.status >= 400 else None)
    panel = page.locator('#city-modal')
    menu = panel.locator('[name=city-destination]')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="' + mode + '"]:visible')
    def cmd(name):
        btn = panel.locator('[data-city="'+name+'"]:visible').last
        btn.tap() if mobile else btn.click()
    def read():
        return page.evaluate('JSON.parse(localStorage.ygo_star_circuit_v1)')
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if panel.get_attribute('data-view') == 'map':
            assert panel.locator('.city-atlas button').evaluate_all("""nodes=>nodes.every(el=>{
                const rect=el.getBoundingClientRect();
                return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)===el;
            })""")
            assert panel.locator('.city-trip select,.city-trip button').evaluate_all(
                'nodes=>nodes.every(el=>el.offsetHeight>=44&&el.getBoundingClientRect().bottom<=innerHeight)')
        assert panel.locator('.city-sheet,.city-caption,.city-trip').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        page.screenshot(path=output/f'{case}-{name}.jpg', quality=87)
    def plan():
        if not flat:
            view('walk')
            cmd('map')
        view('map')
    def choose(label, mode, prefer=None):
        saved = read()
        menu.select_option(label=label)
        if prefer:
            cmd('by-'+prefer)
            assert panel.locator('[data-city=by-'+prefer+']').get_attribute('aria-pressed') == 'true'
        assert menu.locator('option:checked').inner_text() == label
        assert panel.locator('.city-journey-trace [data-route='+mode+']').count() == 1
        assert panel.locator('[data-city=follow-route]').is_enabled()
        assert 'NaN' not in panel.locator('.city-journey-trace').inner_html()
        hint = panel.locator('.city-trip output').inner_text()
        assert hint and 'undefined' not in hint
        assert read() == saved
        return hint
    def arrive(mode, target, x, z):
        page.evaluate('window.routes=[]')
        cmd('follow-route')
        view(target)
        states = page.evaluate('window.routes')
        rides = [s for s in states if s in ('rail', 'crossing')]
        assert rides == {'foot': [], 'sea': ['crossing'], 'train': ['rail']}[mode], states
        state = read()
        assert state['spot'] == dict(x=x, z=z), state
        for key in ('history', 'seals', 'discoveries', 'deck'):
            assert state[key] == save[key], key
        print(case, mode, target, x, z, states, flush=True)
        trips.append(dict(mode=mode, views=states, spot=state['spot']))
    try:
        # Sealed Sogen gives its regular menu and a separate Duel invitation.
        save = record()
        save.update(spot=dict(x=0, z=10), seals=['86318356-'+str(i) for i in [1, 2, 3]])
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""s=>{
            localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
            localStorage.setItem('ygo_real_resolution','eco');
        }""", save)
        page.reload(wait_until='domcontentloaded')
        page.click('#btn-city')
        plan()
        panel.evaluate("""panel=>{
            window.routes=[];
            new MutationObserver(()=>routes.push(panel.dataset.view)).observe(
              panel,{attributes:true,attributeFilter:['data-view']});
        }""")
        count = menu.locator('option').count()
        # A completed tournament adds all twelve opponents to the map.
        fixed = menu.locator('optgroup:not([label="Combats de rue"]) option')
        guests = menu.locator('optgroup[label="Combats de rue"] option').all_text_contents()
        assert fixed.count() == 50 and count == 62, count
        assert len(set(guests)) == len(guests) == 12 and 'Cadet de la salle' in guests, guests
        assert menu.locator('option:checked').inner_text() == 'Tour du dernier train'
        menu.focus()
        page.keyboard.press('m')
        view('map')
        if flat:
            assert not panel.locator('.travel-options').count()
            assert 'Visite directe' in choose('Belvédère des lucioles', 'foot')
            shot('direct')
            arrive('foot', 'site', 132, 4.25)
            cmd('map')
            choose('Station · Vallée ouest', 'foot')
            arrive('foot', 'station', -54, -12.75)
            cmd('walk')
            plan()
            choose('Sogen', 'foot')
            arrive('foot', 'valley', 17, -69.25)
            cmd('map')
            choose('Arène · Sogen', 'foot')
            arrive('foot', 'talk', 17, -69.25)
            assert panel.locator('[data-city=prepare]').is_visible()
        else:
            assert 'à pied' in choose('Belvédère des lucioles', 'foot', 'foot')
            assert 'Navette' in choose('Belvédère des lucioles', 'sea', 'sea')
            assert 'Monorail' in choose('Belvédère des lucioles', 'train', 'train')
            shot('options')
            if mobile:
                page.set_viewport_size(dict(width=690, height=352))
                shot('landscape')
                page.set_viewport_size(dict(width=width, height=height))
            # Pause the approach before the first frame, even on slow GPUs.
            panel.evaluate("""panel=>{
                panel.querySelector('[data-city=follow-route]').click();
                if(panel.dataset.view==='walk')panel.querySelector('[data-city=map]').click();
            }""")
            view('map')
            assert menu.locator('option:checked').inner_text() == 'Belvédère des lucioles'
            assert 'Vallée est' in choose('Forêt', 'train')
            shot('valley')
            arrive('train', 'valley', 54, -69.25)
            cmd('map')
            assert 'Vallée' in choose('Arène · Sogen', 'foot')
            arrive('foot', 'talk', 17, -69.25)
            assert panel.locator('[data-city=prepare]').is_visible()
            cmd('walk')
            plan()
            # Sogen is above the central bay but reached by the east pier.
            assert 'ponton' in choose('Ponton du Club', 'foot', 'sea')
            assert 'Ponton des marées' in choose('Galerie · Lien', 'sea')
            shot('ferry')
            arrive('sea', 'display', 9.54, 41.85)
        shot('arrival')
        assert not errors and not missing, (errors, missing)
        return dict(case=case, destinations=count, rivals=guests, trips=trips, errors=errors, missing=missing)
    except Exception:
        print(case, errors, missing, read(), panel.inner_text()[:350], flush=True)
        page.screenshot(path=output/f'{case}-failure.jpg', quality=87)
        raise
    finally:
        page.close()


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--url', default='http://127.0.0.1:5187/')
    args.add_argument('--output', type=Path, required=True)
    args.add_argument('--case', choices=['all', 'flat', 'mobile', 'desktop'], default='all')
    options = args.parse_args()
    url = options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost', '127.0.0.1']
    options.output.mkdir(exist_ok=True, parents=True)
    results = []
    with sync_playwright() as pw:
        for case in ('flat', 'mobile', 'desktop'):
            if options.case not in ['all', case]:
                continue
            flags = ['--disable-webgl'] if case == 'flat' else [
                '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
            browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                         args=['--no-sandbox']+flags)
            results.append(exercise(browser, url, options.output, case))
            (options.output/'report.json').write_text(json.dumps(results, indent=2))
            browser.close()
