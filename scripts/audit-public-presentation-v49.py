"""Exercise public V49 references, exports and city controls, including compiled builds."""
import argparse,json,hashlib,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--url',required=True);parser.add_argument('--output',required=True);args=parser.parse_args()
OUT=Path(args.output);OUT.mkdir(parents=True,exist_ok=True);URL=args.url.rstrip('/')+'/'
report={'tokens':[],'gallery':[],'ren':[]}
def digest(data):return hashlib.sha256(data).hexdigest()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 try:
  for width in [390,1280]:
   page=browser.new_page(viewport={'width':width,'height':844 if width==390 else 900},reduced_motion='reduce');page.set_default_timeout(120000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
   page.goto(URL,wait_until='domcontentloaded');page.locator('#btn-open-token-atlas').click();page.locator('#token-atlas-search').wait_for();page.select_option('#token-atlas-kind','duel')
   summary=page.locator('#token-atlas-summary').inner_text();assert '143' in summary,summary
   page.select_option('#token-atlas-source','missing');assert '97' in page.locator('#token-atlas-results').inner_text()
   page.select_option('#token-atlas-source','all');rows=[]
   for code in ['1799465','26364382','92907249']:
    page.fill('#token-atlas-search',code);detail=page.locator('#token-atlas-detail');assert detail.get_attribute('data-token-card-id')==code
    assert not page.locator('#token-atlas-media img').count();assert 'indisponible' in page.locator('#token-atlas-media').inner_text()
    secondary=detail.locator('.token-atlas-game-reference');assert secondary.count()==1
    assert secondary.get_attribute('open') is None;secondary.locator('summary').click();assert secondary.get_attribute('open') is not None
    img=secondary.locator('img');img.evaluate('e=>e.decode()');assert img.evaluate('e=>e.naturalWidth>0&&e.naturalHeight>0')
    assert 'Version de jeu vidéo' in secondary.inner_text();assert secondary.locator('a').get_attribute('href').startswith('https://yugipedia.com/')
    assert not page.locator('#token-atlas-modal canvas').count()
    layout=page.evaluate("() => [...document.querySelectorAll('.token-atlas-dialog,.token-atlas-detail,.token-atlas-body,.token-atlas-tools,.token-atlas-card,.token-atlas-game-reference')].every(e=>e.scrollWidth<=e.clientWidth+1)");assert layout
    if code=='1799465':
     page.locator('#token-atlas-creator').click();g=page.locator('#token-atlas-generator img');g.evaluate('e=>e.decode()');assert g.get_attribute('src')=='/tokens/generators/1799464.jpg'
    secondary.scroll_into_view_if_needed();path=OUT/f'token-{code}-{width}.jpg';page.screenshot(path=str(path),type='jpeg',quality=78)
    rows.append({'code':code,'optionalDetails':True,'image':img.get_attribute('src'),'decoded':True,'noPrimaryArt':True,'noOverflow':layout,'captureSha256':digest(path.read_bytes())})
   assert not errors,errors;report['tokens'].append({'width':width,'properArt':143,'missingArt':97,'noCanvas':True,'generatorPreserved':True,'rows':rows,'errors':errors});page.locator('#token-atlas-close').click()
   page.locator('#btn-open-gallery').click();page.wait_for_selector('#mg-grid button');exports=[]
   def export_current():
    with page.expect_download() as downloaded:page.locator('#mg-model-export').click()
    value=json.loads(Path(downloaded.value.path()).read_text());img=page.locator('#mg-source img');display=img.get_attribute('src');assert value['reference']['path']==display
    raw=page.request.get(URL.rstrip('/')+display).body();assert value['reference']['sha256']==digest(raw),(value['reference'],digest(raw));return value
   for code in ['14558127','89631139']:
    page.fill('#mg-query',code);page.wait_for_selector('#mg-host[data-monster="'+code+'"]');assert page.locator('#mg-compare').is_enabled()
    page.locator('#mg-compare').click();page.wait_for_selector('#mg-model-host canvas');page.wait_for_function("!document.querySelector('#mg-model-status').textContent.includes('Chargement')")
    for label in ['Variante 1','Carte complète','Illustration']:
     page.select_option('#mg-version',label=label);page.locator('#mg-source img').evaluate('e=>e.decode()');value=export_current();value['selectedLabel']=label;exports.append(value)
     if label=='Variante 1' and code=='14558127':
      assert value['reference']['sha256']=='aecf25861cc60c1fd065d1977a085e87b1b22766058e689e9794bbb58bf6bd90';assert value['reference']['sourceUrl']=='https://images.ygoprodeck.com/images/cards_cropped/14558128.jpg'
      page.locator('#mg-model-panel').scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'ash-variant-{width}.jpg'),type='jpeg',quality=78)
     if label=='Variante 1' and code=='89631139':assert value['reference']['sourceUrl'].endswith('/89631140.jpg')
     assert value['certifiedFidelity1to1'] is False
    page.locator('#mg-compare').click();assert not page.locator('#mg-model-host canvas').count()
   assert not errors,errors;report['gallery'].append({'width':width,'exports':exports,'errors':errors});page.locator('#mg-close').click();page.close();print('tokens+gallery',width,'passed',flush=True)
  for width in [390,1280]:
   page=browser.new_page(viewport={'width':width,'height':820 if width==390 else 790},reduced_motion='reduce');page.set_default_timeout(120000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
   saved={'format':'star-circuit','version':1,'intro':True,'deck':'tribute-investment','finish':'classic','discoveries':[],'spot':{'x':0,'z':10},'history':[]}
   page.add_init_script('localStorage.setItem("ygo_star_circuit_v1",'+json.dumps(json.dumps(saved))+');localStorage.setItem("ygo_city_quality","eco");localStorage.setItem("ygo_real_resolution","eco");')
   def cmd(name):page.locator('#city-modal [data-city="'+name+'"]:visible').last.click()
   page.goto(URL,wait_until='domcontentloaded');page.locator('#btn-city').click();cmd('map');cmd('ride-enter');picker=page.locator('[data-ride-machine]');picker.wait_for();assert picker.locator('option').count()==88
   picker.select_option('ren-first');assert page.evaluate('localStorage.getItem("ygo_riding_machine_v1")')=='ren-first';cmd('ride-exit');cmd('map');cmd('ride-enter');assert picker.input_value()=='ren-first'
   rules=page.locator('.ride-rules');rules.locator('summary').click();img=rules.locator('.ride-source-reference img');img.evaluate('e=>e.decode()');assert img.get_attribute('src')=='/places/runners/Ren_rescues_Sora.png';assert 'Couleurs non documentées' in rules.inner_text();rules.locator('summary').click()
   cmd('ride-inspect');assert page.locator('[data-city=ride-view]').inner_text()=='Masquer le pilote';cmd('ride-view');assert page.locator('[data-city=ride-view]').inner_text()=='Afficher le pilote';cmd('ride-view');assert page.locator('[data-city=ride-view]').inner_text()=='Masquer le pilote';page.wait_for_function('document.querySelector("[data-ride-dimensions]")?.textContent.includes(" m")');views=[]
   for angle in range(4):
    cmd('ride-angle-'+str(angle));page.wait_for_timeout(120);assert not page.evaluate('document.documentElement.scrollWidth>innerWidth');path=OUT/f'ren-inspection-{angle}-{width}.jpg';page.screenshot(path=str(path),type='jpeg',quality=80);views.append({'angle':angle,'dimensions':page.locator('[data-ride-dimensions]').inner_text(),'captureSha256':digest(path.read_bytes())})
   assert not errors,errors;report['ren'].append({'width':width,'options':88,'machine':'ren-first','persistedOnReentry':True,'referenceDecoded':True,'views':views,'errors':errors});page.close();print('ren',width,'passed',flush=True)
  report['passed']=True
 except Exception as e:
  report['passed']=False;report['failure']=str(e);report['traceback']=traceback.format_exc();print(report['traceback'],flush=True)
  for context in browser.contexts:
   for page in context.pages:
    try:page.screenshot(path=str(OUT/'failure.jpg'),type='jpeg',quality=75)
    except:pass
 finally:
  (OUT/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');browser.close()
if not report['passed']:raise SystemExit(1)
print(json.dumps({'widths':2,'tokens':sum(len(r['rows']) for r in report['tokens']),'exports':sum(len(r['exports']) for r in report['gallery']),'renViews':sum(len(r['views']) for r in report['ren']),'passed':True}))
