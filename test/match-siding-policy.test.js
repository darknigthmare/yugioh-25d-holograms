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
