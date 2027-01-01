"""Use a genuine WASM save and confirmed impact, never a fabricated battle."""
import argparse,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

def run(browser,url,fixture,out,width):
 page=browser.new_page(viewport=dict(width=width,height=820 if width<600 else 790),reduced_motion='reduce',has_touch=width<600)
 page.set_default_timeout(120_000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 def hit(selector):
  el=page.locator(selector+':visible').first
  el.tap() if width<600 else el.click()
 try:
  page.goto(url,wait_until='domcontentloaded')
  page.evaluate("""s=>{localStorage.ygo_star_circuit_v1=s.city;localStorage.ygo_active_duel_v1=s.duel;localStorage.ygo_city_quality='eco';localStorage.ygo_real_resolution='eco';}""",fixture)
  page.reload(wait_until='domcontentloaded');hit('#btn-resume-duel');page.locator('.card-zone.attack-drag-source').first.wait_for()
  hit('#btn-toggle-view');hit('#btn-toggle-view')
  page.locator('[data-campaign-models][aria-pressed=true]:not([aria-busy])').wait_for()
  if page.locator('.real-duel-view-layer[data-base-scene=true]').count():page.locator('.campaign-viewfinder[data-ready=true]').wait_for()
  page.screenshot(path=out/f'{width}-native-board.jpg',quality=88)
  saved=page.evaluate('localStorage.ygo_active_duel_v1')
  hit('.card-zone.attack-drag-source');page.locator('.battle-aim:visible').wait_for();hit('.battle-aim-street')
  page.locator('.ring-view[open][data-mode=target]').wait_for()
  assert not page.locator('[data-ring=scale]').is_visible()
  hit('[data-ring=close]');assert page.evaluate('localStorage.ygo_active_duel_v1')==saved
  hit('.battle-aim-attack');page.wait_for_function('s=>localStorage.ygo_active_duel_v1!==s',arg=saved)
  hit('#btn-duel-recap');hit('#duel-recap button[data-filter=battle]');hit('.duel-recap-play')
  page.locator('.ring-view[open][data-mode=replay] canvas:visible').wait_for()
  page.locator('.ring-window small').filter(has_text='Ouverture').wait_for(state='hidden')
  assert not page.get_by_text('Vue des cartes · 3D indisponible',exact=True).is_visible()
  stable=page.evaluate('localStorage.ygo_active_duel_v1')
  hit('[data-ring=scale]');assert page.locator('[data-ring=scale]').get_attribute('aria-pressed')=='true'
  page.screenshot(path=out/f'{width}-large.jpg',quality=88)
  hit('[data-ring=scale]');assert page.locator('[data-ring=scale]').get_attribute('aria-pressed')=='false'
  page.screenshot(path=out/f'{width}-street.jpg',quality=88)
  assert page.evaluate('localStorage.ygo_active_duel_v1')==stable
  hit('[data-ring=close]');assert not errors,errors
  return dict(width=width,nativeAttack=True,hiddenDuringTargeting=True,largeReplay=True,preserved=True,errors=errors)
 except Exception:
  page.screenshot(path=out/f'{width}-failure.jpg',quality=85);raise
 finally:page.close()

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--url',default='http://127.0.0.1:5295/');p.add_argument('--samples',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--width',type=int,action='append');a=p.parse_args()
 assert urlsplit(a.url).hostname in ['localhost','127.0.0.1'];a.output.mkdir(parents=True,exist_ok=True)
 sample=json.loads(a.samples.read_text())[0];rows=[]
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for w in a.width or [1280,390]:
   rows.append(run(b,a.url.rstrip('/')+'/',sample,a.output,w));(a.output/'report.json').write_text(json.dumps(rows,indent=2));print(rows[-1],flush=True)
  b.close()
