import test from 'node:test';
import assert from 'node:assert/strict';
import { sanctuaryReplacementPlayer, sanctuaryReplacementTarget } from '../src/core/native/NativeFieldProtection.js';
import { NativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { sanctuaryScenarios, playSanctuaryScenario } from '../scripts/audit-fire-king-sanctuary.mjs';

const inputs = await loadNativeAuditInputs();
const C = inputs.coreModule;
const core = await C.default({ ...inputs.initializer,sync:true });
const { OcgMessageType:M, OcgResponseType:R, OcgProcessResult:S } = C;
const offer = { type:M.SELECT_EFFECTYN, code:65305978, location:8, sequence:0,
  controller:0, player:0, description:96n,position:1 };
const accept = { type:R.SELECT_EFFECTYN, yes:true };
const monster = (code,sequence) => ({ code,location:4,controller:0,sequence,position:1 });
const prompt = { type:M.SELECT_CARD, min:1,max:1,can_cancel:false,player:0,
  selects:[monster(27054370,0),monster(90681088,1)] };
const options = { sanctuaryPlayer:0,selectionHint:521n,cardReader:code=>inputs.resources.cards.get(code) };

test('only a real Sanctuary replacement and its accepted player are remembered', () => {
  for (const change of [{code:53167658},{type:M.SELECT_YESNO},{location:16},{controller:1},
    {description:0n},{overlay_sequence:0}]) {
    assert.equal(sanctuaryReplacementPlayer({...offer,...change},accept,C),null);
  }
  assert.equal(sanctuaryReplacementPlayer(offer,{...accept,yes:false},C),null);
  assert.equal(sanctuaryReplacementPlayer(offer,{...accept,type:R.SELECT_YESNO},C),null);
  assert.equal(sanctuaryReplacementPlayer(offer,accept,C),0);
});

test('one accepted offer survives a budget yield, expires after one choice and resets on intervening events', () => {
  for (const intervening of [null,M.NEW_TURN,M.CHAIN_SOLVED,M.MOVE]) {
    const hint = {type:M.HINT,hint_type:C.OcgHintType.SELECTMSG,hint:521n,player:0};
    const batches = [[hint],[prompt]];
    if (intervening) batches[0].unshift({type:intervening});
    const runtime = new NativeDuelRuntime({
      duelSetResponse(){}, duelProcess:()=>batches.length === 2 ? S.CONTINUE : S.WAITING,
      duelGetMessage:()=>batches.shift(),destroyDuel(){}
    },C,{});
    runtime.handle = 1;
    runtime.started = true;
    runtime.pendingPrompt = offer;
    runtime.respond(accept);
    assert.equal(runtime.sanctuaryPlayer,0);
    assert.equal(runtime.advance({maxSteps:1}).prompt,null);
    assert.equal(runtime.advance({maxSteps:1}).prompt,prompt);
    assert.equal(runtime.sanctuaryPlayer,intervening ? null : 0);
    runtime.respond({type:R.SELECT_CARD,indicies:[1]});
    assert.equal(runtime.sanctuaryPlayer,null);
    runtime.pendingPrompt = offer;
    runtime.respond(accept);
    runtime.close();
    assert.equal(runtime.sanctuaryPlayer,null);
  }
});

test('shared replacement hints do not change another card or player’s selection', () => {
  const neverRead = () => assert.fail('Out-of-scope card data read');
  for (const change of [{selectionHint:501n},{sanctuaryPlayer:1},{sanctuaryPlayer:null}]) {
    assert.equal(sanctuaryReplacementTarget(prompt,{...options,...change,cardReader:neverRead}),null);
  }
  for (const ref of [{controller:1},{location:1},{location:16},{position:8},{overlay_sequence:0}]) {
    const blocked = {...prompt.selects[1],...ref,get code(){return neverRead();}};
    assert.equal(sanctuaryReplacementTarget({...prompt,selects:[prompt.selects[0],blocked]},
      {...options,cardReader:neverRead}),null);
  }
  assert.deepEqual(sanctuaryReplacementTarget(prompt,options),[1]);
  assert.deepEqual(sanctuaryReplacementTarget({...prompt,selects:prompt.selects.toReversed()},options),[0]);
});

test('duplicate printed cards preserve the original offered order', () => {
  const selects = [monster(27054370,0),monster(27054370,1)];
  assert.deepEqual(sanctuaryReplacementTarget({...prompt,selects},options),[0]);
});

test('all 168 scenarios are distinct and split evenly across single and successive removals', () => {
  assert.equal(sanctuaryScenarios.length,168);
  assert.equal(sanctuaryScenarios.filter(c=>c.protection).length,84);
  const keys = sanctuaryScenarios.map(c=>[c.name,c.spell,c.ai,c.reverse].join('/'));
  assert.equal(new Set(keys).size,168);
});

// One native case per choice family. Run scripts/audit-fire-king-sanctuary.mjs
// for the full matrix of both orders, starting players and four spells.
for (const name of new Set(sanctuaryScenarios.map(c=>c.name))) {
  const trial = sanctuaryScenarios.find(c=>c.name===name && c.spell===43898403);
  test('Fire King Sanctuary · ' + name,async () => {
    const row = await playSanctuaryScenario(inputs,core,trial);
    assert.equal(row.actual,trial.expected);
    if (row.trigger) assert.equal(row.resolution,true);
    assert.equal(row.passed,true);
  });
}
