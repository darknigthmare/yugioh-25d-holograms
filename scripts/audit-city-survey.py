"""Exercise automatic browser timing. A mobile viewport never certifies phone performance."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, reference):
    key = str(width)
    mobile = width < 600
    size = {'width': width, 'height': 820}
    page = browser.new_page(viewport=size, has_touch=mobile, is_mobile=mobile,
                            reduced_motion='reduce' if mobile else 'no-preference')
    # Compiling the first mirrored frame and its shadow pass can be slow
    # on shared software rasterizers. Keep the four measured windows fixed.
    page.set_default_timeout(240_000)
    errors, missing = [], []
    page.on('pageerror', lambda e: errors.append((e.stack or str(e))[:700]))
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
    def pressed(control):
        assert panel.locator('[data-city=tune-'+control+']').get_attribute('aria-pressed')=='true'
    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("localStorage.ygo_real_resolution='eco';localStorage.ygo_isles_quality='standard'")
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
        if mobile:
            previous=panel.locator('canvas').element_handle()
            cmd('quality-adaptive')
            option('adaptive')
            cmd('quality-standard')
            option('standard')
            assert panel.locator('canvas').evaluate('(now,last)=>now===last',previous)
            previous.dispose()
        pressed('target-30')
        target=30 if mobile else 60
        if not mobile:
            cmd('tune-target-60')
            cmd('tune-reflections-off')
            cmd('tune-shadows-on')
            pressed('shadows-on')
            shot('manual')
            cmd('tune-restore')
            pressed('shadows-auto')
            pressed('reflections-off')
        pressed('target-'+str(target))
        cmd('survey')
        view('survey')
        if mobile:
            cmd('profile')
        else:
            page.keyboard.press('Escape')
        view('profile')
        assert not panel.locator('table.city-measures').count()
        if mobile:
            cmd('measure')
            view('walk')
            assert not panel.locator('[data-city=action]:visible').count()
            cmd('cancel-measure')
            view('profile')
            assert not panel.locator('[data-city=report]').count()
            assert read()==before
            cmd('measure')
            view('walk')
            view('profile')
            shot('walk')
            with page.expect_download() as downloaded:
                cmd('report')
            file=downloaded.value
            free=output/(key+'-'+file.suggested_filename)
            file.save_as(free)
            single=json.loads(free.read_bytes())
            assert single['frame']['frames']>=3 and single['frame']['elapsedMs']>=5999.9
            assert single['backend'] in ['unknown','software'] and single['target']==target
            if single['gpu'] is None:
                assert 'sans chronométrage GPU' in panel.inner_text()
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
        assert panel.locator('.city-measures [data-pass]').count()==4
        assert panel.locator('.city-advice').is_visible()
        option(final)
        shot('advice')
        with page.expect_download() as downloaded:
            cmd('save-survey')
        file=downloaded.value
        path=output/(key+'-'+file.suggested_filename)
        file.save_as(path)
        data=json.loads(path.read_bytes())
        assert data['format']=='star-city-tour' and data['mode']==final
        assert data['backend'] in ['unknown','software']
        assert data['target']==target and data['advice']['target']==target
        assert data['advice']['frames']==sum(r['frame']['frames'] for r in data['runs'])
        assert data['advice']['passed']==panel.locator('.city-measures [data-pass=true]').count()
        assert not any(word in path.read_text().lower() for word in
                       ['swiftshader','vendor','device','useragent','unmasked','angle '])
        if not mobile:
            assert data['controls']==dict(target=target,reflections='off',shadows='auto')
            assert all(r['controls']==data['controls'] and not any(s.get('reflection') for s in r['settings'])
                       for r in data['runs'])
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
        panel.locator('.city-profile-detail summary').click()
        assert panel.locator('.city-profile-detail p').count()==4
        if panel.locator('[data-city=apply-advice]').count():
            cmd('apply-advice')
            option(data['advice']['mode'])
            cmd('tune-restore')
            option(final)
            pressed('target-'+str(target))
        cmd('walk')
        view('walk')
        assert panel.locator('[data-city=action]').is_visible()
        assert read()==before
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        view('walk')
        cmd('account')
        cmd('profile')
        view('profile')
        option(final)
        pressed('target-'+str(target))
        if not mobile:
            pressed('reflections-off')
            pressed('shadows-auto')
        assert page.evaluate("localStorage.getItem('ygo_real_resolution')")=='eco'
        assert page.evaluate("localStorage.getItem('ygo_isles_quality')")=='standard'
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
    args.add_argument('--engine',choices=['chromium','webkit'],default='chromium')
    args.add_argument('--executable')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        if options.engine=='webkit':
            browser=pw.webkit.launch(executable_path=options.executable,headless=True)
        else:
            browser=pw.chromium.launch(executable_path=options.executable or '/usr/bin/chromium',headless=True,
              args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        reference=None
        for width in options.width or [390,1280]:
            reference=exercise(browser,url,options.output,width,reference)
        browser.close()
