"""From the city to the real catalogues, a pack opening and a return to the same stall."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, fallback):
    key = 'flat' if fallback else str(width)
    mobile = width < 600
    size = {'width': width, 'height': 820}
    page = browser.new_page(viewport=size, has_touch=mobile,
                            reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(100_000)
    errors, missing = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error'
            and not (fallback and 'webgl' in e.text.lower()) else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.on('response', lambda r: missing.append(r.url) if r.status >= 400 else None)
    panel = page.locator('#city-modal')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="' + mode + '"]:visible')
    def hit(sel):
        node=page.locator(sel + ':visible').last
        node.tap() if mobile else node.click()
    def cmd(name):
        hit('#city-modal [data-city="'+name+'"]')
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=output/f'{key}-{name}.jpg', quality=89)
        print(key, name, flush=True)
    results = []
    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("localStorage.setItem('ygo_real_resolution','eco')")
        hit('#btn-city')
        if not fallback:
            cmd('walk')
            cmd('map')
        for store, x, selector in [
                ('packs',-10.5,'#se-open'), ('tokens',-6,'#token-atlas-search'),
                ('fields',-15,'#field-atlas-search'), ('art',10.5,'#al-search'),
                ('monsters',6.19,'#mg-close'), ('sigils',14.79,'#sg-close')]:
            view('map')
            cmd('store-'+store)
            view('store')
            assert panel.locator('.city-caption').evaluate('el=>el.scrollWidth <= el.clientWidth+2')
            before=read()
            assert before['spot']=={'x':x,'z':15.72},before
            if store in ('packs','art'):
                shot(store+'-stall')
            cmd('browse')
            page.wait_for_selector(selector+':visible')
            assert not panel.is_visible()
            if store=='packs':
                assert page.get_attribute('#se-owned','data-total')=='0'
                hit('#se-open')
                page.locator('#se-reveal .foil-card').first.wait_for()
                hit('#se-all')
                page.wait_for_selector('#se-repeat')
                assert page.get_attribute('#se-owned','data-total')=='9'
                shot('pull')
                hit('#se-close')
            elif store=='art':
                page.fill('#al-search','89631139')
                page.wait_for_function("document.querySelectorAll('#al-version option').length===8")
                page.keyboard.press('Escape')
            elif store in ('monsters','sigils'):
                hit(selector)
            else:
                page.keyboard.press('Escape')
            view('store')
            page.wait_for_function("document.activeElement?.dataset.city==='browse'")
            assert panel.get_attribute('aria-busy') is None
            assert read()==before
            results.append(store)
            print(key,store,'return',flush=True)
            cmd('walk')
            if not fallback:
                view('walk')
                cmd('map')
        cmd('exit')
        page.locator('#start-modal').wait_for()
        page.reload(wait_until='domcontentloaded')
        hit('#btn-open-sealed')
        page.wait_for_selector('#se-owned[data-total="9"]')
        hit('#se-close')
        page.locator('#start-modal').wait_for()
        assert read()==before
        assert not errors,errors
        assert not missing,missing
        return dict(width=width,flat=fallback,shops=results,cardsKept=9,unchanged=True,errors=errors)
    except Exception:
        page.screenshot(path=output/f'{key}-failure.jpg',quality=84)
        print(errors,missing,flush=True)
        raise
    finally:
        page.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--case',choices=['all','flat','mobile','desktop'],default='all')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    result=[]
    with sync_playwright() as pw:
        for case,width in [('flat',360),('mobile',390),('desktop',1280)]:
            if options.case not in ['all',case]:
                continue
            flags=['--disable-webgl'] if case=='flat' else [
              '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']+flags)
            result.append(exercise(browser,url,options.output,width,case=='flat'))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
            browser.close()
