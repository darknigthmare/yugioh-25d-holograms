import assert from 'node:assert/strict';
import test from 'node:test';
import { DuelTimeline, duelGuidance } from '../src/ui/DuelRecap.js';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';

const secret = () => assert.fail('private information was accessed');
const state = { engine:'ocgcore-wasm', currentTurn:'player', currentPhase:'battle', turnCount:2,
  get playerHand(){return secret();}, get pendingNativeDecision(){return secret();} };
const source = { controller:0, location:4, sequence:2, position:1 };
const target = { ...source, controller:1, sequence:3, position:4 };
const attack = { type:110,card:source,target };
function fixture() {
  const timeline = new DuelTimeline();
  const ctx = createNativeVisualContext({getCardAt:()=>({ id:'123',name:'Public' })});
  const push = (...messages) => {
    for (const m of messages) {
      for (const e of translateNativeVisualEvents(m,ctx).events) timeline.receive(e);
    }
  };
  push({type:10});
  return { timeline,push };
}

test('guidance follows the actual command window including the opponent’s turn, without querying any card', () => {
  const locked={get nativeActions(){return secret();}, get attackCardUids(){return secret();}};
  assert.equal(duelGuidance({ ...Object.create(state), engine:'sandbox' },locked),null);
  assert.equal(duelGuidance(Object.assign(Object.create(state),{nativeError:true}),locked),null);
  for (const change of [{currentTurn:'opponent'}, {isResolvingAction:true}]) {
    assert.equal(duelGuidance(Object.assign(Object.create(state),change),locked).brief,'En cours');
  }
  assert.equal(duelGuidance(state,{attackCardUids:{ length:2, get 0(){return secret();} }}).brief,'2 attaquants');
  assert.equal(duelGuidance(state,{nativeActions:{length:1,get 0(){return secret();}}}).brief,'Jouez une carte');
  assert.match(duelGuidance(state,{canMainPhase2:true}).detail,/M2/);
  assert.match(duelGuidance(state,{canEndPhase:true}).detail,/EP/);
  assert.match(duelGuidance(state,{canBattlePhase:true}).detail,/BP/);
});

test('the last target and the published ATK and DEF at calculation supersede the declaration on replay', () => {
  const { timeline,push }=fixture();
  push(attack,{type:13,description:30n});
  assert.equal(timeline.rows[0].title,'Replay proposé');
  const final={ ...target,sequence:2 };
  push({ ...attack,target:final },{type:113},
    {type:111,card:{...source,attack:2800,defense:132},target:{...final,attack:130,defense:2010}});
  assert.equal(timeline.rows.length,1);
  const row=timeline.rows[0];
  assert.equal(row.title,'Calcul des dommages');
  assert.deepEqual(row.lines,['Vous · Monstre 3 → Monstre 4','Replay · Vous · Monstre 3 → Monstre 3',
    'Vous · ATK '+(2800).toLocaleString('fr-FR'),'Adversaire · DEF '+(2010).toLocaleString('fr-FR')]);
  push({type:114});
  timeline.receive({type:'battle-stats',participant:'attacker',target:'player',zoneType:'main',zoneIndex:2,
    position:'attack',get nativeStats(){return secret();}});
  assert.equal(row.lines.length,4);
});

test('cancelled, interrupted and declined replays never invent damage or destruction', () => {
  for (const [messages,title] of [
    [[{type:112}],'Attaque annulée'], [[{type:10}],'Attaque interrompue'],
    [[{type:13,description:30n},{type:10}],'Replay refusé']
  ]) {
    const { timeline,push }=fixture();
    push(attack,...messages);
    assert.equal(timeline.rows.length,1);
    assert.equal(timeline.rows[0].title,title);
    assert.ok(!timeline.calculation && !timeline.attack);
    assert.doesNotMatch(JSON.stringify(timeline.rows),/ATK|DEF|LP|détruit/);
  }
});

test('a private target and even its printed stats stay out of the direct or facedown attack recap', () => {
  const { timeline,push }=fixture();
  const hidden={ ...target,position:8,attack:99999,defense:99999 };
  push({ ...attack,target:hidden },{type:113},{type:111,card:{ ...source,attack:1200 },target:hidden});
  const wrong={ type:'battle-stats',participant:'defender',target:'opponent',position:'defense',
    zoneType:'main',zoneIndex:3,get nativeStats(){return secret();},get card(){return secret();} };
  for (const patch of [{private:true},{hidden:true},{faceDown:true},{zoneIndex:4},{target:'player'}]) {
    assert.equal(timeline.receive(Object.assign(Object.create(wrong),patch)),null);
  }
  push({type:114},{type:10},{ ...attack,target:null },{type:113},{type:111,card:{ ...source,attack:1200 },target:null});
  assert.equal(timeline.rows.length,2);
  assert.equal(timeline.receive(wrong),null);
  assert.match(timeline.rows[0].lines[0],/directe/);
  assert.doesNotMatch(JSON.stringify(timeline.rows),/99999|DEF/);
});

test('the journal preserves reverse chain order and distinguishes negated activation from negated effect', () => {
  const timeline=new DuelTimeline();
  const pop={type:'chain-pop',card:{name:'Public',get id(){return secret();}},
    zoneType:'hand',target:'player',get zoneIndex(){return secret();}};
  const link = n => Object.assign(Object.create(pop),{linkNumber:n});
  for (const negation of ['activation','effect']) {
    timeline.receive(link(1));
    timeline.receive(link(2));
    timeline.receive({ type:'chain-resolve',linkNumber:2,stage:'resolved' });
    timeline.receive({ type:'chain-negated',linkNumber:1,stage:'negated',negated:true,negation });
    timeline.receive({ type:'chain-resolve',linkNumber:1,stage:'resolved',negated:true });
    timeline.receive({ type:'chain-end' });
    assert.match(timeline.rows[0].lines[0],/^M2.*Résolu/);
    assert.match(timeline.rows[0].lines[1],negation==='effect'?/Effet annulé/:/Activation annulée/);
  }
  assert.equal(timeline.rows.length,2);
  const blocked = { type:'chain-pop',linkNumber:1,get card(){return secret();} };
  timeline.receive(Object.assign(Object.create(blocked),{hidden:true}));
  timeline.receive(Object.assign(Object.create(blocked),{private:true}));
  for(let i=0;i<75;i++) timeline.add('zone','Zone '+i,[]);
  assert.equal(timeline.rows.length,64);
  assert.equal(timeline.rows[0].title,'Zone 74');
  timeline.reset();
  assert.deepEqual(timeline.rows,[]);
  assert.equal(timeline.chain.links.size,0);
  assert.equal(timeline.chainRow,null);
});

test('only an explicit battle destruction MOVE for the marked participant confirms destruction, never a replacement', () => {
  for (const reason of [0x21,0x41,0x40,0,undefined]) {
    const { timeline,push }=fixture();
    push(attack,{type:113},{type:111,card:{ ...source,attack:2400 },target:{ ...target,defense:2000,destroyed:true }});
    const row=timeline.rows[0];
    assert.deepEqual(row.step.destroyed,[]);
    const move={ type:50,card:89631139,from:target,to:{ ...target,location:16,sequence:0,position:5 },reason };
    push(move,move,{type:114});
    assert.deepEqual(row.step.destroyed,reason===0x21 ? ['Adversaire · Monstre 4'] : []);
    assert.ok(row.step.finished);
    assert.equal(timeline.step,null);
  }
});

test('two equal attacks can leave two confirmed destructions and no LP change, with both players correctly identified', () => {
  const { timeline,push }=fixture();
  const defender={ ...target,position:1 };
  const grave = from => ({ type:50,card:89631139,from,to:{ ...from,location:16,sequence:0,position:5 },reason:0x21 });
  push({ ...attack,target:defender },{type:113},{type:111,card:{ ...source,attack:3000,destroyed:true },
    target:{ ...defender,attack:3000,destroyed:true }},grave(source),grave(defender),{type:114});
  assert.deepEqual(timeline.rows[0].step,{ destroyed:['Vous · Monstre 3','Adversaire · Monstre 4'],changes:[],finished:true });
});

test('the announced chain targets stay paired to their link, excluding hidden piles and private positions', () => {
  const timeline=new DuelTimeline();
  const pop = { type:'chain-pop',target:'player',zoneType:'spell',zoneIndex:2 };
  timeline.receive({ ...pop,linkNumber:1 });
  timeline.receive({ type:'target',linkNumber:1,target:'opponent',zoneType:'main',zoneIndex:4,get card(){return secret();} });
  timeline.receive({ ...pop,linkNumber:2 });
  timeline.receive({ type:'target',linkNumber:2,target:'player',zoneType:'graveyard',get zoneIndex(){return secret();} });
  for (const patch of [{zoneType:'hand'},{zoneType:'deck'},{zoneType:'extra-deck'},{private:true},{hidden:true}]) {
    timeline.receive({ type:'target',linkNumber:2,target:'opponent',zoneType:'main',...patch,
      get zoneIndex(){return secret();},get card(){return secret();} });
  }
  timeline.receive({type:'chain-end'});
  assert.deepEqual(timeline.rows[0].targets,[['Vous · Cimetière'],['Adversaire · Monstre 5']]);
});

test('a Defense Position attacker exposes both values without assuming which one its effect applied', () => {
  const { timeline,push }=fixture();
  const card = { ...source,position:4 };
  push({ ...attack,card },{type:113},{type:111,card:{ ...card,attack:500,defense:900 },target});
  assert.equal(timeline.rows[0].lines[1],'Vous · ATK 500 · DEF 900');
  push({type:10});
  assert.equal(timeline.step,null);
  assert.equal(timeline.rows[0].step.finished,false);
});
