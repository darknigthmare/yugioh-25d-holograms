import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { inspectSpeedWorldSupport } from '../scripts/audit-speed-world-support.mjs';
import { speedWorldExample,speedStandby,speedDamage,speedOrdinarySpell,speedWorld2Math,speedWorldLessons } from '../src/content/SpeedWorldMath.js';
import { speedWorldLab } from '../src/ui/SpeedWorldLab.js';

test('the installed native resources do not confuse Speed Duel flags with missing anime Riding cards',async()=>{
  const data=JSON.parse(await readFile(new URL('../public/native/card-data.json',import.meta.url),'utf8'));
  const scripts=JSON.parse(await readFile(new URL('../public/native/scripts.json',import.meta.url),'utf8'));
  const report=inspectSpeedWorldSupport(data,scripts);
  assert.equal(report.rawRecords,14984);assert.equal(report.scriptFiles,13702);
  assert.equal(report.animeRecords,0);assert.deepEqual(report.cards,[]);
  assert.ok(report.modeSpeedDefinition.includes('DUEL_3_COLUMNS_FIELD'));
  assert.ok(report.modeSpeedDefinition.includes('DUEL_NO_MAIN_PHASE_2'));
  assert.equal(report.availableRidingFormat,false);assert.equal(report.createdCards,0);
});

test('counter calculations distinguish both anime versions at every threshold and never mutate their input',()=>{
  for(const version of [1,2])for(let counter=0;counter<=12;counter++)for(const player of [0,1]){
    const state=speedWorldExample(version,[counter,12-counter]),before=structuredClone(state);
    assert.deepEqual(speedStandby(state,1),state);
    const phase=speedStandby(state);assert.deepEqual(phase.counters,state.counters.map(n=>Math.min(12,n+1)));
    for(const damage of [0,999,1000,1999,2000,2500,12000]){
      const next=speedDamage(state,player,damage);
      assert.equal(next.counters[player],version===1?Math.max(0,state.counters[player]-Math.floor(damage/1000)):state.counters[player]);
      assert.equal(next.counters[1-player],state.counters[1-player]);
      assert.equal(next.lp[player],Math.max(0,4000-damage));
    }
    const penalty=speedOrdinarySpell(state,player);assert.equal(penalty.lp[player],2000);
    assert.deepEqual(state,before);
  }
  assert.throws(()=>speedDamage(speedWorldExample(),0,-1),RangeError);
  assert.throws(()=>speedDamage(speedWorldExample(),0,Infinity),RangeError);
});

test('cost exercises record unresolved actions and manufacture no cards or Deck',()=>{
  const state=speedWorldExample(2,[8,12]),before=structuredClone(state);
  const four=speedWorld2Math(state,0,4,3);assert.equal(four.amount,2400);assert.deepEqual(four.next.counters,[4,12]);assert.deepEqual(four.next.lp,[4000,1600]);
  const seven=speedWorld2Math(state,0,7);assert.equal(seven.pending,'draw-one');assert.deepEqual(seven.next.counters,[1,12]);
  const ten=speedWorld2Math(state,1,10);assert.equal(ten.pending,'choose-card-to-destroy');assert.deepEqual(ten.next.counters,[8,2]);
  assert.throws(()=>speedWorld2Math(state,0,10),RangeError);
  assert.throws(()=>speedWorld2Math(speedWorldExample(1,[12,12]),0,4,3),RangeError);
  assert.equal(Object.hasOwn(four.next,'deck'),false);assert.equal(Object.hasOwn(seven,'card'),false);assert.deepEqual(state,before);
});

test('the lesson completes through answers, recovers after a mistake and leaves riding and campaign values unchanged',()=>{
  const values=new Map([['native-duel','private-save-unchanged'],['city-save','stars-unchanged']]);
  const window={localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)}};
  let html='',view='',returned=0,focus;
  const create=()=>speedWorldLab({show:(v,h,p)=>{view=v;html=h;focus=p;},button:(id,label)=>`<button data-city="${id}">${label}</button>`,returnTo:()=>returned++,window});
  const riding={machine:'yusei-go',speed:22,travel:105,paused:false},before=structuredClone(riding);
  const lab=create();lab.open(riding);assert.equal(view,'riding');assert.equal(focus,riding);
  assert.match(html,/Atelier didactique/);assert.match(html,/0\/10/);
  for(let i=0;i<speedWorldLessons.length;i++)lab.command('speed-lesson-'+i,view);
  assert.match(html,/0\/10/);
  for(const [i,q] of speedWorldLessons.entries()){
    lab.command('speed-lesson-'+i,view);lab.command('speed-answer-'+((q.answer+1)%3),view);
    assert.match(html,/Essayez un autre résultat/);
    lab.command('speed-answer-'+q.answer,view);assert.match(html,/Calcul correct/);
  }
  assert.match(html,/10\/10/);assert.equal(values.get('native-duel'),'private-save-unchanged');assert.equal(values.get('city-save'),'stars-unchanged');
  assert.deepEqual(riding,{...before,paused:true});assert.equal(lab.keypress('tab',view),false);
  lab.command('speed-return',view);assert.equal(returned,1);assert.equal(lab.active,false);
  const resumed=create();resumed.open(riding);assert.match(html,/10\/10/);assert.equal(resumed.back(view),true);
});
