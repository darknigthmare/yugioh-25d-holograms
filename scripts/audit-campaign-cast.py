"""Exercise the actual board renderers without application test hooks.

Each browser receives a real WASM save. Toggling the figures, losing a
context and switching cameras must leave the pending attack untouched.
"""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
import subprocess
from playwright.sync_api import sync_playwright


def exercise(browser, url, output, size, index, sample, recovery):
    w, h = map(int, size.split("x"))
    page = browser.new_page(viewport=dict(width=w, height=h), has_touch=w<900,
                            reduced_motion="reduce", locale="fr-FR")
    page.set_default_timeout(120_000)
    issues = []
    page.on("pageerror", lambda e: issues.append(str(e)))
    page.on("response", lambda r: issues.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda e: issues.append(e.text[:900]) if e.type == "error" else None)
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
    panel = page.locator("#parallax-container")
    models = page.locator("[data-campaign-models]")
    board = page.locator(".real-duel-scene-3d-canvas")
    site = page.locator(".campaign-viewfinder")
    tag = sample["scene"] + "-" + size
    result = dict(tag=tag, site=sample["scene"], fixture=index, camera=[], recovery=False)
    def tap(selector):
        item=page.locator(selector+":visible").first
        if w<900:
            item.tap()
        else:
            item.click()
    def saved():
        return page.evaluate("localStorage.ygo_active_duel_v1")
    def shot(name):
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert not issues, issues
        page.screenshot(path=output/f"{tag}-{name}.jpg", quality=91)
        print(tag, name, flush=True)
    def frames():
        page.wait_for_selector("[data-campaign-models][aria-pressed=true]:not([aria-busy])")
        page.wait_for_function("""()=>{
          const m=document.querySelector('[data-campaign-figures]');
          return m&&Number(m.dataset.campaignFigures)>0&&Number(m.dataset.campaignFigures)===
            document.querySelectorAll('.card-zone.has-real-hologram-model').length;
        }""")
        if page.locator(".real-duel-view-layer[data-base-scene=true]").count():
            page.wait_for_selector(".campaign-viewfinder[data-ready=true]")
            assert site.count()==1
            info=site.evaluate("""c=>({
              pixels:c.width*c.height,
              passthrough:getComputedStyle(c).pointerEvents==='none',
              width:c.clientWidth,height:c.clientHeight,
              buffer:c.width/c.height
            })""")
            assert 0<info["pixels"]<=1_000_001 and info["passthrough"],info
            assert abs(info["width"]/info["height"]-info["buffer"])<.006,info
            result["backdrop"]=info
        else:
            assert not site.is_visible()
            result["spell"]=True
        assert models.count()==1
        assert board.count()==1 and board.is_visible()
        assert panel.get_attribute("data-campaign-site")==sample["scene"]
        assert saved()==before
    def cycle(mode):
        tap("#btn-toggle-view")
        page.locator(f'#parallax-container[data-duel-view="{mode}"]').wait_for()
        assert saved()==before
    try:
        page.goto(url, wait_until="domcontentloaded")
        page.evaluate("""({city,duel})=>{
          localStorage.setItem('ygo_star_circuit_v1',city);
          localStorage.setItem('ygo_active_duel_v1',duel);
          localStorage.setItem('ygo_city_quality','eco');
          localStorage.setItem('ygo_real_resolution','eco');
        }""", sample)
        # Half of the fixtures enter directly through the saved camera.
        # The others keep the normal compact -> arena -> real journey.
        automatic=index in (1,5)
        if automatic:
            page.evaluate("localStorage.ygo_campaign_camera_v1='diagonal-right'")
        page.reload(wait_until="domcontentloaded")
        tap("#btn-resume-duel")
        page.wait_for_selector(".card-zone.attack-drag-source")
        before=saved()
        assert before
        if automatic:
            page.wait_for_selector('[data-camera-preset="diagonal-right"][aria-pressed=true]')
            result['automatic']='diagonal-right'
        else:
            cycle("arena")
            cycle("real")
        frames()
        result["models"]=page.locator(".has-real-hologram-model").count()
        for number, name in [(1,"player"),(2,"diagonal-left"),(3,"diagonal-right"),(4,"console"),(5,"overview")]:
            page.keyboard.press("Alt+"+str(number))
            page.wait_for_selector(f'[data-camera-preset="{name}"][aria-pressed=true]')
            frames()
            result["camera"].append(name)
            if number in (1,2,5):
                shot(name)
        page.keyboard.press("Alt+1")
        models.focus()
        page.keyboard.press("Space")
        page.wait_for_selector("[data-campaign-models][aria-pressed=false]:not([aria-busy])")
        assert models.evaluate("n=>document.activeElement===n")
        assert not site.count() and not page.locator(".has-real-hologram-model").count()
        assert saved()==before
        shot("illustrations")
        page.keyboard.press("Enter")
        frames()
        if recovery:
            if site.count():
                site.evaluate("""c=>{
                    c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
                }""")
                site.wait_for(state="detached")
                assert panel.evaluate("e=>e.style.getPropertyValue('--duel-venue').includes('blob:')")
                assert page.locator(".has-real-hologram-model").count()==result["models"]
                shot("photo")
            tap(".card-zone.attack-drag-source")
            page.wait_for_selector(".battle-aim:visible")
            pending=saved()
            board.evaluate("""c=>{
              const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context');
              c.addEventListener('webglcontextlost',()=>c.canRestore=true,{once:true});
              c.resumeContext=()=>ext.restoreContext();
              ext.loseContext();
            }""")
            page.wait_for_function("document.querySelector('.real-duel-scene-3d-canvas').canRestore")
            page.wait_for_selector(".real-duel-context-notice")
            assert not site.count() and not page.locator(".has-real-hologram-model").count()
            assert models.is_disabled()
            assert page.locator(".battle-aim-attack").is_visible()
            shot("interruption")
            assert saved()==pending
            board.evaluate("c=>c.resumeContext()")
            page.wait_for_selector(".real-duel-context-notice",state="detached")
            page.wait_for_selector("[data-campaign-models][aria-pressed=true]:enabled")
            page.wait_for_selector(".card-zone.has-real-hologram-model")
            assert page.locator(".battle-aim-attack").is_visible()
            assert saved()==pending
            shot("restauration")
            tap(".battle-aim-cancel")
            page.locator(".battle-aim").wait_for(state="hidden")
            result["recovery"]=True
            before=saved()
        cycle("compact")
        assert not models.count() and not site.count()
        assert not page.locator(".has-real-hologram-model").count()
        cycle("arena")
        cycle("real")
        frames()
        tap(".card-zone.attack-drag-source")
        page.wait_for_selector(".battle-aim:visible")
        shot("visee")
        pending=saved()
        tap(".battle-aim-attack")
        page.wait_for_function("before=>localStorage.ygo_active_duel_v1!==before",arg=pending)
        tap("#btn-duel-recap")
        tap("#duel-recap button[data-filter=battle]")
        if sample["impact"]:
            page.wait_for_selector(".duel-recap-play")
        else:
            page.get_by_text("Attaque interrompue",exact=True).first.wait_for()
            assert not page.locator(".duel-recap-play").count()
        result.update(submitted=1, impact=sample["impact"])
        assert not issues,issues
        return result
    except Exception:
        print(tag,issues,flush=True)
        page.screenshot(path=output/f"{tag}-failed.jpg",quality=92)
        raise
    finally:
        page.close()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--url",default="http://127.0.0.1:4173/")
    parser.add_argument("--output",type=Path,required=True)
    parser.add_argument("--samples",type=Path)
    parser.add_argument("--case",action="append",help="Index and size, e.g. 0@1366x824")
    args=parser.parse_args()
    parsed=urlsplit(args.url)
    if parsed.scheme not in ("http","https") or parsed.hostname not in ("127.0.0.1","localhost","::1"):
        parser.error("Use a local build to load the test saves.")
    args.output.mkdir(parents=True,exist_ok=True)
    samples=json.loads(args.samples.read_text() if args.samples else
                       subprocess.check_output(["node","scripts/arena-fixtures.mjs"]))
    url=args.url.rstrip("/")+"/"
    cases=args.case or ["0@1366x824","1@390x820","3@742x390","5@1024x768"]
    report=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path="/usr/bin/chromium",headless=True,
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for case in cases:
            index,size=case.split("@")
            i=int(index)
            report.append(exercise(browser,url,args.output,size,i,samples[i],i==0))
            (args.output/"report.json").write_text(json.dumps(report,indent=2))
        browser.close()


if __name__=="__main__":
    main()
