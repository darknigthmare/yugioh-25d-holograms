"""Render the bounded D-Wheel catalogue through the real city stage."""
import argparse,asyncio,json,pathlib
from playwright.async_api import async_playwright

async def main():
 parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295');parser.add_argument('--output',default='../v45-qa/riding-fleet');parser.add_argument('--ids');args=parser.parse_args()
 out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True);rows=[]
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for mode,width,height in [('eco',390,620),('standard',740,450)]:
   target=out/mode;target.mkdir(exist_ok=True)
   page=await browser.new_page(viewport={'width':width,'height':height});page.set_default_timeout(120000);errors=[]
   page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
   await page.route('**/riding-fleet45',lambda r:r.fulfill(content_type='text/html',body='<html style="width:100%;height:100%"><body style="width:100%;height:100%;margin:0;overflow:hidden"></body></html>'))
   await page.goto(args.url.rstrip('/')+'/riding-fleet45')
   machines=await page.evaluate('''async mode=>{
    const {createCityStage}=await import('/src/ui/StarCityStage.js');const {freshCircuit}=await import('/src/content/StarCircuit.js');const {ridingMachines,boardRiding}=await import('/src/content/StarRiding.js');
    const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block';document.body.append(canvas);
    const stage=createCityStage(canvas,freshCircuit(),true,mode);stage.setTime('day');stage.setWeather('clear');await stage.ready();
    window.snap=(machine,first)=>{const p=boardRiding(machine);p.first=first;p.paused=true;for(let i=0;i<2;i++)stage.draw('riding',p,0,1,0,1/60);return stage.metrics();};window.stage=stage;
    return ridingMachines.map(({id,name,family,owner,series})=>({id,name,family,owner,series}));
   }''',mode)
   if args.ids:machines=[m for m in machines if m['id'] in args.ids.split(',')]
   for i,machine in enumerate(machines):
    for first in [False,True]:
     metrics=await page.evaluate('([m,f])=>snap(m,f)',[machine['id'],first]);file=machine['id']+('-pilot' if first else '-chase')+'.jpg'
     await page.screenshot(path=str(target/file),type='jpeg',quality=78)
     assert metrics['calls']>0 and metrics['triangles']>0
     assert not errors,errors
     rows.append({**machine,'mode':mode,'first':first,'metrics':metrics,'file':mode+'/'+file})
    if i%10==0:print(mode,i+1,'/',len(machines),flush=True)
   await page.evaluate('stage.dispose()');await page.close()
  await browser.close()
 (out/'report.json').write_text(json.dumps(rows,indent=2))
 cards=''.join('<figure><img loading="lazy" src="'+r['file']+'"><figcaption>'+r['name']+' · '+r['mode']+' · '+('pilote' if r['first'] else 'extérieur')+'</figcaption></figure>' for r in rows)
 (out/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>Contrôle D-Wheels V45</title><style>body{background:#102436;color:#edf8ff;font:14px Arial;margin:20px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:15px}figure{margin:0}img{width:100%;height:240px;object-fit:contain;background:#08121f}figcaption{padding:7px}</style><h1>Catalogue D-Wheels V45</h1><p>Vues du moteur de ville. Reconstitutions géométriques, fidélité visuelle à valider.</p><main>'+cards+'</main>')
 print(json.dumps({'views':len(rows),'models':len(set(r['id'] for r in rows)),'qualities':2,'errors':0}))
asyncio.run(main())
