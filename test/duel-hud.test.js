import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DuelHUD, publicDuelResult, connectDuelMix, DUEL_BOARD_EFFECTS } from '../src/ui/DuelHUD.js';
import { DUEL_SOUND_IDS } from '../src/ui/DuelSoundCues.js';
import { createBoardEffect3D } from '../src/ui/BoardEffect3D.js';

const trap = () => assert.fail('A private card or an unconfirmed result was queried');
const life = { type:'lp-loss', reason:'damage', target:'player', cost:false, previousLP:500,
  lp:0, delta:-500, amount:800, nativeLPConfirmed:true };
const dice = { type:'dice-roll', target:'opponent', results:[4, 1], nativeRollId:1, nativeRollConfirmed:true };

test('lethal damage, LP cost, fixed values and recovery have distinct, validated HUD receipts', () => {
  const detail = publicDuelResult({ ...life, get card() { return trap(); } });
  assert.deepEqual(detail.values, ['500 → 0 LP', '−500', '800 dégâts']);
  assert.equal(publicDuelResult({ ...life, cost:true, reason:'cost', amount:500 }).title, 'Vous · Coût');
  assert.equal(publicDuelResult({ ...life, type:'lp-gain', reason:'recover', lp:1300, delta:800 }).signed, '+800');
  assert.equal(publicDuelResult({ ...life, type:'lp-update', reason:'update', lp:50, delta:-450, amount:0 }).signed, '−450');
  for (const patch of [{ private:true }, { nativeLPConfirmed:false }, { cost:true, reason:'cost' },
    { type:'lp-gain' }, { delta:0 }, { lp:0xffffffff }, { reason:'toString' }]) {
    assert.equal(publicDuelResult({ ...life, ...patch }), null);
  }
});

test('only public, ordered die, coin and simultaneous hand results can reach the log', () => {
  assert.deepEqual(publicDuelResult(dice).values, ['4','1']);
  assert.deepEqual(publicDuelResult({ ...dice, type:'coin-toss', results:[false,true] }).values, ['Pile','Face']);
  assert.deepEqual(publicDuelResult({ type:'hand-result', nativeHandConfirmed:true, player:3, opponent:2 }).values,
    ['Vous · Feuille', 'Adversaire · Pierre']);
  for (const patch of [{ type:'inspect', get results() { return trap(); } }, { nativeRollId:0 }, { results:[7] },
    { nativeRollConfirmed:false }, { results:new Array(2) }, { type:'hand-result', player:1, opponent:2 },
    { type:'coin-toss', results:[1] }, { type:'coin-toss', results:Array(6).fill(true) }]) {
    assert.equal(publicDuelResult(Object.assign(Object.create(patch), { target:'opponent',
      nativeRollConfirmed:patch.nativeRollConfirmed ?? true, nativeRollId:patch.nativeRollId ?? 1,
      type:patch.type ?? 'dice-roll' })), null);
  }
  assert.equal(publicDuelResult({ ...dice, private:true, get results() { return trap(); } }), null);
});

function fixture() {
  function node() {
    return {
      dataset:{}, children:[], style:{ removeProperty() {} }, removeAttribute() {},
      setAttribute(k,v) { this[k]=v; }, append(...items) { this.children.push(...items); },
      before(v) { this.previous = v; },
      prepend(v) { this.children.unshift(v); v.parent = this; }, replaceChildren(...nodes) { this.children=nodes; for (const node of nodes) node.parent=this; },
      get lastElementChild() { return this.children.at(-1); },
      querySelector(selector) {
        if (selector === '.duel-fx') return this.children.find(e=>!e.removed);
        return this[selector] ??= node();
      },
      classList:{ contains: k => k === 'duel-fx' }, remove() {
        this.removed=true;
        if (this.parent) this.parent.children = this.parent.children.filter(e => e !== this);
      }
    };
  }
  const timers = new Map(), nodes = {}, zone = node();
  const win = { setTimeout(f) { timers.set(f, f); return f; }, clearTimeout(id) { timers.delete(id); },
    matchMedia() { return {matches: !!this.reduced}; } };
  const doc = { defaultView:win, createElement:node, getElementById(id) { return nodes[id] ??= node(); },
    querySelector(selector) { assert.ok(!selector.includes('hand')); return zone; } };
  for (const s of ['player','opponent']) doc.getElementById(s+'-life-fill').parentNode = {parentNode:node()};
  return { doc, win, timers, nodes, zone, hud:new DuelHUD(doc) };
}

test('public indicators survive the next state projection and reset their timers between duels', () => {
  const { hud, timers, nodes } = fixture();
  hud.update({ turnCount:3, currentTurn:'opponent', currentPhase:'battle', playerLP:8200, opponentLP:2000,
    playerHand:[], opponentHand:{ length:4, get 0(){ return trap(); } } });
  assert.equal(nodes['player-life-fill'].style.width, '100%');
  assert.equal(nodes['player-life-fill'].dataset.level, 'bonus');
  assert.equal(nodes['opponent-life-fill'].dataset.level, 'low');
  assert.equal(nodes['opponent-hand-total'].textContent, 'Main · 4');
  hud.handle(life);
  hud.handle(dice);
  hud.handle({ ...dice });
  hud.handle({ ...dice, nativeRollId:2 });
  assert.equal(hud.history.children.length, 3);
  assert.equal(timers.size, 2);
  hud.reset();
  assert.equal(timers.size, 0);
  assert.equal(hud.record.hidden, true);
  assert.equal(hud.history.children.length, 0);
  hud.handle(dice);
  assert.equal(hud.history.children.length, 1);
});

test('journal sides follow public rolls and LP receipts even outside the participant’s own turn', () => {
  const { hud } = fixture();
  const log = hud.recap.timeline;
  hud.handle({type:'hand-result',nativeHandConfirmed:true,player:3,opponent:2});
  log.turn=3;
  hud.handle(dice);
  hud.handle(life);
  log.turn=4;
  hud.handle({...dice,type:'coin-toss',target:'player',results:[true],nativeRollId:2});
  hud.handle({...dice,private:true,get target(){ return trap(); }});
  const tones=scope=>log.entries('result',scope).map(row=>row.tone);
  assert.deepEqual(tones({side:'player'}),['coin','damage','hand']);
  assert.deepEqual(tones({side:'opponent'}),['dice','hand']);
  assert.deepEqual(tones({side:'player',turn:3}),['damage']);
  assert.deepEqual(tones({side:'opponent',turn:4}),[]);
});

test('compact board and arena consume all mapped effects without double rendering, movement or leaks', () => {
  const { hud, win, zone, timers } = fixture();
  const loc = { owner:'player', zoneType:'main', zoneIndex:0 };
  const source = { owner:'player', zoneType:'spell', zoneIndex:1 };
  const target = { type:'target', ...loc, linkNumber:1 };
  const token = { ...loc,target:'player',hidden:false,faceDown:false,
    card:{id:'15341822',controllerId:'player',isToken:true,isSetFaceDown:false} };
  const events = [
    ...['tribute','release','cost','fusion','ritual','link','synchro'].map(nativeTokenUse =>
      ({...token,type:'token-use',nativeTokenUse})),
    {...token,type:'token-departure',nativeTokenEffect:true},target, { type:'cancel-target', source, to:loc }, { type:'equip', source, to:loc },
    ...[1,-1].map(delta=>({ ...loc, type:'counter-change', delta, count:1, counterType:4 })),
    ...['banished','graveyard','extra-deck'].map(zoneType=>({ type:'move', to:{owner:'player', zoneType},
      hidden:false, faceDown:false, card:{} })),
    { type:'discard', target:'player', publicDiscard:true },
    { type:'move', hidden:false, faceDown:false, card:{}, from:source, to:loc },
    { type:'move', hidden:false, faceDown:false, card:{}, from:loc, to:{ ...loc, owner:'opponent' } },
    { type:'xyz-transfer', nativeTransfer:true, hidden:false, faceDown:false, from:{ ...loc, zoneIndex:2 }, to:loc },
    { type:'swap', hidden:false, from:source, to:loc, card:{}, targetCard:{} },
    { type:'shuffle', target:'player', zoneType:'deck' },
    { type:'reveal', target:'opponent', zoneType:'extra-deck', publicReveal:true, card:{} },
    ...['attack','defense'].map(position=>({type:'toggle-position',position, ...loc,hidden:false, faceDown:false,
      nativeStanceChange:true,nativePositionChange:true,publicReveal:false,card:{} })),
    ...['attach','detach'].map(change=>({ type:'move', nativeMaterial:{change,...loc},hidden:false,faceDown:false,
      to:{ zoneType:change === 'attach' ? 'overlay' : 'graveyard' },card:{} })),
    { ...source, type:'chain-resolve', stage:'resolved', negated:false, card:{}, linkNumber:3 },
    ...['activation','effect'].map((negation,i)=>({ ...source, type:'chain-negated', negation, negated:true,
      stage:'negated', card:{}, linkNumber:i+1 }))];
  for (const e of events) { hud.handle(e, false); hud.handle(e, false); }
  assert.deepEqual(zone.children.map(x=>x.dataset.fx).sort(), [...DUEL_BOARD_EFFECTS].sort());
  assert.equal(timers.size, 1);
  hud.handle({ ...target });
  hud.handle({ type:'chain-end' });
  hud.handle({ ...target }, true);
  hud.handle({ ...target }, false);
  win.reduced = true;
  hud.handle({ ...target, linkNumber:2 }, false);
  assert.equal(zone.children.length, DUEL_BOARD_EFFECTS.length);
  hud.reset();
  assert.equal(timers.size, 0);
  assert.equal(zone.children.every(x=>x.removed), true);
});

test('zone descriptions remain available with reduced motion or WebGL and hide identities, pile order and private slots', async () => {
  const { doc, hud, win, zone, nodes, timers } = fixture();
  win.reduced = true;
  const live = nodes['board-fx-announcer'];
  const signal = { type:'move', nativeMaterial:{ change:'attach',owner:'opponent',zoneType:'main',zoneIndex:2 },
    hidden:false,faceDown:false,to:{zoneType:'overlay',get overlayIndex(){return trap();}},
    get from(){return trap();},card:{get name(){return trap();}} };
  hud.handle({ ...Object.create(signal),type:'move',hidden:true,get card(){return trap();} });
  assert.equal(hud.zoneRecord.hidden,true);
  hud.handle(signal,true);
  hud.handle(signal,true);
  const reveal = { type:'reveal', publicReveal:true, target:'player', zoneType:'deck', card:{} };
  for(let i=0;i<6;i++) hud.handle({...reveal});
  await Promise.resolve();
  assert.equal(zone.children.length,0);
  assert.equal(timers.size,0);
  assert.equal(hud.zoneRecord.hidden,false);
  assert.equal(hud.zoneHistory.children.length,2);
  assert.equal(live.textContent,'Matériel Xyz attaché · Adversaire · Monstre 3. Révélation publique · Vous · Deck');
  assert.equal(hud.history.children.length,0);
  for(let i=0;i<30;i++) hud.handle({type:'discard',target:'opponent',publicDiscard:true});
  assert.equal(hud.zoneHistory.children.length,24);
  hud.reset();
  await Promise.resolve();
  assert.equal(hud.zoneHistory.children.length,0);
  assert.equal(live.textContent,'');
  doc.hidden = true;
  hud.handle(signal,true);
  await Promise.resolve();
  assert.equal(hud.zoneHistory.children.length,1);
  assert.equal(live.textContent,'');
});

test('compact transfer highlights both physical slots once, even when an event is repeated', () => {
  const { hud,doc,zone,timers } = fixture();
  const origin = doc.createElement('div'), seen = [];
  doc.querySelector = selector => {
    seen.push(selector);
    return selector.includes('opponent') ? origin : zone;
  };
  origin.getBoundingClientRect = () => ({ top:0, bottom:24, left:0, right:32 });
  zone.getBoundingClientRect = () => ({ top:84, bottom:108, left:0, right:32 });
  const from = { owner:'opponent', zoneType:'main', zoneIndex:4 };
  const to = { ...from, owner:'player', zoneIndex:1 };
  const transfer = { type:'move',hidden:false,faceDown:false,from,to,card:{} };
  hud.handle(transfer,false);
  hud.handle(transfer,false);
  assert.equal(seen.length,2);
  assert.equal(timers.size,2);
  assert.equal(origin.children[0].dataset.departure,'true');
  assert.equal(origin.children[0].children[0].style.transform,'rotate('+Math.PI/2+'rad)');
  assert.equal(zone.children[0].dataset.fx,'control');
  hud.handle({ ...transfer, type:'swap', targetCard:{} }, true);
  assert.equal(seen.length,2);
  hud.handle({ ...transfer, type:'swap', targetCard:{} });
  assert.equal(timers.size,2);
  hud.reset();
  assert.equal(timers.size,0);
});

test('public arrivals mark only the receiving pile and the End Phase accent follows the projected state', () => {
  const { hud, doc, win, zone, nodes, timers } = fixture();
  const selectors = [];
  doc.querySelector = selector => { selectors.push(selector); return zone; };
  const moved = zoneType => ({ type:'move', to:{ owner:'opponent', zoneType, get zoneIndex() { return trap(); } },
    faceDown:false, hidden:false, card:{ get id() { return trap(); } }, get from() { return trap(); } });
  hud.handle(moved('extra-deck'));
  hud.handle({ type:'discard', target:'opponent', publicDiscard:true, get card() { return trap(); } });
  hud.handle(moved('graveyard'));
  hud.handle(moved('banished'));
  win.reduced = true;
  hud.handle(moved('graveyard'));
  assert.deepEqual(selectors, ['#opponent-extra-zone', '#opponent-graveyard-zone',
    '#opponent-graveyard-zone', '#opponent-banished-zone']);
  assert.equal(timers.size,1);
  hud.update({ turnCount:2, currentTurn:'player', currentPhase:'end' });
  assert.equal(nodes['duel-turn'].dataset.phase, 'end');
  hud.update({ turnCount:3, currentTurn:'opponent', currentPhase:'draw' });
  assert.equal(nodes['duel-turn'].dataset.phase, '');
  hud.reset();
  assert.equal(timers.size,0);
});

test('mix honours a saved zero, ignores out of range values and survives unavailable browser storage', () => {
  const values = { music:1, sfx:1 }, saved = [];
  const inputs = {};
  const doc = { getElementById(id) { return inputs[id] ??= { setAttribute() {}, nextElementSibling:{},
    addEventListener(name, callback) { this[name] = callback; } }; } };
  const mix = connectDuelMix(doc, { saved:{music:0, sfx:7}, setAudioMix: input=>Object.assign(values,input),
    getAudioMix:()=>({...values}), save:v=>{ saved.push(v); return false; } });
  assert.deepEqual(values, { music:0, sfx:1 });
  inputs['mix-sfx'].value = '55';
  inputs['mix-sfx'].input();
  mix.setMuted(true);
  assert.deepEqual(saved, [{ music:0, sfx:.55 }]);
  assert.match(inputs['mix-note'].textContent, /coupé.*indisponible/);
});

test('progress counters have unique keys, explicit totals, and matching 3D and audio inventories', () => {
  const snapshot = JSON.parse(readFileSync(new URL('../src/ui/DuelProgressSnapshot.json', import.meta.url)));
  assert.equal(snapshot.soundSignatures, new Set(DUEL_SOUND_IDS).size);
  assert.equal(new Set(snapshot.metrics.map(row => row[0])).size, snapshot.metrics.length);
  for (const [, , n, total] of snapshot.metrics) assert.ok(n >= 0 && n <= total && total > 0);
  const effects = snapshot.metrics.find(row => row[0] === 'vfx');
  const count = DUEL_BOARD_EFFECTS.filter(kind => {
    const fx = createBoardEffect3D({ kind, anchor:[1,0,1], amount:1,
      source:['cancel-target','equip','control','relocate','swap','xyz-transfer'].includes(kind) ? [0,0,0] : undefined });
    fx?.dispose();
    return !!fx;
  }).length;
  assert.deepEqual(effects.slice(2), [count, DUEL_BOARD_EFFECTS.length]);
});

test('the Damage Step includes only validated changes in its own window, preserving costs, recovery and overkill', () => {
  const { hud } = fixture();
  const id='native-public-attack-1';
  const attack={type:'attack-direct',attackerSide:'opponent',atkZoneType:'main',atkZoneIndex:2,target:'player',nativeAttackId:id};
  hud.handle(attack);
  hud.handle({...life,target:'opponent'});
  hud.handle({type:'damage-step',stage:'start'});
  hud.handle({...life,reason:'cost',amount:500,cost:true});
  hud.handle({...life,type:'lp-gain',reason:'recover',amount:250,previousLP:0,lp:250,delta:250});
  hud.handle({ ...attack,type:'attack-impact',nativeBattleConfirmed:true,direct:true });
  hud.handle({...life,nativeLPConfirmed:false});
  hud.handle({...life,private:true});
  hud.handle({...life,amount:400});
  hud.handle(life);
  hud.handle({type:'damage-step',stage:'end'});
  hud.handle({...life});
  const row=hud.recap.timeline.rows.find(r=>r.kind==='battle');
  assert.deepEqual(row.step.changes.map(c=>c.reason),['cost','recover','damage']);
  assert.deepEqual(row.step.changes.map(c=>c.amount),['−500 LP','+250 LP','−500 LP']);
  assert.match(row.step.changes[0].detail,/Avant le calcul/);
  assert.match(row.step.changes[2].detail,/Après le calcul.*800 dégâts/);
  assert.ok(row.step.finished);
  hud.reset();
  assert.equal(hud.recap.timeline.rows.length,0);
});

test('battle substeps use the confirmed phase and do not expose a pending prompt', () => {
  const { hud,nodes }=fixture();
  for (const [step,caption,full] of [['start','Début BP','Début du combat'],['battle','Combat','Combat'],
    ['damage','Dégâts','Damage Step'],['damage-calculation','Calcul','Calcul des dommages'],['end','Fin BP','Fin du combat']]) {
    hud.update({ engine:'ocgcore-wasm',currentTurn:'player',turnCount:2,currentPhase:'battle',nativeBattleStep:step,
      get pendingNativeDecision(){return trap();} });
    assert.equal(nodes['duel-turn-phase'].textContent,caption);
    assert.equal(nodes['duel-turn']['aria-label'],'Tour 2 · Vous · '+full);
  }
  hud.update({ engine:'ocgcore-wasm',currentTurn:'player',turnCount:2,currentPhase:'main2',nativeBattleStep:'damage' });
  assert.equal(nodes['duel-turn-phase'].textContent,'Main 2');
});

test('one public destruction record per link, no private slot reads or duplicate marks on the 3D view', () => {
  const {hud,zone} = fixture();
  const slots = ['player','opponent'].map(owner=>({owner,zoneIndex:1,zoneType:'main',get card(){return trap();}}));
  const result = {type:'native-mass-destruction',resolved:true,sourceSide:'player',sourceZoneIndex:0,
    linkNumber:2,card:{id:'53129443',get name(){return trap();}},slots};
  for (const event of [{...result,private:true},{...result,negated:true},
    {...result,slots:[slots[0],slots[0]]},{...result,slots:[{owner:'player',zoneType:'main',zoneIndex:1,hidden:true}]}]) hud.handle(event);
  assert.equal(hud.zoneHistory.children.length,0);
  hud.handle(result,true);
  hud.handle({...result});
  assert.equal(zone.children.length,0);
  const records = hud.recap.timeline.rows;
  assert.equal(records.length,1);
  assert.deepEqual(records[0].sides,['player','opponent']);
  assert.deepEqual(records[0].lines,['Vous · Monstre 2','Adversaire · Monstre 2']);
  hud.handle({type:'chain-end'});
  hud.handle({...result});
  assert.equal(zone.children[0].dataset.fx,'destruction');
  assert.equal(hud.zoneHistory.children.length,2);
});

test('group departures name public slots once without disclosing a hand or identity',()=>{
  for (const [id,destination,title] of [['42703248','hand','2 retours en main'],['20522190','banished','2 bannissements']]) {
    const {hud,zone} = fixture();
    const event = {type:'native-mass-move',destination,resolved:true,sourceSide:'player',sourceZoneIndex:0,
      linkNumber:2,card:{id,get name(){return trap();}},slots:[0,1].map(zoneIndex=>({
        owner:'opponent',zoneIndex,zoneType:'main',get card(){return trap();}
      }))};
    hud.handle({...event,negated:true});
    hud.handle(event);
    hud.handle({...event});
    assert.equal(hud.zoneHistory.children.length,1);
    assert.equal(zone.children[0].dataset.fx,destination);
    const [row]=hud.recap.timeline.rows;
    assert.deepEqual(row.lines,['Adversaire · Monstre 1','Adversaire · Monstre 2']);
    assert.equal(row.title,title+' · Maillon 2');
  }
});

test('replay keeps only bounded public receipts off-screen until verified, with no stale animations or announcements', async () => {
  const {hud,zone,timers,nodes} = fixture();
  const draft = hud.replayJournal();
  const reveal = {type:'reveal', publicReveal:true, target:'player', zoneType:'deck', card:{}};
  const repeated = {...dice,nativeRollId:40};
  draft.observe(1,[{events:[{...life,private:true,get target(){return trap();}},{type:'inspect',get card(){return trap();}},
    ...Array.from({length:40},(_,i)=>({...dice,nativeRollId:i+1})),repeated,
    ...Array.from({length:39},()=>({type:'discard',target:'opponent',publicDiscard:true})),reveal,{...reveal}]}]);
  draft.observe(2,[{events:[{...reveal},life]}]);
  assert.equal(hud.recap.timeline.rows.length,0);
  assert.equal(hud.history.children.length,0);
  assert.equal(hud.zoneHistory.children.length,0);
  draft.publish();
  await Promise.resolve();
  assert.equal(timers.size,0);
  assert.equal(zone.children.length,0);
  assert.equal(nodes['board-fx-announcer'].textContent,'');
  assert.equal(hud.history.children.length,24);
  assert.equal(hud.zoneHistory.children.length,24);
  assert.equal(hud.recap.timeline.rows.length,64);
  assert.equal(hud.recap.timeline.entries('result',{side:'player',turn:2}).length,1);
  assert.equal(hud.recap.timeline.entries('zone').filter(r=>r.title==='Révélation publique').length,2);
  hud.handle(repeated);
  assert.equal(timers.size,0);
  hud.handle({...dice,nativeRollId:41});
  assert.equal(timers.size,1);
});

test('graveyard returns to Deck count cards while rendering one marker per public pile',()=>{
  const {hud,zone} = fixture();
  const event={type:'native-mass-move',destination:'deck',resolved:true,sourceSide:'player',sourceZoneIndex:1,
    linkNumber:2,card:{id:'67169062',get name(){return trap();}},slots:[{
      owner:'player',zoneType:'graveyard',count:5,get code(){return trap();}
    }]};
  hud.handle(event);
  hud.handle({...event});
  assert.equal(hud.zoneHistory.children.length,1);
  assert.equal(zone.children[0].dataset.fx,'deck');
  const [row]=hud.recap.timeline.rows;
  assert.deepEqual(row.lines,['Vous · Cimetière × 5']);
  assert.equal(row.title,'5 retours au Deck · Maillon 2');
});

test('one resolving link can send cards from the same pile to two Decks',()=>{
  const {hud} = fixture();
  for (const [destination,count] of [['deck',2],['extra-deck',3]]) {
    const event = {type:'native-mass-move',destination,resolved:true,sourceSide:'player',sourceZoneIndex:1,
      linkNumber:2,card:{id:'67169062',get name(){return trap();}},
      slots:[{owner:'player',zoneType:'graveyard',count,get code(){return trap();}}]};
    hud.handle(event);
    hud.handle({...event});
  }
  assert.equal(hud.zoneHistory.children.length,2);
  assert.deepEqual(hud.recap.timeline.rows.map(row=>row.title).sort(),
    ['2 retours au Deck · Maillon 2','3 retours à l’Extra Deck · Maillon 2']);
});

test('an interrupted Xyz transfer leaves one public notice, no false movement and no card identity', () => {
  const {hud,zone} = fixture();
  const from = {owner:'opponent',zoneType:'main',zoneIndex:1};
  const notice = {type:'xyz-transfer-interrupted',from,linkNumber:1,hidden:false,faceDown:false,
    nativeTransfer:true,resolved:true};
  for (const patch of [{hidden:true},{private:true},{faceDown:true},{linkNumber:0},{nativeTransfer:false},
    {resolved:false},{from:{...from,zoneIndex:5}},{from:{...from,zoneType:'deck',get zoneIndex(){return trap();}}}]) {
    hud.handle({...notice,...patch,get card(){return trap();}});
  }
  assert.equal(hud.zoneHistory.children.length,0);
  hud.handle({...notice,get card(){return trap();}});
  hud.handle(notice);
  const entries = hud.recap.timeline.entries('zone',{side:'opponent'});
  assert.equal(entries.length,1);
  assert.match(entries[0].title,/Transfert Xyz sans effet · Maillon 1/);
  assert.deepEqual(entries[0].lines,['Une cible a quitté sa Zone Monstre · Adversaire · Monstre 2']);
  assert.equal(zone.children.length,0);
  assert.equal(hud.zoneHistory.children.length,1);
});

test('returns from banishment preserve only public counts and distinguish Extra Deck and Graveyard',()=>{
  const {hud} = fixture();
  for (const [code,destination,count] of [[48976825,'graveyard',3],[64014615,'extra-deck',2],[64014615,'deck',1]]) {
    const event = {type:'native-mass-move',destination,resolved:true,sourceSide:'player',sourceZoneIndex:1,
      linkNumber:code===48976825?2:1,card:{id:String(code),get name(){return trap();}},
      slots:[{owner:'opponent',zoneType:'banished',count,get code(){return trap();}}]};
    hud.handle(event);
    hud.handle({...event});
  }
  const rows = hud.recap.timeline.rows;
  assert.equal(rows.length,3);
  assert.deepEqual(rows.map(row=>row.title).sort(),[
    '1 retour au Deck · Maillon 1','2 retours à l’Extra Deck · Maillon 1','3 retours au Cimetière · Maillon 2'
  ]);
  assert.ok(rows.every(row=>row.lines[0].includes('Cartes bannies × ')));
});

test('both Xyz hosts can leave after repeated exchanges without exposing card identities', () => {
  const {hud,zone} = fixture();
  const from = {owner:'player',zoneType:'main',zoneIndex:0};
  const secondFrom = {...from,owner:'opponent'};
  const notice = {type:'xyz-transfer-interrupted',from,secondFrom,linkNumber:1,hidden:false,faceDown:false,
    nativeTransfer:true,resolved:true,controlLinks:[5,4]};
  for (const patch of [{hidden:true},{private:true},{faceDown:true},{zoneType:'hand'},{zoneIndex:7}]) {
    hud.handle({...notice,secondFrom:{...secondFrom,...patch},get card(){return trap();}});
  }
  assert.equal(hud.zoneHistory.children.length,0);
  hud.handle(notice);
  hud.handle(notice);
  for (const side of ['player','opponent']) {
    const entries = hud.recap.timeline.entries('zone',{side});
    assert.equal(entries.length,1);
    assert.deepEqual(entries[0].lines,['Les deux cibles ont quitté leur Zone Monstre · Vous · Monstre 1 et Adversaire · Monstre 1 · Contrôle modifié aux Maillons 5 puis 4']);
  }
  assert.equal(zone.children.length,0);
  assert.equal(hud.zoneHistory.children.length,1);
});

test('Xyz history accepts distinct descending link numbers and ignores private or invalid values', () => {
  const from = {owner:'player',zoneType:'main',zoneIndex:0};
  const to = {...from,zoneIndex:2};
  for (const controlLinks of [[4,3,2],[5,4],[4,2],[1,2],[5,5],[2,1],['4','3'],[4,trap],[256,2]]) {
    const {hud} = fixture();
    hud.handle({type:'xyz-transfer',from,to,nativeTransfer:true,hidden:false,faceDown:false,controlLinks,
      get card(){return trap();}});
    const [entry] = hud.recap.timeline.entries('zone',{side:'player'});
    assert.equal(entry.lines[0].includes('Contrôle modifié aux Maillons '),[4,5].includes(controlLinks[0])
      && Number.isInteger(controlLinks[1]) && controlLinks[1] < controlLinks[0]);
  }
});

test('simultaneous field returns distinguish the two origin piles and temporary banishment', () => {
  const {hud} = fixture();
  for (const [group,sourceSide,count] of [[1,'player',5],[2,'opponent',5],[3,'player',1]]) {
    const event = { type:'native-field-return', group, sourceSide, hidden:false, faceDown:false, resolved:true, summoned:group !== 3,
      slots:Array.from({length:count}, (_,zoneIndex) => ({owner:sourceSide,zoneIndex,zoneType:'main'})),
      get card() { return trap(); } };
    hud.handle(event);
    hud.handle(event);
  }
  const rows = hud.recap.timeline.rows;
  assert.equal(rows.length,3);
  assert.equal(rows.filter(row => row.title === '5 Invocations Spéciales depuis le bannissement').length,2);
  assert.ok(rows.some(row => row.title === 'Retour sur le Terrain sans Invocation'));
});

test('Xyz recap identifies the reused slot and rejects unverified occupancies without reading cards', () => {
  const from = {owner:'player',zoneType:'main',zoneIndex:0};
  const secondFrom = {owner:'opponent',zoneType:'main',zoneIndex:1};
  const base = {type:'xyz-transfer-interrupted',from,secondFrom,linkNumber:1,hidden:false,faceDown:false,
    nativeTransfer:true,resolved:true};
  for (const [a,b,line] of [[true,false,'Zone réoccupée · Vous · Monstre 1 · Le nouveau monstre n’est pas ciblé'],
    [false,true,'Zone réoccupée · Adversaire · Monstre 2 · Le nouveau monstre n’est pas ciblé'],
    [true,true,'Zones réoccupées · Les nouveaux monstres ne sont pas ciblés'],[1,'true',undefined]]) {
    const {hud,zone} = fixture();
    hud.handle({...base,reoccupied:a,secondReoccupied:b,get card(){return trap();}});
    assert.equal(hud.recap.timeline.entries('zone')[0].lines[1],line);
    assert.equal(zone.children.length,0);
  }
});

test('a public revival wave names the correct graveyard and ignores repeat receipts', () => {
  const {hud}=fixture();
  const event={type:'native-field-return',group:1,sourceZone:'graveyard',sourceSide:'player',
    hidden:false,faceDown:false,resolved:true,summoned:true,
    slots:[0,1,2].map(zoneIndex=>({owner:'player',zoneType:'main',zoneIndex})),get card(){return trap();}};
  hud.handle(event);
  hud.handle(event);
  assert.deepEqual(hud.recap.timeline.rows.map(r=>r.title),['3 Invocations Spéciales depuis le Cimetière']);
});

test('mixed returns pair each public pile with its own destinations in one timeline entry',()=>{
  const {hud}=fixture();
  const event={type:'native-field-return',group:1,sourceZone:'graveyard',sourceSide:'player',graveyardCount:1,
    hidden:false,faceDown:false,resolved:true,summoned:true,
    slots:[2,0,3].map(zoneIndex=>({owner:'player',zoneType:'main',zoneIndex})),get card(){return trap();}};
  hud.handle(Object.create(event,{graveyardCount:{value:0}}));
  hud.handle(event);
  hud.handle(event);
  const rows=hud.recap.timeline.entries('zone');
  assert.equal(rows.length,1);
  assert.deepEqual(rows[0].lines,['Vous · Cimetière → Vous · Monstre 3',
    'Vous · Cartes bannies → Vous · Monstre 1, Vous · Monstre 4']);
});

test('Xyz zone history reports only valid swap links and a concealed replacement by its zone', () => {
  const from = {owner:'player',zoneType:'main',zoneIndex:0};
  const secondFrom = {owner:'opponent',zoneType:'main',zoneIndex:3};
  for (const links of [[4],[5,3],[2,2],[0],[3,'2'],[256],null]) {
    const {hud,zone} = fixture();
    hud.handle({type:'xyz-transfer-interrupted',from,secondFrom,linkNumber:1,hidden:false,faceDown:false,
      nativeTransfer:true,resolved:true,exchangeLinks:links,faceDownOccupant:'yes',secondFaceDownOccupant:true,
      get card(){return trap();},get targetCard(){return trap();}});
    const [entry]=hud.recap.timeline.entries('zone');
    assert.equal(entry.lines[0].includes('Zones échangées'),[4,5].includes(links?.[0]));
    assert.deepEqual(entry.lines.slice(1),['Zone réoccupée face cachée · Adversaire · Monstre 4']);
    assert.equal(zone.children.length,0);
  }
  const {hud}=fixture();
  hud.handle({type:'xyz-transfer',from,to:secondFrom,nativeTransfer:true,hidden:false,faceDown:false,exchangeLinks:[2]});
  assert.match(hud.recap.timeline.entries('zone')[0].lines[0],/Zones échangées au Maillon 2/);
});

test('two swaps separated by one control change stay in resolution order on success and interruption',()=>{
  const from={owner:'player',zoneType:'main',zoneIndex:1};
  const to={owner:'opponent',zoneType:'main',zoneIndex:2};
  for (const type of ['xyz-transfer','xyz-transfer-interrupted']) {
    const {hud}=fixture();
    hud.handle({type,from,to,nativeTransfer:true,hidden:false,faceDown:false,resolved:true,linkNumber:1,
      exchangeLinks:[4,2],controlLinks:[3],get card(){ return trap(); }});
    const [entry]=hud.recap.timeline.entries('zone');
    assert.match(entry.lines[0],/Maillon 4 zones échangées · Maillon 3 contrôle modifié · Maillon 2 zones échangées$/);
  }
});

test('A returned Xyz target keeps the control and banishment history without being retargeted',()=>{
  const from={owner:'player',zoneType:'main',zoneIndex:0};
  for (const returnLinks of [[2],[4],[1],['2'],[2,2],null]) {
    const {hud}=fixture();
    hud.handle({type:'xyz-transfer-interrupted',from,nativeTransfer:true,hidden:false,faceDown:false,
      resolved:true,linkNumber:1,controlLinks:[4],temporaryLinks:[3],returnLinks,reoccupied:true,
      get card(){return trap();}});
    const [entry]=hud.recap.timeline.entries('zone');
    assert.match(entry.lines[0],/Maillon 4 contrôle modifié · Maillon 3 bannissement temporaire/);
    assert.equal(entry.lines[0].includes('Maillon 2 retour sans rétablir la cible'),
      returnLinks?.length===1 && returnLinks[0]===2);
    assert.match(entry.lines[1],/La cible initiale a quitté le Terrain/);
  }
});

test('Xyz transfer lists the return to Extra in resolution order without inspecting occupants',()=>{
  const from={owner:'player',zoneType:'main',zoneIndex:2};
  for (const extraDeckLinks of [[3],[1],[2,2],[3,4],['3'],null]) {
    const {hud}=fixture();
    hud.handle({type:'xyz-transfer-interrupted',from,nativeTransfer:true,hidden:false,faceDown:false,
      resolved:true,linkNumber:1,controlLinks:[4],extraDeckLinks,get card(){return trap();}});
    const [entry]=hud.recap.timeline.entries('zone');
    assert.equal(entry.lines[0].includes('Maillon 4 contrôle modifié · Maillon 3 retour à l’Extra Deck'),
      extraDeckLinks?.length===1 && extraDeckLinks[0]===3);
  }
});
