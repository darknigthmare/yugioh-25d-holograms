#!/usr/bin/env python3
"""Compare actual Pegasus geometry to bf00051 and the unchanged local JPEGs."""
import argparse
import hashlib
import importlib.util
import json
import math
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('reference_model_audit',ROOT/'scripts/audit-popular-staples-models-2026-10-08.py')
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
base.BASELINE='bf00051'
CARDS={
 '53183600':'Blue-Eyes Toon Dragon','65458948':'Toon Mermaid','91842653':'Toon Summoned Skull',
 '38369349':'Manga Ryu-Ran','64631466':'Relinquished','63519819':'Thousand-Eyes Restrict',
 '27125110':'Thousand-Eyes Idol','38247752':'Dark-Eyes Illusionist','59383041':'Toon Alligator',
 '65570596':'Red Archery Girl','55763552':'Dragon Piper','88979991':'Killer Needle',
 '62762898':'Parrot Dragon','99261403':'Dark Rabbit','28546905':'Illusionist Faceless Mage','2964201':'Ryu-Ran',
 '60800381':'Junk Warrior','70902743':'Red Dragon Archfiend'}
start=base.HTML.index('const fixtures=')+len('const fixtures=')
end=base.HTML.index(';const card=',start)
base.HTML=base.HTML[:start]+json.dumps({id:{'name':name,'type':'Effect Monster'}for id,name in CARDS.items()})+base.HTML[end:]
base.HTML=base.HTML.replace('b8e216c','bf00051').replace('Cartes emblématiques','Pegasus · volumes illustrés')

def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output-dir',default='/workspace/v48-qa/pegasus-models');parser.add_argument('--ids',nargs='*');args=parser.parse_args()
 output=Path(args.output_dir);output.mkdir(parents=True,exist_ok=True)
 ids=args.ids or list(CARDS);errors=[];failed=[];measurements=[];releases=[];captures=[];preserved=[]
 source_hashes=base.module_dependencies()
 art={id:{kind:base.art_metadata(f'public/cards/{kind}/{id}.jpg')for kind in ['cropped','reference','small']}for id in ids}
 server=base.Server(('127.0.0.1',0),base.Handler);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 try:
  with sync_playwright() as driver:
   browser=driver.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   page=browser.new_page(viewport={'width':1260,'height':800},device_scale_factor=1)
   page.on('pageerror',lambda error:errors.append(str(error)))
   page.on('console',lambda msg:errors.append(msg.text)if msg.type=='error'else None)
   page.on('requestfailed',lambda request:failed.append({'url':request.url,'failure':request.failure}))
   for id in ids:
    page.goto(f'http://127.0.0.1:{server.server_port}/__model_wave__?id={id}',wait_until='networkidle');page.wait_for_function('window.auditReady === true')
    page.locator('#source').evaluate('(i)=>i.decode()');page.locator('#printed').evaluate('(i)=>i.decode()')
    if not preserved:
     preserved=page.evaluate('(ids)=>window.audit.preservation(ids)',['89631139','74677422','23995346','46986414','63977008','44508094'])
     assert all(row['equal']for row in preserved),'An existing classic geometry/material changed'
    initial=page.evaluate('window.audit.measurements()');versions={v['version']:v['geometryVersions']for v in initial}
    for angle,progress,label in [('front',0,'front'),('three-quarter',0,'three-quarter'),('three-quarter',.4,'attack')]:
     page.evaluate('([a,p])=>window.audit.draw(a,p)',[angle,progress]);values=page.evaluate('window.audit.measurements()')
     after=next(v for v in values if v['version']=='after')
     assert after['drawCalls']<=5 and after['triangles']<=80000
     assert after['textureMaps']==0 and after['referenceArt'].endswith('/'+id+'.jpg')
     assert after['renderTriangles']==after['triangles']
     assert all(v['geometryVersions']==versions[v['version']]for v in values)
     assert all(math.isfinite(n)for n in after['pose']+after['life']+after['bounds'])
     filename=id+'-'+label+'.jpg';page.screenshot(path=str(output/filename),type='jpeg',quality=84)
     captures.append({'cardId':id,'pose':label,'file':filename,'sha256':sha(output/filename)})
     measurements.append({'cardId':id,'pose':label,'models':values})
    defense=page.evaluate('window.audit.defenseMetrics()');assert defense['drawCalls']<=5 and defense['renderTriangles']==defense['triangles']
    release=page.evaluate('window.audit.dispose()');releases.append({'cardId':id,'results':release})
    assert all(r['geometryDisposals']==r['geometryCount']and r['materialDisposals']==r['materialCount']and r['gpuAfterRelease']['geometries']==0 and r['gpuAfterRelease']['textures']==0 and r['rigDisposed']for r in release)
    print(id,CARDS[id],after['triangles'],'triangles',flush=True)
   browser.close()
 finally:server.shutdown();server.server_close()
 assert source_hashes==base.module_dependencies(),'Sources changed during audit'
 assert not errors and not failed,(errors,failed)
 # Compact QA contact sheet only; no game asset is edited or generated.
 sheet=Image.new('RGB',(1260,math.ceil(len(ids)/3)*280),'#101923');draw=ImageDraw.Draw(sheet)
 for i,id in enumerate(ids):
  x=i%3*420;y=i//3*280;draw.text((x+8,y+5),CARDS[id],fill='#e9eef4')
  source=Image.open(ROOT/f'public/cards/cropped/{id}.jpg').resize((190,190));shot=Image.open(output/f'{id}-front.jpg');model=shot.crop((793,139,1231,699)).resize((205,262))
  sheet.paste(source,(x+4,y+38));sheet.paste(model,(x+207,y+18))
 sheet.save(output/'contact-sheet.jpg',quality=90)
 report={'ok':True,'baseline':'bf00051','models':len(ids),'captures':captures,'measurements':measurements,'sourceFiles':source_hashes,'referenceArt':art,'releases':releases,'preservedClassics':preserved,'browserErrors':errors,'failedRequests':failed,'limits':['Single frontal source illustration; hidden surfaces interpreted.','Dedicated card geometry is not a measured 1:1 reconstruction.','Audit uses the actual factory, GPU attack rig and defense geometry; no native game is fabricated.','Preservation hashes compare static geometry attributes and material properties; the jaw shader now permits a custom axis with its old X-axis default.','No new music, source artwork, card identity or playable rule was generated.']}
 (output/'measurements.json').write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps({'models':len(ids),'captures':len(captures),'maxTriangles':max(v['triangles']for m in measurements for v in m['models']if v['version']=='after'),'errors':errors,'failedRequests':failed}))

if __name__=='__main__':main()
