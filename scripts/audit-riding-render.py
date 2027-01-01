"""Exercise the shared Riding renderer and controls on a local Vite server.

This isolated harness does not exercise the city route or the native Duel.
Run audit-star-riding.mjs separately for native Deck, replay and reward checks.
"""
import argparse,asyncio,json,pathlib
from playwright.async_api import async_playwright

HTML='''<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#91adc6}canvas,#layer{position:absolute;inset:0;width:100%;height:100%}#layer{pointer-events:none}#layer>*{pointer-events:auto}.city-sheet{background:#102436;color:white;padding:25px}button{cursor:pointer}</style><canvas></canvas><div id="layer"></div>
<script type="module">
import * as T from '/node_modules/three/build/three.module.js';
import {ridingScene} from '/src/ui/StarRidingStage.js';
import {ridingVisit} from '/src/ui/StarRidingVisit.js';
import css from '/src/ui/StarRiding.css?raw';const style=document.createElement('style');style.textContent=css;document.head.append(style);
const canvas=document.querySelector('canvas'),layer=document.querySelector('#layer');
const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setSize(innerWidth,innerHeight,false);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene();scene.background=new T.Color(0x91adc6);scene.add(new T.HemisphereLight(0xbde6ff,0x293449,2.1));const key=new T.DirectionalLight(0xffe6bc,3.8);key.position.set(-30,180,-20);scene.add(key);
const camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.05,500),world=ridingScene(scene,{eco:location.search.includes('eco')}),eye=new T.Vector3(),aim=eye.clone();
let state,view,exited=0,challenge=0,lost=false,elapsed=0;
const keys=new Set();
const visit=ridingVisit({show:(v,html,p)=>{view=v;state=p;layer.innerHTML=html;},walk:()=>{exited++;view='walk';world.hide();layer.innerHTML='';},button:(id,label,style='')=>`<button data-city="${id}" class="${style}">${label}</button>`,layer,has3D:()=>true,reduced:location.search.includes('reduced'),window,challenge:()=>challenge++});
layer.addEventListener('click',e=>{const b=e.target.closest('[data-city]');if(b){visit.command(b.dataset.city,view);draw();}});
window.addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(visit.keypress(e.key.toLowerCase(),view))e.preventDefault();});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});canvas.addEventListener('webglcontextrestored',()=>{lost=false;draw();});
function draw(){if(lost||view!=='riding')return;world.update(state,elapsed,1/60,0);const lens=world.camera(eye,aim,state,camera.aspect);camera.position.copy(eye);camera.fov=lens.fov;camera.updateProjectionMatrix();camera.lookAt(aim);renderer.render(scene,camera);}
function step(){if(view==='riding'){visit.tick(state,1/60,keys);elapsed+=1/60;draw();}}visit.enter();step();
window.qa={visit,world,renderer,scene,camera,advance(n,held=[]){const k=new Set(held);for(let i=0;i<n;i++){visit.tick(state,1/60,k);elapsed+=1/60;}draw();},state:()=>structuredClone(state),counts:()=>({exited,challenge,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),close(){visit.dispose();world.dispose();renderer.dispose();}};
</script>'''

async def main():
 p=argparse.ArgumentParser();p.add_argument('--url',default='http://127.0.0.1:5295');p.add_argument('--output',default='../v44-qa/riding-render');p.add_argument('--size',action='append');args=p.parse_args();out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
 results=[]
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  sizes=[(*map(int,s.split('x')),'?eco&reduced' if s.startswith('320x') else '') for s in args.size] if args.size else [(1280,720,''),(390,820,''),(568,320,''),(320,820,'?eco&reduced')]
  for width,height,mode in sizes:
   page=await browser.new_page(viewport={'width':width,'height':height},has_touch=width<600);errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
   await page.route('**/riding44.html*',lambda route:route.fulfill(content_type='text/html',body=HTML));await page.goto(args.url+'/riding44.html'+mode);await page.wait_for_function('window.qa?.visit?.state!=null');await page.wait_for_timeout(500)
   if 'reduced' in mode:assert (await page.evaluate('qa.state()'))['paused'];await page.locator('[data-city="ride-pause"]').click()
   if width<600:
    cdp=await page.context.new_cdp_session(page)
    gas=await page.locator('[data-ride-hold="gas"]').bounding_box();brake=await page.locator('[data-ride-hold="brake"]').bounding_box()
    g={'x':gas['x']+gas['width']/2,'y':gas['y']+gas['height']/2,'id':0};b={'x':brake['x']+brake['width']/2,'y':brake['y']+brake['height']/2,'id':1}
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[g]});await page.evaluate('qa.advance(120)');moving=await page.evaluate('qa.state()');assert moving['speed']>10
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[g,b]});await page.evaluate('qa.advance(60)');assert (await page.evaluate('qa.state()'))['speed']<moving['speed']
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert await page.locator('[data-ride-hold="gas"]').get_attribute('aria-pressed')=='false'
    await cdp.detach()
   else:
    gas=await page.locator('[data-ride-hold="gas"]').bounding_box();await page.mouse.move(gas['x']+gas['width']/2,gas['y']+gas['height']/2);await page.mouse.down();await page.evaluate('qa.advance(120)');assert (await page.evaluate('qa.state()'))['speed']>10;await page.mouse.up()
   await page.evaluate('qa.advance(600,["w"])');before=await page.evaluate('qa.state()');assert before['speed']>41 and before['travel']>200
   await page.locator('[data-city="ride-pause"]').click();frozen=await page.evaluate('qa.state()');await page.evaluate('qa.advance(120,["w"])');assert await page.evaluate('qa.state()')==frozen
   await page.screenshot(path=str(out/f'{width}-red.jpg'),type='jpeg',quality=90)
   await page.locator('[data-city="ride-bike"]').click();assert (await page.evaluate('qa.state()'))['machine']=='wheel-of-fortune';await page.wait_for_timeout(100);await page.screenshot(path=str(out/f'{width}-white.jpg'),type='jpeg',quality=90)
   await page.locator('[data-city="ride-view"]').click();await page.wait_for_timeout(100);await page.screenshot(path=str(out/f'{width}-pilot.jpg'),type='jpeg',quality=90)
   await page.locator('[data-city="ride-view"]').click();await page.locator('[data-city="ride-pause"]').click();await page.locator('[data-city="ride-cruise"]').click();assert (await page.evaluate('qa.state()'))['cruise']
   await page.locator('[data-city="ride-pause"]').click();await page.locator('[data-city="ride-duel"]').click();assert (await page.evaluate('qa.counts()'))['challenge']==1
   await page.evaluate('qa.visit.enter()');await page.wait_for_timeout(100);assert (await page.evaluate('qa.state()'))['machine']=='wheel-of-fortune'
   await page.evaluate('window.lostExt=qa.renderer.getContext().getExtension("WEBGL_lose_context");lostExt.loseContext()');await page.wait_for_timeout(120);await page.evaluate('lostExt.restoreContext()');await page.wait_for_timeout(500);await page.screenshot(path=str(out/f'{width}-restored.jpg'),type='jpeg',quality=85)
   info=await page.evaluate('qa.counts()');await page.locator('[data-city="ride-exit"]').click();assert (await page.evaluate('qa.counts()'))['exited']==1;await page.evaluate('qa.close()');assert not errors,errors
   results.append({'width':width,'height':height,'mode':mode,'ok':True,**info});await page.close()
  await browser.close()
 (out/'report.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
asyncio.run(main())
