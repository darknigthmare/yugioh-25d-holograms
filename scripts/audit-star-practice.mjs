import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { exercises, solves } from '../src/content/StarPractice.js';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';
import { translateNativePrompt } from '../src/core/native/NativeDuelDecisions.js';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';

const team={startingDrawCount:0,drawCountPerTurn:0};
const key=group=>[...group].sort((a,b)=>a-b).join(',');
const subsets=n=>Array.from({length:2**n},(_,bits)=>Array.from({length:n},(_,i)=>i).filter(i=>bits&(1<<i)));
const same=(card,ref)=>card.controller===ref.controller && card.location===ref.location &&
  card.sequence===ref.sequence && card.code===ref.code;

function position({card,zone},L,P){
  const code=Number(card.id), controller=Number(zone.includes('adverse'));
  let location,sequence=0,position=P.FACEUP_ATTACK;
  if(zone==='Main'||zone==='Magie activée'){
    location=L.HAND;
    position=P.FACEDOWN_DEFENSE;
  }else if(zone==='Cimetière')location=L.GRAVE;
  else if(zone==='Terrain'){location=L.SZONE;sequence=5;}
  else if(zone==='Zone Extra 1'){location=L.MZONE;sequence=5;}
  else{
    const match=/^Monstre (?:adverse )?([1-5])( · verso)?$/.exec(zone);
    assert.ok(match,zone);
    location=L.MZONE;
    sequence=Number(match[1])-1;
    if(match[2])position=P.FACEDOWN_DEFENSE;
  }
  return {code,controller,location,sequence,position};
}

// Each run reconstructs the original board before Start, follows one
// sequence of native choices and queues every alternative offered by the
// processor. Reversing a pick just returns to a previously reachable set.
async function play(inputs,core,x,path,queue){
  const {resources,coreModule:C}=inputs;
  const {OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I,OcgLocation:L,OcgPosition:P,OcgQueryFlags:Q}=C;
  const d=await createNativeDuelRuntime({...resources,coreModule:C,createCore:()=>core,
    team1:team,team2:team,seed:[1n,2n,3n,4n]});
  try {
    assert.equal(d.options.flags,NATIVE_TCG_DUEL_FLAGS);
    const tribute=x.deck==='tribute-investment', ritual=x.deck==='ritual-balance';
    const target=Number(x.target.id);
    const spell=x.slots.findIndex(s=>s.zone==='Magie activée');
    const cards=x.slots.map(s=>position(s,L,P));
    const junk=x.id==='synchronization-2';
    let hand=0;
    for(const [index,c] of cards.entries()){
      // Reproduce Junk Synchron's trigger, including the negation and
      // defense position, instead of treating the revived card as vanilla.
      if(junk&&c.code===63977008)d.addCard({...c,location:L.HAND,sequence:0,position:P.FACEDOWN_DEFENSE});
      else if(junk&&c.code===71625222)d.addCard({...c,location:L.GRAVE,sequence:0});
      else d.addCard(c);
      // The activated spell leaves the hand before its materials are offered.
      if(c.location===L.HAND&&index!==spell)c.sequence=hand++;
    }
    const source=tribute||ritual?L.HAND:L.EXTRA;
    d.addCard({controller:0,code:target,location:source});
    for(const controller of [0,1])d.addCard({controller,code:91152256,location:L.DECK});
    d.start();
    const selected=[],branches=[],messages=[];
    let preparing=junk,started=false;
    const slotFor=ref=>{
      const i=cards.findIndex(c=>same(c,ref));
      assert.notEqual(i,-1,JSON.stringify(ref));
      return i;
    };
    function branch(options){
      assert.ok(options.length,'No legal selection');
      const index=path[branches.length]??0;
      if(branches.length>=path.length){
        for(let i=1;i<options.length;i++)queue.push([...branches,i]);
      }
      branches.push(index);
      return options[index];
    }
    for(let n=0;n<64;n++){
      const batch=d.advance(), p=batch.prompt;
      assert.deepEqual(d.errors,[]);
      assert.ok(!batch.messages.some(m=>m.type===M.RETRY));
      assert.ok(p);
      if(started)messages.push(...batch.messages);
      if(p.type===M.SELECT_IDLECMD){
        if(started)break;
        const setup=preparing&&p.summons.some(c=>c.code===63977008);
        if(preparing&&!setup){
          const revived=d.queryCard({controller:0,location:L.MZONE,sequence:4,flags:Q.CODE|Q.POSITION});
          assert.equal(revived.code,71625222);
          assert.equal(revived.position,P.FACEUP_DEFENSE);
          preparing=false;
        }
        const code=setup?63977008:spell>=0?cards[spell].code:target;
        const commands=setup||tribute?p.summons:spell>=0?p.activates:p.special_summons;
        const index=commands.findIndex(c=>c.code===code&&c.location===(setup||spell>=0?L.HAND:source));
        assert.notEqual(index,-1,'Unplayable command '+code);
        const action=setup||tribute?I.SELECT_SUMMON:spell>=0?I.SELECT_ACTIVATE:I.SELECT_SPECIAL_SUMMON;
        d.respond({type:R.SELECT_IDLECMD,action,index});
        started=!setup;
        continue;
      }
      const q=translateNativePrompt(p,{constants:C,side:'player'});
      assert.ok(q,M[p.type]);
      let answer;
      switch(p.type){
        case M.SELECT_CHAIN:answer=p.forced?0:null;break;
        case M.SELECT_PLACE:answer=[q.request.candidates[0].uid];break;
        case M.SELECT_POSITION:answer=q.request.choices[0].value;break;
        case M.SELECT_EFFECTYN:
          assert.ok(preparing&&p.code===63977008);
          answer=true;
          break;
        case M.SELECT_CARD:
          assert.deepEqual(p.selects.map(c=>c.code),[preparing?71625222:target]);
          answer=['0'];
          break;
        case M.SELECT_SUM:
        case M.SELECT_TRIBUTE:{
          const groups=subsets(p.selects.length).filter(group=>q.toResponse(group));
          answer=branch(groups);
          selected.push(...answer.map(i=>slotFor(p.selects[i])));
          break;
        }
        case M.SELECT_UNSELECT_CARD:{
          assert.equal(key(p.unselect_cards.map(slotFor)),key(selected));
          const choices=p.select_cards.map((_,i)=>i);
          if(p.can_finish)choices.push(null);
          answer=branch(choices);
          if(answer!==null)selected.push(slotFor(p.select_cards[answer]));
          break;
        }
        default:assert.fail('Unexpected '+M[p.type]);
      }
      const response=q.toResponse(answer);
      assert.ok(response,M[p.type]);
      d.respond(response);
    }
    assert.equal(d.pendingPrompt?.type,M.SELECT_IDLECMD);
    assert.ok(branches.length>=path.length&&selected.length>0);
    const summon=messages.filter(m=>m.type===(tribute?M.SUMMONING:M.SPSUMMONING));
    assert.deepEqual(summon.map(m=>m.code),[target]);
    assert.equal(messages.filter(m=>m.type===(tribute?M.SUMMONED:M.SPSUMMONED)).length,1);
    const result=d.queryCard({controller:0,location:L.MZONE,sequence:summon[0].sequence,
      flags:Q.CODE|Q.OVERLAY_CARD|Q.COUNTERS});
    assert.equal(result.code,target);
    const used=messages.filter(m=>m.type===M.MOVE&&(m.reason&8));
    assert.equal(used.length,selected.length);
    if(x.deck==='rank-four'){
      assert.deepEqual([...result.overlayCards].sort(),selected.map(i=>cards[i].code).sort());
    }else{
      assert.ok(used.every(m=>m.to.location===L.GRAVE));
      const gy=d.queryLocation({controller:0,location:L.GRAVE,flags:Q.CODE});
      for(const i of selected)assert.ok(gy.some(c=>c.code===cards[i].code));
    }
    if(target===31924889)assert.equal(result.counters[1],2);
    return key(selected);
  } finally { d.close(); }
}

export async function auditStarPractice(){
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for(const x of exercises){
    const queue=[[]],winning=new Set();
    for(let i=0;i<queue.length;i++){
      assert.ok(i<128,x.id);
      try {winning.add(await play(inputs,core,x,queue[i],queue));}
      catch(e){throw new Error(x.id+' choices '+queue[i]+' · '+e.message,{cause:e});}
    }
    const all=subsets(x.slots.length);
    const answers=all.filter(group=>solves(x,group)).map(key).sort();
    assert.deepEqual(answers,[...winning].sort(),x.id);
    rows.push({id:x.id,boards:queue.length,subsets:all.length,answers});
  }
  return rows;
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await auditStarPractice(),null,2));
}
