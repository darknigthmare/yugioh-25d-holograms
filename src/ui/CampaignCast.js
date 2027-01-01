import * as T from 'three';
import { cityAccents,coastAccents,createTravellerParts,traveller } from './BeaconTraveller.js';
import { posts } from '../content/BeaconStory.js';
import { allVenues } from '../content/StarCircuit.js';
import { createPublicDuelModels } from './PublicDuelModels.js';
import { arenaContact } from './CampaignPodium.js';
import { castCourtDimensions } from './CampaignCourt.js';
import {characterDuelRig} from './CharacterDuelRig.js';

// This layer lives inside the existing renderer and uses its camera. Its
// inputs are the public zone anchors, console gestures and LP totals. No
// snapshot of the game, DOM references or hidden card identifiers.
const pale=new T.Color(0x88f8ff);
const warm=new T.Color(0xff9966);

// The front rail faces the other player's side. The two cast members
// share the field's camera, while their podium stays outside the zones.
function castMember(owner,parts,role,tint,layout,characterId=null,reduced=false){
  const self=owner==='player';
  const actor=characterId?characterDuelRig(characterId,{owner,reduced}):traveller(self,tint,parts,role%4,role);
  if(actor.equipment==='legacy')actor.setEquipment('battle-city');
  actor.solo(1,{tails:true,shadow:true});
  actor.root.traverse(o=>{o.castShadow=false;});
  actor.root.scale.setScalar(1/layout.scale);
  actor.root.rotation.y=self?Math.PI:0;
  actor.update(0);actor.duelPose(1,{lp:null,occupied:[]});
  const group=new T.Group();
  group.name=self?'Challenger':'Host';
  group.position.set(0,(layout.ground-layout.height)/layout.scale,(self?1:-1)*(layout.end??14.8));
  group.userData.castScale=layout.scale;
  group.add(actor.root);
  const bays=[];
  let previousLP,previousTime,previousSlots,previousGesture,previousLevel;
  function paint(time,lp,gesture,entries){
    let mask=0;
    for(const entry of entries.values()){
      if(entry.owner===owner&&entry.zoneType==='main')mask|=1<<entry.zoneIndex;
    }
    const kind=gesture?.kind;
    const level=gesture?.held?1:gesture?.active?Math.sin(Math.PI*gesture.progress)*gesture.strength:0;
    if(previousTime===time&&previousGesture===kind&&previousSlots===mask&&previousLP===lp&&previousLevel===level)return;
    previousLevel=level;
    if(previousGesture!==kind)actor.playGesture?.(kind);
    previousLP=lp;previousSlots=mask;previousTime=time;previousGesture=kind;
    bays.length=0;
    for(let i=0;i<5;i++)if(mask&(1<<i))bays.push(i);
    const point=kind==='attack'||kind==='casting'||kind==='victory';
    const hit=kind==='damage'||kind==='defeat';
    actor.update(time+(self?1.06:.58));
    if(!actor.playGesture)actor.duelPose(1,{lp,occupied:bays,order:point?level:0,draw:kind==='summon'?level:0,hit:hit?level:0});
  }
  const bodyOcclusion=new T.Box3(
    new T.Vector3(-.34/layout.scale,group.position.y+.06/layout.scale,group.position.z-.36/layout.scale),
    new T.Vector3(.34/layout.scale,group.position.y+1.96/layout.scale,group.position.z+.36/layout.scale)
  );
  return {group,paint,focusY:1.32/layout.scale,bodyOcclusion};
}

export function createCampaignCast(scene,role,coast=false,reduced=false,options={}){
  if(!Number.isInteger(role)||role<0||role>=cityAccents.length)throw new RangeError('Unknown campaign role');
  const parts=createTravellerParts({stars:!coast,reduced,compact:true});
  const region=coast?posts.find(post=>post.id===allVenues[role].id)?.region:null;
  const tint=coast?coastAccents[region]??coastAccents[0]:cityAccents[role];
  const layout=options.layout||castCourtDimensions(coast?'coast':options.kind,role);
  if(!Number.isFinite(layout.scale)||layout.scale<=0)throw new RangeError('Invalid court scale');
  const people=[castMember('player',parts,0,coast?0x293d68:0x33518c,layout),castMember('opponent',parts,role,tint,layout,options.characterId,reduced)];
  return createPublicDuelModels(scene,people,arenaContact());
}
