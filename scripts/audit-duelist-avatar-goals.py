#!/usr/bin/env python3
"""Check the text-only duellist profiles in Chromium with an isolated local progress fixture."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('actions', Path(__file__).with_name('audit-token-actions.py'))
actions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actions)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)[:240]))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.csp = [];
        addEventListener('securitypolicyviolation', e => csp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(60000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    search = page.locator('#duelist-avatar-search')
    grid = page.locator('#duelist-avatar-grid')
    detail = page.locator('#duelist-avatar-detail')
    use = page.locator('#duelist-avatar-select')
    active = grid.locator('[aria-pressed="true"]')

    def ids():
        assert not page.locator('#duelist-avatar-picker-root, #duelist-avatar-modal').locator(
            'svg, img, video, canvas, object, [data-duelist-avatar-mode]').count()
        cards = grid.locator('button')
        names = cards.evaluate_all('cards=>cards.map(e=>e.dataset.duelistAvatarPreview)')
        assert grid.locator('[data-avatar-profile]').evaluate_all(
            'items=>items.map(e=>e.dataset.avatarProfile)') == names
        assert cards.evaluate_all('''cards=>cards.every(
            e=>e.querySelector('strong').innerText.trim() && e.scrollWidth<=e.clientWidth+1
              && e.querySelector('.duelist-avatar-initials').innerText.trim().length===2
        )''')
        return names

    def current():
        card_id = active.get_attribute('data-duelist-avatar-preview')
        assert grid.locator('[tabindex="0"]').count() == 1 and active.get_attribute('tabindex') == '0'
        assert detail.get_attribute('data-duelist-avatar-id') == card_id
        return card_id

    def shot(name):
        assert page.evaluate("""() => [...document.querySelectorAll(
          '.duelist-avatar-dialog,.duelist-avatar-card,.duelist-avatar-goal,.duelist-avatar-grid,'
          +'.duelist-avatar-detail,.duelist-avatar-tools,.duelist-avatar-profile-heading,.duelist-avatar-unlock'
        )].every(el=>el.scrollWidth<=el.clientWidth+1)""")
        page.screenshot(path=output / f'{name}-{width}.png', animations='disabled')

    click('#duelist-avatar-open')
    # Opening the modal focuses the search input on the next animation frame.
    page.wait_for_function("() => document.activeElement.id === 'duelist-avatar-search'")
    assert current() == 'yugi'
    assert page.inner_text('#duelist-avatar-open [data-avatar-profile]') == 'YM'
    assert detail.locator('[data-avatar-profile]').inner_text() == 'YM'
    assert 'Yugi Moto' in detail.inner_text()
    assert page.inner_text('#duelist-avatar-collection-count') == '11/192 disponibles'
    assert page.locator('[data-avatar-goal]').count() == 4
    if width < 500:
        click('#duelist-avatar-browse')
    else:
        active.focus()
    assert active.evaluate('el=>el === document.activeElement')
    page.keyboard.press('ArrowRight')
    assert current() == 'atem'
    page.keyboard.press('ArrowDown')
    assert current() == ids()[1 + (2 if width < 500 else 4)]
    page.keyboard.press('End')
    assert current() == ids()[-1]
    page.keyboard.press('Home')
    assert current() == 'yugi'
    all_ids = ids()
    shot('profils')
    for i in range(7):
        assert active.evaluate('el=>el===document.activeElement'), page.evaluate("document.activeElement.outerHTML.slice(0,200)")
        active.press('PageDown')
        assert current() == ids()[0]
        assert page.inner_text('#duelist-avatar-page') == f'{i+2} / 8', [i, page.inner_text('#duelist-avatar-page'),errors]
        all_ids.extend(ids())
    assert len(set(all_ids)) == len(all_ids) == 192
    page.keyboard.press('PageUp')
    assert page.inner_text('#duelist-avatar-page') == '7 / 8'
    click('[data-avatar-goal="goal-duels"]')
    assert current() == 'tristan' and len(ids()) == 8
    page.keyboard.press('Enter')
    assert detail.evaluate('e=>e===document.activeElement')
    assert use.is_disabled()
    use.evaluate('e=>e.click()')
    assert page.evaluate("localStorage.getItem('ygo_duelist_avatar_v1')") is None
    click('#duelist-avatar-return')
    assert active.evaluate('el=>el === document.activeElement')
    click('[data-avatar-goal="goal-mission"]')
    assert ids() == ['solomon'] and 'Accessible en campagne' in detail.inner_text()
    click('[data-avatar-goal="goal-mission"]')
    search.fill('Marik')
    click('[data-duelist-avatar-preview="marik"]')
    assert 'Première formation' in detail.inner_text() and use.is_disabled()
    shot('condition')
    assert detail.locator('[data-avatar-profile]').inner_text() == 'MI'
    assert 'Malik Ishtar' in detail.inner_text()
    search.fill('zzz-no-result')
    assert not detail.is_visible() and not use.count() and not ids()
    assert not detail.locator('[data-avatar-profile]').count()
    click('#duelist-avatar-clear')
    assert current() == 'yugi' and len(ids()) == 24

    # This is simulated profile data, never a fabricated match result or a user save.
    page.evaluate("""() => {
      localStorage.setItem('ygo_duel_statistics', JSON.stringify({duels:3,wins:1,losses:2,draws:0}));
      localStorage.setItem('ygo_solo_campaign_v1', JSON.stringify({
        version:1, processedResultIds:[], missions:{'first-formation':{
          attempts:1, wins:1, bestMedal:2, bestPlayerLP:5800, bestTurnCount:5
        }}
      }));
    }""")
    page.reload(wait_until='domcontentloaded')
    click('#duelist-avatar-open')
    assert page.inner_text('#duelist-avatar-collection-count') == '21/192 disponibles'
    assert 'Encore 2 duels' in page.inner_text('#duelist-avatar-goals')
    assert 'Encore 1 médaille' in page.inner_text('#duelist-avatar-goals')
    shot('objectifs')
    click('[data-avatar-goal="goal-medals"]')
    assert '2 / 3' in detail.inner_text() and use.is_disabled()
    click('[data-avatar-goal="goal-mission"]')
    assert ids() == ['bastion', 'gong']
    page.select_option('#duelist-avatar-availability', 'available')
    search.fill('Tristan')
    click('[data-duelist-avatar-preview="tristan"]')
    assert use.is_enabled()
    use.press('Enter')
    assert current() == 'tristan' and use.is_disabled()
    assert active.evaluate('el=>el === document.activeElement')
    assert page.get_attribute('#player-label', 'data-avatar-id') == 'tristan'
    assert 'Tristan' in page.inner_text('#duelist-avatar-selection-status')
    shot('selection')
    page.keyboard.press('Escape')
    page.wait_for_function('() => document.activeElement.id==="duelist-avatar-open"')
    page.evaluate("localStorage.removeItem('ygo_duel_statistics')")
    page.reload(wait_until='domcontentloaded')
    click('#duelist-avatar-open')
    assert current() == 'tristan' and use.is_disabled()
    assert 'Acquis définitivement' in detail.inner_text()
    assert page.inner_text('#duelist-avatar-open [data-avatar-profile="tristan"]') == 'TT'
    assert not detail.locator('canvas, img, svg').count()
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, reachable=len(set(all_ids)), fresh=11, fixtureAvailable=21, keyboard=True,
                lockedRefused=True, campaignPrerequisites=True, textOnly=True, emptySearchClearsProfile=True,
                humanSelectionSurvivesCounterReset=True, horizontalOverflow=False, errors=errors)


if __name__ == '__main__':
    actions.run_browser(check, __doc__)
