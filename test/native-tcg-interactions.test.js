import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeRidingSpellHarness} from '../scripts/native-riding-spell-harness.mjs';
import {tagPublicEvent} from '../src/core/native/NativeTagSession.js';
import {NATIVE_TCG_DUEL_FLAGS} from '../src/core/native/NativeTCGRuleProfile.js';
import {encodeReplay,decodeReplay} from '../src/core/native/NativeDuelReplay.js';

// Use the shared decision harness with the ordinary TCG script pool, flags
// and 8000 LP. These positions contain neither Speed World nor anime cards.
// https://www.yugioh-card.com/en/play/fast-effect-timing/
const {create,L,M,R,I}=await nativeRidingSpellHarness();
const blue=89631139,magician=46986414,warrior=9365703,junk=63977008,synchro=60800381;
const kuriboh=40640057,judgment=41420027,honest=37742478,raigeki=53129443,jammer=77414722;
const breakCard=4178474,evacuation=94192409,revive=83764718,crow=24508238;
const has=(s,player,location,code)=>s.cards(player,location).some(c=>c.code===code);
const chain=code=>p=>{
  if(p.type!==M.SELECT_CHAIN)return;
  const index=p.selects.findIndex(c=>c.code===code);
  if(index>=0)return {type:R.SELECT_CHAIN,index};
};
const messages=(s,type)=>s.events.filter(e=>e.type===type);
const log=s=>s.events.map(e=>tagPublicEvent(e,M)).filter(Boolean);
const links=s=>messages(s,M.CHAINING).map(e=>e.code);
const order=s=>messages(s,M.CHAIN_SOLVED).map(e=>e.chain_size);
function scenario(title,position,run){
  test(title,async()=>{
    const options={format:'tcg',lp:[8000,8000],...position},s=await create(options);
    try{
      assert.equal(s.r.options.flags,NATIVE_TCG_DUEL_FLAGS);
      assert.equal(s.r.ridingProfile,undefined);
      run(s);
      assert.deepEqual(s.r.errors,[]);
      const copy=await create(options);
      try{
        copy.replay(decodeReplay(encodeReplay(s.decisions)));
        assert.equal(encodeReplay(copy.events),encodeReplay(s.events));
        assert.deepEqual(copy.life(),s.life());
        assert.deepEqual(copy.r.errors,[]);
      }finally{copy.close();}
    }finally{s.close();}
  });
}

scenario('Magic Jammer pays its discard and negates Raigeki without destroying the defending monster',
  {hand:[raigeki],opponentTraps:[jammer],opponentHand:[warrior],enemy:[magician]},s=>{
    s.cast(raigeki,{select:chain(jammer)});
    assert.deepEqual(links(s),[raigeki,jammer]);
    assert.ok(log(s).includes('Maillon 1 · Activation annulée'));
    assert.deepEqual(messages(s,M.CHAIN_NEGATED).map(e=>e.chain_size),[1]);
    assert.ok(has(s,1,L.GRAVE,warrior)&&has(s,1,L.GRAVE,jammer));
    assert.ok(has(s,0,L.GRAVE,raigeki)&&has(s,1,L.MZONE,magician));
  });

scenario('D.D. Crow removes the selected Monster Reborn target without negating the activation',
  {hand:[revive],grave:[blue],opponentHand:[crow]},s=>{
    s.cast(revive,{select:chain(crow)});
    assert.deepEqual(links(s),[revive,crow]);
    assert.deepEqual(order(s),[2,1]);
    assert.equal(messages(s,M.BECOME_TARGET).length,2);
    assert.equal(log(s).filter(line=>line==='Ciblage déclaré').length,2);
    assert.equal(messages(s,M.CHAIN_NEGATED).length,0);
    assert.ok(has(s,0,L.REMOVED,blue)&&has(s,1,L.GRAVE,crow));
    assert.equal(messages(s,M.SPSUMMONED).length,0);
  });

scenario('Evacuation returns the target to hand while Raigeki Break still loses its discard',
  {traps:[breakCard],enemy:[magician],hand:[warrior],opponentTraps:[evacuation]},s=>{
    s.cast(breakCard,{select:p=>s.selectCard(1,L.MZONE,magician)(p)??chain(evacuation)(p)});
    assert.deepEqual(links(s),[breakCard,evacuation]);
    assert.deepEqual(order(s),[2,1]);
    assert.equal(messages(s,M.BECOME_TARGET).length,2);
    assert.equal(log(s).filter(line=>line==='Ciblage déclaré').length,2);
    assert.ok(has(s,0,L.GRAVE,warrior)&&has(s,1,L.HAND,magician));
    assert.equal(messages(s,M.CHAIN_NEGATED).length,0);
  });

for(const [card,damage] of [[kuriboh,0],[honest,3000]]){
  const title=card===kuriboh?'Kuriboh prevents damage but not battle destruction':'Honest changes damage before calculation';
  scenario(title,{own:[blue],enemy:[magician],[card===honest?'hand':'opponentHand']:[card]},s=>{
    s.pass();s.pass();s.battle();s.attack(0,chain(card));
    const steps=s.events.filter(e=>[M.DAMAGE_STEP_START,M.CHAINING,M.DAMAGE_STEP_END].includes(e.type));
    assert.deepEqual(steps.map(e=>e.type),[M.DAMAGE_STEP_START,M.CHAINING,M.DAMAGE_STEP_END]);
    assert.equal(steps[1].code,card);
    assert.deepEqual(log(s).filter(line=>line.includes('Damage Step')),['Début de la Damage Step','Fin de la Damage Step']);
    assert.ok(has(s,1,L.GRAVE,magician)&&has(s,card===honest?0:1,L.GRAVE,card));
    assert.deepEqual(s.life(),[8000,8000-damage]);
    assert.equal(s.monster().attack,card===honest?5500:3000);
    s.pass();assert.equal(s.monster().attack,3000);
  });
}

for(const special of [false,true]){
  const title='Solemn Judgment pays half LP and prevents the '+(special?'Synchro':'Normal')+' Summon';
  const position=special?{own:[junk,warrior],extra:[synchro]}:{hand:[warrior]};
  scenario(title,{...position,opponentTraps:[judgment]},s=>{
    s.respond({type:R.SELECT_IDLECMD,action:special?I.SELECT_SPECIAL_SUMMON:I.SELECT_SUMMON,index:0});
    s.advance(chain(judgment));
    assert.deepEqual(links(s),[judgment]);
    assert.ok(log(s).includes('Équipe 2 · Coût payé · 4000 LP'));
    assert.ok(!log(s).some(line=>line.includes('confirmée')));
    assert.deepEqual(messages(s,M.PAY_LPCOST).map(e=>e.amount),[4000]);
    assert.equal(messages(s,special?M.SPSUMMONING:M.SUMMONING).length,1);
    assert.equal(messages(s,special?M.SPSUMMONED:M.SUMMONED).length,0);
    assert.deepEqual(s.life(),[8000,4000]);
    for(const code of special?[junk,warrior,synchro]:[warrior])assert.ok(has(s,0,L.GRAVE,code));
    assert.equal(s.cards(0,L.MZONE).length,0);
  });
}

test('Tag public history excludes selections and keeps effect negation separate from activation negation',()=>{
  const secret={get code(){throw new Error('card identity read');},get selects(){throw new Error('selection read');}};
  for(const type of [M.SELECT_CHAIN,M.SELECT_CARD,M.SUMMONING,M.SPSUMMONING]){
    assert.equal(tagPublicEvent(Object.assign(Object.create(secret),{type}),M),null);
  }
  assert.equal(tagPublicEvent({type:M.CHAIN_DISABLED,chain_size:2},M),'Maillon 2 · Effet annulé');
  assert.equal(tagPublicEvent({type:M.SPSUMMONED},M),'Invocation Spéciale confirmée');
});
