import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { FIELD_SPELL_ENVIRONMENT_CATALOG } from '../src/ui/FieldSpellEnvironmentCatalog.js';
import { resolveFieldEnvironmentSelection } from '../src/ui/FieldEnvironmentRegistry.js';

// This is the same integration contract for every Field. These transitions
// are intentionally NOT added to the per-card effect scenario counts.
const WORLD = 4064256, UMI = 22702055;
const RULE = 0x400, DESTROY = 0x1;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const source = game => resolveFieldEnvironmentSelection(game).sourceCardId;

export async function verifyReplacement(inputs, core, field) {
  const { resources, coreModule } = inputs;
  const { OcgMessageType: M, OcgLocation: L } = coreModule;
  const code = Number(field.cardId);
  const mapped = resources.canonicalCodeToSource.get(code) ?? code;
  const initial = code === WORLD ? UMI : WORLD;
  const moves = [], events = [], messages = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      if (request.nativeKind === 'SELECT_CHAIN') return null;
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(card => card.uid);
      return request.choices[0].value;
    },
    onAnimation(event) {
      if (event.type === 'field-source-change' && event.active && event.resolved) events.push(+event.card.id);
    }
  }, {
    rulesMode: 'native', nativeResources: resources, seed: [1n, 2n, 3n, 4n], teams: [team, team], aiDelay: 0,
    validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { coreModule, createCore: () => core, onMessages: batch => messages.push(...batch) }
  });
  const clean = () => {
    assert.equal(game.nativeError, null);
    assert.deepEqual(game.runtime.errors, []);
    assert.ok(!messages.some(m => m.type === M.RETRY));
  };
  const setOver = async (target, outgoing) => {
    const uid = game.playerHand.find(card => card.id === target)?.uid;
    assert.ok(uid, 'No hand copy ' + target);
    const start = messages.length;
    const previousEvents = events.length;
    assert.equal(await game.setFieldSpellFaceDownFromHand(uid), true);
    clean();
    const batch = messages.slice(start);
    const from = outgoing === code ? mapped : outgoing;
    const sent = batch.find(m => m.type === M.MOVE && m.card === from && m.from?.location === L.SZONE
      && m.from.sequence === 5 && m.to?.location === L.GRAVE);
    assert.ok(sent, 'Expected rule send to GY for ' + from);
    assert.equal(sent.reason & (RULE | DESTROY), RULE);
    assert.ok(game.playerGraveyard.some(c => c.id === outgoing));
    assert.equal(game.playerFieldSpell.id, target);
    assert.equal(game.playerFieldSpell.fieldActivationState, 'set');
    assert.equal(game.playerFieldSpell.fieldActivationSequence, 0);
    assert.equal(source(game), null);
    assert.equal(events.length, previousEvents);
    assert.ok(batch.some(m => m.type === M.SET));
    assert.ok(!batch.some(m => m.type === M.CHAINING));
    moves.push({ from, reason: sent.reason, set: target });
  };
  try {
    const base = [{ id: 46986414 }];
    assert.equal(await game.initDecks(base, base), true);
    assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    for (const id of [initial, code, initial]) game.runtime.addCard({ code:id, controller:0, location:L.HAND });
    assert.equal(await game.start(), true);
    assert.equal(await game.activateFieldSpellFromHand(game.playerHand.find(c => c.id === initial).uid), true);
    assert.equal(source(game), String(initial));
    const sequence = game.playerFieldSpell.fieldActivationSequence;
    assert.ok(sequence > 0);
    await setOver(code, initial);
    await setOver(initial, code);
    const start = messages.length;
    assert.equal(await game.activateSetFieldSpell(), true);
    clean();
    assert.equal(source(game), String(initial));
    assert.equal(game.playerFieldSpell.fieldActivationSequence, sequence + 1);
    assert.deepEqual(events, [initial, initial]);
    assert.ok(messages.slice(start).some(m => m.type === M.CHAINING && m.code === initial));
    return { cardId: field.cardId, name: field.name, mapped, moves, events };
  } finally { game.dispose(); }
}

export async function auditFieldReplacement(inputs, core, catalogue = FIELD_SPELL_ENVIRONMENT_CATALOG) {
  const cards = [], failures = [];
  for (const field of catalogue) {
    try { cards.push(await verifyReplacement(inputs, core, field)); }
    catch (error) { failures.push({ cardId:field.cardId, name:field.name, error:String(error.stack).slice(0, 445) }); }
  }
  assert.equal(new Set(cards.map(row => row.cardId)).size, cards.length);
  return { wasm:inputs.coreBuild.wasmSha256, passed:cards.length, total:catalogue.length, failures, cards };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  const report = await auditFieldReplacement(inputs, core);
  console.log(JSON.stringify(report, null, 2));
  if (report.failures.length) process.exitCode = 1;
}
