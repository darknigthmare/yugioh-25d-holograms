"""Exercise the shared-field Tag client through real UI choices and saved replays."""
import argparse,json,re,subprocess
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright

def run(browser,url,output,width,flat=False):
 page=browser.new_page(viewport=dict(width=width,height=820 if width<800 else 790),has_touch=width<800,is_mobile=width<800,reduced_motion='reduce')
 page.set_default_timeout(90_000);errors=[];failed=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text[:1000]) if m.type=='error' and not(flat and 'webgl' in m.text.lower()) else None)
 page.on('requestfailed',lambda r:failed.append(dict(url=r.url,error=r.failure)) if r.url.startswith(url) else None)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 if flat:page.add_init_script("""{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.includes('webgl')?null:g.call(this,t,...a)}}""")
 page.goto(url,wait_until='networkidle')
 page.wait_for_selector('#start-modal:not(.hidden)')
 fixture=subprocess.check_output(['node','--input-type=module','-e',"import{freshCircuit,encodeCircuit}from'./src/content/StarCircuit.js';const s=freshCircuit();s.intro=true;console.log(encodeCircuit(s));"],cwd=Path(__file__).resolve().parents[1],text=True).strip()
 page.evaluate("raw=>{localStorage.setItem('ygo_star_circuit_v1',raw);localStorage.removeItem('ygo_tag_shared_v1');localStorage.setItem('ygo_city_quality','eco')}",fixture)
 root=page.locator('#city-modal')
 def press(b):
  if width<800:b.tap()
  else:b.focus();b.press('Enter')
 def hit(id):press(root.locator('[data-city="'+id+'"]:visible').last)
 def select_locally(node):
  nonlocal continuity_checks
  node.scroll_into_view_if_needed()
  if width>=800:node.focus()
  before=root.locator('.city-layer').evaluate('e=>e.scrollTop')
  identity=node.get_attribute('data-city')
  press(node)
  after=root.locator('.city-layer').evaluate('e=>e.scrollTop')
  assert abs(after-before)<2,('selection scroll moved',before,after)
  if width>=800:assert page.evaluate('document.activeElement.dataset.city')==identity,'selection keyboard focus moved'
  continuity_checks+=1
 def city():
  print(width,'city',flush=True);page.reload(wait_until='networkidle');page.wait_for_selector('#start-modal:not(.hidden)');press(page.locator('#btn-city'));page.wait_for_selector('#city-modal[data-view="'+('map' if flat else 'walk')+'"]')
  if not flat:hit('map')
  hit('tag');page.wait_for_selector('.tag-seats')
 try:
  city()
 except Exception:
  print(json.dumps(dict(width=width,view=root.get_attribute('data-view'),visible=root.is_visible(),errors=errors,failed=failed)),flush=True);page.screenshot(path=str(output/f'{width}-entry-failure.jpg'));page.close();raise
 bookmark=page.evaluate("localStorage.getItem('ygo_star_circuit_v1')")
 for i in range(4):root.locator('[name=tag-deck-'+str(i)+']').select_option('link-exchange')
 print(width,'starting',flush=True);hit('tag-start');page.wait_for_selector('[data-city=tag-claim]')
 assert root.locator('.tag-hand').count()==0
 seats=set();turns=[];decisions=0;summoned=set();links=set();placements=0;extra_placements=0;shared_seen=0;attacks=0;attack_complete=False;shared_shot=False;continuity_checks=0
 for n in range(240):
  claim=root.locator('[data-city=tag-claim]:visible')
  if claim.count():
   assert root.locator('.tag-hand').count()==0
   hit('tag-claim')
  panel=root.locator('.tag-panel');seat=int(panel.get_attribute('data-tag-seat'));turn=int(panel.get_attribute('data-tag-turn'));kind=panel.get_attribute('data-tag-kind')
  seats.add(seat)
  print(width,n,turn,seat,kind,flush=True)
  assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(width,kind,'overflow')
  assert re.search(r'TOUR\s*\d+\s*·\s*\S+',panel.locator('header small').inner_text(),re.I),'missing phase label'
  assert root.locator('.tag-shared-zones>div>.tag-card').count()==2
  for row in root.locator('.tag-zones[data-tag-location="4"]').all():
   team=int(row.get_attribute('data-tag-team'));indices=row.evaluate('e=>[...e.children].map(c=>+c.dataset.nativeSequence)')
   assert indices==([0,1,2,3,4] if team==seat>>1 else [4,3,2,1,0]),indices
  for i,node in enumerate(root.locator('.tag-shared-zones>div>.tag-card').all()):
   team=int(node.get_attribute('data-native-team'));sequence=int(node.get_attribute('data-native-sequence'))
   assert sequence==(5+i if team==seat>>1 else 6-i),(team,sequence,i,seat)
  current_links=root.locator('.tag-shared [data-code="77637979"]').count()
  shared_seen=max(shared_seen,current_links)
  attack_complete=attack_complete or attacks>0 and root.locator('.tag-board [data-native-location="16"][data-code="77637979"]').count()==2
  if current_links==2 and not shared_shot:
   page.screenshot(path=str(output/f'{width}-shared.jpg'));shared_shot=True
  if kind=='SELECT_IDLECMD':
   if not turns or turns[-1]['turn']!=turn:turns.append(dict(turn=turn,seat=seat))
   if turn>=13:break
   normal=root.get_by_role('button',name=re.compile(r'^Invoquer ·'))
   if seat not in summoned and normal.count():
    press(normal.first);summoned.add(seat);decisions+=1;continue
   link=root.locator('.tag-field').last.locator('[data-city^="tag-action-"]').filter(has_text='Invocation Spéciale · LANphorhynchus')
   if seat>>1 not in links and link.count():
    summary=root.locator('.tag-field').last.locator('summary').filter(has_text='Votre Extra Deck et piles publiques')
    if not summary.evaluate('e=>e.parentElement.open'):press(summary)
    press(link.first);links.add(seat>>1);decisions+=1;continue
   battle=root.get_by_role('button',name='Battle Phase',exact=True)
   if not attacks and current_links==2 and battle.count():b=battle.last
   else:b=root.get_by_role('button',name='Fin du tour',exact=True).last
  elif kind=='SELECT_BATTLECMD':
   strike=root.locator('.tag-shared [data-city^="tag-action-"]').filter(has_text='Attaquer ·')
   if not attacks and strike.count():b=strike.first;attacks+=1
   else:b=root.get_by_role('button',name='Fin du tour',exact=True).last
  elif kind=='SELECT_CHAIN':
   assert any(not t.strip().upper().startswith('PASSER') for t in root.locator('.tag-choice button').all_inner_texts()),'empty chain exposed to a participant'
   b=root.get_by_role('button',name='PASSER',exact=False).last
  elif kind=='SELECT_PLACE':
   extra=root.locator('.tag-shared [data-city^="tag-choice-"],.tag-shared [data-city^="tag-select-"]')
   choices=extra if extra.count() else root.locator('.tag-zones [data-city^="tag-choice-"],.tag-zones [data-city^="tag-select-"]')
   assert choices.count(),root.inner_text()
   if extra.count():extra_placements+=1
   placements+=1;b=choices.last if extra.count() and width>=800 else choices.first
   selected=b.get_attribute('data-city').startswith('tag-select-')
   if selected:select_locally(b)
   else:press(b)
   if selected:press(root.locator('.tag-choice [data-city^="tag-confirm"]'))
   decisions+=1;continue
  elif kind=='SELECT_POSITION':b=root.locator('.tag-choice [data-city^="tag-choice-"]').first
  elif kind=='SELECT_UNSELECT_CARD':
   confirm=root.locator('.tag-choice button').filter(has_text=re.compile(r'^CONFIRMER',re.I))
   b=confirm.first if confirm.count() else root.locator('.tag-choice button').filter(has_text=re.compile(r'^AJOUTER',re.I)).first
  elif kind=='SELECT_CARD':
   buttons=root.locator('.tag-choice [data-city^="tag-select-"]')
   # Both public battle targets and the active participant's hand limit use native candidates.
   for i in range(8):
    if i:buttons=root.locator('.tag-choice [data-city^="tag-select-"]')
    b=buttons.nth(i);same=root.locator('.tag-board [data-city="'+b.get_attribute('data-city')+'"]');select_locally(same.first if same.count() else b);confirm=root.locator('.tag-choice [data-city^="tag-confirm"]')
    before=page.evaluate("localStorage.getItem('ygo_tag_shared_v1')")
    press(confirm);after=page.evaluate("localStorage.getItem('ygo_tag_shared_v1')")
    if before!=after:break
   decisions+=1;continue
  else:raise AssertionError((kind,root.inner_text()))
  press(b);decisions+=1
 assert seats=={0,1,2,3},seats
 assert summoned=={0,1,2,3} and links=={0,1},(summoned,links)
 assert placements>=6 and extra_placements==2 and shared_seen==2,(placements,extra_placements,shared_seen)
 assert attacks==1 and attack_complete,(attacks,attack_complete)
 assert [x['seat'] for x in turns[:4]]==[0,2,1,3],turns
 page.screenshot(path=str(output/f'{width}-board.jpg'))
 counts=re.search(r'(\d+) choix humains · (\d+) fenêtres',root.locator('.tag-panel>details').text_content())
 assert counts and int(counts.group(1))==decisions
 automatic_passes=int(counts.group(2));assert automatic_passes>0
 hit('tag-hide');assert root.locator('.tag-hand').count()==0
 assert root.locator('.tag-panel').get_attribute('data-tag-private-seat') is None
 raw=page.evaluate("localStorage.getItem('ygo_tag_shared_v1')");assert raw
 human_responses=len(json.loads(raw)['steps']);assert human_responses==decisions,(human_responses,decisions)
 hit('tag-close');hit('map') if not flat else None
 city();hit('tag-resume');page.wait_for_selector('[data-city=tag-claim]');assert root.locator('.tag-hand').count()==0
 assert int(root.locator('.tag-panel').get_attribute('data-tag-turn'))==turn
 hit('tag-claim')
 with page.expect_download() as download:hit('tag-save')
 saved=download.value.path();assert Path(saved).read_text()==raw
 hit('tag-close');city()
 with page.expect_file_chooser() as picker:hit('tag-import')
 picker.value.set_files(dict(name='tag.json',mimeType='application/json',buffer=raw.encode()))
 page.wait_for_selector('[data-city=tag-claim]');assert int(root.locator('.tag-panel').get_attribute('data-tag-turn'))==turn
 assert page.evaluate("localStorage.getItem('ygo_star_circuit_v1')")==bookmark
 assert not errors,errors
 page.screenshot(path=str(output/f'{width}-curtain.jpg'));page.close()
 return dict(width=width,flat=flat,participants=sorted(seats),firstFourTurns=turns[:4],decisions=decisions,normalSummoners=sorted(summoned),linkTeams=sorted(links),placements=placements,extraPlacements=extra_placements,sharedExtras=shared_seen,attacks=attacks,attackComplete=attack_complete,keyboard=width>=800,continuityChecks=continuity_checks,humanResponses=human_responses,automaticPasses=automatic_passes,resume=True,export=True,imported=True,curtainPrivate=True,circuitPreserved=True,errors=errors)

def checked_run(browser,url,output,width,flat=False):
 try:return run(browser,url,output,width,flat)
 except Exception:
  for context in browser.contexts:
   for page in context.pages:
    modal=page.locator('#city-modal')
    print(json.dumps(dict(width=width,view=modal.get_attribute('data-view'),visible=modal.is_visible())),flush=True)
    page.screenshot(path=str(output/f'{width}-failure.jpg'))
  raise
 finally:
  for context in browser.contexts:context.close()

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--url',default='http://127.0.0.1:5295');p.add_argument('--output',type=Path,required=True);p.add_argument('--width',type=int,action='append');p.add_argument('--flat',action='store_true');a=p.parse_args();a.url=a.url.rstrip('/')+'/';assert urlsplit(a.url).hostname in ['localhost','127.0.0.1'];a.output.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  rows=[]
  for w in a.width or [320,390,1280]:
   rows.append(checked_run(b,a.url,a.output,w,a.flat));(a.output/'report.json').write_text(json.dumps(rows,indent=2))
  b.close()
