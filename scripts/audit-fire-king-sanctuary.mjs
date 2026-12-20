import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';

const SANCTUARY = 65305978, ISLAND = 57554544, SKY_BURN = 91703676;
const MOUNTAIN = 50913601, YAMI = 59197169, MAGICIAN = 46986414;
const MULTI = 885016, AUTUMN = 101403071;
const MST = 5318639, TWIN = 43898403, STORM = 19613556, HARPIE = 18144506;
const BARONG = 69000994, PONIX = 90681088, ULCANIX = 44455560, GARUNIX = 23015896;
const ASH = 14558127, PEGASUS = 27054370, AITSU = 48202661, RAT = 33112041;
const team = { startingLP:8000, startingDrawCount:0, drawCountPerTurn:0 };
// Restrict hands that could be summoned by the AI on turn one to the
// human opening turn, so the intended replacement choices are still offered.
const trials = [
  {name:'field',zone:[PEGASUS,AITSU],expected:AITSU},
  {name:'hand',hand:[PEGASUS,AITSU],expected:AITSU},
  {name:'ash',hand:[ASH,AITSU],expected:AITSU},
  {name:'ash-alt',hand:[14558128,AITSU],expected:AITSU},
  {name:'ponix',zone:[RAT,PONIX],expected:PONIX},
  {name:'barong',zone:[RAT,BARONG],deck:SKY_BURN,expected:BARONG},
  {name:'ulcanix',zone:[RAT,ULCANIX],deck:GARUNIX,expected:ULCANIX},
  {name:'ulcanix-hand',hand:[PEGASUS,ULCANIX],deck:GARUNIX,expected:ULCANIX,opening:true},
  {name:'ponix-hand',hand:[ASH,PONIX],expected:PONIX,opening:true},
  {name:'barong-hand',hand:[RAT,BARONG],deck:SKY_BURN,expected:BARONG,opening:true},
  {name:'mixed-ash',zone:[RAT],hand:[ASH],expected:RAT,mixed:true},
  {name:'mixed-attacker',zone:[PEGASUS],hand:[AITSU],expected:AITSU,mixed:true,opening:true},
  {name:'mixed-hand',zone:[AITSU],hand:[PEGASUS],expected:AITSU,mixed:true,opening:true},
  {name:'three-way',zone:[PEGASUS,RAT,ULCANIX],deck:GARUNIX,expected:ULCANIX}
];

const threats = [
  { spell:MST }, { spell:HARPIE }, { spell:TWIN,protection:MULTI }, { spell:STORM,protection:AUTUMN }
];
export const sanctuaryScenarios = trials.flatMap(trial => (trial.opening ? [1] : [0,1]).flatMap(ai =>
  (trial.mixed ? [false] : [false,true]).flatMap(reverse => threats.map(threat => ({
    ...trial,...threat,ai,reverse,
    zone:reverse ? trial.zone?.toReversed() : trial.zone,
    hand:reverse ? trial.hand?.toReversed() : trial.hand
  })))));
export async function playSanctuaryScenario(inputs,core,trial) {
  const {name,hand=[],zone=[],deck,spell,ai,expected,protection,reverse} = trial;
  const { coreModule, resources } = inputs;
  const { OcgLocation:L, OcgMessageType:M, OcgPosition:P } = coreModule;
  const messages = [], prompts = [];
  let second = false;
  const game = new NativeDuelGame({
    onStateChange(state) {
      const prompt = state.pendingNativeDecision;
      if (prompt?.player === ai && [M.SELECT_CARD,M.SELECT_EFFECTYN].includes(prompt.type)) {
        if (prompt.code === SANCTUARY && Number(prompt.description) === 96) prompts.push(SANCTUARY);
        if (Number(game.runtime.selectionHint?.id) === 521) prompts.push(prompt.selects.map(ref=>ref.code));
      }
    },
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      if (request.nativeKind === 'SELECT_CHAIN') return null;
      if (request.nativeKind === 'SELECT_CARD') {
        const fields = request.candidates.filter(c => c.boardRef?.zoneType === 'field');
        if (fields.length) {
          const targets = second || spell!==TWIN ? [1] : [0,1];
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
  const add = (code, location, controller = ai, sequence = 0, position = P.FACEUP_ATTACK) =>
    game.runtime.addCard({ code, controller, location, sequence, position });
  const fields = () => [game.playerFieldSpell?.id ?? null, game.opponentFieldSpell?.id ?? null];
  const play = code => game.playSpellTrap(game.playerHand.find(c=>c.id === code).uid,2);
  try {
    const base = [{id:MAGICIAN}];
    assert.equal(await game.initDecks(base,base,[],[],{ startingPlayer:ai ? 'player' : 'opponent' }), true);
    assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
    add(MOUNTAIN,L.SZONE,1-ai,5);
    // The AI otherwise activates Fire King Island on its own first turn,
    // before the test player can announce a destruction.
    const field = ai ? ISLAND : YAMI;
    add(field,L.SZONE,ai,5);
    add(SANCTUARY,L.SZONE);
    if (protection) add(protection,L.GRAVE);
    for(const [i,code] of zone.entries()) add(code,L.MZONE,ai,i);
    for(const code of hand) add(code,L.HAND);
    if (deck) add(deck,L.DECK);
    add(spell,L.HAND,1-ai);
    if (spell === TWIN) add(MAGICIAN,L.HAND,1-ai);
    if (protection) add(MST,L.HAND,1-ai);
    assert.equal(await game.start(),true);
    assert.deepEqual(fields(),[MOUNTAIN,field]);
    messages.length = prompts.length = 0;
    assert.equal(await play(spell),true);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    const destroyed = messages.filter(m=>m.type === M.MOVE && m.from.controller === ai
      && m.to.location === L.GRAVE && m.reason === (0x1000000 | 0x40 | 0x1));
    assert.equal(destroyed.length,1);
    const actual = destroyed[0].card;
    const final = fields();
    assert.deepEqual(final,[protection ? null : MOUNTAIN,field]);
    assert.equal(prompts[0],SANCTUARY);
    const offered = prompts[1];
    assert.deepEqual([...offered].sort(),[...hand,...zone].sort());
    assert.ok(offered.includes(actual));
    const before = messages.length;
    second = true;
    if (protection) {
      assert.ok(game.opponentGraveyard.some(c=>c.id === protection));
      assert.equal(await play(MST),true);
      assert.equal(fields()[1],field);
      assert.ok(messages.slice(before).some(m=>m.type === M.MOVE && m.card === protection &&
        m.from.location === L.GRAVE && m.to.location === L.REMOVED && m.reason === 0x1000040));
      assert.equal(prompts.length,2);
    }
    if ([PONIX,BARONG].includes(expected)) assert.equal(await game.changePhase('end'),true);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.ok(!messages.some(m=>m.type===M.RETRY));
    const links = messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const moves = messages.filter(m=>m.type === M.MOVE && m.to.controller === ai);
    const resolution = actual === ULCANIX ? moves.some(m=>m.card === GARUNIX && m.from.location === L.DECK
      && m.to.location === L.MZONE && m.to.position === P.FACEUP_DEFENSE) :
      actual === BARONG ? moves.some(m=>m.card === SKY_BURN && m.from.location === L.DECK && m.to.location === L.HAND) :
      actual === PONIX ? moves.some(m=>m.card === PONIX && m.from.location === L.GRAVE && m.to.location === L.HAND) : null;
    const trigger = [BARONG,PONIX,ULCANIX].includes(expected);
    const passed = actual === expected && (!trigger || (links.includes(expected) && resolution));
    const standby = [BARONG,PONIX].includes(expected);
    if (standby && actual === expected) {
      const start = messages.findIndex(m=>m.type === M.NEW_PHASE && m.phase === coreModule.OcgPhase.STANDBY);
      assert.ok(start >= 0);
      assert.ok(messages.findIndex(m=>m.type === M.CHAINING && m.code === expected)>start);
    }
    return {name,ai,reverse,spell,protection,expected,actual,offered,final,links,trigger,resolution,passed};
  } finally { game.dispose(); }
}

export async function auditSanctuary(inputs,core,cases=sanctuaryScenarios) {
  const scenarios = [], failures = [];
  for (const trial of cases) {
    const {name,spell,ai,reverse} = trial;
    try {
      const row = await playSanctuaryScenario(inputs,core,trial);
      scenarios.push(row);
      if (!row.passed) failures.push({name,spell,ai,reverse,expected:row.expected,actual:row.actual});
    } catch (error) {
      failures.push({name,spell,ai,reverse,error:String(error.stack).slice(0,480)});
      scenarios.push({name,spell,ai,reverse,passed:false});
    }
  }
  return {ok:!failures.length, wasm:inputs.coreBuild.wasmSha256, passed:cases.length-failures.length,
    total:cases.length, failures,scenarios};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer,sync:true });
  const result = await auditSanctuary(inputs,core);
  console.log(JSON.stringify(result,null,2));
  if (!result.ok) process.exitCode = 1;
}
