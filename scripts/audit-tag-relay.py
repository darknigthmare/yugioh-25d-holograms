"""Regress native Tag relay keyboard privacy and failed local resume through the UI."""
import argparse
import json
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def run(browser, url, output):
    page = browser.new_page(viewport=dict(width=1280, height=790), reduced_motion='reduce')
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
    result = dict(width=1280, heldEnterRepeats=3, relayStayedPrivate=True, repeatedSpacePrevented=True,
        deliberateClaimWorks=True, heldSpaceEndsOnce=True, invalidResume=resume, errors=errors)
    page.close()
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:5317')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.url = args.url.rstrip('/') + '/'
    assert urlsplit(args.url).hostname in ['localhost', '127.0.0.1']
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
            args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        result = run(browser, args.url, args.output)
        (args.output / 'report.json').write_text(json.dumps(result, indent=2))
        print(json.dumps(result, indent=2))
        browser.close()
