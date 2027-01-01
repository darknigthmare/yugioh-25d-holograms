"""Verify the actual compact play field, its hit areas and a live Xyz choice."""
import argparse
import json
from pathlib import Path
import runpy
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

cross = runpy.run_path(str(Path(__file__).with_name('audit-cross-browser-duel.py')))
zones = """() => {
  const parent=document.querySelector('#parallax-container');
  const field=parent.getBoundingClientRect();
  const nodes=parent.querySelectorAll('#duel-board :is(.card-zone,.deck-zone,.graveyard-zone,.banished-zone,.extra-deck-zone)');
  const result={count:nodes.length,wide:document.documentElement.scrollWidth>innerWidth,min:1000,clipped:[],missed:[],overlaps:[]};
  const seen=[];
  for(const z of nodes){
    const r=z.getBoundingClientRect(), id=z.id||z.className.split(' ').slice(0,2).join('.')+z.dataset.index;
    result.min=Math.min(result.min,r.width,r.height);
    if(r.left<field.left-.01||r.right>field.right+.01||r.top<field.top-.01||r.bottom>field.bottom+.01)result.clipped.push(id);
    const top=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
    if(!z.contains(top))result.missed.push([id,top?.id||top?.className]);
    for(const [name,b] of seen)if(b.left<r.right-.01&&b.right>r.left+.01&&b.top<r.bottom-.01&&b.bottom>r.top+.01)
      result.overlaps.push([name,id]);
    seen.push([id,r]);
  }
  return result;
}"""


def spot(page, folder, w, h, tag):
    page.set_viewport_size(dict(width=w, height=h))
    page.wait_for_selector('#parallax-container.board-overview')
    page.wait_for_timeout(380)
    page.screenshot(path=folder/f'{w}-{tag}.jpg', quality=94)
    result = page.evaluate(zones)
    if tag=='xyz':
        result['materialButtons']=page.locator('.board-xyz-stack button').evaluate_all("""items=>items.map(e=>{
          const r=e.getBoundingClientRect();
          return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        })""")
    print(tag, w, result, flush=True)
    return dict(width=w, tag=tag, **result)


def check(browser, url, output, fixtures, case):
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(85_000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type == 'error' else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_selector('#btn-start-duel')
    page.once('dialog', lambda d: d.accept())
    cross['transfer'].upload_duel(page, (fixtures/f'{case}.json').read_bytes())
    page.tap('#btn-resume-duel')
    page.wait_for_selector('#start-modal', state='hidden')
    page.wait_for_selector('.board-xyz-material' if case=='xyz' else '.player-m-zone.board-decision-selected')
    original = cross['pending'](page, case)
    try:
        results = []
        for w,h in [(390,844),(320,568),(360,700),(468,890),(600,940)]:
            results.append(spot(page, output, w, h, case))
        page.set_viewport_size(dict(width=690,height=755))
        page.wait_for_selector('#parallax-container:not(.board-overview)')
        assert page.locator('#btn-field-size').is_hidden()
        page.set_viewport_size(dict(width=390,height=844))
        page.tap('#btn-field-size')
        page.wait_for_selector('#parallax-container.board-pan-mode:not(.board-overview)')
        page.wait_for_timeout(380)
        assert page.eval_on_selector('#parallax-container','f=>f.scrollWidth>f.clientWidth')
        assert cross['pending'](page,case)==original
        page.screenshot(path=output/f'{case}-large.jpg',quality=90)
        page.tap('#btn-field-size')
        page.wait_for_selector('#parallax-container.board-overview')
        assert cross['pending'](page,case)==original
        assert page.evaluate('localStorage.ygo_board_detail')=='all'
        assert not errors, errors
        for row in results:
            assert row['count']==32 and row['min']>=44 and not row['wide'] and not row['clipped'] and not row['overlaps'] and not row['missed'],row
            if case=='xyz':
                assert row['materialButtons']==[True]*3,row
        # Send just the already offered answers through touch controls.
        if case=='targets':
            target='.opponent-m-zone[data-index="0"].board-decision-target'
            page.tap(target)
            cross['board'].wait_dock(page, 'PILE DE DÉPART')
            page.tap(target)
            page.tap('.board-decision-confirm')
            cross['board'].wait_dock(page,'TRANSFERT XYZ · Adv. M1 → M1')
            page.tap(target)
            page.tap('.board-xyz-material[data-number="2"]')
        cross['pending'](page,'xyz')
        page.tap('.board-xyz-confirm')
        cross['board'].settle(page, [], True)
        assert page.locator('.public-xyz-badge').all_text_contents()==['Xyz 1','Xyz 3']
        assert len([line for line in page.locator('.duel-zone-record li').all_text_contents() if 'Transfert de Matériel Xyz' in line])==1
        results[-1]['trace']=cross['verify_response'](page,case,original)
        page.screenshot(path=output/f'{case}-resolved.jpg',quality=90)
        assert not errors, errors
        return results
    finally:
        page.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--fixtures',type=Path,required=True,help='Output directory of audit-cross-browser-duel.py')
    args.add_argument('--case',choices=['targets','xyz'],action='append')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
        result=[]
        for case in options.case or ['targets','xyz']:
            result.extend(check(browser,url,options.output,options.fixtures,case))
            (options.output/'report.json').write_text(json.dumps(result,indent=2))
        browser.close()
