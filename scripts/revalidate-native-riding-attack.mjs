import assert from 'node:assert/strict';
import {readFile,writeFile,copyFile,constants} from 'node:fs/promises';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {loadNativeRidingResources,NATIVE_RIDING_ASSET_HASHES} from '../src/core/native/NativeRidingAssets.js';
import {NativeRidingGame} from '../src/core/native/NativeRidingGame.js';
import {NATIVE_RIDING_CORRECTION_REVISION} from '../src/core/native/NativeRidingScriptCorrections.js';
import {buildNativeRidingDeck} from '../src/content/NativeRidingDecks.js';
import {encodeReplay,decodeReplay,replayRevision} from '../src/core/native/NativeDuelReplay.js';

const path=process.argv[2]??'/workspace/v47-qa/riding/riding-attack.json';
const artifact=decodeReplay(await readFile(path,'utf8')),inputs=await loadNativeAuditInputs();
const fetch=async u=>new Response(await readFile(new URL('../public'+u,import.meta.url),'utf8'));
const resources=await loadNativeRidingResources({nativeResources:inputs.resources,fetch});
const player=buildNativeRidingDeck('synchron'),opponent=buildNativeRidingDeck('resonator');
assert.deepEqual(artifact.main,[player.main.map(c=>Number(c.id)),opponent.main.map(c=>Number(c.id))]);
assert.deepEqual(artifact.extra,[player.extra.map(c=>Number(c.id)),opponent.extra.map(c=>Number(c.id))]);
assert.ok(!artifact.main.flat().includes(100100525));assert.ok(!artifact.extra.flat().includes(100100525));
assert.equal(artifact.record.riding.format,'riding-anime-2');
const oldRevision=artifact.record.revision,oldAssets=Object.values(NATIVE_RIDING_ASSET_HASHES).join('/');
assert.ok([oldAssets,resources.ridingAssetRevision].includes(artifact.record.riding.assets));
// Only this QA checkpoint is migrated, after proving its exact Decks and replay.
const record={...artifact.record,riding:{...artifact.record.riding,assets:resources.ridingAssetRevision},
  revision:replayRevision({...resources,replayProfile:'riding-anime-2/'+resources.ridingAssetRevision})};
const journal=[];const game=new NativeRidingGame({}, {ridingVersion:2,nativeResources:resources,aiDelay:0,
  runtimeOptions:{coreModule:inputs.coreModule,initializer:inputs.initializer,onMessages:b=>journal.push(...b)}});
try{
  assert.equal(await game.initDecks(player.main,opponent.main,player.extra,opponent.extra,{startingPlayer:'player',replay:record}),true);
  assert.equal(await game.start(),true);assert.deepEqual(game.runtime.errors,[]);
  assert.equal(game.turnCount,artifact.turn);assert.equal(game.playerLP,artifact.playerLP);assert.equal(game.opponentLP,artifact.opponentLP);
  const attack=artifact.attack.attacker,entry=game.getMonsterEntry('player',attack);
  assert.ok(entry);assert.equal(entry.card.id,attack.id);assert.equal(entry.card.currentAtk,attack.attack);
  assert.ok(game.getAvailableActions().attackCardUids.includes(entry.card.uid));
  assert.equal(encodeReplay(journal),encodeReplay(artifact.journal));
  try{await copyFile(path,path.replace(/\.json$/,'-before-panic-fix.json'),constants.COPYFILE_EXCL);}catch(e){if(e.code!=='EEXIST')throw e;}
  await writeFile(path,encodeReplay({...artifact,record,journal,revalidatedWithCorrection:NATIVE_RIDING_CORRECTION_REVISION,priorRevision:oldRevision}));
  console.log(JSON.stringify({file:path,correction:NATIVE_RIDING_CORRECTION_REVISION,responses:record.steps.length,journal:journal.length,turn:game.turnCount,attack:attack.id,replayed:true,unmodifiedTrace:true}));
}finally{game.dispose();}
