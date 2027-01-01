#!/usr/bin/env python3
"""Check the four Toon poses and reference cameras through the actual public gallery."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

IDS=['53183600','65458948','91842653','38369349']
def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--url',default='http://127.0.0.1:5295/');parser.add_argument('--output',type=Path,required=True);parser.add_argument('--width',type=int,action='append');args=parser.parse_args();url=args.url.rstrip('/')+'/'
 assert urlsplit(url).hostname in ['localhost','127.0.0.1'];args.output.mkdir(parents=True,exist_ok=True)
 results=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  try:
   for width in args.width or [1280,390]:
    page=browser.new_page(viewport={'width':width,'height':1000 if width>=800 else 844},reduced_motion='reduce');page.set_default_timeout(90000);errors=[];failed=[]
    page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text)if m.type=='error'else None);page.on('requestfailed',lambda r:failed.append({'url':r.url,'error':r.failure}))
    page.goto(url,wait_until='networkidle');page.wait_for_selector('#start-modal:not(.hidden)');before=page.evaluate('JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>/deck|circuit|match/.test(k))))')
    page.locator('#btn-open-gallery').click();page.wait_for_selector('#mg-grid button');rows=[]
    for code in IDS:
     page.locator('#mg-query').fill(code);page.wait_for_selector('#mg-host[data-monster="'+code+'"]');page.locator('#mg-compare').click();page.wait_for_selector('#mg-model-host canvas');page.wait_for_function('!document.querySelector("#mg-model-status").textContent.includes("Chargement")')
     assert page.locator('#mg-model-reference').is_enabled() and page.locator('#mg-model-reference').is_checked()
     page.locator('#mg-model-panel').scroll_into_view_if_needed();page.locator('#mg-source img').evaluate('(img)=>img.decode()');page.screenshot(path=str(args.output/f'{width}-{code}-reference.jpg'),type='jpeg',quality=90)
     with page.expect_download() as downloaded:page.locator('#mg-model-export').click()
     evidence=json.loads(Path(downloaded.value.path()).read_text());assert evidence['cardId']==code and evidence['certifiedFidelity1to1'] is False and evidence['camera']['referencePreset']
     assert evidence['reference']['sha256'] and evidence['geometry']['vertices']>100
     angle=page.locator('#mg-model-host').get_attribute('data-token-atlas-angle');page.locator('#mg-model-right').click();assert page.locator('#mg-model-host').get_attribute('data-token-atlas-angle')!=angle
     page.locator('#mg-model-center').click();assert page.locator('#mg-model-host').get_attribute('data-token-atlas-angle')==angle
     page.locator('#mg-model-reference').uncheck();page.locator('#mg-model-reference').check();assert page.locator('#mg-model-host').get_attribute('data-token-atlas-angle')==angle
     assert page.locator('#monster-gallery-modal').evaluate('e=>e.scrollWidth<=e.clientWidth+1');page.locator('#mg-compare').click();assert page.locator('#mg-model-host canvas').count()==0
     rows.append(evidence);print(width,code,'source camera/export/rotate/reset OK',flush=True)
    page.locator('#mg-close').click();assert before==page.evaluate('JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>/deck|circuit|match/.test(k))))');assert not errors and not failed,(errors,failed)
    results.append({'width':width,'cards':rows,'errors':errors,'failedRequests':failed,'gameplayStorageUnchanged':True});page.close();(args.output/'report.json').write_text(json.dumps(results,indent=2)+'\n')
  finally:browser.close()
if __name__=='__main__':main()
