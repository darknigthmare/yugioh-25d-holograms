"""Concede a genuine rescue Duel, then import the three real native wins."""
import argparse,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser();p.add_argument('--url',default='http://127.0.0.1:5295/');p.add_argument('--proofs',type=Path,required=True);p.add_argument('--circuit',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
assert urlsplit(a.url).hostname in ['localhost','127.0.0.1'];a.url=a.url.rstrip('/')+'/';a.output.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport=dict(width=320,height=820),has_touch=True,reduced_motion='reduce');page.set_default_timeout(120_000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(a.url) else r.abort())
 root=page.locator('#city-modal')
 def mode(name):page.locator('#city-modal[data-view="'+name+'"]:visible').wait_for();print(name,flush=True)
 def cmd(name):root.locator('[data-city="'+name+'"]:visible').last.tap()
 try:
  page.goto(a.url,wait_until='domcontentloaded')
  city=dict(format='star-circuit',version=1,intro=True,deck='tribute-investment',finish='classic',discoveries=[],spot=dict(x=0,z=10),history=[])
  page.evaluate("""({city,proof})=>{localStorage.ygo_star_circuit_v1=JSON.stringify(city);localStorage.ygo_soul_cards_v1=proof;localStorage.ygo_city_quality='eco';localStorage.ygo_real_resolution='eco'}""",dict(city=city,proof=a.proofs.read_text()))
  page.reload(wait_until='domcontentloaded');page.locator('#btn-city').tap();mode('map');cmd('souls');mode('soul')
  root.locator('[data-city=soul-duel]').wait_for();assert '0/3' in root.text_content()
  cmd('soul-duel');mode('prepare');root.locator('[name=city-deck][value=tribute-investment]').check();cmd('duel')
  page.locator('#player-hand .card-entity:visible').first.wait_for()
  assert 'SOLOMON' in page.locator('#campaign-duel-status').inner_text().upper()
  assert 'PEGASUS' in page.locator('#opponent-label').inner_text()
  page.locator('#btn-reset').tap();page.locator('#gameover-modal:visible').wait_for();page.locator('#btn-result-city').tap();mode('soul')
  assert '0/3' in root.text_content() and 'Âme scellée' in root.text_content()
  ledger=page.evaluate('JSON.parse(localStorage.ygo_star_circuit_v1)');assert ledger['history'][-1]['winner']=='opponent'
  assert ledger['spot']==city['spot'] and ledger['deck']==city['deck']
  page.screenshot(path=a.output/'defeat-rematch.jpg',quality=86)
  cmd('soul-close');mode('battle-city');cmd('walk');mode('map');cmd('account');mode('account')
  root.locator('input[type=file]').set_input_files(str(a.circuit));mode('map');cmd('souls');mode('soul')
  assert '3/3' in root.text_content() and 'Âme libérée' in root.text_content()
  for who in ['solomon','mokuba','kaiba']:
   cmd('soul-open-'+who);assert 'Âme libérée' in root.text_content();page.screenshot(path=a.output/(who+'-rescued.jpg'),quality=86)
  progress=page.evaluate('JSON.parse(localStorage.ygo_soul_cards_v1)');assert 'rescued' not in progress
  assert not errors,errors
  (a.output/'report.json').write_text(json.dumps(dict(width=320,nativeSurrender=True,rematch=True,importedNativeWins=3,rescued=3,preservedBookmark=True,errors=errors),indent=2))
 finally:page.close();b.close()
