import test from 'node:test';
import assert from 'node:assert/strict';
import { Color, DynamicDrawUsage, Group, Raycaster, Vector3 } from 'three';
import { lifeDisplay } from '../src/ui/ArenaInlay.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';

const numerals=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
const dark=0x0d1d32, aqua=0x9ffff6, yellow=0xffd48d, red=0xff7357, pink=0xff72ce;
const colour=new Color();
const hex=(lamp,i)=>colour.fromBufferAttribute(lamp.geometry.attributes.color,i).getHex();

function arena(t,eco=false){
  const view=new RealDuelScene3D();
  view.eco=eco;
  view._createScene();
  t.after(()=>view.dispose());
  const console=view.scene.getObjectByName('opponent-console');
  console.updateMatrixWorld(true);
  return {view,console,lamp:console.getObjectByName('public-life-lamps')};
}

// Read actual front faces in the player's left-to-right order, including
// the console shell and unlit decorations as potential obstructions.
function screen(console,lamp,eye=new Vector3(0,12,17)){
  const ray=new Raycaster(),point=new Vector3();
  return Array.from({length:8},(_,i)=>
    [[0,.355],[.181,.175],[.181,-.175],[0,-.355],[-.181,-.175],[-.181,.175],[0,0]].map(([dx,dy])=>{
      point.set((3.5-i)*.54-dx,4.48+dy,.047-dy*.08).applyMatrix4(lamp.matrixWorld);
      ray.set(eye,point.sub(eye).normalize());
      const hit=ray.intersectObject(console,true)[0];
      assert.equal(hit?.object.name,lamp.name,'lamp covered at cell '+i);
      return hex(lamp,hit.face.a);
    }));
}

function expectDigits(screen,printed,tint){
  const masks=Array.from(printed,d=>d==='-'?'g':d===' '?'':numerals[d]);
  assert.deepEqual(screen,masks.map(mask=>Array.from('abcdefg',s=>mask.includes(s)?tint:dark)),printed);
}

test('the eight visible cells can show every segment in both detail modes, even from a low seat',t=>{
  for(const eco of [true,false]){
    const {view,console,lamp}=arena(t,eco);
    view.updatePublicSummary({opponentLP:88888888,currentTurn:'opponent'});
    for(const eye of [new Vector3(0,5,14),new Vector3(-3,19,12)]){
      expectDigits(screen(console,lamp,eye),'88888888',aqua);
    }
  }
});

test('the opposing console shows public LP left to right, warning thresholds, zero, overflow and reset',t=>{
  const {view,console,lamp}=arena(t);
  for(const [lp,printed,tint] of [
    [12345678,'12345678',aqua],[9023456,'9023456 ',aqua],[10000,' 10000  ',aqua],
    [8000,'  8000  ',aqua],[2501,'  2501  ',aqua],[2500,'  2500  ',yellow],
    [1001,'  1001  ',yellow],[1000,'  1000  ',red],[123,'  123   ',red],
    [50,'   50   ',red],[0,'   0    ',red],[null,'        ',dark],
    [100000000,'--------',aqua],[NaN,'        ',dark],[-1,'        ',dark],
    [Infinity,'        ',dark],[8000,'  8000  ',aqua]
  ]){
    view.updatePublicSummary({opponentLP:lp,currentTurn:'player',duelEnded:lp===0});
    expectDigits(screen(console,lamp),printed,tint);
  }
  view.updatePublicSummary(null);
  expectDigits(screen(console,lamp),'        ',dark);
});

test('turn lights do not cover five or more digits or overflow, and only real changes update the GPU buffer',()=>{
  const group=new Group(),update=lifeDisplay(group,true);
  const lamp=group.getObjectByName('public-life-lamps'),{color}=lamp.geometry.attributes;
  const litCount=()=>Array.from({length:color.count},(_,i)=>hex(lamp,i)).filter(x=>x===pink).length;
  try{
    assert.equal(color.usage,DynamicDrawUsage);
    const start=color.version;
    assert.equal(update(8000,false),true);
    assert.equal(update(8000.9,false),false);
    assert.equal(color.version,start+1);
    assert.equal(litCount(),0);
    assert.equal(update(8000,true),true);
    const short=litCount();
    assert.equal(update(8000,true),false);
    assert.equal(color.version,start+2);
    update(12000,true);
    const long=litCount();
    assert.ok(long>0&&long<short);
    update(123456789,true);
    assert.equal(litCount(),long);
    update(undefined,true);
    assert.equal(litCount(),long);
    update(0,false);
    assert.equal(litCount(),0);
    assert.equal(color.version,start+6);
    assert.equal(lamp.geometry.attributes.color,color);
  }finally{group.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});}
});

test('trim is batched, remains within the same bounds in Eco and releases GPU resources once per Duel',t=>{
  const names=['inlaid-rails','console-edging','remote-stand','public-life-lamps'];
  const normal=arena(t),eco=arena(t,true);
  for(const name of names){
    const full=normal.view.scene.getObjectByName(name),small=eco.view.scene.getObjectByName(name);
    for(const mesh of [full,small]){
      const g=mesh.geometry,{position,normal,color}=g.attributes;
      assert.equal(g.userData.trim,true);
      assert.equal(mesh.material.vertexColors,true);
      assert.equal(mesh.material.isMeshBasicMaterial===true,name==='public-life-lamps');
      assert.equal(position.count,normal.count);
      assert.equal(position.count,color.count);
      assert.ok(g.index.array.every(i=>i<position.count));
      assert.ok(position.array.every(Number.isFinite));
      const n=new Vector3();
      for(let i=0;i<normal.count;i++)assert.ok(Math.abs(n.fromBufferAttribute(normal,i).lengthSq()-1)<1e-5);
      g.computeBoundingBox();
    }
    assert.ok(full.geometry.boundingBox.equals(small.geometry.boundingBox));
    if(name==='public-life-lamps')assert.equal(full.geometry.index.count,small.geometry.index.count);
    else assert.ok(small.geometry.index.count<full.geometry.index.count);
  }
  const disposed=[];
  for(const name of names){
    const mesh=normal.view.scene.getObjectByName(name);
    for(const resource of [mesh.geometry,mesh.material])resource.addEventListener('dispose',()=>disposed.push(resource));
  }
  normal.view.updatePublicSummary({opponentLP:0,duelEnded:true});
  eco.view.updatePublicSummary({opponentLP:8000});
  normal.view.dispose();
  normal.view.dispose();
  assert.equal(disposed.length,8);
  assert.equal(new Set(disposed).size,8);
  expectDigits(screen(eco.console,eco.lamp),'  8000  ',aqua);
});
