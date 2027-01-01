import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { createNativeTcgCardTemplate, isSupportedNativeCatalogueCard } from '../src/core/native/NativeCardCatalogue.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { createCampaignDuelTracker } from '../src/content/CampaignDuelTracker.js';
import { allLoadouts, canPlay, ceremonyArchive, circuitRevision, cityEntry, encodeCircuit, freshCircuit,
  gate, hasFinish, playableDecks, readCircuit, settle, techniques, venueDecks } from '../src/content/StarCircuit.js';
import { encodeDuelSave, replayHistory, resolveDuelSave } from '../src/ui/DuelResume.js';
import { encodeTransfer, readTransfer, verifyTransfer } from '../src/ui/DuelTransfer.js';

const vorse=14898066,skull=70781052,axe=48305365,jinn=97590747,elf=15025844,junk=63977008;
const soldier=5405694,ritual=55761792,blue=89631139,poly=24094653,celtic=91152256;
export const plans=[
  ['tribute-investment','tribute',skull,[vorse,skull,vorse,axe,axe,vorse]],
  ['ritual-balance','ritual',soldier,[ritual,soldier,axe,axe,vorse,vorse]],
  ['three-dragons','fusion',23995346,[blue,blue,blue,poly,celtic,celtic]],
  ['synchronization','synchro',31924889,[elf,junk,vorse,axe,axe,vorse]],
  ['rank-four','xyz',84013237,[vorse,jinn,vorse,axe,axe,vorse]],
  ['link-exchange','link',77637979,[vorse,jinn,vorse,axe,axe,vorse]]
];

// Supply deterministic samples to the ordinary Fisher-Yates client shuffle.
// No deck edits, extra copies, preplaced cards, reduced LP or changes to AI.
function openingWords(cards,opening,seed=131071) {
  const deck=cards.map(c=>Number(c.id));
  const picks=opening.map((code,n)=>{
    const i=deck.length-1-n, j=deck.indexOf(code);
    assert.ok(j>=0 && j<=i,'Unavailable opening card '+code);
    [deck[i],deck[j]]=[deck[j],deck[i]];
    return j;
  });
  return ()=>{
    if (picks.length) return picks.shift();
    seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5;
    return seed>>>0;
  };
}

const units=(game,side)=>game.getMonsterEntries(side).sort((a,b)=>b.card.getAtk()-a.card.getAtk());
async function battle(game,pass=false) {
  for (let turn=0;turn<10 && !game.winner;turn++) {
    if (!pass) {
      const legal=game.getAvailableActions().normalSummonCardUids;
      const best=game.playerHand.filter(c=>legal.includes(c.uid)&&c.level<=4).sort((a,b)=>b.getAtk()-a.getAtk())[0];
      if (best) assert.ok(await game.summonMonster(best.uid),game.nativeError);
      assert.ok(await game.changePhase('battle'),game.nativeError);
      for (let i=0;i<7 && !game.winner;i++) {
        const attackers=game.getAvailableActions().attackCardUids;
        const src=units(game,'player').find(e=>attackers.includes(e.card.uid));
        if (!src) break;
        assert.ok(await game.executeAttack(src,units(game,'opponent')[0]??null),game.nativeError);
      }
    }
    if (!game.winner) assert.ok(await game.changePhase('end'),game.nativeError);
  }
  assert.equal(game.endReason,'lp_zero');
}

async function opening(game,type,target) {
  const hand=code=>game.playerHand.find(c=>c.id===code).uid;
  const normal=async code=>assert.ok(await game.summonMonster(hand(code)),game.nativeError);
  if (type==='ritual') assert.ok(await game.playSpellTrap(hand(ritual)),game.nativeError);
  if (type==='fusion') assert.ok(await game.playSpellTrap(hand(poly)),game.nativeError);
  if (type==='synchro') assert.ok(await game.setMonsterFaceDown(hand(elf)),game.nativeError);
  else await normal(type==='fusion'?celtic:vorse);
  assert.ok(await game.changePhase('end'),game.nativeError);
  if (type==='tribute') await normal(skull);
  if (type==='synchro') {
    if (game.playerMonsters[0].isSetFaceDown) assert.ok(await game.toggleMonsterPosition(0));
    await normal(junk);
  }
  if (type==='xyz' || type==='link') await normal(jinn);
  if (['synchro','xyz','link'].includes(type)) {
    const card=game.playerExtraDeck.find(c=>c.id===target);
    assert.ok(game.getAvailableActions().specialSummonCardUids.includes(card.uid));
    assert.ok(await game.summonExtraDeck(card.uid),game.nativeError);
  }
}

// The human player only uses public commands and the engine's offered
// choices. For control runs, cancel before any material is committed.
function answer(game,request,M,cancel) {
  const p=game.pendingNativeDecision;
  if (p.type===M.SELECT_CHAIN) return p.forced?0:null;
  if (p.type===M.SELECT_EFFECTYN || p.type===M.SELECT_YESNO) return false;
  if (p.type===M.SELECT_PLACE) return [request.candidates[0].uid];
  if (p.type===M.SELECT_POSITION) return request.choices[0].value;
  if (cancel && p.can_cancel && !p.can_finish && [M.SELECT_UNSELECT_CARD,M.SELECT_TRIBUTE].includes(p.type)) {
    cancel();
    return null;
  }
  if (p.type===M.SELECT_UNSELECT_CARD) return p.can_finish?null:0;
  assert.ok([M.SELECT_SUM,M.SELECT_CARD,M.SELECT_TRIBUTE].includes(p.type),request.nativeKind);
  const picks=p.selects.map((ref,i)=>({code:ref.code,uid:request.candidates[i].uid}));
  const chosen=p.type===M.SELECT_SUM?picks.filter(c=>c.code===axe):picks.slice(0,request.minimum);
  const result=chosen.map(c=>c.uid);
  assert.ok(request.validateSelection(result),request.nativeKind);
  return result;
}

export async function play(inputs,core,circuit,campaign,plan,mode,saved=null,observe=null) {
  const {resources,coreModule}=inputs;
  const {OcgMessageType:M}=coreModule;
  const [deck,type,target,cards,shuffleSeed]=plan;
  const {stat}=techniques[deck];
  const entry=cityEntry(campaign.id);
  const {player,opponent}=playableDecks(campaign.id);
  const tracker=createCampaignDuelTracker(campaign.resultId);
  const history=saved?replayHistory(tracker,500):null;
  const messages=[],results=[],confirmed=[];
  let checkpoint,cancellations=0;
  assert.ok(canPlay(circuit,entry,campaign));
  const game=new NativeDuelGame({
    onReplayBatch:history?.observe,
    onDuelStarted(){ history?.publish(()=>{},{handle(){}},game.playerController); },
    onCheckpoint(record){checkpoint=record;},
    onStateChange:tracker.observeState,
    onAnimation(event) {
      tracker.recordAnimation(event);
      if (event.type==='summon' && event.target==='player' && event.summonType===type) {
        assert.ok(event.nativeSummonConfirmed);
        confirmed.push(Number(event.card.id));
      }
    },
    onGameOver(winner,result){
      const facts=tracker.snapshot(game);
      results.push({winner,reason:result.reason,facts,summary:settle(circuit,campaign,winner,facts)});
    },
    onDecision:request=>answer(game,request,M,mode==='cancel'?()=>cancellations++:null)
  },{
    rulesMode:'strict',nativeResources:resources,aiDifficulty:entry.aiDifficulty,aiDelay:0,
    seed:[7n,184n,934n,71n],initialShuffleRandomUint32:openingWords(player.mainDeck,cards,shuffleSeed),
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.startDuel(player.mainDeck,opponent.mainDeck,player.extraDeck,opponent.extraDeck,
      {startingPlayer:entry.firstPlayerId,replay:saved?.record}),game.nativeError);
    assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
    assert.equal(game.engine,'ocgcore-wasm');
    if (!saved) {
      assert.deepEqual(game.playerHand.map(c=>c.id),cards.slice(0,entry.firstPlayerId==='player'?5:6));
      assert.equal(game.playerLP,8000);
      assert.equal(game.opponentLP,8000);
      await opening(game,type,target);
    }
    const before=tracker.snapshot(game);
    const count=Number(mode!=='cancel');
    assert.equal(before[stat],count);
    assert.deepEqual(confirmed,saved || !count?[]:[target]);
    assert.equal(cancellations,Number(mode==='cancel'));
    assert.equal(results.length,0);
    if(mode==='combat')assert.ok(await game.changePhase('battle'),game.nativeError);
    const field=game.runtime.queryField();
    const text=encodeDuelSave({record:checkpoint,turn:game.turnCount,mode:'strict',deck:'kaiba',
      difficulty:entry.aiDifficulty,match:null,clock:null,savedAt:2,startedAt:1,campaign});
    observe?.(game,messages,'checkpoint');
    if(mode==='combat'){
      const legal=game.getAvailableActions().attackCardUids;
      const source=game.getMonsterEntries('player').find(e=>legal.includes(e.card.uid));
      assert.ok(source);
      const fence=messages.length;
      assert.ok(await game.executeAttack(source,game.getMonsterEntries('opponent')[0]??null),game.nativeError);
      const impact=messages.slice(fence).some(m=>m.type===M.BATTLE);
      return {text,impact};
    }
    if(mode==='suspend')return {before,field,text};
    const concede=mode==='surrender';
    if (concede) assert.ok(game.endGame('opponent','surrender'));
    else await battle(game,mode==='loss');
    assert.equal(results.length,1);
    const {winner,reason,facts,summary}=results[0];
    assert.equal(facts[stat],count);
    assert.ok(summary);
    assert.equal(winner,mode==='loss'||concede?'opponent':'player');
    assert.equal(reason,concede?'surrender':'lp_zero');
    if (!concede) assert.equal(game[winner==='player'?'opponentLP':'playerLP'],0);
    // The core can repeat the terminal packet in a battle. The production
    // callback, the actual award and the history entry must all occur once.
    const wins=messages.filter(m=>m.type===M.WIN);
    assert.equal(wins.length>0,!concede);
    assert.ok(wins.every(m=>m.player===game.controllerForSide(winner) && m.reason===1),JSON.stringify(wins));
    assert.equal(messages.filter(m=>m.type===M.RETRY).length,0);
    assert.deepEqual(game.runtime.errors,[]);
    assert.equal(game.nativeError,null);
    assert.equal(settle(circuit,campaign,winner,facts),null);
    observe?.(game,messages,'result');
    return {before,field,text,winner,reason,facts,summary,steps:game._record.steps,trace:game._record.trace};
  } finally { game.dispose(); }
}

// None of the club opponents plays a summon-negating Trap. This separate
// strict control uses a copy of the opponent list with one Celtic Guardian
// replaced by Black Horn of Heaven. No altered list enters a campaign save.
async function negationControl({resources,coreModule},core,prior,campaign,plan) {
  const [deck,type,target,cards]=plan;
  const {player,opponent}=playableDecks(campaign.id);
  const {OcgMessageType:M}=coreModule;
  const counter=50323155;
  const opposing=opponent.mainDeck.slice();
  const index=opposing.findIndex(c=>Number(c.id)===celtic);
  assert.notEqual(index,-1);
  opposing[index]=createNativeTcgCardTemplate(resources,counter);
  const left=openingWords(player.mainDeck,cards);
  const right=openingWords(opposing,[counter,64428736,celtic,41392891,32452818,32452818],1234);
  let word=0;
  const messages=[],outcomes=[];
  const tracker=createCampaignDuelTracker(campaign.resultId);
  const game=new NativeDuelGame({
    onAnimation:tracker.recordAnimation,
    onStateChange:tracker.observeState,
    onDecision:request=>answer(game,request,M),
    onGameOver:winner=>outcomes.push(winner)
  },{
    rulesMode:'strict',nativeResources:resources,aiDifficulty:'hard',aiDelay:0,
    seed:[7n,184n,934n,71n],initialShuffleRandomUint32:()=>word++<39?left():right(),
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.startDuel(player.mainDeck,opposing,player.extraDeck,opponent.extraDeck,
      {startingPlayer:'player'}),game.nativeError);
    await opening(game,type,target);
    const attempt=messages.findIndex(m=>m.type===M.SPSUMMONING && m.code===target);
    assert.ok(attempt>=0);
    assert.ok(messages.slice(attempt).some(m=>m.type===M.CHAINING && m.code===counter));
    assert.ok(!messages.slice(attempt).some(m=>m.type===M.SPSUMMONED));
    assert.equal(game.playerGraveyard.find(c=>c.id===target)?.wasProperlySpecialSummoned,false);
    assert.ok(game.opponentGraveyard.some(c=>c.id===counter));
    await battle(game);
    assert.deepEqual(outcomes,['player']);
    assert.equal(game.opponentLP,0);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    const facts=tracker.snapshot(game);
    assert.equal(facts[techniques[deck].stat],0);
    // Pass the observed facts to the award predicate on a throwaway copy.
    const check=readCircuit(prior);
    const previous=check.finish;
    assert.ok(settle(check,campaign,game.winner,facts));
    assert.equal(check.history.at(-1).signature,undefined);
    assert.equal(check.finish,previous);
    assert.ok(!hasFinish(check,deck));
    return {type,target,counter,winner:game.winner,turns:game.turnCount,awarded:hasFinish(check,deck)};
  } finally { game.dispose(); }
}

export async function auditStarSignatures() {
  const inputs=await loadNativeAuditInputs();
  const {resources,coreModule,initializer}=inputs;
  const core=await coreModule.default({...initializer,sync:true});
  const options={native:true,format:'TCG',...createTcgFormatPolicy(resources),
    isSupportedCard:(card,section)=>isSupportedNativeCatalogueCard(resources,card,section)};
  let state=freshCircuit();
  const venue=cityEntry('city-8-tribute-investment').venue;
  state.discoveries=[venue.site.id];
  state.spot=gate(venue);
  state.intro=true;
  const rows=[],separateNegationControls=[];
  assert.equal(venueDecks(state,venue).length,3);
  for(const plan of plans) {
    const [deck,type,target]=plan;
    const {finish,stat}=techniques[deck];
    state.deck=deck;
    const id='city-8-'+deck;
    const campaign={id,stake:0,round:state.history.length,resultId:'signature-'+deck,revision:circuitRevision(state)};
    assert.ok(!hasFinish(state,deck));
    const prior=encodeCircuit(state);
    if (['synchro','xyz','link'].includes(type)) {
      separateNegationControls.push(await negationControl(inputs,core,prior,campaign,plan));
    }
    const suspended=await play(inputs,core,state,campaign,plan,'suspend');
    assert.equal(encodeCircuit(state),prior);
    const bundle=readTransfer(encodeTransfer(suspended.text,{circuit:state}));
    assert.equal(bundle.kind,'city');
    assert.deepEqual(bundle.saved.campaign,campaign);
    assert.equal(resolveDuelSave(bundle.saved,null,null,bundle.circuit).mission,cityEntry(id));
    await verifyTransfer(bundle,resources,options);
    assert.equal(encodeCircuit(bundle.circuit),prior);
    // Compare the entire winning response stream against uninterrupted
    // play. Only the resumed branch advances the shared six-round ledger.
    const reference=readCircuit(prior);
    const uninterrupted=await play(inputs,core,reference,campaign,plan,'win');
    const won=await play(inputs,core,bundle.circuit,bundle.saved.campaign,plan,'win',bundle.saved);
    assert.deepEqual(won,uninterrupted);
    assert.deepEqual(won.before,suspended.before);
    assert.deepEqual(won.field,suspended.field);
    assert.equal(encodeCircuit(reference),encodeCircuit(bundle.circuit));
    assert.ok(won.summary.includes(finish));
    const saved=encodeCircuit(bundle.circuit);
    assert.throws(()=>resolveDuelSave(bundle.saved,null,null,bundle.circuit));
    state=readCircuit(saved);
    assert.ok(state);
    assert.equal(state.finish,deck);
    assert.ok(hasFinish(state,deck));
    assert.equal(state.history.at(-1).signature,1);
    assert.equal(state.history.at(-1).finish,deck);
    assert.equal(state.history.length,rows.length+1);
    assert.equal(venueDecks(state,venue).length,6);
    assert.equal(state.stars,2);
    const controls=[];
    const modes=['surrender'];
    if (type==='link') modes.push('loss');
    if (['tribute','synchro','xyz','link'].includes(type)) modes.push('cancel');
    for (const mode of modes) {
      const negative=readCircuit(prior);
      const previous=negative.finish;
      const result=await play(inputs,core,negative,campaign,plan,mode,mode==='cancel'?null:bundle.saved);
      assert.ok(!hasFinish(negative,deck));
      assert.equal(negative.history.at(-1).signature,undefined);
      assert.equal(readCircuit(encodeCircuit(negative)).finish,previous);
      assert.equal(negative.history.length,rows.length+1);
      assert.equal(negative.stars,2);
      assert.ok(!result.summary.includes(finish));
      controls.push({mode,winner:result.winner,reason:result.reason,
        signature:result.facts[stat],turns:result.facts.turnCount,awarded:hasFinish(negative,deck)});
    }
    rows.push({id,type,target,finish,turns:won.facts.turnCount,playerLP:won.facts.playerLP,
      signature:won.facts[stat],steps:won.steps.length,suspendedAt:won.before.turnCount,controls});
  }
  assert.deepEqual(state.history.map(r=>r.finish),allLoadouts.map(([deck])=>deck));
  assert.deepEqual(ceremonyArchive(state).map(film=>film.finish),state.history.map(r=>r.finish).reverse());
  return {venue:venue.title,stars:state.stars,history:state.history,rows,separateNegationControls};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await auditStarSignatures(),null,2));
}
