import test from 'node:test';
import assert from 'node:assert/strict';
import { DuelTimeline } from '../src/ui/DuelRecap.js';
import { liveCombat,recordCombat,replayCombat } from '../src/ui/CampaignCombat.js';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { streetMatch } from '../src/content/StarMeetings.js';

const secret=()=>assert.fail('lecture privée');
const hero={controller:0,location:4,sequence:2,position:1};
const foe={...hero,controller:1,sequence:3,position:4};
const from={zoneType:'main',zoneIndex:2};
const to={zoneType:'main',zoneIndex:3};
const attack={type:110,card:hero,target:foe};
const {attacker,defenders}=streetMatch(0);
const duel=(target=defenders[0])=>({
  engine:'ocgcore-wasm',playerLP:5800,opponentLP:8000,
  getMonsterEntry(side){return {card:side==='player'?attacker:target};},
  get playerHand(){return secret();},get opponentHand(){return secret();}
});
function stream(){
  const timeline=new DuelTimeline();
  const context=createNativeVisualContext({getCardAt:loc=>{
    if(loc.position===8)return secret();
    return loc.controller?defenders[+(loc.sequence===2)]:attacker;
  }});
  return (...messages)=>{
    for(const message of messages){
      for(const event of translateNativeVisualEvents(message,context).events){
        const row=timeline.receive(event);
        recordCombat(row,event);
      }
    }
    const row=timeline.rows[0];
    return {row,take:replayCombat(row)};
  };
}

test('live aim requests the public pair only, and keeps Extra Zones off the five main lamps',()=>{
  const game=duel();
  const take=liveCombat(game,from,to,'ATK');
  assert.equal(take.attacker.id,attacker.id);
  assert.equal(take.defender.id,defenders[0].id);
  assert.deepEqual(take.life,[5800,8000]);
  assert.deepEqual(take.slots,[2,3]);
  assert.equal(liveCombat(game,from,null).defender,null);
  assert.deepEqual(liveCombat(game,{zoneType:'extra',zoneIndex:0},{zoneType:'extra',zoneIndex:1}).slots,[-1,-1]);
  for(const ref of [{...to,zoneIndex:5},{...to,zoneIndex:1.5},{...to,zoneIndex:-1},{...to,zoneType:'hand'},undefined]){
    assert.equal(liveCombat(game,from,ref),undefined);
    assert.equal(liveCombat(game,ref,to),undefined);
  }
  assert.equal(liveCombat(duel(null),from,to),undefined);
  assert.equal(liveCombat({engine:'sandbox',getMonsterEntry:secret},from,to),undefined);
  assert.equal(take.attacker.desc,undefined);
});

test('hidden targets, even individually flagged, never consult art, metadata, ATK or code',()=>{
  for(const flag of ['hidden','isHidden','isSetFaceDown','faceDown','private']){
    const concealed={[flag]:true,get id(){return secret();},get atk(){return secret();},
      get src(){return secret();},get name(){return secret();}};
    const take=liveCombat(duel(concealed),from,to);
    assert.deepEqual(take.defender,{back:true,name:'Carte face cachée'});
    const game=duel();
    game.getMonsterEntry=()=>({card:concealed});
    assert.equal(liveCombat(game,from,to),undefined);
  }
  const game=duel({id:'https://example.test/a',get src(){return secret();}});
  assert.deepEqual(liveCombat(game,from,to).defender,{name:'Zone Monstre'});
});

test('the 3D journal uses the final replay occupant and public position, never the first target',()=>{
  const send=stream(),next={...foe,sequence:2};
  for(const msg of [attack,{type:13,description:30n},{...attack,target:next},{type:113}]){
    assert.equal(send(msg).take,undefined);
  }
  const {row,take}=send({type:111,card:{...hero,attack:1400},target:{...next,defense:2000}});
  assert.equal(take.defender.id,defenders[1].id);
  assert.equal(take.defender.position,'defense');
  assert.deepEqual(take.slots,[2,2]);
  assert.match(take.caption,/Replay.*DEF/);
  assert.deepEqual(take.life,[null,null]);
  assert.equal(replayCombat({...row}),undefined);
  assert.doesNotMatch(JSON.stringify(row),/91152256|13039848|44287299|\/cards\//);
  take.slots.fill(0);
  take.removed.fill(true);
  assert.deepEqual(replayCombat(row).slots,[2,2]);
  assert.deepEqual(replayCombat(row).removed,[false,false]);
});

test('replays keep a direct attack separate from a concealed zone and absent calculations',()=>{
  for(const target of [null,{...foe,position:8}]){
    const send=stream();
    const {take}=send({...attack,target},{type:113},{type:111,card:{...hero,attack:1400},target});
    assert.ok(take);
    assert.deepEqual(take.defender,target?{name:'Zone Monstre'}:null);
    assert.deepEqual(take.slots,[2,target?3:-1]);
  }
  for(const end of [[{type:112}],[{type:10}],[{type:13,description:30n},{type:10}]]){
    assert.equal(stream()(attack,...end).take,undefined);
  }
});

test('an effect replacement does not make the target disappear in the cinematic',()=>{
  for(const reason of [0x21,0x41,0x40,0,undefined]){
    const send=stream();
    const {row,take}=send(attack,{type:113},
      {type:111,card:{...hero,attack:2400},target:{...foe,defense:2000,destroyed:true}});
    assert.deepEqual(take.removed,[false,false]);
    send({type:50,card:Number(defenders[0].id),from:foe,
      to:{...foe,location:16,sequence:0,position:5},reason},{type:114});
    assert.deepEqual(replayCombat(row).removed,[false,reason===0x21]);
  }
});
