import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { preference,cityQualityKey,islandQualityKey,sceneBytes,cityProfile,citySurvey,readSurvey,benchmarkViews,surveyTable } from '../src/ui/StarCityProfile.js';
import { citySigns } from '../src/ui/StarCitySigns.js';

function fakeStage(mode='adaptive'){
  const gl={getExtension:n=>n==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:1}:null,
    getParameter:()=> 'ANGLE (Software Rasterizer)'};
  const dimensions={width:1280,height:800,dpr:1.75};
  const measurements={mode,width:899,height:600,detail:3,shadows:false,calls:47,triangles:46110,geometries:26,textures:9};
  return {context:()=>gl,metrics:()=>measurements,viewport:()=>({...dimensions}),geometryBytes:()=>4096,dimensions,measurements};
}
test('player rendering preference is scoped to the city and survives blocked storage',()=>{
  assert.equal(preference({get localStorage(){throw new Error('denied');}}),null);
  const device={localStorage:{getItem:key=>({[cityQualityKey]:'adaptive',[islandQualityKey]:'ultra'})[key]}};
  assert.equal(preference(device),'adaptive');
  assert.equal(preference(device,islandQualityKey),'ultra');
  for(const key of ['ultra','adaptive','standard','eco','prototype','__proto__',null]){
    const value=preference({localStorage:{getItem:k=>k===cityQualityKey?key:'eco'}});
    assert.equal(value,['ultra','adaptive','standard','eco'].includes(key)?key:null);
  }
});
test('shared geometry buffers and attributes are counted once by backing store',()=>{
  const geometry=new T.BoxGeometry(1,1,1),scene=new T.Scene();
  const count=()=>sceneBytes(scene);
  scene.add(new T.Mesh(geometry));
  const size=count();
  assert.ok(size>0);
  geometry.setAttribute('copy',geometry.attributes.position);
  scene.add(new T.Mesh(geometry));
  assert.equal(count(),size);
  const batch=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),8);
  batch.setColorAt(0,new T.Color(0xffffff));
  scene.add(batch);
  assert.equal(count(),size+8*(16+3)*4);
});
test('profile counts elapsed frames and extrema even when GPU queries are unavailable',()=>{
  const stage=fakeStage();
  const profile=cityProfile(stage,60);
  for(const time of [0,20,20,36]){
    profile.begin();
    assert.equal(profile.end(time),null);
    stage.measurements.calls--;
  }
  profile.begin();
  const data=profile.end(70);
  assert.equal(data.max.calls,47);
  assert.equal(data.frame.frames,3);
  assert.equal(data.frame.elapsedMs,70);
  assert.equal(data.frame.p95Ms,34);
  assert.equal(data.geometryBufferBytes,4096);
  assert.equal(data.gpu,null);
  profile.dispose();
});
test('slow adaptation reports all buffer sizes actually measured and primes the fifth render',()=>{
  const stage=fakeStage(),survey=citySurvey(stage);
  const frame=(detail,width,height)=>Object.assign(stage.measurements,{detail,width,height,shadows:detail<3});
  for(let i=0;i<5;i++){
    if(i===4)frame(3,410,266);
    assert.equal(survey.end(220*i),null);
    assert.equal(survey.progress,0);
  }
  for(let i=5;i<=8;i++)survey.end(i*220);
  assert.equal(survey.progress,660/2500);
  survey.dispose();
  const profile=cityProfile(stage,60);
  for(let i=0;i<3;i++)assert.equal(profile.end(i*20),null);
  frame(2,512,333);
  const summary=profile.end(60);
  assert.equal(summary.includesShadowPass,true);
  assert.deepEqual(summary.settings,[
    {detail:3,width:410,height:266,shadows:false,samples:3},
    {detail:2,width:512,height:333,shadows:true,samples:1}
  ]);
  assert.equal(summary.width,512);
  profile.dispose();
});
test('the four camera measurements round-trip and reject a partial, malformed or reordered comparison',()=>{
  const stage=fakeStage(),survey=citySurvey(stage);
  let sample;
  for(let i=0;i<180&&!sample;i++){
    survey.begin();
    sample=survey.end(i*100);
  }
  assert.equal(sample.runs.length,4);
  assert.equal(sample.backend,'software');
  assert.equal(survey.progress,4);
  assert.deepEqual(sample.runs.map(r=>r.shot),benchmarkViews.map(v=>v.shot));
  for(const run of sample.runs){
    assert.equal(run.frame.elapsedMs,2500);
    assert.equal(run.frame.fps,10);
    assert.equal(run.frame.frames,25);
  }
  const parse=v=>readSurvey(JSON.stringify(v));
  const safe=parse({...sample,extra:'<img onerror=run()>'});
  assert.equal(safe.runs[1].frame.fps,10);
  assert.ok(!JSON.stringify(safe).includes('img'));
  const markup=surveyTable(sample,safe);
  assert.match(markup,/rendu logiciel/);
  assert.doesNotMatch(markup,/ANGLE|conditions diffèrent/);
  for(const change of [
    r=>r.runs.pop(),r=>r.runs.reverse(),r=>r.viewport.dpr=-1,r=>r.mode='__proto__',
    r=>r.backend='dedicated',r=>r.runs[2].max.calls=0,r=>r.runs[2].frame.elapsedMs=2480,
    r=>r.runs[0].frame.p95Ms='<script>',r=>r.runs[0].frame.fps=Infinity,
    r=>r.runs[0].frame.frames=2,r=>r.runs[1].light='night',r=>r.runs[2].shot='bay'
  ]){
    const row=structuredClone(sample);
    change(row);
    assert.equal(parse(row),null);
  }
  assert.equal(readSurvey('{}'+' '.repeat(65536)),null);
  assert.equal(readSurvey('{'),null);
  for(const key of ['width','height','dpr']){
    const second=fakeStage(),probe=citySurvey(second);
    for(let i=0;i<39;i++)assert.equal(probe.end(i*100),null);
    second.dimensions[key]++;
    assert.deepEqual(probe.end(4050),{changed:true});
    probe.dispose();
  }
  survey.dispose();
});
test('the city signage atlas stays within the maximum supported texture dimensions',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'document');
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]||(()=>{})});
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>ctx})}});
  try{
    for(const max of [2048,4096])for(const eco of [true,false]){
      const stage=new T.Scene();
      const labels=citySigns(stage,eco,max);
      for(let j=0;j<196;j++)labels.addLabel(j,1,-7,4,.72,'Station '+j,0xa0f3ff);
      const atlas=labels.finish();
      assert.equal(stage.children.length,1);
      assert.equal(stage.children[0].geometry.index.count,6*196);
      assert.ok(atlas.image.width<=max&&atlas.image.height<=max);
      assert.ok(atlas.image.width>=1500);
    }
  }finally{
    if(old)Object.defineProperty(globalThis,'document',old);
    else delete globalThis.document;
  }
});
