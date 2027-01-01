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
        // Once the answer is durable, simulate an interrupted page. Do
        // not let the next automatic priority race the Playwright reload.
        if (window.capturedAnswer && this===localStorage && name===key) return;
        const result=write.apply(this,arguments);
        if(this===localStorage && name===key) {
          const state=JSON.parse(value.slice(value.indexOf(':')+1));
          if(state.record.confirmed===kind && state.record.steps.length===before.record.steps.length+1) {
            if(state.selection || state.record.trace!==before.record.trace) throw Error('stale confirmation');
            window.capturedAnswer=value;
          }
        }
        return result;
      };
    }""",kind)


def resume_confirmation(page, click, view, kind):
    # Simulate closing at that first write by discarding any later checkpoints.
    # No response, command, metadata or checksum is manufactured by the test.
    page.wait_for_function('()=>!!window.capturedAnswer',timeout=12000)
    count,decision=page.evaluate("""()=>{
      const text=window.capturedAnswer;
      if (text!==localStorage.getItem('ygo_active_duel_v1')) throw Error('confirmation overwritten');
      const record=JSON.parse(text.slice(text.indexOf(':')+1)).record;
      return [record.steps.length,record.decision];
    }""")
    page.reload(wait_until='domcontentloaded')
    page.locator('#btn-resume-duel').wait_for(state='visible')
    detail = page.inner_text('#duel-resume-detail')
    assert 'Choix confirmé' in detail
    assert set(decision) == {'link','action','side','resolving'} and decision['side'] == 'player'
    if decision['link']:
        assert 'Maillon ' + str(decision['link']) in detail
    assert ('en résolution' in detail) == decision['resolving']
    actions = {'discard':'défausse','show':'carte à montrer','banish':'bannissement'}
    if decision['action'] in actions:
        assert actions[decision['action']] in detail
    click('#btn-resume-duel')
    page.locator('#start-modal').wait_for(state='hidden')
    view.setdefault('confirmed',[]).append(dict(kind=kind, answers=count, **decision))


def capture_transition(page, chain, stage, link, payments=None):
    """Stop subsequent writes after the real public Chain event reaches storage."""
    page.evaluate("""([chain,stage,link,payments]) => {
      const write = Storage.prototype.setItem;
      const key = 'ygo_active_duel_v1';
      window.transitionSnapshot=null;
      Storage.prototype.setItem=function(name,value) {
        if(this!==localStorage || name!==key) return write.apply(this,arguments);
        if(window.transitionSnapshot) return;
        const result=write.apply(this,arguments);
        const state=JSON.parse(value.slice(value.indexOf(':')+1));
        const point=state.record.transition;
        if(point && point.chain===chain && point.stage===stage && point.link===link
            && (point.payments??null)===payments) {
          if(state.selection || state.record.priority || state.record.confirmed || state.record.pending)
            throw Error('ambiguous checkpoint');
          window.transitionSnapshot=value;
        }
        return result;
      };
    }""",[chain,stage,link,payments])


def resume_transition(page, click, view, following=None):
    """Reload a captured checkpoint, optionally stopping at the very next event."""
    page.wait_for_function('()=>!!window.transitionSnapshot',timeout=20000)
    point=page.evaluate("""()=>{
      const text=window.transitionSnapshot;
      if(text!==localStorage.getItem('ygo_active_duel_v1')) throw Error('transition overwritten');
      return JSON.parse(text.slice(text.indexOf(':')+1)).record.transition;
    }""")
    fields = {'chain','stage','link','offset'}
    if point['stage'] in ('payment','paid'):
        fields.add('payments')
        assert point['payments']>0
        if 'cost' in point:
            assert point['stage']=='payment' and point['cost'] in ('banish','discard','lp')
            fields.add('cost')
    assert set(point)==fields
    page.reload(wait_until='domcontentloaded')
    page.locator('#btn-resume-duel').wait_for(state='visible')
    label=page.inner_text('#duel-resume-detail')
    assert 'Chaîne '+str(point['chain']) in label
    if point['link'] and point['stage']!='start':
        assert 'Maillon '+str(point['link']) in label
    assert {'start':'Début de Chaîne','end':'Chaîne terminée','solving':'en résolution',
            'resolved':'résolu','payment':'Paiement du coût · étape '+str(point.get('payments')),
            'paid':'Coût payé','shown':'Carte montrée'}[point['stage']] in label
    if 'cost' in point:
        assert {'banish':'bannissement','lp':'paiement de LP','discard':'défausse'}[point['cost']] in label
    if following:
        capture_transition(page,*following)
    click('#btn-resume-duel')
    page.locator('#start-modal').wait_for(state='hidden')
    view.setdefault('transitions',[]).append(point)
