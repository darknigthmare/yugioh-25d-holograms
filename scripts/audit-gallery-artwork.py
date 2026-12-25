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
        image = page.locator(selector + ' img')
        assert image.count() == 1 and image.is_visible()
        assert image.get_attribute('src') == manifest[code]
        image.evaluate("el => el.decode()")
        assert image.evaluate('el => el.naturalWidth > 64 && el.getBoundingClientRect().width > 48')

    click('#btn-open-gallery')
    page.wait_for_selector('#mg-source img')
    for origin, total in [('illustrated',105), ('front',51), ('missing',9270), ('bundled',54)]:
        page.select_option('#mg-images',origin)
        assert count('#mg-count') == total
    page.fill('#mg-query', '00645087')
    page.wait_for_selector('#mg-host[data-monster="645087"]')
    assert page.get_attribute('#mg-credit','data-origin') == 'bundled'
    inspect('#mg-grid button[aria-pressed="true"]', '645087')
    inspect('#mg-source', '645087')
    assert page.locator('#mg-source').get_attribute('aria-label').endswith('Cyberse Gadget')
    assert not page.locator('#monster-gallery-modal canvas').count()
    assert not page.is_visible('#mg-version')
    shot('monstre', '#mg-stage')
    page.press('#mg-zoom','ArrowRight')
    assert page.input_value('#mg-zoom') == '1.1'
    assert page.locator('#mg-source').evaluate('el => el.scrollWidth > el.clientWidth && el.scrollHeight > el.clientHeight')
    click('#mg-center')
    assert page.input_value('#mg-zoom') == '1'
    page.select_option('#mg-images','personal')
    assert count('#mg-count') == 0 and not page.locator('#mg-source img').count()
    click('#mg-reset')
    page.fill('#mg-query', '89631139')
    page.wait_for_selector('#mg-host[data-monster="89631139"]')
    assert page.locator('#mg-version option').count() == 9
    page.select_option('#mg-version',index=1)
    assert page.get_attribute('#mg-source img','src') == '/cards/small/89631139.jpg'
    page.select_option('#mg-version',index=2)
    assert page.inner_text('#mg-credit') == 'Variante 1'
    page.locator('#mg-source img').evaluate('el=>el.decode()')
    shot('variante','#mg-stage')
    click('#mg-close')
    assert not page.locator('#mg-grid img,#mg-source img').count()

    click('#btn-open-sigils')
    page.wait_for_selector('#sg-source img')
    for source, total in [('illustrated',393), ('missing',4588), ('personal',0), ('front',355)]:
        page.select_option('#sg-images', source)
        assert count('#sg-count') == total
    page.fill('#sg-query', '43422537')
    img = page.locator('#sg-source img')
    assert img.get_attribute('src') == '/cards/small/43422537.jpg'
    img.evaluate('el=>el.decode()')
    assert not page.is_visible('#sg-version')
    shot('carte-entiere', '#sg-art')
    page.fill('#sg-query', '')
    page.select_option('#sg-images', 'bundled')
    assert count('#sg-count') == 38
    for family, total, code in [('spell', 23, '904185'), ('trap', 15, '14470845')]:
        page.select_option('#sg-family', family)
        assert count('#sg-count') == total
        page.fill('#sg-query', code)
        inspect('#sg-art', code)
        inspect('#sg-grid button[aria-pressed="true"]', code)
        assert page.get_attribute('#sg-credit', 'data-origin') == 'bundled'
        assert not page.locator('#sigil-modal canvas').count()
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
    assert not page.locator('#sg-grid img,#sg-source img').count()
    decoded = page.evaluate("""async paths=>{
      for (const path of paths) {
        const img = new Image(); img.src = path;
        await img.decode();
        if (img.naturalWidth<64 || img.naturalHeight<64) throw Error(path);
      }
      return paths.length;
    }""", list(manifest.values()))
    assert decoded == 92
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, decoded=decoded, monsters=105, fronts=51, illustrations=54,
                spellsAndTraps=393, newSpells=23, newTraps=15, realDoubleSummon=True,
                keyboard=True, zoom=True, variants=7, activation=True, errors=errors)


if __name__ == '__main__':
    actions.run_browser(check, __doc__)
