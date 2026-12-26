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


def capture_confirmation(page, kind):
    """Retain the production write at the exact moment a selection is confirmed."""
    page.evaluate("""kind => {
      const write = Storage.prototype.setItem;
      const key = 'ygo_active_duel_v1';
      const original=localStorage.getItem(key);
      const before=JSON.parse(original.slice(original.indexOf(':')+1));
      window.capturedAnswer=null;
      Storage.prototype.setItem=function(name,value) {
        const result=write.apply(this,arguments);
        if(this===localStorage && name===key) {
          const state=JSON.parse(value.slice(value.indexOf(':')+1));
          if(state.record.confirmed===kind && state.record.steps.length===before.record.steps.length+1) {
            if(state.selection || state.record.trace!==before.record.trace) throw Error('stale confirmation');
            window.capturedAnswer=value;
            Storage.prototype.setItem=write;
          }
        }
        return result;
      };
    }""",kind)


def resume_confirmation(page, click, view, kind):
    # Simulate closing at that first write by discarding any later checkpoints.
    # No response, command, metadata or checksum is manufactured by the test.
    page.wait_for_function('()=>!!window.capturedAnswer',timeout=12000)
    count=page.evaluate("""()=>{
      const text=window.capturedAnswer;
      localStorage.setItem('ygo_active_duel_v1',text);
      return JSON.parse(text.slice(text.indexOf(':')+1)).record.steps.length;
    }""")
    page.reload(wait_until='domcontentloaded')
    page.locator('#btn-resume-duel').wait_for(state='visible')
    assert 'Choix confirmé' in page.inner_text('#duel-resume-detail')
    click('#btn-resume-duel')
    page.locator('#start-modal').wait_for(state='hidden')
    view.setdefault('confirmed',[]).append(dict(kind=kind, answers=count))
