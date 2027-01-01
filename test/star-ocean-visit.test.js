import test from 'node:test';
import assert from 'node:assert/strict';
import {freshCircuit} from '../src/content/StarCircuit.js';
import {aquarium,aquariumWindow,aquariumLagoon} from '../src/content/StarAquarium.js';
import {oceanVisit} from '../src/ui/StarOceanVisit.js';
import {galleryTime,aquariumCamera,aquariumFov} from '../src/ui/StarAquariumLens.js';
import {breach} from '../src/ui/StarMarineOrca.js';
import {rayPoint} from '../src/ui/StarMarineLife.js';
import {tank} from '../src/content/StarAquarium.js';
import {PerspectiveCamera,Vector3} from 'three';

function setup({flat=false,reduced=false}={}){
  const scene={sounds:[],enabled:true};
  const progress={},pause={};
  const visit=oceanVisit({
    state:freshCircuit(),has3D:()=>!flat,reduced,face(){},
    layer:{querySelector:selector=>selector.includes('position')?progress:selector.includes('pause')?pause:null},
    show:(view,html,focus)=>Object.assign(scene,{view,html,focus}),
    travel:place=>scene.place=place,
    button:id=>id,soundOn:()=>scene.enabled,sound:cue=>scene.sounds.push(cue)
  });
  const click=id=>visit.command(id,scene.view,scene.focus);
  const tick=dt=>visit.tick(scene.focus,dt);
  return {visit,scene,progress,pause,click,tick};
}

test('aquarium cues play once per crossing, silence follows pause and a replay starts at zero',()=>{
  const {visit,scene,click,tick,progress,pause}=setup();
  assert.ok(visit.enter(aquarium));
  tick(.57);
  assert.deepEqual(scene.sounds,[]);
  tick(.02);
  assert.deepEqual(scene.sounds,['spout']);
  assert.ok(click('aqua-pause'));
  assert.equal(pause.textContent,'Lire');
  const stop=progress.value;
  tick(3.2);
  assert.equal(scene.focus.time,stop);
  assert.deepEqual(scene.sounds,['spout']);
  click('aqua-pause');
  tick(2.15);
  assert.deepEqual(scene.sounds,['spout','wake','spray']);
  tick(1.8);
  assert.deepEqual(scene.sounds.slice(-3),['plunge','tail','spray']);
  tick(8);
  tick(5);
  assert.equal(progress.value,8);
  assert.equal(pause.textContent,'Rejouer');
  assert.deepEqual(scene.sounds,['spout','wake','spray','plunge','tail','spray','surf','spout']);
  assert.equal(scene.focus.paused,true);
  click('aqua-pause');
  assert.equal(scene.focus.time,0);
  assert.equal(scene.focus.paused,false);
  assert.equal(pause.textContent,'Pause');
  scene.enabled=false;
  tick(3.2);
  scene.enabled=true;
  tick(.2);
  assert.equal(scene.sounds.length,8);
  tick(.7);
  assert.equal(scene.sounds.at(-1),'plunge');
});

test('three camera stops have independent clocks, moving between tanks never triggers the show',()=>{
  const {visit,scene,click,tick}=setup();
  assert.equal(visit.enter({}),false);
  assert.equal(click('aquarium'),true);
  assert.equal(scene.place,aquarium);
  assert.equal(visit.enter(aquariumLagoon),true);
  assert.equal(scene.focus.panel,2);
  tick(40);
  assert.ok(scene.focus.time>=0&&scene.focus.time<=8);
  assert.ok(visit.keypress('arrowright',scene.focus));
  assert.equal(scene.focus.panel,0);
  tick(15);
  assert.deepEqual(scene.sounds,[]);
  assert.equal(visit.enter(aquariumWindow),true);
  assert.equal(scene.focus.time,0);
  assert.equal(visit.keypress('enter',scene.focus),false);
  assert.ok(click('aqua-1'));
  tick(1);
  click('aqua-2');
  tick(5);
  assert.deepEqual(scene.sounds,['spout']);
  assert.equal(visit.command('aqua-1','map',scene.focus),false);
});

test('seeking the jump makes no earlier sound and each visit begins on the selected subject',()=>{
  const {visit,click,tick,scene,pause,progress}=setup();
  visit.open();
  visit.seek(scene.focus,4.145);
  tick(.25);
  assert.equal(scene.focus.time,4.145);
  assert.equal(pause.textContent,'Lire');
  click('aqua-pause');
  tick(.29);
  assert.deepEqual(scene.sounds,['tail']);
  visit.seek(scene.focus,Infinity);
  assert.equal(scene.focus.time,progress.value);
  visit.seek(scene.focus,9);
  assert.equal(pause.textContent,'Rejouer');
  click('aqua-pause');
  assert.equal(progress.value,0);
  assert.equal(galleryTime('aquarium',scene.focus),null);
  assert.ok(click('aqua-0'));
  assert.equal(galleryTime('aquarium',scene.focus),2);
  click('aqua-rays');
  assert.equal(galleryTime('aquarium',scene.focus),11.68);
  tick(.5);
  assert.equal(galleryTime('aquarium',scene.focus),12.18);
  click('aqua-2');
  assert.equal(galleryTime('aquarium',scene.focus),1.27);
  assert.equal(galleryTime('photo',{shot:'lagoon'}),1.27);
  assert.equal(galleryTime('walk',scene.focus),null);
  assert.equal(galleryTime('photo',{shot:'aquarium'}),null);
});

test('the orca stays in frame during the jump in both orientations',()=>{
  const aim=new Vector3(),p=new Vector3(),pose={};
  for(const ratio of [.395,.475,.733,.86,1,1.35,1.78,2.25]){
    const camera=new PerspectiveCamera(50,ratio,.05,160);
    for(let i=0;i<=800;i++){
      const time=i/100,focus={panel:1,time};
      aquariumCamera(camera.position,aim,ratio<.85,time,focus,ratio);
      camera.fov=aquariumFov(focus,ratio);
      camera.updateProjectionMatrix();
      camera.lookAt(aim);
      camera.updateMatrixWorld(true);
      breach(time,pose);
      p.set(tank.x+pose.x,tank.surface+pose.y,tank.z+pose.z).project(camera);
      assert.ok(Math.abs(p.x)<.65&&p.z>=0&&p.z<=1,JSON.stringify({time,ratio,p}));
      if(time>=2.35&&time<=4.25)assert.ok(Math.abs(p.y)<.45,JSON.stringify({time,ratio,p}));
    }
    for(const focus of [{panel:0},{panel:0,rays:true},{panel:2}]){
      for(let i=0;i<=80;i++){
        aquariumCamera(camera.position,aim,ratio<.85,i/10,focus,ratio);
        assert.ok(camera.position.distanceTo(aim)>.65);
        assert.ok(Number.isFinite(aquariumFov(focus,ratio)));
      }
    }
  }
});

test('the first ray stays in frame in eco and standard over a full lap',()=>{
  const aim=new Vector3(),p=new Vector3();
  for(const ratio of [.395,.475,1,1.78,2.25]){
    const camera=new PerspectiveCamera(50,ratio,.05,160);
    for(let i=0;i<320;i++){
      const focus={panel:0,rays:true,phase:i/20};
      aquariumCamera(camera.position,aim,ratio<.85,4-4*Math.cos(.38*focus.phase),focus,ratio);
      camera.fov=aquariumFov(focus,ratio);
      camera.updateProjectionMatrix();
      camera.lookAt(aim);
      camera.updateMatrixWorld(true);
      rayPoint(galleryTime('aquarium',focus),0,p).project(camera);
      assert.ok(Math.abs(p.x)<.21&&Math.abs(p.y)<.2&&p.z>=0&&p.z<=1);
    }
  }
});

test('reduced motion steps through the four poses without sound, flat mode retains the tournament',()=>{
  const {visit,scene,click,tick}=setup({reduced:true});
  visit.open();
  const poses=[];
  for(let i=0;i<5;i++){
    poses.push(scene.focus.time);
    tick(1);
    assert.ok(scene.focus.paused);
    assert.equal(scene.focus.time,poses.at(-1));
    click('aqua-frame');
  }
  assert.deepEqual(poses,[3.3,4.35,6.4,.7,3.3]);
  assert.deepEqual(scene.sounds,[]);
  const flat=setup({flat:true});
  flat.visit.open();
  assert.match(flat.scene.html,/loc-map/);
  assert.doesNotMatch(flat.scene.html,/aqua-pause|aqua-frame/);
  assert.equal(flat.visit.keypress('arrowleft',flat.scene.focus),false);
  assert.equal(flat.click('aqua-frame'),false);
  flat.tick(10);
  assert.equal(flat.scene.focus.time,3.3);
});
