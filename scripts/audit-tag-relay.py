"""Regress native Tag relay keyboard privacy and failed local resume through the UI."""
import argparse
import json
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output, width=1280, presentation_only=False):
    page = browser.new_page(viewport=dict(width=width, height=844 if width<800 else 790), reduced_motion='reduce')
    page.set_default_timeout(60_000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:1000]) if m.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.goto(url, wait_until='networkidle')
    page.wait_for_selector('#start-modal:not(.hidden)')
    circuit = subprocess.check_output(['node', '--input-type=module', '-e',
        "import{freshCircuit,encodeCircuit}from'./src/content/StarCircuit.js';const s=freshCircuit();s.intro=true;console.log(encodeCircuit(s));"],
        cwd=Path(__file__).resolve().parents[1], text=True).strip()
    page.evaluate("raw=>{localStorage.setItem('ygo_star_circuit_v1',raw);localStorage.removeItem('ygo_tag_shared_v1');localStorage.setItem('ygo_city_quality','eco')}", circuit)
    root = page.locator('#city-modal')

    def hit(id):
        root.locator('[data-city="' + id + '"]:visible').last.click()

    def lobby():
        page.reload(wait_until='networkidle')
        page.wait_for_selector('#start-modal:not(.hidden)')
        page.locator('#btn-city').click()
        page.wait_for_selector('#city-modal[data-view="walk"]')
        hit('map')
        hit('tag')
        page.wait_for_selector('.tag-seats')

    def private():
        assert root.locator('.tag-hand').count() == 0
        assert root.locator('.tag-panel').get_attribute('data-tag-private-seat') is None

    lobby()
    hit('tag-start')
    page.wait_for_selector('[data-city=tag-claim]')
    hit('tag-claim')
    styles=[]
    for style in ['tcg','dm','gx','5ds','zexal','dm-tv']:
        page.evaluate("style=>localStorage.setItem('ygo_duel_life_display_v1',style)",style)
        hit('tag-hide');hit('tag-claim')
        assert root.locator('.tag-panel').get_attribute('data-duel-display')==style
        values=root.locator('.tag-field .lp-value').all_inner_texts()
        assert values==['16000','16000'],values
        assert root.locator('.tag-panel').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        frames=root.locator('.tag-field .lp-display-wrapper').evaluate_all('nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,fit:e.querySelector(".lp-value").style.getPropertyValue("--lp-fit")}})')
        assert all(f['fit']=='0.8' for f in frames)
        if style=='dm-tv':
            assert all(abs(f['width']/f['height']-250/194)<.02 for f in frames),frames
            page.screenshot(path=str(output/'dm-tv-tag.jpg'))
        styles.append(dict(id=style,nativeLP=values,frames=frames))
    if presentation_only:
        assert not errors,errors
        page.close()
        return dict(width=width,presentationOnly=True,lifeStyles=styles,nativeLPUnchanged=True,errors=errors)
    end = root.get_by_role('button', name='Fin du tour', exact=True).last
    end.focus()
    page.keyboard.down('Enter')
    page.wait_for_selector('[data-city=tag-claim]')
    private()
    next_seat = root.locator('.tag-panel').get_attribute('data-tag-seat')
    assert next_seat == '2', next_seat
    for _ in range(3):
        page.keyboard.down('Enter')
        private()
    page.keyboard.up('Enter')
    # Repeated space must also cancel the browser's default button activation.
    assert root.locator('[data-city=tag-claim]').evaluate("e=>{const k=new KeyboardEvent('keydown',{key:' ',repeat:true,bubbles:true,cancelable:true});e.dispatchEvent(k);return k.defaultPrevented}")
    private()
    page.screenshot(path=str(output / 'held-enter-curtain.jpg'))
    # A fresh deliberate press remains usable for the receiving participant.
    page.keyboard.press('Enter')
    page.wait_for_selector('.tag-panel[data-tag-private-seat="2"] .tag-field > .tag-hand .tag-card')
    assert root.locator('.tag-panel').get_attribute('data-tag-private-seat') == '2'
    root.get_by_role('button', name='Fin du tour', exact=True).last.focus()
    page.keyboard.down('Space')
    page.keyboard.down('Space')
    page.keyboard.up('Space')
    page.wait_for_selector('[data-city=tag-claim]')
    private()
    assert root.locator('.tag-panel').get_attribute('data-tag-seat') == '1'

    bad_cases = [('{broken', False), ('{"format":"star-circuit"}', False), ('', False), ('{broken', True)]
    resume = []
    for raw, remove_after_lobby in bad_cases:
        page.evaluate("raw=>localStorage.setItem('ygo_tag_shared_v1',raw)", raw)
        lobby()
        if remove_after_lobby:
            page.evaluate("localStorage.removeItem('ygo_tag_shared_v1')")
        hit('tag-resume')
        page.wait_for_selector('.tag-panel h2:text-is("Partie indisponible")')
        note = root.locator('.tag-panel [role=status]').inner_text()
        assert note and ('illisible' in note or 'accessible' in note), note
        assert page.evaluate("localStorage.getItem('ygo_tag_shared_v1')") == (None if remove_after_lobby else raw)
        assert root.locator('[data-city=tag-lobby]').is_visible()
        assert root.locator('[data-city=tag-import]').is_visible()
        resume.append(dict(case='removed-after-lobby' if remove_after_lobby else 'empty' if not raw else 'wrong-format' if 'format' in raw else 'invalid-json', visibleError=True, originalPreserved=True))
    raw = '{preserve-when-storage-denied'
    page.evaluate("raw=>localStorage.setItem('ygo_tag_shared_v1',raw)", raw)
    lobby()
    page.evaluate("""()=>{window.tagAuditGetItem=Storage.prototype.getItem;Storage.prototype.getItem=function(key){if(key==='ygo_tag_shared_v1')throw new DOMException('Denied','SecurityError');return window.tagAuditGetItem.call(this,key)}}""")
    hit('tag-resume')
    page.wait_for_selector('.tag-panel h2:text-is("Partie indisponible")')
    assert 'accessible' in root.locator('.tag-panel [role=status]').inner_text()
    page.evaluate("()=>{Storage.prototype.getItem=window.tagAuditGetItem;delete window.tagAuditGetItem}")
    assert page.evaluate("localStorage.getItem('ygo_tag_shared_v1')") == raw
    resume.append(dict(case='storage-read-denied', visibleError=True, originalPreserved=True))
    page.screenshot(path=str(output / 'invalid-resume.jpg'))
    assert not errors, errors
    result = dict(width=width, lifeStyles=styles, heldEnterRepeats=3, relayStayedPrivate=True, repeatedSpacePrevented=True,
        deliberateClaimWorks=True, heldSpaceEndsOnce=True, invalidResume=resume, errors=errors)
    page.close()
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:5317')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width',type=int,default=1280)
    parser.add_argument('--presentation-only',action='store_true')
    args = parser.parse_args()
    args.url = args.url.rstrip('/') + '/'
    assert urlsplit(args.url).hostname in ['localhost', '127.0.0.1']
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
            args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        result = run(browser, args.url, args.output,args.width,args.presentation_only)
        (args.output / 'report.json').write_text(json.dumps(result, indent=2))
        print(json.dumps(result, indent=2))
        browser.close()
