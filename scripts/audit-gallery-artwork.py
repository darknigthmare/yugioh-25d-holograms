#!/usr/bin/env python3
"""Check each bundled illustration and both image galleries under production headers."""
import importlib.util
import json
from pathlib import Path

spec = importlib.util.spec_from_file_location('actions', Path(__file__).with_name('audit-token-actions.py'))
actions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actions)
manifest = json.loads((Path(__file__).resolve().parents[1] / 'src/ui/BundledArtwork.json').read_text())


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)[:220]))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.csp = [];
        addEventListener('securitypolicyviolation', e => csp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(60000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click

    def count(selector):
        return int(''.join(page.inner_text(selector).split()[:-1]))

    def shot(name, target):
        page.locator(target).evaluate("el=>el.scrollIntoView({block:'center'})")
        assert page.evaluate("""() => [...document.querySelectorAll(
          '#monster-gallery-modal,.mg-layout,#mg-view,.mg-stage,.mg-filters,'
          +'#sigil-modal,.sg-shell,.sg-browser,#sg-detail,.sg-stage'
        )].every(node=>node.scrollWidth<=node.clientWidth+1)""")
        page.screenshot(path=output / f'{name}-{width}.png', animations='disabled')

    def inspect(selector, code):
        art = page.locator(selector + ' .local-artwork[data-source="bundled"]')
        assert art.count() == 1 and art.is_visible()
        assert art.evaluate("""async (el,path)=>{
          const rect = el.getBoundingClientRect(), parent = el.parentElement.getBoundingClientRect();
          if (rect.width < 48 || Math.abs(rect.height-parent.height)>1 || Math.abs(rect.width-parent.width)>1) return false;
          const img = new Image();
          img.src = getComputedStyle(el).backgroundImage.slice(5,-2);
          await img.decode();
          return img.naturalWidth > 64 && new URL(img.src).pathname === path;
        }""", manifest[code]), code

    click('#btn-open-gallery')
    page.wait_for_selector('#mg-host canvas')
    page.select_option('#mg-mode', 'illustrated')
    assert count('#mg-count') == 104
    page.select_option('#mg-mode', 'reference')
    assert count('#mg-count') == 51
    assert not page.is_visible('#mg-up')
    page.select_option('#mg-mode', 'bundled')
    assert count('#mg-count') == 53
    page.fill('#mg-query', '00645087')
    page.wait_for_selector('#mg-host [data-monster="645087"]')
    assert 'manuel' in page.inner_text('#mg-credit')
    inspect('#mg-grid button[aria-pressed="true"]', '645087')
    inspect('#mg-source', '645087')
    assert page.locator('#mg-source').get_attribute('aria-label').endswith('Cyberse Gadget')
    assert not page.is_visible('#mg-whole')
    assert page.locator('#mg-host canvas').count() == 1
    page.wait_for_function("""() => {
      const rect = id => document.getElementById('mg-'+id).getBoundingClientRect();
      return rect('back').right <= rect('left').left && rect('forward').left >= rect('zoom').right;
    }""", timeout=3000)
    shot('monstre', '#mg-stage')
    click('#mg-up')
    assert page.get_attribute('#mg-host', 'data-elevation') == '15'
    page.press('#mg-host', 'ArrowDown')
    assert page.get_attribute('#mg-host', 'data-elevation') == '0'
    click('#mg-overlay')
    page.press('#mg-reveal', 'ArrowRight')
    assert page.input_value('#mg-reveal') == '51'
    click('#mg-right')
    assert page.get_attribute('#mg-host', 'data-token-atlas-angle') != '-14'
    shot('superposition', '#mg-stage')
    click('#mg-overlay')
    click('#mg-compare')
    assert not page.locator('#mg-source .local-artwork').count()
    click('#mg-compare')
    inspect('#mg-source', '645087')
    page.select_option('#mg-mode', 'personal')
    assert count('#mg-count') == 0 and not page.locator('#mg-source .local-artwork').count()
    click('#mg-reset')
    click('#mg-close')
    assert not page.locator('#mg-grid .local-artwork').count()

    click('#btn-open-sigils')
    page.wait_for_selector('#sg-art .sg-picture')
    for source, total in [('illustrated',393), ('emblem',4588), ('personal',0), ('image',355)]:
        page.select_option('#sg-source', source)
        assert count('#sg-count') == total
    page.fill('#sg-query', '43422537')
    img = page.locator('#sg-art .sg-picture > img')
    assert img.get_attribute('src') == '/cards/small/43422537.jpg'
    img.evaluate('el=>el.decode()')
    shot('carte-entiere', '#sg-art')
    page.fill('#sg-query', '')
    page.select_option('#sg-source', 'bundled')
    assert count('#sg-count') == 38
    for family, total, code in [('spell', 23, '904185'), ('trap', 15, '14470845')]:
        page.select_option('#sg-family', family)
        assert count('#sg-count') == total
        page.fill('#sg-query', code)
        inspect('#sg-art', code)
        inspect('#sg-grid button[aria-pressed="true"]', code)
        assert page.get_attribute('#sg-credit', 'data-origin') == 'bundled'
        assert not page.locator('#sg-art .sg-picture').evaluate('el => el.style.backgroundImage')
        # Capture the click synchronously. Reduced motion removes the effect
        # after 380 ms, which may pass before Playwright can read the DOM.
        page.locator('#sg-demo').evaluate("""button => {
          delete button.dataset.bursts;
          button.addEventListener('click', () => {
            button.dataset.bursts = document.querySelectorAll('#sg-art .st-burst').length;
          }, {once:true});
        }""")
        click('#sg-demo')
        assert page.get_attribute('#sg-demo', 'data-bursts') == '1'
        shot(family, '#sg-art')
        page.fill('#sg-query', '')
    page.select_option('#sg-family', 'spell')
    page.fill('#sg-query', '03129527')
    assert page.is_disabled('#sg-add') and page.inner_text('#sg-status') == 'Hors TCG'
    click('#sg-close')
    assert not page.locator('#sg-grid .local-artwork').count()
    decoded = page.evaluate("""async paths=>{
      for (const path of paths) {
        const img = new Image(); img.src = path;
        await img.decode();
        if (img.naturalWidth<64 || img.naturalHeight<64) throw Error(path);
      }
      return paths.length;
    }""", list(manifest.values()))
    assert decoded == 91
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, decoded=decoded, monsterComparisons=104, preset=51, manual=53,
                spellsAndTraps=393, newSpells=23, newTraps=15, realDoubleSummon=True,
                keyboard=True, overlay=True, activation=True, errors=errors)


if __name__ == '__main__':
    actions.run_browser(check, __doc__)
