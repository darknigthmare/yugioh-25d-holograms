import test from 'node:test';
import assert from 'node:assert/strict';
import { auditStarSeason } from '../scripts/audit-star-season.mjs';
import { allVenues, ceremonyArchive, dawnAvailable, drills, hasFinish, readCircuit } from '../src/content/StarCircuit.js';

test('One native tournament reaches all twelve opponents, six finishes and the final signal after portable restarts',async t=>{
  const {engine,rows,finishes,trails,titles,circuit}=await auditStarSeason();
  assert.equal(engine,'ocgcore-wasm');
  assert.equal(rows.length,15);
  assert.deepEqual(rows.slice(0,12).map(row=>row.opponent),allVenues.map(v=>v.opponent.opponentName));
  assert.deepEqual(rows.slice(12).map(row=>row.id),['city-8-synchronization','city-4-rank-four','city-0-link-exchange']);
  assert.deepEqual(rows.map(row=>row.stake),[1,2,1,2,1,1,0,0,0,0,0,0,0,0,0]);
  assert.deepEqual(rows.map(row=>row.stars),[3,5,6,8,9,10,10,10,10,10,10,10,10,10,10]);
  assert.ok(rows.every(row=>row.winner==='player'&&row.reason==='lp_zero'&&row.playerLP>0));
  assert.ok(rows.every(row=>row.replayed>0&&row.steps>row.replayed));
  assert.deepEqual(rows.filter(row=>row.award).map(row=>row.type),['tribute','ritual','fusion','synchro','xyz','link']);
  const loaded=readCircuit(JSON.stringify(circuit));
  assert.ok(loaded.champion&&dawnAvailable(loaded)&&loaded.dawn);
  assert.deepEqual(loaded.spot,{x:0,z:-90.16});
  assert.equal(loaded.seals.length,18);
  assert.equal(loaded.sluice,true);
  assert.deepEqual(loaded.discoveries,['harbour','mill','garden','prism']);
  assert.deepEqual(loaded.practice,drills);
  assert.deepEqual(loaded.history.map(item=>item.id),rows.map(row=>row.id));
  assert.ok(loaded.history.every(item=>item.signature===1));
  assert.equal(new Set(finishes).size,6);
  assert.ok(finishes.every(id=>hasFinish(loaded,id)));
  assert.deepEqual(ceremonyArchive(loaded).reverse().map(film=>film.gain),rows.map(row=>row.stake));
  assert.deepEqual(trails.map(row=>[row.id,row.count]),[
    ['tournament',8],['lanterns',4],['glass',4],['school',12],['finishes',6],['dawn',6],['valley',19],['stones',0]
  ]);
  assert.equal(titles.length,4);
  assert.equal(titles.at(-1),'La première rame');
  t.diagnostic(rows.reduce((n,r)=>n+r.steps,0)+' native responses, '+rows.reduce((n,r)=>n+r.replayed,0)+' restored');

  await t.test('Loading cannot retain the epilogue without a title and all four district victories',()=>{
    for(const n of [7,8,9,10,11]){
      const history=loaded.history.filter((_,i)=>i!==n&&i<12);
      const truncated={...circuit,history,deck:'three-dragons',finish:'three-dragons',spot:{x:0,z:10}};
      assert.equal(readCircuit(JSON.stringify(truncated)),null);
      delete truncated.dawn;
      const before=readCircuit(JSON.stringify(truncated));
      assert.ok(before&&!dawnAvailable(before));
      assert.equal(before.champion,n!==7);
    }
  });

  await t.test('A saved rematch needs a prior victory at that venue, even for an experienced duelist',()=>{
    const history=loaded.history.filter((_,i)=>i!==8);
    const changed={...circuit,history};
    delete changed.dawn;
    assert.equal(readCircuit(JSON.stringify(changed)),null);
    changed.history=history.filter(row=>row.id!=='city-8-synchronization');
    assert.ok(readCircuit(JSON.stringify(changed)));
  });
});
