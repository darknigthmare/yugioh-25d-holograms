"""Sail a boat from an existing quay, using the in-game controls."""
import argparse
import json
from pathlib import Path
import runpy
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


record = runpy.run_path(str(Path(__file__).with_name('audit-city-bay.py')))['record']
targets = ['59197169','22702055','23424603','86318356','87430998','50913601']
values = [0,300,500,1600,1600,1800]


def check(browser, url, output, width, height, flat):
    size = {'width':width,'height':height}
    touch = width < 800
    reduced = width in [320,390]
    name = 'flat' if flat else str(width)
    page = browser.new_page(viewport=size,has_touch=touch,
           reduced_motion='reduce' if reduced else 'no-preference')
    page.set_default_timeout(85_000)
    issues=[]
    def route(request):
        if request.request.url.startswith(url):
            request.continue_()
        else:
            issues.append(request.request.url)
            request.abort()
    page.route('**/*',route)
    page.on('pageerror',lambda e: issues.append(str(e)))
    page.on('response',lambda r: issues.append(r.url) if r.status>=400 else None)
    page.on('console',lambda e: issues.append(e.text[:400]) if e.type=='error'
            and not(flat and 'webgl' in e.text.lower()) else None)
    panel=page.locator('#city-modal')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="'+mode+'"]:visible')
        assert panel.get_attribute('data-flat')==str(flat).lower()
    def button(id):
        return panel.locator('[data-city="'+id+'"]:visible').last
    def cmd(id):
        node=panel.locator('button[data-city="'+id+'"]:visible').last
        node.tap() if touch else node.click()
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def shot(id):
        assert not issues,issues
        page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        assert panel.locator('.city-sheet,.sea-case,.sea-hud,.city-caption').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        if not flat:
            assert panel.locator('canvas').evaluate("e=>e.getContext('webgl2').getError()===0")
        page.screenshot(path=output/f'{name}-{id}.jpg',quality=90)
        print(name,id,flush=True)
    state=record()
    state['spot']=dict(x=-60,z=50.74)
    state['dawn']=True
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.evaluate("""s=>{localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
          localStorage.setItem('ygo_real_resolution','eco');
          localStorage.setItem('ygo_city_quality','eco')}""",state)
        page.reload(wait_until='domcontentloaded')
        page.click('#btn-city')
        if flat:
            view('map')
            cmd('dock-lanterns')
        else:
            view('walk')
            cmd('action')
        view('dock')
        cmd('sea-open')
        view('sea-chart')
        assert panel.locator('.sea-marks button').count()==10
        shot('carte')
        if not flat:
            cmd('sea-play')
            view('sea')
            shot('poste')
            if touch:
                stick=panel.locator('.sea-stick')
                box=stick.bounding_box()
                xy=(box['x']+box['width']/2,box['y']+7)
                session=page.context.new_cdp_session(page)
                session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':xy[0],'y':xy[1]}]})
                page.wait_for_function("document.querySelector('.sea-hud [data-city=sea-action]')?.textContent!=='Accoster'")
                session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                session.detach()
                cmd('sea-camera')
            else:
                page.keyboard.down('w')
                page.wait_for_function("document.querySelector('.sea-hud [data-city=sea-action]')?.textContent!=='Accoster'")
                page.keyboard.up('w')
                page.keyboard.press('v')
            assert button('sea-camera').inner_text()=='Extérieur'
            shot('proue')
            cmd('sea-camera')
            cmd('sea-chart')
            cmd('sea-mark-5')
            view('sea')
            cmd('sea-action')
            assert button('sea-action').inner_text()!='Couper le moteur'
            cmd('sea-chart')
            assert read().get('sounding',[])==[]
        sequence=[1,0,2,3,4,5] if width in [320,390,1280] else [0,1]
        solved=[]
        for i in sequence:
            if not solved:
                marker=panel.locator('.sea-plot [data-city="sea-mark-'+str(i)+'"]')
                marker.tap() if touch else marker.click()
            else:
                cmd('sea-mark-'+str(i))
            view('sea-stop')
            assert panel.locator('.sea-case img').count()==3
            if len(solved)==0:
                shot('signal')
                wrong=next(x for x in panel.locator('.sea-answers button').all() if x.inner_text()!=str(values[i])+' DEF')
                wrong.click()
                assert wrong.is_disabled()
                assert panel.locator('.city-sheet [role=status]').inner_text()
                assert read().get('sounding',[])==solved
            cmd('sea-answer-'+str(values[i]))
            solved.append(targets[i])
            assert read()['sounding']==solved
            assert read()['history']==state['history'] and read()['spot']==state['spot']
            if i==sequence[-1]:
                shot('feu')
            cmd('sea-chart')
            view('sea-chart')
        cmd('sea-mark-'+str(sequence[-1]))
        view('sea-stop')
        cmd('sea-answer-'+str(values[sequence[-1]]))
        assert read()['sounding']==solved
        cmd('sea-chart')
        cmd('sea-mark-9')
        if not flat and len(solved)==6:
            view('sea')
            page.wait_for_function("parseFloat(document.querySelector('.sea-gauge b').textContent)<185")
            shot('sillage')
        view('sea-stop')
        assert button('sea-islands').is_visible()
        shot('passe')
        if not flat:
            cmd('sea-play')
            shot('detroit')
            cmd('sea-camera')
            shot('arrivee')
        cmd('sea-chart')
        cmd('sea-mark-8')
        view('dock')
        assert read()['spot']==dict(x=60,z=50.74)
        cmd('sea-open')
        cmd('sea-mark-9')
        view('sea-stop')
        saved=read()
        cmd('sea-islands')
        page.wait_for_selector('#story-modal[data-view=landing]:visible')
        assert saved==read()
        page.reload(wait_until='domcontentloaded')
        assert 'Baie '+str(len(solved))+'/6' in page.locator('#city-summary').text_content()
        page.click('#btn-city')
        view('map' if flat else 'walk')
        assert saved==read()
        assert not issues,issues
        return dict(width=width,height=height,flat=flat,solved=len(solved),wrong=True,duplicate=True,
                    persisted=True,berth=True,passage=True,manual=not flat,abortedCourse=not flat)
    except Exception:
        print(issues,panel.inner_text()[:490],flush=True)
        page.screenshot(path=output/f'{name}-failure.jpg')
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
    report=[]
    with sync_playwright() as pw:
        for w,h,flat in [(320,718,True),(390,820,False),(742,390,False),(1280,790,False)]:
            if options.width and w not in options.width:
                continue
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if flat else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            report.append(check(browser,url,options.output,w,h,flat))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
