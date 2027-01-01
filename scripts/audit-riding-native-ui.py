"""Launch and resume real Speed World Duels through the full application."""
import argparse,json,runpy
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

def run(browser,url,output,width,version,flat=False,dev=True,loan='synchronization',transfer_width=None):
 errors=[]
 def profile(size):
  p=browser.new_page(viewport=dict(width=size,height=820 if size<800 else 790),has_touch=size<800,reduced_motion='reduce')
  p.set_default_timeout(90_000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:print('console',m.text,flush=True) if m.type=='error' else None)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
  if flat:p.add_init_script("""{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.includes('webgl')?null:g.call(this,t,...a)}}""")
  return p
 page=profile(width)
 page.on('dialog',lambda d:d.accept())
 root=page.locator('#city-modal')
 def boot():
  page.goto(url,wait_until='networkidle')
  if dev:page.wait_for_function('!!window.__YGO_QA__')
 def hit(selector):
  b=page.locator(selector+':visible').last
  b.tap() if page.viewport_size['width']<800 else b.click()
 def cmd(id):
  print('step',width,version,id,flush=True)
  hit('#city-modal [data-city="'+id+'"]')
 def record():return page.evaluate("JSON.parse(localStorage.ygo_active_duel_v1.slice(localStorage.ygo_active_duel_v1.indexOf(':')+1))")
 def storage():return page.evaluate("['ygo_active_duel_v1','ygo_star_circuit_v1'].map(k=>localStorage.getItem(k))")
 def hand():return page.locator('#player-hand .card-entity').evaluate_all("els=>els.map(e=>e.ariaLabel.split('.')[0])")
 try:
  boot();fixture=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',discoveries=[],spot=dict(x=0,z=10),history=[])
  page.evaluate("c=>{localStorage.ygo_star_circuit_v1=JSON.stringify(c);localStorage.ygo_city_quality='eco';localStorage.ygo_real_resolution='eco';}",fixture)
  boot();hit('#btn-city');page.wait_for_selector('#city-modal[data-view="'+('map' if flat else 'walk')+'"]')
  if not flat:cmd('map')
  cmd('ride-enter')
  if not flat:
   detail=root.locator('.ride-rules');detail.wait_for()
   if detail.get_attribute('open') is None:hit('#city-modal .ride-rules summary')
  cmd('ride-native-'+str(version));page.wait_for_selector('#city-modal[data-view=prepare]')
  assert 'riding anime' in root.inner_text().lower() and 'speed world' in root.inner_text().lower()
  assert root.locator('input[name=city-deck]').count()==4
  root.locator('input[name=city-deck][value="'+loan+'"]').check()
  cmd('duel');page.locator('#player-hand .card-entity:visible').first.wait_for()
  page.wait_for_function("document.querySelector('#campaign-duel-status').textContent.includes('Compteurs')")
  assert 'Speed World'+(' 2' if version==2 else '') in page.locator('#campaign-duel-status').inner_text()
  assert 'JACK ATLAS' in page.locator('#opponent-label').inner_text()
  assert page.locator('body').evaluate("e=>e.classList.contains('riding-duel')")
  assert page.locator('.extra-monster-zones').evaluate("e=>getComputedStyle(e).visibility==='hidden'")
  a=record();assert a['record']['riding']['format']=='riding-anime-'+str(version)
  assert 'native-riding-panic7-v1' in a['record']['riding']['assets'],a['record']['riding']
  assert a['campaign']['id']=='riding-anime-'+str(version)+'-'+loan
  if dev:
   data=page.evaluate("()=>{const g=__YGO_QA__.getGame();return {lp:[g.playerLP,g.opponentLP],counters:g.ridingState,worlds:[g.playerFieldSpell.nativeCode,g.opponentFieldSpell.nativeCode],errors:g.runtime.errors}}")
   assert data['lp']==[4000,4000],data
   assert data['worlds']==[511600373 if version==1 else 511600374]*2,data
   assert not data['errors'],data
  else:data={'checkpoint':True}
  page.screenshot(path=str(output/f'{width}-sw{version}-board.jpg'),quality=85)
  original=hand();assert len(original)==6 and all(original)
  panel=page.locator('#campaign-duel-status').inner_text()
  if transfer_width:
   helpers=runpy.run_path(str(Path(__file__).with_name('audit-duel-transfer.py')))
   upload=helpers['upload_duel']
   hit('#btn-settings')
   assert record()['record']['riding']==a['record']['riding']
   hit('#btn-suspend-duel')
   assert record()['record']['riding']==a['record']['riding']
   payload=helpers['export_saved_duel'](page);before=storage()
   page.close()
   page=profile(transfer_width);boot()
   assert storage()==[None,None]
   upload(page,payload[:-10])
   page.locator('#duel-transfer-status',has_text='impossible').wait_for()
   assert storage()==[None,None]
   page.once('dialog',lambda d:d.dismiss())
   upload(page,payload)
   page.locator('#duel-transfer-status',has_text='annulé').wait_for()
   assert storage()==[None,None]
   page.on('dialog',lambda d:d.accept())
   upload(page,payload)
   page.locator('#duel-transfer-status',has_text='importé').wait_for()
   assert storage()==before
   data.update(transferWidth=transfer_width,isolatedProfiles=2,optionsAndSuspendPreserved=True,
               corruptRejected=True,cancelPreserved=True,transferred=True)
  else:boot()
  hit('#btn-resume-duel');page.locator('#player-hand .card-entity:visible').first.wait_for()
  page.wait_for_function("document.querySelector('#campaign-duel-status').textContent.includes('Compteurs')")
  b=record();assert b['record']['revision']==a['record']['revision'] and b['record']['steps']==a['record']['steps']
  assert b['record']['riding']==a['record']['riding']
  assert a['campaign']==b['campaign'] and hand()==original
  assert page.locator('#campaign-duel-status').inner_text()==panel
  data.update(replayedSteps=len(a['record']['steps']),sameHand=True,sameCounters=True,sameCampaign=True)
  page.screenshot(path=str(output/f'{width}-sw{version}-resumed.jpg'),quality=85)
  hit('#btn-reset');page.locator('#gameover-modal:visible').wait_for();hit('#btn-result-city');page.wait_for_selector('#city-modal[data-view=riding]')
  ledger=page.evaluate('JSON.parse(localStorage.ygo_star_circuit_v1)');assert ledger['history'][-1]['winner']=='opponent'
  assert ledger['spot']==fixture['spot'] and ledger['deck']==fixture['deck'],dict(expected=dict(spot=fixture['spot'],deck=fixture['deck']),actual=dict(spot=ledger['spot'],deck=ledger['deck']))
  assert not errors,errors
  return dict(width=width,version=version,loan=loan,flat=flat,launched=True,resumed=True,nativeSurrender=True,worldData=data,correctionRevision='native-riding-panic7-v1',circuitPreserved=True,errors=errors)
 except Exception:
  print('failure',width,version,errors,page.locator('#city-modal').get_attribute('data-view'),page.locator('body').inner_text()[-1500:],flush=True)
  page.screenshot(path=str(output/f'{width}-sw{version}-failure.jpg'),quality=80);raise
 finally:page.close()

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--url',default='http://127.0.0.1:5295/');p.add_argument('--output',type=Path,required=True);p.add_argument('--width',type=int,action='append');p.add_argument('--version',type=int,action='append');p.add_argument('--loan',choices=['synchronization','riding-overdrive','riding-recovery','riding-impact'],default='synchronization');p.add_argument('--flat',action='store_true');p.add_argument('--compiled',action='store_true')
 p.add_argument('--transfer-width',type=int,help='Suspend manually and import on a second profile at this width')
 a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True)
 assert urlsplit(a.url).hostname in ['localhost','127.0.0.1']
 with sync_playwright() as pw:
  flags=['--disable-webgl'] if a.flat else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox',*flags])
  rows=[]
  for w in a.width or [320,390,1280]:
   for v in a.version or [1,2]:
    print('run',w,v,flush=True);rows.append(run(b,a.url.rstrip('/')+'/',a.output,w,v,a.flat,not a.compiled,a.loan,a.transfer_width));(a.output/'report.json').write_text(json.dumps(rows,indent=2))
  b.close()
