"""Read-only UI tour of the museum, Ocean World island and KaibaCorp arena."""
import argparse,json,traceback,hashlib
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description='Exercise the three documented public spaces through the normal city UI.')
parser.add_argument('--url',default='http://127.0.0.1:5295/');parser.add_argument('--output',type=Path,required=True);parser.add_argument('--width',type=int,default=390)
args=parser.parse_args();url=args.url.rstrip('/')+'/'
if urlsplit(url).hostname not in ('127.0.0.1','localhost'):raise SystemExit('Use the isolated local game server.')
out=args.output;out.mkdir(parents=True,exist_ok=True);width=args.width
height=390 if width==742 else 820 if width<850 else 790
saved={'format':'star-circuit','version':1,'intro':True,'deck':'tribute-investment','finish':'classic','discoveries':[],'spot':{'x':0,'z':10},'history':[]}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':width,'height':height},has_touch=width<850,reduced_motion='reduce');page.set_default_timeout(180000);errors=[];report={'width':width,'height':height,'rooms':[]}
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None);page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 page.add_init_script('localStorage.setItem("ygo_star_circuit_v1",'+json.dumps(json.dumps(saved))+');localStorage.setItem("ygo_city_quality","eco");localStorage.setItem("ygo_real_resolution","eco")')
 root=page.locator('#city-modal')
 def cmd(name):root.locator('[data-city="'+name+'"]:visible').last.click()
 def guide():
  node=root.locator('.bc-guide')
  if node.get_attribute('open') is None:node.locator('summary').click()
 def close_guide():
  node=root.locator('.bc-guide')
  if node.get_attribute('open') is not None:node.locator('summary').click()
 try:
  page.goto(url,wait_until='networkidle');page.locator('#btn-city').click();cmd('map');cmd('bc-enter')
  for room,title,stations in [('museum','Musée de Domino',[('tablet','La tablette des souvenirs'),('seto','La lecture de Kaiba'),('pharaoh','Le souvenir du Pharaon'),('ishizu','Ishizu et les souvenirs'),('room','La salle de l’exposition')]),('kaibacorp','Siège de KaibaCorp',[('field','Le Terrain holographique'),('console','Le poste du duelliste'),('projector','Le projecteur de l’arène'),('stands','Les gradins du siège')]),('aquarium','Aquarium de Domino',[('mako','Côté de Mako'),('joey','Côté de Joey'),('water','Le bassin extérieur'),('stands','Les gradins d’Ocean World')])]:
   print(width,room,'route',flush=True);guide();cmd('bc-go-'+room);close_guide();page.wait_for_function('t=>document.querySelector("[data-bc-status]")?.textContent===t',arg=title);cmd('bc-enter-room');root.locator('.bc-visit[data-interior='+room+']').wait_for();page.wait_for_timeout(350)
   assert root.locator('canvas').evaluate('el=>!!el.getContext("webgl2")');page.screenshot(path=out/f'{width}-{room}-entry.jpg',quality=90)
   for station,label in stations:
    guide();cmd('bc-room-go-'+station);close_guide();page.wait_for_function('t=>document.querySelector("[data-bc-room-status]")?.textContent===t',arg=label);page.wait_for_timeout(500);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors
    page.screenshot(path=out/f'{width}-{room}-{station}.jpg',quality=90);print(width,room,station,flush=True)
   page.keyboard.press('v');assert root.locator('[data-city=bc-view]').get_attribute('aria-pressed')=='true';x,y=width*.25,height*.42;assert page.evaluate('p=>document.elementFromPoint(p.x,p.y)?.tagName',{'x':x,'y':y})=='CANVAS'
   before=page.screenshot(type='png');page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+55,y+20,steps=6);page.mouse.up();page.wait_for_timeout(180);after=page.screenshot(type='png');assert hashlib.sha256(before).digest()!=hashlib.sha256(after).digest();page.screenshot(path=out/f'{width}-{room}-first.jpg',quality=90)
   guide();cmd('bc-room-go-exit');page.wait_for_function('!document.querySelector(".bc-visit[data-interior]")');assert root.get_attribute('data-view')=='battle-city'
   cmd('bc-enter-room');root.locator('.bc-visit[data-interior='+room+']').wait_for();page.keyboard.press('Escape');page.wait_for_function('!document.querySelector(".bc-visit[data-interior]")');report['rooms'].append({'id':room,'stations':len(stations),'firstPerson':True,'drag':True,'doorReturn':True,'reentryEscape':True})
  cmd('walk');root.locator('[data-city=map]:visible').last.wait_for();ledger=page.evaluate('JSON.parse(localStorage.getItem("ygo_star_circuit_v1"))');assert ledger['spot']==saved['spot'] and ledger['history']==saved['history'];report['preserved']=True;assert not errors,errors;report['passed']=True
 except Exception as e:
  report.update({'passed':False,'failure':str(e),'traceback':traceback.format_exc()});page.screenshot(path=out/f'{width}-failure.jpg',quality=90);print(report['traceback'],flush=True)
 finally:
  report['errors']=errors;(out/f'report-{width}.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print(json.dumps(report,indent=2,ensure_ascii=False),flush=True);page.close();browser.close()
if not report['passed']:raise SystemExit(1)
