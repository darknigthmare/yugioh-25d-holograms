// CPU-only comparison of old/current owned geometry; no renderer or game state.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {DUELIST_AVATARS} from '../src/content/DuelistAvatarCatalog.js';
import {createDuelistAvatarModel as current} from '../src/ui/DuelistAvatarModels.js';

const root=new URL('../',import.meta.url),file='src/ui/DuelistAvatarModels.js';
const beforeSource=process.env.YGO_AVATAR_BASELINE
 ?readFileSync(process.env.YGO_AVATAR_BASELINE,'utf8')
 :execFileSync('git',['show','bf00051:'+file],{cwd:fileURLToPath(root),encoding:'utf8'});
const code=beforeSource.replace(/from\s+(['"])([^'"]+)\1/g,(match,quote,path)=>{
 const url=path==='three'?new URL('node_modules/three/build/three.module.js',root):new URL(path,new URL(file,root));
 return 'from '+JSON.stringify(url.href);
});
const {createDuelistAvatarModel:previous}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const startingSource=sha(readFileSync(new URL(file,root)));
function fingerprint(factory,id){
 const actor=factory(id),hash=createHash('sha256');let triangles=0;
 try{
  hash.update(JSON.stringify({parts:actor.group.userData.partNames,scale:actor.group.scale.toArray()}));
  actor.group.traverse(mesh=>{
   if(!mesh.geometry)return;
   hash.update(mesh.name);
   for(const [name,attribute]of Object.entries(mesh.geometry.attributes)){hash.update(name);hash.update(new Uint8Array(attribute.array.buffer,attribute.array.byteOffset,attribute.array.byteLength));}
   if(mesh.geometry.index)hash.update(new Uint8Array(mesh.geometry.index.array.buffer));
   const m=mesh.material;hash.update(JSON.stringify({type:m.type,metalness:m.metalness,roughness:m.roughness,opacity:m.opacity,side:m.side,transparent:m.transparent,vertexColors:m.vertexColors}));
   triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
  });
  return {sha256:hash.digest('hex'),triangles};
 }finally{actor.dispose();}
}
const rows=[];
for(const {id}of DUELIST_AVATARS){const before=fingerprint(previous,id),after=fingerprint(current,id);rows.push({id,before,after,unchanged:before.sha256===after.sha256});}
const changed=rows.filter(r=>!r.unchanged).map(r=>r.id).sort();assert.deepEqual(changed,['atem','joey','kaiba','yugi']);
assert.equal(sha(readFileSync(new URL(file,root))),startingSource,'Source changed during preservation audit');
const report={ok:true,baseline:'bf00051',scope:'Static owned geometry, part names, root scale and material properties; CPU only',avatars:rows.length,preserved:rows.filter(r=>r.unchanged).length,changed,sourceSha256:startingSource,baselineSourceSha256:sha(beforeSource),rows};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({ok:true,avatars:report.avatars,preserved:report.preserved,changed}));
