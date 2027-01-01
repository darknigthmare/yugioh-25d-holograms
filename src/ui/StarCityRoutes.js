import * as T from 'three';
import { souvenir } from './StarCitySouvenirs.js';
import { buildHall } from './StarCityHalls.js';
import { timeOfDay } from './StarCamera.js';
import { forecast,wetSurface } from './StarRain.js';
import { lighthouse } from './StarLighthouse.js';
import { harbour,gardens,stands } from './StarCityPromenades.js';
import { buildMonorail,limitMonorailCamera } from './StarCityMonorail.js';
import { expressTrain,railService } from './StarRailService.js';
import { stationQuays } from './StarQuays.js';
import { summit, districts, railZone,railStops,localStops,transitDuration } from '../content/StarTransit.js';

const night=0x192743, blue=0x72deff, gold=0xffc460, mint=0x74ffe0;
const signs=[blue,gold,mint,0xffac79,0x88f6b6];

// Keep the lens on the rail side of the high-rise signs when passing
// the shops east and west of the central station.
function trackLens(eye,aim){
  const across=Math.abs(eye.x);
  const weight=T.MathUtils.smoothstep(across,8.2,15.46)*
    (1-T.MathUtils.smoothstep(across,31.12,38.44));
  if(!weight)return;
  const z=T.MathUtils.lerp(eye.z,-13.886,weight);
  const k=(z-aim.z)/(eye.z-aim.z);
  eye.x=aim.x+(eye.x-aim.x)*(.64+.36*k);
  eye.y=aim.y+(eye.y-aim.y)*k;
  eye.z=z;
}

// Leave each platform at passenger height, then sweep out past the
// driving cab. Return to the doors as the train comes to a stop.
export function followCab({x,dir},u,phone,eye,aim){
  const sweep=T.MathUtils.smoothstep(Math.sin(u*Math.PI),.41,.917);
  eye.set(x+dir*(6.71+7.09*sweep),9.01+2.97*sweep,-11.76+2.4*sweep);
  aim.set(x+dir*(4.27+(phone?4.6:2.91)*sweep),8.36-(phone?.24:.08)*sweep,-16);
  trackLens(eye,aim);
}

// Hold a short reverse angle as the express crosses the three statues.
// The two samples follow the real acceleration curve. A long express and
// a one-stop trip therefore get the same shot length in either direction.
export function officePass(ride,elapsed,phone,eye,aim,aspect=.46){
  const a=expressTrain(ride,elapsed-.684).x,b=expressTrain(ride,elapsed+.684).x;
  if(a===b)return false;
  const u=(32.73-a)/(b-a);
  if(u<0||u>1)return false;
  const pan=(.5-u)*Math.sign(b-a);
  if(phone){
    eye.set(39.71+pan*1.93,17.392,24.23);
    aim.set(32.53+pan*.69,18.639,-20.23);
    if(aspect>0&&aspect<.436)eye.lerp(aim,1-.436/aspect);
  }else{
    eye.set(47.718+pan*4.85,15.603+pan*1.92,8.941);
    aim.set(34.866+pan*2.186,14.979,-19.632);
  }
  return true;
}

export function createCityRoutes({scene,add,state,reduced,train,eco=false,addLabel=()=>{}}){
  const service=railService(railZone(state.spot),reduced);
  const move=buildMonorail(add,train,railStops,signs,addLabel,scene,eco);
  // The stage batches the architecture. Cull the moving pieces and glazed
  // roofs with their own district so the central plaza pays no extra draws.
  const quarters=districts.slice(1).map(d=>{
    const root=new T.Group();
    scene.add(root);
    const options={scene:root,add,d,x:d.x,champion:state.champion,eco,label:addLabel};
    const promenade=d.index===2?gardens(options):harbour(options);
    stationQuays(options);
    const audience=stands(add,addLabel,d.x,eco,root);
    return {d,root,promenade,audience,animate:buildHall(options)};
  });
  const tower=state.champion?lighthouse(quarters[0].root,add,addLabel,eco,reduced):null;
  const markers=[];
  for(const d of districts)for(const site of localStops(d.station,state.champion)){
    if(site.kind!=='site')continue;
    const {x,z}=site,tint=signs[d.index];
    add('tube',x,.025,z,1.57,.05,1.57,tint,0,true);
    add('tube',x,.056,z,1.48,.025,1.48,night);
    // Flush enamel and brass. The whole medallion remains below the
    // clearance for feet, even at the bevel of the overlapping stars.
    add('star',x,.077,z,1.02,1.02,.067,tint,0,true,-Math.PI/2);
    add('star',x,.092,z,.866,.866,.066,0x354763,0,false,-Math.PI/2);
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10;
      add('box',x+Math.sin(a)*1.289,.071,z+Math.cos(a)*1.289,
        i%2?.089:.122,.012,i%2?.076:.209,i%2?0xa48970:tint,a,i%2===0);
    }
    const jewel=souvenir(site.id,eco);
    jewel.position.set(x,1.76,z);
    scene.add(jewel);
    markers.push({site,jewel,ordinal:markers.filter(m=>m.site!==summit).length,angle:0});
  }

  function draw({camera,eye,aim,hero,t,elapsed,view,focus,frame,timeSlot,climate='story',conditions}){
    const atTower=view==='site'&&focus?.id===summit.id&&!!tower;
    const d=railZone(state.spot);
    const pose=service(view,t,elapsed,d,focus,frame);
    const passenger=!frame&&view==='rail'&&focus.passenger;
    if(passenger){
      hero.root.visible=false;
    }else if(!frame&&view==='rail'){
      const u=reduced?0:Math.min(1,elapsed/transitDuration);
      hero.root.visible=false;
      const phone=camera.aspect<.84;
      if(reduced||!officePass(focus,elapsed,phone,eye,aim,camera.aspect))followCab(pose,u,phone,eye,aim);
    }else if(!frame&&view==='photo'&&focus?.shot==='train'){
      eye.set(pose.x+12.19,10.48,-9.82);
      aim.set(pose.x+5.88,8.56,-16);
      trackLens(eye,aim);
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
    const light=view==='photo'||view==='survey'?focus?.light:view==='film'||view==='table'?undefined:timeSlot;
    const dusk=frame?frame.night:conditions?.night??timeOfDay(state,light);
    move(pose,eye,passenger&&{aim,aspect:camera.aspect,to:focus.to,north:focus.north,light:dusk});
    const weather=conditions?.weather??forecast((view==='photo'||view==='survey')&&focus?.weather||climate,state);
    const wet=wetSurface(weather,.56);
    if(tower){
      if(free&&tower.limit(state.spot,eye))hero.root.visible=false;
      tower.draw(t,elapsed,view,atTower,frame,eye,dusk);
    }
    for(const q of quarters){
      q.root.visible=Math.abs(eye.x-q.d.x)<90;
      if(q.root.visible){
        q.animate(reduced?0:t,dusk,eye,wet);
        q.audience(reduced?0:t,eye);
        q.promenade(reduced?0:t,dusk,eye);
      }
    }
    for(const marker of markers){
      const {site,jewel,ordinal}=marker;
      const selected=view==='site'&&focus?.id===site.id;
      const goal=selected&&focus.reverse?Math.PI:0;
      if(!selected||reduced||marker.focus!==focus)marker.angle=goal;
      else marker.angle=T.MathUtils.damp(marker.angle,goal,10,Math.max(0,t-marker.last));
      marker.last=t;
      marker.focus=selected?focus:null;
      const uniforms=jewel.material.uniforms;
      uniforms.seconds.value=reduced?0:t;
      uniforms.night.value=dusk;
      uniforms.found.value=+state.discoveries.includes(site.id);
      if(frame&&frame.scene===0){
        jewel.visible=site!==summit;
        if(!jewel.visible)continue;
        const a=ordinal*Math.PI/2+.48+frame.u*.88;
        const radius=4.2;
        jewel.position.set(summit.x+Math.sin(a)*radius,6+Math.cos(a)*radius,-2.61);
        jewel.lookAt(eye);
        jewel.rotation.z=Math.sin(a)*.16;
        jewel.scale.setScalar(1);
        continue;
      }
      jewel.visible=view!=='spar-choice'&&view!=='sparring'&&Math.abs(eye.x-site.x)<76;
      if(!jewel.visible)continue;
      // The token rises above the head and shrinks during a crossing.
      // In an inspection it stays at full size and points at the camera.
      const dist=Math.hypot(site.x-state.spot.x,site.z-state.spot.z);
      const near=free?1-T.MathUtils.smoothstep(dist,.86,2.52):0;
      const lift=near*1.014;
      const time=reduced?0:t;
      jewel.position.set(site.x,1.76+lift+.11*Math.sin(time*1.75),site.z);
      const lens=free?T.MathUtils.smoothstep(eye.distanceToSquared(jewel.position),.81,4.84):1;
      if(lens<=.02){jewel.visible=false;continue;}
      jewel.scale.setScalar((1-.66*near)*lens);
      jewel.rotation.x=0;
      jewel.rotation.y=Math.atan2(eye.x-site.x,eye.z-site.z)+.31*Math.sin(time*1.12)+marker.angle;
      jewel.rotation.z=site.id==='harbour'?.13:0;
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
      const marker=markers.find(item=>item.site===point)?.jewel;
      if(marker?.visible)sphere.center.copy(marker.position);
      else sphere.center.set(point.x,1.85,point.z);
      if(ray.intersectsSphere(sphere)||point===summit&&tower?.pick(ray))return point;
    }
    return null;
  }
  return {draw,pick};
}
