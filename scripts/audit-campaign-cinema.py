"""Local verification for the campaign graphics controls and two live WebGL scenes.

Use --controls against production. The pixel comparisons require Vite module
access. All save data, camera changes and WebGL loss stay in test contexts.
"""
import argparse
import base64
import json
from pathlib import Path
import runpy
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def controls(browser, url, output, width):
    reduced = width < 800
    page = browser.new_page(viewport=dict(width=width, height=820 if width < 600 else 600),
                            has_touch=reduced, reduced_motion='reduce' if reduced else 'no-preference')
    errors = inspect_page(page, url)
    seed = runpy.run_path(str(Path(__file__).with_name('audit-city-bay.py')))['record']()
    try:
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""s=>{
          localStorage.ygo_star_circuit_v1=JSON.stringify(s);
          localStorage.ygo_beacons_v1=JSON.stringify({version:1,intro:true,spot:{x:1.8,z:8.36},found:[]});
          localStorage.ygo_city_quality='eco';
          localStorage.ygo_isles_quality='eco';
        }""", seed)
        for route in ['city','story','city']:
            page.reload(wait_until='domcontentloaded')
            page.locator('#btn-'+route).click()
            panel=page.locator('#'+route+'-modal')
            page.locator('#'+route+'-modal[data-view=walk]:visible').wait_for()
            read=lambda: page.evaluate("()=>[localStorage.ygo_star_circuit_v1,localStorage.ygo_beacons_v1]")
            state=read()
            if route=='city':
                for key in ['account','profile']:
                    panel.locator('[data-city="'+key+'"]:visible').last.click()
            else:
                panel.locator('[data-do=help]:visible').last.click()
            box=panel.locator('.campaign-cinema')
            box.locator('summary').click()
            def item(key):
                return box.locator('[data-cinema="'+key+'"]')
            def pressed(key):
                return item(key).get_attribute('aria-pressed')=='true'
            assert item('blur').is_disabled()==reduced
            before=page.evaluate("localStorage.ygo_campaign_cinema_v1||null")
            if route=='city' and not before:
                assert pressed('look-story') and pressed('rays')
                for k in ['clouds','rays','bounce']+([] if reduced else ['blur']):
                    item(k).tap() if reduced else item(k).press('Enter')
                    assert not pressed(k)
                item('look-warm').click()
                assert pressed('look-warm') and not pressed('look-story')
            elif route=='story':
                assert pressed('look-warm') and not pressed('bounce') and not pressed('rays')
                for k in ['look-cool','bounce','clouds','rays']:
                    item(k).click()
                    assert pressed(k)
            else:
                assert pressed('look-cool') and pressed('bounce') and pressed('clouds') and pressed('rays')
            assert pressed('blur')==reduced
            assert box.evaluate('b=>b.scrollWidth<=b.clientWidth+1&&[...b.querySelectorAll("button")].every(e=>e.scrollWidth<=e.clientWidth+1)')
            assert state==read()
            assert not errors,errors[:5]
            label=route+'-'+('before' if not before else 'after')
            box.screenshot(path=output/f'{width}-{label}.png')
            third=panel.locator('[name=campaign-camera]')
            assert third.input_value()==('compact' if not before else 'console' if route=='story' else 'overview')
            third.select_option('console' if not before else 'overview')
            assert third.input_value()==page.evaluate('localStorage.ygo_campaign_camera_v1')
            assert third.locator('option').count()==7
            clock=panel.locator('.campaign-cycle')
            control=lambda k:clock.locator('[data-cycle="'+k+'"]')
            key='ygo_'+('city' if route=='city' else 'isles')+'_cycle_v1'
            hhmm='06:35' if route=='city' else '17:48'
            if not before or route=='story':
                assert control('mode').input_value()=='story'
                control('minute').fill(hhmm)
                control('minute').dispatch_event('change')
                assert control('mode').input_value()=='fixed'
                control('period').select_option('900')
                control('mode').select_option('cycle')
                if route=='story':
                    control('weather').select_option('cycle')
                else:
                    panel.locator('[data-city=weather-cycle]').click()
            assert control('mode').input_value()=='cycle'
            assert control('minute').input_value()==hhmm and control('period').input_value()=='900'
            saved=page.evaluate("k=>JSON.parse(localStorage[k])",key)
            assert saved==dict(mode='cycle',weather='cycle',minute=395 if route=='city' else 1068,period=900),saved
            assert clock.evaluate('b=>b.scrollWidth<=b.clientWidth+1&&[...b.querySelectorAll("label")].every(e=>e.scrollWidth<=e.clientWidth+1)')
            clock.screenshot(path=output/f'{width}-{label}-clock.png')
            assert state==read()
            assert not errors,errors[:5]
            print(width,label,flush=True)
        return dict(width=width,reduced=reduced,preferences=json.loads(page.evaluate('localStorage.ygo_campaign_cinema_v1')))
    finally:
        page.close()


def inspect_page(page, url):
    errors=[]
    page.set_default_timeout(160_000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text[:900]) if e.type=='error' or
            any(t in e.text for t in ('INVALID_OPERATION','INVALID_VALUE','FRAMEBUFFER_INCOMPLETE')) else None)
    page.on('response',lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
    def visit(r):
        if r.request.url==url+'inspect-frame':
            return r.fulfill(status=200,content_type='text/html',body='<body style="margin:0;overflow:hidden;"></body>')
        if r.request.url.startswith(url):
            return r.continue_()
        return r.abort()
    page.route('**/*',visit)
    return errors


def render(browser, url, output, region):
    page=browser.new_page(viewport=dict(width=576,height=324))
    errors=inspect_page(page,url)
    page.goto(url+'inspect-frame')
    try:
        page.evaluate("""async island=>{
          const {createCityStage}=await import('/src/ui/StarCityStage.js');
          const {createBeaconStage}=await import('/src/ui/BeaconStage.js');
          const {freshCircuit}=await import('/src/content/StarCircuit.js');
          const canvas=document.createElement('canvas');
          canvas.style.cssText='display:block;width:100%;height:100%';
          document.body.append(canvas);
          const s=freshCircuit();
          s.intro=true;s.spot={x:0,z:10};
          let contacts=0;
          const record=()=>contacts++;
          const stage=island?createBeaconStage(canvas,0,[],false,'ultra',record):createCityStage(canvas,s,false,'ultra',undefined,record);
          const context=stage.context();
          stage.setTime?.('day');
          stage.setWeather?.('clear');
          const draw=(angle,dt=0)=>{
            if(island)stage.draw({spot:s.spot,view:'walk',focus:null,yaw:angle,zoom:1,elapsed:1.5,dt});
            else stage.draw('walk',null,angle,1,1.5,dt);
            const code=context.getError();
            if(code)throw new Error('WebGL '+code);
          };
          draw(.13,.01);await stage.ready();draw(.13,0);
          const image=document.createElement('canvas');
          image.width=canvas.width;image.height=canvas.height;
          const ctx=image.getContext('2d',{willReadFrequently:true});
          let base;
          window.frame=async (settings,angle=.13,dt=0,reset=false)=>{
            stage.setCinema(settings);draw(angle,dt);
            ctx.drawImage(canvas,0,0);
            const pixels=ctx.getImageData(0,0,image.width,image.height).data;
            let peak=0,changed=0,total=0;
            if(!base||reset)base=pixels;
            for(let i=0;i<base.length;i+=4){
              let error=0;
              for(let j=0;j<3;j++)error=Math.max(error,Math.abs(pixels[i+j]-base[i+j]));
              total+=error;peak=Math.max(peak,error);
              if(error)changed++;
            }
            return [image.toDataURL('image/png').split(',')[1],{changed,peak,mean:total*4/pixels.length}];
          };
          window.timeShot=(minute,weather,elapsed=0,mode='fixed')=>{
            stage.setCycle({mode,minute,weather,period:120},elapsed);
            return window.frame({}).then(([image,stats])=>[image,{...stats,...stage.conditions}]);
          };
          window.footfall=async ()=>{
            stage.setCycle({mode:'fixed',minute:1220,weather:'after'});
            const before=contacts;
            for(let i=0;i<5&&contacts===before;i++){
              s.spot={x:0,z:s.spot.z-.35};
              draw(.13,.075);
            }
            if(contacts!==before+1)throw Error('Missing contact');
            const [image,stats]=await window.frame({blur:false},.13,.098);
            return [image,{...stats,contacts}];
          };
          window.reconnect=async ()=>{
            const ext=context.getExtension('WEBGL_lose_context');
            if(!ext)throw Error('Missing loss extension');
            await new Promise(resolve=>{
              canvas.addEventListener('webglcontextlost',event=>{
                event.preventDefault();
                setTimeout(()=>ext.restoreContext(),50);
              },{once:true});
              canvas.addEventListener('webglcontextrestored',resolve,{once:true});
              ext.loseContext();
            });
            draw(.13,0);await stage.ready();
          };
          window.finish=()=>stage.dispose();
        }""",region=='islands')
        records={}
        def sample(key,values,*args,clock=False):
            cmd='timeShot' if clock else 'frame'
            data,stats=page.evaluate(f'args=>window.{cmd}(...args)',[values,*args])
            assert not errors,errors[:5]
            (output/f'{region}-{key}.png').write_bytes(base64.b64decode(data))
            records[key]=stats
            print(region,key,stats,flush=True)
        sample('base',{})
        sample('stationary',{'blur':False})
        for setting in ['clouds','rays','bounce']:
            sample(setting,{setting:False})
        for look in ['neutral','warm','cool']:
            sample(look,{'look':look})
        page.evaluate('window.reconnect()')
        sample('restore',{})
        for minute in [0,340,410,720,1100]:
            sample(f'clear-{minute}',minute,'clear',clock=True)
        for weather in ['rain','after']:
            sample(weather,720,weather,clock=True)
        sample('front',720,'cycle',15,'cycle',clock=True)
        assert records['front']['minute']==900 and records['front']['rain']==1
        assert records['after']['wet']>0 and records['after']['rain']==0
        assert records['clear-0']['night']==1 and records['clear-720']['night']==0
        assert records['clear-0']['mean']>10 and records['rain']['mean']>4,records
        # Redraw at zero delta with the camera already in its interpolated
        # position. Geometry, wind and actors stay exactly on this frame.
        sample('prime',{},.13,.019,True)
        sample('pan',{},.32,.019,True)
        sample('pan-sharp',{'blur':False},.32)
        sample('pan-repeat',{},.32)
        assert records['pan-sharp']['changed']>500,records
        assert records['pan-sharp']==records['pan-repeat'],records
        data,stats=page.evaluate('window.footfall()')
        (output/f'{region}-spray.png').write_bytes(base64.b64decode(data))
        assert stats['contacts']>0 and stats['changed']>100,stats
        records['spray']=stats
        print(region,'spray',stats,flush=True)
        page.evaluate('window.finish()')
        assert not errors,errors[:5]
        for k in ['clouds','rays','bounce','neutral','warm','cool']:
            assert records[k]['changed']>100,records
        assert records['stationary']['mean']<.08,records
        assert records['restore']['mean']<.31,records
        return records
    finally:
        if errors:print(errors[:5],flush=True)
        page.close()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',default='http://127.0.0.1:5173/')
    parser.add_argument('--output',required=True,type=Path)
    parser.add_argument('--width',type=int,action='append')
    parser.add_argument('--controls',action='store_true')
    parser.add_argument('--region',choices=['city','islands'],action='append')
    parser.add_argument('--engine',choices=['chromium','webkit'],default='chromium')
    parser.add_argument('--executable')
    args=parser.parse_args()
    url=args.url.rstrip('/')+'/'
    if urlsplit(url).hostname not in ['localhost','127.0.0.1','::1']:
        parser.error('Use a local build.')
    args.output.mkdir(parents=True,exist_ok=True)
    records={}
    with sync_playwright() as pw:
        browser=(pw.webkit.launch(executable_path=args.executable,headless=True) if args.engine=='webkit'
                 else pw.chromium.launch(executable_path=args.executable or '/usr/bin/chromium',headless=True,
                 args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
        try:
            for name in (args.width or [320,390,1280]) if args.controls else (args.region or ['islands','city']):
                records[name]=(controls if args.controls else render)(browser,url,args.output,name)
                (args.output/'report.json').write_text(json.dumps(records,indent=2))
        finally:
            browser.close()


if __name__=='__main__':
    main()
