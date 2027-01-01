"""Visit a district, the title epilogue and the diagnostic screen with a prepared save."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def tour(browser, url, output, width):
    page=browser.new_page(viewport={'width':width,'height':800},has_touch=width<600,
                          reduced_motion='reduce' if width<600 else 'no-preference')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:400]) if e.type=='error' else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    page.set_default_timeout(120_000)
    deck='three-dragons'
    history=[dict(id=f'city-{n}-{deck}',resultId=f'fixture-{n}',stake=2 if n<6 else 0,winner='player') for n in range(8)]
    history[0]['signature']=1
    save=dict(format='star-circuit',version=1,history=history,spot={'x':6,'z':-12.75},deck=deck,intro=True)
    page.add_init_script("localStorage.setItem('ygo_real_resolution','eco')")
    page.goto(url,wait_until='domcontentloaded')
    page.evaluate("s=>localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(s))",save)
    page.reload(wait_until='domcontentloaded')
    panel=page.locator('#city-modal')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="'+mode+'"]:visible')
        print(width,mode,flush=True)
    def cmd(name):
        node=panel.locator('[data-city="'+name+'"]:visible').first
        node.tap() if width<600 else node.click()
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=output/f'{width}-{name}.jpg',quality=90)
    try:
        page.click('#btn-city')
        view('walk')
        cmd('account')
        cmd('profile')
        cmd('measure')
        view('walk')
        view('profile')
        shot('profile')
        with page.expect_download() as downloaded:
            cmd('report')
        report=json.loads(downloaded.value.path().read_bytes())
        assert report['frame']['elapsedMs']>=6000 and report['geometryBufferBytes']>0
        assert report['max']['triangles']>0 and report['max']['textures']>0
        cmd('walk')
        cmd('glove')
        cmd('workshop')
        assert panel.locator('[data-city^=equip-]:disabled').count()==5
        cmd('equip-three-dragons')
        view('glove')
        assert 'Trinité de saphir' in panel.inner_text()
        shot('glove')
        cmd('walk')
        cmd('map')
        cmd('stations')
        shot('stations')
        cmd('site-summit')
        view('rail')
        shot('train')
        # Reduced motion takes only two seconds. Let the train arrive
        # automatically on mobile and test the skip control on desktop.
        if width>=600:
            cmd('rail-arrive')
        view('site')
        page.wait_for_timeout(2900)
        assert 'ÉPILOGUE' in panel.inner_text().upper()
        shot('tower')
        state=page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
        assert state['finish']==deck and state['spot']=={'x':-95,'z':2.25}
        assert state['history']==history and state['discoveries']==[]
        assert not errors,errors
        return dict(width=width,performance=report,errors=errors,unlockedFinish=True,championTower=True)
    except Exception:
        print(errors,flush=True)
        shot('failure')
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
        result=[]
        for width in options.width or [390,1024]:
            result.append(tour(browser,url,options.output,width))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
        browser.close()
