import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readLifeDisplay,saveLifeDisplay,applyLifeDisplay,lifeDisplayKey,lifeDisplays,lifeDisplayFit,fitLifeDisplayNumber} from '../src/ui/DuelLifeDisplay.js';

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
test('the same LP fit handles normal, Tag and large native values without changing LP',()=>{
  for(const [value,fit] of [[2000,1],[16000,.8],[100000,.6666666666666666],[2147483647,.4]]){
    assert.equal(lifeDisplayFit(value),fit);let actual;
    fitLifeDisplayNumber({style:{setProperty(k,v){assert.equal(k,'--lp-fit');actual=v;}}},value);
    assert.equal(actual,String(fit));
  }
});
