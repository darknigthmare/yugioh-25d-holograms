#!/usr/bin/env python3
"""Exercise YDK correction, review, cancellation and replacement under production headers."""
from collections import Counter
from pathlib import Path
import importlib.util

spec = importlib.util.spec_from_file_location('ui', Path(__file__).with_name('audit-token-actions.py'))
ui = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ui)


def expected_delta(before, after):
    """Match identical copies within each section before counting cross-section moves."""
    def copies(deck):
        return [Counter(map(int, deck[key])) for key in ('main', 'extra', 'side')]

    old, new = copies(before), copies(after)
    previous, current = sum(old, Counter()), sum(new, Counter())
    stayed = sum(sum((a & b).values()) for a, b in zip(old, new))
    return dict(added=sum((current - previous).values()),
                removed=sum((previous - current).values()),
                moved=sum((previous & current).values()) - stayed)


def check(page, url, width, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""window.csp = [];
        addEventListener('securitypolicyviolation', e => csp.push(e.effectiveDirective));""")
    page.set_default_timeout(30000)
    click = page.tap if width < 500 else page.click
    page.goto(url, wait_until='domcontentloaded')
    click('[data-deck-id="custom"]')
    click('[data-builder-preset="kaiba"]')
    page.wait_for_function("() => document.querySelector('#builder-catalogue-status').textContent.includes('19/10/2026')")
    assert 'manquantes' not in page.inner_text('#builder-image-count')
    click('#builder-images')
    page.wait_for_selector('#al-scope')
    assert page.input_value('#al-scope') == 'deck' and page.input_value('#al-filter') == 'all'
    click('#al-close')
    page.wait_for_function("() => document.activeElement.id === 'builder-images'")
    click('#ydk-panel summary')
    read = lambda: page.evaluate("JSON.parse(localStorage.getItem('ygo_custom_deck'))")
    kaiba = read()
    assert [len(kaiba[k]) for k in ('main', 'extra', 'side')] == [40, 3, 5]
    with page.expect_download() as downloading:
        click('#ydk-export')
    raw_ydk = downloading.value.path().read_bytes()
    content = raw_ydk.decode('utf-8').replace('\r\n', '\n')
    assert content.count('#main') == content.count('#extra') == content.count('!side') == 1
    assert content.splitlines()[2] == '89631139'
    click('[data-builder-preset="yugi"]')
    original = read()
    assert original != kaiba
    field = page.locator('#ydk-text')
    preview = page.locator('#ydk-preview')
    panel = page.locator('#ydk-panel')
    suggestions = page.locator('#ydk-suggestions button')
    expected = expected_delta(original, kaiba)
    assert expected == dict(added=23, removed=22, moved=9), expected

    def inactive():
        assert preview.is_hidden() and not page.is_visible('#ydk-apply')

    def review(before, delta, reordered=False):
        preview.wait_for(state='visible')
        page.wait_for_selector('#ydk-apply')
        assert page.is_visible('#ydk-cancel')
        assert page.evaluate("document.activeElement.id === 'ydk-heading'")
        assert field.get_attribute('aria-invalid') is None
        assert read() == before
        actual = page.eval_on_selector('#ydk-delta', '''({dataset:d}) =>
            ({added:Number(d.added), removed:Number(d.removed), moved:Number(d.moved)})''')
        assert actual == delta, [actual, delta]
        assert panel.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
        assert preview.locator('.ydk-section').count() == 3
        if any(delta.values()):
            totals = Counter()
            for entry in preview.locator('.ydk-change strong').all_text_contents():
                label, copies = entry.split(' × ')
                totals[label.split()[0]] += int(copies)
            assert totals == {'Ajout': delta['added'], 'Retrait': delta['removed'],
                              'Vers': delta['moved'], 'Depuis': delta['moved']}, totals
        else:
            assert preview.locator('.ydk-change').count() == 0
            assert ('ordre des cartes' if reordered else 'aucun changement') in preview.inner_text().lower()

    inactive()
    appended = len(content.splitlines()) + 1
    blue_eyes_lines = [n for n, line in enumerate(content.splitlines(), 1) if line == '89631139']
    all_copies = ', '.join(map(str, [*blue_eyes_lines, appended]))
    for candidate, fragment, location in [
            (content.replace('89631139', '999999999', 1), 'inconnu', 'Ligne 3'),
            (content + '68462976\n', 'interdite', f'Ligne {appended}'),
            (content + '89631139\n', 'exemplaires', f'Lignes {all_copies}')]:
        field.fill(candidate)
        click('#ydk-check')
        page.wait_for_function("s=>document.querySelector('#ydk-panel').innerText.includes(s)", arg=fragment)
        inactive()
        assert location in panel.inner_text()
        assert read() == original

    # One printed title can correspond to two distinct numbers. Never pick one automatically.
    ambiguous = content.replace('89631139', 'Magicien Sombre', 1)
    field.fill(ambiguous)
    click('#ydk-check')
    suggestions.first.wait_for(state='visible')
    choices = suggestions.all_inner_texts()
    assert len(choices) == 2
    assert all(any(number in label for label in choices) for number in ['36996508', '46986414'])
    assert field.input_value() == ambiguous and read() == original
    inactive()

    # A print code may be suggested, but never silently inserted or applied.
    edition = content.replace('89631139', 'LDD-F001', 1)
    field.fill(edition)
    assert suggestions.first.is_hidden()
    click('#ydk-check')
    suggestions.first.wait_for(state='visible')
    assert field.input_value() == edition and read() == original
    inactive()
    assert suggestions.count() == 1
    assert field.get_attribute('aria-invalid') == 'true'
    assert field.evaluate('el => el.value.slice(el.selectionStart, el.selectionEnd)') == 'LDD-F001'
    assert suggestions.first.evaluate('el => document.activeElement === el')
    assert panel.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    page.locator('#ydk-suggestions').screenshot(path=output / f'suggestion-{width}.png', animations='disabled')
    click('#ydk-suggestions button')
    assert field.input_value() == content
    review(original, expected)
    click('#ydk-cancel')
    inactive()
    assert page.evaluate("document.activeElement.id === 'ydk-check'")
    assert read() == original
    assert page.locator('#builder-my-deck-list .builder-card-item').count() == 47

    # File uploads also have a byte limit, including otherwise valid comments.
    oversized = raw_ydk + b'//' + b'x' * (65537 - len(raw_ydk) - 2)
    page.set_input_files('#ydk-file', dict(name='long.ydk', mimeType='text/plain', buffer=oversized))
    page.wait_for_function("() => document.querySelector('#ydk-status').innerText.includes('64 Kio')")
    inactive()
    assert read() == original

    # Use the actual downloaded file and commit only after reviewing all sections.
    page.set_input_files('#ydk-file', dict(name='kaiba.ydk', mimeType='text/plain', buffer=raw_ydk))
    review(original, expected)
    (preview if width < 500 else panel).screenshot(path=output / f'import-{width}.png', animations='disabled')
    click('.ydk-section:last-child > summary')
    click('.ydk-section:last-child details > summary')
    side = preview.locator('.ydk-section:last-child ol')
    assert side.is_visible()
    assert [int(line.rsplit(' · ', 1)[1]) for line in side.locator('li').all_text_contents()] == [
        int(line) for line in content.split('!side\n')[1].splitlines()]
    assert panel.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    detail = preview.locator('.ydk-section:last-child') if width < 500 else preview
    detail.screenshot(path=output / f'side-{width}.png', animations='disabled')
    click('#ydk-apply')
    inactive()
    assert read() == kaiba
    assert page.inner_text('#deck-validity-badge') == 'Deck valide'
    assert page.locator('#builder-my-deck-list .builder-card-item').count() == 48
    page.reload(wait_until='domcontentloaded')
    click('[data-deck-id="custom"]')
    assert read() == kaiba
    click('#ydk-panel summary')
    field.fill(content)
    click('#ydk-check')
    review(kaiba, expected_delta(kaiba, kaiba))
    field.fill(content + '// modified')
    inactive()
    assert read() == kaiba
    lines = content.splitlines()
    last = lines.index('#extra') - 1
    lines[2], lines[last] = lines[last], lines[2]
    assert lines[2] != lines[last]
    field.fill('\n'.join(lines))
    click('#ydk-check')
    review(kaiba, expected_delta(kaiba, kaiba), reordered=True)
    click('#ydk-cancel')
    inactive()
    assert read() == kaiba
    field.fill(content)
    click('#ydk-check')
    review(kaiba, expected_delta(kaiba, kaiba))
    click('[data-builder-preset="yugi"]')
    click('#ydk-apply')
    assert 'changé' in page.inner_text('#ydk-status') and read() == original
    inactive()
    # A legitimate save in another tab must survive a stale confirmation.
    field.fill(content)
    click('#ydk-check')
    review(original, expected)
    with page.expect_popup() as popup:
        page.evaluate("() => {window.open(location.href, '_blank')}")
    other = popup.value
    try:
        other.click('[data-deck-id="custom"]')
        other.click('[data-builder-preset="joey"]')
        joey = read()
        assert joey and joey not in (original, kaiba)
    finally:
        other.close()
    click('#ydk-apply')
    inactive()
    assert 'autre onglet' in page.inner_text('#ydk-status') and read() == joey
    assert not errors and not page.evaluate('csp'), [errors, page.evaluate('csp')]
    return dict(width=width, preservedAfterInvalid=3, oversizedRejected=True, main=40, extra=3, side=5,
                delta=expected, correctedEdition='LDD-F001', ambiguousChoices=2, cancelledWithoutReplacing=True,
                unchangedPreview=True, reorderedPreview=True, sideOrderVerified=True,
                guardedAgainstEdits=True, guardedAcrossTabs=True, recoveredOnReload=True, errors=errors)


if __name__ == '__main__':
    ui.run_browser(check, __doc__)
