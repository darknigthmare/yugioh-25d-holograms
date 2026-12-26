"""Reopen the same pending human prompt without exposing the raw response log."""

def reload_prompt(page, click, view, kind, expected=None):
    def checkpoint():
        return page.evaluate("""() => {
          const raw = localStorage.getItem('ygo_active_duel_v1');
          const {selection,record} = JSON.parse(raw.slice(raw.indexOf(':')+1));
          return {selection, trace:record.trace, answers:record.steps.length};
        }""")
    before = checkpoint()
    if expected is not None:
        selection = before['selection']
        assert set(selection) == {'kind','trace','values'}
        assert selection['kind'] == kind and selection['trace'] == before['trace']
        assert selection['values'] == expected, selection['values']
    else:
        assert not before.get('selection')
    page.reload(wait_until='domcontentloaded')
    click('#btn-resume-duel')
    page.locator('#start-modal').wait_for(state='hidden')
    page.locator('#board-decision-prompt').wait_for(state='visible')
    assert checkpoint() == before
    view.setdefault('resumed',[]).append(dict(kind=kind, answers=before['answers'], values=expected))
