"""Street challenges on a real WebGL stage and on its accessible plan."""
import argparse
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, height, flat, fixtures):
    mobile = width < 800
    reduced = width in [320,390]
    prefix = ('plan' if flat else str(width))
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile,
        reduced_motion='reduce' if reduced else 'no-preference')
    page.set_default_timeout(85_000)
    issues = []
    def route(request):
        if request.request.url.startswith(url):
            request.continue_()
        else:
            issues.append(request.request.url)
            request.abort()
    page.route('**/*', route)
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('console', lambda e: issues.append(e.text[:400]) if e.type == 'error' and
            not (flat and 'webgl' in e.text.lower()) else None)
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    panel = page.locator('#city-modal')
    def cmd(name):
        item=panel.locator('[data-city="'+name+'"]:visible').last
        item.tap() if mobile else item.click()
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def check(mode):
        page.wait_for_selector('#city-modal[data-view="'+mode+'"]:visible')
        assert panel.get_attribute('data-flat')==str(flat).lower()
    def shot(name):
        page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        assert not issues,issues
        assert panel.evaluate("""e=>Array.from(e.querySelectorAll('.city-sheet,.lane-combat,.rival-result,.rival-invite,.city-caption'))
          .every(x=>x.scrollWidth<=x.clientWidth+1)""")
        if not flat and panel.get_attribute('data-view')=='sparring':
            page.wait_for_function("document.querySelector('#city-modal canvas').getContext('webgl2').getError()===0")
        page.screenshot(path=output/f'{prefix}-{name}.jpg',quality=90)
        print(prefix,name,flush=True)
    s=fixtures['save']
    target=fixtures['answers']
    s['spot']=fixtures['gates'][0]
    if not flat:
        s['sparring']=list(range(1,12))
    progress=[]
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.evaluate("""s=>{localStorage.setItem('ygo_city_quality','eco');
            localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));}""",s)
        page.reload(wait_until='domcontentloaded')
        page.click('#btn-city')
        check('map' if flat else 'walk')
        if not flat:
            shot('ville')
            cmd('account')
        cmd('rivals');check('rivals')
        assert panel.locator('[data-city^=meet-]').count()==12
        for slot in ['night','sunset','day']:
            cmd('hour-'+slot)
            assert panel.locator('[data-city=hour-'+slot+']').get_attribute('aria-pressed')=='true'
            assert panel.locator('[data-city=meet-0] b').inner_text()=='Cadet de la salle'
        awaitable=panel.locator('[data-city=meet-0]')
        assert 'Place centrale' in awaitable.inner_text()
        shot('agenda')
        cmd('map');check('map')
        menu=panel.locator('[name=city-destination]')
        assert menu.locator('optgroup[label="Combats de rue"] option').count()==12
        assert menu.locator('option').count()==69
        menu.select_option(label='Cadet de la salle')
        assert panel.locator('.city-trip output').inner_text()=='Sur place'
        cmd('follow-route')
        for i in range(12 if flat else 1):
            if i:
                cmd('rivals')
                cmd('meet-'+str(i))
            check('talk')
            if not i:shot('ami')
            cmd('spar');check('spar-choice')
            if not i:
                if width==1280:
                    page.keyboard.press('ArrowRight')
                    assert page.evaluate('document.activeElement.dataset.city')=='strike-1'
                    page.keyboard.press('ArrowLeft')
                    assert page.evaluate('document.activeElement.dataset.city')=='strike-0'
                    page.keyboard.press(str(2-target[i]))
                else:
                    cmd('strike-'+str(1-target[i]))
                check('sparring')
                assert 'Autre cible' in panel.inner_text()
                assert read().get('sparring',[])==s.get('sparring',[])
                shot('echec')
                cmd('spar');check('spar-choice')
            if i==9:
                assert panel.locator('.lane-card b').all_text_contents()==['Gardien Celtique']*3
                assert panel.locator('.lane-card').evaluate_all("a=>a.map(v=>v.dataset.facing)")==['defense','attack','attack']
            if i in (0,1,7,9):shot('choix-'+str(i))
            if width==1280:
                page.keyboard.press('ArrowRight' if target[i] else 'ArrowLeft')
                page.keyboard.press('Enter')
            else:
                cmd('strike-'+str(target[i]))
            check('sparring')
            assert 'Signature obtenue' in panel.inner_text()
            progress.append(i)
            current=read()
            assert current['sparring']==s.get('sparring',[])+progress
            assert current['history']==s['history']
            if i==0:
                if not reduced and not flat:
                    cmd('street-replay');check('sparring')
                page.wait_for_timeout(2250 if not reduced else 80)
                shot('impact')
                if not flat:
                    cmd('street-angle')
                    assert panel.locator('[data-projection=print]').is_visible()
                    shot('cartes')
                    cmd('street-angle')
                    assert panel.locator('[data-projection=street]').is_visible()
                    assert read()==current
                cmd('spar')
                cmd('strike-'+str(target[i]));check('sparring')
                assert read()==current
                if not flat:
                    cmd('glove');check('glove')
                    assert '12/12 signatures' in panel.inner_text()
                    shot('gant')
                    cmd('walk');check('walk')
                    cmd('action');check('talk')
                    assert 'Signature obtenue' in panel.inner_text()
        assert len(read()['sparring'])==12
        page.reload(wait_until='domcontentloaded')
        page.click('#btn-city')
        check('map' if flat else 'walk')
        assert len(read()['sparring'])==12
        if not flat:
            cmd('account');cmd('profile');cmd('weather-rain');cmd('walk')
            cmd('account')
        cmd('rivals');check('rivals')
        assert panel.locator('[data-signed=true]').count()==12
        if not flat:
            assert 'Club de Duel' in panel.locator('[data-city=meet-0]').inner_text()
            assert 'averse' in panel.locator('.city-sheet > small').inner_text().casefold()
        shot('retour')
        return dict(width=width,flat=flat,solved=len(progress),wrong=1,duplicate=True,historyUnchanged=True,
                    persisted=True,signatures=12,reduced=reduced)
    except Exception:
        print(issues,panel.inner_text()[:460],flush=True)
        page.screenshot(path=output/f'{prefix}-failure.jpg')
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
    fixture=subprocess.check_output(['node','--input-type=module','-e',"""
        import {wonCircuit} from './scripts/audit-star-meetings.mjs';
        import {gate,encodeCircuit} from './src/content/StarCircuit.js';
        import {meetings,streetMatch,combatPreview} from './src/content/StarMeetings.js';
        const s=wonCircuit(),vs=meetings(s,'day');
        console.log(JSON.stringify({gates:vs.map(gate),save:JSON.parse(encodeCircuit(s)),
          answers:vs.map(p=>combatPreview(streetMatch(p.index),0).won?0:1)}));
    """],cwd=Path(__file__).resolve().parents[1])
    report=[]
    with sync_playwright() as pw:
        for w,h,flat in [(320,780,True),(390,820,False),(742,390,False),(1280,790,False)]:
            if options.width and w not in options.width:
                continue
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if flat else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            report.append(exercise(browser,url,options.output,w,h,flat,json.loads(fixture)))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
