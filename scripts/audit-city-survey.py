"""Measure the same four views without changing the saved tournament or talking to a server."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, reference):
    key = str(width)
    mobile = width < 600
    size = {'width': width, 'height': 820}
    page = browser.new_page(viewport=size, has_touch=mobile,
                            reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(120_000)
    errors, missing = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response', lambda r: missing.append(r.url) if r.status >= 400 else None)
    panel = page.locator('#city-modal')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="' + mode + '"]:visible')
    def cmd(name):
        node=panel.locator('[data-city="'+name+'"]:visible').last
        node.tap() if mobile else node.click()
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert panel.locator('.city-sheet,.city-caption').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        page.screenshot(path=output/f'{key}-{name}.jpg', quality=89)
        print(key, name, flush=True)
    def option(mode):
        assert panel.locator('[data-city=quality-'+mode+']').get_attribute('aria-pressed')=='true'
        assert panel.locator('canvas').count()==1
    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("localStorage.setItem('ygo_real_resolution','eco')")
        page.locator('#btn-city').click()
        cmd('walk')
        view('walk')
        before=read()
        cmd('account')
        cmd('profile')
        view('profile')
        option('eco')
        # A full round trip through the high resolution and mirrored
        # water setting must keep the same save and a single WebGL view.
        if not mobile:
            cmd('quality-ultra')
            option('ultra')
            cmd('walk')
            view('walk')
            page.wait_for_function("document.querySelector('#city-modal canvas').width===innerWidth")
            shot('ultra')
            cmd('account')
            cmd('profile')
            view('profile')
            option('ultra')
            assert read()==before
        final='standard' if mobile else 'adaptive'
        cmd('quality-'+final)
        option(final)
        cmd('survey')
        view('survey')
        page.keyboard.press('Escape')
        view('profile')
        assert not panel.locator('table.city-measures').count()
        cmd('survey')
        view('survey')
        page.set_viewport_size({'width':width+10,'height':820})
        view('profile')
        assert 'modifiée' in panel.inner_text()
        assert not panel.locator('table.city-measures').count()
        page.set_viewport_size(size)
        cmd('survey')
        view('survey')
        page.wait_for_function("document.querySelector('#city-modal progress')?.value>1")
        shot('sweep')
        view('profile')
        assert panel.locator('table.city-measures tbody tr').count()==4
        with page.expect_download() as downloaded:
            cmd('save-survey')
        file=downloaded.value
        path=output/(key+'-'+file.suggested_filename)
        file.save_as(path)
        data=json.loads(path.read_bytes())
        assert data['format']=='star-city-tour' and data['mode']==final
        assert data['viewport']==dict(**size,dpr=1)
        assert [r['shot'] for r in data['runs']]==['square','bay','garden','harbour']
        for r in data['runs']:
            assert r['frame']['frames']>=3 and r['frame']['elapsedMs']>=2499.9
            assert r['max']['triangles']>0 and r['max']['calls']>0
            assert r['includesShadowPass']
            assert sum(p['samples'] for p in r['settings'])==r['frame']['frames']+1
            assert any(all(p[key]==r[key] for key in ('detail','width','height','shadows'))
                       for p in r['settings'])
        with page.expect_file_chooser() as picker:
            cmd('compare')
        picker.value.set_files({'name':'other.json','mimeType':'application/json','buffer':b'{"runs":[]}'})
        page.wait_for_function("document.querySelector('.city-message').textContent.includes('complètes')")
        assert read()==before
        with page.expect_file_chooser() as picker:
            cmd('compare')
        picker.value.set_files(reference or path)
        page.wait_for_function("document.querySelectorAll('.city-measures tbody td').length===8")
        shot('comparison')
        cmd('walk')
        view('walk')
        assert read()==before
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        view('walk')
        cmd('account')
        cmd('profile')
        view('profile')
        option(final)
        assert page.evaluate("localStorage.getItem('ygo_real_resolution')")=='eco'
        assert read()==before
        assert not errors,errors
        assert not missing,missing
        return path
    except Exception:
        print(key,errors,missing,read(),panel.inner_text()[:350],flush=True)
        page.screenshot(path=output/f'{key}-failure.jpg',quality=84)
        raise
    finally:
        page.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--width',type=int,action='append')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
          args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        reference=None
        for width in options.width or [390,1280]:
            reference=exercise(browser,url,options.output,width,reference)
        browser.close()
