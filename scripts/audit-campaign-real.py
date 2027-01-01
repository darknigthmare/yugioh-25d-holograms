"""Resume two campaign Battle Phases. Exercise the live CSS3D hand, slots and controls."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


sizes = ('320x568 390x820 480x320 510x320 568x320 600x360 601x360 666x375 '
         '742x390 844x390 900x732 961x540 1010x768 1051x768 1280x720 1600x896').split()
presets = ('player', 'diagonal-left', 'diagonal-right', 'console', 'overview')
checks = """({mode,preset})=>{
    const missed=[], root=document.querySelector('.app-container.venue-board.real-duel-view-active');
    const field=root.querySelector('#parallax-container[data-duel-view=real]');
    const camera=field.querySelector('.real-duel-camera-controls');
    const scene=field.querySelector('[data-real-duel-scene3d=true]');
    const frame=field.getBoundingClientRect();
    const top=camera.getBoundingClientRect().bottom;
    const label=el=>el.id||el.dataset.cameraPreset||el.className;
    function check(el,{hit=false,tall=false,board=false}={}){
        if(!el){missed.push('absent');return;}
        const r=el.getBoundingClientRect();
        const pos=[r.x,r.y,r.width,r.height].map(Math.round);
        if(!r.width||!r.height||r.left<-.75||r.top<-.75||r.right>innerWidth+.75||r.bottom>innerHeight+.75)
            missed.push(['viewport',label(el),pos]);
        if(board&&(r.left<frame.left-1||r.right>frame.right+1||r.top<top-1||r.bottom>frame.bottom+1))
            missed.push(['board',label(el),pos]);
        if(tall&&(r.height<38||r.width<38))missed.push(['size',label(el),pos]);
        if(tall&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2))
            missed.push(['text',label(el),pos]);
        if(hit){
            const target=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            if(!el.contains(target))missed.push(['obscured',label(el),target&&label(target)]);
        }
    }
    if(document.documentElement.scrollWidth>innerWidth+1)missed.push('horizontal overflow');
    if(scene.dataset.cameraPreset!==preset||camera.dataset.cameraPreset!==preset||
       !camera.querySelector('[data-camera-preset="'+preset+'"][aria-pressed=true]'))missed.push('angle');
    if(!camera.querySelector('[data-campaign-models]'))missed.push('cast switch');
    check(field);
    check(camera);
    check(root.querySelector('#campaign-duel-status'));
    check(root.querySelector('.duel-turn'));
    const scores=['player','opponent'].map(side=>{
        const el=root.querySelector('#'+side+'-lp');
        check(el);
        return el.textContent;
    });
    const zones=field.querySelectorAll('.card-zone,.deck-zone,.graveyard-zone,.banished-zone,.extra-deck-zone');
    const hand=field.querySelectorAll('.hand-card-wrapper');
    if(zones.length!==32||!hand.length)missed.push(['board contents',zones.length,hand.length]);
    for(const el of [...zones,...hand])check(el,{hit:true,board:true});
    let controls='.real-duel-camera-controls button,';
    const prompt=mode==='effect'||mode==='placement';
    if(!prompt)controls+='.header-controls button,';
    controls+=mode==='effect'?'#board-decision-prompt button':
        mode==='placement'?'#action-modal button':
        mode==='aim'?'.battle-aim button':'.command-actions button,.turn-command button';
    for(const button of root.querySelectorAll(controls))if(button.offsetWidth)check(button,{hit:true,tall:true});
    if(!prompt)check(root.querySelector(mode==='aim'?'.card-zone.attacker-active':'.card-zone.attack-drag-source'),{hit:true,board:true});
    if(mode==='aim'){
        check(root.querySelector('.battle-aimed'),{hit:true});
        check(root.querySelector('.battle-aim-street:not([hidden])'),{hit:true,tall:true});
    }else if(prompt){
        const cancel=mode==='effect'?'.board-decision-cancel':'#btn-action-cancel';
        check(root.querySelector(cancel),{hit:true,tall:true});
    }else{
        check(root.querySelector('#btn-end-turn'),{hit:true,tall:true});
        check(root.querySelector('#btn-next-phase'),{hit:true,tall:true});
        for(const button of root.querySelectorAll('.phase-indicator-box button'))check(button,{hit:true});
    }
    return {missed,scores,site:field.dataset.campaignSite,zones:zones.length,cards:hand.length,
      direct:!!root.querySelector('#btn-attack-direct:not([hidden])')};
}"""


def exercise(browser, url, output, sample, viewports, capture):
    webkit=browser.browser_type.name=='webkit'
    page=browser.new_page(viewport=dict(width=1280,height=800),locale='fr-FR',
                          reduced_motion='reduce',has_touch=True,is_mobile=webkit)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    page.set_default_timeout(120_000)
    issues=[]
    page.on('pageerror',lambda e:issues.append(str(e)))
    page.on('response',lambda r:issues.append(r.url) if r.status>=400 else None)
    page.goto(url,wait_until='domcontentloaded')
    page.evaluate("""({city,duel})=>{
      localStorage.setItem('ygo_star_circuit_v1',city);
      localStorage.setItem('ygo_active_duel_v1',duel);
      localStorage.setItem('ygo_city_quality','eco');
      localStorage.setItem('ygo_real_resolution','eco');
    }""",sample)
    page.reload(wait_until='domcontentloaded')
    page.locator('#btn-resume-duel').tap()
    page.wait_for_selector('.card-zone.attack-drag-source')
    # WebKit's Page.snapshotRect flattens matrix3d to an affine transform.
    # Read a composited frame for the live board and its projected hand.
    frames={}
    if webkit:
        page.screencast.start(on_frame=lambda frame:frames.update(frame),quality=92,size=dict(width=1640,height=1024))
    saved=page.evaluate('localStorage.ygo_active_duel_v1')
    report=[]
    for view in ('arena','real'):
        page.locator('#btn-toggle-view').tap()
        page.locator('#parallax-container[data-duel-view='+view+']').wait_for()
    page.locator('[data-real-duel-scene3d=true][data-webgl-available=true]').wait_for()
    page.locator('[data-campaign-models]:enabled').wait_for()
    page.locator('[data-camera-preset=player].real-duel-camera-button').focus()
    for key,preset in [('ArrowLeft','overview'),('Home','player'),('ArrowRight','diagonal-left'),('End','overview')]:
        page.keyboard.press(key)
        assert page.evaluate('document.activeElement.dataset.cameraPreset')==preset
    page.keyboard.press('Alt+1')
    modes=['idle','aim','effect']
    if sample['scene']=='airship':
        modes.append('placement')
    for mode in modes:
        page.keyboard.press('Alt+1')
        if mode=='aim':
            page.locator('.card-zone.attack-drag-source').first.tap()
            page.wait_for_selector('.battle-aim:visible')
        elif mode=='effect':
            page.locator('.battle-aim-cancel').tap()
            page.locator('.battle-aim').wait_for(state='hidden')
            page.locator('#btn-native-actions').tap()
            page.locator('.board-decision-cancel').wait_for()
        elif mode=='placement':
            # The airship checkpoint still has a legal Normal Summon.
            page.locator('#btn-next-phase').tap()
            page.locator('#phase-main2.active').wait_for()
            page.locator('.hand-drag-source').first.tap()
            page.locator('.player-m-zone.active-zone:empty').first.tap()
            page.locator('#btn-action-cancel').wait_for()
        angles=presets if mode in ('idle','aim') else presets[:1]
        for size in viewports:
            width,height=map(int,size.split('x'))
            page.set_viewport_size(dict(width=width,height=height))
            page.evaluate('window.scrollTo(0,0)')
            page.evaluate('document.fonts.ready')
            for index,preset in enumerate(angles,1):
                if mode=='idle':
                    page.locator('.real-duel-camera-button[data-camera-preset='+preset+']').tap()
                elif mode=='aim':
                    page.keyboard.press('Alt+'+str(index))
                page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
                result=page.evaluate(checks,dict(mode=mode,preset=preset))
                tag=f"{sample['scene']}-{size}-{mode}-{preset}"
                if result['missed'] or capture=='all' or (capture=='player' and index==1):
                    path=output/(tag+'.jpg')
                    if webkit:
                        page.wait_for_timeout(175)
                        path.write_bytes(frames['data'])
                    else:
                        page.screenshot(path=path,quality=88)
                if result['missed']:
                    print(tag,result['missed'],flush=True)
                assert result['site']==sample['scene']
                assert result['direct']==(mode=='aim' and sample['scene']=='airship')
                assert not issues,issues
                if report:
                    assert (result['scores'],result['cards'])==(report[0]['scores'],report[0]['cards'])
                report.append(dict(size=size,mode=mode,preset=preset,**result))
            print(sample['scene'],mode,size,'·',len(angles),flush=True)
        if mode=='effect':
            page.locator('.board-decision-cancel').tap()
            page.locator('#board-decision-prompt').wait_for(state='hidden')
            assert saved and page.evaluate('localStorage.ygo_active_duel_v1')==saved
        elif mode=='placement':
            page.locator('#btn-action-cancel').tap()
            page.locator('#action-modal').wait_for(state='hidden')
    page.close()
    return report


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--capture',choices=('failures','player','all'),default='failures')
    args.add_argument('--size',choices=sizes,action='append')
    args.add_argument('--webkit',metavar='EXECUTABLE',help='Use WebKit WPE and capture composited frames')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    samples=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('arena-fixtures.mjs'))]))
    report=[]
    with sync_playwright() as pw:
        flags=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        if options.webkit:
            browser=pw.webkit.launch(executable_path=options.webkit,headless=True,env={**os.environ,'LIBGL_ALWAYS_SOFTWARE':'1'})
        else:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox',*flags])
        for sample in samples[:2]:
            report.extend(exercise(browser,url,options.output,sample,options.size or sizes,options.capture))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
        browser.close()
    assert not any(case['missed'] for case in report)
