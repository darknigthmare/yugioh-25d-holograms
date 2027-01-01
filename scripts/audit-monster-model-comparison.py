"""Exercise the public illustration/model comparison and its export in Chromium."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width):
    page=browser.new_page(viewport=dict(width=width,height=844 if width<800 else 900),reduced_motion='reduce')
    page.set_default_timeout(90_000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:1000]) if m.type=='error' else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    print(width,'load',flush=True)
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_selector('#start-modal:not(.hidden)')
    before=page.evaluate('JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>/deck|circuit|match/.test(k))))')
    page.locator('#btn-open-gallery').click()
    print(width,'gallery',flush=True)
    page.wait_for_selector('#mg-grid button')
    rows=[]
    for code in ['53183600','28546905','70902743']:
        print(width,code,'select',flush=True)
        page.locator('#mg-query').fill(code)
        page.wait_for_selector('#mg-host[data-monster="'+code+'"]')
        assert page.locator('#mg-model-host canvas').count()==0
        if code == '53183600':
            # Fail only the studio's 2D context after WebGL initialization.
            # A failed constructor must release the base preview's listeners.
            page.evaluate("""() => {
              const proto=HTMLCanvasElement.prototype,original=proto.getContext;
              const host=document.querySelector('#mg-model-host');
              const add=host.addEventListener,remove=host.removeEventListener;
              const seen=window.previewFailure={added:0,removed:0,times:0};
              host.addEventListener=function(...args){seen.added++;return add.apply(this,args)};
              host.removeEventListener=function(...args){seen.removed++;return remove.apply(this,args)};
              proto.getContext=function(key,...args){
                if(key==='2d' && this.width===768 && this.height===768){
                  seen.times++;proto.getContext=original;return null;
                }
                return original.call(this,key,...args);
              };
            }""")
            page.locator('#mg-compare').click()
            page.wait_for_function("document.querySelector('#mg-model-status').textContent.includes('indisponible')")
            failure=page.evaluate("""() => {
              const host=document.querySelector('#mg-model-host');
              delete host.addEventListener;delete host.removeEventListener;
              return window.previewFailure;
            }""")
            assert failure['times']==1 and failure['added']==failure['removed']>0, failure
            assert page.locator('#mg-model-host canvas').count()==0
        page.locator('#mg-compare').click()
        print(width,code,'model',flush=True)
        page.wait_for_selector('#mg-model-host canvas')
        page.wait_for_function("!document.querySelector('#mg-model-status').textContent.includes('Chargement')")
        page.locator('#mg-model-right').click()
        angle=page.locator('#mg-model-host').get_attribute('data-token-atlas-angle')
        assert angle and float(angle)!=0
        with page.expect_download() as downloaded:page.locator('#mg-model-export').click()
        evidence=json.loads(Path(downloaded.value.path()).read_text())
        assert evidence['cardId']==code and evidence['certifiedFidelity1to1'] is False
        assert evidence['geometry']['vertices']>100
        assert evidence['reference']['path']=='/cards/cropped/'+code+'.jpg'
        assert evidence['reference']['sourceUrl']==f'https://images.ygoprodeck.com/images/cards_cropped/{code}.jpg'
        public=Path(__file__).resolve().parents[1]/'public'
        assert evidence['reference']['sha256']==sha256((public/evidence['reference']['path'][1:]).read_bytes()).hexdigest()
        # A full-front choice must be recorded as the displayed source, not a crop.
        page.locator('#mg-version').select_option(label='Carte complète')
        page.wait_for_selector('#mg-source img[src="/cards/reference/'+code+'.jpg"]')
        with page.expect_download() as downloaded:page.locator('#mg-model-export').click()
        full=json.loads(Path(downloaded.value.path()).read_text())
        assert full['reference']['path']=='/cards/reference/'+code+'.jpg'
        assert full['reference']['sourceUrl']==f'https://images.ygoprodeck.com/images/cards/{code}.jpg'
        assert full['reference']['sha256']==sha256((public/full['reference']['path'][1:]).read_bytes()).hexdigest()
        assert full['reference']['sha256']!=evidence['reference']['sha256']
        page.locator('#mg-version').select_option(index=0)
        page.locator('#mg-model-panel').scroll_into_view_if_needed()
        assert page.locator('#monster-gallery-modal').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.screenshot(path=str(output/f'{width}-{code}.jpg'))
        if code == '70902743':
            page.locator('#mg-query').fill('zzzzzzzzzzzzzzzzzzzzzzzzzzzzzz')
            page.wait_for_selector('#mg-reset:visible')
            assert page.locator('#mg-compare').is_disabled()
            assert page.locator('#mg-compare').get_attribute('aria-expanded')=='false'
        else:
            page.locator('#mg-compare').click()
        assert page.locator('#mg-model-host canvas').count()==0
        rows.append(dict(cardId=code,vertices=evidence['geometry']['vertices'],sourceExportCorrect=True,fullFrontExportCorrect=True,rotated=True,closed=True))
    page.locator('#mg-close').click()
    after=page.evaluate('JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>/deck|circuit|match/.test(k))))')
    assert before==after
    assert not errors,errors
    page.close()
    return dict(width=width,cards=rows,studioFailure=failure,emptyFilterDisposed=True,gameplayStorageUnchanged=True,errors=errors)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',default='http://127.0.0.1:5295')
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--width',type=int,action='append')
    args=parser.parse_args();args.url=args.url.rstrip('/')+'/'
    assert urlsplit(args.url).hostname in ['localhost','127.0.0.1']
    args.output.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        results=[]
        try:
            for width in args.width or [390,1280]:
                results.append(run(browser,args.url,args.output,width))
                (args.output/'report.json').write_text(json.dumps(results,indent=2))
        except Exception:
            import traceback
            traceback.print_exc()
            for context in browser.contexts:
                for page in context.pages:
                    try:page.screenshot(path=str(args.output/'failure.jpg'),timeout=10_000)
                    except Exception:pass
            raise
        finally:browser.close()
