"""Exercise catalogue selection, preferences and exhibition callbacks."""
import ast,asyncio,json,pathlib,argparse
from playwright.async_api import async_playwright
module=ast.parse(pathlib.Path(__file__).with_name('audit-riding-render.py').read_text());HTML=ast.literal_eval(next(n.value for n in module.body if isinstance(n,ast.Assign) and any(isinstance(x,ast.Name) and x.id=='HTML' for x in n.targets)))
async def main():
 parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:5295');parser.add_argument('--output',default='../v45-qa/riding-ui');args=parser.parse_args();out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True);rows=[]
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for width,height in [(390,820),(1280,720)]:
   page=await browser.new_page(viewport={'width':width,'height':height},has_touch=width<600);errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None);page.set_default_timeout(120000)
   await page.route('**/riding45-ui.html',lambda route:route.fulfill(content_type='text/html',body=HTML));await page.goto(args.url.rstrip('/')+'/riding45-ui.html');await page.wait_for_function('window.qa?.visit?.state!=null')
   ids=await page.locator('[data-ride-machine] option').evaluate_all('xs=>xs.map(i=>i.value)');assert len(ids)==88
   tested=ids if width==390 else ['yusei-go','wheel-of-fortune','blackbird','delta-eagle','trinidart-ouroboros','leo-wheelie','tk2000ps','ren-first']
   for i,id in enumerate(tested):
    await page.locator('[data-ride-machine]').select_option(id);await page.evaluate('qa.advance(0)');s=await page.evaluate('qa.state()');assert s['machine']==id and s['paused'] and s['speed']==0
    assert await page.evaluate('localStorage.getItem("ygo_riding_machine_v1")')==id
    if i%10==0:print(width,i+1,'/',len(tested),flush=True)
   await page.locator('[data-city="ride-view"]').click();assert (await page.evaluate('qa.state()'))['first'];await page.screenshot(path=str(out/f'{width}-catalogue.jpg'),type='jpeg',quality=85)
   await page.evaluate('qa.visit.enter()');assert (await page.evaluate('qa.state()'))['machine']==tested[-1]
   await page.locator('[data-city="ride-duel"]').click();assert (await page.evaluate('qa.counts()'))['challenge']==1
   memory=await page.evaluate('qa.renderer.info.memory');await page.evaluate('qa.close()');assert not errors,errors;rows.append({'width':width,'height':height,'options':len(ids),'choices':len(tested),'callbacks':1,'memory':memory,'errors':0});await page.close()
  await browser.close()
 (out/'report.json').write_text(json.dumps(rows,indent=2));print(json.dumps(rows))
asyncio.run(main())
