import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { lessons, solveLesson } from '../src/content/StarValleyLab.js';
import { STARTER_CARDS, EXTRA_DECK_CARDS } from '../src/cards.js';
import { CLASSIC_FIELD_SPELLS } from '../src/core/ClassicFieldSpellEffects.js';
import { encodeCircuit, readCircuit } from '../src/content/StarCircuit.js';
import { auditStarValley, auditValleyProgress } from '../scripts/audit-star-valley.mjs';
import { beacons } from '../src/content/StarSea.js';
import { sounding } from '../src/content/StarSoundings.js';

test('Each classic Field Spell has a Type lesson, a shared Field and a replacement battle with real local cards',()=>{
  const catalogue=new Map([...STARTER_CARDS,...EXTRA_DECK_CARDS].map(card=>[card.id,card]));
  assert.deepEqual(lessons.map(x=>x.id),CLASSIC_FIELD_SPELLS.flatMap(c=>[1,2,3].map(step=>c.id+'-'+step)));
  const monsters=new Set(),fields=new Set();
  for(const x of lessons){
    assert.equal(x.id,x.fieldId+'-'+x.step);
    assert.equal(x.field.id,x.fieldId);
    for(const text of [x.title,x.goal,x.setup,x.hint,x.explanation,...x.choices])assert.ok(text?.trim());
    assert.equal(!!x.opponentField,x.step===2);
    assert.equal(!!x.replacedField,x.step===3);
    assert.equal(x.choices.length,x.step===3?4:0);
    assert.equal(new Set(x.choices).size,x.choices.length);
    assert.equal(x.slots.length,x.step===3?2:6);
    assert.equal(new Set(x.slots.map(slot=>slot.card)).size,x.slots.length);
    for(const [index,s] of x.slots.entries()){
      assert.equal(s.card.card_type,'monster');
      assert.equal(s.side,Number(index>=x.slots.length/2));
      assert.ok(s.attribute&&s.race&&s.zone);
      assert.match(s.zone,s.position==='attack'?/ATK/:/DEF/);
      assert.match(s.zone,s.side?/Adversaire/:/Vous/);
      monsters.add(s.card.id);
    }
    const spells=[x.field,x.replacedField,x.opponentField].filter(Boolean);
    for(const c of spells){
      assert.equal(c.race,'Field');
      assert.ok(c.rulesText);
      fields.add(c.id);
    }
    for(const {src,...card} of [...spells,...x.slots.map(s=>s.card)]){
      assert.deepEqual(card,catalogue.get(card.id));
      assert.equal(src,'/cards/small/'+Number(card.id)+'.jpg');
      assert.ok(existsSync(new URL('../public'+src,import.meta.url)));
    }
  }
  assert.equal(monsters.size,27);
  assert.equal(fields.size,12);
});

test('Selecting one copy cannot stand for both sides, duplicate and malformed choices are rejected',()=>{
  const umi=lessons.find(x=>x.id==='22702055-1');
  assert.equal(solveLesson(umi,[5,1]),true);
  assert.equal(solveLesson(umi,new Set([5,1])),true);
  for(const bad of [null,undefined,{},[],[1],[5],[1,1],[5,5],[1,1,5],[1,5,0],[1,'5'],[-1,5],[1,6],[1,,5],['1','5'],[1,NaN]]) {
    assert.equal(solveLesson(umi,bad),false);
  }
  assert.equal(solveLesson(null,[1,5]),false);
  assert.equal(solveLesson({id:'missing'},[1,5]),false);
  assert.equal(solveLesson({...umi,slots:[]},[]),false);
});

test('Native Field activations confirm all selections, both orders of simultaneous Fields and six different battles',async t=>{
  const rows=await auditStarValley();
  assert.equal(rows.length,18);
  const runs=rows.flatMap(row=>row.runs);
  assert.equal(runs.length,30);
  const moves=runs.flatMap(run=>run.moves);
  assert.equal(moves.length,48);
  assert.equal(moves.flatMap(move=>move.stats).length,216);
  assert.equal(rows.reduce((n,row)=>n+row.subsets,0),864);
  const find=id=>rows.find(r=>r.id===id);
  await t.test('each waterway beacon reports the same current DEF in both native Field activation orders',()=>{
    assert.equal(beacons.length,6);
    for(const v of beacons){
      const {slot,offset,lesson,result,options}=sounding(v);
      assert.equal(lesson.fieldId,v.id);
      assert.equal(lesson.step,2);
      assert.equal(new Set(options).size,3);
      assert.ok(options.includes(result));
      const {runs}=find(lesson.id);
      assert.equal(runs.length,2);
      for(const row of runs){
        const monster=row.moves.at(-1).stats[offset];
        assert.equal(monster.id,slot.card.id);
        assert.equal(monster.def,result);
      }
    }
  });
  for(const x of lessons){
    const row=find(x.id);
    assert.ok(solveLesson(x,row.answer));
    if(x.step!==3){
      assert.ok(row.answer.length>=2&&row.answer.length<x.slots.length);
      assert.deepEqual(new Set(row.answer.map(i=>x.slots[i].side)),new Set([0,1]));
    }
    if(x.step===2){
      assert.deepEqual(row.runs.map(r=>r.moves.map(m=>m.side)),[[0,1],[1,0]]);
    }
  }
  const stat=(id,index)=>{
    const {atk,def}=find(id).runs[0].moves.at(-1).stats[index];
    return [atk,def];
  };
  assert.deepEqual(stat('59197169-1',0),[300,300]);
  assert.deepEqual(stat('59197169-2',1),[1200,200]);
  assert.deepEqual(stat('22702055-2',0),[1400,300]);
  assert.deepEqual(stat('22702055-2',3),[2500,0]);
  assert.deepEqual(stat('87430998-2',0),[1600,1900]);
  assert.deepEqual(stat('50913601-2',3),[3200,1800]);
  assert.deepEqual(stat('86318356-2',1),[2100,1550]);
  assert.deepEqual(stat('23424603-2',1),[2500,500]);
  const battles=rows.filter(row=>row.id.endsWith('-3'));
  assert.deepEqual(battles.map(r=>r.runs[0].combat),[
    {damage:[0,400],destroyed:[false,true]},
    {damage:[300,0],destroyed:[true,false]},
    {damage:[0,0],destroyed:[true,true]},
    {damage:[0,0],destroyed:[false,true]},
    {damage:[100,0],destroyed:[false,false]},
    {damage:[0,0],destroyed:[false,false]}
  ]);
  await t.test('Eighteen correct choices survive restarts, replays grant no extra seal, and only the last one opens the aqueduct',()=>{
    const state=auditValleyProgress(rows);
    assert.deepEqual(new Set(state.seals),new Set(lessons.map(x=>x.id)));
    assert.equal(state.stars,2);
    assert.deepEqual(state.history,[]);
    const original=JSON.parse(encodeCircuit(state));
    assert.equal(original.sluice,true);
    assert.equal(readCircuit(JSON.stringify({...original,seals:original.seals.slice(1)})),null);
    assert.equal(readCircuit(JSON.stringify({...original,sluice:1})),null);
    for(const seals of [[state.seals[0],state.seals[0]],['59197169-4'],[0],null,'']){
      assert.equal(readCircuit(JSON.stringify({...original,seals})),null);
    }
  });
  t.diagnostic('30 native positions, 48 activations, 12 battles, 864 subsets');
});
