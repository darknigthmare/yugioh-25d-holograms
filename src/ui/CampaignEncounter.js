import * as T from 'three';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { allVenues,playableDecks,cityEntry } from '../content/StarCircuit.js';
import { getMission } from '../content/SoloCampaign.js';
import { posters } from '../content/StarPosters.js';

// The only inputs here are the published Deck lists. The game shuffles
// later, so the two projections cannot leak cards from either opening hand.
export const encounterTime=4.4;
const featured=new Map([
  ['tribute-investment','46986414'],['ritual-balance','05405694'],['three-dragons','23995346'],
  ['synchronization','44508094'],['rank-four','84013237'],['link-exchange','77637979']
]);
const smooth=T.MathUtils.smoothstep;
export function encounterCards(id){
  const entry=cityEntry(id);
  const mission=entry||getMission(id);
  if(!mission)return;
  const {player,opponent}=playableDecks(id);
  const venue=entry?.venue||allVenues.find(v=>v.id===id);
  const featuredRival=venue?.heat?null:venue?.terrain?.id||venue?.valley?.id||posters[venue?.index]?.card.id;
  function projection(list,preferred){
    const cards=[...list.extraDeck||[],...list.mainDeck];
    const find=c=>getLocalCardImagePath(c.id,'small');
    const card=cards.find(c=>Number(c.id)===Number(preferred)&&find(c))||cards.find(find);
    if(!card)return null;
    return {id:card.id,name:card.name,src:find(card)};
  }
  return {
    player:projection(player,featured.get(entry?.deck||id)),opponent:projection(opponent,featuredRival),
    title:mission.opponentName,first:mission.firstPlayerId
  };
}

export function encounterCaption(id){
  const {player,opponent,title,first}=encounterCards(id);
  return `<small>Présentation des Decks</small><h2>${title}</h2>
    ${player&&opponent?`<div class="encounter-cards"><span>${opponent.name}</span><b>×</b><span>${player.name}</span></div>`:''}
    <p>${first==='player'?'Vous commencez.':'Votre adversaire commence.'}</p>`;
}

// Widen the lens in portrait instead of backing the camera into a wall.
export function encounterLens(aspect){
  return Math.max(57,2*T.MathUtils.radToDeg(Math.atan(.532/Math.max(.29,aspect))));
}

export function encounterPose(site,time,aspect,island=false){
  const phase=smooth(time,.16,3.98);
  const reveal=smooth(time,.61,1.96);
  const flare=smooth(time,3.31,4.35);
  const narrow=aspect<.83;
  // Keep the entire match-up in the available aisle. The museum and
  // clock gallery are entered from opposite sides, the runner always
  // faces the opponent and projects away from the back wall.
  const a=site.deckAngle??(island?0:site.index===3?Math.PI/2:site.index===4?-Math.PI/2:0);
  const centre={x:site.x+Math.sin(a)*1.59,z:site.z+Math.cos(a)*1.59};
  const point=(x,y,z)=>new T.Vector3(centre.x+Math.cos(a)*x+Math.sin(a)*z,y+(site.altitude||0),centre.z-Math.sin(a)*x+Math.cos(a)*z);
  const distance=4.64;
  const rotation=-1.24-.48*phase;
  const level=narrow?1.64:1.55;
  return {point,a,reveal,flare,phase,eye:point(distance*Math.sin(rotation),level+1.39*(1-phase)+Math.sin(phase*Math.PI)*.31,distance*Math.cos(rotation)),
    aim:point(0,narrow?1.36:1.41,.12*(1-phase))};
}

export function encounterStage(scene,island=false){
  const root=new T.Group();
  scene.add(root);
  root.visible=false;
  root.name='Présentation des Decks';
  const geometry=new T.PlaneGeometry(1,1);
  const pads=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({transparent:true,opacity:.81,
    side:T.DoubleSide,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}),38);
  pads.frustumCulled=false;
  const frame=new T.Object3D(),tone=new T.Color();
  root.add(pads);
  const projections=[-1,1].map(side=>{
    const tint=side<0?0xffbe5b:0x79eaff;
    const group=new T.Group(),map=new T.Texture();
    map.colorSpace=T.SRGBColorSpace;
    const sheet=new T.Mesh(geometry,new T.MeshBasicMaterial({map,toneMapped:false,transparent:true,alphaTest:.16,side:T.DoubleSide}));
    const glow=new T.Mesh(geometry,new T.MeshBasicMaterial({color:tint,transparent:true,toneMapped:false,side:T.DoubleSide,
      blending:T.AdditiveBlending,depthWrite:false}));
    sheet.position.z=.006;
    sheet.scale.set(.773,1.126,1);
    glow.scale.set(.813,1.166,1);
    group.add(glow,sheet);
    root.add(group);
    return {side,group,map,sheet,glow,tint};
  });
  const matrix=new T.Matrix4(),eye=new T.Vector3();
  const ring=new T.TorusGeometry(1,.018,4,48);
  const rings=[0xffc777,0x68ebff].map(color=>{
    const circle=new T.Mesh(ring,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,
      toneMapped:false,blending:T.AdditiveBlending}));
    circle.rotation.x=-Math.PI/2;
    root.add(circle);
    return circle;
  });
  let active,disposed=false;
  function choose(id){
    if(active===id)return;
    const cards=encounterCards(id);
    active=id;
    for(const element of projections){
      const option=element.side<0?cards.opponent:cards.player;
      const {sheet,map}=element;
      sheet.visible=false;
      if(option&&globalThis.Image){
        const image=new Image();
        image.onload=()=>{
          if(disposed||active!==id)return;
          map.image=image;
          map.needsUpdate=true;
          sheet.visible=true;
        };
        image.src=option.src;
      }
    }
  }
  function draw(site,id,time,aspect,hero,rival,camera,aim){
    root.visible=!!site;
    if(!site)return;
    choose(id);
    const {point,a,phase,reveal,flare,eye:position,aim:target}=encounterPose(site,time,aspect,island);
    camera.copy(position);
    aim.copy(target);
    root.position.copy(point(0,island?.162:.112,0));
    root.rotation.y=a;
    root.updateMatrixWorld();
    eye.copy(root.worldToLocal(position.clone()));
    let n=0;
    function segment(x,y,z,w,h,color,turn=-Math.PI/2,yaw=0){
      frame.position.set(x,y,z);
      frame.rotation.set(turn,yaw,0,'YXZ');
      frame.scale.set(w,h,1);
      frame.updateMatrix();
      pads.setMatrixAt(n,frame.matrix);
      pads.setColorAt(n++,tone.setHex(color));
    }
    const lift=smooth(time,.15,1.32);
    const ready=smooth(time,.04,.81);
    const fall=1-flare*.64;
    const ground=island?.124:.074;
    for(const [i,{side:s,tint,group,sheet,glow}] of projections.entries()){
      const actor=i?hero:rival;
      actor.root.visible=true;
      actor.root.position.copy(point(0,ground,1.56*s));
      actor.root.rotation.y=a+(i?Math.PI:0);
      actor.update(time+.38*i,{phase:0,weight:0},false,0,lift);
      actor.duelPose?.(lift,{lp:8000,draw:Math.sin(Math.PI*smooth(time-.19*i,.34,1.51))});
      const q=1.56*s;
      const circle=rings[i];
      circle.position.set(0,.01,q);
      circle.scale.setScalar(.54+ready*.77+.15*flare);
      circle.material.opacity=(.71+.28*Math.sin(time*5))*(1-flare);
      for(const d of [-1,1]){
        segment(d*1.225,0,q, .032,2.52*ready,tint);
        segment(.0,0,q+1.264*d,2.49*ready,.021,tint);
      }
      // The guide grid consists of ten monster and ten spell/trap marks.
      for(let j=0;j<5;j++)for(const r of [0,1]){
        const x=(j-2)*.421;
        const step=smooth(time-.08*j-.18*r,.19,.91);
        segment(x,.014,s*(.42+.581*r),.363*step,.026,tint);
      }
      const float=.051*Math.sin(time*3.1+i*Math.PI);
      const size=reveal*(1-.59*flare);
      group.visible=sheet.visible&&size>.008;
      group.position.set(0,.79+2.01*reveal+float-.94*flare,s*(1.46-.49*flare));
      group.quaternion.setFromRotationMatrix(matrix.lookAt(eye,group.position,new T.Vector3(0,1,0)));
      group.rotateY(s*(1-reveal)*1.37);
      group.scale.setScalar(size);
      sheet.material.opacity=Math.min(1,1.61*reveal)*fall;
      glow.material.opacity=.93*fall;
      const expand=smooth(time,.61,1.1)*(1-smooth(time,1.12,2.4));
      for(const j of [-1,0,1]){
        const x=.31*j;
        const start=1.076;
        const end=group.position.y;
        segment(x,.5*(end+start),s*1.465,.042*expand,Math.max(.01,end-start),tint,0,-Math.PI/2);
      }
      segment(0,.025,s*(1-ready)*1.471,2.75,.066+flare*.17,tint);
    }
    pads.count=n;
    pads.material.opacity=.81*fall;
    pads.instanceMatrix.needsUpdate=pads.instanceColor.needsUpdate=true;
  }
  return {draw,dispose(){disposed=true;active=null;}};
}
