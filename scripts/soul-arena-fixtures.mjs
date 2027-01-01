import assert from 'node:assert/strict';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {play,plans} from './audit-star-signatures.mjs';
import {seeds} from './audit-star-rematches.mjs';
import {soulSites,encounterId,encodeCircuit,freshCircuit,circuitRevision} from '../src/content/StarCircuit.js';
import {readDuelSave} from '../src/ui/DuelResume.js';
const inputs=await loadNativeAuditInputs(),core=await inputs.coreModule.default({...inputs.initializer,sync:true}),samples=[];
for(const [i,site] of soulSites.entries()){
 const state=freshCircuit();state.intro=true;
 const id=encounterId(site,plans[i][0]),campaign={id,stake:0,round:0,resultId:'arena-'+id,revision:circuitRevision(state)};
 const city=encodeCircuit(state),result=await play(inputs,core,state,campaign,[...plans[i],seeds[[3,5,8][i]][i]],'combat');
 assert.equal(readDuelSave(result.text).campaign.id,id);
 samples.push({scene:'soul',id,city,duel:result.text,impact:result.impact});
}
assert.ok(samples.some(s=>s.impact),'At least one confirmed impact is required for the replay audit');
samples.sort((a,b)=>Number(b.impact)-Number(a.impact));
console.log(JSON.stringify(samples));
