#!/usr/bin/env python3
"""Exercise legacy numeric IDs, parallel editions, CSV, default choice and selective repair."""
import base64
import csv
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('browser', Path(__file__).with_name('audit-token-actions.py'))
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)

def check(page, url, width, output):
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("window.csp=[]; addEventListener('securitypolicyviolation',e=>csp.push(e.effectiveDirective))")
    page.set_default_timeout(45000)
    page.goto(url,wait_until='domcontentloaded')
    click=page.tap if width < 500 else page.click
    click('#btn-open-artwork')
    page.wait_for_selector('#al-search')
    # Seed one V31 record and a blank PNG. Its key is the game ID, and
    # its edition was specified before multi-print imports existed.
    images=page.evaluate("""async () => {
      const canvases = [209,210,211,212].map(w=>{const c=document.createElement('canvas');c.width=c.height=w;return c})
      const blob=await new Promise(resolve=>canvases[0].toBlob(resolve))
      await new Promise((resolve,reject)=>{
        const req=indexedDB.open('duel-local-artwork')
        req.onerror=()=>reject(req.error)
        req.onsuccess=()=>{
          const db=req.result
          const tx=db.transaction(['images','index'],'readwrite')
          tx.objectStore('index').add({id:27551,width:209,height:209,kind:'art',size:blob.size,edition:'LODT-FR063'})
          tx.objectStore('images').add(blob,27551)
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
        }
      })
      return canvases.map(c=>c.toDataURL().split(',')[1])
    }""")
    def reload():
        page.reload(wait_until='domcontentloaded')
        click('#btn-open-artwork')
        page.wait_for_selector('#al-search')
        page.select_option('#al-filter','personal')
        page.fill('#al-search','27551')
        page.wait_for_selector('#al-grid button[data-card="27551"]')
    def file(name,idx):
        return dict(name=name+'.png',mimeType='image/png',buffer=base64.b64decode(images[idx]))
    def displayed(edition,w):
        assert page.input_value('#al-edition')==edition
        page.wait_for_function('w => document.querySelector("#al-preview img")?.naturalWidth === w',arg=w)
    reload()
    displayed('LODT-FR063',209)
    page.set_input_files('#al-files',[file('LODT-EN063',1),file('YS11-FR039',2),file('LODT-EN063',3),file('LODT-FR063',3),file('27551',3)])
    page.wait_for_function("() => document.querySelector('#al-info').textContent.includes('3 déjà disponibles')")
    page.wait_for_selector('#al-check:enabled')
    assert '2 ajouts' in page.inner_text('#al-info')
    assert page.inner_text('#al-results').endswith('sur 1')
    assert page.locator('#al-version option').count()==3
    page.select_option('#al-edition','LODT-EN063')
    displayed('LODT-EN063',210)
    page.select_option('#al-version',index=2)
    displayed('YS11-FR039',211)
    page.locator('#al-version').scroll_into_view_if_needed()
    page.screenshot(path=output / f'editions-{width}.png')
    click('#al-prefer')
    page.wait_for_selector('#al-check:enabled')
    reload()
    displayed('YS11-FR039',211)
    assert 'Duel' in page.inner_text('#al-version option:checked')
    page.evaluate("""async ()=>{
      await new Promise((resolve,reject)=>{
        const req=indexedDB.open('duel-local-artwork')
        req.onsuccess=()=>{
          const db=req.result
          const tx=db.transaction('images','readwrite')
          tx.objectStore('images').delete('27551:LODT-EN063')
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
        }
      })
    }""")
    click('#al-check')
    page.wait_for_selector('#al-report:enabled')
    assert page.input_value('#al-edition')=='LODT-EN063'
    assert page.inner_text('#al-finding')=='Fichier absent'
    with page.expect_download() as downloaded:
        click('#al-report')
    with open(downloaded.value.path(),encoding='utf-8-sig',newline='') as stream:
        rows=list(csv.DictReader(stream,delimiter=';'))
    result={row['Édition déclarée']:row['Vérification'] for row in rows}
    assert len(rows)==3 and result=={'LODT-FR063':'Fichier lisible','LODT-EN063':'Fichier absent','YS11-FR039':'Fichier lisible'}
    for code,expected in [('LODT-FR063','Édition différente'),('LODT-EN063','27551 réparée')]:
        with page.expect_file_chooser() as picker:
            click('#al-repair')
        picker.value.set_files(file(code,3))
        page.wait_for_function("msg => document.querySelector('#al-info').textContent.includes(msg)",arg=expected)
        page.wait_for_selector('#al-check:enabled')
    page.select_option('#al-edition','LODT-EN063')
    displayed('LODT-EN063',212)
    page.once('dialog',lambda d:d.accept())
    click('#al-remove')
    page.wait_for_selector('#al-check:enabled')
    reload()
    displayed('YS11-FR039',211)
    assert page.locator('#al-version option').count()==2
    page.select_option('#al-edition','LODT-FR063')
    displayed('LODT-FR063',209)
    assert not errors and not page.evaluate('csp')
    return dict(width=width,legacy=True,added=2,duplicatesBlocked=3,editions=3,cards=1,selectedAfterReload=True,
                findings=result,wrongEditionRejected=True,repaired=True,remaining=2,errors=errors)

if __name__ == '__main__':
    browser.run_browser(check,__doc__)
