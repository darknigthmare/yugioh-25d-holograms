import { cameraView,movePhoto } from './StarCamera.js';
import {gazerLesson} from './GazerLesson.js';
import {setGazerVisibility} from './DuelGazer.js';
import {createShadowWorld} from './ShadowWorld.js';
import {readShadowProgress} from '../content/MillenniumTrials.js';
import {createBattleCityWorld} from './BattleCityWorld.js';
import {createSoulCardWorld} from './SoulCardWorld.js';
import {soulEncounter,readSoulCardProgress} from '../content/SoulCards.js';
import {characterDuelRig} from './CharacterDuelRig.js';
import { createDuelArena } from './StarDuelArena.js';
import { arenaPlace,arenaBounds } from '../content/StarDuelArena.js';
import { ridingScene } from './StarRidingStage.js';
import { runnerProfile } from '../content/StarRiding.js';
import { cityClimate,citySun } from './StarClimate.js';
import { eyeCamera } from './CampaignView.js';
import { campaignResources,sizeBuffer,renderWorld } from './CampaignResources.js';
import { cityStreaming } from './StarStreaming.js';
import { courtLens,courtPose } from './CampaignCourt.js';
import { skyLight } from './SkyRadiance.js';
import { cloudLayer } from './CampaignAtmosphere.js';
import { readCinema,cinemaOptions } from './CampaignCinema.js';
import { campaignSurfaces } from './CampaignSurfaces.js';
import { indirectVolume } from './CampaignIrradiance.js';
import { staticStreet } from './CampaignIdle.js';
import { bayReflection,reflectionUniforms } from './BayReflection.js';
import { baySignal } from './BaySignal.js';
import { bayDistant } from './BayDistant.js';
import { campaignLens } from './CampaignLens.js';
import { passagePhase,encounterId,locatorSites,aquariumSite } from '../content/StarCircuit.js';
import { inAquarium } from '../content/StarAquarium.js';
import { aquaticStadium,aquariumCamera } from './StarAquarium.js';
import { aquariumFov } from './StarAquariumLens.js';
import { inClockSquare,clockCourt } from '../content/StarClockSquare.js';
import { clockPlaza } from './StarClockSquare.js';
import { museumGallery,museumCamera } from './StarMuseum.js';
import { cityRain,forecasts,wetSurface } from './StarRain.js';
import { wetFootsteps } from './CampaignRainFilm.js';
import { cityBreeze } from './StarBreeze.js';
import { encounterStage,encounterLens } from './CampaignEncounter.js';
import { awaitExhibits,photograph,venueShot } from './CampaignTable.js';
import { sunrise,morningSignal } from './StarMorning.js';
import { harbourFleet,ferryCamera } from './StarFleet.js';
import { seaCamera } from '../content/StarSea.js';
import { starBuoys } from './StarBuoys.js';
import { pilotLight } from './StarPilotLight.js';
import { linkCamera,finalCrossing } from './BayLink.js';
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
import { onBridge,onArcade,onPier,inValley,streetSegment } from '../content/StarWalkways.js';
import { crowdBatches } from './StarCityCrowd.js';
import { approach } from './StarCityWalk.js';
import { sparring } from './StarSparring.js';
import { streetBattle as streetChallenge,warmFigures } from './StarStreetBattle.js';
import { campaignRing } from './CampaignRing.js';
import { collected, meetingPeriod } from '../content/StarMeetings.js';
import { cityRivals } from './StarCityRivals.js';
import { stationHall } from './StarStationHall.js';
import { shopRoom } from './StarShopRoom.js';
import { flightScene } from './StarAirship.js';
import { titleScene } from './StarCityTitle.js';
import { createCeremony } from './StarCityCeremony.js';
import { pavingMaterial } from './StarCityMetal.js';
import { groundLight,ecoFacades } from './StarGroundLight.js';
import { harbourSky } from './StarHorizon.js';
import { citySigns } from './StarCitySigns.js';
import { buildMetropolis } from './StarMetropolis.js';
import { skyline } from './StarDowntown.js';
import { createHeadOffice } from './StarHeadOffice.js';
import { cityTraffic,cityViaduct } from './StarViaduct.js';
import { plazaScreens } from './StarMedia.js';
import { createCityRoutes } from './StarCityRoutes.js';
import { traveller, createTravellerParts,cityAccents as accents,advanceGait } from './BeaconTraveller.js';
import { adaptiveBuffer, resolutionMode } from './ArenaBenchmark.js';
import { CampaignQuality,cityControls } from './CampaignQuality.js';
import { duelSites, outposts, beaten, unlocked, distance, accessible } from '../content/StarCircuit.js';

const tau=Math.PI*2;
const sunset=new T.Color(0xffaa70),moonlight=new T.Color(0x9fc3ff);
const skyNight=new T.Color(0x829ce1),pavementNight=new T.Color(0x64578e);
const amber=0xffc15e,ice=0x65eeff,ink=0x192947;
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

export function createCityStage(canvas,state,reduced,mode=preference(window)||resolutionMode(window),controls=cityControls(window),onFootfall){
  const eco=mode==='eco',ultra=mode==='ultra';
  let quality=mode==='adaptive'?new CampaignQuality(controls):null;
  const options={antialias:!eco,powerPreference:'high-performance'};
  if(!canvas.getContext('webgl2',{...options,alpha:true}))return null;
  const renderer=new T.WebGLRenderer({canvas,...options});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.27;
  renderer.shadowMap.enabled=!eco;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,355);
  const radiance=skyLight(scene,{eco,ultra});
  let cinema=readCinema(window);

  const g={box:new T.BoxGeometry(),tile:pavingFace(),tube:new T.CylinderGeometry(1,1,1,eco?32:48),
    cone:new T.ConeGeometry(1,1,9),leaf:new T.SphereGeometry(1,eco?6:8,eco?4:6),rock:new T.IcosahedronGeometry(1,0),
    trunk:new T.CylinderGeometry(.65,1,1,7),column:new T.CylinderGeometry(1,1,1,10),coin:new T.CylinderGeometry(1,1,1,eco?12:20),
    star:starGeometry(),orb:new T.SphereGeometry(1,eco?8:12,eco?6:8)};
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const matte=eco?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:.56,metalness:.126});
  const finishSurface=campaignSurfaces({eco,ultra});
  if(eco)matte.onBeforeCompile=ecoFacades;
  else finishSurface(matte,'enamel');
  const paving=pavingMaterial(eco);
  const city=new T.Group();
  scene.add(city);
  const lamps=lanterns(city);
  const lighting=groundLight(eco);
  const probes=indirectVolume({ultra});
  const {add,finish}=architecture(city,g,lit,matte,paving,lamps,lighting,finishSurface,probes);
  const sky=harbourSky(scene,eco);
  const breeze=cityBreeze(scene,sky.sun,reduced);
  const clouds=cloudLayer(sky.sky.material,{eco,ultra});
  const showers=cityRain(scene,eco);
  const spray=wetFootsteps(scene,{eco,reduced});
  if(spray)sky.excluded.push(spray.drops);
  sky.excluded.push(showers.drops);
  const climate=cityClimate(state,window);
  const mirror=eco?null:bayReflection(scene,renderer,sky.water,sky.excluded,ultra);
  const encounter=encounterStage(scene);
  const signal=state.champion?morningSignal(city,eco):null;
  const walkers=passers(city,eco);
  const train=railway(scene,add);
  const signs=citySigns(city,eco,renderer.capabilities.maxTextureSize);
  const {addLabel}=signs;
  const exhibits=[];
  const stream=cityStreaming(scene,eco,{invalidate(){
    idle?.invalidate();
    redrawBench();
  }});
  sky.noise.userData.sharedCampaignResource=true;
  const airship=flightScene(city,state,eco,reduced,exhibits);
  const celebration=titleScene(city,airship.tower.lifts.material,eco);
  const square=clockPlaza({scene:city,add,addLabel,eco,exhibits,reduced,state});
  const stadium=aquaticStadium({scene:city,add,eco,reduced,stream,noise:sky.noise});
  const museum=museumGallery({scene:city,addLabel,eco,stream,noise:sky.noise});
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
  const windows=skyline(city,eco);
  const office=createHeadOffice(city,eco,exhibits);
  cityViaduct(add,eco);
  const traffic=cityTraffic(city,eco);
  plazaScreens({scene:city,add,eco,state,exhibits});
  const routes=createCityRoutes({scene:city,add,addLabel,state,reduced,train,eco});
  const bridges=harbourBridges({scene:city,add,addLabel,eco,state,stream});
  const redrawBench=()=>canvas.dispatchEvent(new Event('bench-ready'));
  const school=schoolLights(city,eco,reduced,redrawBench);
  const streetBattle=sparring(city,eco,reduced,redrawBench);
  const streetDuel=streetChallenge(city,eco,reduced,redrawBench);
  const ring=campaignRing(scene,eco,false,redrawBench);
  const station=stream.area(scene,'gare',root=>stationHall(root,eco,reduced,scene));
  const shop=stream.area(scene,'boutique',(root,jobs)=>shopRoom(root,eco,reduced,jobs));
  let hall,boutique;
  const commuting=cityRivals(state);
  const appointments=departing=>{
    const {night,weather}=climate.conditions;
    return commuting.plan(meetingPeriod(night,weather),departing);
  };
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
  const illuminate=lighting.apply(paving,sky.noise,street.uniforms,spray);
  finishSurface(paving,'asphalt');
  probes?.apply(paving);
  probes?.apply(matte);
  const lens=campaignLens(renderer);
  const paintWorld=()=>renderWorld(renderer,scene,camera,mirror);
  let wetStreet=null,optic='natural',storm=0,depth=null;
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
  const parts=createTravellerParts({reduced,eco,probes});
  const hero=traveller(true,0x33518c,parts,0);
  scene.add(hero.root);
  const ceremony=createCeremony(g,state,scene);
  sky.excluded.push(ceremony.glove);
  const {wearable}=ceremony;
  wearable.scale.setScalar(.141);
  wearable.rotation.set(0,-Math.PI/2,0);
  wearable.position.set(-.095,-.038,0);
  (hero.starWrist||hero.leftWrist).add(wearable);

  const people=duelSites.map((v,i)=>{
    const role=v.host??i,tint=accents[role];
    const actor=traveller(false,tint,parts,role%4,role);
    actor.setEquipment('battle-city');
    actor.root.position.set(v.x,.066,v.z);
    const color=!unlocked(state,v)?0x897d96:
      (v.site||v.valley?beaten(state,v):i===6?state.semi:i===7?state.champion:state.fragments.includes(i))?ice:amber;
    const marker=new T.Mesh(g.star,new T.MeshBasicMaterial({color,toneMapped:false}));
    marker.scale.setScalar(.163); marker.position.set(v.x,2.84,v.z);
    scene.add(actor.root,marker);
    return {actor,v,marker,tint:new T.Color(tint),walk:{weight:0,phase:0},welcome:0};
  });
  const crowd=crowdBatches(scene,parts,[{actor:hero,tint:new T.Color(0x33518c)},...people],wearable,eco);
  const eye=new T.Vector3(),aim=new T.Vector3(),prior=new T.Vector3();
  let duelArena,ridingWorld,ridingMachine,shadowWorld,gazerWorld,projectionArena,battleCityWorld,soulWorld,soulRival;
  try{ridingMachine=window.localStorage.getItem('ygo_riding_machine_v1');}catch{}
  const equipmentPoint=new T.Vector3(),equipmentNormal=new T.Vector3();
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
    if(['sparring','spar-choice','museum','aquarium'].includes(lastMode)||reduced&&['workbench','lifts','lift-hit'].includes(lastMode))redrawBench();
  });
  resize.observe(canvas);
  const disposeResources=campaignResources(renderer,scene,mirror,sky);
  function draw(view,focus,yaw,zoom,elapsed,dt,pitch=0,path=[],measuring=false,first=false,boardCamera=null,visit=null){
    const streetView=first&&view==='walk';
    const worn=view==='glove'&&focus?.worn;
    const atEye=streetView||worn||view==='photo'&&focus.shot==='eyes';
    if(resizePending&&view!=='table'){size();resizePending=false;idle?.invalidate();}
    const tick=!measuring&&climate.step(view,visit?.seconds??dt,visit?.goal??focus);
    if(tick||commuting.moving)idle?.invalidate();
    if(idle?.skip(measuring?'profile':view,state.spot,yaw,streetView?-1:zoom,pitch,path.length?path:null)){
      quality?.pause();
      return;
    }
    const photo=view==='photo';
    const surveying=view==='survey';
    const postcard=surveying||photo;
    const showtime=view==='aquarium';
    if(photo&&focus.frozen||(view==='loc-title'||showtime)&&focus.paused)dt=0;
    if(!reduced)t+=dt;
    if(photo&&atEye){
      yaw+=focus.yaw;
      pitch-=focus.pitch;
    }else if(photo&&focus.shot==='here'){
      yaw+=focus.yaw;
      pitch=T.MathUtils.clamp(pitch-focus.pitch,-.33,.78);
    }
    const p=state.spot, actor=hero.root, walking=last&&distance(p,last)>.0001;
    const arenaVisit=view==='arena';
    const spectacle=view==='combat'&&focus?.take?.immersive===true;
    const domino=!spectacle&&(view==='battle-city'||view==='soul'||!!focus?.battleCity&&['table','versus','combat'].includes(view));
    const soulView=view==='soul';
    const rivalId=focus?.soul?.villainId||focus?.opponent?.characterId;
    const knownRival=rivalId&&['versus','combat'].includes(view);
    if(knownRival&&soulRival?.id!==rivalId){soulRival?.dispose();soulRival=characterDuelRig(rivalId,{reduced});scene.add(soulRival.root);}
    if(soulRival)soulRival.root.visible=!!knownRival;
    if(domino&&!battleCityWorld){
      battleCityWorld=createBattleCityWorld(scene,{eco,reduced});
      soulWorld=createSoulCardWorld(battleCityWorld.root,{eco,reduced,onReady:()=>canvas.dispatchEvent(new Event('bench-ready'))});
    }
    const dominoCourt=domino&&view!=='battle-city'&&!soulView?(focus.soul?soulWorld.court(focus,focus.soul.id):battleCityWorld.court(focus,focus.battleCity?.place)):null;
    const shadow=!spectacle&&(view==='shadow'||!!focus?.shadow&&['table','versus','combat'].includes(view));
    if(spectacle&&!projectionArena){
      projectionArena=createDuelArena(scene,eco,{reduced,deviceScale:1/3.2});
      projectionArena.root.position.set(0,512,0);projectionArena.root.scale.setScalar(3.2);
    }
    if(projectionArena)projectionArena.root.visible=spectacle;
    const gazer=view==='gazer';
    if(!arenaVisit)duelArena?.restoreActors?.();
    if(shadow&&!shadowWorld)shadowWorld=createShadowWorld(scene,{eco,reduced});
    const shadowCourt=shadow&&view!=='shadow'?shadowWorld.court(focus,readShadowProgress(canvas)):null;
    const riding=!spectacle&&(view==='riding'||!!focus?.riding&&['table','versus','combat'].includes(view));
    if(riding&&!ridingWorld)ridingWorld=ridingScene(scene,{eco,reduced});
    const projectionLead=view==='combat'?Math.max(8,runnerProfile(ridingMachine).length*.6+3):0;
    const ridingCourt=riding&&view!=='riding'?ridingWorld.court(focus,t,ridingMachine,projectionLead):null;
    const target=walking?Math.atan2(p.x-last.x,p.z-last.z):focus?.x!=null?Math.atan2(focus.x-p.x,focus.z-p.z):Math.PI+yaw;
    actor.rotation.y+=Math.atan2(Math.sin(target-actor.rotation.y),Math.cos(target-actor.rotation.y))*
      (reduced||!last?1:1-Math.exp(-dt*17));
    const landed=advanceGait(walk,walking?distance(p,last):0,dt,reduced)&&view==='walk';
    if(landed)onFootfall?.(p);
    actor.position.set(p.x,.075,p.z);
    last=p;
    const concourse=view==='concourse';
    const shopping=view==='shop'||view==='shop-item'||view==='shop-desk';
    const interior=concourse||shopping;
    if(!interior)hero.update(t,walk,false);
    const film=view==='film',talk=view==='talk',versus=view==='versus',mobile=camera.aspect<.85;
    const combat=view==='combat'||view==='lift-hit';
    if(view==='lifts'&&lastMode!=='lifts')void warmFigures();
    const spar=combat||view==='spar-choice'||view==='sparring'&&!!focus?.duel;
    const printed=spar&&!!focus.printed;
    const title=view==='loc-title';
    const aloft=title||view==='lifts'||!!focus?.flight||focus?.locator?.air||focus?.locator?.tower||view==='skydeck'||view==='flight'||view==='takeoff'||view==='skycup'||
      view==='photo'&&focus.shot==='flight';
    const flyingCourt=airship.position(t,view,focus);
    if(film&&focus&&!focus.memory)appointments(focus);
    const visiting=['walk','photo','rail','station','site','vista','await-rival','map','rivals'].includes(view)||worn||talk&&focus?.kind==='meeting';
    if(visiting)appointments();
    const guestsNow=visiting?commuting.step(dt,view,focus):
      talk||film||versus||spar?null:commuting.active;
    const inspect=ceremony.update(view,focus,t,elapsed,reduced,eye,aim,camera.aspect)&&!worn;
    wearable.visible=hero.equipment==='kingdom'||hero.equipment==='legacy'||view==='glove';
    actor.visible=!inspect&&!talk&&!(film&&focus?.memory)&&!focus?.lastLight;
    const sea=view==='sea'||view==='sea-chart'||view==='sea-stop'?focus:null;
    const boating=!!sea||view==='dock'||view==='crossing'||view==='strait'||view==='landing';
    const passage=sea?{from:sea.from,pose:sea.pose,free:true}:
      view==='dock'&&focus?.heat?finalCrossing(eye,aim,focus.heat,elapsed,reduced,camera.aspect,false):
      view==='strait'?linkCamera(eye,aim,camera.aspect,false,elapsed,reduced,focus.deckView):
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
    if(!printed&&lastMode==='sparring')streetBattle.close();
    if(!spar||printed||combat)streetDuel.close();
    if(!combat)ring.close();
    if(bench)benchCamera(camera,eye,aim,focus,viewportWidth,viewportHeight);
    else if(['workbench','lifts','lift-hit','museum','equipment','arena','gazer','shadow','battle-city','soul'].includes(lastMode))camera.clearViewOffset();
    if(printed)streetBattle.draw(focus,eye,aim,camera,viewportWidth,viewportHeight,elapsed);
    const table=view==='table';
    if(table){
      if(focus.locator?.double){
        aquariumCamera(eye,aim,mobile,null,{panel:3},camera.aspect);
      }else if(focus.locator?.index===0){
        eye.set(focus.x-3.1,2.14,focus.z+6.6);
        aim.set(focus.x+.7,2.63,focus.z-6.1);
      }else venueShot(focus.index,eye,aim);
    }
    if(view==='valley')valleyShot(focus,eye,aim,mobile,elapsed,reduced);
    const flow=view==='confluence'&&riverFrame(elapsed,reduced,focus.step);
    if(flow)riverCamera(flow,mobile,eye,aim);
    const exhibit=view==='museum';
    const remote=aloft||spar||bench||exhibit||showtime||boating||closing||table||!!flow||view==='valley'||view==='store'||postcard&&cameraView(focus.shot,eye,aim,mobile,camera.aspect);
    if(showtime)aquariumCamera(eye,aim,mobile,focus.time,focus,camera.aspect);
    if(exhibit){
      museumCamera(eye,aim,mobile,focus,camera.aspect);
      camera.setViewOffset(viewportWidth,viewportHeight,mobile?0:.176*viewportWidth,mobile?.18*viewportHeight:0,viewportWidth,viewportHeight);
    }
    if(remote)actor.visible=false;
    let nearest=Infinity;
    for(const npc of people){
      const {actor:other,v,marker}=npc;
      const selected=(talk||film||versus)&&v.index===focus?.index;
      const visit=guestsNow?.find(r=>r.index===v.index);
      const post=selected&&focus.locator?focus:visiting&&v.index===0&&inClockSquare(p)?locatorSites[0]:
        visiting&&v.index===aquariumSite.index&&inAquarium(p)?aquariumSite:visit||v;
      const dist=distance(post,remote?eye:p);
      other.root.visible=!arenaVisit&&!shadow&&!domino&&!gazer&&!riding&&!exhibit&&!showtime&&!aloft&&!interior&&!spar&&!bench&&!table&&!flow&&view!=='store'&&(!talk&&!versus&&!focus?.memory||selected)&&!inspect&&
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
    encounter.draw(versus&&(ridingCourt?.site||dominoCourt?.site||flyingCourt||focus),versus&&encounterId(focus,focus.loan||state.deck),elapsed,camera.aspect,hero,versus&&(knownRival?soulRival:people[focus.index].actor),eye,aim);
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
          eye.set(29-u*18,42-u*24.2,23-u*8.6);
          aim.set(3.2-u*3.2,5.3-u*1.1,-10+u*4);
        }else{
          const u=reduced?.52:T.MathUtils.smoothstep(elapsed,3.12,6.99);
          eye.set(-5.4+u*7.1,7.6-5.01*u,16.9-u*3.24);
          aim.set(0,7.36-u*5.42,-14+u*16.5);
        }
      }
    }else if(talk){
      const side=focus.index===3?Math.PI/2:focus.index===4?-Math.PI/2:0;
      const a=focus.kind==='meeting'?focus.angle+.2:focus.index===3||focus.index===4||focus.index===7?side+.26:Math.atan2(p.x-focus.x,p.z-focus.z)+.32+turn*.12;
      const selected=people[focus.index].actor.root;
      selected.rotation.y=a-.24;
      const r=mobile?1.91:1.62;
      eye.set(focus.x+Math.sin(a)*r,1.84,focus.z+Math.cos(a)*r);
      const offset=canvas.clientWidth>=840&&canvas.clientHeight>=500?Math.min(1.21,camera.aspect*.26*r):0;
      aim.set(focus.x+Math.cos(a)*offset,mobile?1.22:offset?1.48:1.25,focus.z-Math.sin(a)*offset);
    }else if(atEye){
      eyeCamera(eye,aim,p,yaw,pitch);
      actor.visible=false;
    }else if(!remote&&!versus){
      const sx=Math.sin(yaw),sz=Math.cos(yaw);
      let range=zoom*(mobile?6.85:5.58);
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
        if(inClockSquare(p)&&z>51.52&&x>75.55&&x<98.45)continue;
        if(inAquarium(p)&&z>51.52&&x< -75.55&&x> -98.45)continue;
        if(!((onBridge(p)||onArcade(p))&&Math.abs(x)>19&&Math.abs(x)<100)&&!accessible({x,z},state.champion)){range=Math.max(.56,d-.25);break;}
      }
      const street=1-T.MathUtils.smoothstep(Math.max(Math.abs(p.x),Math.abs(p.z)),13,18);
      // Frame a face across the street instead of lining it up behind
      // the player's head. Pull in both offsets near walls.
      const shoulder=street*(mobile?1.88:1.75)*T.MathUtils.smoothstep(range,2.15,5.51);
      const lead=shoulder*(mobile?.055:.19);
      eye.set(p.x+sx*range+sz*shoulder,1.6+range*(.37-.164*street+pitch),p.z+sz*range-sx*shoulder);
      const focusHeight=2.25-.09*street-pitch*1.6;
      const nearAim=.742+range*.233;
      aim.set(p.x-sx*1.94+sz*lead,Math.min(focusHeight,nearAim),p.z-sz*1.94-sx*lead);
      centre.limitCamera(p,eye);
      club.camera(p,eye);
      limitArcadeCamera(p,eye);
      if(onBridge(p))bridges.camera(p,eye);
      square.camera(p,eye,aim,pitch);
      stadium.camera(p,eye,aim,pitch);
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
    const conditions=climate.shot(view,focus,inspect||interior||surveying||closing||aloft);
    routes.draw({camera,eye,aim,hero,t,elapsed,view,focus,frame,conditions});
    hall=station(concourse);
    boutique=shop(shopping);
    hall?.draw(view,focus,camera,eye,aim,hero,t,elapsed,conditions.night);
    boutique?.draw(shopping,focus,camera,eye,aim,hero,people[1].actor,t);
    if(shopping){
      fill.position.set(.13,66.58,-4.371);
      fill.color.setHex(0xffe6d2);
      fill.intensity=6.294;
    }
    celebration(title&&focus,camera,eye,aim,hero,people,t,reduced);
    if(aloft){
      if(view==='lifts')airship.tower.race(focus,camera,eye,aim,hero,people,t,elapsed);
      else if(!title&&!versus&&!combat)airship.draw(view,focus,camera,eye,aim,hero,people[focus.index]?.actor,t,elapsed,mobile);
      fill.position.copy(aim);fill.position.y+=1.55;
      fill.color.setHex(ice);
      fill.intensity=2.7;
    }
    if(table&&boardCamera) courtPose(focus.index===7&&!focus.locator&&!focus.flight?
      {...focus,x:arenaPlace.x,z:arenaPlace.z}:focus,boardCamera,eye,aim,flyingCourt);
    if(spar&&!printed){
      const {flash,point}=combat?
        ring.draw(spectacle?{...focus,x:0,z:0,altitude:512+arenaBounds.y*3.2,deckAngle:0}:ridingCourt?.site||dominoCourt?.site||flyingCourt||focus,focus.take,view==='lift-hit'&&reduced?1.14:elapsed,eye,aim,camera,
          focus.attackingHost>=0?people[focus.attackingHost].actor:hero,focus.index<0?hero:knownRival?soulRival:people[focus.index].actor):
        streetDuel.draw(focus,eye,aim,camera,viewportWidth,viewportHeight,elapsed,hero,people[focus.index].actor);
      fill.position.copy(point);
      fill.color.setHex(flash>.09?amber:ice);
      fill.intensity=combat?.48+flash*2.7:1.1+flash*4.6;
    }
    // The classification overlay occupies the bottom of the display in
    // portrait and a column at the right on short landscape screens.
    if(view==='lifts'||view==='lift-hit'){
      const short=viewportHeight<=500&&viewportWidth>=530;
      const dx=short&&view==='lifts'?.125*viewportWidth:0;
      const dy=view==='lift-hit'?(short?.086:mobile?.157:.052)*viewportHeight:0;
      if(dx||dy)camera.setViewOffset(viewportWidth,viewportHeight,dx,dy,viewportWidth,viewportHeight);
    }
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
    if(view==='equipment'){
      actor.visible=true;
      const glove=focus.equipment==='kingdom';
      if(glove)hero.update(t,{phase:0,weight:0},false,1,0);
      else hero.duelPose(focus.opened?1:0,{lp:8000,occupied:[]});
      actor.updateMatrixWorld(true);
      const mount=glove?(hero.starWrist||hero.leftWrist).parent:hero.console;
      mount.getWorldPosition(equipmentPoint);
      equipmentNormal.set(glove?1:.25,glove?-.13:0,glove?0:1).transformDirection(mount.matrixWorld);
      const angle=focus.angle||0;
      equipmentNormal.applyAxisAngle(new T.Vector3(0,1,0),angle);
      eye.copy(equipmentPoint).addScaledVector(equipmentNormal,mobile?1.12:1.04);
      eye.y+=.23;
      aim.copy(equipmentPoint);
      camera.setViewOffset(viewportWidth,viewportHeight,mobile?0:-.23*viewportWidth,mobile?.24*viewportHeight:0,viewportWidth,viewportHeight);
    }
    if(arenaVisit){
      duelArena??=createDuelArena(city,eco,{reduced});
      duelArena.setVariant(focus.variant);
      actor.position.set(arenaPlace.x+focus.x,arenaBounds.y,arenaPlace.z+focus.z);
      actor.rotation.y=focus.bearing||0;
      actor.visible=focus.shot===-1&&!focus.first;
      hero.update(t,focus.walk||{phase:0,weight:0},false);
      if(focus.shot<0)duelArena.walkCamera(focus,eye,aim,camera.aspect);
      else duelArena.camera(focus.shot,eye,aim,camera.aspect);
      duelArena.placeActors?.([hero,people[7].actor,people[5].actor,people[6].actor],t,{active:focus.active,visitor:focus.shot<0,eye});
      if(Math.hypot(actor.position.x-eye.x,actor.position.z-eye.z)<.65)actor.visible=false;
      camera.setViewOffset(viewportWidth,viewportHeight,mobile?0:-.15*viewportWidth,mobile?.18*viewportHeight:0,viewportWidth,viewportHeight);
    }
    if(riding){
      actor.visible=false;
      if(combat&&soulRival)soulRival.root.visible=false;
      if(view==='riding')ridingMachine=focus.machine;
      ridingWorld.update(view==='riding'?focus:ridingCourt.state,t,dt,conditions.night);
      if(table&&boardCamera) courtPose(focus,boardCamera,eye,aim,ridingCourt.site);
      else if(!combat){
        const lens=ridingWorld.camera(eye,aim,view==='riding'?focus:ridingCourt.state,camera.aspect);
        camera.fov=lens.fov;camera.updateProjectionMatrix();
      }
    }
    if(gazer){
      gazerWorld??=gazerLesson(scene,{eco,onReady:()=>canvas.dispatchEvent(new Event('bench-ready'))});
      gazerWorld.draw(focus,t,hero,eye,aim,camera.aspect);
      camera.setViewOffset(viewportWidth,viewportHeight,mobile?0:-.16*viewportWidth,mobile?.19*viewportHeight:0,viewportWidth,viewportHeight);
    }else gazerWorld?.hide();
    if(shadow){
      actor.visible=false;
      shadowWorld.draw(view==='shadow'?focus:shadowCourt.focus,t,dt);
      camera.clearViewOffset();
      shadowWorld.camera(view==='shadow'?focus:shadowCourt.focus,eye,aim,camera.aspect,camera);
      if(table&&boardCamera)courtPose(focus,boardCamera,eye,aim,shadowCourt.site);
      else if(view==='shadow'){
        camera.fov=focus.p.first?72:62;camera.updateProjectionMatrix();
      }
    }else if(shadowWorld)shadowWorld.root.visible=false;
    if(domino){
      if(!combat&&!versus)actor.visible=false;
      const captive=soulView?soulEncounter(focus.id):null;
      const localFocus=view==='battle-city'?focus:{p:{x:captive?.x??dominoCourt?.site.x??0,z:captive?.z??dominoCourt?.site.z??0,first:false},table:true,moving:false};
      battleCityWorld.draw(localFocus,t,dt);
      soulWorld.draw(readSoulCardProgress(canvas,state),t);
      soulWorld.root.visible=!localFocus.interior;
      if(view==='battle-city'||soulView){
        camera.fov=soulView?54:localFocus.p.first?72:62;camera.updateProjectionMatrix();
        if(soulView)soulWorld.camera(focus.id,eye,aim,camera.aspect,camera);
        else battleCityWorld.camera(localFocus,eye,aim,camera.aspect,camera);
      }else if(table&&boardCamera){
        courtPose(focus,boardCamera,eye,aim,dominoCourt.site);
        for(const item of soulWorld.seals)if(item.friend)item.friend.group.visible=false;
      }
    }else if(battleCityWorld)battleCityWorld.root.visible=false;
    club.update(eye);
    city.visible=train.visible=!inspect&&!interior&&!riding&&!shadow&&!spectacle&&!domino;
    if(spectacle)projectionArena.draw(t,eye,{active:true,visit:true,dt,lp:focus.take.life});
    const night=shadow?1:title?(focus.cut===2?.35:.172):shopping?.084:closing?frame.night:conditions.night;
    const {weather,rain,minute,dawn,overcast}=conditions;
    if(!riding)ridingWorld?.hide();
    const arenaDuel=!!focus&&focus.index===7&&!focus.locator&&!shadow&&!riding&&['table','versus','combat'].includes(view);
    if(arenaDuel&&!duelArena)duelArena=createDuelArena(city,eco,{reduced});
    duelArena?.draw(t,eye,{active:arenaVisit?focus.active:arenaDuel,visit:arenaVisit,variant:arenaVisit?focus.variant:'classic',dt,lp:arenaDuel?focus.arenaLP:null});
    const damp=wetSurface(weather)>.001;
    breeze(t,rain,night,photo?0:quality?.level);
    bridges.draw(t,eye,night,weather);
    square.draw(t,eye,night,weather,minute??(night<.28?'day':night<.74?'sunset':'night'),view,conditions.sweep);
    shopAt.update?.(p,eye,view,dt,night,reduced);
    centre?.update?.(closing?1.74+4.17*frame.u:t,remote||film?eye:p,view,dt,night,eye,minute);
    if(city.visible)valley.draw(t,eye,night,view,focus,state,flow,weather);
    citySun(sky.sun,night,title||shopping||closing||inspect?null:minute);
    airship.light(t,night,sky.sun,eye);
    if(city.visible||concourse)windows(night,rain,sky.sun);
    if(city.visible)office.update(t,eye,night,rain,sky.sun,reduced);
    key.target.position.set(inspect?0:aim.x,inspect?64:interior||aloft||riding||shadow||spectacle||domino?aim.y:0,inspect?0:aim.z);
    key.position.copy(key.target.position).addScaledVector(sky.sun,52);
    // Let the street lamps take over as the blue hour ends. The rear
    // light and hemisphere also see the sky, including in Eco, where
    // these three lights are the only ones that reach the geometry.
    const blueHour=inspect||interior?0:T.MathUtils.smoothstep(night,.31,.93);
    key.intensity=inspect||shopping?2.45:(3.72-1.6*night-1.15*blueHour)*(1-.42*overcast);
    ambient.intensity=inspect||shopping?1.82:1.75-.52*night-.31*blueHour;
    ambient.color.setHex(0xffedeb).lerp(skyNight,blueHour);
    ambient.groundColor.setHex(0x848dcc).lerp(pavementNight,blueHour);
    rim.intensity=1.55-.89*blueHour;
    key.color.setHex(0xffd5aa).lerp(sunset,T.MathUtils.smoothstep(night,.14,.43))
      .lerp(moonlight,T.MathUtils.smoothstep(night,.56,.85));
    if(dawn&&!inspect&&!interior)key.color.lerp(moonlight,.23*dawn);
    if(overcast)key.color.lerp(moonlight,.42*overcast);
    const shot=inspect?'award':film&&!focus&&elapsed<3.12?'bay':atEye&&!photo?'eyes':view;
    const lerp=lastMode===shot&&!aloft&&!shopping&&!atEye&&!showtime&&!riding&&!reduced&&!postcard&&!boating&&!closing&&!table&&!bench&&!flow&&!versus&&!spar&&view!=='rail'?1-Math.exp(-dt*17):1;
    if(lerp===1){camera.position.copy(eye);prior.copy(aim);}
    else {camera.position.lerp(eye,lerp);prior.lerp(aim,lerp);}
    // The straight interpolation between two clear views can still cut
    // the corner of the museum or a shop door.
    if(view==='walk'&&!atEye&&lerp!==1)centre.limitCamera(p,camera.position);
    camera.lookAt(prior);
    if(spar&&!printed)(combat?ring:streetDuel).detail(camera,canvas.height);
    if(photo){
      const local=focus.shot==='here'||atEye;
      movePhoto(camera,local?0:focus.yaw,local?0:focus.pitch,camera.aspect,focus.focal,atEye);
    }else if(!table&&!spar&&(interior||versus||atEye||showtime||['shop','shop-item','shop-desk','concourse','eyes','photo','versus','sparring','spar-choice','lift-hit','aquarium'].includes(lastMode))){
      const fov=showtime?aquariumFov(focus,camera.aspect):shopping&&focus.showcase?48:interior?mobile?77:67:versus?encounterLens(camera.aspect):atEye?mobile?75:69:camera.aspect<.84?65:57;
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    }
    // The lens may still be catching up with the traveller. Use its
    // actual frustum and preserve reflected subjects outside the frame.
    square.clip(camera,view);
    museum.clip(camera,view);
    const submerged=!!stadium.limit(camera,view);
    const level=photo?0:quality?.level||0;
    frameLevel=level;
    key.castShadow=renderer.shadowMap.enabled=!eco&&(photo||!quality||quality.shadows);
    if(city.visible){
      cull(camera,key.castShadow,level,table&&boardCamera&&!flyingCourt?focus.index:-1);
      valley.cull(camera);
    }
    wetStreet=damp&&street.mesh?.visible&&!boating&&!flow&&camera.position.y<10&&
      (Math.abs(aim.z)<18&&Math.abs(aim.x-Math.round(aim.x/120)*120)<18||
        inClockSquare(aim)&&aim.x>=clockCourt.left)?street:null;
    const water=boating||!!flow||closing;
    const mirrorView=water||!!wetStreet||surveying&&['bay','harbour'].includes(focus.shot);
    const reflecting=!!mirror&&city.visible&&(ultra||photo||(quality?quality.reflections&&
      (mirrorView||quality.controls.reflections==='on'):water));
    stream.view(camera,!city.visible,level,reflecting);
    bridges.schools(camera.position,bench&&focus);
    stadium.draw(t,camera.position,night,weather,view,showtime?focus.time:postcard?3.3:elapsed,focus,table&&!!boardCamera);
    museum.draw(t,camera.position,night,view);
    stadium.clip(camera,view,submerged);
    stream.finish();
    if(worn)ceremony.raise(camera,elapsed,reduced);
    if(lastMode!==shot)quality?.pause();
    lastMode=shot;
    reminders(view==='walk'?guestsNow:null,camera,t,night,p);
    for(const {marker,post} of people)if(marker.visible){
      if(view==='walk'&&distance(post,p)<8.6&&streetSegment(p,post,state.champion)){marker.visible=false;continue;}
      if(marker.position.distanceToSquared(camera.position)<3.2**2){marker.visible=false;continue;}
      marker.lookAt(camera.position);
      marker.rotateY(.31*Math.sin(t*2));
    }
    if(city.visible)traffic(t,camera,sky.sun,night);
    if(city.visible)fleet(camera,t,night,passage);
    wake(passage?.pose,state,t,night,sea?.turn);
    buoys.draw(camera,t,night,sea,state);
    strait.draw(passagePhase(state),t,city.visible&&(boating||Math.hypot(eye.x+60,eye.z-53)<60));
    illuminate(night,weather,t,!reduced);
    spray?.draw(t,night,wetSurface(weather),landed,view==='walk'?hero:null,walk,level);
    showers.draw(rain>.001&&!reduced&&!table&&!bench&&!spar&&!(view==='rail'&&focus?.passenger),t,night,level,rain);
    glow(canvas.height,camera,night);
    lightLevel=night;
    guide(p,path,t);
    walkers(t,camera,p,postcard||closing||worn?'walk':view,reduced);
    if(concourse)hall.walkers(t,camera,focus);
    crowd(camera,level);
    radiance?.update(sky.sun,night,overcast,inspect||interior);
    probes?.update(night,overcast,cinema.bounce&&!inspect&&!interior);
    clouds?.(photo?0:quality?.pressure,cinema.clouds&&!inspect&&!interior);
    sky.update(t,camera,night,inspect||interior,overcast);
    const now=performance.now();
    distant.draw(camera,t,night,city.visible,overcast);
    mirror?.paint(camera,reflecting,wetStreet);
    optic=photo?(focus.optic||'natural'):ultra&&(city.visible||shopping||shadow||riding||domino)&&!table?'cinema':'natural';
    storm=shopping?1:overcast;
    depth=null;
    if(optic==='portrait')depth={point:focus.point||{x:.5,y:.5},aperture:.0117,tolerance:.123};
    else if(optic==='cinema'&&ultra){
      const close=talk||view==='shop-desk'||title&&focus.cut===1;
      const group=versus||spar||film&&!!focus||title&&focus.cut===0;
      depth={distance:camera.position.distanceTo(prior),aperture:close?.0089:group?.0062:0,
        tolerance:close?.29:2.188};
    }
    if(depth&&ultra){
      depth.light=cinema.rays&&!interior&&!inspect&&!shopping?key:null;
      depth.bounce=cinema.bounce;
      depth.dt=dt;
      depth.motion=!reduced&&!photo&&!atEye&&!(view==='skydeck'&&(focus.first||focus.lookout))&&cinema.blur&&
        ['walk','rail','concourse','skydeck','shop','sea','riding','shadow'].includes(view)&&!(view==='riding'&&focus.first)&&!(view==='shadow'&&focus.p.first)?shot:null;
    }
    lens.paint(camera,sky.sun,night,optic,storm,paintWorld,depth,cinema.look);
    if(quality&&!photo&&!table&&view!=='profile'&&!(reduced&&bench)){
      const prev=quality.level;
      quality.sample(now,performance.now()-now);
      if(quality.level!==prev)resizePending=true;
    }
  }
  const pickRay=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
  const crown=new T.Vector3();
  // Only a nearby person in the same accessible aisle gets an interactive
  // label. Measure against the skinned actor after it gives way at a post.
  function invitation(){
    const p=state.spot;
    let best=Infinity,choice=null;
    for(const {actor,post} of people){
      if(!actor.root.visible||!post)continue;
      const gap=distance(post,p);
      if(gap>=8.6||gap>=best||!streetSegment(p,post,state.champion))continue;
      crown.copy(actor.root.position);
      crown.y+=2.075;
      crown.project(camera);
      if(Math.abs(crown.z)>=1||Math.abs(crown.x)>.92||Math.abs(crown.y)>.94)continue;
      const x=(1+crown.x)*viewportWidth*.5,y=(1-crown.y)*viewportHeight*.5;
      if(y<90||y>viewportHeight-90)continue;
      best=gap;
      choice={post,x,y,gap,width:viewportWidth,height:viewportHeight};
    }
    return choice;
  }
  function pick(x,y) {
    const rect=canvas.getBoundingClientRect();
    pickRay.setFromCamera(new T.Vector2((x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height),camera);
    if(lastMode==='shadow')return shadowWorld?.pick(pickRay.ray);
    if(lastMode==='battle-city')return battleCityWorld?.interior?battleCityWorld.pick(pickRay.ray):soulWorld?.pick(pickRay.ray)||battleCityWorld?.pick(pickRay.ray);
    if(lastMode==='sea')return buoys.pick(pickRay.ray);
    if(lastMode==='concourse')return hall.pick(pickRay.ray);
    if(lastMode==='shop')return boutique.pick(pickRay.ray);
    if(lastMode==='arena')return duelArena?.pick(pickRay.ray,true);
    const flight=airship.pick(pickRay.ray,state.spot);
    if(lastMode==='skydeck'||flight)return flight;
    const clock=square.pick(pickRay.ray,state.spot);
    if(clock)return clock;
    const tank=stadium.pick(pickRay.ray,state.spot);
    if(tank)return tank;
    const site=reminders.pick(pickRay.ray)||valley.pick(pickRay.ray,state.spot)||dockAt(pickRay.ray,state.spot)||club.pick(pickRay.ray,state.spot)||bridges.pick(pickRay.ray,state.spot)||routes.pick(pickRay.ray);
    if(site)return site;
    const hit=pickRay.ray.intersectPlane(ground,new T.Vector3());
    for(const {post,v,actor} of people){
      if(!actor.root.visible||distance(post||v,state.spot)>60) continue;
      const d=actor.root.position.clone().setY(1.23).project(camera);
      if(d.z>=-1&&d.z<=1 && Math.hypot((d.x+1)*rect.width/2+rect.left-x,(1-d.y)*rect.height/2+rect.top-y)<40) return post||v;
    }
    const relic=museum.pick(pickRay.ray,state.spot);
    if(relic)return relic;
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
      lens.paint(camera,sky.sun,lightLevel,optic,storm,paintWorld,depth,cinema.look);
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
  function perspective(site,state,source,w,h,lp){
    courtLens(renderer,camera,source,w,h);
    draw('table',lp?{...site,arenaLP:lp}:site,0,1,0,0,0,[],false,false,source);
  }
  const setWeather=id=>{if(id==='cycle'||Object.hasOwn(forecasts,id)){climate.setWeather(id);idle?.invalidate();}};
  const setTime=key=>{climate.setTime(key);idle?.invalidate();};
  return {draw,pick,invitation,capture,venuePhoto,perspective,setWeather,setTime,appointments,commuting,
    setEquipment(id){hero.setEquipment?.(id);idle?.invalidate();},
    setGazer(enabled){setGazerVisibility(scene,enabled);idle?.invalidate();},
    get cycle(){return climate.cycle;},
    get cycleElapsed(){return climate.elapsed;},
    get weather(){return climate.cycle.weather;},
    get hour(){return climate.hour;},
    get conditions(){return climate.conditions;},
    setCycle(values,seconds,override){
      climate.setCycle(values,seconds,override);
      idle?.invalidate();
    },
    combat:(site,state,take,t,dt)=>draw('combat',{...site,take},0,1,t,dt),
    get controls(){return quality?.controls;},
    get cinema(){return cinema;},
    setCinema(values){cinema=cinemaOptions(values);idle?.invalidate();},
    // Standard and Adaptive share geometry, lights, materials and targets.
    // Changing between them only requires a new drawing-buffer policy.
    configure(values,next=mode){
      if(next!==mode){
        if(eco||ultra||!['standard','adaptive'].includes(next))return false;
        mode=next;
        quality=mode==='adaptive'?new CampaignQuality(values):null;
      }else quality?.configure(values);
      resizePending=true;
      idle?.invalidate();
      return true;
    },
    ready(point){
      if(!lastMode)stadium.prepare(point??state.spot);
      // Only explicit still captures wait for the full shelf of prints.
      // Walking into the room never blocks the draw loop.
      return awaitExhibits([...exhibits,...stream.jobs()],boutique?5000:undefined);
    },
    streaming:()=>({...stream.report(),architecture:cull.report()}),
    viewport,context:()=>renderer.getContext(),geometryBytes:()=>sceneBytes(scene),metrics,dispose(){
    resize.disconnect();
    idle?.dispose();
    duelArena?.dispose();
    ridingWorld?.dispose();
    shadowWorld?.dispose();
    projectionArena?.dispose();
    soulWorld?.dispose();
    soulRival?.dispose();
    battleCityWorld?.dispose();
    gazerWorld?.dispose();
    radiance?.dispose();
    lens.dispose();
    streetBattle.close();
    streetDuel.close();
    ring.close();
    buoys.dispose();
    encounter.dispose();
    strait.dispose();
    distant.dispose();
    school.draw(null);
    centre?.dispose?.();
    club.dispose();
    office.dispose();
    disposeResources();
    stream.dispose();
    boutique=hall=null;
  }};
}
