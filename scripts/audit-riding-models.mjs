import assert from 'node:assert/strict';
import * as T from 'three';
import { ridingMachines,runnerFamilies,runnerInventoryExceptions } from '../src/content/StarRidingCatalogue.js';
import { duelRunner } from '../src/ui/StarDuelRunner.js';

const rows=[],outlines=new Set();
for(const p of ridingMachines)for(const eco of [true,false]){
  const model=duelRunner(p.id,{eco});model.root.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model.root),size=bounds.getSize(new T.Vector3());
  let triangles=0,meshes=0,signature='';const geometries=new Set();
  model.root.traverse(o=>{
    if(!o.geometry)return;meshes++;geometries.add(o.geometry);
    const {position,normal}=o.geometry.attributes;
    assert.ok([...position.array,...normal.array].every(Number.isFinite),p.id);
    triangles+=(o.geometry.index?.count||position.count)/3;
    let sample=0;for(let i=0;i<position.count;i++)sample+=(i%31+1)*(position.getX(i)+3*position.getY(i)+7*position.getZ(i));
    signature+=position.count+':'+sample.toFixed(5)+'|';
  });
  if(eco)outlines.add(signature);
  const bytes=[...geometries].reduce((n,g)=>n+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)+(g.index?.array.byteLength||0),0);
  rows.push({id:p.id,name:p.name,owner:p.owner,series:p.series,family:p.family,kind:p.kind,quality:eco?'eco':'standard',
    source:p.reference,visualStatus:p.visualStatus,dimensionsEstimated:p.dimensionsEstimated,
    wheels:model.wheels.length,meshes,triangles,geometryBytes:bytes,
    bounds:{width:size.x,height:size.y,length:size.z,groundClearance:bounds.min.y},
    ...(p.id==='yusei-go'?{published:{length:2.7,height:1.95,wheelbase:2.05},calibrated:{length:size.z,height:bounds.max.y,wheelbase:model.wheels[1].position.z-model.wheels[0].position.z}}:{})});
  model.dispose();
}
console.log(JSON.stringify({version:45,models:ridingMachines.length,profiles:Object.keys(runnerFamilies).length,
  distinctOutlines:outlines.size,qualities:2,validModels:rows.length,certifiedVisualMatches:0,
  limits:'Geometric reconstructions. Published dimensions calibrated for Yusei Go. Other dimensions and surfaces remain estimates.',
  exceptions:runnerInventoryExceptions,rows},null,2));
