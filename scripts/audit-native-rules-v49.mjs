import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {nativeRidingSpellHarness} from './native-riding-spell-harness.mjs';
import {encodeReplay,decodeReplay} from '../src/core/native/NativeDuelReplay.js';

/** Controlled positions, not complete Deck-legal matches or a rules coverage score.
 * Every answer and replay passes through the shipped Lua/WASM runtime. */
export async function auditNativeRulesV49(){
  const {create,L,P,M,R}=await nativeRidingSpellHarness(),rows=[];
  const droplet=24299458,macro=30241314,junk=63977008,warrior=9365703;
  const raigeki=53129443,jammer=77414722,judgment=41420027,blue=89631139;
  const exiled=74131780,drain=82732705,baton=513000145;
  const has=(s,player,location,code)=>s.cards(player,location).some(c=>c.code===code);
  const events=(s,type)=>s.events.filter(e=>e.type===type);
  const chain=code=>p=>{
    if(p.type!==M.SELECT_CHAIN)return;
    const index=p.selects.findIndex(c=>c.code===code);
    if(index>=0)return {type:R.SELECT_CHAIN,index};
  };
  const faceup=code=>({code,position:P.FACEUP_ATTACK});
  async function scenario(id,options,run){
    const s=await create(options);
    try{
      const observed=run(s);
      assert.deepEqual(s.r.errors,[]);
      const replay=await create(options);
      try{
        replay.replay(decodeReplay(encodeReplay(s.decisions)));
        assert.equal(encodeReplay(replay.events),encodeReplay(s.events));
        assert.deepEqual(replay.life(),s.life());
        assert.deepEqual(replay.r.errors,[]);
      }finally{replay.close();}
      rows.push({id,format:options.format,decisions:s.decisions.length,events:s.events.length,replayed:true,...observed});
    }finally{s.close();}
  }
  for(const redirected of [false,true]){
    await scenario('droplet-send-to-grave-cost-'+(redirected?'blocked':'paid'),
      {format:'tcg',lp:[8000,8000],hand:[droplet,warrior],enemy:[junk],traps:redirected?[faceup(macro)]:[]},s=>{
        const offered=s.prompt.activates.some(c=>c.code===droplet);
        assert.equal(offered,!redirected);
        if(redirected){
          assert.ok(has(s,0,L.HAND,droplet)&&has(s,0,L.HAND,warrior));
          assert.equal(s.monster(1).attack,1300);
          return {activationOffered:false,costPaid:false,opposingAttack:1300};
        }
        s.cast(droplet,{select:p=>s.selectCard(0,L.HAND,warrior)(p)??s.selectCard(1,L.MZONE,junk)(p)});
        assert.ok(has(s,0,L.GRAVE,warrior)&&has(s,0,L.GRAVE,droplet));
        assert.equal(s.monster(1).attack,650);
        assert.ok(s.monster(1).status&0x1,'STATUS_DISABLED in the shipped constant.lua');
        return {activationOffered:true,costPaid:true,opposingAttack:650,opposingEffectDisabled:true};
      });
  }
  await scenario('macro-cosmos-allows-discard-cost',
    {format:'tcg',lp:[8000,8000],hand:[raigeki],traps:[faceup(macro)],opponentTraps:[jammer],opponentHand:[warrior],enemy:[blue]},s=>{
      s.cast(raigeki,{select:chain(jammer)});
      assert.deepEqual(events(s,M.CHAINING).map(e=>e.code),[raigeki,jammer]);
      assert.deepEqual(events(s,M.CHAIN_NEGATED).map(e=>e.chain_size),[1]);
      assert.ok(has(s,1,L.REMOVED,warrior)&&has(s,1,L.REMOVED,jammer));
      assert.ok(has(s,0,L.REMOVED,raigeki)&&has(s,1,L.MZONE,blue));
      return {discardRedirectedToBanished:true,activationNegated:true,defendingMonsterSurvived:true};
    });
  await scenario('skill-drain-does-not-follow-tributed-exiled-force',
    {format:'tcg',lp:[8000,8000],own:[exiled],enemy:[blue],traps:[faceup(drain)]},s=>{
      assert.ok(s.monster().status&0x1,'Skill Drain must actually disable the on-field monster');
      s.cast(exiled,{select:s.selectCard(1,L.MZONE,blue)});
      assert.ok(has(s,0,L.GRAVE,exiled)&&has(s,1,L.GRAVE,blue));
      assert.equal(s.cards(1,L.MZONE).length,0);
      assert.deepEqual(events(s,M.CHAIN_DISABLED),[]);
      return {fieldMonsterInitiallyDisabled:true,tributeCostPaid:true,opposingMonsterDestroyed:true,fieldNegationDidNotFollowToGrave:true};
    });
  for(const version of [1,2])for(const speedSpell of [false,true]){
    const spell=speedSpell?baton:raigeki;
    await scenario('riding-'+version+'-'+(speedSpell?'speed-spell':'ordinary-spell')+'-negated',
      {format:version,lp:[4000,4000],hand:[spell],opponentTraps:[judgment],enemy:[blue]},s=>{
        s.until(4);
        assert.deepEqual(s.counts(),[4,4]);
        const deck=s.r.queryCount(0,L.DECK);
        s.cast(spell,{select:chain(judgment)});
        const penalty=speedSpell?0:2000;
        assert.deepEqual(events(s,M.DAMAGE).map(e=>[e.player,e.amount]),penalty?[[0,penalty]]:[]);
        assert.deepEqual(events(s,M.PAY_LPCOST).map(e=>[e.player,e.amount]),[[1,2000]]);
        assert.deepEqual(events(s,M.CHAIN_NEGATED).map(e=>e.chain_size),[1]);
        assert.deepEqual(s.life(),[4000-penalty,2000]);
        assert.deepEqual(s.counts(),[version===1&&!speedSpell?2:4,4]);
        assert.equal(s.r.queryCount(0,L.DECK),deck,'The negated Spell does not draw');
        assert.ok(has(s,0,L.GRAVE,spell)&&has(s,1,L.MZONE,blue));
        return {version,ordinarySpellPenalty:penalty,judgmentCost:2000,counters:s.counts(),spellActivationNegated:true};
      });
  }
  return {engine:'ocgcore-wasm',scope:'Eight controlled positions, not complete matches or exhaustive rules coverage',rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await auditNativeRulesV49(),null,2));
}
