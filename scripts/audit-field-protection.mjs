import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';

const MULTI = 885016, AUTUMN = 101403071;
const MOUNTAIN = 50913601, YAMI = 59197169, OBSIDIM = 3055018, MAGICIAN = 46986414;
const GRYPHON = 34370473, HARPIE = 18144506, STORM = 19613556, MST = 5318639;
const ROTATION = 73468603;
const TWIN = 43898403, VEIDOS = 30453613, CYCLONE = 8267140;
const team = { startingLP:8000, startingDrawCount:0, drawCountPerTurn:0 };

// Each row states the decision expected for the AI and the resulting two Fields.
// The second player to act is varied without changing which side is human.
const trials = [
  {name:'gryphon', spell:GRYPHON, expected:false, fields:[null,YAMI]},
  {name:'harpie', spell:HARPIE, expected:true, fields:[MOUNTAIN,YAMI]},
  {name:'heavy-storm', spell:STORM, expected:true, fields:[MOUNTAIN,YAMI]},
  {name:'gryphon-vs-set', spell:GRYPHON, set:true, expected:false, fields:[null,YAMI]},
  {name:'harpie-vs-set', spell:HARPIE, set:true, expected:true, fields:[MOUNTAIN,YAMI]},
  {name:'heavy-storm-vs-set', spell:STORM, set:true, expected:true, fields:[MOUNTAIN,YAMI]},
  {name:'mst-player', spell:MST, targets:[0], expected:false, fields:[null,YAMI]},
  {name:'mst-ai', spell:MST, targets:[1], expected:true, fields:[MOUNTAIN,YAMI]},
  {name:'twin-both', spell:TWIN, targets:[0,1], expected:true, fields:[MOUNTAIN,YAMI]},
  {name:'twin-replace-ai', spell:TWIN, targets:[0,1], chain:VEIDOS, side:1, expected:false, fields:[null,OBSIDIM]},
  {name:'twin-replace-player', spell:TWIN, targets:[0,1], chain:VEIDOS, side:0, expected:true, fields:[OBSIDIM,YAMI]},
  {name:'twin-banish-ai', spell:TWIN, targets:[0,1], chain:CYCLONE, side:1, expected:false, fields:[null,null]},
  {name:'twin-banish-player', spell:TWIN, targets:[0,1], chain:CYCLONE, side:0, expected:true, fields:[null,YAMI]},
  {name:'mst-replace-ai', spell:MST, targets:[1], chain:VEIDOS, side:1, expected:null, fields:[MOUNTAIN,OBSIDIM]},
  {name:'gryphon-replace-player', spell:GRYPHON, chain:VEIDOS, side:0, expected:false, fields:[null,YAMI]},
  {name:'harpie-replace-ai', spell:HARPIE, chain:VEIDOS, side:1, expected:true, fields:[MOUNTAIN,OBSIDIM]}
];

export const fieldProtectionScenarios = [MULTI,AUTUMN].flatMap(protection =>
  [0,1].flatMap(ai => trials.map(trial => ({ ...trial, protection, ai,
    category:trial.chain ? 'chain' : trial.targets ? 'target' : 'untargeted' }))));

export async function playProtectionScenario(inputs,core,trial) {
  const { coreModule, resources } = inputs;
  const { OcgLocation:L, OcgMessageType:M, OcgPosition:P } = coreModule;
  const { protection, name, category, expected, ai, spell, chain, side } = trial;
  const messages = [], prompts = [];
  let nextChain = null, retryAttack = false;
  const game = new NativeDuelGame({
    onStateChange(state) {
      const prompt = state.pendingNativeDecision;
      if (prompt?.type === M.SELECT_EFFECTYN && prompt.code === protection && prompt.player === ai) {
        prompts.push({ ownFieldThreatened:Boolean((state.opponentFieldSpell?.nativeStatus ?? 0) & 0x1000) });
      }
    },
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      if (request.nativeKind === 'SELECT_CHAIN') {
        const index = prompt.selects.findIndex(c => c.code === nextChain);
        if (index < 0) return null;
        nextChain = null;
        return index;
      }
      if (request.nativeKind === 'SELECT_OPTION') return request.choices[side].value;
      if (request.nativeKind === 'SELECT_CARD') {
        const fields = request.candidates.filter(c => c.boardRef?.zoneType === 'field');
        if (fields.length) {
          const targets = retryAttack ? [1] : nextChain === null && chain === CYCLONE ? [side] : trial.targets;
          return targets.map(i => fields.find(c => c.boardRef.side === (i ? 'opponent' : 'player')).uid);
        }
        // Pick the first Field for Set Rotation or a discard for Twin Twisters.
        const index = prompt.selects.findIndex(c => c.code === (trial.set ? MOUNTAIN : MAGICIAN));
        if (index >= 0) return [request.candidates[index].uid];
      }
      if (request.multiple) return request.candidates.slice(0,request.minimum).map(c => c.uid);
      return request.choices[0].value;
    }
  },{
    rulesMode:'native', nativeResources:resources, seed:[1n,2n,3n,4n], teams:[team,team], aiDelay:0,
    validateDeck:() => ({valid:true, issues:[]}),
    runtimeOptions:{coreModule, createCore:() => core, onMessages:batch => messages.push(...batch)}
  });
  const add = (code, location, controller = 1-ai, sequence = 0, position = P.FACEUP_ATTACK) =>
    game.runtime.addCard({ code, controller, location, sequence, position });
  const fields = () => [game.playerFieldSpell?.id ?? null, game.opponentFieldSpell?.id ?? null];
  const play = code => game.playSpellTrap(game.playerHand.find(c=>c.id === code).uid,2);
  try {
    const base = [{id:MAGICIAN}];
    assert.equal(await game.initDecks(base,base,[],[],{ startingPlayer:ai ? 'player' : 'opponent' }), true);
    assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
    if (trial.set) {
      // Set after the AI's first turn so that it cannot activate the card early.
      add(ROTATION,L.HAND);
      add(MOUNTAIN,L.DECK);
      add(YAMI,L.DECK);
    } else {
      add(MOUNTAIN,L.SZONE,1-ai,5);
      add(YAMI,L.SZONE,ai,5);
    }
    add(protection,L.GRAVE,ai);
    add(spell,L.HAND);
    if (spell === TWIN) add(MAGICIAN,L.HAND);
    const followUp = expected !== true && trial.fields[1] !== null;
    if (followUp) add(MST,L.HAND);
    if (chain) add(chain,L.HAND);
    if (chain === VEIDOS) add(OBSIDIM,L.DECK);
    assert.equal(await game.start(),true);
    if (trial.set) assert.equal(await play(ROTATION),true);
    assert.deepEqual(fields(),[MOUNTAIN,YAMI]);
    assert.equal(game.opponentFieldSpell.isSetFaceDown,Boolean(trial.set));
    nextChain = chain;
    messages.length = 0;
    assert.equal(await play(spell),true);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.ok(!messages.some(m=>m.type === M.RETRY));
    const links = messages.filter(m=>m.type === M.CHAINING).map(m=>m.code);
    assert.deepEqual(links,chain ? [spell,chain] : [spell]);
    const solved = messages.filter(m=>m.type === M.CHAIN_SOLVED).map(m=>m.chain_size);
    assert.deepEqual(solved,chain ? [2,1] : [1]);
    if (chain) {
      const original = side ? YAMI : MOUNTAIN;
      const controller = side ? ai : 1-ai;
      const moves = messages.filter(m => m.type === M.MOVE);
      const lost = moves.find(m => m.card === original && m.from.location === L.SZONE
        && m.from.controller === controller && m.from.sequence === 5);
      assert.equal(lost?.to.location,chain === VEIDOS ? L.GRAVE : L.REMOVED);
      if (chain === VEIDOS) {
        assert.ok(lost.reason & 0x400); // Sent by the Field Zone replacement rule.
        assert.ok(moves.some(m => m.card === OBSIDIM && m.from.location === L.DECK &&
          m.to.location === L.SZONE && m.to.controller === controller && m.to.sequence === 5));
      }
    }
    const offered = messages.filter(m=>m.type === M.SELECT_EFFECTYN && m.code === protection && m.player === ai);
    assert.equal(offered.length,expected === null ? 0 : 1);
    const banished = game.opponentBanished.some(c=>c.id === protection);
    assert.equal(game.opponentGraveyard.some(c=>c.id === protection), !banished);
    const actual = offered.length ? banished : null;
    const final = fields();
    assert.deepEqual(prompts, expected === null ? [] : [{ ownFieldThreatened:expected }]);
    const ownFieldThreatened = prompts[0]?.ownFieldThreatened ?? null;
    let recovery = null;
    if (followUp) {
      // A genuine second removal must still be answerable with the saved card.
      retryAttack = true;
      const before = messages.length;
      assert.equal(await play(MST),true);
      assert.equal(game.nativeError,null);
      assert.deepEqual(game.runtime.errors,[]);
      const batch = messages.slice(before);
      assert.ok(!batch.some(m => m.type === M.RETRY));
      assert.ok(batch.some(m => m.type === M.CHAINING && m.code === MST));
      recovery = batch.some(m => m.type === M.MOVE && m.card === protection && m.from.controller === ai
        && m.from.location === L.GRAVE && m.to.location === L.REMOVED && m.reason === (0x1000000 | 0x40))
        && fields()[1] === trial.fields[1];
    }
    const passed = actual === expected && recovery !== false && trial.fields.every((id,i)=>final[i] === id);
    return { protection,name,category,ai,expected,actual,passed,links,solved,ownFieldThreatened,
      fields:final,recovery };
  } finally { game.dispose(); }
}

export async function auditFieldProtection(inputs,core,cases=fieldProtectionScenarios) {
  const scenarios = [], failures = [];
  for (const trial of cases) {
    const {name,protection,ai,category,expected} = trial;
    try {
      const row = await playProtectionScenario(inputs,core,trial);
      scenarios.push(row);
      if (!row.passed) failures.push({name,protection,ai,expected,actual:row.actual,fields:row.fields});
    } catch (error) {
      failures.push({name,protection,ai,error:String(error.stack).slice(0,450)});
      scenarios.push({name,protection,category,ai,expected,passed:false});
    }
  }
  return {ok:!failures.length, wasm:inputs.coreBuild.wasmSha256, passed:cases.length-failures.length,
    total:cases.length, failures,scenarios};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer,sync:true });
  const result = await auditFieldProtection(inputs,core);
  console.log(JSON.stringify(result,null,2));
  if (!result.ok) process.exitCode = 1;
}
