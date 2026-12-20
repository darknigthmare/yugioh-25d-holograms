import test from 'node:test';
import assert from 'node:assert/strict';
import { TCG_ADVANCED_BANLIST_ENTRIES as oldList } from '../src/core/tcg/TcgSeptember2026.js';
import { MatchEngine } from '../src/core/MatchEngine.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { CURRENT_TCG_BANLIST_ID, SEPTEMBER_TCG_BANLIST_ID, getTcgAdvancedRestriction } from '../src/core/tcg/TcgAdvancedFormat.js';
import { TCG_ADVANCED_BANLIST_ENTRIES } from '../src/core/tcg/TcgAdvancedBanlistData.js';
import { cardIdentity } from '../src/ui/CardIdentity.js';
import { loadTcgFormatFixture } from '../scripts/tcg-complete-format-cases.mjs';

const fixture = await loadTcgFormatFixture();

test('the October Advanced list resolves every CID and every native alternate to one limit', () => {
  const cids = new Set();
  for (const { codes, cid, copyLimit } of TCG_ADVANCED_BANLIST_ENTRIES) {
    for (const code of codes) {
      const card = fixture.card(code);
      assert.equal(cardIdentity(card.id).cid, cid);
      assert.equal(fixture.policy.getCardRestriction(card), copyLimit);
    }
    assert.ok(!cids.has(cid));
    cids.add(cid);
  }
  assert.equal(cids.size, 256);
});

test('the list transition changes 45 restrictions in the shipped September data', () => {
  const previous = new Map(oldList.map(row => [row.name, row.copyLimit]));
  const changes = TCG_ADVANCED_BANLIST_ENTRIES.filter(row => row.copyLimit !== (previous.get(row.name) ?? 3));
  assert.equal(changes.length, 45);
  for (const { codes, name, copyLimit: after } of changes) {
    const before = previous.get(name) ?? 3;
    for (const id of codes) {
      assert.equal(getTcgAdvancedRestriction(id, { asOf: '2026-10-18' }).copyLimit, before);
      assert.equal(getTcgAdvancedRestriction(id, { asOf: '2026-10-19' }).copyLimit, id === '13203964' ? before : after);
      assert.equal(getTcgAdvancedRestriction(id).copyLimit, after);
    }
  }
});

test('the delayed Perfectron release only admits one Extra Deck copy starting November 11', () => {
  const card = fixture.card(13203964);
  assert.ok(card.belongsInExtraDeck);
  const old = createTcgFormatPolicy(fixture.resources, { asOf: '2026-11-10' });
  assert.equal(old.getCardEligibility(card).allowed, false);
  assert.equal(new MatchEngine(old).validateDeck(fixture.withCopies(card, 1)).valid, false);
  const policy = createTcgFormatPolicy(fixture.resources, { asOf: '2026-11-11' });
  assert.equal(policy.getCardEligibility(card, 'main').allowed, false);
  assert.equal(policy.getCardEligibility(card, 'extra').allowed, true);
  assert.equal(policy.getCardRestriction(card), 1);
  assert.equal(new MatchEngine(policy).validateDeck(fixture.withCopies(card, 1)).valid, true);
  assert.equal(new MatchEngine(policy).validateDeck(fixture.withCopies(card, 2)).valid, false);
});

test('a saved September Match keeps its legal Side Deck through restore and new Matches block the card', () => {
  const match = new MatchEngine(fixture.options);
  const deck = fixture.legalDeck();
  deck.sideDeck = [fixture.card(68462976)];
  assert.equal(match.validateDeck(deck).valid, false);
  match.startMatch({ banlistId: SEPTEMBER_TCG_BANLIST_ID, decks: { player: deck, opponent: fixture.legalDeck() } });
  match.recordGameResult('opponent');
  const restored = MatchEngine.deserialize(match.serialize(), fixture.options);
  const sided = structuredClone(deck);
  [sided.mainDeck[0], sided.sideDeck[0]] = [sided.sideDeck[0], sided.mainDeck[0]];
  assert.equal(restored.applySideDeckSwap('player', sided).valid, true);
  restored.startNextGame({}, 'player');
  assert.equal(restored.getMatchState().banlistId, SEPTEMBER_TCG_BANLIST_ID);
  restored.resetMatch();
  assert.equal(restored.getMatchState().banlistId, CURRENT_TCG_BANLIST_ID);
  assert.equal(restored.validateDeck(sided).valid, false);
});
