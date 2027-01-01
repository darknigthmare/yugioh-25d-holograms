"""Cross the strait in both directions. Only the two pre-existing Duel victories are fixtures."""
import argparse
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def trial(browser,url,output,width,choice,flat,progress):
    label=('plan' if flat else str(width))+'-'+choice
    mobile=width<=800
    page=browser.new_page(viewport=dict(width=width,height=820 if mobile else 800),
                          has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(85_000)
    issues=[]
    def route(request):
        if request.request.url.startswith(url):
            request.continue_()
        else:
            issues.append(request.request.url)
            request.abort()
    page.route('**/*',route)
    page.on('pageerror',lambda e:issues.append(str(e)))
    page.on('response',lambda r:issues.append(r.url) if r.status>=400 else None)
    page.on('console',lambda e:issues.append(e.text[:360]) if e.type=='error'
            and not(flat and 'webgl' in e.text.lower()) else None)
    def click(selector):
        b=page.locator(selector+':visible').last
        b.tap() if mobile else b.click()
    def state(key='star_circuit'):
        return page.evaluate('k=>JSON.parse(localStorage.getItem("ygo_"+k+"_v1"))',key)
    def city(action):
        click('#city-modal [data-city="'+action+'"]')
    def story(action):
        click('#story-modal [data-do="'+action+'"]')
    def view(mode,world='city'):
        page.wait_for_selector('#'+world+'-modal[data-view="'+mode+'"]:visible')
    def text():
        return page.locator('#story-modal .voyage-talk').inner_text()
    def evidence(name):
        page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        assert page.evaluate("""()=>[...document.querySelectorAll(
            '#city-modal .bay-scene,#story-modal .voyage-talk,.bay-ticket')].every(x=>
            !x.offsetWidth||x.scrollWidth<=x.clientWidth+2)""")
        page.screenshot(path=output/f'{label}-{name}.jpg',quality=92)
        print(label,name,flush=True)
    def pier():
        click('#btn-city')
        if not flat:
            view('walk')
            city('map')
        view('map')
        city('dock-lanterns')
        view('dock')
    def to_island():
        city('islands')
        if not flat and not mobile:
            view('strait')
            city('skip-voyage')
        view('landing','story')
    def to_city():
        story('city')
        if not flat and not mobile:
            view('strait','story')
            story('next')
        view('landing')
    history=[dict(id='city-8-tribute-investment',stake=0,winner='player',resultId='west-berth')]
    ledger=dict(format='star-circuit',version=1,history=history,spot=dict(x=-60,z=50.74),
                deck='tribute-investment',intro=True,discoveries=['harbour'])
    voyage=dict(version=1,spot=dict(x=0,z=10.4),intro=True,found=[],ending=None)
    def load():
        page.reload(wait_until='domcontentloaded')
        page.wait_for_selector('#btn-city:visible')
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.evaluate("""([ledger,voyage])=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(ledger));
          localStorage.setItem('ygo_beacons_v1',JSON.stringify(voyage));
          localStorage.setItem('ygo_real_resolution','eco');
        }""",[ledger,voyage])
        if flat and choice=='amber':
            load()
            pier()
            city('ticket-take')
            to_island()
            story('ticket-go')
            view('talk','story')
            story('ticket-show')
            assert 'première lentille' in text() and 'signal-amber' not in page.locator('.voyage-talk').inner_html()
            assert state()['passage']=='ticket'
        page.evaluate('d=>localStorage.setItem("ygo_solo_campaign_v1",JSON.stringify(d))',progress)
        load()
        pier()
        if 'passage' not in state():
            city('ticket-take')
        assert state()['passage']=='ticket'
        assert state()['history']==history
        evidence('billet')
        to_island()
        assert 'manifeste' in text()
        evidence('quais')
        story('ticket-go')
        view('talk','story')
        assert state('beacons')['found']==['memory-0']
        story('ticket-go')
        view('talk','story')
        story('ticket-show')
        assert 'ambre' in text() and 'vagues' in text()
        evidence('choix')
        story('signal-'+choice)
        assert state()['passage']==choice
        assert state('solo_campaign')==progress
        story('ticket-pier')
        view('talk','story')
        assert 'seconde empreinte' in text()
        evidence('retour')
        to_city()
        city('ticket-land')
        view('dock')
        assert state()['spot']==dict(x=-60,z=50.74)
        city('ticket-return')
        end='lamp' if choice=='amber' else 'lanterns'
        assert state()['passage']==end
        assert state()['history']==history
        page.locator('[data-city=back-pier]:visible').wait_for()
        evidence('poincon')
        if not (flat or mobile):
            page.wait_for_timeout(6750)
            evidence('canal')
        page.keyboard.press('Escape')
        city('ticket-replay')
        city('back-pier')
        city('walk')
        view('map' if flat else 'walk')
        load()
        pier()
        assert state()['passage']==end and state()['history']==history
        to_island()
        assert ('fanaux' if choice=='amber' else 'balises') in text()
        evidence('epilogue')
        story('ashore')
        story('act')
        view('talk','story')
        to_city()
        assert state()['passage']==end and state()['history']==history
        assert state('solo_campaign')==progress and state('beacons')['found']==['memory-0']
        assert not issues, issues
        return dict(width=width,flat=flat,branch=choice,phase=end,replay=True,resume=True,
                    independentLedgers=True,visits=4,blockedBeforeVictory=flat and choice=='amber')
    except Exception:
        print(issues,page.locator('#city-modal').inner_text()[:420],text()[:420],flush=True)
        page.screenshot(path=output/f'{label}-failure.jpg')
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
    progress=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
        import {createCampaignProgress} from './src/content/SoloCampaign.js';
        const p=createCampaignProgress();
        p.missions['first-formation']={attempts:1,wins:1,bestMedal:1,bestTurnCount:6,bestPlayerLP:4000};
        console.log(JSON.stringify(p));
    """],cwd=Path(__file__).resolve().parents[1]))
    report=[]
    with sync_playwright() as pw:
        for width,flat in [(320,True),(390,False),(1280,False)]:
            if options.width and width not in options.width:
                continue
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if flat else
                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            for choice in ['amber','tide']:
                report.append(trial(browser,url,options.output,width,choice,flat,progress))
                (options.output/'report.json').write_text(json.dumps(report,indent=2))
            browser.close()
