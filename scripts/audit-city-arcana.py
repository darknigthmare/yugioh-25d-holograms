"""Exercise the shipped city, Gazer, seven trials and a native Shadow Duel."""
import argparse,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser,url,out,width,completed=None):
    flat=width==320
    page=browser.new_page(viewport=dict(width=width,height=820 if width<600 else 790),
                          reduced_motion='reduce',has_touch=width<600)
    page.set_default_timeout(120_000)
    issues=[]
    page.on('pageerror',lambda e:issues.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    city=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',discoveries=[],spot=dict(x=0,z=10),history=[])
    root=page.locator('#city-modal')
    def mode(name):
        page.locator('#city-modal[data-view="'+name+'"]:visible').wait_for()
        print(width,name,flush=True)
    def cmd(name):
        control=root.locator('[data-city="'+name+'"]:visible').last
        control.tap() if width<600 else control.click()
    def progress():return page.evaluate('JSON.parse(localStorage.ygo_shadow_trials_v1).progress')
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=out/f'{width}-{name}.jpg',quality=88)
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.evaluate("""s=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s));
          localStorage.setItem('ygo_city_quality','eco');localStorage.setItem('ygo_real_resolution','eco');
        }""",city)
        if completed:page.evaluate('s=>localStorage.setItem("ygo_shadow_trials_v1",s)',completed)
        page.reload(wait_until='domcontentloaded');page.locator('#btn-city').click()
        if not flat:mode('walk');cmd('map')
        mode('map');cmd('gazer');mode('gazer')
        cmd('gazer-toggle');cmd('gazer-scan')
        assert '3000 / 2500' in root.inner_text()
        for expected in ['2500 / 2100','2400 / 2000']:
            cmd('gazer-next');cmd('gazer-scan');assert expected in root.inner_text()
        shot('gazer-on');cmd('gazer-toggle');assert root.locator('.gazer-statistics').count()==0
        shot('gazer-off');cmd('map');cmd('shadow');mode('shadow');shot('shadow-entry')
        if flat:
            def route(item):cmd('shadow-map');cmd('shadow-route-'+item)
            route('ring');cmd('shadow-interact')
            for _ in range(3):cmd('shadow-power');cmd('shadow-choice-0')
            assert progress()['failures']==1 and progress()['focus']==3
            orders=[('ring',[1,2,0]),('key',[2,1]),('scale',[1,1]),('necklace',[2,0,1]),('eye',[0,2]),('rod',[1,2,0]),('puzzle',[1])]
            for number,(item,choices) in enumerate(orders,1):
                route(item);cmd('shadow-interact')
                for choice in choices:cmd('shadow-power');cmd('shadow-choice-'+str(choice))
                assert len(progress()['solved'])==number,(item,progress())
                shot(item)
            assert len(progress()['solved'])==7 and 'puzzle' in progress()['solved']
        else:
            assert completed and len(progress()['solved'])==7
            cmd('shadow-inventory');assert root.locator('.shadow-inventory button:enabled').count()==7
            cmd('shadow-equip-eye');cmd('shadow-close');shot('shadow-equipped')
            page.keyboard.press('v');shot('shadow-subjective');page.keyboard.press('v')
        saved=page.evaluate('localStorage.ygo_shadow_trials_v1')
        cmd('shadow-duel');mode('prepare');cmd('talk');mode('shadow')
        cmd('shadow-duel');mode('prepare');page.keyboard.press('Escape');mode('shadow')
        cmd('shadow-duel');mode('prepare')
        assert root.locator('[name=city-deck]').count()==6
        assert root.locator('[name=stake]').count()==0
        root.locator('[name=city-deck][value=rank-four]').check();cmd('duel')
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        assert 'Jeux des Ombres' in page.locator('#campaign-duel-status').inner_text()
        page.locator('#btn-settings').click()
        styles=page.locator('#select-life-display option').evaluate_all('nodes=>nodes.map(n=>n.value)')
        assert len(styles)==6
        for style in styles:
            page.locator('#select-life-display').select_option(style)
            assert page.locator('.app-container').get_attribute('data-duel-display')==style
        assert page.locator('#select-life-display option[value=dm-tv]').count()==1
        page.locator('#select-life-display').select_option('dm-tv')
        page.locator('#life-display-preview .lp-display-wrapper').screenshot(path=out/f'{width}-lp-reference.png')
        page.locator('#toggle-duel-gazer').check()
        page.locator('#btn-close-settings').click()
        if not flat:page.locator('.duel-gazer-hud:visible').wait_for()
        assert page.locator('#player-lp').inner_text()=='8000'
        assert page.locator('.app-container').get_attribute('data-duel-display')=='dm-tv'
        shot('native-shadow')
        page.locator('#btn-settings').click();page.locator('#btn-suspend-duel:not([disabled])').wait_for(state='visible')
        page.locator('#btn-suspend-duel').click();page.locator('#btn-resume-duel:visible').wait_for()
        page.reload(wait_until='domcontentloaded');page.locator('#btn-resume-duel').click()
        page.locator('#player-hand .card-entity:visible').first.wait_for()
        assert page.locator('.app-container').get_attribute('data-duel-display')=='dm-tv'
        assert page.evaluate('localStorage.ygo_duel_gazer_v1')=='on'
        assert page.evaluate('localStorage.ygo_shadow_trials_v1')==saved
        state=page.evaluate('JSON.parse(localStorage.ygo_star_circuit_v1)')
        assert state['deck']==city['deck'] and not state['history']
        assert not issues,issues
        return dict(width=width,flat=flat,publicScans=3,trials=7,wrongChoices=3 if flat else 0,
                    nativeShadow=True,prepareCancel=['button','escape'],styles=len(styles),resumed=True,issues=issues),saved
    except Exception:
        page.screenshot(path=out/f'{width}-failure.jpg',quality=85)
        print(issues[:6],flush=True);raise
    finally:page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295/')
    parser.add_argument('--output',type=Path,required=True);parser.add_argument('--width',type=int,action='append')
    parser.add_argument('--completed',type=Path)
    args=parser.parse_args();url=args.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    args.output.mkdir(parents=True,exist_ok=True);report=[]
    completed=args.completed.read_text() if args.completed else None
    with sync_playwright() as pw:
        for width in args.width or [320,390,1280]:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']+(
              ['--disable-webgl'] if width==320 else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            row,completed=run(browser,url,args.output,width,completed);report.append(row)
            (args.output/'report.json').write_text(json.dumps(report,indent=2));(args.output/'completed.json').write_text(completed)
            print(row,flush=True);browser.close()
