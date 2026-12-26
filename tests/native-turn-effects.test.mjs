import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativePublicEffects } from '../scripts/audit-native-public-effects.mjs';
import { auditNativeBattleProtection } from '../scripts/audit-native-battle-protection.mjs';
import { createNativeTurnEffects } from '../src/core/native/NativeTurnEffects.js';
import { sanctuaryRestrictions } from '../src/core/native/NativeFieldProtection.js';

test('Native Sanctuary replacements and copied protection in both orders of simultaneous triggers', async () => {
  const rows = await auditNativePublicEffects();
  assert.deepEqual(rows.filter(row => !row.passed), []);
  assert.equal(rows.filter(row => row.family === 'sanctuary').length, 100);
  assert.equal(rows.filter(row => row.family === 'copy').length, 27);
});

test('Native Waboku, Wiretap, Royal Decree and expiry on offense and defense', async () => {
  const rows = await auditNativeBattleProtection();
  assert.deepEqual(rows.filter(row => !row.passed), []);
  assert.equal(rows.length, 36);
});

const M = { CHAINING: 70, CHAIN_SOLVING: 72, CHAIN_SOLVED: 73, CHAIN_END: 74,
  CHAIN_NEGATED: 75, CHAIN_DISABLED: 76, MOVE: 50, POS_CHANGE: 53, NEW_TURN: 40, WIN: 5 };

test('Only the precise Ulcanix GY effect is spent. Negation does not refund it or affect the other player', () => {
  const effects = createNativeTurnEffects();
  const link = { type: M.CHAINING, code: 44455560, triggering_location: 16,
    triggering_controller: 0, description: (44455560n << 20n) + 1n, chain_size: 1 };
  effects.observe({ ...link, description: 44455560n << 20n }, M);
  effects.observe({ ...link, triggering_location: 4 }, M);
  assert.equal(effects.usedUlcanix(0), false);
  effects.observe(link, M);
  effects.observe({ type: M.CHAIN_NEGATED, chain_size: 1 }, M);
  effects.observe({ type: M.CHAIN_END }, M);
  assert.equal(effects.usedUlcanix(0), true);
  assert.equal(effects.usedUlcanix(1), false);
  effects.observe({ type: M.NEW_TURN }, M);
  assert.equal(effects.usedUlcanix(0), false);
});

test('A name change, another link’s banish or a monster flipped face down grants no copied protection', () => {
  const effects = createNativeTurnEffects();
  const card = { code: 30312361, alias: 46986414 };
  const origin = { location: 4, controller: 1, sequence: 0 };
  const link = { type: M.CHAINING, code: card.code, triggering_location: 4, ...origin,
    triggering_controller: 1, description: 30312361n << 20n, chain_size: 1 };
  const banish = { type: M.MOVE, from: { controller: 1, location: 16 },
    to: { controller: 1, location: 32, position: 5 }, card: 41721210, reason: 0x40 };
  assert.equal(effects.activeCode(card, 1, 0), card.code);
  effects.observe(link, M);
  effects.observe({ type: M.CHAIN_SOLVING, chain_size: 2 }, M);
  effects.observe(banish, M);
  effects.observe({ type: M.CHAIN_SOLVED, chain_size: 2 }, M);
  effects.observe({ type: M.CHAIN_SOLVED, chain_size: 1 }, M);
  assert.equal(effects.activeCode(card, 1, 0), card.code);
  effects.observe(link, M);
  effects.observe({ type: M.CHAIN_SOLVING, chain_size: 1 }, M);
  effects.observe(banish, M);
  effects.observe({ type: M.CHAIN_SOLVED, chain_size: 1 }, M);
  assert.equal(effects.activeCode(card, 1, 0), banish.card);
  assert.equal(effects.activeCode(card, 0, 0), card.code);
  effects.observe({ type: M.POS_CHANGE, ...origin, position: 8 }, M);
  assert.equal(effects.activeCode(card, 1, 0), card.code);
});

test('Sanctuary reads only exposed board slots and public counts, never concealed identities', () => {
  const Q = { CODE: 1, STATUS: 2, POSITION: 4, ALIAS: 8 };
  const runtime = { constants: { OcgQueryFlags: Q }, queryCard(ref) {
    assert.deepEqual(ref, { controller: 1, location: 4, sequence: 1, flags: 15 });
    return { code: 42009836, position: 4, status: 0x400, isPublic: true };
  } };
  const hidden = { position: 8, get code() { assert.fail('Hidden identity'); } };
  const own = { monsters: [hidden], spells: [hidden], deck_size: 1 };
  const other = { monsters: [hidden, { position: 4 }], spells: [hidden] };
  assert.deepEqual(sanctuaryRestrictions(runtime, { players: [own, other] }, 0),
    { noSearch: false, noSummon: true, banish: false, full: false });
});
