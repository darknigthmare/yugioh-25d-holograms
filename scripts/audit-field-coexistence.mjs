import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { resolveFieldEnvironmentSelection } from '../src/ui/FieldEnvironmentRegistry.js';
import { FIELD_SPELL_COVERAGE } from '../src/ui/FieldSpellCoverage.js';
import { supplementaryFields } from '../src/ui/FieldSpellAtlas.js';

const MOUNTAIN = 50913601, YAMI = 59197169;
const LAND_FLIPPING = 61264008, MST = 5318639;
const BLUE_EYES = 89631139, DARK_MAGICIAN = 46986414;
const ISLAND = 57554544, MID_BREAKER = 71650854, MULTIVERSE = 885016, AUTUMN = 101403071;
const DE_SPELL = 19159413, TWISTER = 45939841;
const RULE = 0x400, DESTROY = 0x1, EFFECT = 0x40;
const team = { startingLP:8000, startingDrawCount:0, drawCountPerTurn:0 };

// Each pass tests two different zones, not merely two copies of a card.
// Land Flipping moves the original Field to the opponent and places the
// Field under test on our side from the opponent's GY, without activating
// that Field. A subsequent Set sends that borrowed card to its owner's GY.
export async function verifyFieldCoexistence(inputs, core, field) {
  const { resources, coreModule } = inputs;
  const { OcgMessageType:M, OcgLocation:L, OcgPosition:P } = coreModule;
  const code = Number(field.cardId);
  const nativeCode = resources.canonicalCodeToSource.get(code) ?? code;
  const opposing = code === MOUNTAIN ? YAMI : MOUNTAIN;
  const second = opposing === MOUNTAIN ? YAMI : MOUNTAIN;
  const messages = [], resolutions = [], steps = [];
  let targetSide = null;
  let observedPending = false;
  const source = state => resolveFieldEnvironmentSelection(state).sourceCardId;
  const game = new NativeDuelGame({
    onDecision(request) {
      if (request.nativeKind === 'SELECT_CHAIN') return null;
      if (request.nativeKind === 'SELECT_CARD' && targetSide) {
        const card = request.candidates.find(c => c.boardRef?.zoneType === 'field'
          && c.boardRef.side === targetSide);
        assert.ok(card, 'Expected a Field on side ' + targetSide);
        targetSide = null;
        return [card.uid];
      }
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
      return request.choices[0].value;
    },
    onAnimation(event) {
      if (event.type === 'field-source-change' && event.active && event.resolved) {
        resolutions.push([event.target, Number(event.card.id)]);
      }
    },
    onStateChange(state) {
      if (state.pendingNativeDecision?.type !== M.SELECT_YESNO || state.opponentFieldSpell?.id !== opposing) return;
      if (state.opponentFieldSpell.fieldActivationState !== 'pending') return;
      assert.equal(source(state), null);
      observedPending = true;
    }
  }, {
    rulesMode:'native', nativeResources:resources, seed:[1n,2n,3n,4n], teams:[team,team], aiDelay:0,
    validateDeck:() => ({valid:true, issues:[]}),
    runtimeOptions:{coreModule, createCore:() => core, onMessages:batch => messages.push(...batch)}
  });
  const clean = () => {
    assert.equal(game.nativeError, null);
    assert.deepEqual(game.runtime.errors, []);
    assert.ok(!messages.some(m => m.type === M.RETRY));
  };
  const hand = id => game.playerHand.find(c => c.id === id)?.uid;
  const movements = (start, card) => messages.slice(start).filter(m => m.type === M.MOVE
    && m.from?.location === L.SZONE && m.from.sequence === 5 && m.card === card && m.to?.location === L.GRAVE);
  const checkStats = (...active) => {
    const expected = [[3000, 2500, MOUNTAIN], [2500, 2100, YAMI]];
    for (const [side,team] of [game.playerMonsters, game.opponentMonsters].entries()) {
      for (const [slot,[atk,def,fieldId]] of expected.entries()) {
        const monster = team[slot];
        if (code === ISLAND && side === 1 && steps.length >= 1) {
          assert.ok(!monster);
          continue;
        }
        assert.equal(monster?.id, slot ? DARK_MAGICIAN : BLUE_EYES);
        const bonus = active.includes(fieldId) ? 200 : 0;
        assert.equal(monster.getAtk(), atk + bonus, 'Unexpected ATK at ' + steps.length + '/' + slot);
        assert.equal(monster.getDef(), def + bonus, 'Unexpected DEF at ' + steps.length + '/' + slot);
      }
    }
  };
  try {
    const base = [{id:DARK_MAGICIAN}];
    assert.equal(await game.initDecks(base,base),true);
    assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
    const protection = [MULTIVERSE,AUTUMN].includes(code);
    const extra = protection ? [DE_SPELL,TWISTER] : code === MID_BREAKER ? [DE_SPELL] : [];
    for (const id of [opposing,LAND_FLIPPING,code,second,MST,MST,...extra]) {
      game.runtime.addCard({ code:id, controller:0, location:L.HAND });
    }
    game.runtime.addCard({ code, controller:1, location:L.GRAVE, position:P.FACEUP_ATTACK });
    for (const controller of [0,1]) {
      for (const [sequence,id] of [BLUE_EYES,DARK_MAGICIAN].entries()) {
        game.runtime.addCard({ code:id, controller, sequence, location:L.MZONE, position:P.FACEUP_ATTACK });
      }
    }
    assert.equal(await game.start(), true);
    assert.equal(await game.activateFieldSpellFromHand(hand(opposing)), true);
    const original = game.playerFieldSpell;
    const seq = original.fieldActivationSequence;
    checkStats(opposing);
    const before = messages.length;
    resolutions.length = 0;
    assert.equal(await game.playSpellTrap(hand(LAND_FLIPPING),2), true);
    clean();
    const batch = messages.slice(before);
    assert.ok(observedPending);
    assert.ok(batch.some(m => m.type === M.CHAINING && m.code === LAND_FLIPPING));
    assert.ok(batch.some(m => m.type === M.MOVE && m.card === nativeCode && m.from?.controller === 1
      && m.from.location === L.GRAVE && m.to?.location === L.SZONE && m.to.controller === 0 && m.to.sequence === 5));
    assert.equal(game.playerFieldSpell.nativeCode, nativeCode);
    assert.equal(game.playerFieldSpell.fieldActivationSequence, seq + 2);
    assert.equal(source(game), field.cardId);
    assert.deepEqual(resolutions,[['opponent',opposing],['player',code]]);
    const checkSurvivor = () => {
      assert.equal(game.opponentFieldSpell.uid, original.uid);
      assert.equal(game.opponentFieldSpell.id, opposing);
      assert.equal(game.opponentFieldSpell.fieldActivationState,'resolved');
      assert.equal(game.opponentFieldSpell.fieldActivationSequence, seq + 1);
    };
    checkSurvivor();
    steps.push({ placement:code, opposing });
    const remove = async (side,spell) => {
      const start = messages.length;
      targetSide = side;
      assert.equal(await game.playSpellTrap(hand(spell),2),true);
      clean();
      assert.equal(targetSide,null);
      assert.ok(messages.slice(start).some(m => m.type === M.CHAINING && m.code === spell));
      return start;
    };
    if (code === MID_BREAKER) {
      // This Field forbids its controller from Setting or activating Fields.
      assert.equal(await game.setFieldSpellFaceDownFromHand(hand(code)),false);
      assert.equal(await game.activateFieldSpellFromHand(hand(second)),false);
      checkSurvivor();
      const start = await remove('player',DE_SPELL);
      const moves = movements(start,nativeCode);
      assert.equal(moves.length,1);
      const [move] = moves;
      assert.equal(move.reason & (RULE | DESTROY | EFFECT), DESTROY | EFFECT);
      assert.equal(move.to.controller,1);
      assert.equal(game.playerFieldSpell,null);
      checkSurvivor();
      checkStats(opposing);
      steps.push({ forbiddenWhileActive:true, destroyed:code, owner:1, survivor:opposing });
    }
    const setOver = async (target, owner) => {
      const start = messages.length;
      assert.equal(await game.setFieldSpellFaceDownFromHand(hand(target)), true);
      clean();
      const moves = movements(start,nativeCode);
      assert.equal(moves.length,owner === null ? 0 : 1);
      const [move] = moves;
      if (move) {
        assert.equal(move.reason & (RULE | DESTROY),RULE);
        assert.equal(move.from.controller,0);
        assert.equal(move.to.controller,owner);
        assert.ok((owner ? game.opponentGraveyard : game.playerGraveyard).some(c => c.id === code));
      }
      assert.ok(messages.slice(start).some(m => m.type === M.SET));
      const triggers = messages.slice(start).filter(m => m.type === M.CHAINING).map(m => m.code);
      if (code === ISLAND && owner === 1) {
        assert.deepEqual(triggers,[ISLAND]);
        assert.ok(game.opponentMonsters.every(c => !c));
        for (const id of [BLUE_EYES,DARK_MAGICIAN]) {
          assert.ok(messages.slice(start).some(m => m.type === M.MOVE && m.card === id
            && m.from?.controller === 1 && m.from.location === L.MZONE && m.to?.location === L.GRAVE
            && (m.reason & (EFFECT | DESTROY)) === (EFFECT | DESTROY)));
        }
      } else assert.deepEqual(triggers,[]);
      assert.equal(game.playerFieldSpell.id,target);
      assert.equal(game.playerFieldSpell.fieldActivationState,'set');
      assert.equal(game.playerFieldSpell.fieldActivationSequence,0);
      assert.equal(source(game),String(opposing));
      assert.equal(resolutions.length,2);
      checkSurvivor();
      checkStats(opposing);
      steps.push({ set:target, sent:move?.card, reason:move?.reason, owner, survivor:opposing, triggers });
    };
    await setOver(code,code === MID_BREAKER ? null : 1);
    await setOver(second,0);
    assert.equal(await game.activateSetFieldSpell(),true);
    clean();
    checkSurvivor();
    checkStats(opposing,second);
    assert.equal(game.playerFieldSpell.fieldActivationSequence,seq+3);
    assert.equal(source(game),String(second));
    assert.deepEqual(resolutions,[['opponent',opposing],['player',code],['player',second]]);
    steps.push({ activated:second, opposing, bothEffects:true });
    const protect = async (side,spell,controller) => {
      const start = await remove(side,spell);
      const batch = messages.slice(start);
      const replacement = batch.filter(m => m.type === M.MOVE && m.card === nativeCode &&
        m.from.location === L.GRAVE && m.to.location === L.REMOVED);
      assert.equal(replacement.length,1);
      const [move] = replacement;
      assert.equal(move.from.controller,controller);
      assert.equal(move.to.controller,controller);
      assert.equal(move.reason, 0x1000000 | EFFECT);
      assert.ok(batch.some(m => m.type === M.SELECT_EFFECTYN && m.code === nativeCode && m.player === controller));
      checkSurvivor();
      if (side === 'player') {
        assert.equal(game.playerFieldSpell?.id,second);
        checkStats(opposing,second);
      } else {
        assert.equal(game.playerFieldSpell,null);
        assert.ok(game.opponentBanished.some(c => c.id === code));
        checkStats(opposing);
      }
      steps.push({ protected:side, banished:code, controller });
    };
    if (protection) await protect('player',DE_SPELL,0);
    const destroy = async (side,id,controller) => {
      const start = await remove(side,MST);
      const moves = movements(start,id);
      assert.equal(moves.length,1);
      const [move] = moves;
      assert.equal(move.reason & (RULE | DESTROY | EFFECT), DESTROY | EFFECT);
      assert.equal(move.from.controller,controller);
      // Both basic Fields were originally owned by the player.
      assert.equal(move.to.controller,0);
      assert.equal(game[side+'FieldSpell'],null);
      steps.push({ destroyed:id, side, reason:move.reason, owner:0 });
    };
    const beforeDestruction = messages.length;
    await destroy('player', second, 0);
    if (protection) {
      // The AI declined to protect the player's Field. The next prompt,
      // targeting its own Field, must still be legal and accepted.
      assert.ok(messages.slice(beforeDestruction).some(m => m.type === M.SELECT_EFFECTYN
        && m.code === nativeCode && m.player === 1));
      assert.ok(game.opponentGraveyard.some(c => c.id === code));
      await protect('opponent',TWISTER,1);
      steps.at(-1).declinedForRival = true;
    }
    checkSurvivor();
    checkStats(opposing);
    assert.equal(source(game),String(opposing));
    await destroy('opponent', opposing, 1);
    checkStats();
    assert.equal(source(game),null);
    assert.equal(resolutions.length,3);
    return { cardId:field.cardId, name:field.name, nativeCode, steps, resolutions };
  } finally { game.dispose(); }
}

export function allFields(resources) {
  return [...FIELD_SPELL_COVERAGE,...supplementaryFields(resources,toolkit)];
}

export async function auditFieldCoexistence(inputs, core, fields = allFields(inputs.resources)) {
  const cards = [], failures = [];
  for (const field of fields) {
    try { cards.push(await verifyFieldCoexistence(inputs,core,field)); }
    catch (error) {
      failures.push({ cardId:field.cardId, name:field.name, error:String(error.stack).slice(0,550) });
    }
  }
  assert.equal(new Set(cards.map(row => row.cardId)).size, cards.length);
  return { ok:!failures.length, wasm:inputs.coreBuild.wasmSha256, passed:cards.length,
    total:fields.length, failures, cards };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  const result = await auditFieldCoexistence(inputs,core);
  console.log(JSON.stringify(result,null,2));
  if (!result.ok) process.exitCode = 1;
}
