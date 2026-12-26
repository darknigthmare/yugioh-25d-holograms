import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_CARDS, EXTRA_DECK_CARDS } from '../src/cards.js';
import { MatchEngine } from '../src/core/MatchEngine.js';
import { CURRENT_TCG_BANLIST_ID } from '../src/core/tcg/TcgAdvancedFormat.js';
import { MatchController } from '../src/ui/MatchController.js';
import { TCGMatchClock } from '../src/ui/TCGMatchClock.js';

// Official KDE-E tournament policy v2.5, pp. 44 and 50, as archived in
// docs/audits/artifacts/tcg-complete-2026-10-08.
function registration() {
  const normal = STARTER_CARDS.filter(card => card.type === 'Normal Monster');
  const extra = id => EXTRA_DECK_CARDS.find(card => String(card.id) === id);
  return structuredClone({
    mainDeck: normal.slice(0, 20).flatMap(card => [card, card]),
    extraDeck: [extra('44508094')],
    sideDeck: [STARTER_CARDS.find(card => String(card.id) === '2084239'), extra('77637979')]
  });
}

function exchange(deck, section = 'mainDeck') {
  const draft = structuredClone(deck);
  const slot = section === 'mainDeck' ? 0 : 1;
  [draft[section][0], draft.sideDeck[slot]] = [draft.sideDeck[slot], draft[section][0]];
  return draft;
}

function timer() {
  let wall = 10_000_000, monotonic = 0;
  const options = { wallNow: () => wall, monotonicNow: () => monotonic };
  return {
    clock: snapshot => new TCGMatchClock({ ...options, snapshot }),
    advance(ms, real = ms) { wall += real; monotonic += ms; }
  };
}

test('Swiss Side reminder shares the round budget from result through reload, retry and cutoff', () => {
  const t = timer();
  const clock = t.clock();
  assert.equal(clock.sideLabel(), null);
  t.advance(600_000);
  clock.beginSiding();
  assert.equal(clock.sideLabel(), '03:00');
  t.advance(60_000);
  const saved = clock.serialize();
  t.advance(0, 59_999);
  const restored = t.clock(saved);
  restored.beginSiding();
  assert.equal(restored.sideLabel(), '01:01');
  t.advance(60_000);
  assert.equal(restored.sideLabel(), '00:01');
  t.advance(1);
  assert.equal(restored.sideLabel(), '00:00');
  assert.equal(restored.expired, false);
  assert.equal(restored.label(), '37:00');
  const afterExpiry = restored.serialize();
  t.advance(0, -900_000);
  const reopened = t.clock(afterExpiry);
  reopened.beginSiding();
  assert.equal(reopened.sideLabel(), '00:00');
  reopened.endSiding();
  assert.equal(reopened.sideLabel(), null);
  assert.equal('sideEndsAtRemainingMs' in reopened.serialize(), false);
  t.advance(36 * 60_000);
  reopened.beginSiding();
  assert.equal(reopened.sideLabel(), '01:00');
  t.advance(60_000);
  assert.equal(reopened.expired, true);
  assert.equal(reopened.sideLabel(), '00:00');
});

test('older Swiss saves are accepted and a Side deadline cannot grant more than 180 seconds', () => {
  const t = timer();
  const legacy = { version: 1, deadlineEpochMs: 10_600_000 };
  const clock = t.clock(legacy);
  clock.beginSiding();
  assert.equal(clock.sideLabel(), '03:00');
  assert.equal(clock.label(), '10:00');
  for (const sideEndsAtRemainingMs of ['500000', 419_999, NaN, Infinity, -1, 3_000_001]) {
    assert.throws(() => t.clock({ ...legacy, sideEndsAtRemainingMs }), /Side Deck deadline/);
  }
});

test('submillisecond rounding never extends or invalidates an immediate Side save', () => {
  let now = 0;
  const options = { wallNow: () => 1_789_801_000_000, monotonicNow: () => now };
  const clock = new TCGMatchClock(options);
  now = 1.2;
  clock.beginSiding();
  const snapshot = clock.serialize();
  const restored = new TCGMatchClock({ ...options, snapshot });
  assert.ok(restored.remainingMs() <= snapshot.remainingMs);
  assert.equal(restored.sideLabel(), '03:00');
});

test('a missing card is not counted toward a Main, Extra or Side Deck size', () => {
  const engine = new MatchEngine();
  for (const section of ['mainDeck', 'extraDeck', 'sideDeck']) {
    const deck = registration();
    delete deck[section][0];
    const result = engine.validateDeck(deck);
    assert.ok(result.issues.some(issue => issue.code === 'INVALID_CARD' && issue.section === section));
    assert.throws(() => engine.startMatch({ decks: { player: deck } }), /Invalid registered deck/);
    assert.equal(engine.getMatchState().status, 'idle');
  }
});

test('no Side swaps before the first Duel, including idle registration and timed interruptions', () => {
  const engine = new MatchEngine();
  const deck = registration();
  assert.equal(engine.registerDeck('player', deck).valid, true);
  const idle = engine.toJSON();
  engine.startMatch({ tournamentPolicy: 'TCG_EU_SWISS' });
  const first = engine.toJSON();
  const shuffled = structuredClone(first);
  shuffled.state.activeDecks.player.mainDeck.reverse();
  assert.deepEqual(MatchEngine.deserialize(shuffled).toJSON(), shuffled);
  engine.endMatchAtTime();
  const before = engine.serialize();
  for (const payload of [idle, first, engine.toJSON()]) {
    for (const section of ['mainDeck', 'extraDeck']) {
      payload.state.activeDecks.player = exchange(deck, section);
      assert.throws(() => engine.restore(payload), /precede the first Duel/);
      assert.equal(engine.serialize(), before);
    }
  }
});

test('post-Duel swaps survive reload but cannot leak into a rematch via launch options', () => {
  const deck = registration();
  const match = new MatchController();
  match.startMatch({ decks: { player: deck, opponent: deck } });
  match.recordDuelResult('player');
  const sided = exchange(exchange(deck), 'extraDeck');
  match.chooseFirstPlayer('opponent', 'player');
  const launch = match.prepareNextDuel({ player: sided }).launch;
  const restored = MatchController.deserialize(match.serialize());
  assert.deepEqual(restored.getDuelLaunchConfig().decks.player, sided);
  restored.recordDuelResult('player');
  restored.rematch({ ...launch, initialDecisionPlayerId: 'opponent', banlistId: 'TCG_EU_2026_05_18' });
  assert.deepEqual(restored.getDuelLaunchConfig().decks.player, deck);
  assert.equal(restored.getViewModel().banlistId, CURRENT_TCG_BANLIST_ID);
  assert.equal(restored.getViewModel().gameNumber, 1);
});

test('missing history entries and missing chooser records cannot silently advance a saved Match', () => {
  const match = new MatchController();
  match.startMatch();
  match.recordDuelResult('opponent');
  match.chooseFirstPlayer('player', 'opponent');
  match.prepareNextDuel();
  const before = match.serialize();
  const missingDecision = match.toJSON();
  delete missingDecision.controller.duelDecisions[1];
  assert.throws(() => match.restore(missingDecision), /decision/);
  const missingGame = match.toJSON();
  delete missingGame.engine.state.games[0];
  assert.throws(() => match.restore(missingGame), /game entry/);
  assert.equal(match.serialize(), before);
});

// KDE-E v2.5, pp. 29 and 50: only the counts are public at the table.
test('public Side Deck sizes are stable, independent of seating and safe to show during play', () => {
  const match = new MatchController();
  assert.equal(match.getSideDeckCountLabel(), '');
  const player = registration(), opponent = registration();
  player.sideDeck = [];
  match.startMatch({ playerIds: ['opponent', 'player'], decks: { opponent, player } });
  assert.deepEqual(match.engine.getSideDeckSizes(), { opponent: 2, player: 0 });
  match.engine.getSideDeckSizes().opponent = 15;
  match.recordDuelResult('opponent');
  assert.ok(match.stageSideDeck('opponent', exchange(opponent)).valid);
  match.engine.getMatchState = () => assert.fail('HUD should not request private decks');
  assert.equal(match.getSideDeckCountLabel(), 'Side · Vous 0 · IA 2');
});

test('Side review ignores reordering and counts each net difference once, including duplicates', () => {
  const match = new MatchController(), player = registration();
  match.startMatch({ decks: { player } });
  match.recordDuelResult('player');
  const draft = exchange(exchange(player), 'extraDeck');
  // The first two registered Main cards are identical. A move within Main
  // and a rearranged Side must not be reported as additional exchanges.
  draft.mainDeck.reverse();
  draft.sideDeck.reverse();
  assert.ok(match.stageSideDeck('player', draft).valid);
  const review = match.getSideDeckReview('player');
  assert.equal(review.active.count, 2);
  assert.deepEqual(review.active, review.registered);
  assert.equal(review.canRestoreRegistration, false);
  for (const [i, section] of ['mainDeck', 'extraDeck'].entries()) {
    const change = review.active.sections[i];
    assert.equal(change.section, section);
    assert.deepEqual(change.removed.map(c => c.name), [player[section][0].name]);
    assert.deepEqual(change.added.map(c => c.name), [player.sideDeck[i].name]);
  }
  draft.mainDeck.reverse();
  draft.sideDeck.reverse();
  const original = exchange(exchange(draft), 'extraDeck');
  original.mainDeck.reverse();
  original.extraDeck.reverse();
  assert.ok(match.stageSideDeck('player', original).valid);
  assert.deepEqual(match.getSideDeckReview('player').active, { count: 0, sections: [] });
});

test('Duel 3 supports undo or returning to registration, preserving starter, score and opponent swaps', () => {
  const match = new MatchController(), player = registration(), opponent = registration();
  const duel2 = exchange(player);
  match.startMatch({ decks: { player, opponent } });
  match.recordDuelResult('opponent');
  match.chooseFirstPlayer('player', 'opponent');
  assert.ok(match.prepareNextDuel({ player: duel2 }).valid);
  match.recordDuelResult('player');
  match.chooseFirstPlayer('opponent', 'player');
  assert.equal(match.getSideDeckReview('player').active.count, 0);
  assert.ok(match.getSideDeckReview('player').canRestoreRegistration);
  assert.ok(match.stageSideDeck('player', exchange(duel2, 'extraDeck')).valid);
  assert.ok(match.stageSideDeck('opponent', exchange(opponent, 'extraDeck')).valid);
  const restored = MatchController.deserialize(match.serialize());
  const before = restored.getSideDeckReview('player');
  assert.equal(before.active.count, 1);
  assert.equal(before.registered.count, 2);
  assert.ok(before.canRestoreRegistration);
  assert.deepEqual(restored.resetSideDeckDraft('player', 'active'), duel2);
  assert.equal(restored.getSideDeckEditorModel('player').hasStagedChanges, false);
  assert.deepEqual(restored.resetSideDeckDraft('player', 'registered'), player);
  const after = restored.getSideDeckReview('player');
  assert.equal(after.active.count, 1);
  assert.equal(after.registered.count, 0);
  assert.equal(after.canRestoreRegistration, false);
  assert.deepEqual(restored.engine.getActiveDeck('player'), duel2);
  const reloaded = MatchController.deserialize(restored.serialize());
  assert.deepEqual(reloaded.engine.getScore(), { player: 1, opponent: 1 });
  const { launch } = reloaded.prepareNextDuel();
  assert.equal(launch.gameNumber, 3);
  assert.equal(launch.decisionPlayerId, 'opponent');
  assert.equal(launch.firstPlayerId, 'player');
  assert.deepEqual(launch.decks, { player, opponent: exchange(opponent, 'extraDeck') });
});

test('resetting an unavailable Side Deck or an invalid baseline never changes the Match', () => {
  const match = new MatchController(), player = registration();
  match.startMatch({ decks: { player } });
  assert.equal(match.getSideDeckReview('player'), null);
  assert.throws(() => match.resetSideDeckDraft('player', 'active'), /between Duels/);
  match.recordDuelResult('player');
  assert.ok(match.stageSideDeck('player', exchange(player)).valid);
  const before = match.serialize();
  assert.throws(() => match.resetSideDeckDraft('player', 'missing'), /baseline/);
  assert.throws(() => match.resetSideDeckDraft('opponent', 'registered'));
  assert.equal(match.serialize(), before);
});

test('individual Main and Extra changes resume in either direction without changing the other seat or starter', () => {
  const player = registration(), opponent = registration();
  const match = new MatchController();
  match.startMatch({ decks: { player, opponent } });
  match.recordDuelResult('opponent');
  match.chooseFirstPlayer('player', 'opponent');
  const first = exchange(player), second = exchange(first, 'extraDeck');
  const ai = exchange(opponent, 'extraDeck');
  assert.ok(match.stageSideDeck('player', first).valid);
  assert.ok(match.stageSideDeck('opponent', ai).valid);
  assert.ok(match.stageSideDeck('player', second).valid);
  assert.deepEqual(match.stepSideDeck('player', 'undo'), first);
  const mid = MatchController.deserialize(match.serialize());
  const review = () => mid.getSideDeckReview('player');
  assert.equal(review().undo, 1);
  assert.equal(review().redo, 1);
  assert.deepEqual(mid.stepSideDeck('player', 'undo'), player);
  assert.equal(mid.getSideDeckEditorModel('player').hasStagedChanges, false);
  assert.equal(mid.stepSideDeck('player', 'undo'), null);
  assert.deepEqual(mid.stepSideDeck('player', 'redo'), first);
  const invalid = { ...first, mainDeck: first.mainDeck.slice(1) };
  assert.equal(mid.stageSideDeck('player', invalid).valid, false);
  assert.ok(mid.stageSideDeck('player', first).valid);
  assert.deepEqual(mid.stepSideDeck('player', 'redo'), second);
  assert.equal(mid.stepSideDeck('player', 'redo'), null);
  assert.deepEqual(mid.engine.getActiveDeck('player'), player);
  assert.deepEqual(mid.engine.getScore(), { player: 0, opponent: 1 });
  const { launch } = mid.prepareNextDuel();
  assert.equal(launch.firstPlayerId, 'opponent');
  assert.deepEqual(launch.decks, { player: second, opponent: ai });
  assert.equal(mid.stepSideDeck('player', 'undo'), null);
  assert.deepEqual(mid.toJSON().controller.sideHistory, {});
  mid.recordDuelResult('player');
  assert.equal(review().undo, 0);
  assert.equal(review().redo, 0);
});

test('Duel 3 resets are single reversible changes and a new branch replaces redo', () => {
  const match = new MatchController(), player = registration();
  match.startMatch({ decks: { player } });
  match.recordDuelResult('opponent');
  match.chooseFirstPlayer('player', 'player');
  const duel2 = exchange(player), draft = exchange(duel2, 'extraDeck');
  assert.ok(match.prepareNextDuel({ player: duel2 }).valid);
  match.recordDuelResult('draw');
  match.recordRandomMethodWinner('opponent');
  match.chooseFirstPlayer('opponent', 'player');
  match.stageSideDeck('player', draft);
  match.resetSideDeckDraft('player', 'registered');
  match.resetSideDeckDraft('player', 'active');
  assert.deepEqual(match.stepSideDeck('player', 'undo'), player);
  assert.deepEqual(match.stepSideDeck('player', 'undo'), draft);
  assert.equal(match.getSideDeckReview('player').redo, 2);
  assert.deepEqual(match.stepSideDeck('player', 'redo'), player);
  assert.ok(match.stageSideDeck('player', exchange(player, 'extraDeck')).valid);
  assert.equal(match.stepSideDeck('player', 'redo'), null);
  assert.equal(match.getViewModel().nextDuel.chooserPlayerId, 'opponent');
  assert.equal(match.getViewModel().nextDuel.firstPlayerId, 'player');
});

test('Side history stays bounded, old saves work and corrupt history cannot add a card, copy or illegal zone', () => {
  const match = new MatchController(), player = registration();
  match.startMatch({ decks: { player }, tournamentPolicy: 'TCG_EU_SWISS' });
  match.recordDuelResult('opponent');
  for (let i = 0; i < 38; i++) assert.ok(match.stageSideDeck('player', i % 2 ? player : exchange(player)).valid);
  assert.equal(match.getSideDeckReview('player').undo, 32);
  const saved = match.toJSON();
  for (const corrupt of [
    history => { delete history.sideHistory; },
    history => { history.sideHistory.player.undo.push(null); },
    history => { history.sideHistory.player.undo[0][0] = 'unknown'; },
    history => { const ids = history.sideHistory.player.undo[0]; ids[0] = ids[2]; },
    history => { const ids = history.sideHistory.player.undo[0]; [ids[0], ids[40]] = [ids[40], ids[0]]; }
  ]) {
    const bad = structuredClone(saved);
    corrupt(bad.controller);
    const recovered = MatchController.deserialize(bad);
    assert.deepEqual(recovered.getViewModel(), match.getViewModel());
    assert.equal(recovered.getSideDeckReview('player').undo, 0);
    assert.equal(recovered.stepSideDeck('player', 'undo'), null);
    assert.deepEqual(recovered.getSideDeckEditorModel('player').draftDeck, player);
  }
  assert.equal(match.getSideDeckReview('player').undo, 32);
  match.endMatchAtTime();
  assert.deepEqual(match.toJSON().controller.sideHistory, {});
});
