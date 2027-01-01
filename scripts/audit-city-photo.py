"""Verify clean local PNG exports and make sure they don't move the player."""
import argparse
import json
from pathlib import Path
import struct
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, width, tall, mode, shots):
    mobile=width<600
    size={'width':width,'height':tall}
    page=browser.new_page(viewport=size,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(120_000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text[:400]) if e.type=='error' else None)
    page.route('**/*',lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.add_init_script("localStorage.setItem('ygo_real_resolution','"+mode+"')")
    root=page.locator('#city-modal')
    def cmd(name):
        el=root.locator('[data-city="'+name+'"]:visible').first
        el.tap() if mobile else el.click()
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def check(mode):
        page.wait_for_selector('#city-modal[data-view="'+mode+'"]:visible')
    def output_ok():
        return root.evaluate("""el=>Array.from(el.querySelectorAll('.city-camera button,.city-camera select,.city-camera input')).every(b=>{
           const r=b.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+.1&&r.right<=innerWidth+.1;
        })""")
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        cmd('walk')
        check('walk')
        start=read()
        cmd('account')
        cmd('profile')
        check('profile')
        assert root.locator('[data-city=weather-story]').get_attribute('aria-pressed')=='true'
        cmd('weather-after')
        assert root.locator('[data-city=weather-after]').get_attribute('aria-pressed')=='true'
        assert page.evaluate('localStorage.ygo_city_weather')=='after'
        cmd('walk')
        check('walk')
        if mobile:
            cmd('account')
            cmd('photo')
        else:
            page.keyboard.press('p')
        check('photo')
        assert output_ok()
        cmd('photo-freeze')
        root.locator('[name=city-avatar]').uncheck()
        assert 'Animer' in root.inner_text()
        assert root.locator('[name=city-shot] option').count()==25
        assert root.locator('[name=city-time] option').count()==4
        weather=root.locator('[name=city-weather]')
        assert weather.input_value()=='after' and weather.locator('option').count()==4
        lens=root.locator('[name=city-optic]')
        assert lens.input_value()==('cinema' if mode=='ultra' else 'natural')
        assert lens.locator('option').count()==4
        results=[]
        for i,(shot,light) in enumerate(shots):
            optic=['natural','soft','cinema','portrait'][i%4]
            lens.select_option(optic)
            sky='rain' if shot in ('here','square','harbour','gallery') else 'after' if shot=='field-aqueduct' else 'clear'
            weather.select_option(sky)
            root.locator('[name=city-shot]').select_option(shot)
            root.locator('[name=city-time]').select_option(light)
            assert root.locator('[name=city-avatar]').is_disabled()==(shot!='here')
            assert root.locator('.city-focus').is_visible()==(optic=='portrait')
            if optic=='portrait':
                page.mouse.click(width*.351,tall*.386)
                point=root.locator('.city-focus i')
                left=point.bounding_box()['x']
                assert abs(left+14.5-width*.351)<4
                page.keyboard.press('ArrowRight')
                assert abs(point.bounding_box()['x']-left-width*.05)<2
            if shot=='here':
                page.mouse.move(width*.38,tall*.34)
                page.mouse.down()
                page.mouse.move(width*.61,tall*.39)
                page.mouse.up()
                page.mouse.wheel(0,-195)
                page.wait_for_function("document.querySelector('[name=city-focal]').valueAsNumber>1.02")
            else:
                root.locator('[name=city-focal]').evaluate("e=>{e.value=1;e.dispatchEvent(new Event('input',{bubbles:true}))}")
            with page.expect_download() as downloaded:
                cmd('photo-save')
            file=downloaded.value
            assert file.suggested_filename==f'cite-{shot}-{light}.png'
            data=file.path().read_bytes()
            assert data[:8]==b'\x89PNG\r\n\x1a\n'
            w,h=struct.unpack('>II',data[16:24])
            assert w>=width and h>=tall and w*h<=4_000_000 and len(data)>30_000
            assert abs(w/h-width/tall)<.003
            assert read()==start and output_ok()
            path=output/f'{width}-{shot}-{light}.png'
            path.write_bytes(data)
            results.append({'preset':shot,'light':light,'weather':sky,'optic':optic,'width':w,'height':h,'bytes':len(data)})
            print(width,shot,light,w,h,len(data),flush=True)
        page.screenshot(path=output/f'{width}-tools.jpg',quality=90)
        if mobile:
            page.set_viewport_size({'width':844,'height':390})
            assert output_ok()
            page.set_viewport_size(size)
        page.keyboard.press('Escape')
        check('walk')
        assert read()==start
        assert page.evaluate('localStorage.ygo_city_weather')=='after'
        cmd('account')
        cmd('profile')
        assert root.locator('[data-city=weather-after]').get_attribute('aria-pressed')=='true'
        assert not errors,errors
        return dict(width=width,mode=mode,captures=results,unchanged=True)
    except Exception:
        page.screenshot(path=output/f'{width}-failure.jpg')
        print(errors,flush=True)
        raise
    finally:
        page.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--full',action='store_true')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
            args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result=[]
        for w,h,mode in [(390,844,'eco'),(1280,800,'standard')]:
            shots=[('here','story'),('eyes','sunset'),('bay','night'),('field-aqueduct','sunset'),('flight','sunset'),
                   ('clock','day'),('tower','sunset'),('aquarium','day'),('lagoon','sunset')]
            if options.full and w==1280:
                shots.append(('office','day'))
                shots.extend([('overpass','night'),('square','day'),('harbour','night'),('garden','sunset'),('west','day'),
                              ('east','night'),('gallery','day'),('walkway','sunset'),('train','story'),
                              ('field-59197169','night'),('field-22702055','day'),('field-23424603','sunset'),
                              ('field-86318356','sunset'),('field-87430998','night'),('field-50913601','day')])
            result.append(exercise(browser,url,options.output,w,h,mode,shots))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
        browser.close()
