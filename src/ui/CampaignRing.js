import * as T from 'three';
import { createBattle } from './StarStreetBattle.js';

const {smoothstep,clamp,lerp}=T.MathUtils;
const up=new T.Vector3(0,1,0);

// Fit the actual pair of projections and duelists within the aisle.
// The camera stays inside the same encounter clearance, even on a
// phone, in the two side galleries and on a moving flight deck.
export function ringLens(ratio,zoom=0,immersive=false){
  const narrow=ratio<.87;
  const span=lerp(narrow?2.99:3.34,2.38,zoom);
  const width=Math.min(6.39,Math.max(3,span*ratio));
  const vertical=width/ratio;
  const tilt=lerp(.144,.102,zoom);
  const range=Math.min(4.13,vertical/(2*Math.tan(.381)));
  const fov=T.MathUtils.radToDeg(2*Math.atan2(vertical*.5,range));
  const size=Math.min(1.69,.302*width,.5*vertical)*(1+.045*zoom);
  const actor=Math.min(2.73,(.431-.051*zoom)*width);
  const rear=-Math.min(1.35,.206*width);
  const scale=immersive?3.2:1;
  return {range:range*scale,fov,tilt,actor:actor*scale,rear:rear*scale,size:size*scale,width:width*scale,vertical:vertical*scale};
}

export function campaignRing(scene,eco,island,notify){
  let active,last;
  const local=new T.Vector3();
  function close(){
    active?.close();
    active=last=null;
  }
  function draw(site,take,t,eye,aim,camera,player,opponent){
    const {attacker,defender,replay,slots,life,removed}=take;
    if(last!==take){
      close();
      last=take;
      active=createBattle(scene,{attacker,defenders:defender?[defender]:[]},eco,!replay,notify);
    }
    const {root,figures,traces}=active;
    const reverse=take.side==='opponent';
    const azimuth=site.deckAngle??(island?site.index%4===1?Math.PI/2:site.index%4===2?-Math.PI/2:
      site.index%4===3?Math.PI:0:site.index===3?Math.PI/2:site.index===4?-Math.PI/2:0);
    const step=site.deckAngle!=null?1.59:island?.41:.27;
    root.position.set(site.x+Math.sin(azimuth)*step,site.altitude??(island?.021:.073),site.z+Math.cos(azimuth)*step);
    root.rotation.y=azimuth;
    const move=(out,x,y,z)=>out.set(x,y,z).applyAxisAngle(up,azimuth).add(root.position);
    const cue=replay?smoothstep(t,.12,.63)*(1-smoothstep(t,1.37,2.19)):0;
    const dash=replay?smoothstep(t,.36,.95)*(1-smoothstep(t,1.21,1.6)):0;
    const shake=replay?smoothstep(t,1.035,1.109)*(1-smoothstep(t,1.14,1.51)):0;
    const end=replay?smoothstep(t,1.34,1.91):0;
    const pan=replay?smoothstep(t,.536,1.21):0;
    const scale=take.immersive?3.2:1;
    const {range,fov,tilt,actor,rear,size,width,vertical}=ringLens(camera.aspect,cue,!!take.immersive);
    const height=clamp(.304*vertical,.91*scale,1.29*scale);
    const sway=replay?cue*(.24-.49*pan):.068*Math.sin(.63*t);
    const center=cue*width*(.087*pan-.043);
    const side=defender?actor:.269*width;
    move(aim,center,height+.062*shake,.0);
    move(eye,center+Math.sin(sway)*range,height+Math.sin(tilt)*range,Math.cos(tilt)*range*Math.cos(sway));
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    const stepX=width*(defender?.182:.215);
    const lunge=traces.contact?.51:.087;
    const start=-stepX+stepX*lunge*dash;
    for(const [i,figure] of figures.entries()){
      const x=i?stepX+shake*.047*size:start;
      const hit=i?shake:0;
      const action=!replay?1:i?clamp((t-1.09)/.48,0,1):clamp((t-.297)/.92,0,1);
      const lost=replay&&removed[i]?end:0;
      figure.update({t,x,z:0,size,active:1-lost,hit,lost,action,turn:i?-.86:.89,lift:1});
    }
    traces.root.visible=!!replay;
    const target=defender?stepX:side;
    if(replay)traces.update(t,start,target,size,Math.max(32,size*camera.projectionMatrix.elements[5]*180),
      {attackerDestroyed:removed[0]},figures[0].emitters(),!defender);
    for(const [i,actorRig] of (reverse?[opponent,player]:[player,opponent]).entries()){
      const sign=i?1:-1;
      const contact=!defender&&i;
      move(actorRig.root.position,sign*(i?side:actor),0,contact?.017-shake*.19:rear);
      actorRig.root.rotation.y=azimuth-sign*(contact?1.11:.69+cue*.213);
      actorRig.root.visible=true;
      actorRig.update(t+i*.27);
      const active=removed?.[i]&&end>.65?-1:slots[i];
      actorRig.duelPose(1,{lp:life[i],occupied:active>=0?[active]:[],active,
        order:i?0:cue,hit:contact?shake:0});
    }
    return {point:move(local,target,size*.76,.69),flash:shake};
  }
  return {draw,close,detail(camera,height){active?.detail(camera,height);}};
}
