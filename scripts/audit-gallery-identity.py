#!/usr/bin/env python3
"""Verify the bilingual card galleries without opening or contacting external sites."""
import importlib.util
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

spec = importlib.util.spec_from_file_location('actions', Path(__file__).with_name('audit-token-actions.py'))
actions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actions)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)[:220]))
    page.on('request', lambda r: errors.append('External request: ' + r.url[:170])
            if r.url.startswith('http') and not r.url.startswith(url + '/') else None)
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.csp = [];
        addEventListener('securitypolicyviolation', e => csp.push([e.effectiveDirective, e.blockedURI]));""")
    page.set_default_timeout(75000)
    page.goto(url, wait_until='domcontentloaded')
    click = page.tap if width < 500 else page.click
    links = []

    def selected(query, code, cid, origin, capture=None):
        page.fill(prefix + 'query', query)
        if prefix == '#mg-':
            page.wait_for_selector(f'[data-monster="{int(code)}"]')
        status = prefix + ('code' if prefix == '#mg-' else 'meta')
        assert code in page.inner_text(status)
        assert page.get_attribute(prefix + 'credit', 'data-origin') == origin
        if origin in ('portrait', 'emblem'):
            assert 'Proxy' in page.inner_text(prefix + 'credit')
        link = page.locator(prefix + 'official')
        assert link.is_visible() and link.get_attribute('target') == '_blank'
        assert set(link.get_attribute('rel').split()) >= {'noopener', 'noreferrer'}
        assert link.get_attribute('referrerpolicy') == 'no-referrer'
        assert 'nouvel onglet' in link.get_attribute('aria-label')
        href = urlsplit(link.get_attribute('href'))
        params = parse_qs(href.query)
        assert href.scheme == 'https'
        if cid:
            assert href.hostname == 'www.db.yugioh-card.com'
            assert 'Fiche KONAMI' in link.inner_text() and params['cid'] == [str(cid)]
        else:
            assert 'communautaire' in link.inner_text() and href.hostname == 'ygoprodeck.com'
        links.append([query,code,cid])
        link.focus()
        assert link.evaluate('e=>e===document.activeElement')
        if capture:
            page.locator(prefix+'name').evaluate("el=>el.scrollIntoView({block:'center'})")
            assert page.evaluate("""() => [...document.querySelectorAll(
                '#monster-gallery-modal,.mg-layout,#mg-view,.mg-stage,.mg-filters,.gallery-reference,'
                +'#sigil-modal,.sg-shell,.sg-browser,#sg-detail,.sg-stage'
            )].every(n=>n.scrollWidth<=n.clientWidth+1)""")
            page.screenshot(path=output/f'{capture}-{width}.png', animations='disabled')

    def clear():
        page.fill(prefix+'query','aucune correspondance X00000000000')
        page.wait_for_selector(prefix+'official[href]',state='detached')
        click(prefix+'close')

    prefix = '#mg-'
    click('#btn-open-gallery')
    page.wait_for_selector('#mg-host canvas')
    selected('dragon blanc aux yeux bleus', '89631139', 4007, 'reference', 'dragon')
    assert 'Blue-Eyes White Dragon' in page.inner_text('#mg-name')
    selected('38578076', '100459002', 23566, 'portrait', 'code-imprime')
    selected('68811206', '68811206', None, 'portrait', 'sans-cid')
    selected('Blue–Eyes White Dragon', '89631139', 4007, 'reference')
    selected('gadget cyberse', '00645087', 13039, 'bundled')
    assert 'Gadget Cyberse' in page.inner_text('#mg-name') and 'Cyberse Gadget' in page.inner_text('#mg-name')
    clear()

    prefix = '#sg-'
    click('#btn-open-sigils')
    page.wait_for_selector('#sg-art .sg-picture')
    selected('double invocation', '43422537', 7219, 'image', 'double-invocation')
    assert 'Double Summon' in page.inner_text('#sg-name')
    selected('pot de cupidite', '55144522', 4844, 'image')
    assert page.is_disabled('#sg-add')
    selected('00000483','00000483',21470,'emblem','proxy')
    selected('Double Summon','43422537',7219,'image')
    selected('Duo Ojama','14470845',13296,'bundled','piege')
    clear()
    assert not errors and not page.evaluate('csp'), [errors,page.evaluate('csp')]
    return dict(width=width, selections=links, keyboard=True, errors=errors, externalRequests=0)


if __name__ == '__main__':
    actions.run_browser(check,__doc__)
