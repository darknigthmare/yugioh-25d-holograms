import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { cityRoute, accessible, gate, freshCircuit, encodeCircuit, readCircuit, venues } from '../src/content/StarCircuit.js';
import { districts, localStops, railArrival, transitDuration } from '../src/content/StarTransit.js';
import { createTransitUI } from '../src/ui/StarTransitUI.js';
import { createCityRoutes } from '../src/ui/StarCityRoutes.js';

test('city paths stay inside doors of both satellite districts and never walk along rails',()=>{
  for(const d of districts){
    const landing=railArrival(d.index);
    assert.deepEqual(landing,gate(d.station));
    assert.ok(accessible(landing));
    for(const other of districts){
      if(d!==other)assert.deepEqual(cityRoute(landing,railArrival(other.index)),[]);
    }
    const points=[...localStops(landing),...(d.index?[]:venues)].map(gate);
    if(d.index)for(const side of [-1,1]){
      points.push({x:d.x+17*side,z:17.5},{x:d.x+3*side,z:18},{x:d.x+6*side,z:27.5});
      assert.equal(accessible({x:d.x+5*side,z:18}),false);
    }
    for(const from of points)for(const to of points){
      let last=from;
      for(const q of cityRoute(from,to)){
        for(let i=0;i<101;i++){
          const p={x:last.x+(q.x-last.x)*i/100,z:last.z+(q.z-last.z)*i/100};
          assert.ok(accessible(p),JSON.stringify({from,to,p}));
        }
        last=q;
      }
      assert.deepEqual(last,to);
    }
  }
});

test('older saves load with an empty travel journal and unknown or repeated souvenirs are rejected',()=>{
  const data=JSON.parse(encodeCircuit(freshCircuit()));
  delete data.discoveries;
  assert.deepEqual(readCircuit(JSON.stringify(data)).discoveries,[]);
  for(const discoveries of [null,'mill',[0],['mill','mill'],['unknown'],['station-0']]){
    assert.equal(readCircuit(JSON.stringify({...data,discoveries})),null);
  }
  assert.equal(readCircuit(JSON.stringify({...data,spot:{x:68,z:-16}})),null);
});

function control(state,three=true,reduced=false){
  const log={},bar={};
  const ui=createTransitUI({
    state, has3D:()=>three, reduced, layer:{querySelector:()=>bar},button:id=>id,
    show:(view,html,focus)=>Object.assign(log,{view,html,focus}),
    save:()=>{log.saved=readCircuit(encodeCircuit(state));}, face:()=>{},
    travel:point=>{log.target=point;},walk:()=>{log.view='walk';}
  });
  return {ui,log,bar};
}

test('map routes include the station approach, support skipping, and resume the selected duel on arrival',()=>{
  const state=freshCircuit(),{ui,log}=control(state);
  assert.match(ui.menu(),/rail-1/);
  assert.equal(ui.command('rail-1'),true);
  assert.equal(log.target.kind,'boarding');
  // An interrupted approach must not affect a subsequent interaction on foot.
  state.spot=gate(log.target);
  ui.interact(districts[0].station);
  assert.equal(log.view,'station');
  ui.command('rail-2');
  assert.equal(log.view,'rail');
  assert.deepEqual(log.focus,{from:0,to:2,next:undefined});
  ui.arrive();
  assert.equal(log.view,'walk');
  assert.deepEqual(log.saved.spot,railArrival(2));
  state.spot=gate(districts[2].sites[1]);
  assert.ok(ui.route(venues[4]));
  state.spot=gate(log.target);
  ui.interact(log.target);
  assert.equal(log.view,'rail');
  ui.command('rail-arrive');
  assert.deepEqual(log.saved.spot,railArrival(0));
  assert.equal(log.target,venues[4]);
  assert.equal(ui.route(log.target),false);
  assert.equal(ui.interact(log.target),false);
});

test('six directions work with normal or reduced motion and with no WebGL',()=>{
  for(const from of districts)for(const to of districts){
    if(from===to)continue;
    for(const [webgl,reduced] of [[true,false],[true,true],[false,false]]){
      const state=freshCircuit(),{ui,log,bar}=control(state,webgl,reduced);
      state.spot=railArrival(from.index);
      ui.command('rail-'+to.index);
      if(webgl){
        const duration=reduced?2:transitDuration;
        ui.tick(duration/2);
        assert.equal(log.view,'rail');
        assert.equal(bar.value,transitDuration/2);
        assert.deepEqual(log.saved.spot,railArrival(from.index));
        ui.tick(duration);
      }
      assert.equal(log.view,'walk');
      assert.deepEqual(log.saved.spot,railArrival(to.index));
    }
  }
});

test('four independent visits, including repeat visits, leave the tournament unchanged',()=>{
  const state=freshCircuit(),{ui,log}=control(state,false);
  for(const d of districts.slice(1)){
    ui.command('rail-'+d.index);
    for(const site of d.sites){
      ui.command('site-'+site.id);
      assert.equal(log.target,site);
      state.spot=gate(site);
      ui.interact(site);
      assert.match(log.html,/Souvenir obtenu/);
      ui.interact(site);
      assert.doesNotMatch(log.html,/Souvenir obtenu/);
      assert.equal(log.view,'site');
    }
  }
  assert.deepEqual(log.saved.discoveries,['harbour','mill','garden','prism']);
  assert.deepEqual(state,{...freshCircuit(),spot:state.spot,discoveries:log.saved.discoveries});
  assert.deepEqual(readCircuit(encodeCircuit(state)),state);
});

test('3D monorail shots follow the train on each trip and the ray targets only local stops',()=>{
  const scene=new T.Scene(),train=new T.Group(),state=freshCircuit();
  const routes=createCityRoutes({scene,train,state,reduced:false,add:(shape,...values)=>{
    assert.ok(['box','tube','tile','star','orb','cone','leaf','rock','trunk','column','coin'].includes(shape));
    assert.ok(values.slice(0,7).every(Number.isFinite));
  }});
  const camera=new T.PerspectiveCamera(),eye=new T.Vector3(),aim=new T.Vector3(),hero={root:new T.Group()};
  for(const from of districts){
    state.spot=railArrival(from.index);
    for(const point of localStops(state.spot)){
      const ray=new T.Ray(new T.Vector3(point.x,10,point.z),new T.Vector3(0,-1,0));
      assert.equal(routes.pick(ray),point);
    }
    for(const to of districts){
      if(from===to)continue;
      const ray=new T.Ray(new T.Vector3(to.station.x,10,to.station.z),new T.Vector3(0,-1,0));
      assert.equal(routes.pick(ray),null);
      const focus={from:from.index,to:to.index};
      for(let i=0;i<=60;i++){
        const t=transitDuration*i/60;
        routes.draw({camera,eye,aim,hero,t,elapsed:t,view:'rail',focus});
        assert.ok(eye.distanceTo(aim)>1);
        assert.equal(hero.root.visible,false);
        const x=train.position.x+5.13*1.5;
        if(!i||i===60)assert.ok(Math.abs(x-(i?to:from).station.x)<1e-6);
      }
    }
  }
});
