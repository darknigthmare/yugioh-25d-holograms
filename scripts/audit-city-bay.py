"""Offline route/UI checks. Fixture wins only exercise journal playback and gates."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


DECKS = ['tribute-investment', 'ritual-balance', 'three-dragons',
         'synchronization', 'rank-four', 'link-exchange']
SITES = ['harbour', 'mill', 'garden', 'prism']


def record(wins=True):
    history = []
    if wins:
        for i, stake in enumerate((2, 2, 2, 1, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0)):
            venue = i if i < 12 else i - 4
            deck = DECKS[min(i, 2) if i < 12 else i-9]
            row = dict(id=f'city-{venue}-{deck}', resultId=f'fixture-{i}',
                       winner='player', finish=deck, stake=stake)
            if i < 3 or i >= 12:
                row['signature'] = 1
            history.append(row)
    spot = dict(x=0,z=10) if wins else dict(x=-130,z=-4.75)
    return dict(format='star-circuit', version=1, history=history, spot=spot, deck=DECKS[0],
                intro=True, discoveries=SITES if wins else [], finish=DECKS[5] if wins else 'classic')


def exercise(browser, url, output, width, fallback=False):
    key = 'flat' if fallback else str(width)
    mobile = width < 600
    page = browser.new_page(viewport={'width': width, 'height': 844 if mobile else 800},
                            has_touch=mobile, reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(120_000)
    errors, unexpected, missing = [], [], []
    def route(request):
        if request.request.url.startswith(url):
            request.continue_()
        else:
            unexpected.append(request.request.url)
            request.abort()
    page.route('**/*', route)
    page.on('pageerror', lambda e: errors.append((e.stack or str(e))[:700]))
    page.on('console', lambda e: errors.append(e.text[:400]) if e.type=='error'
            and not (fallback and 'webgl' in e.text.lower()) else None)
    page.on('response', lambda r: missing.append(r.url) if r.status>=400 else None)
    panel = page.locator('#city-modal')
    def start(wins):
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate("""x=>{
          localStorage.setItem('ygo_star_circuit_v1',JSON.stringify(x));
          localStorage.setItem('ygo_real_resolution','eco');
        }""",record(wins))
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        view('map' if fallback else 'walk')
    def view(mode):
        page.wait_for_selector('#city-modal[data-view="' + mode + '"]:visible canvas')
    def hit(sel):
        node=panel.locator(sel+':visible').last
        node.tap() if mobile else node.click()
    def cmd(name):
        hit('[data-city="'+name+'"]')
    def read():
        return page.evaluate("JSON.parse(localStorage.getItem('ygo_star_circuit_v1'))")
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert panel.locator('.city-sheet,.city-caption').evaluate_all(
            'nodes=>nodes.every(el=>el.scrollWidth <= el.clientWidth+2)')
        page.screenshot(path=output/f'{key}-{name}.jpg', quality=91)
        print(key, name, flush=True)
    def map_open():
        if not fallback:
            cmd('map')
            view('map')
    def construction():
        # A full Club Duel starts from the actual album and remains
        # independent of the tournament save, even through suspension.
        if fallback:
            cmd('talk')
        cmd('walk')
        map_open()
        cmd('club')
        view('club')
        cmd('club-trials')
        view('construction')
        panel.locator('[data-city=build-trial-synchro]').wait_for()
        assert panel.locator('[data-city^=build-trial-]').count()==12
        cmd('build-trial-synchro')
        view('builder')
        panel.locator('.build-editor').wait_for()
        cmd('build-review')
        view('build-review')
        assert not panel.locator('[data-city=build-launch]').count()
        cmd('build-return')
        cmd('build-packs')
        page.locator('#se-open').wait_for()
        assert page.locator('#sealed-modal [data-product-id=structure]').get_attribute('aria-pressed')=='true'
        page.click('#se-open')
        page.wait_for_function('JSON.parse(localStorage.ygo_sealed_collection_v1||"null")?.items.length>0')
        page.click('#se-close')
        view('builder')
        assert 'Toutes les cartes' in panel.locator('.build-model').inner_text()
        cmd('build-suggest')
        def draft():
            return page.evaluate('JSON.parse(localStorage.ygo_club_decks_v1).synchro')
        deck=draft()
        assert len(deck['mainDeck'])==40 and len(deck['extraDeck'])==2
        assert panel.locator('.build-valid[data-ok=true]').is_visible()
        shot('builder')
        cmd('build-goal-3')
        assert panel.locator('[data-city=build-tab-1]').get_attribute('aria-pressed')=='true'
        assert panel.locator('.build-card').count()==1
        shot('extra')
        cmd('build-tab-2')
        assert panel.locator('[data-city=build-add-83764718]').is_disabled()
        cmd('build-tab-0')
        cmd('build-remove-63977008')
        assert len(draft()['mainDeck'])==39
        cmd('build-adjust')
        assert len(draft()['mainDeck'])==40
        cmd('build-undo')
        assert len(draft()['mainDeck'])==39
        cmd('build-undo')
        assert draft()==deck
        cmd('build-review')
        view('build-review')
        shot('review')
        cmd('build-launch')
        label=page.locator('#campaign-duel-status:visible')
        label.wait_for()
        assert 'Club' in label.inner_text()
        page.wait_for_function("""()=>{
          const text=localStorage.ygo_active_duel_v1;
          return text&&JSON.parse(text.slice(text.indexOf(':')+1)).club?.id==='synchro';
        }""")
        progress=read()
        assert progress['construction']==['synchro'] and not progress.get('clubWins')
        assert progress['history']==before['history']
        page.click('#btn-settings')
        page.click('#btn-suspend-duel')
        page.wait_for_selector('#btn-resume-duel')
        assert 'Club' in page.inner_text('#duel-resume-detail')
        page.click('#btn-resume-duel')
        label.wait_for()
        assert 'Club' in label.inner_text()
        page.once('dialog',lambda d:d.accept())
        page.click('#btn-reset')
        page.wait_for_selector('#btn-result-city:visible')
        assert 'CLUB' in page.inner_text('#btn-result-city')
        page.click('#btn-result-city')
        view('construction')
        panel.locator('[data-city=build-trial-synchro]').first.wait_for()
        assert read()['construction']==['synchro'] and not read().get('clubWins')
        assert read()['history']==progress['history'] and draft()==deck
        result['club']=dict(product='structure',trial='synchro',resume=True,undo=True)
    result={'width': width, 'fallback': fallback}
    try:
        start(False)
        if fallback:
            hit('[data-visit="8"]')
        else:
            cmd('action')
        view('talk')
        assert not panel.locator('[data-city=prepare]').count()
        cmd('find-harbour')
        view('site')
        assert read()['discoveries']==['harbour']
        shot('souvenir')
        cmd('challenge-8')
        view('talk')
        cmd('prepare')
        view('prepare')
        assert panel.locator('[name=city-deck]').count()==3
        assert 'Sans mise' in panel.inner_text() and not panel.locator('[name=stake]').count()
        result['quest']=True
        cmd('talk')
        cmd('walk')
        map_open()
        # The tutorial is optional. Its solution and repeat cannot grant
        # a tournament win or retroactively unlock a rematch Deck.
        if not fallback:
            cmd('by-foot')
        answers=[[3],[0,2],[0,4],[0,1,4],[0,3,4],[1,3,5],
                 [1,3],[0,2,3],[0,3],[1,3],[0,3],[1,2]]
        for k,school in enumerate(('classic','extra')):
            cmd('school-'+school)
            view('school')
            assert panel.locator('[data-city^="lesson-"]').count()==6
            count=6*k
            for i in range(count, count+6 if fallback else count+1):
                name=DECKS[i//2]+'-'+str(i%2+1)
                cmd('lesson-'+name)
                view('exercise')
                page.wait_for_function("()=>[...document.querySelectorAll('.drill-field img')].every(i=>i.naturalWidth>0)")
                if i==count:
                    cmd('check')
                    assert 'abord' in panel.locator('.drill-readout').inner_text()
                    cmd('hint')
                    cmd('slot-0')
                    cmd('check')
                    assert 'modifiez' in panel.locator('.drill-readout').inner_text().lower()
                    cmd('clear')
                    assert panel.locator('.drill-card[aria-pressed=true]').count()==0
                for index in reversed(answers[i]):
                    cmd('slot-'+str(index))
                if i==count:
                    shot('cards-'+school)
                cmd('check')
                assert panel.locator('.drill-readout.correct').is_visible()
                assert name in read()['practice']
                if i==count:
                    shot('success-'+school)
                page.keyboard.press('Escape')
                view('school')
            cmd('walk')
            map_open()
        result['practice']=len(read()['practice'])
        assert result['practice']==(12 if fallback else 2)
        assert not read()['history'] and read()['discoveries']==['harbour']
        page.reload(wait_until='domcontentloaded')
        page.locator('#btn-city').click()
        view('map' if fallback else 'walk')
        cmd('account')
        assert 'Entraînement · '+str(result['practice'])+'/12' in panel.inner_text()
        assert read()['spot']=={'x':33,'z':27.08}

        start(True)
        before=read()
        if not fallback:
            cmd('account')
            cmd('archive')
            view('archive')
            cmd('replay-0')
            view('film')
            assert 'Flèches d’azur' in panel.inner_text()
            cmd('archive')
            cmd('older')
            assert 'duel 5' in panel.inner_text().lower()
            cmd('replay-10')
            view('film')
            assert 'Gain +1 ★' in panel.inner_text()
            assert 'Trinité de saphir' in panel.inner_text()
            shot('archive')
            view('archive')
            assert panel.locator('[data-city=replay-10]').count()==1
            cmd('older')
            assert panel.locator('[data-city=replay-14]').count()==1
            cmd('account')
            cmd('walk')
            assert read()==before
            result['journal']=True
        map_open()
        assert 'Défis de quartier · 4/4' in panel.inner_text()
        shot('map')
        cmd('workshop')
        assert '6/6' in panel.inner_text()
        cmd('walk')
        map_open()
        cmd('club')
        view('club')
        page.wait_for_function("""()=>[...document.querySelectorAll('.city-collection img')].every(i=>i.naturalWidth>0)""")
        assert panel.locator('.city-collection img').count()==6
        shot('club')
        assert read()['spot']=={'x':0,'z':29.75}
        for n in (range(6) if fallback else [5,3]):
            cmd('display-'+str(n))
            view('display')
            assert read()['spot']['x']==(-9.54 if n<3 else 9.54)
            assert 'Main Deck · 40' in panel.inner_text()
            assert panel.locator('[data-city^=duelist-]').count()==12
            page.wait_for_function("""()=>[...document.querySelectorAll('.club-table img')].every(i=>i.naturalWidth>0)""")
            cmd('card-0')
            assert panel.locator('.club-card h3').inner_text()
            if n==3:
                shot('synchro')
            if n!=(5 if fallback else 3):
                cmd('club-list')
        result['decks']=6 if fallback else 2
        cmd('club-choose')
        cmd('duelist-0')
        view('talk')
        cmd('prepare')
        view('prepare')
        assert panel.locator('[name=city-deck]').count()==6
        assert panel.locator('[name=city-deck]:checked').input_value()==DECKS[5 if fallback else 3]
        assert read()['history']==before['history']
        result['rematch']=True
        if not fallback:
            cmd('talk')
            cmd('walk')
            cmd('map')
            cmd('by-foot')
            cmd('vista-astrolabe')
            view('vista')
            assert read()['spot']=={'x':-60, 'z':32.25}
            shot('vista')
            cmd('map')
            assert panel.locator('[data-city=by-foot]').get_attribute('aria-pressed')=='true'
            page.evaluate("""()=>{
              window.visited=[];
              const root=document.querySelector('#city-modal');
              new MutationObserver(()=>window.visited.push(root.dataset.view)).observe(
                root,{attributes:true,attributeFilter:['data-view']});
            }""")
            hit('[data-visit="10"]')
            view('talk')
            assert read()['spot']=={'x':130,'z':-4.75}
            assert 'rail' not in page.evaluate('window.visited')
            cmd('challenge-2')
            view('talk')
            assert 'herbier' in panel.inner_text().lower()
            result['crossing']=True
            shot('contact')
        construction()
        assert not (errors or missing or unexpected), (errors,missing,unexpected)
        return result
    except Exception:
        print(key,errors,missing,unexpected, panel.inner_text()[:750], flush=True)
        page.screenshot(path=output/f'{key}-failure.jpg')
        raise
    finally:
        page.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5187/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--width',type=int,action='append')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        result=[]
        for fallback in [True,False]:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                args=['--no-sandbox']+(['--disable-webgl'] if fallback else
                    ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            for width in ([360] if fallback else (options.width or [390,1280])):
                result.append(exercise(browser,url,options.output,width,fallback))
                (options.output/'report.json').write_text(json.dumps(result,indent=2))
            browser.close()
