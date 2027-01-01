import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { freshCircuit, allVenues, gate, readCircuit, encodeCircuit, circuitRevision, settle } from '../src/content/StarCircuit.js';
import { docks, streetSegment, accessible } from '../src/content/StarWalkways.js';
import { railStops } from '../src/content/StarTransit.js';
import { planJourney } from '../src/content/StarJourney.js';
import { meetings, streetMatch, recordMeeting, combatPreview, periods } from '../src/content/StarMeetings.js';
import { playSparring } from '../src/core/native/NativeSparring.js';
import { sheltered } from '../src/ui/StarRain.js';

export function wonCircuit(){
  const s=freshCircuit();
  s.intro=true;
  s.discoveries=['harbour','mill','garden','prism'];
  for(const [index] of allVenues.entries()){
    const ticket={id:'city-'+index+'-tribute-investment',round:s.history.length,resultId:'spar-'+index,
      revision:circuitRevision(s),stake:index<6?2:0};
    assert.ok(settle(s,ticket,'player'));
  }
  assert.ok(s.champion);
  return s;
}

export function checkAppointments(s){
  const starts=[s.spot,...[...allVenues,...docks,...railStops.map(v=>v.station)].map(gate)];
  const all=periods.flatMap(id=>meetings(s,id));
  const counts={foot:0,train:0,sea:0};
  assert.equal(all.length,48);
  for(const p of all){
    assert.ok(accessible(p,false)&&accessible(gate(p),false));
    if(p.period==='rain')assert.ok(sheltered(p)&&sheltered(gate(p)),p.title+' · abri');
    for(const spot of starts)for(const mode of ['foot','train','sea']){
      const route=planJourney({...s,spot},p,mode);
      assert.ok(route,p.title);
      counts[route.mode]++;
      for(const row of route.walks){
        for(let i=1;i<row.length;i++)assert.ok(streetSegment(row[i-1],row[i],true));
      }
      assert.deepEqual(route.end,gate(p));
    }
  }
  return counts;
}

export async function auditMeetings(){
  const {resources,coreModule,initializer}=await loadNativeAuditInputs();
  const core=await coreModule.default({...initializer,sync:true});
  const setup={resources,runtime:{coreModule,createCore:()=>core}};
  const s=wonCircuit(),prior=circuitRevision(s),routes=checkAppointments(s);
  const rows=[],ids=new Set();
  for(const v of meetings(s,'day')){
    const match=streetMatch(v.index);
    for(const item of [match.attacker,...match.defenders,match.field].filter(Boolean)){
      assert.ok(existsSync('public'+item.src));
      ids.add(item.id);
    }
    const before=s.sparring?.length||0;
    for(const target of [0,1]){
      const {result:predicted,won}=combatPreview(match,target);
      const duel=await playSparring(v.index,target,setup);
      assert.deepEqual(duel.result,predicted);
      assert.equal(duel.turns,3);
      assert.equal(duel.attackCount,1);
      assert.equal(duel.activation,!!match.field);
      assert.deepEqual(duel.targets.sort(),match.defenders.map(c=>Number(c.id)).sort());
      assert.equal(duel.defender,match.defenders[target]);
      assert.equal(recordMeeting(s,v,duel),won);
      if(won)assert.equal(recordMeeting(s,v,duel),true);
      rows.push({index:v.index,attacker:duel.attacker.id,target,defender:duel.defender.id,facing:duel.defender.position,
        field:match.field?.id,confirmed:duel.activation,won,...duel.result});
    }
    assert.equal(s.sparring.length,before+1);
    assert.equal(circuitRevision(s),prior);
    assert.deepEqual(readCircuit(encodeCircuit(s)).sparring,s.sparring);
  }
  assert.equal(rows.filter(r=>r.won).length,12);
  await assert.rejects(playSparring(12,0,setup),/invalide/);
  await assert.rejects(playSparring(0,2,setup),/invalide/);
  return {routes,posts:48,cards:ids.size,activations:rows.filter(r=>r.confirmed).length,signatures:s.sparring.length,rows};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(await auditMeetings(),null,2));
