import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {decodeReplay} from '../src/core/native/NativeDuelReplay.js';
import {nativeRidingSites,encounterId,cityEntry,freshCircuit,circuitRevision,encodeCircuit} from '../src/content/StarCircuit.js';
import {encodeDuelSave,readDuelSave} from '../src/ui/DuelResume.js';
import {encodeTransfer,readTransfer,verifyTransfer} from '../src/ui/DuelTransfer.js';

const [input,output]=process.argv.slice(2);
if(!input||!output)throw new Error('Provide a genuine native Riding attack checkpoint and an output path.');
const fixture=decodeReplay(await readFile(input,'utf8'));
const {resources,coreModule,initializer}=await loadNativeAuditInputs();
const version=fixture.record.riding?.format==='riding-anime-1'?1:2;
const id=encounterId(nativeRidingSites[version-1],'synchronization'),mission=cityEntry(id),circuit=freshCircuit();circuit.intro=true;
const record=fixture.record;
const raw=encodeDuelSave({record,turn:fixture.turn??3,mode:'strict',deck:'kaiba',difficulty:mission.aiDifficulty,match:null,clock:null,
  campaign:{id,stake:0,round:0,revision:circuitRevision(circuit),resultId:'riding-v47-render-'+version},startedAt:Date.now(),savedAt:Date.now()});
assert.equal(readDuelSave(raw).record.riding.format,'riding-anime-'+version);
const transfer=encodeTransfer(raw,{circuit}),bundle=readTransfer(transfer);
const ridingFetch=async url=>new Response(await readFile(new URL('../public'+url,import.meta.url)));
await verifyTransfer(bundle,resources,{ridingFetch,runtimeOptions:{coreModule,initializer}});
const sample={city:encodeCircuit(circuit),duel:raw,summary:{version,turn:fixture.turn??3,responses:record.steps.length,nativeTransferVerified:true}};
await writeFile(output,JSON.stringify([sample],null,2));
await writeFile(output+'.portable.json',transfer);
console.log(JSON.stringify(sample.summary));
