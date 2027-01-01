"""Check all three entry points, offline covers and focus in a fresh profile."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(page, url, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function("document.querySelector('#city-summary')?.textContent.includes('Dôme') && document.readyState==='complete'")
    page.evaluate("document.fonts.ready")
    hub = page.locator('#start-modal')
    assert hub.locator('.campaign-hub button').count() == 3
    for target in ['#btn-locators','#btn-city','#btn-story']:
        assert hub.locator(target).is_enabled()
    cards = hub.locator('.campaign-hub .campaign-entry')
    assert cards.evaluate_all("""async nodes=>{
       const list=nodes.map(n=>getComputedStyle(n,'::before').backgroundImage.match(/url\\("([^"]+)"\\)/)[1]);
       if(new Set(list).size!==3)return false;
       for(const url of list){
          if(!url.startsWith(location.origin+'/'))return false;
          const image=new Image();
          image.src=url;
          await image.decode();
          if(image.naturalWidth<640)return false;
       }
       return true;
    }""")
    results = []
    for width, height in [(320,568),(390,844),(590,730),(620,320),(742,390),(760,720),(761,695),(880,640),(1080,795),(1280,720),(1400,850)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.evaluate("document.querySelector('#start-modal .modal-content').scrollTop=0")
        assert page.evaluate("""()=>{
            const root=document.querySelector('#start-modal .modal-content');
            return document.documentElement.scrollWidth<=innerWidth &&
                root.scrollWidth<=root.clientWidth+1&&Array.from(root.querySelectorAll('.campaign-hub button'))
                .every(b=>b.scrollWidth<=b.clientWidth+1&&b.clientHeight>=42);
        }""")
        page.screenshot(path=output/f'{width}-home.jpg',quality=91)
        count = 0
        for heading in ['collection-heading','free-heading']:
            for target,button in [(heading,hub.locator(f'[data-home="{heading}"]')),
                                  ('start-modal-title',hub.locator(f'#{heading} + button'))]:
                if width<600:
                    button.tap()
                else:
                    button.focus()
                    button.press('Enter')
                page.wait_for_function("""id=>{
                    const h=document.getElementById(id);
                    if(document.activeElement!==h)return false;
                    const rect=h.getBoundingClientRect();
                    const m=document.querySelector('#start-modal .modal-content').getBoundingClientRect();
                    return rect.top>=m.top-.5&&rect.bottom<=m.bottom+.5 &&
                        h.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
                }""",arg=target,timeout=5000)
                count+=1
        if width in (320,742,1280):
            entry=hub.locator('#btn-locators')
            entry.tap() if width<600 else entry.press('Enter')
            page.locator('#city-modal[data-view=locators]:visible').wait_for()
            assert page.locator('.locator-shard').count()==1
            page.locator('[data-city=exit]:visible').click()
            entry.wait_for()
            page.wait_for_function("document.activeElement?.id==='btn-locators'",timeout=3500)
        assert not errors,errors
        results.append(dict(width=width,height=height,shortcuts=count,keyboard=width>=600))
        print(width,count,flush=True)
    return results


if __name__ == '__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
          args=['--no-sandbox','--disable-webgl'])
        page=browser.new_page(viewport=dict(width=1280,height=720),has_touch=True,reduced_motion='reduce')
        try:
            result=exercise(page,url,options.output)
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
        except Exception:
            page.screenshot(path=options.output/'failure.jpg',quality=85)
            raise
        finally:
            browser.close()
