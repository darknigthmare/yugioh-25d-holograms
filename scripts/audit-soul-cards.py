"""Play three native Heart of the Cards lessons through the full city UI.
No Duel outcome is fabricated. A lesson only unlocks preparation, never a rescue.
"""
import argparse,json,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

LESSONS=[('solomon','2-1 16-0 zone-4 2-0 4-0 4-4 ok zone-4'),('mokuba','2-2 16-0 zone-4 2-1 2-0 4-0 4-4 ok zone-4'),('kaiba','2-3 16-0 zone-4 2-1 64-0 2-0 2-1 4-4 zone-6')]

def run(browser,url,output,width,flat=False):
 height=320 if width==568 else 820 if width<800 else 790
 mobile=width<800
 page=browser.new_page(viewport=dict(width=width,height=height),has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
 page.set_default_timeout(120_000)
 issues=[]
 page.on('pageerror',lambda e:issues.append(str(e)))
 page.on('console',lambda m:issues.append(m.text[:600]) if m.type=='error' and not(flat and 'webgl' in m.text.lower()) else None)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 if flat:page.add_init_script("""{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:get.call(this,type,...args)}}""")
 page.goto(url,wait_until='domcontentloaded')
 initial=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',discoveries=[],spot=dict(x=0,z=10),history=[])
 page.evaluate("saved=>{localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(saved));localStorage.removeItem('ygo_soul_cards_v1');localStorage.setItem('ygo_city_quality','eco');localStorage.setItem('ygo_real_resolution','eco')}",initial)
 root=page.locator('#city-modal')
 def hit(id):
  print(width,'press',id,flush=True)
  b=root.locator('[data-city="'+id+'"]:visible').last
  b.tap() if mobile else b.click()
 def open():
  print(width,'open',flush=True)
  page.reload(wait_until='domcontentloaded');page.locator('#btn-city').click()
  page.wait_for_selector('#city-modal[data-view="'+('map' if flat else 'walk')+'"]:visible')
  if not flat:hit('map')
  hit('souls');page.wait_for_selector('.soul-seal-panel')
 def phase(expected=None):
  page.wait_for_selector('.soul-study-panel[data-phase],.soul-panel [role=alert]')
  assert not root.locator('.soul-panel [role=alert]').count(),root.inner_text()
  if expected:assert root.locator('.soul-study-panel').get_attribute('data-phase')==expected,root.inner_text()
  assert root.locator('.soul-panel').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
 def pick(key):hit('soul-pick-'+key);phase()
 def save():return page.evaluate("JSON.parse(localStorage.getItem('ygo_soul_cards_v1'))")
 rows=[]
 try:
  open();assert not root.locator('[data-city=soul-duel]').count()
  # The first practice survives leaving the city and a complete page reload.
  hit('soul-listen');hit('soul-study');phase('command')
  for key in LESSONS[0][1].split()[:2]:pick(key)
  assert save()['attempts']['solomon']==LESSONS[0][1].split()[:2]
  hit('soul-seal');hit('soul-close');page.wait_for_selector('#city-modal[data-view=battle-city]')
  open();assert root.locator('[data-city=soul-study]').inner_text()=='Reprendre la combinaison'
  hit('soul-study');phase('zone');hit('soul-undo');phase('card')
  assert save()['attempts']['solomon']==['2-1']
  hit('soul-reset');phase('command')
  for id,sequence in LESSONS:
   started=time.monotonic()
   if id!='solomon':hit('soul-open-'+id);assert not root.locator('[data-city=soul-duel]').count();hit('soul-study');phase('command')
   for key in sequence.split():pick(key)
   print(width,id,'native won',flush=True)
   phase('won');p=save();assert p['proofs'][id]==sequence.split(),p
   assert id not in p['attempts'] and 'rescued' not in p,p
   assert '0/3 amis libérés' not in root.text_content() # study phase has no invented rescue count
   assert 'Âme libérée' not in root.inner_text()
   assert root.locator('[data-city=soul-duel]').count()==1
   page.screenshot(path=output/f'{"flat-" if flat else ""}{width}-{id}-native.jpg',quality=90)
   hit('soul-duel');page.wait_for_selector('#city-modal[data-view=prepare]')
   assert not root.locator('[data-city="stake-1"]').count(),root.inner_text()
   # Escape cancels the real preparation and returns to this exact captive.
   page.keyboard.press('Escape');page.wait_for_selector('.soul-seal-panel')
   assert '0/3 amis libérés' in root.text_content() and 'Âme scellée' in root.inner_text(),root.inner_text()
   assert root.locator('[data-city="soul-open-'+id+'"]').get_attribute('aria-pressed')=='true'
   assert root.locator('[data-city=soul-duel]').count()==1
   ledger=page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
   assert ledger['history']==initial['history'] and ledger['spot']==initial['spot'],ledger
   rows.append(dict(id=id,gestures=len(sequence.split()),native_confirmed=True,preparation=True,cancel_to_captive=True,elapsed_wall_s=round(time.monotonic()-started,3)))
   print(width,id,'PASS',flush=True)
  open();page.wait_for_selector('[data-city=soul-duel]')
  assert '0/3 amis libérés' in root.text_content()
  assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
  page.screenshot(path=output/f'{"flat-" if flat else ""}{width}-saved-proof.jpg',quality=90)
  assert not issues,issues
  return dict(width=width,height=height,flat=flat,lessons=rows,rescue_fabricated=False,unfinished_resume=True,undo=True,proof_replayed=True,issues=issues)
 except Exception:
  page.screenshot(path=output/f'{width}-failure.jpg',quality=90);print(issues,flush=True);raise
 finally:page.close()

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--url',default='http://127.0.0.1:5295/');p.add_argument('--output',type=Path,required=True);p.add_argument('--width',type=int,action='append');p.add_argument('--flat',action='store_true');a=p.parse_args();a.url=a.url.rstrip('/')+'/'
 assert urlsplit(a.url).hostname in ['localhost','127.0.0.1']
 a.output.mkdir(parents=True,exist_ok=True);rows=[]
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for w in a.width or [320,390,568,1280]:
   rows.append(run(b,a.url,a.output,w,a.flat));(a.output/'report.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
  b.close()
