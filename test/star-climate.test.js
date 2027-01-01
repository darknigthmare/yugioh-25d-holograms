import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { wonCircuit } from '../scripts/audit-star-meetings.mjs';
import { freshCircuit,distance,encodeCircuit } from '../src/content/StarCircuit.js';
import { periods,meetingPeriod } from '../src/content/StarMeetings.js';
import { streetSegment } from '../src/content/StarWalkways.js';
import { cityClimate,citySun,cityCycleKey } from '../src/ui/StarClimate.js';
import { timeOfDay,photoTools } from '../src/ui/StarCamera.js';
import { cityRivals } from '../src/ui/StarCityRivals.js';
import { cityRain,weatherKey,wetSurface } from '../src/ui/StarRain.js';
import { clockTime,clockTower } from '../src/ui/StarClockTower.js';
import { buildMetropolis } from '../src/ui/StarMetropolis.js';
import { harbourSky } from '../src/ui/StarHorizon.js';

test('city lighting starts with the existing tournament and preserves the old local forecast',()=>{
  const state=freshCircuit();
  const env=cityClimate(state,{localStorage:{getItem:key=>key===weatherKey?'rain':null}});
  assert.equal(env.hour,'story');
  assert.equal(env.conditions.weather,'rain');
  env.setWeather('story');
  for(const [count,sky] of ['clear','clear','clear','rain','after','clear'].entries()){
    state.fragments=Array(count).fill(0);
    assert.equal(env.step('walk',1),false);
    assert.equal(env.conditions.weather,sky);
    assert.equal(env.conditions.night,timeOfDay(state));
    assert.equal(env.shot('walk').minute,null);
    assert.equal(env.shot('walk').rain,sky==='rain'?1:0);
  }
  env.setTime('visit');
  assert.equal(env.hour,'story');
  env.setTime('sunset');
  assert.equal(env.conditions.night,.49);
  env.setTime('night');
  assert.equal(env.conditions.night,1);
  env.setTime('story');
  state.champion=true;
  assert.equal(env.conditions.night,1);
  state.dawn=true;
  assert.equal(env.conditions.night,.26);
});

test('photo, replay, scripted Duel and menu preserve the current clock and the tournament save',()=>{
  const state=wonCircuit(),prior=encodeCircuit(state);
  const local={mode:'cycle',minute:380,period:120,weather:'cycle'};
  const env=cityClimate(state,{localStorage:{getItem:key=>key===cityCycleKey?JSON.stringify(local):null}});
  const snap=env.conditions;
  assert.equal(env.hour,'visit');
  assert.equal(snap.dawn,1);
  assert.equal(snap.weather,'rain');
  assert.equal(env.shot('walk').sweep,true);
  const photo=env.shot('photo',{light:'visit',weather:'cycle'});
  assert.equal(photo.minute,380);
  assert.equal(photo.sweep,false);
  assert.equal(photo.weather,snap);
  assert.equal(env.shot('photo',{light:'night',weather:'clear'}).night,1);
  assert.equal(env.shot('photo',{light:'day',weather:'after'}).rain,0);
  assert.equal(env.shot('survey',{light:'day',weather:'rain'},true).weather,'clear');
  const film=env.shot('film',{memory:{fragments:3}});
  assert.equal(film.weather,'rain');
  assert.equal(film.night,timeOfDay({fragments:3}));
  assert.equal(env.shot('table').night,timeOfDay(state));
  for(const view of ['photo','survey','rivals','talk','profile','film','table','await-rival','workbench','aquarium','dawn']){
    assert.equal(env.step(view,90),false);
  }
  const opts=photoTools(()=>'',{minute:snap.minute,weather:'cycle',light:'visit'});
  assert.ok(opts.includes('Ici · 06:20')&&opts.includes('Ici · variable'));
  const defaults=photoTools(()=>'',{light:'story',weather:'story'});
  assert.ok(!defaults.includes('Ici ·'));
  assert.equal(env.conditions,snap);
  assert.equal(env.elapsed,0);
  for(const view of ['walk','rail','concourse','sea','crossing','skydeck'])assert.ok(env.step(view,2.1));
  assert.equal(env.step('walk',NaN),false);
  env.setTime('night');
  assert.equal(env.conditions.night,1);
  const resumed=cityClimate(state,{});
  resumed.setCycle(env.cycle,env.elapsed,env.hour);
  assert.deepEqual(resumed.conditions,env.conditions);
  for(const e of [env,resumed])e.setTime('visit');
  assert.deepEqual(resumed.conditions,env.conditions);
  assert.equal(encodeCircuit(state),prior);
});

test('each accelerated day dispatches all twelve rivals through the four schedules on safe paths',()=>{
  for(const period of [120,300,900]){
    const state=wonCircuit(),prior=encodeCircuit(state);
    const climate=cityClimate(state,{}),walk=cityRivals(state);
    climate.setCycle({mode:'cycle',minute:600,period,weather:'cycle'});
    const schedules=new Set(),dt=.125;
    for(let i=0;i<period/dt;i++){
      const {night,weather}=climate.conditions;
      const slot=meetingPeriod(night,weather);
      const previous=walk.active.map(({x,z})=>({x,z}));
      const goals=walk.plan(slot);
      assert.equal(goals.length,12);
      schedules.add(slot);
      const now=walk.step(dt,'walk');
      if(i)for(const [index,p] of now.entries()){
        const before=previous[index];
        assert.ok(distance(before,p)<=dt*4.08);
        if(distance(before,p))assert.ok(streetSegment(before,p,state.champion));
        for(let j=0;j<index;j++)assert.ok(distance(now[j],p)>=1.16999);
      }
      climate.step('walk',dt);
    }
    assert.deepEqual([...schedules].sort(),periods.slice().sort());
    assert.equal(climate.conditions.minute,600);
    const [guest]=walk.plan('day');
    for(const view of ['rail','walk','station','crossing','concourse'])for(const goal of [guest,{next:guest}]){
      assert.equal(climate.step(view,30,goal),false);
    }
    assert.equal(climate.conditions.minute,600);
    assert.equal(encodeCircuit(state),prior);
  }
});

test('solar direction crosses midnight smoothly and the six dials show the chosen minute',()=>{
  const sun=new T.Vector3(),prior=new T.Vector3();
  for(let m=0;m<=1440;m++){
    citySun(sun,0,m%1440);
    assert.ok(Math.abs(sun.length()-1)<1e-10&&sun.y>0);
    if(m)assert.ok(prior.distanceTo(sun)<.01);
    if(m===330)assert.ok(sun.x<0);
    if(m===1050)assert.ok(sun.x>0);
    prior.copy(sun);
  }
  const scene=new T.Scene(),show=clockTower(scene,true);
  const u=scene.children[0].material.uniforms;
  show(10,77,.61,'after',380);
  assert.equal(u.clock.value,380*60);
  assert.equal(u.second.value,0);
  show(10,77,.5,{wet:.21},820.25,true);
  assert.equal(u.clock.value,clockTime(100.25,99));
  assert.equal(u.second.value,17);
  assert.equal(u.wet.value,.21);
  show(10,81,.1,'clear','day');
  assert.equal(u.clock.value,clockTime('day',81));
  assert.equal(u.second.value,21);
  const {update}=buildMetropolis({add(){},scene,state:freshCircuit(),eco:true});
  const hands=scene.getObjectByName('Synchronized clocks');
  const matrix=new T.Matrix4(),v=new T.Vector3(),p={x:22,z:0};
  for(const minute of [0,95,380,720,820.25,1439.99]){
    show(10,81,.1,'clear',minute);
    update(99,p,'walk',0,.1,p,minute);
    for(let i=0;i<4;i++){
      hands.getMatrixAt(i,matrix);
      v.setFromMatrixColumn(matrix,1).normalize();
      const angle=Math.PI*2*u.clock.value/(i%2?3600:43200);
      assert.ok(Math.abs(v.y-Math.cos(angle))<1e-6&&Math.abs(v.z-Math.sin(angle))<1e-6);
    }
  }
});

test('rain, mist, stars and pavement accept fractional values in a shared pass',()=>{
  for(const island of [false,true]){
    const scene=new T.Scene();
    const {drops,draw}=cityRain(scene,true,island);
    const shader=drops.material.vertexShader;
    assert.equal(shader.includes('p.y<8.700'),!island);
    const seeds=drops.geometry.attributes.seed;
    for(const strength of [.074,.62,1,.28,0]){
      draw(true,1.24,.84,0,strength);
      assert.equal(drops.visible,strength>0);
      if(strength)assert.equal(drops.material.uniforms.intensity.value,strength);
      assert.equal(seeds,drops.geometry.attributes.seed);
    }
  }
  assert.equal(wetSurface('after',.54),.54);
  assert.equal(wetSurface({wet:.27},.54),.27);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const dome=harbourSky(scene,true);
  const stars=dome.excluded[1];
  for(const cover of [0,.16,.49,.79,1]){
    dome.update(.1,camera,.83,false,cover);
    assert.equal(dome.sky.material.uniforms.rain.value,cover);
    assert.equal(stars.material.opacity,.83*.86*(1-cover));
    assert.equal(scene.fog.density,.0094+.0014*.83+.0052*cover);
  }
  dome.dispose();
});
