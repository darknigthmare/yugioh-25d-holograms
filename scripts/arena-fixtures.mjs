import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { play,plans } from './audit-star-signatures.mjs';
import { airSites,venues,circuitRevision,encounterId,encodeCircuit,gate,freshCircuit,readCircuit,
  outposts,changePassage,cityEntry } from '../src/content/StarCircuit.js';
import { seriesProgress } from '../src/content/StraitFinals.js';
import { duelHarness } from './star-duel-audit-harness.mjs';
import { readDuelSave } from '../src/ui/DuelResume.js';

// Only the shuffle and the opening choices are fixed. Each checkpoint
// must replay on the real WASM engine before any tap is tested.
const inputs=await loadNativeAuditInputs();
const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
const samples=[];
const pilot=outposts[0],first=freshCircuit();
first.spot=gate(pilot);
first.discoveries.push(pilot.site.id);
const {playRound}=await duelHarness([pilot]);
const {next}=await playRound(first,pilot,[...plans[0],131071]);
for(const step of ['accept','tide','finish'])assert.ok(changePassage(next,step,{first:true,manifest:true}));
const island=cityEntry(seriesProgress(next).next.key+plans[0][0]).venue;
for(const [site,plan,seed] of [[venues[0],plans[0],131071],[airSites[0],plans[2],131071],
  [airSites[0],plans[4],131071],[venues[5],plans[0],131393],[island,plans[0],131071],
  [island,plans[2],131096]]){
  const state=site===island?next:freshCircuit(),deck=plan[0],id=encounterId(site,deck);
  state.intro=true;
  if(site!==island){
    state.spot=gate(site);
    if(!site.flight)state.deck=deck;
  }
  const campaign={id,stake:site.flight||site.heat?0:1,round:state.history.length,resultId:'arena-'+id,revision:circuitRevision(state)};
  const city=encodeCircuit(state);
  assert.ok(readCircuit(city));
  const result=await play(inputs,core,state,campaign,[...plan,seed],'combat');
  assert.equal(result.impact,site!==venues[5]&&!(site===island&&plan===plans[0]));
  const duel=result.text;
  const save=readDuelSave(duel);
  assert.equal(save.campaign.id,id);
  const scene=site.flight?'airship':site===island?'coast':'centre';
  samples.push({scene,id,city,duel,impact:result.impact});
}
console.log(JSON.stringify(samples));
