"""Capture both Riding cameras through the actual city renderer at rest."""
import asyncio,pathlib,json,argparse
from playwright.async_api import async_playwright
async def main():
 parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295');parser.add_argument('--output',default='../v44-qa/riding-camera');args=parser.parse_args()
 out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  rows=[]
  for width,height in [(390,820),(1280,720)]:
   page=await browser.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
   await page.route('**/riding-eye44',lambda r:r.fulfill(content_type='text/html',body='<html style="width:100%;height:100%"><body style="width:100%;height:100%;margin:0;overflow:hidden"></body></html>'))
   await page.goto(args.url.rstrip('/')+'/riding-eye44')
   await page.evaluate('''async()=>{
    const {createCityStage}=await import('/src/ui/StarCityStage.js');const {freshCircuit}=await import('/src/content/StarCircuit.js');const {boardRiding}=await import('/src/content/StarRiding.js');
    const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block';document.body.append(canvas);
    const stage=createCityStage(canvas,freshCircuit(),true,innerWidth<700?'eco':'standard');stage.setTime('day');stage.setWeather('clear');await stage.ready();
    window.snap=(machine,first)=>{const p=boardRiding(machine);p.first=first;p.paused=true;for(let i=0;i<2;i++)stage.draw('riding',p,0,1,0,1/60);return stage.metrics();};window.stage=stage;
   }''')
   for machine in ['yusei-go','wheel-of-fortune']:
    for first in [False,True]:
     m=await page.evaluate('([m,f])=>snap(m,f)',[machine,first]);await page.screenshot(path=str(out/(str(width)+'-'+machine+'-'+('pilot' if first else 'chase')+'.jpg')),type='jpeg',quality=90);rows.append({'width':width,'height':height,'machine':machine,'first':first,'metrics':m})
   await page.evaluate('stage.dispose()');assert not errors,errors;await page.close()
  await browser.close()
 (out/'report.json').write_text(json.dumps(rows,indent=2));print(json.dumps(rows))
asyncio.run(main())
