import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { createNativeScriptReader } from '../src/core/native/NativeDuelRuntime.js';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { RED_EYES_METAL } from '../src/core/native/NativeRedEyesMetalScript.js';

const { resources, initializer, coreModule } = await loadNativeAuditInputs();
const METAL = 88264978, BLUE = 89631139, BLACK = 74677422, MAGICIAN = 46986414;

test('the play catalogue and script reader require the same pinned Red-Eyes source, preserving the archive', () => {
  const { filename, source, originalSha256, effectiveSha256 } = RED_EYES_METAL;
  const sha = text => createHash('sha256').update(text).digest('hex');
  const read = createNativeScriptReader(resources.scripts);
  assert.equal(sha(read(source)), originalSha256);
  assert.equal(sha(read(filename)), effectiveSha256);
  assert.equal(resources.scripts.has(filename), false);
  assert.equal(read(source), resources.scripts.get(source));
  const card = createNativeTcgCardTemplate(resources, METAL);
  assert.equal(card.id, String(METAL));
  assert.equal(card.scriptStatus, 'local-erratum');
  assert.equal(card.nativeMetadata.sourceScript, source);
  assert.equal(createNativeTcgCardTemplate(resources, 88264979), card);
  const scripts = new Map([[source, read(source)]]);
  const guarded = createNativeScriptReader(scripts);
  assert.equal(guarded(filename), read(filename));
  scripts.set(source, read(source) + '\n');
  assert.equal(guarded(filename), null);
  assert.equal(createNativeTcgCardTemplate({ ...resources, scripts }, METAL), null);
  scripts.set(filename, read(filename));
  assert.equal(guarded(filename), scripts.get(filename), 'a future bundled card takes precedence');
});

async function fixture(t, decide) {
  const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
  const messages = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      const answer = decide?.(request);
      if (answer !== undefined) return answer;
      if (request.nativeKind === 'SELECT_CHAIN') return game.pendingNativeDecision.forced ? 0 : null;
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
      return request.choices[0].value;
    }
  }, { rulesMode: 'strict', nativeResources: resources, teams: [team, team], aiDelay: 0,
    seed: [1n, 2n, 3n, 4n], validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { initializer, coreModule, onMessages: batch => messages.push(...batch) } });
  assert.ok(await game.initDecks([{ id: MAGICIAN }], [{ id: MAGICIAN }]));
  const { OcgPosition: P, OcgLocation: L, OcgMessageType: M } = game.runtime.constants;
  t.after(() => {
    try {
      assert.equal(game.nativeError, null);
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.deepEqual(game.runtime.errors, []);
      assert.equal(messages.some(msg => msg.type === M.RETRY), false);
    } finally { game.dispose(); }
  });
  return { game, L, P, M, messages,
    add: (code, location, sequence = 0, position = P.FACEUP_ATTACK, controller = 0) =>
      game.runtime.addCard({ code, controller, location, sequence, position }),
    summons: () => game.getAvailableActions().nativeActions
      .filter(a => a.kind === 'SELECT_SPECIAL_SUMMON' && a.card.id === METAL) };
}

test('WASM enforces independent once-per-turn restrictions across copies and non-targeting revival', async t => {
  const { game, add, summons, L, M, messages } = await fixture(t);
  add(METAL, L.HAND);
  add(METAL, L.HAND);
  add(METAL, L.MZONE, 2);
  add(BLUE, L.MZONE);
  add(BLACK, L.GRAVE);
  add(BLUE, L.GRAVE);
  assert.ok(await game.start());
  assert.equal(summons().length, 2);
  assert.ok(await game.activateNativeAction(summons()[0].id));
  assert.deepEqual(game.playerBanished.map(c => c.id), [BLUE]);
  assert.deepEqual(game.playerMonsters.filter(Boolean).map(c => c.id), [METAL, METAL]);
  assert.equal(summons().length, 0, 'another face-up Dragon still exists but that procedure was used');
  assert.equal(game.getAvailableActions().monsterEffects.length, 2);
  assert.ok(await game.activateMonsterEffect(2));
  const solve = messages.findIndex(m => m.type === M.CHAIN_SOLVING);
  assert.ok(solve >= 0 && messages.findIndex(m => m.type === M.SELECT_CARD) > solve);
  assert.equal(game.playerGraveyard.length, 1);
  assert.ok(game.playerMonsters.some(c => c?.id === BLUE));
  assert.equal(game.getAvailableActions().monsterEffects.length, 0);
  assert.equal(await game.activateMonsterEffect(0), false, 'second copy cannot use the same effect');
});

test('WASM cannot banish an opposing, face-down or non-Dragon monster for the hand procedure', async t => {
  const { game, add, summons, L, P } = await fixture(t);
  add(METAL, L.HAND);
  add(MAGICIAN, L.MZONE);
  add(BLACK, L.MZONE, 1, P.FACEDOWN_DEFENSE);
  add(BLUE, L.MZONE, 0, P.FACEUP_ATTACK, 1);
  assert.ok(await game.start());
  assert.equal(summons().length, 0);
});

test('WASM permits cancellation before payment and can free a full Main Monster Zone by paying', async t => {
  let cancel = true;
  const { game, add, summons, L } = await fixture(t, request => {
    if (request.nativeKind === 'SELECT_UNSELECT_CARD' && cancel) return null;
  });
  add(METAL, L.HAND);
  for (let i = 0; i < 5; i++) add(i === 2 ? BLUE : MAGICIAN, L.MZONE, i);
  assert.ok(await game.start());
  assert.ok(await game.activateNativeAction(summons()[0].id));
  assert.deepEqual(game.playerBanished, []);
  assert.equal(game.playerMonsters[2].id, BLUE);
  cancel = false;
  assert.ok(await game.activateNativeAction(summons()[0].id));
  assert.deepEqual(game.playerBanished.map(c => c.id), [BLUE]);
  assert.equal(game.playerMonsters[2].id, METAL);
});

test('WASM can summon another Dragon from hand but never itself or a Spellcaster', async t => {
  const { game, add, L } = await fixture(t);
  add(METAL, L.MZONE);
  add(METAL, L.GRAVE);
  add(METAL, L.HAND);
  add(MAGICIAN, L.GRAVE);
  add(BLACK, L.HAND);
  assert.ok(await game.start());
  assert.ok(await game.activateMonsterEffect(0));
  assert.deepEqual(game.playerMonsters.filter(Boolean).map(c => c.id), [METAL, BLACK]);
  assert.deepEqual(game.playerHand.map(c => c.id), [METAL]);
  assert.deepEqual(game.playerGraveyard.map(c => c.id), [METAL, MAGICIAN]);
});

const negate = request => request.nativeKind === 'SELECT_CHAIN' ? 0 : undefined;

test('Solemn Judgment negates the Summon, so a new attempt is legal but the first cost stays paid', async t => {
  const { game, add, summons, L, P } = await fixture(t, negate);
  add(METAL, L.HAND);
  add(METAL, L.HAND);
  add(BLUE, L.MZONE);
  add(BLACK, L.MZONE, 1);
  add(41420027, L.SZONE, 0, P.FACEDOWN_DEFENSE);
  assert.ok(await game.start());
  assert.ok(await game.activateNativeAction(summons()[0].id));
  assert.equal(game.playerLP, 4000);
  assert.equal(game.playerBanished.length, 1);
  assert.ok(game.playerGraveyard.some(c => c.id === METAL));
  assert.equal(summons().length, 1);
  assert.ok(await game.activateNativeAction(summons()[0].id));
  assert.equal(game.playerBanished.length, 2);
  assert.deepEqual(game.playerMonsters.filter(Boolean).map(c => c.id), [METAL]);
});

test('Solemn Strike negates the activation but the revival effect has already been used for the turn', async t => {
  const { game, add, L, P, M, messages } = await fixture(t, negate);
  add(METAL, L.MZONE);
  add(METAL, L.MZONE, 1);
  add(BLUE, L.GRAVE);
  add(40605147, L.SZONE, 0, P.FACEDOWN_DEFENSE);
  assert.ok(await game.start());
  assert.equal(game.getAvailableActions().monsterEffects.length, 2);
  assert.ok(await game.activateMonsterEffect(0));
  assert.equal(game.playerLP, 6500);
  assert.ok(messages.some(m => m.type === M.CHAIN_NEGATED));
  assert.ok(game.playerGraveyard.some(c => c.id === BLUE));
  assert.equal(game.playerMonsters[1].id, METAL);
  assert.equal(game.getAvailableActions().monsterEffects.length, 0);
  assert.equal(await game.activateMonsterEffect(1), false);
});
