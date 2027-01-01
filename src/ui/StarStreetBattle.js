import * as T from 'three';
import { streetMatch } from '../content/StarMeetings.js';
import { streetFrame,onArcade } from '../content/StarWalkways.js';
import { createHologramPoseAnimation } from './HologramPoseAnimation.js';
import { posedOutlet } from './HologramEmitters.js';
import { createModelScreenLod } from './ModelScreenLod.js';
import { battlePulse } from './StarSparring.js';
import { illustratedModel } from './CombatVisualProfiles.js';

const {smoothstep,lerp,clamp}=T.MathUtils;
const colours=[0x49efff,0xff7965,0xff856b];
const slots=[[2],[3,1]];
const point=new T.Vector3(),yAxis=new T.Vector3(0,1,0);

let factory,loading;
// Load once when a combat venue opens. A fast attack can otherwise replace
// the preparatory frame before its first gallery import has completed.
export function warmFigures(){
  return loading??=import('./HologramMonsterModels.js').then(module=>{
    factory=module.createHologramMonsterModel;
    return factory;
  }).catch(()=>{loading=null;});
}

// Two deliberately anonymous projections. The gold back has no dependency
// on a code or a texture. A public zone without an image is shown as a
// cyan reticle, never as a made-up monster or substitute illustration.
function backing(concealed){
  return new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    uniforms:{closed:{value:+concealed}},
    vertexShader:`varying vec2 v;
      void main(){
        v=2.*(uv-.5);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 v;
      uniform float closed;
      float line(float d,float w){return 1.-smoothstep(w,w+.006+fwidth(d),abs(d));}
      void main(){
        vec2 p=vec2(.686,1.)*v;
        float frame=min(.686-abs(p.x),1.-abs(p.y));
        float r=length(p);
        vec3 c;
        if(closed>.5){
          float dial=atan(p.y,p.x);
          float band=.5+.5*cos(dial*3.+r*23.);
          float ray=.5+.5*cos(dial*36.+r*90.);
          c=mix(vec3(.047,.021,.063),vec3(.39,.118,.043),band*.63+ray*.15);
          c+=vec3(.87,.487,.119)*(line(frame-.042,.012)+.45*line(frame-.077,.003));
          // A concentric seal and a single etched lock.
          float stamp=line(r-.324,.008)+.84*line(r-.37,.003);
          stamp+=line(r-.422,.023)*step(.51,cos(24.*dial));
          vec2 lock=abs(p-vec2(0.,-.049))-vec2(.143,.104);
          stamp+=step(max(lock.x,lock.y),0.)*smoothstep(.028,.039,length(vec2(p.x,(p.y+.054)*.52)));
          stamp+=line(length(p-vec2(0.,.05))-.09,.019)*step(.045,p.y);
          c*=.53+.47*smoothstep(.24,.43,r);
          c+=stamp*vec3(1.,.78,.38);
        }else{
          vec2 grid=abs(fract(p*6.+.5)-.5);
          float meter=max(abs(p.x),abs(p.y));
          float crosshair=line(r-.29,.012)+line(r-.37,.004);
          crosshair+=line(min(abs(p.x),abs(p.y)),.011)*step(.17,r)*(1.-step(.46,r));
          float marks=line(meter-.49,.012)*step(.36,min(abs(p.x),abs(p.y)));
          float lines=line(frame-.034,.009)+line(frame-.083,.004);
          c=vec3(.027,.126,.21)+vec3(.29,.83,1.)*(lines+marks+crosshair+
            .115*line(min(grid.x,grid.y),.012)+.24*exp(-r*3.));
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
}

// These are positions in the public, face-up, three-card native drill.
// Keep them in screen order. The opponent's sequences are mirrored and
// two copies can have the same passcode and different battle positions.
export function streetLens(width,height){
  const ratio=width/height;
  const fov=Math.max(ratio<.84?65:57,2*Math.atan(.347/ratio)*180/Math.PI);
  const spread=2*Math.tan(fov*Math.PI/360);
  const depth=Math.min(3.43,7.44/(spread*ratio));
  const span=depth*spread;
  const floor=.075,tilt=.215;
  return {ratio,fov,depth,span,width:span*ratio,floor,tilt};
}

// Use the full footprint of the end pose, where the winner's console
// and the spare projection are further apart than at target selection.
// In the narrow covered passages pull the camera in and widen its lens
// to keep the figures at the same size without crossing a side wall.
export function streetPose(focus,w,h){
  const lens=streetLens(w,h),{width,span}=lens;
  const small=!(w>=840&&h>=500||w>=610&&h<500&&w/h>=1.36);
  const narrow=focus.goal&&onArcade(focus)&&Math.abs(Math.abs(focus.x)-33)>8.7;
  const depth=narrow?Math.min(lens.depth,2.055):lens.depth;
  const back=narrow?1.17:1.58;
  const size=Math.min(.314*span,lerp(.262,.215,smoothstep(w/h,.49,1.19))*width,depth*(narrow?.281:.343));
  // Both extended wrist consoles project inwards by up to 2.30 m
  // together. Reserve a gap even when the viewport is very narrow.
  const flank=Math.max(1.2,Math.min(2.64,width*(w/h<.84?.402:.237)));
  const end=Math.max(1.2,Math.min(1.74,width*(small?.39:.196)));
  const offset=small?0:Math.min(.303*width,.51*width-end);
  const left=Math.max(flank+.39,end+offset+.39,.357*width+.64*size);
  const right=Math.max(flank+.39,end-offset+.39,.334*width+.67*size);
  const post=streetFrame(focus,left,right,back+.44,depth+.065);
  return {...lens,...post,small,back,depth,size,flank,end,offset,left,right,fov:2*Math.atan(span/(2*depth))*180/Math.PI};
}

function monitor(card,side,maps,notify,illumination){
  const root=new T.Group();
  root.name='Rue · '+side+' · '+card.id;
  const tint=colours[side];
  const base=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{tint:{value:new T.Color(tint).convertLinearToSRGB()},beat:{value:0},lock:{value:0},guard:{value:+(card.position==='defense')}},
    vertexShader:`varying vec2 v;
      void main(){
        v=2.*(uv-.5);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 v;
      uniform vec3 tint;
      uniform float beat,lock,guard;
      float ring(float r,float s){return 1.-smoothstep(.0,.034+fwidth(r),abs(r-s));}
      void main(){
        float r=length(v),a=atan(v.y,v.x);
        float slots=step(.24,cos(40.*a+beat));
        float lines=ring(r,.81)*(1.-.56*slots)+.62*ring(r,.71);
        lines+=ring(r,.95)*step(.25,cos(3.*a-.71*beat));
        float ripple=ring(r,.42+.45*fract(beat*.13));
        vec3 hue=mix(tint,vec3(.39,.73,1.),guard*.76);
        vec3 c=vec3(.02,.04,.16)+hue*(lines+.31*ripple+lock*(.29+ripple));
        gl_FragColor=vec4(c,.92*(1.-smoothstep(.71,.99,r))+.86*lines);
      }`
  }));
  base.rotation.x=-Math.PI*.5;
  root.add(base);
  const unit=new T.Group();
  root.add(unit);
  const src=card.back?null:card.src;
  let map=maps.get(src);
  if(!map&&src&&globalThis.Image){
    const img=new Image();
    map=new T.Texture(img);
    map.colorSpace=T.SRGBColorSpace;
    maps.set(src,map);
    img.onload=()=>{
      if(maps.get(src)!==map)return;
      map.needsUpdate=true;
      notify();
    };
    img.src=src;
  }
  const back=backing(!!card.back);
  const face=map&&new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide});
  const paper=new T.Mesh(new T.BoxGeometry(.686,1,.009),back);
  root.add(paper);
  const shield=card.position==='defense'?new T.Mesh(new T.SphereGeometry(.48,24,16,0,Math.PI),
    new T.ShaderMaterial({
      uniforms:{hit:{value:0},clock:{value:0}},transparent:true,depthWrite:false,toneMapped:false,
      side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
      vertexShader:`varying vec2 v;varying float facing;
        void main(){
          v=uv;
          vec4 p=modelViewMatrix*vec4(position,1.);
          facing=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`uniform float hit,clock;
        varying vec2 v;varying float facing;
        void main(){
          vec2 pos=vec2(12.,16.)*v;
          vec2 d=min(fract(pos),1.-fract(pos));
          float edge=1.-smoothstep(.0,.051,min(d.x,d.y));
          float shimmer=pow(.5+.5*sin(v.y*14.-clock*4.),5.);
          float rim=pow(1.-facing,2.);
          gl_FragColor=vec4(.12+hit*.51,.6,1.,.02+.111*edge+.29*rim+.047*shimmer+.25*hit);
        }`
    })):null;
  if(shield)root.add(shield);
  let rig,model,lod;
  function install(make){
    if(card.back||!illustratedModel(card.id))return;
    model=make(card,{defense:!!shield,projection:false,facing:side?-1:1,illumination});
    const bounds=new T.Box3().setFromObject(model);
    const scale=1/Math.max(.1,bounds.max.y-bounds.min.y,(bounds.max.x-bounds.min.x)*.89);
    model.position.set(-(bounds.max.x+bounds.min.x)*.5*scale,-bounds.min.y*scale,0);
    model.scale.multiplyScalar(scale);
    unit.add(model);
    // Measure the figure alone, excluding the projected card, ring,
    // shield and flares. The local bounds also work for a late import
    // after the venue has moved or the attack has already started.
    const center=bounds.getCenter(new T.Vector3()).multiplyScalar(scale).add(model.position);
    const extent=bounds.getSize(new T.Vector3());
    const radius=.5*scale*Math.max(extent.x,extent.y,extent.z);
    lod=createModelScreenLod(unit,center,radius,{local:true});
    rig=createHologramPoseAnimation(model,{kind:side?'recoil':'attack'});
  }
  function update({x,z,size,t,active,hit,action,lost,turn,lift,recoil=0}){
    root.position.set(x,.054,z);
    root.scale.setScalar(size);
    const uniforms=base.material.uniforms;
    uniforms.lock.value=active;
    uniforms.beat.value=t*2;
    const r=1.04+active*.164;
    base.scale.set(r,r,1);
    // Both models have a turned head in their reference stance. A small
    // yaw adjustment lets their eyes and muzzle face one another in 3D.
    const breath=model?.userData.emitters;
    unit.rotation.set(hit*.26,turn+(breath?(side?.215:breath.length===1?.44:.183):0),side?-hit*.13:0);
    unit.position.y=.044+.017*Math.sin(t*2.7+side)+recoil;
    unit.scale.set(1+.12*lost,lift*(1-.98*lost),1+.12*lost);
    unit.visible=lost<.995;
    if(rig)rig.update(action);
    // Always retain a legible face-up projection while the optional,
    // heavier 3D gallery module is being loaded or is unavailable.
    paper.material=map?.version?face:back;
    paper.visible=lost<.995&&(!model||paper.material===face);
    const flat=!!model;
    paper.scale.setScalar((flat?.56:shield?.77:.95)*(1-lost));
    paper.position.set(0,flat?.014:.51,flat?.17:0);
    paper.rotation.set(flat?-Math.PI*.5:0,flat?0:turn*.4,shield||card.back?Math.PI/2:0,'YXZ');
    if(shield){
      shield.visible=lost<.995;
      shield.position.set(-.08,.54,.08);
      shield.rotation.y=-.83;
      shield.material.uniforms.hit.value=hit;
      shield.material.uniforms.clock.value=t;
    }
  }
  const outlets=[];
  function emitters(){
    const anchors=model?.userData.emitters;
    if(!anchors)return;
    for(let i=0;i<anchors.length;i++){
      const out=outlets[i]??=new T.Vector3();
      posedOutlet(out,model,i);
      for(const group of [model,unit,root])
        out.multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    }
    return outlets;
  }
  return {root,install,update,emitters,detail(camera,height){
    if(unit.visible)lod?.update(camera,height);
  },dispose(){
    lod?.dispose();
    rig?.dispose();
    if(paper.material===face)back.dispose();
    else face?.dispose();
  }};
}

export function createBattle(scene,match,eco,reduced,notify){
  const root=new T.Group(),maps=new Map();
  scene.add(root);
  root.name='Combat de rue';
  const traces=battlePulse(match.attacker,eco,reduced);
  root.add(traces.root);
  const figures=[match.attacker,...match.defenders].map((c,i)=>monitor(c,i,maps,notify,traces.illumination));
  for(const figure of figures)root.add(figure.root);
  let closed=false;
  // No gallery download on the normal walk. The native action and LP
  // result never depend on the success of the optional model load.
  function install(make){
    if(closed||!make)return;
    for(const figure of figures){
      try{figure.install(make);}
      catch{ /* Keep the scan if this projection is unavailable. */ }
    }
  }
  if(factory)install(factory);
  const ready=factory?Promise.resolve():warmFigures().then(make=>{
    if(closed)return;
    install(make);
    notify();
  });
  return {root,match,figures,traces,ready,detail(camera,height){
    if(!closed)for(const figure of figures)figure.detail(camera,height);
  },close(){
    if(closed)return;
    closed=true;
    root.removeFromParent();
    for(const item of figures)item.dispose();
    for(const map of maps.values()){
      map.image.onload=null;
      map.dispose();
    }
    maps.clear();
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  }};
}

// The runner and the host are the very same two skinned actors as in the
// street. Never move a saved position, an invitation or a route to pose them.
export function streetBattle(scene,eco,reduced,notify){
  let active,lens,pose;
  function close(){
    active?.close();
    if(lens?.view?.enabled)lens.clearViewOffset();
    lens=null;
    pose=null;
    active=null;
  }
  function draw(focus,eye,aim,camera,w,h,elapsed,hero,rival){
    const match=streetMatch(focus.index);
    if(active?.match!==match){
      close();
      active=createBattle(scene,match,eco,reduced,notify);
    }
    const {root,figures,traces}=active;
    if(!pose||pose.focus!==focus||pose.w!==w||pose.h!==h)pose={focus,w,h,...streetPose(focus,w,h)};
    const {span,width,depth,tilt,floor,angle,small,back,size}=pose;
    const duel=focus.duel;
    const target=duel?match.defenders.indexOf(duel.defender):focus.aimAt??-1;
    const result=duel?.result;
    const t=reduced?(duel?2.45:0):elapsed;
    const beat=duel?smoothstep(t,.12,.55)*(1-smoothstep(t,.89,1.58)):0;
    const lift=duel||reduced?1:.21+.79*smoothstep(t,.02,.56);
    const hit=duel?smoothstep(t,1.035,1.09)*(1-smoothstep(t,1.17,1.54)):0;
    const falling=duel?smoothstep(t,1.34,1.94):0;
    const dash=duel?smoothstep(t,.37,.866)*(1-smoothstep(t,.999,1.416)):0;
    const a=duel?clamp((t-.3)/.87,0,1):1,d=duel?clamp((t-1.08)/.51,0,1):1;
    const nudge=duel&&result.attackerDamage>0?hit:0;
    const shrink=duel?smoothstep(t,1.53,2.38):0;
    const framing=1+(small?shrink*Math.max(0,5.18/span-1):0)+.041*smoothstep(w/h,.5,1.11)+.071*hit;
    const fov=2*Math.atan(framing*span/(2*depth))*180/Math.PI;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    const height=span*.145;
    lens=camera;
    // At full height the actors' hair starts around the upper fifth.
    // Move the principal point just enough to expose the holograms
    // above the score, retaining headroom on narrow phones.
    const offsetY=h*((small?shrink*.184:0)-Math.max(0,3.91-span)*.068*(small?1-shrink:1));
    const offsetX=target===0?-w*.014*beat:0;
    if(offsetX||offsetY)camera.setViewOffset(w,h,offsetX,offsetY,w,h);
    else if(camera.view?.enabled)camera.clearViewOffset();
    root.rotation.y=angle;
    root.position.set(pose.x,floor,pose.z);
    const local=(out,x,y,z)=>out.set(x,y,z).applyAxisAngle(yAxis,angle).add(root.position);
    const range=depth*(1-.018*beat);
    local(aim,0,height,0);
    local(eye,0,height+Math.sin(tilt)*range,range*Math.cos(tilt));
    const gap=.3-.057*(target===1?Math.max(beat,hit):0);
    const cols=[-width*gap,0,width*gap];
    // Keep the focus in the centre-left above/alongside the result HUD.
    // The unused target stays in the scene, even for duplicate copies.
    if(duel){
      const offset=small?-width*.093:-width*.202;
      const half=width*(small?.163:.127);
      cols[0]=lerp(cols[0],offset-half,shrink);
      cols[target+1]=lerp(cols[target+1],offset+half,shrink);
      cols[2-target]=lerp(cols[2-target],width*.31,shrink);
    }
    // On the far attack the middle copy yields its lane before the
    // charge. Crossing back to the result, the two projections arc on
    // opposite sides. Preserve each identity through duplicate copies.
    const yieldLane=duel&&target===1?smoothstep(t,.15,.61)*(1-smoothstep(t,2.09,2.36)):0;
    const cross=yieldLane*smoothstep(t,1.51,1.86)*(1-smoothstep(t,2.02,2.29));
    const reach=duel?(cols[target+1]-cols[0])*(traces.contact?.386:.047):0;
    const stride=Math.min(reach,Math.max(0,gap*width-size*(1.1-.31*yieldLane)));
    for(const [i,figure] of figures.entries()){
      const own=i===0,chosen=i===target+1&&i!==0;
      const lost=own?result?.attackerDestroyed:chosen&&result?.defenderDestroyed;
      const strength=own||chosen;
      const side=own?1:-1;
      const x=cols[i]+(own?dash*stride-.045*size*nudge:chosen?hit*.034*size:0);
      const z=own?.056:chosen&&duel?.13+.58*cross:-.314*yieldLane;
      const recoil=chosen?hit:own?nudge:0;
      const spare=target===1?1-.56*yieldLane:1-.14*beat;
      figure.update({t,x,z:z*size,
        size:size*(1-shrink*(strength?(small?.154:.12):.39))*(strength?1:spare),
        active:duel?(+strength)*(1-falling):+(chosen||own),
        turn:side*(own?.93:chosen?.96:.61),action:own?a:chosen?d:1,lift,
        hit:recoil,recoil:.119*recoil,lost:lost?falling:0});
    }
    traces.root.visible=!!duel;
    if(duel)traces.update(t,figures[0].root.position.x,figures[target+1].root.position.x,size,h*size/span,result,figures[0].emitters());
    const actors=[hero,rival];
    for(const [i,actor] of actors.entries()){
      const dir=i?1:-1;
      const damage=i?result?.defenderDamage:result?.attackerDamage;
      const retreat=damage?hit*.12:0;
      const life=8000-(t>=1.08&&damage||0);
      const side=lerp(dir*pose.flank,dir*pose.end-pose.offset,shrink);
      local(actor.root.position,side,0,-back-retreat);
      actor.root.rotation.y=angle-dir*(.64+.24*beat);
      actor.root.visible=true;
      actor.update(t+.41*i);
      const occupied=t<1.53||!result?slots[i]:i?slots[1].filter((_,j)=>!result.defenderDestroyed||j!==target):
        result.attackerDestroyed?[]:slots[0];
      const slot=i?slots[1][target]:2;
      actor.duelPose(lift,{lp:life,occupied,hit:damage?hit:0,active:occupied.includes(slot)?slot:-1,order:i?0:beat,
        draw:!duel&&!reduced?Math.sin(Math.PI*clamp(t/.83,0,1)):0});
    }
    return {flash:hit,point:local(point,cols[target+1]||0,size,.34)};
  }
  return {draw,close,detail(camera,height){active?.detail(camera,height);}};
}

