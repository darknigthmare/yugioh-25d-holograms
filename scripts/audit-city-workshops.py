"""Play the Club's combinations and response windows using real card presses."""
import argparse
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

# Board coordinates are controller-location-sequence. They never inject a
# native reply, modify a position, or mark a lesson as complete.
links = [
    'arrival 0-8-0', 'declaration 0-8-0', 'damage pass 0-2-0', 'continuous 0-8-0 1-8-0',
    'negate 0-4-0 pass', 'priority 0-2-0 pass 0-2-0 0-4-0', 'reverse 0-8-1 0-8-0 1-4-1',
    'next-chain 0-2-0 0-2-0', 'destruction 0-8-5', 'banish 0-4-0',
    'roses 0-2-0 0-4-0 0-16-1', 'cover 0-2-0 0-8-5 0-1-0', 'my-turn 0-2-0 0-2-0 0-1-1',
    'their-turn pass 0-1-0', 'priority-groups 0-4-0 pass',
    'five-links 0-2-0 0-8-5 0-2-0 0-1-1 0-1-1'
]


def exercise(browser, url, output, width, height, flat, rows):
    key = ('flat-' if flat else '') + str(width)
    mobile = width < 800
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile, is_mobile=mobile,
                            reduced_motion='reduce' if mobile else 'no-preference')
    if flat and browser.browser_type.name=='webkit':
        page.add_init_script("""{
            const get=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(type,...args) {
                return type.includes('webgl') ? null : get.call(this,type,...args);
            };
        }""")
    page.set_default_timeout(120_000)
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
    table = panel.locator('.bench-play')
    status = table.locator('.bench-status p')
    summary = dict(size=[width,height],flat=flat,lessons=[],moves=0)
    def enter():
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        view('map' if flat else 'walk')
        if not flat:
            hit('map')
            view('map')
            hit('by-foot')
        hit('school-classic')
        view('school')
        hit('combos')
        view('combos')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="'+mode+'"]:visible canvas')
    def hit(name):
        b=panel.locator('[data-city="'+name+'"]:visible').last
        b.tap() if mobile else b.click()
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def phase(name=None):
        page.wait_for_selector('.bench-play[data-phase],.bench-play [role=alert]')
        assert not table.locator('[role=alert]').count(), table.inner_text()
        assert table.get_attribute('data-flat')==str(flat).lower()
        if name:
            assert table.get_attribute('data-phase')==name,table.inner_text()
        assert table.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        assert table.locator('.bench-scroll').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        assert table.locator('.bench-actions').evaluate("""el=>{
            const r=el.getBoundingClientRect();
            return r.top>0 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1 &&
              [...el.children].every(c=>c.getBoundingClientRect().right<=r.right+1);
        }""")
    def shot(name):
        page.wait_for_function('()=>[...document.querySelectorAll(".bench-play img")].every(i=>i.naturalWidth)')
        if mobile and not flat:
            page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))))")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        page.screenshot(path=output/f'{key}-{name}.jpg',quality=92)
        print(key, name, flush=True)
    def pick(k):
        assert table.locator('[data-city="pick-'+k+'"]').is_enabled(), (k,table.inner_text())
        hit('pick-'+k)
        phase()
    def chains():
        hit('chain-court-classic')
        view('chains')
        assert panel.locator('[data-city^=chain-play-]').count()==8
        hit('chain-play-arrival')
        phase('response')
        if mobile and not flat:
            # A static WebKit compositor can display the penultimate frame.
            # The loaded print gets two draws, then the street goes idle again.
            summary['printFrames']=panel.locator('canvas').evaluate("""async canvas=>{
                const next=()=>new Promise(done=>requestAnimationFrame(done));
                const gl=canvas.getContext('webgl2'),clear=gl.clear;
                let drew=false;
                const draws=[];
                gl.clear=function(...args){drew=true;return clear.apply(this,args);};
                try {
                    for(let i=0;i<60;i++){
                        drew=false;await next();
                        if(!drew)break;
                    }
                    canvas.dispatchEvent(new Event('bench-ready'));
                    for(let i=0;i<4;i++){drew=false;await next();draws.push(drew);}
                    return draws;
                } finally {delete gl.clear;}
            }""")
            assert summary['printFrames']==[True,True,False,False],summary
        hit('link-pick-pass')
        phase('blocked')
        assert not read().get('chains')
        hit('link-undo')
        phase('response')
        hit('link-tip')
        assert 'ATK' in table.locator('.chain-note').inner_text()
        hit('link-reset')
        phase('response')
        page.keyboard.press('Escape')
        view('chains')
        won=[]
        for i in (range(len(links)) if flat or width==390 else [0,2,8,10,15]):
            if i==8:
                hit('chain-court-extra')
                panel.locator('[data-city=chain-play-destruction]').wait_for()
                assert panel.locator('[data-city^=chain-play-]').count()==8
            name,*presses=links[i].split()
            hit('chain-play-'+name)
            phase()
            if i in (0,8):
                shot(name)
            for step,k in enumerate(presses):
                hit('link-pick-'+k)
                phase()
                if i==15 and step==1:
                    shot('links-order')
            phase('won')
            if i==10:
                table.locator('.drill-info summary').first.click()
                hit('link-zoom-71645243')
                assert 'Plante' in table.locator('.chain-note').inner_text()
                shot('tokens')
            if i==15:
                assert table.locator('.chain-track button').count()==5
                hit('link-read-4')
                assert 'Effet annulé' in table.locator('.chain-note').inner_text()
                shot('five-links')
            won.append(name)
            state=read()
            assert state['chains']==won and state['workshops']==summary['lessons']
            assert not state['history'] and not state.get('practice')
            hit('link-list')
            view('chains')
        summary['chains']=won
        enter()
        assert read()['chains']==won
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.evaluate("""d=>{
          localStorage.setItem('ygo_star_circuit_v1', JSON.stringify(d));
          localStorage.setItem('ygo_real_resolution','eco');
        }""",dict(format='star-circuit',version=1,history=[],spot=dict(x=-33,z=27.08),
                   deck='tribute-investment',intro=True))
        enter()
        assert panel.locator('[data-city^=combo-]').count()==6
        hit('combo-three-dragons-1')
        phase('command')
        assert table.locator('[data-city="pick-2-0"],[data-city="pick-2-2"]').count()==2
        hit('pick-16-0')
        assert 'Polymérisation' in status.inner_text()
        hit('bench-tip')
        assert 'Monster Reborn' in status.inner_text()
        shot('indice')
        pick('2-3')
        pick('16-1')
        pick('zone-4')
        phase('blocked')
        assert not read().get('workshops')
        hit('bench-undo')
        phase('zone')
        hit('bench-undo')
        phase('card')
        pick('16-0')
        pick('zone-4')
        phase('command')
        hit('bench-reset')
        phase('command')
        assert not table.locator('[data-city="bench-undo"]').count()
        page.keyboard.press('Escape')
        view('combos')
        summary.update(blocked=True,undo=2,restart=True)
        for i in (range(12) if flat or width==390 else [0,2,4,6,8,10]):
            if i==6:
                hit('other-combos')
                panel.locator('[data-city="combo-synchronization-1"]').wait_for()
                view('combos')
            lesson=rows[i]
            hit('combo-'+lesson['id'])
            phase('command')
            if i==0:
                shot('depart')
            if i==4:
                shot('fusion')
            for n,k in enumerate(lesson['keys']):
                if i==0 and n==5:
                    assert table.locator('[data-city=pick-ok]').is_disabled()
                    pick('4-0')
                    assert not table.locator('[aria-pressed=true]').count()
                    pick('4-0')
                    assert table.locator('[aria-pressed=true]').count()==1
                if k=='yes':
                    phase('trigger')
                    shot('effet')
                if i==2 and k=='ok':
                    shot('rituel')
                pick(k)
                summary['moves']+=1
                if i==10 and k=='4-4':
                    phase('zone')
                    assert table.locator('.bench-zone').count()==2
                    shot('lien')
            phase('won')
            if i in (4,8):
                if i==8:
                    assert '2 Matériels' in table.locator('.bench-extra').inner_text()
                shot('victoire-'+str(i))
            summary['lessons'].append(lesson['id'])
            state=read()
            assert state['workshops']==summary['lessons'],state
            assert not state['history'] and not state.get('practice')
            assert state.get('finish','classic')=='classic'
            if i==0:
                hit('bench-reset')
                phase('command')
                for k in lesson['keys']:
                    pick(k)
                phase('won')
                assert read()['workshops']==summary['lessons']
                summary['duplicate']=True
            hit('combos')
            view('combos')
        before=read()
        enter()
        assert read()['workshops']==before['workshops']
        assert ('6/6' if len(summary['lessons'])==12 else '3/6') in panel.inner_text()
        summary['resume']=True
        chains()
        assert not issues, issues
        return summary
    except Exception:
        print(key, issues, panel.inner_text()[:1000], flush=True)
        page.screenshot(path=output/f'{key}-failure.jpg')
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
    rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
        import {gestures} from './scripts/audit-star-workshops.mjs';
        import {workshops} from './src/content/StarWorkshops.js';
        console.log(JSON.stringify(workshops.map((w,i)=>({id:w.id,keys:gestures[i]}))));
    """],cwd=Path(__file__).resolve().parents[1]))
    with sync_playwright() as pw:
        result=[]
        for width,height,flat in [(320,640,True),(390,844,False),(740,380,False),(1280,800,False)]:
            if options.width and width not in options.width:
                continue
            if options.engine=='webkit':
                browser=pw.webkit.launch(executable_path=options.executable,headless=True)
            else:
                browser=pw.chromium.launch(executable_path=options.executable or '/usr/bin/chromium',headless=True,
                    args=['--no-sandbox']+(['--disable-webgl'] if flat else
                          ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            result.append(exercise(browser,url,options.output,width,height,flat,rows))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
            browser.close()
