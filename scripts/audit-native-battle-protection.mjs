import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';

const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const waboku = 12607053, wiretap = 34507039, decree = 51452091, blue = 89631139;
const magician = 46986414, defender = 91152256, mirror = 44095762, honest = 37742478;

async function battle({ resources, coreModule: C }, core, { name, difficulty, monster, defending, boost }) {
  const { OcgMessageType: M, OcgLocation: L } = C;
  const messages = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      if (prompt.type === M.SELECT_CHAIN) {
        const code = defending ? wiretap : waboku;
        const index = prompt.selects.findIndex(r => r.code === code);
        if (index >= 0 && (defending || (game.currentTurn === 'opponent'
          && (name !== 'attack' || messages.some(m => m.type === M.ATTACK))))) return index;
        return prompt.forced ? 0 : null;
      }
      if (prompt.type === M.SELECT_CARD) return [request.candidates[0].uid];
      if (prompt.type === M.SELECT_YESNO) return false;
      assert.fail('Unexpected ' + request.nativeKind);
    }
  }, {
    rulesMode: 'native', nativeResources: resources, aiDifficulty: difficulty, aiDelay: 0,
    seed: [1n, 2n, 3n, 4n], teams: [{ ...team, startingLP: boost ? 2500 : 8000 }, team],
    validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { coreModule: C, createCore: () => core, onMessages: batch => messages.push(...batch) }
  });
  const side = defending ? 'opponent' : 'player', foe = defending ? 'player' : 'opponent';
  const all = type => messages.filter(m => m.type === type);
  try {
    const deck = [{ id: magician }];
    assert.equal(await game.initDecks(deck, deck, [], [], { startingPlayer: side }), true);
    const add = (code, owner, location, sequence = 0, position = 1) =>
      game.runtime.addCard({ code, controller: game.controllerForSide(owner), location, sequence, position });
    add(blue, foe, L.MZONE);
    add(magician, foe, L.MZONE, 1);
    add(waboku, side, L.SZONE, 0, 8);
    if (monster) add(defender, side, L.MZONE);
    if (name === 'counter') add(wiretap, foe, L.SZONE, 0, 8);
    if (name === 'decree') add(decree, foe, L.SZONE);
    if (name === 'mirror') add(mirror, side, L.SZONE, 1, 8);
    if (boost) add(honest, foe, L.HAND, 0, 8);
    assert.equal(await game.start(), true);
    if (defending) {
      assert.equal(await game.changePhase('battle'), true);
      assert.equal(await game.executeAttack(0, monster ? 0 : null), true);
      if (name !== 'mirror') assert.equal(await game.executeAttack(1, game.opponentMonsters[0] ? 0 : null), true);
    } else {
      if (name === 'expired') assert.equal(await game.activateSetSpellTrap(0), true);
      assert.equal(await game.changePhase('end'), true);
    }
    assert.equal(game.nativeError, null);
    assert.deepEqual(game.runtime.errors, []);
    assert.deepEqual(all(M.RETRY), []);
    assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    const links = all(M.CHAINING).map(m => m.code);
    const attacks = all(M.ATTACK).length;
    const lp = game[side + 'LP'];
    const inactive = ['expired','counter','decree'].includes(name);
    const expectedAttacks = defending ? name === 'mirror' ? 1 : 2 : inactive ? 2 : name === 'attack' ? 1 : 0;
    const expectedLinks = name === 'mirror' ? [mirror] : name === 'counter' ? [waboku,wiretap]
      : name === 'decree' && defending ? [] : [waboku];
    const expectedLP = (boost ? 2500 : 8000) - (inactive ? monster ? 4100 : 5500 : 0);
    const spentEarly = defending && messages.slice(0, messages.findIndex(m => m.type === M.ATTACK))
      .some(m => m.type === M.CHAINING && m.code === waboku);
    const passed = !spentEarly && attacks === expectedAttacks && lp === expectedLP && String(links) === String(expectedLinks)
      && (name !== 'counter' || all(M.CHAIN_NEGATED).length === 1)
      && (!monster || Boolean(game[side + 'Monsters'][0]) !== inactive);
    return {family:'battle', name, difficulty, defending, monster, boost, expectedAttacks, attacks, expectedLP, lp, expectedLinks, links, spentEarly, passed};
  } finally { game.dispose(); }
}

export async function auditNativeBattleProtection() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  const rows = [];
  for (const defending of [false,true]) for (const difficulty of ['normal','hard']) for (const monster of [false,true]) {
    const cases = defending ? ['live','mirror','counter','decree'] : ['live','attack','counter','decree','expired'];
    for (const name of cases) {
      const trial = { name, difficulty, monster, defending, boost: !defending && monster && name === 'attack' };
      try { rows.push(await battle(inputs, core, trial)); }
      catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeBattleProtection();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
