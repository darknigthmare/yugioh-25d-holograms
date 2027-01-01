"""Enter the upper floor and check the same collection in the street and on return."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, height, flat):
    key = str(width)
    mobile = width < 850
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile,
                            reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(145_000)
    errors, missing = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error'
            and not (flat and 'webgl' in e.text.lower()) else None)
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
        assert panel.locator('.city-layer :is(.city-caption,.city-sheet,.station-guide)').evaluate_all(
            'els=>els.every(el=>el.scrollWidth <= el.clientWidth+2)')
        page.screenshot(path=output/f'{key}-{name}.jpg', quality=91)
        print(key, name, flush=True)

    def back():
        page.keyboard.press('Escape')

    def settle():
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))')

    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("localStorage.setItem('ygo_real_resolution','eco')")
        page.evaluate("localStorage.setItem('ygo_city_quality','eco')")
        hit('#btn-city')
        if not flat:
            # The prologue can complete by itself before the first input
            # when the test machine runs the canvas on the CPU.
            page.wait_for_selector('#city-modal:is([data-view="walk"],[data-view="film"]):visible')
            if panel.get_attribute('data-view')=='film':
                page.keyboard.press('Escape')
            view('walk')
            cmd('map')
        view('map')
        if not flat:
            cmd('store-monsters')
            view('store')
            cmd('walk')
            view('walk')
            page.keyboard.press('v')
            settle()
            shot('vitrine')
            # Reach the left leaf of the door from the adjacent counter.
            # The right-hand window must still offer the monster gallery.
            canvas=panel.locator('canvas').first
            pos=canvas.evaluate("""el=>{
                const h=el.clientHeight,w=el.clientWidth;
                const length=.5*h/Math.tan((w/h<.85?75:69)*Math.PI/360);
                return {x:w*.5-.53*length/(17.92-15.72),y:h*.5};
            }""")
            if mobile:
                canvas.tap(position=pos)
            else:
                canvas.click(position=pos)
            view('shop')
            assert read()['spot']==dict(x=7.16,z=15.72),read()
            cmd('shop-exit')
            view('walk')
            settle()
            shot('escalier')
            page.keyboard.press('e')
            view('shop')
            cmd('shop-exit')
            view('walk')
            page.keyboard.press('v')
            cmd('map')
            view('map')
        cmd('shop-door')
        view('shop-list' if flat else 'shop')
        before=read()
        assert before['spot']==dict(x=10.5, z=15.72),before
        if not flat:
            settle()
            shot('entrance')
            page.keyboard.press('v')
            assert 'extérieure' in panel.locator('[data-city=shop-eyes]').inner_text()
            settle()
            shot('first')
            page.keyboard.press('v')
            page.keyboard.press('e')
            page.wait_for_selector('[data-city=shop-action]:text("Parler")')
            page.keyboard.press('e')
            view('shop-desk')
            shot('club')
            back()
            view('shop')
            page.keyboard.press('m')
        view('shop-list')
        shot('directory')
        seen=set()
        lengths=[]
        for index in range(8):
            cmd('shop-kind-'+str(index))
            items=panel.locator('.shop-items button')
            ids=items.evaluate_all('els=>els.map(el=>Number(el.dataset.city.split("-").pop()))')
            lengths.append(len(ids))
            assert all(i not in seen for i in ids)
            seen.update(ids)
        assert sorted(seen)==list(range(50)) and lengths==[28,4,1,8,2,3,3,1],(seen,lengths)
        cmd('shop-kind-0')
        cmd('shop-choose-0')
        view('shop-item')
        cmd('shop-prev')
        assert '50' in panel.locator('.city-caption small').first.inner_text()
        cmd('shop-next')
        assert 'Dragon Blanc' in panel.locator('.city-caption p').first.inner_text()
        settle()
        shot('first-pack')
        cmd('shop-open')
        page.wait_for_selector('#se-open:visible')
        assert page.locator('.se-product[aria-pressed=true]').get_attribute('data-product-id')=='classic'
        assert 'Dragon Blanc' in page.locator('.se-headline').inner_text()
        assert page.get_attribute('#se-owned','data-total')=='0'
        hit('#se-open')
        page.locator('#se-reveal .foil-card').first.wait_for()
        hit('#se-all')
        page.wait_for_selector('#se-repeat')
        assert page.get_attribute('#se-owned','data-total')=='9'
        shot('cards')
        hit('#se-close')
        view('shop-item')
        page.wait_for_function("document.activeElement?.dataset.city==='shop-open'")
        assert read()==before
        cmd('shop-list')
        cmd('shop-kind-3')
        cmd('shop-choose-38')
        view('shop-item')
        shot('box')
        cmd('shop-open')
        page.wait_for_selector('#se-open:visible')
        assert page.locator('.se-product[aria-pressed=true]').get_attribute('data-product-id')=='gift'
        hit('#se-close')
        view('shop-item')
        cmd('shop-list')
        cmd('shop-kind-0')
        cmd('shop-choose-17')
        view('shop-item')
        cmd('shop-open')
        page.wait_for_selector('#se-open:visible')
        assert page.locator('.se-product[aria-pressed=true]').get_attribute('data-product-id')=='promo'
        hit('#se-settings')
        page.select_option('#se-preferences select','classic')
        hit('#se-pref-close')
        hit('#se-close')
        view('shop-item')
        assert 'Lustre Noir' in panel.locator('.city-caption p').first.inner_text()
        cmd('shop-list')
        cmd('shop-service-art')
        view('shop-item')
        cmd('shop-open')
        page.wait_for_selector('#al-search:visible')
        back()
        view('shop-item')
        assert read()==before
        cmd('shop-list')
        cmd('shop-desk')
        view('shop-desk')
        cmd('shop-floor')
        view('shop-list' if flat else 'shop')
        cmd('shop-exit')
        if not flat:
            view('walk')
            cmd('map')
        view('map')
        cmd('store-packs')
        view('store')
        cmd('shop-enter')
        view('shop-list' if flat else 'shop')
        assert read()['spot']==dict(x=-10.5,z=15.72)
        if not flat:
            settle()
            # The centre of the first pack on the right-hand half
            # of Classiques, as seen from the west entrance.
            canvas=panel.locator('canvas').first
            pos=page.evaluate("""()=>{
              const a=innerWidth/innerHeight,fov=(a<.85?77:67)*Math.PI/180;
              const dx=a<.85?.584:.729,dz=a<.85?2.879:2.799;
              const ex=-1.018+dx,ey=1.663+(a<.85?2.879:3.162)*.204;
              const v=[-dx*.44,1.645-ey,-2.95-dz],m=Math.hypot(...v);
              const [vx,vy,vz]=v.map(x=>x/m),q=Math.hypot(vx,vz);
              const x=-2.046-ex,y=1.842-ey,z=-6.56-3.383-dz;
              const r=innerHeight*.5/Math.tan(fov*.5)/(vx*x+vy*y+vz*z);
              return {x:innerWidth*.5+(-vz*x+vx*z)*r/q,
                      y:innerHeight*.5-(-vy*(vx*x+vz*z)/q+y*q)*r};
            }""")
            if mobile:
                canvas.tap(position=pos)
            else:
                canvas.click(position=pos)
            page.wait_for_selector('[data-city=shop-action]:text("Examiner")')
            settle()
            shot('shelf')
            cmd('shop-action')
            view('shop-item')
            assert '14' in panel.locator('.city-caption small').first.inner_text()
            cmd('shop-floor')
            view('shop')
        cmd('shop-exit')
        if not flat:
            view('walk')
            cmd('map')
        view('map')
        cmd('exit')
        page.locator('#start-modal').wait_for()
        page.reload(wait_until='domcontentloaded')
        hit('#btn-open-sealed')
        page.wait_for_selector('#se-owned[data-total="9"]')
        hit('#se-close')
        page.locator('#start-modal').wait_for()
        assert not errors,errors
        assert not missing,missing
        return dict(width=width,height=height,flat=flat,formats=lengths,products=len(seen),
                    selected=['classic','gift','promo'],onShelf=not flat,door=not flat,cardsKept=9,unchanged=True,errors=errors)
    except Exception:
        print(key,errors,missing,flush=True)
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
    result=[]
    with sync_playwright() as pw:
        for width in options.width or [320,390,742,1280]:
            height={320:640,390:820,568:320,742:390,1280:800}.get(width,800)
            flat=width==320
            flags=['--disable-webgl'] if flat else [
              '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']+flags)
            result.append(exercise(browser,url,options.output,width,height,flat))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
            browser.close()
