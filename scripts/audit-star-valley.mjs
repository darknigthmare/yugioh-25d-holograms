import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { encodeCircuit, readCircuit, freshCircuit, gate, pedestrianRoute } from '../src/content/StarCircuit.js';
import { aqueduct, litSeals, nextLand, valleys } from '../src/content/StarValley.js';
import { valleyGuide } from '../src/ui/StarValleyGuide.js';
import { lessons, solveLesson } from '../src/content/StarValleyLab.js';
import { getContinuousFieldSpellStatModifier } from '../src/core/ClassicFieldSpellEffects.js';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { makeSession, reachIdle, perform, endTurn, enterBattle, battleAttack, leaveBattle, hasCode } from './native-field-audit-harness.mjs';

// Each position uses the visible monsters from the lesson. Only their
// initial locations are prepared. Both players activate their Field Spells
// from hand. The engine resolves every Chain, replacement and battle.
async function play(inputs,core,x,variant){
  const s=await makeSession(inputs,core,x.id+'-'+variant);
  const {OcgLocation:L,OcgPosition:P,OcgMessageType:M}=s.C;
  const sequence=[0,0],active=[null,null],moves=[];
  const slots=x.slots.map(({side,card,position})=>({
    side,card,slot:sequence[side]++,position:position==='defense'?P.FACEUP_DEFENSE:P.FACEUP_ATTACK
  }));
  function query(){
    return slots.map(({side,card,slot,position})=>{
      const c=s.card(side,L.MZONE,slot);
      assert.equal(c.code,Number(card.id));
      assert.equal(c.position,position);
      assert.equal(c.race,s.C.OcgRace[card.race.replace(/[- ]/g,'').toUpperCase()]);
      assert.equal(c.attribute,s.C.OcgAttribute[card.attribute]);
      const mods=active.filter(Boolean).map(f=>getContinuousFieldSpellStatModifier(card,f));
      const expected=k=>Math.max(0,mods.reduce((n,m)=>n+m[k],card[k]));
      assert.equal(c.attack,expected('atk'),s.label+' ATK '+card.name);
      assert.equal(c.defense,expected('def'),s.label+' DEF '+card.name);
      return {id:card.id,side,atk:c.attack,def:c.defense};
    });
  }
  function activate(card,side){
    const id=Number(card.id);
    if(reachIdle(s).player!==side)endTurn(s);
    assert.equal(reachIdle(s).player,side);
    const start=s.messages.length;
    const previous=active[side];
    perform(s,'activate',id,{yes:false},{location:L.HAND});
    const messages=s.messages.slice(start);
    assert.ok(messages.some(m=>m.type===M.CHAINING&&m.code===id));
    assert.ok(messages.some(m=>m.type===M.CHAIN_SOLVED));
    assert.ok(messages.some(m=>m.type===M.CHAIN_END));
    assert.equal(messages.some(m=>m.type===M.CHAIN_DISABLED||m.type===M.CHAIN_NEGATED),false);
    active[side]=card;
    for(const [player,field] of active.entries())if(field){
      assert.equal(s.card(player,L.SZONE,5).code,Number(field.id));
    }
    if(previous){
      assert.ok(hasCode(s,side,L.GRAVE,Number(previous.id)));
      const replaced=messages.find(m=>m.type===M.MOVE&&m.from?.location===L.SZONE&&m.to?.location===L.GRAVE);
      assert.equal(replaced.card,Number(previous.id));
      assert.equal(replaced.from.sequence,5);
      assert.equal(replaced.from.controller,side);
      assert.equal(replaced.to.controller,side);
      assert.ok(replaced.reason&0x400,'The replaced Field Spell leaves by rule');
      assert.equal(replaced.reason&1,0,'Field replacement must not destroy the former Field Spell');
    }
    moves.push({field:card.id,side,stats:query()});
  }
  try{
    assert.equal(s.duel.options.flags,NATIVE_TCG_DUEL_FLAGS);
    for(const {side,card,slot,position} of slots)s.add(Number(card.id),side,L.MZONE,slot,position);
    for(const f of [x.field,x.replacedField].filter(Boolean))s.add(Number(f.id),0,L.HAND);
    if(x.opponentField)s.add(Number(x.opponentField.id),1,L.HAND);
    s.baseDecks().start();
    reachIdle(s);
    query();
    if(x.replacedField)activate(x.replacedField,0);
    if(variant==='opponent-first')activate(x.opponentField,1);
    if(variant!=='unchanged')activate(x.field,0);
    if(x.opponentField&&variant!=='opponent-first')activate(x.opponentField,1);
    let combat=null;
    if(x.step===3){
      endTurn(s);
      endTurn(s);
      assert.equal(reachIdle(s).player,0);
      assert.deepEqual(query(),moves.at(-1).stats);
      enterBattle(s);
      const [a,d]=slots.map(item=>Number(item.card.id));
      battleAttack(s,a,d,{yes:false});
      leaveBattle(s);
      const damage=s.duel.queryField().players.map(p=>8000-p.lp);
      const destroyed=[a,d].map((id,side)=>hasCode(s,side,L.GRAVE,id));
      for(const [side,id] of [a,d].entries())assert.equal(hasCode(s,side,L.MZONE,id),!destroyed[side]);
      assert.equal(s.messages.filter(m=>m.type===M.ATTACK).length,1);
      combat={damage,destroyed};
    }
    assert.deepEqual(s.duel.errors,[]);
    return {variant,moves,combat};
  }finally{s.duel.close();}
}

function nativeAnswer(x,run){
  if(x.step!==3){
    const gain=x.step===1?200:Number(x.goal.match(/exactement (\d+) ATK/)[1]);
    return run.moves.at(-1).stats.flatMap(({atk},i)=>atk-x.slots[i].card.atk===gain?[i]:[]);
  }
  const {damage,destroyed}=run.combat;
  const matches=x.choices.flatMap((label,i)=>{
    const target=/^(Cible|Deux monstres)/.test(label),attacker=/^(Attaquant|Deux monstres)/.test(label);
    const losses=['vous','adversaire'].map(side=>Number(label.match(new RegExp(side+' −([0-9]+) LP'))?.[1]||0));
    return target===destroyed[1]&&attacker===destroyed[0]&&damage.every((n,s)=>n===losses[s])?[i]:[];
  });
  assert.equal(matches.length,1,x.id);
  return matches;
}

export async function auditStarValley(){
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for(const x of lessons){
    for(const card of [x.field,x.replacedField,x.opponentField,...x.slots.map(slot=>slot.card)].filter(Boolean)){
      const template=createNativeTcgCardTemplate(inputs.resources,card);
      assert.ok(template?.tcgCopyLimit>0,'Missing strict card '+card.id);
    }
    const main=await play(inputs,core,x,'normal');
    const runs=[main];
    if(x.step===2){
      const reversed=await play(inputs,core,x,'opponent-first');
      assert.deepEqual(reversed.moves.at(-1).stats,main.moves.at(-1).stats);
      runs.push(reversed);
    }else if(x.step===3){
      const control=await play(inputs,core,x,'unchanged');
      assert.deepEqual(control.moves,main.moves.slice(0,1));
      assert.notDeepEqual(control.combat,main.combat,x.id+' must change battle outcome');
      runs.push(control);
    }
    const answer=nativeAnswer(x,main);
    assert.ok(answer.length);
    const n=x.choices.length||x.slots.length;
    for(let bits=0;bits<2**n;bits++){
      const group=Array.from({length:n},(_,i)=>i).filter(i=>bits&(1<<i));
      const expected=answer.join(',')===group.join(',');
      assert.equal(solveLesson(x,group),expected,x.id+' '+group);
      assert.equal(solveLesson(x,new Set(group.reverse())),expected);
    }
    rows.push({id:x.id,runs,answer,subsets:2**n});
  }
  return rows;
}

// A fresh controller is mounted from the serialized notebook at every
// restart. Rendering is inert, the actual controller owns selection, all
// writes to the notebook and the ATK/DEF reveal after validation.
function mount(state){
  const nodes=new Map();
  const ui={view:'map',writes:0};
  function element(key){
    if(!nodes.has(key))nodes.set(key,{querySelector:element,classList:{add(){},toggle(){}},focus(){},scrollIntoView(){}});
    return nodes.get(key);
  }
  const layer={querySelector:element,querySelectorAll:selector=>selector==='[data-values]'?ui.values:[]};
  const guide=valleyGuide({state,layer,has3D:()=>false,reduced:true,face(){},button:id=>id,
    show(view,html){
      ui.view=view;
      ui.html=html;
      ui.values=[...html.matchAll(/data-values="(\d+)"/g)].map(([,values])=>({dataset:{values}}));
    },
    travel(place){
      const path=pedestrianRoute(state.spot,gate(place),state.champion);
      assert.deepEqual(path.at(-1),gate(place),place.title);
      state.spot=path.at(-1);
      guide.menu(place);
    },
    save(){
      ui.writes++;
      ui.saved=readCircuit(encodeCircuit(state));
      assert.deepEqual(ui.saved,state);
    }
  });
  return {ui,element,command:id=>guide.command(id,ui.view)};
}

export function auditValleyProgress(rows,initial=freshCircuit()){
  let state=readCircuit(encodeCircuit(initial));
  const order=[];
  assert.deepEqual(state.seals,[]);
  for(let i=0;i<rows.length;i++){
    const place=nextLand(state);
    assert.ok(valleys.includes(place));
    const id=place.steps.find(step=>!state.seals.includes(step));
    const {answer,runs}=rows.find(row=>row.id===id);
    const {ui,command,element}=mount(state);
    assert.ok(command('land-'+place.id));
    assert.ok(command('test-'+id));
    assert.equal(ui.view,'field-test');
    assert.ok(command('valley-hint'));
    assert.equal(element('.drill-readout').textContent,lessons.find(x=>x.id===id).hint);
    assert.ok(command('valley-check'));
    assert.equal(ui.writes,0);
    for(const n of answer.slice().reverse())assert.ok(command('mark-'+n));
    assert.ok(command('valley-check'));
    const stats=runs[0].moves.at(-1).stats;
    assert.equal(ui.values.length,stats.length);
    for(const {dataset,textContent} of ui.values){
      const {atk,def}=stats[Number(dataset.values)];
      assert.equal(textContent,atk+' / '+def,id);
    }
    assert.equal(ui.writes,1);
    order.push(id);
    state=ui.saved;
    assert.deepEqual(state.seals,order);
    // A detour to the aqueduct can point the next walk to a different
    // basin. A partial set on two sites never lights one whole seal.
    const completeFields=valleys.filter(v=>v.steps.every(step=>order.includes(step)));
    assert.deepEqual(litSeals(state),new Set(completeFields.map(v=>v.id)));
    // Replaying the same board may reveal the explanation, never another seal.
    assert.ok(command('test-'+id));
    for(const n of answer)assert.ok(command('mark-'+n));
    assert.ok(command('valley-check'));
    assert.equal(ui.writes,1);
    const tower=mount(state);
    assert.ok(tower.command('land-'+aqueduct.id));
    const complete=order.length===18;
    assert.equal(tower.ui.html.includes('flow'),complete);
    assert.equal(tower.command('flow'),complete);
    assert.equal(tower.ui.view,complete?'confluence':'valley');
    state=readCircuit(encodeCircuit(state));
    assert.equal(tower.ui.writes,complete?1:0);
    assert.deepEqual(state,{...initial,spot:gate(aqueduct),seals:order,...complete&&{sluice:true}});
  }
  assert.equal(nextLand(state),aqueduct);
  return state;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await auditStarValley(),null,2));
}
