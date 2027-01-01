import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readLifeDisplay,saveLifeDisplay,applyLifeDisplay,lifeDisplayKey,lifeDisplays} from '../src/ui/DuelLifeDisplay.js';

test('LP display preferences validate storage and do not write game state',()=>{
  const entries=new Map([['ygo_star_circuit_v1','untouched']]);
  const app={dataset:{}},win={localStorage:{getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)},document:{querySelector:()=>app}};
  for(const {id} of lifeDisplays){
    assert.equal(saveLifeDisplay(win,id),true);
    assert.equal(readLifeDisplay(win),id);
    assert.equal(app.dataset.duelDisplay,id);
    assert.equal(entries.get('ygo_star_circuit_v1'),'untouched');
  }
  assert.equal(saveLifeDisplay(win,'bad-input'),false);
  entries.set(lifeDisplayKey,'bad-input');
  assert.equal(readLifeDisplay(win),'dm');
  const blocked={get localStorage(){throw new Error('disabled');}};
  assert.equal(readLifeDisplay(blocked),'dm');
  assert.equal(saveLifeDisplay(blocked,'gx'),false);
  applyLifeDisplay(null);
  applyLifeDisplay(app,'bad-input');
  assert.equal(app.dataset.duelDisplay,'dm');
});
