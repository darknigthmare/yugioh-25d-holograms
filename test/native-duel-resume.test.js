import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardSequenceRequest } from '../src/ui/BoardSequenceEditor.js';
import { NATIVE_DECISION_PROMPT_KINDS, translateNativePrompt, resolveNativeDuelPrompt } from '../src/core/native/NativeDuelDecisions.js';
import { createChainCheckpointTracker, chainTransition, sameChainTransition, decisionCheckpoint, validDecisionCheckpoint, matchesDecision } from '../src/core/native/NativeDecisionCheckpoint.js';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { decodeReplay, encodeReplay } from '../src/core/native/NativeDuelReplay.js';
import { resumeMatchLabel, resumeCheckpointLabel, encodeDuelSave, readDuelSave, resolveDuelSave, replayHistory, restoredSelection, partialSelection } from '../src/ui/DuelResume.js';
import { duelThreeSave } from '../scripts/match-duel3-fixture.mjs';
import { MatchController } from '../src/ui/MatchController.js';
import { TCGMatchClock } from '../src/ui/TCGMatchClock.js';
import { createCampaignDuelTracker } from '../src/content/CampaignDuelTracker.js';
import { SOLO_MISSIONS, buildMissionDecks, createCampaignProgress, recordMissionResult } from '../src/content/SoloCampaign.js';

const resources = await loadNativeCardResources({ fetch: async path =>
  new Response(readFileSync(new URL('../public' + path, import.meta.url))) });
const options = { resolveCard: code => createNativeTcgCardTemplate(resources, code) };
function scenario(mode = 'strict', startingPlayer = 'player') {
  const match = MatchController.deserialize(duelThreeSave().controller, { engineOptions: options });
  match.chooseFirstPlayer('opponent', startingPlayer);
  const { decks } = match.prepareNextDuel().launch;
  const args = [decks.player.mainDeck, decks.opponent.mainDeck, decks.player.extraDeck, decks.opponent.extraDeck];
  const events = [], saves = [];
  const game = new NativeDuelGame({
    onAnimation(event) { events.push(event.type); },
    onCheckpoint(record) { saves.push(structuredClone(record)); },
    onDecision(request) { return request.choices?.[0]?.value; },
    onGameOver() { events.push('end'); }
  }, { nativeResources: resources, rulesMode: mode, aiDelay: 0,
    seed: [1n, 1234n, 18446744073709551615n, 4n], initialShuffleRandomUint32: () => 0 });
  const snapshot = () => ({
    field: game.runtime.queryField(), turn: game.turnCount, phase: game.currentPhase,
    cards: [...game._cardsByRef].map(([key, card]) =>
      [key, card.id, card.currentAtk, card.currentDef, card.position, card.isSetFaceDown]),
    prompt: game.runtime.pendingPrompt, summons: game.normalSummonedThisTurn
  });
  const save = () => encodeDuelSave({ record: saves.at(-1), turn: game.turnCount, mode, deck: 'custom',
    difficulty: 'normal', match: mode === 'strict' ? match.serializeCheckpoint() : null,
    clock: mode === 'strict' ? new TCGMatchClock().serialize() : null, savedAt: Date.now(), startedAt: Date.now() });
  return { game, args, match, snapshot, save, saves, events };
}

for (const mode of ['native', 'strict']) for (const startingPlayer of ['player', 'opponent']) {
  test(`replay ${mode} with ${startingPlayer} opening restores the same core, then plays beyond the checkpoint`, async t => {
    const source = scenario(mode, startingPlayer), next = scenario(mode, startingPlayer);
    t.after(() => { source.game.dispose(); next.game.dispose(); });
    assert.ok(await source.game.startDuel(...source.args, { startingPlayer }), source.game.nativeError);
    const game = source.game;
    const available = game.getAvailableActions('player');
    const card = available.normalSetCardUids[0];
    assert.ok(card);
    assert.ok(await game.setMonsterFaceDown(card, 2), game.nativeError);
    if (game.getAvailableActions('player').canShuffleHand) assert.ok(await game.shuffleHand());
    assert.ok(await game.changePhase('end'), game.nativeError);
    const snapshot = source.snapshot();
    const text = source.save();
    const save = readDuelSave(text);
    const record = save.record;
    assert.ok(record.steps.length > 3);
    assert.deepEqual(record.seed, [1n, 1234n, 18446744073709551615n, 4n]);
    assert.ok(!text.includes(game.playerHand[0].name));
    const session = resolveDuelSave(save, options);
    const decks = session.launch?.decks || session.decks;
    assert.deepEqual(decks.player.mainDeck.map(card => card.id), source.args[0].map(card => card.id));
    if (mode === 'strict') assert.deepEqual(session.controller.getViewModel(), source.match.getViewModel());
    const restoredArgs = [decks.player.mainDeck, decks.opponent.mainDeck, decks.player.extraDeck, decks.opponent.extraDeck];
    next.game.options.initialShuffleRandomUint32 = () => assert.fail('restoration must not reshuffle');
    next.game.options.seed = [9n,8n,7n,6n];
    assert.ok(await next.game.startDuel(...restoredArgs, { startingPlayer: record.startingPlayer, replay: record }), next.game.nativeError);
    assert.deepEqual(next.snapshot(), snapshot);
    assert.deepEqual(next.events, []);
    assert.deepEqual(next.saves, [record]);
    assert.ok(await next.game.changePhase('battle'), next.game.nativeError);
    assert.ok(await game.changePhase('battle'), game.nativeError);
    assert.deepEqual(next.snapshot(), source.snapshot());
    assert.deepEqual(next.saves.at(-1), source.saves.at(-1));
    t.diagnostic(`${record.steps.length} responses, turn ${save.turn}, ${Buffer.byteLength(text)} UTF-8 bytes`);
  });
}

test('the suspended Match menu uses only public score numbers, including after a drawn Duel', () => {
  const match = MatchController.deserialize(duelThreeSave().controller, { engineOptions: options });
  assert.equal(resumeMatchLabel(match.serializeCheckpoint()), 'Match TCG');
  match.prepareNextDuel();
  assert.equal(resumeMatchLabel(match.serializeCheckpoint()), 'Match TCG · Duel 3 · Vous 1-1 IA');
  match.recordDuelResult('draw');
  match.recordRandomMethodWinner('opponent');
  match.chooseFirstPlayer('opponent', 'opponent');
  match.prepareNextDuel();
  const payload = JSON.parse(match.serialize());
  payload.controller.playerLabels.opponent = 'NE PAS MONTRER';
  payload.engine.state.activeDecks.opponent.mainDeck[0].name = 'NE PAS MONTRER';
  assert.equal(resumeMatchLabel(JSON.stringify(payload)), 'Match TCG · Duel 4 · Vous 1-1 IA');
  for (const patch of [{ gameNumber: 'NE PAS MONTRER' }, { scores: { player: 1, opponent: 'NE PAS MONTRER' } },
    { scores: { player: 1, opponent: 999 } }, { games: [] }]) {
    const raw = structuredClone(payload);
    Object.assign(raw.engine.state, patch);
    assert.equal(resumeMatchLabel(JSON.stringify(raw)), 'Match TCG');
  }
});

test('a suspended native Match requires both sided lists in the replay before touching the board', async t => {
  const source = scenario('strict', 'opponent');
  t.after(() => source.game.dispose());
  assert.ok(await source.game.startDuel(...source.args, { startingPlayer: 'opponent' }));
  const saved = readDuelSave(source.save());
  const { launch } = resolveDuelSave(saved, options);
  for (const [i, seat] of ['player', 'opponent'].entries()) {
    for (const [zone, sideIndex] of [['main', 0], ['extra', 1], ['shuffled', 0]]) {
      const { record } = structuredClone(saved);
      const substitute = Number(launch.decks[seat].sideDeck[sideIndex].id);
      const index = record[zone][i].findIndex(code => code !== substitute);
      assert.ok(index >= 0);
      record[zone][i][index] = substitute;
      const altered = readDuelSave(encodeDuelSave({ ...saved, record }));
      assert.throws(() => resolveDuelSave(altered, options), /Sauvegarde/, seat + ' ' + zone);
    }
  }
  assert.equal(resolveDuelSave(saved, options).controller.getScoreboard().label, 'MATCH · DUEL 3\nVous 1-1 IA');
});

test('bad checksum, version, card, action, step, prompt and shuffle never authorize an altered Duel', async t => {
  const source = scenario();
  t.after(() => source.game.dispose());
  assert.ok(await source.game.startDuel(...source.args));
  assert.ok(await source.game.setMonsterFaceDown(source.game.getAvailableActions().normalSetCardUids[0], 1));
  const text = source.save();
  assert.throws(() => readDuelSave(text + ' '));
  assert.throws(() => readDuelSave('x'.repeat(540000)));
  const save = readDuelSave(text);
  assert.throws(() => resolveDuelSave({ ...save, clock: null }, options));
  assert.throws(() => resolveDuelSave({ ...save, record: { ...save.record, startingPlayer: 'opponent' } }, options));
  assert.throws(() => readDuelSave(encodeDuelSave({ ...save, mode: 'sandbox' })));
  assert.deepEqual(decodeReplay(encodeReplay({ races: [0x100000000n, 4] })), { races: [0x100000000n, 4] });
  for (const modify of [
    r => { r.revision = 'old'; }, r => { r.shuffled[0][0] = 0; }, r => { r.seed[0] = -1n; },
    r => { r.steps[0][1].action = 9999; }, r => { r.steps[0][0]++; }, r => { r.trace++; },
    r => { r.steps.pop(); }, r => { r.main[0][0] = 0; }
  ]) {
    const record = structuredClone(save.record);
    modify(record);
    const { game, args, saves, events } = scenario();
    try {
      assert.equal(await game.startDuel(...args, { replay: record }), false);
      assert.equal(saves.length, 0);
      assert.equal(events.length, 0);
      assert.ok(game.nativeError);
    } finally { game.dispose(); }
  }
});

test('an unfinished place selection is offered again without repeating a summon or choosing for the player', async t => {
  const source = scenario('native'), next = scenario('native');
  t.after(() => { source.game.dispose(); next.game.dispose(); });
  assert.ok(await source.game.startDuel(...source.args));
  let ask, reply;
  const pending = new Promise(resolve => { ask = resolve; });
  source.game.callbacks.onDecision = request => new Promise(resolve => { reply = resolve; ask(request); });
  const action = source.game.getAvailableActions().nativeActions.find(item => item.kind === 'SELECT_MONSTER_SET');
  const handling = source.game.activateNativeAction(action.id);
  const original = await pending;
  assert.equal(original.nativeKind, 'SELECT_PLACE');
  const record = readDuelSave(source.save()).record;
  assert.equal(record.steps.length, 1);
  assert.equal(record.pending,18);
  assert.equal(resumeCheckpointLabel({record}), 'Choix en attente · zone');
  assert.deepEqual(record, source.game.pendingSelectionRecord);
  let asked = 0;
  next.game.callbacks.onDecision = request => {
    asked++;
    assert.equal(request.nativeKind, original.nativeKind);
    assert.deepEqual(request.candidates, original.candidates);
    return ['1'];
  };
  assert.ok(await next.game.startDuel(...next.args, { replay: record }));
  assert.equal(asked, 1);
  reply(['1']);
  assert.ok(await handling);
  assert.deepEqual(next.snapshot(), source.snapshot());
  assert.deepEqual(next.saves.at(-1), source.saves.at(-1));
});

test('all campaign missions resume with the original objective counters, public journal and one result id', async t => {
  let progress = createCampaignProgress();
  for (const mission of SOLO_MISSIONS) {
    const { player, opponent } = buildMissionDecks(mission.id);
    const args = [player.mainDeck, opponent.mainDeck, player.extraDeck, opponent.extraDeck];
    const startingPlayer = mission.firstPlayerId;
    const resultId = 'result-' + mission.id;
    const tracker = createCampaignDuelTracker(resultId);
    const settings = { nativeResources: resources, rulesMode: 'strict', aiDelay: 0, aiDifficulty: mission.aiDifficulty,
      seed: [1n, 1234n, 345n, 987n], initialShuffleRandomUint32: () => 0 };
    const journal = [], rebuilt = [];
    let record;
    const game = new NativeDuelGame({
      onCheckpoint(snapshot) { record = structuredClone(snapshot); },
      onStateChange(state) { tracker.observeState(state); },
      onAnimation(event) { tracker.recordAnimation(event); },
      onLog(message, type) { journal.push([message, type]); },
      onDecision(request) { return request.choices?.[0]?.value; }
    }, settings);
    let next;
    try {
      assert.ok(await game.startDuel(...args, { startingPlayer }), game.nativeError);
      if (game.getAvailableActions().canShuffleHand) assert.ok(await game.shuffleHand());
      const uid = game.getAvailableActions('player').normalSummonCardUids[0];
      if (uid) assert.ok(await game.summonMonster(uid, 1), game.nativeError);
      assert.ok(record.steps.length > 0);
      const campaign = { id: mission.id, resultId };
      const raw = encodeDuelSave({ record, turn: game.turnCount, mode: 'strict', deck: 'kaiba',
        difficulty: mission.aiDifficulty, match: null, clock: null, savedAt: Date.now(), startedAt: Date.now(), campaign });
      assert.doesNotMatch(raw, /normalSummons|achievement|journal|Le duel commence/);
      const save = readDuelSave(raw);
      assert.throws(() => readDuelSave(encodeDuelSave({ ...save, mode: 'native' })));
      assert.throws(() => readDuelSave(encodeDuelSave({ ...save, campaign: { ...campaign, resultId: '//' } })));
      assert.throws(() => readDuelSave(encodeDuelSave({ ...save, campaign: { ...campaign, id: 'unknown' } })));
      if (mission.unlocksAfter) assert.throws(() => resolveDuelSave(save, options, createCampaignProgress()));
      assert.equal(resolveDuelSave(save, options, progress).mission, mission);
      const resumed = createCampaignDuelTracker(save.campaign.resultId);
      const history = replayHistory(resumed, 180);
      next = new NativeDuelGame({
        onReplayBatch: history.observe,
        onDuelStarted() { history.publish((...entry) => rebuilt.push(entry), { handle() {} }, next.playerController); },
        onDecision: game.callbacks.onDecision,
        onAnimation() { assert.fail('animation repeated'); }
      }, settings);
      assert.ok(await next.startDuel(...args, { startingPlayer, replay: save.record }), next.nativeError);
      assert.deepEqual(next.runtime.queryField(), game.runtime.queryField());
      assert.deepEqual(rebuilt, journal);
      const facts = resumed.snapshot(next);
      assert.deepEqual(facts, tracker.snapshot(game));
      if (uid) assert.equal(facts.normalSummons, 1);
      const result = recordMissionResult(progress, mission.id, 'player', facts);
      assert.ok(result.accepted);
      progress = result.progress;
      assert.throws(() => resolveDuelSave(save, options, progress));
      assert.ok(recordMissionResult(progress, mission.id, 'player', facts).duplicate);
      t.diagnostic(mission.id + ' ' + record.steps.length + ' responses, ' + rebuilt.length + ' logs, ' + Buffer.byteLength(raw) + ' bytes');
    } finally { game.dispose(); next?.dispose(); }
  }
});

for (const [type, nativeKind] of [[15, 'SELECT_CARD'], [23, 'SELECT_SUM'], [20, 'SELECT_TRIBUTE']]) {
  test(nativeKind + ' partial picks are prompt-bound, private and never auto-submit', () => {
    const record = { trace: 123 };
    const selects = [70781052, 89631139, 83011277].map((code, sequence) => ({
      code, sequence, controller: 0, location: type === 20 ? 4 : 2, position: 1, release_param: 1, amount: [6, 8, 4][sequence]
    }));
    const { request } = translateNativePrompt({ type, player: 0, min: 2, max: 2, selects, select_max: false, amount: 10 });
    assert.equal(request.nativeKind, nativeKind);
    const saved = partialSelection(record, request, ['2']);
    assert.deepEqual(saved, { kind: nativeKind, trace: 123, values: ['2'] });
    const restored = restoredSelection(record, request, saved);
    assert.deepEqual(restored, ['2']);
    assert.equal(request.validateSelection(restored), false);
    assert.equal(request.validateSelection([...restored, '0']), true);
    if (type === 23) assert.equal(partialSelection(record, request, ['1']), null);
    assert.deepEqual(restoredSelection({ trace: 124 }, request, saved), []);
    assert.deepEqual(restoredSelection(record, { ...request, side: 'opponent' }, saved), []);
    assert.deepEqual(restoredSelection(record, { ...request, nativeKind: 'SELECT_CHAIN' }, saved), []);
    for (const values of [[], ['2','2'], ['0','2','1'], ['00'], ['private'], ['3'], [0], null]) {
      assert.equal(partialSelection(record, request, values), null);
      assert.deepEqual(restoredSelection(record, request, { ...saved, values }), []);
    }
  });
}

test('replay journal is bounded, ignores private inspections and rehydrates only the latest chain and locks', () => {
  const events = [], board = [], published = [];
  const history = replayHistory({ observeState() {}, recordAnimation(e) { events.push(e.type); } }, 2);
  history.observe({}, [{
    events: [{ type: 'inspect' }, { type: 'target', private: true }, { type: 'field-disabled', fieldMask: 1 },
      { type: 'chain-pop', linkNumber: 1 }, { type: 'chain-end' }],
    logs: [{ message: 'A' }, { message: 'B' }]
  }, {
    events: [{ type: 'field-disabled', fieldMask: 2 }, { type: 'chain-pop', linkNumber: 1 }, { type: 'chain-negated' }],
    logs: [{ message: 'C' }]
  }]);
  assert.ok(!events.includes('inspect') && !events.includes('target'));
  assert.deepEqual(published, []);
  const publish = () => history.publish(message => published.push(message), {
    handle(event, controller) { assert.equal(controller, 1); board.push(event); }
  }, 1);
  publish();
  publish();
  assert.deepEqual(published, ['B','C']);
  assert.deepEqual(board, [{ type: 'field-disabled', fieldMask: 2 }, { type: 'chain-pop', linkNumber: 1 }, { type: 'chain-negated' }]);
});

for (const [type, nativeKind] of [[18,'SELECT_PLACE'],[24,'SELECT_DISFIELD']]) {
  test(nativeKind + ' drafts preserve both sides, ordered indices and explicit confirmation', () => {
    for (const player of [0,1]) {
      const record = {trace:145};
      const {request,toResponse} = translateNativePrompt({type,player,count:2,field_mask:0xffeffffc},{side:'player'});
      assert.equal(request.nativeKind,nativeKind);
      const draft = partialSelection(record,request,['2']);
      assert.deepEqual(draft,{trace:145,kind:nativeKind,values:['2']});
      const restored = restoredSelection(record,request,draft);
      assert.deepEqual(restored,['2']);
      assert.equal(toResponse(restored),null);
      const completed = partialSelection(record,request,[...restored,'1']);
      assert.deepEqual(toResponse(restoredSelection(record,request,completed)).places,
        [{player:1-player,location:4,sequence:4},{player,location:4,sequence:1}]);
      assert.deepEqual(restoredSelection({trace:146},request,draft),[]);
      assert.deepEqual(restoredSelection(record,{...request,side:'opponent'},draft),[]);
      for (const values of [['1','1'],['0','1','2'],['3'],['01'],['player'],[0],null]) {
        assert.deepEqual(restoredSelection(record,request,{...draft,values}),[]);
      }
    }
  });
}

for (const [type,kind] of [[21,'SORT_CHAIN'],[25,'SORT_CARD'],[22,'SELECT_COUNTER']]) {
  test(kind + ' revalidates draft only, then confirms a single native reply in the original domain',async()=>{
    const record = {trace:120};
    const cards = [0,1,2].map(sequence=>({code:89631139,location:4,sequence,controller:0,position:1,count:2}));
    const prompt = {type, player:0, cards, counter_type:1,count:3};
    const draft = type === 22 ? [1,0,1] : [2,0];
    const complete = type === 22 ? [1,1,1] : [2,0,1];
    let calls=0;
    const response = await resolveNativeDuelPrompt({prompt,side:'player',onDecision(raw) {
      calls++;
      const request=boardSequenceRequest(raw);
      const saved = partialSelection(record,request,draft);
      assert.deepEqual(saved,{trace:120,kind,values:draft});
      assert.deepEqual(restoredSelection(record,request,saved),draft);
      assert.deepEqual(restoredSelection(record,request,{...saved,trace:121}),[]);
      assert.deepEqual(restoredSelection(record,{...request,side:'opponent'},saved),[]);
      assert.deepEqual(restoredSelection(record,request,{...saved,kind:'SELECT_CHAIN'}),[]);
      const bad = type===22 ? [[0,0,0],[1,1],[1,1,2],[0,0,3],[-1,0,1],['1',0,1]]
        : [[2,2],[3,0],[-1,0],['0',1],[0.2,0],[0,1,2,3]];
      for(const values of bad) assert.deepEqual(restoredSelection(record,request,{...saved,values}),[]);
      const ready=partialSelection(record,request,complete);
      assert.notEqual(ready.values,complete);
      assert.deepEqual(restoredSelection(record,request,ready),complete);
      return complete;
    }});
    assert.equal(calls,1);
    assert.deepEqual(response,type===22 ? {type:13,counters:complete} : {type:15,order:[1,2,0]});
  });
}

test('a confirmed zone survives an interruption before advance, without replaying the question',async t=>{
  const source=scenario('native'), next=scenario('native');
  t.after(()=>{source.game.dispose();next.game.dispose();});
  assert.ok(await source.game.startDuel(...source.args));
  source.game.callbacks.onDecision = request=>{
    assert.equal(request.nativeKind,'SELECT_PLACE');
    return ['1'];
  };
  const action=source.game.getAvailableActions().nativeActions.find(item=>item.kind==='SELECT_MONSTER_SET');
  assert.ok(await source.game.activateNativeAction(action.id));
  const confirmed=source.saves.find(record=>record.confirmed===18);
  assert.ok(confirmed);
  assert.equal(confirmed.steps.length,2);
  assert.equal(confirmed.trace,confirmed.steps.at(-1)[0]);
  const saved=readDuelSave(source.save());
  const text=encodeDuelSave({...saved,record:confirmed});
  next.game.callbacks.onDecision=()=>assert.fail('confirmed choice repeated');
  assert.ok(await next.game.startDuel(...next.args,{replay:readDuelSave(text).record}),next.game.nativeError);
  assert.deepEqual(next.snapshot(),source.snapshot());
  assert.deepEqual(next.saves.at(-1),source.saves.at(-1));
  assert.throws(()=>readDuelSave(encodeDuelSave({...saved,record:confirmed,selection:{values:['1']}})));
  assert.throws(()=>readDuelSave(encodeDuelSave({...saved,record:{...confirmed,priority:1}})));
  const {decision, ...legacy}=confirmed;
  assert.equal(resumeCheckpointLabel({record:legacy}),'Choix confirmé');
  const older=scenario('native');
  t.after(()=>older.game.dispose());
  older.game.callbacks.onDecision=()=>assert.fail('legacy answer repeated');
  assert.ok(await older.game.startDuel(...older.args,{replay:legacy}),older.game.nativeError);
  assert.deepEqual(older.snapshot(),source.snapshot());
  for(const patch of [{confirmed:15},{trace:confirmed.trace+1},{confirmed:null},{priority:1,confirmed:undefined},
    {decision:{...decision,link:2}}, {decision:{...decision,side:'opponent',link:1}}]) {
    const bad=scenario('native');
    try{
      assert.equal(await bad.game.startDuel(...bad.args,{replay:{...confirmed,...patch}}),false);
      assert.equal(bad.saves.length,0);
      assert.equal(bad.events.length,0);
    } finally { bad.game.dispose(); }
  }
});

test('all supported decision kinds have distinct pending and confirmed boundaries', () => {
  const links=[{},{},{}];
  const chain={links,chainStatus:'building'};
  const kinds=[12,13,14,15,16,18,19,20,21,22,23,24,25,26,132,140,141,142,143];
  assert.equal(kinds.length,NATIVE_DECISION_PROMPT_KINDS.length);
  for(const type of kinds) for (const confirmed of [false,true]) {
    const prompt={type,player:1,selects:[{}]};
    const checkpoint=decisionCheckpoint(prompt,1,chain,null,null,confirmed);
    assert.equal(checkpoint[confirmed?'confirmed':'pending'],type);
    const record={...checkpoint,steps:[[11,{}]],trace:11};
    assert.ok(validDecisionCheckpoint(record));
    assert.ok(matchesDecision(record,checkpoint));
    assert.ok(!matchesDecision(record,decisionCheckpoint(prompt,1,chain,2,null,confirmed)));
    assert.ok(!matchesDecision(record,decisionCheckpoint(prompt,1,chain,null,null,!confirmed)));
    assert.match(resumeCheckpointLabel({record}),/^Maillon 3 · Choix (confirmé|en attente) · .+/);
  }
  for(const type of [10,11,16,99,undefined]) {
    assert.equal(decisionCheckpoint({type,player:1,selects:[]},1,chain,null,null,true),null);
  }
});

test('confirmation metadata is bounded, contextual and contains no opponent hint or choice', () => {
  const chain={links:[{},{}],chainStatus:'building'};
  const p={type:15,player:1};
  const known={player:1,id:501n};
  const checkpoint=decisionCheckpoint(p,1,chain,null,known,true);
  assert.equal(resumeCheckpointLabel({record:checkpoint}),'Maillon 2 · Choix confirmé · défausse');
  const other=decisionCheckpoint(p,0,chain,1,known,true);
  assert.deepEqual(other.decision,{link:1,action:'choice',resolving:true,side:'opponent'});
  assert.equal(resumeCheckpointLabel({record:other}),'Maillon 1 en résolution · Choix confirmé · adversaire');
  assert.equal(decisionCheckpoint(p,0,chain,null,known,false),null);
  assert.equal(decisionCheckpoint(p,0,{links:[],chainStatus:'idle'},null,known,true),null);
  assert.equal(decisionCheckpoint(p,1,chain,null,{player:0,id:501n},true).decision.action,'choice');
  const record={...other,steps:[[8,{}]],trace:8};
  assert.ok(validDecisionCheckpoint(record));
  for (const patch of [{link:0},{link:256},{action:'target'},{code:89631139},{side:'unknown'},{resolving:1}]) {
    assert.equal(validDecisionCheckpoint({...record,decision:{...other.decision,...patch}}),false);
  }
  for (const patch of [{decision:null},{steps:[]},{pending:15},{confirmed:11},{trace:5},{priority:1}]) {
    assert.equal(validDecisionCheckpoint({...record,...patch}),false);
  }
});

test('Chain transitions distinguish successive Chains, negations and intermediate resolution messages', () => {
  const M={CHAINING:70,CHAIN_SOLVING:72,CHAIN_SOLVED:73,CHAIN_END:74,CHAIN_NEGATED:75,CHAIN_DISABLED:76};
  const transitions=[
    [70,1,'start',1], [70,2,null], [72,2,'solving',1], [75,1,'negated',1],
    [73,2,'resolved',1], [72,1,'solving',1], [76,1,'disabled',1],
    [73,1,'resolved',1], [74,0,'end',1], [70,1,'start',2]
  ];
  let serial=0;
  for (const [offset,[type,link,stage,chain]] of transitions.entries()) {
    const point=chainTransition({type,chain_size:link,code:89631139},M,serial,offset);
    if (!stage) { assert.equal(point,null);continue; }
    serial=point.chain;
    assert.deepEqual(point,{chain,link,stage,offset});
    assert.ok(validDecisionCheckpoint({transition:point}));
    assert.ok(sameChainTransition(point,structuredClone(point)));
    for (const patch of [{stage:'unknown'},{offset:offset+1},{link:link+1},{chain:chain+1}]) {
      assert.equal(sameChainTransition(point,{...point,...patch}),false);
    }
    const label=resumeCheckpointLabel({record:{transition:point}});
    assert.ok(label.includes('Chaîne '+chain));
    assert.doesNotMatch(label,/89631139|undefined/);
  }
  assert.equal(serial,2);
  assert.equal(chainTransition({type:M.CHAIN_END},M,0,9),null);
});

test('reject impossible, ambiguous or forged Chain events before publishing the Duel',async t=>{
  const source=scenario('native');
  t.after(()=>source.game.dispose());
  assert.ok(await source.game.startDuel(...source.args));
  const saved=readDuelSave(source.save());
  const point={chain:1,link:1,stage:'start',offset:0};
  const record={...saved.record,transition:point};
  const read=(patch,extra={})=>readDuelSave(encodeDuelSave({...saved,record:{...record,...patch},...extra}));
  for (const patch of [{chain:0},{link:255},{offset:-1},{stage:'end'},{code:89631139},{stage:'unknown'}]) {
    assert.throws(()=>read({transition:{...point,...patch}}));
  }
  for (const patch of [{pending:15},{confirmed:16},{priority:1},{decision:{}}]) {
    assert.throws(()=>read(patch));
  }
  assert.throws(()=>read({},{selection:{values:['1']}}));
  const bad=scenario('native');
  t.after(()=>bad.game.dispose());
  let published=false;
  bad.game.callbacks.onDuelStarted=()=>{published=true;};
  assert.equal(await bad.game.startDuel(...bad.args,{replay:read({}).record}),false);
  assert.equal(published,false);
  assert.equal(bad.saves.length,0);
  assert.equal(bad.events.length,0);
});

test('cost markers survive prompt boundaries, distinguish multiple payments and ignore moves during resolution',()=>{
  const M={CHAINING:70,CHAINED:71,CHAIN_SOLVING:72,CHAIN_END:74,NEW_TURN:40,MOVE:50,PAY_LPCOST:100};
  const mark=createChainCheckpointTracker();
  const move={type:50,reason:128,code:89631139,from:{location:2},to:{location:16}};
  const lp={type:100,player:1,amount:1000};
  assert.equal(mark(move,M,0),null);
  assert.equal(mark(lp,M,0),null);
  assert.equal(mark({type:70,chain_size:1},M,1).stage,'start');
  assert.equal(mark({type:50,reason:64},M,2),null);
  assert.equal(mark({type:100,amount:0},M,3),null);
  assert.equal(mark({type:23},M,4),null);
  const first=mark(move,M,0);
  assert.deepEqual(first,{chain:1,link:1,stage:'payment',offset:0,payments:1});
  assert.equal(resumeCheckpointLabel({record:{transition:first}}),'Chaîne 1 · Maillon 1 · Paiement du coût · étape 1');
  assert.equal(mark({type:15},M,1),null);
  const second=mark({...move,reason:16512},M,0);
  assert.deepEqual(second,{...first,payments:2});
  assert.equal(sameChainTransition(first,second),false);
  const paid=mark({type:71,chain_size:1},M,3);
  assert.deepEqual(paid,{...second,stage:'paid',offset:3});
  assert.equal(mark(move,M,4),null);
  assert.equal(mark({type:70,chain_size:2},M,0),null);
  assert.deepEqual(mark(lp,M,1),{...first,link:2,offset:1});
  assert.equal(mark({type:71,chain_size:2},M,2).payments,1);
  assert.equal(mark({type:72,chain_size:2},M,3).stage,'solving');
  assert.equal(mark(move,M,4),null);
  assert.equal(mark({type:74},M,5).stage,'end');
  assert.equal(mark({type:70,chain_size:1},M,6).chain,2);
  assert.equal(mark({type:71,chain_size:1},M,7),null);
  assert.equal(mark(lp,M,8),null);
});

test('the public payment label never includes cards, LP amounts or the player paying',()=>{
  const point={chain:3,link:1,offset:2,stage:'paid',payments:2};
  assert.ok(validDecisionCheckpoint({transition:point}));
  assert.equal(resumeCheckpointLabel({record:{transition:point}}),'Chaîne 3 · Maillon 1 · Coût payé · activation enregistrée');
  for(const patch of [{stage:'end'},{payments:null},{payments:0},{payments:-1},{payments:1.5},
    {code:89631139},{side:'player'},{amount:1000},{link:0},{link:256}]){
    assert.equal(validDecisionCheckpoint({transition:{...point,...patch}}),false);
  }
  assert.equal(validDecisionCheckpoint({transition:{chain:3,link:1,offset:2,stage:'payment'}}),false);
});

test('the core restores a real LP payment once and rejects a different payment number before publishing',async t=>{
  const team={startingDrawCount:0,drawCountPerTurn:0};
  async function prepare(replay) {
    const run=scenario('native');
    t.after(()=>run.game.dispose());
    assert.ok(await run.game.initDecks(...run.args,{teams:[team,team],replay}),run.game.nativeError);
    run.game.runtime.addCard({code:15259703,controller:0,location:8,sequence:0,position:8});
    return run;
  }
  const source=await prepare();
  assert.ok(await source.game.start());
  assert.ok(await source.game.activateSetSpellTrap(0));
  const paid=source.saves.find(r=>r.transition?.stage==='payment');
  assert.equal(paid.transition.payments,1);
  assert.equal(source.game.playerLP,7000);
  assert.equal(source.events.filter(type=>type==='lp-loss').length,1);
  const resumed=await prepare(paid);
  assert.ok(await resumed.game.start(),resumed.game.nativeError);
  assert.equal(resumed.game.playerLP,7000);
  assert.deepEqual(resumed.snapshot(),source.snapshot());
  assert.equal(resumed.events.includes('lp-loss'),false);
  assert.deepEqual(resumed.saves,source.saves.slice(source.saves.indexOf(paid)+1));
  assert.equal(paid.transition.cost,'lp');
  assert.equal(validDecisionCheckpoint({transition:{...paid.transition,stage:'paid'}}),false);
  for (const patch of [{payments:2},{cost:'banish'},{stage:'paid'},{link:2}]) {
    const changed={...paid,transition:{...paid.transition,...patch}};
    if (patch.stage==='paid') delete changed.transition.cost;
    assert.ok(validDecisionCheckpoint(changed));
    const rejected=await prepare(changed);
    let published=false;
    rejected.game.callbacks.onDuelStarted=()=>{published=true;};
    assert.equal(await rejected.game.start(),false);
    assert.equal(published,false);
    assert.equal(rejected.events.length,0);
    assert.equal(rejected.saves.length,0);
  }
});
