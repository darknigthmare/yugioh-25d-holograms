// Check the packaged source bytes over HTTP; this is not a fidelity score.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=resolve(root,process.argv[2]??'dist'),base=process.argv[3]??'http://127.0.0.1:5337';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex'),entries=new Map();
const game=JSON.parse(await readFile(resolve(root,'docs/audits/artifacts/token-game-references-v49.json')));
for(const row of game.entries)entries.set(row.assetPath,row.sha256);
const places=['/places/battle-city/Tablet-of-Lost-Memories.jpg','/places/battle-city/Oceanworldsign.png','/places/runners/Ren_rescues_Sora.png'];
const fields=(await readdir(resolve(root,'public/environments/field-art'))).map(name=>'/environments/field-art/'+name);
for(const path of [...places,...fields])entries.set(path,hash(await readFile(resolve(root,'public'+path))));
const manifest=JSON.parse(await readFile(resolve(root,'docs/audits/artifacts/multireference-monsters-2026-10-13/card-reference-manifest.json')));
const assets=await readdir(resolve(dir,'assets'));
for(const row of manifest.filter(entry=>!entry.canonical)){
  // This distant art ID is deliberately served from the existing public copy.
  const paths=row.artId===36996508?['/artwork/36996508.jpg']:row.local.startsWith('public/')?['/'+row.local.slice(7)]
    :assets.filter(name=>name.startsWith(row.artId+'-')&&name.endsWith('.jpg')).map(name=>'/assets/'+name);
  if(paths.length!==1)throw Error('Ambiguous compiled artwork '+row.artId);
  entries.set(paths[0],row.sha256);
}
const rows=[];
for(const [path,sha256] of entries){
  const response=await fetch(base.replace(/\/$/,'')+path);
  if(!response.ok)throw Error(path+' '+response.status);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(hash(bytes)!==sha256)throw Error('Changed source bytes: '+path);
  rows.push({path,bytes:bytes.length,sha256});
}
const report={passed:true,compiledHTTPResources:rows.length,fieldJPEGs:fields.length,tokenGamePNGs:game.sourceFiles,
  distinctTokenGameContents:game.uniqueSourceContents,
  placeSources:places.length,alternateArtworks:manifest.filter(row=>!row.canonical).length,
  indexSha256:hash(await readFile(resolve(dir,'index.html'))),rows};
if(process.argv[4])await writeFile(process.argv[4],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,rows:undefined}));
