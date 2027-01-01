"""Resume two real Battle Phases. Check hit targets, score and action visibility across CSS breakpoints."""
import argparse
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


sizes = ('320x760 390x820 510x320 568x320 600x360 601x360 666x375 740x390 760x530 900x732 961x540 1010x768 1051x768 1200x720 1280x790 1440x880 1600x896 1920x1080 2560x1440').split()
checks = """mode=>{
    const missed=[], scores=[];
    function check(element, {hit=false, tall=false, scroll=false}={}){
        if(!element) { missed.push('missing control'); return; }
        const rect=element.getBoundingClientRect();
        const tag=element.id || element.className;
        if(!rect.width || !rect.height || rect.left<-.75 || rect.right>innerWidth+.75 ||
           rect.top<-.75 || (!scroll&&rect.bottom>innerHeight+.75)) {
            missed.push(['box',tag,rect.x,rect.y,rect.width,rect.height]); return;
        }
        if(tall && (rect.height<38 || rect.width<38)) missed.push(['small',tag,rect.width,rect.height]);
        const top=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
        if(hit && !element.contains(top))missed.push(['obscured',tag,top?.id||top?.className]);
    }
    const root=document.querySelector('.venue-board');
    if(!root || document.documentElement.scrollWidth>innerWidth+1)missed.push('horizontal overflow');
    for(const side of ['player','opponent']){
        const score=root.querySelector('.player-score.'+side);
        check(score);
        const lp=root.querySelector('#'+side+'-lp');
        check(lp);
        const before=getComputedStyle(score,'::before');
        if(!before.backgroundImage.includes('webp') || parseFloat(before.width)<26)missed.push(['portrait',side]);
        scores.push(lp.textContent);
    }
    const overview=root.querySelector('.board-overview');
    check(root.querySelector('.duel-turn'));
    check(root.querySelector('#campaign-duel-status'));
    for(const b of root.querySelectorAll('.header-controls button'))if(b.offsetWidth)check(b,{hit:true,tall:true});
    const area=root.querySelector('#parallax-container');
    check(area,{scroll:true});
    const attacker=root.querySelector(mode==='aim'?'.card-zone.attacker-active':'.card-zone.attack-drag-source');
    check(attacker,{hit:true});
    if(mode==='aim'){
        check(root.querySelector('.battle-aim'));
        for(const b of root.querySelectorAll('.battle-aim button'))if(!b.hidden)check(b,{hit:true,tall:true});
        const direct=root.querySelector('#btn-attack-direct:not([hidden])');
        const target=root.querySelector('.battle-aimed');
        check(direct||target,{hit:true});
        if(!root.querySelector('.battle-aim-street:not([hidden])'))missed.push('arena');
    }else{
        const short=overview&&innerHeight<=600&&innerWidth>=510&&innerWidth<=1050;
        for(const name of ['end-turn','native-actions','next-phase']){
            const b=root.querySelector('#btn-'+name);
            if(!b.offsetWidth && name==='native-actions')continue;
            const onScreen=b.getBoundingClientRect().bottom<=innerHeight+.5;
            check(b,{hit:short||onScreen,tall:true,scroll:!short});
            if(b.scrollWidth>b.clientWidth+2 || b.scrollHeight>b.clientHeight+2)missed.push(['overflow',name]);
        }
    }
    return {missed,scores,overview:!!overview,site:area.dataset.campaignSite,
        direct:!!root.querySelector('#btn-attack-direct:not([hidden])')};
}"""


def exercise(browser, url, output, viewports, sample, gl):
    page=browser.new_page(viewport=dict(width=1280,height=800),locale='fr-FR',reduced_motion='reduce')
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
    page.locator('#btn-resume-duel').click()
    page.wait_for_selector('.card-zone.attack-drag-source')
    if gl:
        page.wait_for_function("document.querySelector('#parallax-container').style.getPropertyValue('--duel-venue').includes('blob:')")
    saved=page.evaluate('localStorage.ygo_active_duel_v1')
    report=[]
    for mode in ['idle','aim']:
        if mode=='aim':
            page.locator('.card-zone.attack-drag-source').first.click()
            page.wait_for_selector('.battle-aim:visible')
        for s in viewports:
            width,height=map(int,s.split('x'))
            page.set_viewport_size(dict(width=width,height=height))
            page.evaluate('window.scrollTo(0,0)')
            page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))))')
            page.evaluate('document.fonts.ready')
            o=page.evaluate(checks,mode)
            tag=f"{sample['scene']}-{s}-{mode}"
            print(tag,o['missed'] or 'OK',flush=True)
            page.screenshot(path=output/(tag+'.jpg'),quality=92)
            assert o['site']==sample['scene']
            assert o['direct']==(mode=='aim' and sample['scene']=='airship')
            assert not issues,issues
            if report:
                assert o['scores']==report[0]['scores']
            report.append(dict(size=s,mode=mode,**o))
    assert saved and page.evaluate('localStorage.ygo_active_duel_v1')==saved
    page.close()
    return report


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--webgl',action='store_true')
    args.add_argument('--size',choices=sizes,action='append')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    samples=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('arena-fixtures.mjs'))]))
    report=[]
    with sync_playwright() as pw:
        flags=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if options.webgl else ['--disable-webgl']
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox',*flags])
        for sample in samples[:2]:
            report.extend(exercise(browser,url,options.output,options.size or sizes,sample,options.webgl))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
        browser.close()
    assert not any(case['missed'] for case in report)
