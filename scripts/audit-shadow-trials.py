"""Play the seven public Shadow Game trials through their real UI factory."""
import argparse,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser,url,out,width,flat=False):
 height=320 if width==568 else 820 if width<600 else 760
 page=browser.new_page(viewport=dict(width=width,height=height),has_touch=width<850,reduced_motion='reduce')
 page.set_default_timeout(120000)
 issues=[]
 page.on('pageerror',lambda e:issues.append(str(e)))
 page.on('console',lambda m:issues.append(m.text[:1000]) if m.type=='error' else None)
 target=url+'__shadow_audit'
 markup='''<html lang="fr"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/ui/ShadowWorld.css"></head><body style="margin:0;background:#100b20;color:white"><div id="city-modal" data-view="shadow" style="position:fixed;inset:0"><canvas style="width:100%;height:100%;display:block"></canvas><div class="city-layer" style="position:absolute;inset:0"></div></div></body></html>'''
 page.route('**/*',lambda r:r.fulfill(status=200,content_type='text/html',body=markup) if r.request.url==target else r.continue_() if r.request.url.startswith(url) else r.abort())
 page.goto(target)
 page.evaluate('''async flat=>{
  const {shadowVisit}=await import('/src/ui/ShadowVisit.js');
  const {shadowTrials,shadowRoom,loadShadow}=await import('/src/content/MillenniumTrials.js');
  const layer=document.querySelector('.city-layer'),canvas=document.querySelector('canvas');
  const button=(id,label,style='')=>`<button data-city="${id}" class="${style}">${label}</button>`;
  let focus=null;
  window.shadowExited=false;
  const show=(mode,html,value)=>{focus=value;layer.innerHTML=html;};
  const visitor=shadowVisit({show,walk:()=>window.shadowExited=true,button,layer,reduced:true,has3D:()=>!flat});
  layer.addEventListener('click',e=>{const b=e.target.closest('[data-city]');if(b&&!b.disabled)visitor.command(b.dataset.city,'shadow');});
  window.addEventListener('keydown',e=>{if(visitor.keypress(e.key))e.preventDefault();});
  let world=null,renderer=null,camera=null,scene=null,sky=null;
  if(!flat){
   const T=await import('/test/fixtures/shadow-three.mjs');
   const {createShadowWorld}=await import('/src/ui/ShadowWorld.js');
   const {skyLight}=await import('/src/ui/SkyRadiance.js');
   renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight,false);renderer.setPixelRatio(1);
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
   scene=new T.Scene();scene.background=new T.Color(0x080511);sky=skyLight(scene,{eco:false});
   camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.08,350);
   world=createShadowWorld(scene,{eco:innerWidth<600,reduced:true});
  }
  const paint=()=>{
   if(!world)return;
   const T=window.TShadow;
   world.draw(focus,focus.elapsed||0,.05);const eye=new T.Vector3(),aim=new T.Vector3();world.camera(focus,eye,aim,camera.aspect,camera);camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld();renderer.render(scene,camera);
  };
  if(!flat)window.TShadow=await import('/test/fixtures/shadow-three.mjs');
  visitor.enter();
  window.shadowAdvance=()=>{
   for(let k=0;k<20000&&(focus.p.aim||focus.p.pending);k++)visitor.tick(focus,.05,new Set(),null);
   if(focus.p.aim||focus.p.pending)throw new Error('Unfinished guided route');
   visitor.tick(focus,.05,new Set(),null);paint();
   return {solved:focus.progress.solved,room:shadowRoom(focus.p)?.id,p:focus.p,failures:focus.progress.failures};
  };
  window.shadowStatus=()=>({solved:focus.progress.solved,room:shadowRoom(focus.p)?.id,equipped:focus.progress.equipped,focus:focus.progress.focus,failures:focus.progress.failures,won:focus.progress.won});
  window.shadowPaint=paint;
  window.shadowReload=()=>{visitor.enter();paint();return window.shadowStatus();};
  window.shadowCleanup=()=>{world?.dispose();sky?.dispose();renderer?.dispose();};
  paint();
  return true;
 }''',flat)

 def click(id):
  node=page.locator('[data-city="'+id+'"]:visible').last
  node.tap() if width<850 else node.click()
 def route(id):
  click('shadow-map');click('shadow-route-'+id);return page.evaluate('shadowAdvance()')
 def shot(name):
  page.evaluate('shadowPaint()');page.screenshot(path=out/f'{width}-{name}.jpg',quality=90)
 def choose(index):
  click('shadow-power');click('shadow-choice-'+str(index));return page.evaluate('shadowAdvance()')
 try:
  shot('entry')
  route('ring');click('shadow-interact');assert page.evaluate('shadowStatus().equipped')=='ring'
  for n in range(3):choose(0)
  s=page.evaluate('shadowStatus()');assert s['failures']==1 and s['focus']==3 and s['room'] is None,s
  shot('failure')
  expected=0
  orders=[('ring',[1,2,0]),('key',[2,1]),('scale',[1,1]),('necklace',[2,0,1]),('eye',[0,2]),('rod',[1,2,0]),('puzzle',[1])]
  for id,choices in orders:
   route(id);click('shadow-interact')
   if id=='ring':
    click('shadow-inventory');assert page.locator('[data-city=shadow-equip-ring][aria-pressed=true]').count()==1;click('shadow-close')
   for index in choices:choose(index)
   expected+=1;s=page.evaluate('shadowStatus()');assert len(s['solved'])==expected,(id,s)
   shot(id)
   s=page.evaluate('shadowReload()');assert len(s['solved'])==expected
  assert page.evaluate('shadowStatus().won')
  click('shadow-portal');page.evaluate('shadowAdvance()');assert page.evaluate('shadowExited')
  assert not issues,issues
  return dict(width=width,height=height,flat=flat,trials=7,wrong_choices=3,resumes=7,won=True,issues=issues)
 finally:
  if issues:print(issues[:6],flush=True)
  page.evaluate('shadowCleanup()');page.close()


if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295/');parser.add_argument('--output',type=Path,required=True);parser.add_argument('--width',type=int,action='append');parser.add_argument('--flat',action='store_true')
 args=parser.parse_args();url=args.url.rstrip('/')+'/'
 assert urlsplit(url).hostname in ['localhost','127.0.0.1']
 args.output.mkdir(parents=True,exist_ok=True);report=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for width in args.width or [320,390,568,1280]:
   report.append(run(browser,url,args.output,width,args.flat));(args.output/'report.json').write_text(json.dumps(report,indent=2));print(width,'PASS',flush=True)
  browser.close()
