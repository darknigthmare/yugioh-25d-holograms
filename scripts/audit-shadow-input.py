"""Keep keyboard movement and a captured joystick across a room boundary."""
import argparse,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295/');parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args();url=args.url.rstrip('/')+'/'
assert urlsplit(url).hostname in ['localhost','127.0.0.1']
args.output.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport=dict(width=390,height=820),has_touch=True)
 page.route('**/*',lambda r:r.fulfill(status=200,content_type='text/html',body='<html><head><link rel="stylesheet" href="/src/ui/ShadowWorld.css"></head><body style="margin:0"><div class="city-layer" style="position:fixed;inset:0"></div></body></html>') if r.request.url==url+'__shadow_input' else r.continue_() if r.request.url.startswith(url) else r.abort())
 page.goto(url+'__shadow_input')
 page.evaluate('''async()=>{
  const {shadowVisit}=await import('/src/ui/ShadowVisit.js');
  const layer=document.querySelector('.city-layer');
  const input={keys:new Set(),stick:null,shows:0};
  const show=(mode,html)=>{input.shows++;input.keys.clear();input.stick=null;layer.innerHTML=html;};
  const button=(id,label)=>`<button data-city="${id}">${label}</button>`;
  const visit=shadowVisit({show,walk(){},button,layer,reduced:true,has3D:()=>true,soundOn:()=>false});
  window.shadowInput={input,visit};
  window.addEventListener('keydown',e=>{input.keys.add(e.key.toLowerCase());e.preventDefault();});
  window.addEventListener('keyup',e=>input.keys.delete(e.key.toLowerCase()));
  layer.addEventListener('pointerdown',e=>{const stick=e.target.closest('.sea-stick');if(stick){stick.setPointerCapture(e.pointerId);input.stick={id:e.pointerId,x:-1,z:0};}});
  layer.addEventListener('lostpointercapture',()=>{input.stick=null;});
  window.prepareShadowCrossing=()=>{visit.enter();Object.assign(visit.focus.p,{x:-11.72,z:10,aim:null,pending:null});window.previousStick=layer.querySelector('.sea-stick');return input.shows;};
  window.tickShadowInput=()=>{visit.tick(visit.focus,.1,input.keys,input.stick);return {x:visit.focus.p.x,keys:[...input.keys],stick:!!input.stick,sameStick:window.previousStick===layer.querySelector('.sea-stick'),shows:input.shows,title:layer.querySelector('[data-shadow-place]').textContent,captured:!!input.stick&&window.previousStick.hasPointerCapture(input.stick.id)};};
 }''')
 baseline=page.evaluate('prepareShadowCrossing()')
 page.keyboard.down('a');entry=page.evaluate('tickShadowInput()')
 assert entry['x']<-12 and entry['keys']==['a'] and entry['shows']==baseline and entry['sameStick'],entry
 second=page.evaluate('tickShadowInput()');assert second['x']<entry['x'] and second['keys']==['a'],second
 page.keyboard.up('a')
 page.evaluate('Object.assign(shadowInput.visit.focus.p,{x:-12.1,z:10})')
 page.keyboard.down('d');exit=page.evaluate('tickShadowInput()');page.keyboard.up('d')
 assert exit['x']>-12 and exit['keys']==['d'] and exit['shows']==baseline and exit['sameStick'],exit
 baseline=page.evaluate('prepareShadowCrossing()')
 stick=page.locator('.sea-stick');box=stick.bounding_box();assert box
 page.mouse.move(box['x']+8,box['y']+box['height']/2);page.mouse.down()
 held=page.evaluate('tickShadowInput()')
 assert held['x']<-12 and held['stick'] and held['sameStick'] and held['captured'] and held['shows']==baseline,held
 continued=page.evaluate('tickShadowInput()');assert continued['x']<held['x'] and continued['captured'] and continued['sameStick'],continued
 page.mouse.up()
 report=dict(keyboard_entry=entry,keyboard_continued=second,keyboard_exit=exit,joystick_entry=held,joystick_continued=continued)
 (args.output/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
 browser.close()
