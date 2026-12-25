import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';

const MULTI = 885016, AUTUMN = 101403071, HUGIN = 55990317, SKY_BURN = 91703676;
const MOUNTAIN = 50913601, ISLAND = 57554544, MAGICIAN = 46986414, CURTAIN = 53167658;
const GRYPHON = 34370473, HARPIE = 18144506, STORM = 19613556, MST = 5318639, TWIN = 43898403;
const BALELYNX = 14812471, SANCTUARY = 1295111;
const team = { startingLP:8000, startingDrawCount:0, drawCountPerTurn:0 };
// Test both registration orders and both starting players. Every scenario
// also plays a genuine follow-up MST on the AI's Field after resolution.
const trials = [
  { first:HUGIN, field:ISLAND, label:'hugin' },
  { first:SKY_BURN, field:ISLAND, label:'fire-king' },
  { first:BALELYNX, field:SANCTUARY, label:'salamangreat' },
  { first:CURTAIN, field:SANCTUARY, label:'curtain' }
];
const threats = [
  { spell:STORM, kind:'heavy-storm', both:true },
  { spell:TWIN, kind:'twin-twisters', both:true },
  { spell:HARPIE, kind:'harpie' },
  { spell:GRYPHON, kind:'gryphon', rival:true }
];
export const rivalScenarios = [MULTI,AUTUMN].flatMap(protection => [0,1].flatMap(ai =>
  [false,true].flatMap(reverse => trials.flatMap(trial => threats.map(threat => ({
    ...trial,...threat,protection,ai,reverse,name:trial.label+'-'+threat.kind
  }))))));

export async function playRivalScenario(inputs,core,trial) {
  const {protection,ai,first,spell,reverse,both,rival,field,name} = trial;
  const { coreModule, resources } = inputs;
  const { OcgLocation:L, OcgMessageType:M, OcgPosition:P } = coreModule;
  const messages = [], prompts = [];
  let retryAttack = false;
  const game = new NativeDuelGame({
    onStateChange(state) {
      const prompt = state.pendingNativeDecision;
      if (prompt?.type === M.SELECT_EFFECTYN && prompt.player === ai) {
        const card = state.opponentFieldSpell;
        prompts.push({ id:prompt.code, desc:Number(prompt.description),status:card?.nativeStatus, reason:card?.nativeQuery?.reason });
      }
    },
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      if (request.nativeKind === 'SELECT_CHAIN') return null;
      if (request.nativeKind === 'SELECT_CARD') {
        const fields = request.candidates.filter(c => c.boardRef?.zoneType === 'field');
        if (fields.length) {
          const targets = retryAttack ? [1] : spell===TWIN ? [0,1] : [1];
          return targets.map(i => fields.find(c => c.boardRef.side === (i ? 'opponent' : 'player')).uid);
        }
        const index = prompt.selects.findIndex(c => c.code === MAGICIAN);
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
    add(MOUNTAIN,L.SZONE,1-ai,5);
    add(field,L.SZONE,ai,5);
    const addFirst = () => add(first,first === HUGIN ? L.MZONE : L.GRAVE,ai);
    if (!reverse) addFirst();
    add(protection,L.GRAVE,ai);
    if (reverse) addFirst();
    add(spell,L.HAND);
    if (spell === TWIN) add(MAGICIAN,L.HAND);
    add(MST,L.HAND);
    assert.equal(await game.start(),true);
    assert.deepEqual(fields(),[MOUNTAIN,field]);
    messages.length = 0;
    assert.equal(await play(spell),true);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.ok(!messages.some(m=>m.type === M.RETRY));
    assert.deepEqual(messages.filter(m=>m.type === M.CHAINING).map(m=>m.code),[spell]);
    assert.deepEqual(messages.filter(m=>m.type === M.CHAIN_SOLVED).map(m=>m.chain_size),[1]);
    const used = batch => batch.filter(m=>m.type===M.MOVE && m.from.controller===ai
      && m.to.location===L.REMOVED && [protection,first].includes(m.card)).map(m=>m.card);
    // Generic protection covers BOTH Fields simultaneously. A previously
    // resolved, controller-only replacement leaves only the rival eligible.
    const specific = first !== CURTAIN && !reverse;
    const competing = Boolean(specific && both);
    if (competing) {
      // The core restores the previous reason immediately, then clears the
      // confirmed flag later. The second offer concerns only the other side.
      assert.deepEqual(prompts.map(p=>p.id),[first,protection]);
      assert.ok(prompts.every(p=>p.status & 0x1000));
      assert.deepEqual(prompts.map(p=>p.reason),[0x40,0]);
    }
    const offered = prompts.map(p=>p.id);
    const curtainOffered = offered.includes(CURTAIN);
    const expected = rival ? [] : [specific ? first : protection];
    const expectedFields = [rival || (both && specific) ? null : MOUNTAIN,field];
    const actual = used(messages);
    const final = fields();
    const recoveryExpected = rival ? [specific ? first : protection] :
      first === CURTAIN ? [] : [specific ? protection : first];
    const before = messages.length;
    const choicesBefore = prompts.length;
    retryAttack = true;
    assert.equal(await play(MST),true);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    const batch = messages.slice(before);
    assert.ok(!batch.some(m=>m.type===M.RETRY));
    assert.ok(batch.some(m=>m.type===M.CHAINING && m.code===MST));
    const recovery = used(batch);
    const followUps = batch.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    assert.deepEqual(followUps,field === ISLAND && !fields()[1] ? [MST,ISLAND] : [MST]);
    assert.deepEqual(batch.filter(m=>m.type===M.CHAIN_SOLVED).map(m=>m.chain_size),followUps.map(()=>1));
    assert.ok(messages.filter(m=>m.type===M.MOVE && m.from.controller===ai
      && m.to.location===L.REMOVED && [protection,first].includes(m.card))
      .every(m=>m.from.location===(m.card===HUGIN ? L.MZONE : L.GRAVE) && m.to.controller===ai &&
        m.reason===(m.card===SKY_BURN ? 0x40 : 0x1000040)));
    const saved = fields()[1]===field;
    const same = (a,b) => a.length===b.length && a.every((v,i)=>v===b[i]);
    const passed = same(expected,actual) && same(expectedFields,final)
      && same(recoveryExpected,recovery) && saved===Boolean(recoveryExpected.length);
    return {name,first,protection,ai,spell,reverse,competing,curtainOffered,
      prompts:prompts.slice(0,choicesBefore),expected,actual,expectedFields,final,
      recoveryExpected,recovery,saved,followUps,passed};
  } finally { game.dispose(); }
}

export async function auditFieldRivals(inputs,core,cases=rivalScenarios) {
  const scenarios = [], failures = [];
  for (const trial of cases) {
    const {name,protection,ai,reverse} = trial;
    try {
      const row = await playRivalScenario(inputs,core,trial);
      scenarios.push(row);
      if (!row.passed) failures.push({name,protection,ai,reverse,expected:row.expected,actual:row.actual});
    } catch (error) {
      failures.push({name,protection,ai,reverse,error:String(error.stack).slice(0,480)});
      scenarios.push({name,protection,ai,reverse,passed:false});
    }
  }
  return {ok:!failures.length, wasm:inputs.coreBuild.wasmSha256, passed:cases.length-failures.length,
    total:cases.length, failures,scenarios};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer,sync:true });
  const result = await auditFieldRivals(inputs,core);
  console.log(JSON.stringify(result,null,2));
  if (!result.ok) process.exitCode = 1;
}
