import * as T from 'three';
import { souvenir } from './StarCitySouvenirs.js';
import { buildHall } from './StarCityHalls.js';
import { timeOfDay } from './StarCamera.js';
import { lighthouse } from './StarLighthouse.js';
import { harbour,gardens,stands } from './StarCityPromenades.js';
import { buildMonorail,limitMonorailCamera } from './StarCityMonorail.js';
import { railService } from './StarRailService.js';
import { stationQuays } from './StarQuays.js';
import { summit, districts, railZone,railStops,localStops,transitDuration } from '../content/StarTransit.js';

const night=0x192743, blue=0x72deff, gold=0xffc460, mint=0x74ffe0;
const signs=[blue,gold,mint,0xffac79,0x88f6b6];

export function createCityRoutes({scene,add,state,reduced,train,eco=false,addLabel=()=>{}}){
  const service=railService(railZone(state.spot),reduced);
  const move=buildMonorail(add,train,railStops,signs,addLabel,scene,eco);
  // The stage batches the architecture. Cull the moving pieces and glazed
  // roofs with their own district so the central plaza pays no extra draws.
  const quarters=districts.slice(1).map(d=>{
    const root=new T.Group();
    scene.add(root);
    const options={scene:root,add,d,x:d.x,champion:state.champion,eco,label:addLabel};
    const fireflies=d.index===2?gardens(options):null;
    if(d.index===1)harbour(options);
    stationQuays(options);
    stands(add,addLabel,d.x,eco);
    return {d,root,fireflies,animate:buildHall(options)};
  });
  const tower=state.champion?lighthouse(quarters[0].root,add,addLabel,eco,reduced):null;
  const markers=[];
  for(const d of districts)for(const site of localStops(d.station,state.champion)){
    if(site.kind!=='site')continue;
    const {x,z}=site,tint=signs[d.index];
    add('tube',x,.025,z,1.57,.05,1.57,tint,0,true);
    add('tube',x,.056,z,1.48,.025,1.48,night);
    const jewel=souvenir(site.id);
    scene.add(jewel);
    markers.push({site,jewel,ordinal:markers.filter(m=>m.site!==summit).length});
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      add('orb',x+1.26*Math.cos(a),1.81+Math.sin(3*a)*.69,z+1.26*Math.sin(a),.04,.04,.04,tint,0,true);
    }
  }

  function draw({camera,eye,aim,hero,t,elapsed,view,focus,frame,timeSlot}){
    const atTower=view==='site'&&focus?.id===summit.id&&!!tower;
    const d=railZone(state.spot);
    const pose=service(view,t,elapsed,d,focus,frame);
    const passenger=!frame&&view==='rail'&&focus.passenger;
    if(passenger){
      hero.root.visible=false;
    }else if(!frame&&view==='rail'){
      const {x,dir}=pose;
      const u=reduced?0:Math.min(1,elapsed/transitDuration);
      hero.root.visible=false;
      // Leave each platform at passenger height, then sweep out past the
      // driving cab. Return to the doors as the train comes to a stop.
      const sweep=T.MathUtils.smoothstep(Math.sin(u*Math.PI),.41,.917);
      const phone=camera.aspect<.84;
      eye.set(x+dir*(6.71+7.09*sweep),9.01+2.97*sweep,-11.76+2.4*sweep);
      aim.set(x+dir*(4.27+(phone?4.6:2.91)*sweep),7.51-(phone?.53:.1)*sweep,-16);
    }else if(!frame&&view==='photo'&&focus?.shot==='train'){
      eye.set(pose.x+14.15,12.41,-9.36);
      aim.set(pose.x+6.32,7.47,-16);
    }else if(!frame){
      if(atTower){
        hero.root.visible=false;
        const phone=camera.aspect<.84;
        const sweep=reduced?.14:.24+.178*Math.sin(elapsed*.37);
        const range=phone?25.6:20.9;
        eye.set(summit.x+Math.sin(sweep)*range,11.67,Math.cos(sweep)*range-6.84);
        aim.set(summit.x-(phone?0:Math.min(5.3,camera.aspect*2.85)),phone?1.86:5.74,-6.84);
      }else if(view==='site'&&focus){
        hero.root.visible=false;
        const exterior=focus.z<18;
        const turn=reduced?0:.19*Math.sin(elapsed*.42);
        const a=turn+(exterior?Math.sign(focus.x)*1.13:.54);
        const radius=exterior?4.86:5.52;
        eye.set(focus.x-Math.sin(a)*radius,2.57,focus.z-Math.cos(a)*radius);
        aim.set(focus.x,camera.aspect<.84?.97:1.28,focus.z);
      }else if(view==='station'){
        hero.root.visible=false;
        const offset=camera.aspect<.84?4.23:4.78;
        eye.set(d.station.x+7.52,9.16,-11.61);
        aim.set(d.station.x+offset,7.31,-16);
      }
    }
    const free=view==='walk'||view==='photo'&&focus?.shot==='here';
    if(free)limitMonorailCamera(state.spot,eye);
    move(pose,eye,passenger&&{aim,aspect:camera.aspect,to:focus.to,north:focus.north,light:timeOfDay(state,timeSlot)});
    if(tower){
      if(free&&tower.limit(state.spot,eye))hero.root.visible=false;
      const light=view==='photo'||view==='survey'?focus?.light:view==='film'||view==='table'?undefined:timeSlot;
      tower.draw(t,elapsed,view,atTower,frame,eye,frame?frame.night:timeOfDay(state,light));
    }
    for(const q of quarters){
      q.root.visible=Math.abs(eye.x-q.d.x)<90;
      if(q.root.visible){
        q.animate(t);
        q.fireflies?.(t);
      }
    }
    for(const {site,jewel,ordinal} of markers){
      if(frame&&frame.scene===0){
        jewel.visible=site!==summit;
        if(!jewel.visible)continue;
        const a=ordinal*Math.PI/2+.48+frame.u*.88;
        const radius=4.2;
        jewel.position.set(summit.x+Math.sin(a)*radius,6+Math.cos(a)*radius,-2.61);
        jewel.lookAt(eye);
        jewel.rotation.z=Math.sin(a)*.16;
        jewel.material.emissiveIntensity=.61;
        continue;
      }
      jewel.visible=Math.abs(eye.x-site.x)<76;
      if(!jewel.visible)continue;
      let lift=0;
      if(site===summit){
        // The large seal rises above the duellist when crossing its pad.
        const dist=Math.hypot(site.x-state.spot.x,site.z-state.spot.z);
        const near=view==='walk'?1-T.MathUtils.smoothstep(dist,.86,2.52):0;
        lift=near*1.014;
        jewel.scale.setScalar(1-.66*near);
      }
      jewel.rotation.x=0;
      jewel.rotation.y=Math.atan2(eye.x-site.x,eye.z-site.z)+.31*Math.sin(t*1.12);
      jewel.rotation.z=site.id==='harbour'?.13:0;
      jewel.position.set(site.x,1.76+lift+.11*Math.sin(t*1.75),site.z);
      jewel.material.emissiveIntensity=state.discoveries.includes(site.id)?.08:.4;
    }
  }
  const sphere=new T.Sphere(new T.Vector3(),1.32);
  const sign=new T.Box3(),pad=new T.Box3();
  function pick(ray){
    for(const point of localStops(state.spot,state.champion)){
      if(point.kind==='station'){
        const {x,z}=point;
        sign.min.set(x-10.42,6.63,-17.84);sign.max.set(x+10.42,9.89,-13.23);
        if(ray.intersectsBox(sign))return point;
        sign.min.set(x-3.1,4.27,z-.5);sign.max.set(x+3.1,6.22,z+.5);
        pad.min.set(x-1.4,0,z-1.22);pad.max.set(x+1.4,.09,z+1.22);
        if(ray.intersectsBox(sign)||ray.intersectsBox(pad))return point;
        continue;
      }
      sphere.center.set(point.x,1.85,point.z);
      if(ray.intersectsSphere(sphere)||point===summit&&tower?.pick(ray))return point;
    }
    return null;
  }
  return {draw,pick};
}
