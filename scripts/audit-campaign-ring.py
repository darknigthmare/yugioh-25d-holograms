"""Resume a native Battle Phase, aim on location, declare and replay.
Every action after resuming uses the public UI of the game.
"""
import argparse
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, height, touch, flat, sample):
    tag=str(width)
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,
                       reduced_motion='reduce' if touch else 'no-preference',locale='fr-FR')
    p.set_default_timeout(85_000)
    if flat:
        p.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(name,...args) {
              return name.startsWith('webgl') ? null : context.call(this,name,...args);
            };""")
    issues=[]
    p.on('pageerror',lambda e: issues.append(str(e)))
    p.on('console',lambda e: issues.append(e.text[:400]) if e.type=='error' else None)
    p.on('response',lambda r: issues.append(r.url) if r.status>=400 else None)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    panel=p.locator('.ring-view')
    bar=p.locator('.battle-aim')
    def tap(sel):
        node=p.locator(sel+':visible').first
        node.tap() if touch else node.click()
    def cmd(id):
        tap('[data-ring="'+id+'"]')
    def read():
        return p.evaluate('localStorage.ygo_active_duel_v1')
    def shot(name):
        p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
        assert not issues,issues
        if panel.is_visible():
            missed=panel.locator('button:visible').evaluate_all("""all=>all.filter(b=>{
                const r=b.getBoundingClientRect();
                const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                return !(top&&b.contains(top))||r.left<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6
                    ||r.width<38||r.height<38||r.top<0;
            }).map(b=>b.outerHTML.slice(0,120))""")
            assert not missed,missed
            assert panel.evaluate('d=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1')
        p.screenshot(path=output/f'{tag}-{name}.jpg',quality=93)
        print(tag,name,flush=True)
    def enter(replay=False):
        panel.wait_for()
        assert panel.get_attribute('data-mode')==('replay' if replay else 'target')
        p.wait_for_function("""() => {
           const n=document.querySelector('.ring-window small');
           return n && (!n.textContent || n.textContent.includes('indisponible'));
        }""")
        assert panel.locator('.ring-print').is_visible()==flat
        if not flat:
            assert panel.locator('canvas').is_visible()
        assert panel.locator('[data-ring=declare]').is_visible()!=replay
        assert read()==saved
    try:
        p.goto(url,wait_until='domcontentloaded')
        p.evaluate("""({city,duel})=>{
          localStorage.setItem('ygo_star_circuit_v1',city);
          localStorage.setItem('ygo_active_duel_v1',duel);
          localStorage.setItem('ygo_city_quality','eco');
          localStorage.setItem('ygo_real_resolution','eco');
        }""",sample)
        p.reload(wait_until='domcontentloaded')
        tap('#btn-resume-duel')
        p.wait_for_selector('.card-zone.attack-drag-source')
        assert p.locator('#parallax-container').get_attribute('data-campaign-site')==sample['scene']
        tap('.card-zone.attack-drag-source')
        bar.wait_for()
        saved=read()
        assert saved
        shot('plateau')
        tap('.battle-aim-street')
        enter()
        shot('duel')
        if not panel.locator('[data-ring=next]').is_hidden():
            first=panel.locator('.ring-count').inner_text()
            cmd('next') if touch else p.keyboard.press('ArrowRight')
            assert first!=panel.locator('.ring-count').inner_text()
            cmd('prev')
            assert first==panel.locator('.ring-count').inner_text()
        cmd('close') if touch else p.keyboard.press('Escape')
        assert not panel.is_visible() and bar.is_visible() and read()==saved
        tap('.battle-aim-street')
        panel.wait_for()
        cmd('declare')
        panel.wait_for(state='hidden')
        bar.wait_for(state='hidden')
        p.wait_for_function('before=>localStorage.ygo_active_duel_v1!==before',arg=saved)
        saved=read()
        tap('#btn-duel-recap')
        p.locator('#duel-recap button[data-filter=battle]').click()
        if not sample['impact']:
            # A real response destroys the attacker before calculation.
            # A missing play button is the required outcome in this case.
            interrupted=p.get_by_text('Attaque interrompue',exact=True).first
            interrupted.wait_for()
            interrupted.scroll_into_view_if_needed()
            assert not p.locator('.duel-recap-play').count()
            shot('interruption')
            tap('.duel-recap-close')
            p.reload(wait_until='domcontentloaded')
            tap('#btn-resume-duel')
            tap('#btn-duel-recap')
            p.locator('#duel-recap button[data-filter=battle]').click()
            interrupted.wait_for()
            assert not p.locator('.duel-recap-play').count()
            assert not issues,issues
            return dict(width=width,height=height,touch=touch,flat=flat,arena=sample['scene'],id=sample['id'],
                        opened=2,submitted=1,replayed=0,interrupted=True,resumed=2)
        tap('.duel-recap-play')
        saved=read()
        enter(True)
        if not flat:
            panel.locator('input').evaluate("""s=>{s.value=860;s.dispatchEvent(new Event('input'))}""")
            p.wait_for_function("document.querySelector('.ring-view output').textContent==='0,86 s'")
        shot('impact')
        if not flat:
            cmd('play')
            p.wait_for_function("document.querySelector('.ring-view input').valueAsNumber>860")
            p.keyboard.press('ArrowLeft')
        cmd('close')
        assert read()==saved
        assert p.locator('#duel-recap').is_visible()
        tap('.duel-recap-close')
        assert not panel.is_visible()
        assert panel.locator('canvas').count()==0
        assert not issues,issues
        p.reload(wait_until='domcontentloaded')
        tap('#btn-resume-duel')
        tap('#btn-duel-recap')
        p.locator('#duel-recap button[data-filter=battle]').click()
        tap('.duel-recap-play')
        saved=read()
        enter(True)
        shot('reprise')
        cmd('close')
        assert read()==saved
        return dict(width=width,height=height,touch=touch,flat=flat,arena=sample['scene'],id=sample['id'],
                    opened=2,submitted=1,replayed=2,resumed=2)
    except Exception:
        print(issues,p.locator('body').inner_text()[:520],flush=True)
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
    samples=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('arena-fixtures.mjs'))]))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
            args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for w,h,n in [(1280,790,0),(390,820,1),(320,620,2),(742,390,3),(568,320,0),(991,676,4),(824,540,5)]:
            if options.width and w not in options.width:
                continue
            report.append(exercise(browser,url,options.output,w,h,w<=860,w==320,samples[n]))
            (options.output/'report.json').write_text(json.dumps(report,indent=2))
        browser.close()
