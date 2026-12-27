import { cameraView,movePhoto,timeOfDay } from './StarCamera.js';
import { eyeCamera } from './CampaignView.js';
import { campaignResources,sizeBuffer,renderWorld } from './CampaignResources.js';
import { staticStreet } from './CampaignIdle.js';
import { bayReflection,reflectionUniforms } from './BayReflection.js';
import { baySignal } from './BaySignal.js';
import { bayDistant } from './BayDistant.js';
import { campaignLens } from './CampaignLens.js';
import { passagePhase } from '../content/StarCircuit.js';
import { cityRain,cityWeather,forecast,forecasts } from './StarRain.js';
import { encounterStage,encounterLens } from './CampaignEncounter.js';
import { awaitExhibits,photograph,venueShot } from './CampaignTable.js';
import { sunrise,morningSignal } from './StarMorning.js';
import { harbourFleet,ferryCamera } from './StarFleet.js';
import { seaCamera } from '../content/StarSea.js';
import { starBuoys } from './StarBuoys.js';
import { pilotLight } from './StarPilotLight.js';
import { linkCamera } from './BayLink.js';
import { valleyStage,valleyShot } from './StarValleyStage.js';
import { riverCamera,riverFrame } from './StarRiver.js';
import { landings } from './StarLandings.js';
import { storefronts } from './StarStores.js';
import { billboards } from './StarBillboards.js';
import { revenge } from './StarRevenge.js';
import { passers } from './StarPassers.js';
import { limitArcadeCamera } from './StarArcades.js';
import { benchCamera,schoolLights } from './StarSummoning.js';
import { architecture,pavingFace } from './StarArchitecture.js';
import { sceneBytes,preference } from './StarCityProfile.js';
import * as T from 'three';
import { harbourBridges } from './StarBridges.js';
import { clubHall } from './StarClubHall.js';
import { guideLights,lanterns } from './StarWayfinding.js';
import { onBridge,onArcade,onPier,inValley } from '../content/StarWalkways.js';
import { crowdBatches } from './StarCityCrowd.js';
import { approach } from './StarCityWalk.js';
import { sparring } from './StarSparring.js';
import { collected, meetings, meetingPeriod } from '../content/StarMeetings.js';
import { createCeremony } from './StarCityCeremony.js';
import { pavingMaterial } from './StarCityMetal.js';
import { groundLight,ecoFacades } from './StarGroundLight.js';
import { harbourSky } from './StarHorizon.js';
import { citySigns } from './StarCitySigns.js';
import { buildMetropolis } from './StarMetropolis.js';
import { createCityRoutes } from './StarCityRoutes.js';
import { traveller, createTravellerParts } from './BeaconTraveller.js';
import { AdaptiveQuality, adaptiveBuffer, resolutionMode } from './ArenaBenchmark.js';
import { duelSites, outposts, beaten, unlocked, distance, accessible } from '../content/StarCircuit.js';

const tau=Math.PI*2;
const sunset=new T.Color(0xffaa70),moonlight=new T.Color(0xabceff);
const amber=0xffc15e,ice=0x65eeff,rose=0xff808e,ink=0x192947;
const accents=[amber,rose,ice,0xffd285,0xaf99ff,0x68f7c0,0x9bd5ff,amber,0xff9261,0xecc769,0x75edbd,0xb081ff];
function starGeometry() {
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=tau*i/10,r=i%2?.46:1;
    shape[i?'lineTo':'moveTo'](-Math.sin(a)*r,Math.cos(a)*r);
  }
  shape.closePath();
  const result=new T.ExtrudeGeometry(shape,{depth:.12,steps:1,bevelSegments:1,bevelThickness:.045,bevelSize:.038});
  result.center();
  return result;
}

function railway(scene,add) {
  // The viaduct pillars stay entirely outside the walkable plaza.
  for(const z of [-16.7,-15.4]){
    add('box',0,7.6,z,90,.46,.32,ink);
    add('box',0,7.62,z+.17,90,.07,.07,ice,0,true);
  }
  for(const x of [-32,-18.54,18.54,32]){
    add('box',x,3.8,-16,.62,8,2,0x31436a);
    for(const z of [-15.02,-16.98])add('box',x,3.64,z,.19,6.52,.066,ice,0,true);
    add('box',x,6.97,-16,2.4,.85,2.42,ink);
    add('box',x,6.85,-16,2.42,.09,2.44,ice,0,true);
  }
  const train=new T.Group();
  scene.add(train);
  return train;
}

export function createCityStage(canvas,state,reduced,mode=preference(window)||resolutionMode(window)){
  const eco=mode==='eco',ultra=mode==='ultra',quality=mode==='adaptive'?new AdaptiveQuality():null;
  const options={antialias:!eco,powerPreference:'high-performance'};
  if(!canvas.getContext('webgl2',{...options,alpha:true}))return null;
  const renderer=new T.WebGLRenderer({canvas,...options});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.27;
  renderer.shadowMap.enabled=!eco;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,355);

  const g={box:new T.BoxGeometry(),tile:pavingFace(),tube:new T.CylinderGeometry(1,1,1,eco?32:48),
    cone:new T.ConeGeometry(1,1,9),leaf:new T.SphereGeometry(1,eco?6:8,eco?4:6),rock:new T.IcosahedronGeometry(1,0),
    trunk:new T.CylinderGeometry(.65,1,1,7),column:new T.CylinderGeometry(1,1,1,10),coin:new T.CylinderGeometry(1,1,1,eco?12:20),
    star:starGeometry(),orb:new T.SphereGeometry(1,eco?8:12,eco?6:8)};
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const matte=eco?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:.48,metalness:.18});
  if(eco)matte.onBeforeCompile=ecoFacades;
  const paving=pavingMaterial(eco);
  const city=new T.Group();
  scene.add(city);
  const lamps=lanterns(city);
  const lighting=groundLight(eco);
  const {add,finish}=architecture(city,g,lit,matte,paving,lamps,lighting);
  const sky=harbourSky(scene,eco);
  const showers=cityRain(scene,eco);
  sky.excluded.push(showers.drops);
  let climate=cityWeather(window);
  const mirror=eco?null:bayReflection(scene,renderer,sky.water,sky.excluded,ultra);
  const encounter=encounterStage(scene);
  const signal=state.champion?morningSignal(city,eco):null;
  const walkers=passers(city,eco);
  const train=railway(scene,add);
  const signs=citySigns(city,eco,renderer.capabilities.maxTextureSize);
  const {addLabel}=signs;
  const exhibits=[];
  const club=clubHall({scene:city,add,addLabel,eco,exhibits});
  const dockAt=landings({add,addLabel,eco});
  const strait=baySignal(scene,{island:false,eco,reduced});
  const distant=bayDistant(scene,{island:false,eco,reduced});
  const valley=valleyStage({scene:city,add,addLabel,eco,exhibits});
  const shopAt=storefronts(city,add,addLabel,eco,exhibits);
  const fleet=harbourFleet(city);
  const buoys=starBuoys(city,eco,reduced,exhibits);
  const wake=pilotLight(city,eco,reduced);
  const centre=buildMetropolis({add,addLabel,scene:city,state,eco});
  const routes=createCityRoutes({scene:city,add,addLabel,state,reduced,train,eco});
  const bridges=harbourBridges({scene:city,add,addLabel,eco});
  const redrawBench=()=>canvas.dispatchEvent(new Event('bench-ready'));
  const school=schoolLights(city,eco,reduced,redrawBench);
  const streetBattle=sparring(city,eco,reduced,redrawBench);
  let timeSlot='story',timetable,guests=[];
  function appointments(){
    const period=meetingPeriod(timeOfDay(state,timeSlot),forecast(climate,state));
    if(period!==timetable){
      timetable=period;
      guests=meetings(state,period);
    }
    return guests;
  }
  for(const {x,z,index} of outposts){
    const tint=accents[index];
    add('tube',x,.006,z,2.52,.033,2.52,0xbd8452);
    add('tube',x,.031,z,2.43,.03,2.43,ink);
    for(let i=0;i<32;i++){
      const a=i*tau/32;
      add('box',x+2.21*Math.sin(a),.055,z+2.21*Math.cos(a),.064,.015,i%4?.141:.356,tint,a,true);
    }
    for(const s of [-1,1]){
      add('star',x+.94*s,.048,z,.42,.42,.127,tint,0,true,-Math.PI/2);
      add('star',x+.94*s,.061,z,.303,.303,.129,ink,0,false,-Math.PI/2);
    }
  }
  billboards({scene:city,add,addLabel,eco,exhibits});
  const reminders=revenge(city,eco,reduced);
  signs.finish();
  const cull=finish(), glow=lamps.finish(), guide=guideLights(city);
  const street={uniforms:reflectionUniforms(),height:.002,mesh:city.getObjectByName('City · tile')};
  const illuminate=lighting.apply(paving,sky.noise,street.uniforms);
  const lens=campaignLens(renderer);
  let wetStreet=null,optic='natural',storm=false;
  const ambient=new T.HemisphereLight(0xffedeb,0x848dcc,1.72);
  scene.add(ambient);
  const key=new T.DirectionalLight(0xffceac,2.4);
  key.position.set(13,28,12);
  key.castShadow=!eco;
  Object.assign(key.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:.5,far:90});
  key.shadow.camera.updateProjectionMatrix();
  const shadowSize=ultra?2048:1024;
  key.shadow.mapSize.set(shadowSize,shadowSize); key.shadow.normalBias=.018;
  scene.add(key,key.target);
  const rim=new T.DirectionalLight(0x79c6ff,1.55);
  rim.position.set(-7,6,9);scene.add(rim);
  const fill=new T.PointLight(ice,15,7);
  if(!eco)scene.add(fill);
  const parts=createTravellerParts();
  const hero=traveller(true,0x33518c,parts,0);
  scene.add(hero.root);
  const ceremony=createCeremony(g,state,scene);
  sky.excluded.push(ceremony.glove);
  const {wearable}=ceremony;
  wearable.scale.setScalar(.141);
  wearable.rotation.set(0,-Math.PI/2,0);
  wearable.position.set(-.095,-.038,0);
  hero.leftWrist.add(wearable);

  const people=duelSites.map((v,i)=>{
    const role=v.host??i,tint=accents[role];
    const actor=traveller(false,tint,parts,role%4,role);
    actor.root.position.set(v.x,.066,v.z);
    const color=!unlocked(state,v)?0x897d96:
      (v.site||v.valley?beaten(state,v):i===6?state.semi:i===7?state.champion:state.fragments.includes(i))?ice:amber;
    const marker=new T.Mesh(g.star,new T.MeshBasicMaterial({color,toneMapped:false}));
    marker.scale.setScalar(.243); marker.position.set(v.x,2.84,v.z);
    scene.add(actor.root,marker);
    return {actor,v,marker,tint:new T.Color(tint),walk:{weight:0,phase:0},welcome:0};
  });
  const crowd=crowdBatches(scene,parts,[{actor:hero,tint:new T.Color(0x33518c)},...people],wearable,eco);
  const eye=new T.Vector3(),aim=new T.Vector3(),prior=new T.Vector3();
  const walk={phase:0,weight:0};
  let t=0,last=null,lastMode='',resizePending=false,lightLevel=0,frameLevel=0;
  let viewportWidth,viewportHeight;
  function size(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1,dpr=window.devicePixelRatio||1;
    viewportWidth=w;
    viewportHeight=h;
    camera.aspect=w/h;
    camera.fov=camera.aspect<.84?65:57;
    camera.updateProjectionMatrix();
    sizeBuffer(renderer,w,h,quality?adaptiveBuffer(w,h,dpr,0,false,quality.level).ratio:
      Math.min(dpr,eco?1:ultra?2:1.55,Math.sqrt((eco?600000:ultra?3760000:1800000)/(w*h))));
  }
  size();
  const idle=reduced?staticStreet(canvas,exhibits):null;
  const resize=new ResizeObserver(()=>{
    resizePending=true;
    if(lastMode==='sparring'||reduced&&lastMode==='workbench')redrawBench();
  });
  resize.observe(canvas);
  const disposeResources=campaignResources(renderer,scene,mirror,sky);
  function draw(view,focus,yaw,zoom,elapsed,dt,pitch=0,path=[],measuring=false,first=false){
    const streetView=first&&view==='walk';
    const worn=view==='glove'&&focus?.worn;
    const atEye=streetView||worn||view==='photo'&&focus.shot==='eyes';
    if(resizePending&&view!=='table'){size();resizePending=false;idle?.invalidate();}
    if(idle?.skip(measuring?'profile':view,state.spot,yaw,streetView?-1:zoom,pitch,path.length?path:null))return;
    const photo=view==='photo';
    const surveying=view==='survey';
    const postcard=surveying||photo;
    if(photo&&focus.frozen)dt=0;
    if(!reduced)t+=dt;
    if(photo&&atEye){
      yaw+=focus.yaw;
      pitch-=focus.pitch;
    }else if(photo&&focus.shot==='here'){
      yaw+=focus.yaw;
      pitch=T.MathUtils.clamp(pitch-focus.pitch,-.33,.78);
    }
    const p=state.spot, actor=hero.root, walking=last&&distance(p,last)>.0001;
    const target=walking?Math.atan2(p.x-last.x,p.z-last.z):focus?.x!=null?Math.atan2(focus.x-p.x,focus.z-p.z):Math.PI+yaw;
    actor.rotation.y+=Math.atan2(Math.sin(target-actor.rotation.y),Math.cos(target-actor.rotation.y))*
      (reduced||!last?1:1-Math.exp(-dt*17));
    if(walking&&!reduced)walk.phase+=distance(p,last)*3.1;
    walk.weight=T.MathUtils.damp(walk.weight,walking&&!reduced?1:0,13,dt);
    actor.position.set(p.x,.075,p.z);
    last=p;
    hero.update(t,walk,false);
    const film=view==='film',talk=view==='talk',versus=view==='versus',mobile=camera.aspect<.85;
    const spar=view==='sparring'&&!!focus?.duel;
    const visiting=view==='walk'||worn||view==='photo'||view==='rail'||view==='vista'||talk&&focus?.kind==='meeting';
    const guestsNow=visiting?appointments():null;
    const inspect=ceremony.update(view,focus,t,elapsed,reduced,eye,aim,camera.aspect)&&!worn;
    actor.visible=!inspect&&!talk&&!(film&&focus?.memory)&&!focus?.lastLight;
    const sea=view==='sea'||view==='sea-chart'||view==='sea-stop'?focus:null;
    const boating=!!sea||view==='dock'||view==='crossing'||view==='strait'||view==='landing';
    const passage=sea?{from:sea.from,pose:sea.pose,free:true}:view==='strait'?linkCamera(eye,aim,camera.aspect,false,elapsed,reduced,focus.deckView):
      boating&&ferryCamera(view==='landing'?'dock':view,focus,eye,aim,elapsed,reduced,mobile,camera.aspect);
    if(sea)seaCamera(eye,aim,camera.aspect,sea);
    const closing=view==='dawn'||view==='morning';
    const frame=closing&&sunrise(view==='morning'?Infinity:elapsed,reduced&&view!=='morning',mobile,eye,aim);
    signal?.(view==='dawn'&&frame,canvas.height);
    if(view==='store'){
      const side=Math.sign(focus.x);
      eye.set(focus.x-side*.87,2.38,mobile?11.2:13.12);
      aim.set(focus.x,mobile?.65:.93,18.36);
    }
    const bench=view==='workbench'&&focus?.bench;
    if(!spar&&lastMode==='sparring')streetBattle.close();
    if(bench)benchCamera(camera,eye,aim,focus,viewportWidth,viewportHeight);
    else if(lastMode==='workbench')camera.clearViewOffset();
    if(spar)streetBattle.draw(focus,eye,aim,camera,viewportWidth,viewportHeight,elapsed);
    const table=view==='table';
    if(table)venueShot(focus.index,eye,aim);
    if(view==='valley')valleyShot(focus,eye,aim,mobile,elapsed,reduced);
    const flow=view==='confluence'&&riverFrame(elapsed,reduced,focus.step);
    if(flow)riverCamera(flow,mobile,eye,aim);
    const remote=spar||bench||boating||closing||table||!!flow||view==='valley'||view==='store'||postcard&&cameraView(focus.shot,eye,aim,mobile);
    if(remote)actor.visible=false;
    let nearest=Infinity;
    for(const npc of people){
      const {actor:other,v,marker}=npc;
      const selected=(talk||film||versus)&&v.index===focus?.index;
      const visit=guestsNow?.find(r=>r.index===v.index);
      const post=visit||v,dist=distance(post,remote?eye:p);
      other.root.visible=!spar&&!bench&&!table&&!flow&&view!=='store'&&(!talk&&!versus&&!focus?.memory||selected)&&!inspect&&
        !(postcard&&focus.shot?.startsWith('field-'))&&
        (selected||dist<52&&(!v.valley||unlocked(state,v)));
      marker.visible=other.root.visible&&!talk&&!versus&&!film&&!postcard&&!boating&&!closing&&!worn&&view!=='rail'&&view!=='valley';
      if(!other.root.visible)continue;
      if(visit)marker.material.color.setHex(collected(state,v.index)?ice:0xff83c5);
      else if(v.site||v.valley)marker.material.color.setHex(!unlocked(state,v)?0x897d96:beaten(state,v)?ice:amber);
      if(npc.post!==post){npc.post=post;npc.side=null;npc.ready=false;}
      approach(npc,p,t,dt,selected,selected&&talk,reduced,post);
      if(dist<nearest){
        nearest=dist;
        fill.color.copy(npc.tint);
        fill.position.set(marker.position.x,2.96,marker.position.z+.64);
      }
    }
    const turn=reduced?.52:Math.min(1,elapsed/5.6);
    encounter.draw(versus&&focus,versus&&'city-'+focus.index+'-'+state.deck,elapsed,camera.aspect,hero,versus&&people[focus.index].actor,eye,aim);
    if(inspect){
      fill.position.set(1.37,65.8,1.9);
      fill.color.setHex(amber);
      fill.intensity=8;
    }else if(film){
      if(focus){
        const a=focus.index===3?Math.PI/2:focus.index===4?-Math.PI/2:0;
        if(focus.memory)people[focus.index].actor.root.rotation.y=a;
        const span=focus.index===7?4.1:5.5;
        eye.set(focus.x+Math.sin(a-.69+turn*1.17)*span,2.1+turn*3,focus.z+Math.cos(a-.69+turn*1.17)*span);
        aim.set(focus.x,1.37,focus.z);
      }else{
        // A sweep across the eastern bridge, then a cut to the first Duel.
        if(!reduced&&elapsed<3.12){
          const u=T.MathUtils.smoothstep(elapsed,0,3.12);
          eye.set(69-u*26,24-u*9,37-u*7);
          aim.set(11-u*11,4.7,4-u*7);
        }else{
          const u=reduced?.52:T.MathUtils.smoothstep(elapsed,3.12,6.99);
          eye.set(-6+u*7.7,10.64-6.57*u,16.9-u*2.21);
          aim.set(0,3.8-u*1.76,-7+u*10);
        }
      }
    }else if(talk){
      const side=focus.index===3?Math.PI/2:focus.index===4?-Math.PI/2:0;
      const a=focus.kind==='meeting'?focus.angle+.2:focus.index===3||focus.index===4||focus.index===7?side+.26:Math.atan2(p.x-focus.x,p.z-focus.z)+.32+turn*.12;
      const selected=people[focus.index].actor.root;
      selected.rotation.y=a-.24;
      const r=mobile?3.46:3.17;
      eye.set(focus.x+Math.sin(a)*r,1.84,focus.z+Math.cos(a)*r);
      const offset=canvas.clientWidth>=840&&canvas.clientHeight>=500?Math.min(1.78,camera.aspect*.77):0;
      aim.set(focus.x+Math.cos(a)*offset,mobile?.59:1.05,focus.z-Math.sin(a)*offset);
    }else if(atEye){
      eyeCamera(eye,aim,p,yaw,pitch);
      actor.visible=false;
    }else if(!remote&&!versus){
      const sx=Math.sin(yaw),sz=Math.cos(yaw);
      let range=zoom*(mobile?7.2:5.85);
      // Pull back gradually on the two open piers so the pair of signal
      // columns fit beside the player on portrait phones. The Club has a
      // wall right behind its landing and must keep the original limit.
      if(mobile&&Math.abs(Math.abs(p.x)-60)<5&&p.z>46&&sz<-.7&&onPier(p)){
        const fit=T.MathUtils.clamp(6.76/camera.aspect-9.83,0,5.86);
        const centre=1-T.MathUtils.smoothstep(Math.abs(Math.abs(p.x)-60),1.2,5);
        range+=zoom*fit*centre*T.MathUtils.smoothstep(p.z,46,50)*T.MathUtils.smoothstep(-sz,.7,.98);
      }
      for(let d=.8;d<range;d+=.19) {
        const x=p.x+d*sx,z=p.z+d*sz;
        if(inValley(p)&&((p.z>=-46.9&&Math.abs(x)>42&&z> -42.1)||(p.z< -87&&z>=-93.58&&z< -88.6)))continue;
        if(onPier(p)&&(z>48.3||Math.abs(x)>19&&z>37.5))continue;
        if(!((onBridge(p)||onArcade(p))&&Math.abs(x)>19&&Math.abs(x)<100)&&!accessible({x,z},state.champion)){range=Math.max(.56,d-.25);break;}
      }
      eye.set(p.x+sx*range,1.6+range*(.37+pitch),p.z+sz*range);
      aim.set(p.x-sx*1.94,2.25-pitch*1.6,p.z-sz*1.94);
      centre.limitCamera(p,eye);
      club.camera(p,eye);
      limitArcadeCamera(p,eye);
      if(inValley(p))valley.camera(p,eye,aim);
      if(Math.abs(p.x)>=100&&p.z>=16.5)eye.y=Math.min(5.35,eye.y);
      actor.visible=Math.hypot(eye.x-p.x,eye.z-p.z)>1.3;
    }
    if(!inspect){
      if(nearest===Infinity) {
        fill.position.set(p.x+1.4,2.8,p.z+.4);
        fill.color.setHex(ice);
        fill.intensity=6;
      }else fill.intensity=(14+1.3*Math.sin(t))*(1-T.MathUtils.smoothstep(nearest,5,8));
    }
    routes.draw({camera,eye,aim,hero,t,elapsed,view,focus,frame,timeSlot});
    if(bench){
      fill.color.setHex(school.draw(focus,elapsed,canvas.height));
      fill.position.set(aim.x,1.58,aim.z+.39);
      fill.intensity=bench.won?19:11;
    }else if(lastMode==='workbench')school.draw(null);
    if(view==='vista'&&focus){
      actor.visible=false;
      const arc=(reduced?.75:Math.sin(elapsed*.317))*.64;
      eye.set(focus.x+Math.sin(arc)*15,7.42,focus.z+Math.cos(arc)*13.2);
      aim.set(focus.x,2.61,focus.z-3.23);
    }
    if(photo)actor.visible=actor.visible&&focus.avatar&&!remote;
    club.update(eye);
    bridges.draw(t,eye);
    city.visible=train.visible=!inspect;
    const memory=film&&focus?.memory;
    const night=closing?frame.night:timeOfDay(memory||state,postcard?focus.light:memory||film||table?'story':timeSlot);
    const weather=inspect||surveying||closing?'clear':forecast(postcard&&focus.weather||climate,memory||state);
    const rain=weather==='rain';
    centre?.update?.(closing?1.74+4.17*frame.u:t,remote||film?eye:p,view,dt,night,eye);
    if(city.visible)valley.draw(t,eye,night,view,focus,state,flow);
    sky.sun.set(.48+.22*night,.49-.24*Math.sin(night*Math.PI),-.84).normalize();
    key.target.position.set(inspect?0:aim.x,inspect?64:0,inspect?0:aim.z);
    key.position.copy(key.target.position).addScaledVector(sky.sun,52);
    key.intensity=inspect?2.45:(3.72-1.6*night)*(rain?.58:1);
    ambient.intensity=inspect?1.82:1.75-.52*night;
    key.color.setHex(0xffd5aa).lerp(sunset,T.MathUtils.smoothstep(night,.14,.43))
      .lerp(moonlight,T.MathUtils.smoothstep(night,.56,.85));
    if(rain)key.color.lerp(moonlight,.42);
    const shot=inspect?'award':film&&!focus&&elapsed<3.12?'bay':atEye&&!photo?'eyes':view;
    const lerp=lastMode===shot&&!atEye&&!reduced&&!postcard&&!boating&&!closing&&!table&&!bench&&!flow&&!versus&&!spar&&view!=='rail'?1-Math.exp(-dt*17):1;
    if(lerp===1){camera.position.copy(eye);prior.copy(aim);}
    else {camera.position.lerp(eye,lerp);prior.lerp(aim,lerp);}
    camera.lookAt(prior);
    if(photo){
      const local=focus.shot==='here'||atEye;
      movePhoto(camera,local?0:focus.yaw,local?0:focus.pitch,camera.aspect,focus.focal,atEye);
    }else if(!table&&(versus||atEye||lastMode==='eyes'||lastMode==='photo'||lastMode==='versus')){
      const fov=versus?encounterLens(camera.aspect):atEye?mobile?75:69:camera.aspect<.84?65:57;
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    }
    if(worn)ceremony.raise(camera,elapsed,reduced);
    lastMode=shot;
    reminders(view==='walk'?guestsNow:null,camera,t,night,p);
    for(const {marker} of people)if(marker.visible){
      if(marker.position.distanceToSquared(camera.position)<3.2**2){marker.visible=false;continue;}
      marker.lookAt(camera.position);
      marker.rotateY(.31*Math.sin(t*2));
    }
    const level=photo?0:quality?.level||0;
    frameLevel=level;
    // At the last adaptive step retain the contact shadow under each
    // actor, but skip a second pass through all the buildings.
    key.castShadow=renderer.shadowMap.enabled=!eco&&level<3;
    if(city.visible)cull(camera,key.castShadow,level);
    if(city.visible)fleet(camera,t,night,passage);
    wake(passage?.pose,state,t,night,sea?.turn);
    buoys.draw(camera,t,night,sea,state);
    strait.draw(passagePhase(state),t,city.visible&&(boating||Math.hypot(eye.x+60,eye.z-53)<60));
    illuminate(night,weather,t,!reduced);
    showers.draw(rain&&!reduced&&!table&&!bench&&!spar&&!(view==='rail'&&focus?.passenger),t,night,level);
    glow(canvas.height,camera,night);
    lightLevel=night;
    guide(p,path,t);
    walkers(t,camera,p,postcard||closing||worn?'walk':view,reduced);
    crowd(camera,level);
    sky.update(t,camera,night,inspect,rain);
    const now=performance.now();
    wetStreet=weather!=='clear'&&street.mesh?.visible&&!boating&&!flow&&camera.position.y<10&&
      Math.abs(aim.z)<18&&Math.abs(aim.x-Math.round(aim.x/120)*120)<18?street:null;
    distant.draw(camera,t,night,!inspect,rain);
    mirror?.paint(camera,!inspect&&(ultra||photo||level===0&&(boating||!!flow||closing)),wetStreet);
    renderWorld(renderer,scene,camera,mirror);
    optic=photo?(focus.optic||'natural'):ultra&&!inspect&&!table?'cinema':'natural';
    storm=rain;
    lens.paint(camera,sky.sun,night,optic,rain);
    if(quality&&!photo&&!table){
      const prev=quality.level;
      quality.sample(now,performance.now()-now);
      if(quality.level!==prev)resizePending=true;
    }
  }
  const pickRay=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
  function pick(x,y) {
    const rect=canvas.getBoundingClientRect();
    pickRay.setFromCamera(new T.Vector2((x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height),camera);
    if(lastMode==='sea')return buoys.pick(pickRay.ray);
    const site=reminders.pick(pickRay.ray)||valley.pick(pickRay.ray,state.spot)||dockAt(pickRay.ray,state.spot)||club.pick(pickRay.ray,state.spot)||bridges.pick(pickRay.ray,state.spot)||routes.pick(pickRay.ray);
    if(site)return site;
    const hit=pickRay.ray.intersectPlane(ground,new T.Vector3());
    for(const {post,v,actor} of people){
      if(!actor.root.visible||distance(post||v,state.spot)>60) continue;
      const d=actor.root.position.clone().setY(1.23).project(camera);
      if(d.z>=-1&&d.z<=1 && Math.hypot((d.x+1)*rect.width/2+rect.left-x,(1-d.y)*rect.height/2+rect.top-y)<40) return post||v;
    }
    const shop=shopAt(pickRay.ray,state.spot);
    if(shop&&(!hit||distance(hit,state.spot)+.5>=distance(shop,state.spot)))return shop;
    return hit&&accessible(hit,state.champion)?{x:hit.x,z:hit.z}:null;
  }
  // Read straight after a fresh render, before WebGL swaps the back buffer.
  // Keep the viewport, campaign state and hardware profile unchanged.
  function capture(done){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const maxSide=Math.min(4096,renderer.capabilities.maxTextureSize);
    const ratio=Math.min(2.4,maxSide/Math.max(w,h),Math.sqrt(4_000_000/(w*h)));
    try {
      if(w>0&&h>0)sizeBuffer(renderer,w,h,ratio);
      glow(canvas.height,camera,lightLevel);
      mirror?.paint(camera,true,wetStreet);
      renderWorld(renderer,scene,camera,mirror);
      lens.paint(camera,sky.sun,lightLevel,optic,storm);
      canvas.toBlob(done,'image/png');
    }finally{
      size();
      resizePending=false;
    }
  }
  function metrics(){
    const {render,memory}=renderer.info;
    const reflected=mirror?.metrics;
    return {width:canvas.width,height:canvas.height,calls:render.calls+(reflected?.calls||0),
      triangles:render.triangles+(reflected?.triangles||0),reflection:reflected?{...reflected}:null,
      geometries:memory.geometries,textures:memory.textures,mode,detail:frameLevel,shadows:key.castShadow};
  }
  const viewport=()=>({width:canvas.clientWidth,height:canvas.clientHeight,dpr:window.devicePixelRatio||1});
  const venuePhoto=v=>photograph(canvas,renderer,camera,()=>draw('table',v,0,1,0,0));
  const setWeather=id=>{if(Object.hasOwn(forecasts,id)){climate=id;idle?.invalidate();}};
  const setTime=key=>{if(['story','day','sunset','night'].includes(key)){timeSlot=key;idle?.invalidate();}};
  return {draw,pick,capture,venuePhoto,get weather(){return climate;},setWeather,get hour(){return timeSlot;},setTime,appointments,
    ready:()=>awaitExhibits(exhibits),viewport,context:()=>renderer.getContext(),geometryBytes:()=>sceneBytes(scene),metrics,dispose(){
    resize.disconnect();
    idle?.dispose();
    lens.dispose();
    streetBattle.close();
    buoys.dispose();
    encounter.dispose();
    strait.dispose();
    distant.dispose();
    school.draw(null);
    centre?.dispose?.();
    club.dispose();
    disposeResources();
  }};
}
