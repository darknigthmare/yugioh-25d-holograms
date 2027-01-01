"""Test the on-street shortcuts without accepting a stake or playing a Duel."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, height, touch):
    tag=str(width)
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,
                       reduced_motion='reduce',locale='fr-FR')
    p.set_default_timeout(85_000)
    issues=[]
    p.on('pageerror',lambda e: issues.append(str(e)))
    p.on('console',lambda e: issues.append(e.text[:400]) if e.type=='error' else None)
    p.on('response',lambda r: issues.append(r.url) if r.status>=400 else None)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    panel=p.locator('#city-modal')
    pin=panel.locator('[data-city=invite]')
    def tap(el):
        el.tap() if touch else el.click()
    def cmd(id):
        tap(panel.locator('[data-city="'+id+'"]:visible').last)
    def view(mode):
        p.wait_for_selector('#city-modal[data-view="'+mode+'"]:visible')
        assert panel.get_attribute('data-flat')=='false'
    def read():
        return p.evaluate("JSON.parse(localStorage.ygo_star_circuit_v1)")
    def capture(name):
        p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
        assert not issues,issues
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if panel.get_attribute('data-view')=='walk':
            missed=panel.locator('.city-hud button:visible').evaluate_all("""all=>all.filter(b=>{
                const r=b.getBoundingClientRect();
                const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                return !(top&&b.contains(top))||r.left<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6
                    ||r.width<38||r.height<38||r.top<0;
            }).map(b=>b.outerHTML.slice(0,120))""")
            assert not missed,missed
        p.screenshot(path=output/f'{tag}-{name}.jpg',quality=93)
        print(tag,name,flush=True)
    def select():
        if touch:
            tap(pin)
        else:
            p.keyboard.press('r')
    try:
        p.goto(url,wait_until='domcontentloaded')
        p.evaluate("""()=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify({format:'star-circuit',version:1,
            intro:true,deck:'tribute-investment',finish:'classic',discoveries:[],spot:{x:0,z:10},history:[]}));
          localStorage.setItem('ygo_city_quality','eco');
        }""")
        p.reload(wait_until='domcontentloaded')
        tap(p.locator('#btn-city'))
        view('walk')
        pin.wait_for()
        assert 'Rejoindre' in pin.inner_text()
        assert panel.locator('.city-stars .full').count()==2
        awaitable=pin.locator('span')
        assert awaitable.inner_text()=='Cadet de la salle'
        capture('parvis')
        select()
        view('talk')
        capture('dialogue')
        cmd('walk')
        view('walk')
        pin.wait_for()
        assert 'Préparer le Duel' in pin.inner_text()
        saved=read()
        capture('proche')
        select()
        view('prepare')
        assert panel.locator('[name=city-deck]').count()==3
        assert panel.locator('[name=stake]:checked').input_value()=='1'
        assert read()==saved and not saved['history']
        capture('preparer')
        cmd('talk')
        cmd('walk')
        view('walk')
        cmd('eyes')
        capture('vue')
        assert read()==saved
        cmd('glove')
        view('glove')
        cmd('walk')
        cmd('eyes')
        capture('retour')
        assert pin.is_visible()
        cmd('map')
        view('map')
        cmd('air-port')
        view('flight')
        assert not pin.is_visible()
        assert not read()['history']
        cmd('walk')
        view('walk')
        capture('terminal')
        return dict(width=width, height=height, touch=touch,shortcut=True,unchanged=True,eyes=True,glove=True)
    except Exception:
        print(issues,panel.inner_text()[:420],flush=True)
        p.screenshot(path=output/f'{tag}-failure.jpg')
        raise
    finally:
        p.close()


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
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
            args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for w,h in [(390,820),(320,620),(568,320),(742,390),(1280,790),(860,522)]:
            if options.width and w not in options.width:
                continue
            report.append(exercise(browser,url,options.output,w,h,w<=860))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
        browser.close()
