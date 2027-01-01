import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { allLoadouts,playableDecks,drills,freshCircuit,encodeCircuit,readCircuit } from '../src/content/StarCircuit.js';
import { exercises,solves } from '../src/content/StarPractice.js';
import { auditStarPractice } from '../scripts/audit-star-practice.mjs';
import { workshops,workshopIds,markWorkshop,workshopDone,completedWorkshops } from '../src/content/StarWorkshops.js';
import { auditWorkshops } from '../scripts/audit-star-workshops.mjs';
import { openWorkshop } from '../src/core/native/NativeWorkshop.js';

test('guided combinations use real Club Deck copies including reserve and Extra Deck',async()=>{
  assert.deepEqual(workshopIds,drills);
  for(const w of workshops){
    const {mainDeck,extraDeck}=playableDecks(allLoadouts[w.deck][0]).player;
    const pool=mainDeck.slice();
    for(const n of [w.reserve,...w.hand,...w.field,...w.grave]){
      const code=Math.abs(n);
      const i=pool.findIndex(c=>Number(c.id)===code);
      assert.notEqual(i,-1,w.id+' '+code);
      const {src,copies,...data}=w.lookup(code);
      assert.deepEqual(data,pool.splice(i,1)[0]);
      assert.ok(existsSync(new URL('../public'+src,import.meta.url)));
    }
    if(w.deck<2)assert.ok(w.hand.includes(Number(w.target.id)));
    else assert.ok(extraDeck.some(c=>c.id===w.target.id));
    for(const t of [w.name,w.prompt,w.hint,w.lesson])assert.ok(t.trim());
  }
  await assert.rejects(openWorkshop({...workshops[0]}),TypeError);
});

test('a tutorial never grants stars, stakes, Duel results, short exercises or glove finishes',()=>{
  const state=freshCircuit(),original=encodeCircuit(state);
  assert.ok(!original.includes('workshops'));
  assert.equal(markWorkshop(state,{...workshops[0]}),false);
  for(const [i,w] of workshops.entries()){
    assert.equal(workshopDone(state,w),false);
    assert.equal(markWorkshop(state,w),true);
    assert.equal(markWorkshop(state,w),false);
    assert.equal(completedWorkshops(state),i+1);
    const copy=readCircuit(encodeCircuit(state));
    assert.equal(workshopDone(copy,w),true);
    assert.deepEqual(copy.workshops,state.workshops);
    delete copy.workshops;
    assert.equal(encodeCircuit(copy),original);
  }
  const id=workshops[0].id;
  for(const ids of [[id,id],['unknown'],null,{},[[id]],workshopIds.concat('bad'),false]){
    assert.equal(readCircuit(JSON.stringify({...JSON.parse(original),workshops:ids})),null);
  }
});

test('native guided Invocations accept all final zones, reject mistakes and allow material corrections',async()=>{
  const {rows,placements,blocked}=await auditWorkshops();
  assert.deepEqual(rows.map(x=>x.zones.length),[5,4,5,4,7,6,7,7,7,6,2,2]);
  assert.equal(placements,62);
  assert.equal(blocked,5);
  assert.equal(rows.reduce((n,r)=>n+r.gestures,0),87);
});

test('both practice courts use two exercises per club Deck and only available physical copies',()=>{
  const included=new Set(),available=new Set();
  assert.deepEqual(exercises.map(x=>x.id),allLoadouts.flatMap(([id])=>[id+'-1',id+'-2']));
  for(const x of exercises){
    const {mainDeck,extraDeck}=playableDecks(x.deck).player;
    const pool=[...mainDeck,...extraDeck];
    for(const c of pool)available.add(c.id);
    assert.ok(x.slots.length>=3&&x.slots.length<=6);
    for(const text of [x.goal,x.setup,x.hint,x.explanation])assert.ok(text?.trim());
    const own=pool.slice(), opponent=pool.slice(), locations=new Set();
    assert.equal(new Set(x.slots.map(slot=>slot.card)).size,x.slots.length);
    for(const {card,zone} of [{card:x.target,zone:'target'},...x.slots]){
      const copies=zone.includes('adverse')?opponent:own;
      const i=copies.findIndex(c=>c.id===card.id);
      assert.notEqual(i,-1,x.id+' '+card.name);
      const {src,copies:count,...data}=card;
      assert.deepEqual(data,copies.splice(i,1)[0]);
      assert.equal(count,pool.filter(c=>c.id===card.id).length);
      assert.ok(existsSync(new URL('../public'+src,import.meta.url)),src);
      if(zone!=='Main'&&zone!=='Cimetière'){
        const place=zone.split(' · ')[0];
        assert.ok(!locations.has(place),x.id+' '+place);
        locations.add(place);
      }
      included.add(card.id);
    }
  }
  assert.equal(available.size,34);
  assert.deepEqual(included,available);
});

test('one slot per physical copy, no duplicate clicks, fabricated positions or malformed indices',()=>{
  const fusion=exercises.find(x=>x.id==='three-dragons-1');
  for(const input of [null,undefined,'034',{},[],['0','3','4'],[0,0,0],[0,3,4,0],[0,3,-1],[0,3,6],[0,3,4.2],
    [0,3,,4],[0,3,Number.NaN],new Set(['0','3','4'])])assert.equal(solves(fusion,input),false);
  assert.equal(solves(null,[0,3,4]),false);
  assert.equal(solves({id:'extra'},[0,3,4]),false);
  assert.equal(solves({...fusion,slots:[]},[1,2,3]),false);
  assert.equal(solves(fusion,[0,3,4]),true);
  assert.equal(solves(fusion,new Set([4,0,3])),true);
});

test('all practice choices match the native TCG procedures, including alternative materials and face-down cards',async()=>{
  const rows=await auditStarPractice();
  assert.deepEqual(rows.map(row=>row.answers.length),[2,3,1,4,1,1,2,2,1,3,1,3]);
  assert.equal(rows.reduce((n,r)=>n+r.boards,0),45);
  assert.equal(rows.reduce((n,r)=>n+r.subsets,0),544);
  for(const [i,row] of rows.entries()){
    for(const solution of row.answers){
      const picks=solution.split(',').map(Number).reverse();
      assert.equal(solves(exercises[i],new Set(picks)),true,row.id);
    }
  }
});
