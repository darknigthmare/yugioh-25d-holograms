import test from 'node:test';
import assert from 'node:assert/strict';
import {freshShadow,shadowAction,shadowTrials,millenniumItems,parseShadow,saveShadow,loadShadow,shadowSpawn,shadowWalkable,shadowPath,shadowApproach,moveShadow,shadowSaveKey} from '../src/content/MillenniumTrials.js';
const act=(s,type,id,index)=>{const next=shadowAction(s,{type,id,index});assert.ok(next,type+' '+id+' '+index);return next;};
function solve(s,id){const t=shadowTrials.find(t=>t.id===id);if(!s.acquired.includes(id))s=act(s,'claim',id);else s=act(s,'equip',id);for(const n of t.order){s=act(s,'power',id);s=act(s,'choose',id,n);}return s;}

test('seven canonical powers have separate public trials and the Puzzle only accepts six completed seals',()=>{
 let s=freshShadow();assert.equal(millenniumItems.length,7);assert.equal(shadowTrials.length,7);
 assert.equal(shadowAction(s,{type:'power',id:'puzzle'}),null);
 assert.equal(shadowAction(s,{type:'equip',id:'ring'}),null);
 for(const id of ['ring','key','scale','necklace','eye','rod'])s=solve(s,id);
 assert.equal(s.solved.length,6);assert.equal(s.won,false);
 s=solve(s,'puzzle');assert.equal(s.solved.length,7);assert.equal(s.won,true);
 assert.equal(shadowAction(s,{type:'choose',id:'puzzle',index:1}),null);
});

test('wrong traces consume concentration, eject after three mistakes and preserve prior seals',()=>{
 let s=solve(freshShadow(),'ring');s=act(s,'claim','key');
 const prior=structuredClone(s);
 for(let k=0;k<3;k++){s=act(s,'power','key');s=act(s,'choose','key',0);}
 assert.equal(s.failures,1);assert.equal(s.focus,3);assert.deepEqual(s.solved,['ring']);assert.equal(s.steps.key,0);
 assert.deepEqual(prior.solved,['ring']);assert.equal(prior.focus,3);
 s=solve(s,'key');assert.deepEqual(s.solved,['ring','key']);
});

test('the full labyrinth, first six pedestals, transformed doors and each trial node remain reachable',t=>{
 let s=freshShadow(),p={...shadowSpawn};let distance=0;
 for(const id of ['ring','key','scale','necklace','eye','rod','puzzle']){
  const trial=shadowTrials.find(v=>v.id===id),altar=shadowApproach(p,trial.altar,s),path=shadowPath(p,altar,s);assert.ok(path,id+' altar');
  for(let i=1;i<path.length;i++){assert.ok(shadowWalkable(path[i].x,path[i].z,s));distance+=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z);}
  p={...altar};
  if(!s.acquired.includes(id))s=act(s,'claim',id);else s=act(s,'equip',id);
  for(const choice of trial.order){
   s=act(s,'power',id);const target=shadowApproach(p,trial.nodes[choice],s),walk=shadowPath(p,target,s);assert.ok(walk,id+' node '+choice);
   for(let i=1;i<walk.length;i++)distance+=Math.hypot(walk[i].x-walk[i-1].x,walk[i].z-walk[i-1].z);
   p={x:target.x,z:target.z};s=act(s,'choose',id,choice);
  }
  assert.ok(shadowPath(p,shadowSpawn,s),id+' return');
 }
 assert.equal(s.won,true);t.diagnostic('Canonical route including nodes '+distance.toFixed(2)+' m');
});

test('movement cannot cross walls or the sealed Key gate, even with a stalled frame',()=>{
 let s=freshShadow();assert.equal(shadowWalkable(16.5,10,s),false);
 const p={x:16,z:10,yaw:0};for(let k=0;k<20;k++)moveShadow(p,100,new Set(['d']),null,s);
 assert.ok(p.x<16.2);
 s=act(act(s,'claim','key'),'power','key');assert.equal(shadowWalkable(16.5,10,s),true);
 for(let k=0;k<20;k++)moveShadow(p,.05,new Set(['d']),null,s);
 assert.ok(p.x>18);
 const corners=[{x:1.6,z:2},{x:25.5,z:10},{x:0,z:-60.4}];
 for(const p of corners)for(let k=0;k<150;k++){
  moveShadow(p,.1,new Set([['w','a','s','d'][k%4],'shift']),null,s);assert.ok(shadowWalkable(p.x,p.z,s));
 }
});

test('local saves resume every seal and reject malformed progression without changing city or native duel storage',()=>{
 const store=new Map([['native-private-duel','unchanged'],['ygo_star_circuit_v1','unchanged']]),win={localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
 let s=freshShadow();
 for(const trial of shadowTrials.filter(v=>v.id!=='puzzle')){
  s=solve(s,trial.id);assert.equal(saveShadow(s,{...shadowApproach(shadowSpawn,trial.altar,s),yaw:0},win),true);
  const result=loadShadow(win);assert.deepEqual(result.progress.solved,s.solved);
 }
 s=solve(s,'puzzle');saveShadow(s,{...shadowSpawn},win);assert.equal(loadShadow(win).progress.won,true);
 assert.equal(store.get('native-private-duel'),'unchanged');assert.equal(store.get('ygo_star_circuit_v1'),'unchanged');
 const original=JSON.parse(store.get(shadowSaveKey));
 for(const mutate of [s=>s.progress.focus=NaN,s=>s.progress.solved=['puzzle'],s=>s.progress.steps.ring=99,s=>s.progress.acquired.push('imaginary-item'),s=>s.progress.equipped='hidden-hand']){
  const changed=structuredClone(original);mutate(changed);assert.equal(parseShadow(changed),null);
 }
 const blocked={get localStorage(){throw new Error('denied');}};assert.equal(saveShadow(s,shadowSpawn,blocked),false);assert.equal(loadShadow(blocked).progress.solved.length,0);
});

test('an opened gate remains usable after a wrong answer and a reload behind it',()=>{
 let s=act(freshShadow(),'claim','rod');
 s=act(act(s,'power','rod'),'choose','rod',1);
 s=act(act(s,'power','rod'),'choose','rod',2);
 const p={x:24,z:-29,yaw:0};assert.ok(shadowWalkable(p.x,p.z,s));
 s=act(act(s,'power','rod'),'choose','rod',2);
 assert.equal(s.steps.rod,0);assert.equal(s.unlocks.rod,true);assert.ok(shadowPath(p,shadowSpawn,s));
 const value={format:'ygo-shadow-trials',version:1,progress:s,position:p};const restored=parseShadow(value);assert.ok(restored);assert.ok(shadowPath(restored.p,shadowSpawn,restored.progress));
});

test('every unfinished power and answer resumes at the same phase with the same equipped relic',()=>{
 let s=freshShadow();
 const reload=value=>{
  const data={format:'ygo-shadow-trials',version:1,progress:value,position:{...shadowSpawn}};
  const next=parseShadow(JSON.stringify(data));assert.ok(next);
  assert.deepEqual(next.progress.steps,value.steps);
  assert.deepEqual(next.progress.hints,value.hints);
  assert.equal(next.progress.equipped,value.equipped);assert.deepEqual(next.progress.solved,value.solved);return next.progress;
 };
 // A saved record normalizes missing zero values, so compare those same
 // canonical dictionaries from the first reload onward.
 s=reload({...s,steps:Object.fromEntries(shadowTrials.map(t=>[t.id,0])),hints:Object.fromEntries(shadowTrials.map(t=>[t.id,false]))});
 for(const trial of shadowTrials.filter(t=>t.id!=='puzzle').concat(shadowTrials.filter(t=>t.id==='puzzle'))){
  if(!s.acquired.includes(trial.id))s=act(s,'claim',trial.id);else s=act(s,'equip',trial.id);
  for(const choice of trial.order){s=reload(act(s,'power',trial.id));s=reload(act(s,'choose',trial.id,choice));}
 }
 assert.equal(s.won,true);
});
