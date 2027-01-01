import * as T from 'three';
import { flights,terminal,deckPoint,platform,pit } from '../content/StarFlight.js';
import { makeFlightDeck } from './FlightDeck.js';
import { duelTower } from './StarDuelTower.js';
import { apron,landingStops,landingPoint,onLanding } from '../content/StarLanding.js';
import { cityLetters } from './StarMedia.js';
import { onExhibitClose } from './CampaignResources.js';

const {clamp,smoothstep}=T.MathUtils;
const tau=Math.PI*2;
const yAxis=new T.Vector3(0,1,0),point=new T.Vector3();

// Airspeed varies along the ellipse. The nose (local -Z) follows the
// tangent. Use one transform for the deck, actors, camera and hit tests.
export function flightPath(clock,position,photo=false){
  const u=photo?-.68:clock*tau/164+Math.PI*.938;
  position.set(116*Math.sin(u),42.85+1.12*Math.sin(3*u),-3+47*Math.cos(u));
  return Math.atan2(-116*Math.cos(u),47*Math.sin(u));
}
function envelope(root,eco){
  const long=eco?40:76,lat=eco?32:64,pos=[],uv=[],indices=[];
  for(let i=0;i<=long;i++){
    const s=i/long,shift=-Math.cos(Math.PI*s);
    const radius=7.588*Math.sin(Math.PI*s)*(1-.29*shift);
    for(let j=0;j<=lat;j++){
      const a=j*tau/lat,r=radius*(1+.0041*Math.cos(16*a));
      pos.push(r*Math.cos(a),r*.918*Math.sin(a),shift*24.5);
      uv.push(s,j/lat);
      if(i&&j){
        const p=pos.length/3-1,q=p-lat-1;
        indices.push(q-1,q,p,p,p-1,q-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  // Normals are shared at the fabric seam on the starboard side.
  const normals=geo.getAttribute('normal');
  for(let k=0;k<=long;k++){
    const i=k*(lat+1),j=i+lat;
    point.fromBufferAttribute(normals,i).add(new T.Vector3().fromBufferAttribute(normals,j)).normalize();
    normals.setXYZ(i,point.x,point.y,point.z);normals.setXYZ(j,point.x,point.y,point.z);
  }
  const night={value:0},sun={value:new T.Vector3(.6,.4,-.7)},clock={value:0};
  const bag=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{night,sun,clock},side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      varying vec3 local,n,world;
      varying vec2 v;
      void main(){
        local=position;v=uv;
        n=mat3(modelMatrix)*normal;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float night,clock;
      uniform vec3 sun;
      varying vec3 n,local,world;
      varying vec2 v;
      float line(float d,float w){
        float aa=fwidth(d)*.5+.0001;
        return 1.-smoothstep(w-aa,w+aa,abs(d));
      }
      void main(){
        vec3 N=normalize(n+vec3(.00001)),eye=normalize(cameraPosition-world);
        N=faceforward(N,-eye,N);
        float h=local.y*.143;
        float z=local.z;
        float stripe=h+.055*sin(z*.128)+.09;
        float groove=1.-.118*line(fract(v.y*16.+.5)-.5,.024);
        float impact=smoothstep(.02,.62,abs(stripe));
        float tile=floor(v.y*16.+.5);
        vec3 base=mix(vec3(.108,.204,.387),vec3(.957,.949,.907),impact);
        base=mix(base,vec3(.046,.245,.455),smoothstep(.0,.053,-h-.39));
        base=mix(base,vec3(.851,.084,.173),line(stripe-.422,.048));
        float trim=line(stripe+.3,.018)+line(stripe-.518,.012);
        base=mix(base,vec3(.93,.65,.31),min(1.,trim));
        float rib=abs(fract(z/3.31+.5)-.5);
        float seam=line(rib,.009)+line(rib-.038,.004);
        float rim=pow(1.-clamp(dot(N,eye),0.,1.),2.);
        float spec=pow(max(0.,dot(N,normalize(eye+sun))),37.);
        float D=.45+.21*N.y+.36*max(0.,dot(N,sun));
        vec3 shade=mix(vec3(.97,1.,1.06),vec3(.38,.47,.77),night);
        float lights=line(stripe+.389,.013)+line(stripe-.576,.011);
        float strip=lights*(.52+.32*sin(4.5*v.x-2.*clock)+night*.37);
        vec3 col=base*shade*D*groove*(1.-.21*seam-.033*mod(tile,2.));
        col+=vec3(.44,.77,1.)*(min(1.,strip)+.4*rim)+.58*shade*spec;
        float haze=1.-exp(-.000042*dot(cameraPosition-world,cameraPosition-world));
        gl_FragColor=vec4(mix(col,mix(vec3(.65,.78,.92),vec3(.19,.21,.38),night),haze),1.);
      }`
  }));
  bag.name='Dirigeable · enveloppe';
  bag.position.y=14.4;
  root.add(bag);
  return (t,dusk,light)=>{
    night.value=dusk;
    clock.value=t;
    sun.value.copy(light);
  };
}

// A shared livery on either flank and on the rear lift. Read the player's
// own progress, never a deck, hand, card name or score from an active Duel.
function telemetry(root,eco,exhibits,wins){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return;
  canvas.width=eco?768:1536;
  canvas.height=canvas.width/2;
  const scale=canvas.width/1536;
  ctx.scale(scale,scale);
  const texture=new T.CanvasTexture(canvas);
  texture.anisotropy=eco?1:4;
  texture.colorSpace=T.SRGBColorSpace;
  texture.name='Dirigeable · affichage';
  const geometry=new T.BufferGeometry(),points=[],uv=[],idx=[];
  const image=new Image();
  let closed=false,qualified=false,letters=false;
  onExhibitClose(texture,()=>{closed=true;});
  function panel(get,width,height,top,bottom,divisions){
    for(let j=0;j<=divisions;j++){
      const u=j/divisions,v=points.length/3;
      for(const s of [-1,1]){
        points.push(...get((u-.5)*width,s*height*.5));
        uv.push(u,s<0?bottom:top);
      }
      if(j)idx.push(v-2,v,v+1,v+1,v-1,v-2);
    }
  }
  for(const s of [-1,1])panel((u,v)=>{
    const z=-s*u-4.01,h=z/24.5;
    const r=7.588*Math.sqrt(1-h*h)*(1-.29*h);
    return [s*(r+.099),14.59+v,z];
  },18.8,4.17,1,.54,20);
  panel((u,v)=>[-u,3.54+v,11.174],5.91,.944,.52,.309,1);
  panel((u,v)=>[u,.574+v,-11.237],5.9,.684,.295,.12,1);
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(idx);
  const ads=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.DoubleSide}));
  ads.name='Dirigeable · écrans';
  root.add(ads);
  function paint(jp=false){
    ctx.fillStyle='#06142a';ctx.fillRect(0,0,1536,768);
    const label=(title,x,y,size,color,width)=>{
      ctx.fillStyle=color;
      ctx.font='700 '+size+'px CityJP, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(title,x,y,width);
    };
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      ctx.save();ctx.translate(i*1536,0);ctx.transform(s,0,-s*.328,1,0,0);
      ctx.fillStyle=i?'#cb1537':'#136eb3';ctx.fillRect(-352,0,592,359);
      for(let j=0;j<5;j++){
        ctx.fillStyle=j?'#97e9f4':'#fff6df';ctx.fillRect(-274-17*j,0,6,359);
      }
      ctx.restore();
    }
    if(image.naturalWidth)ctx.drawImage(image,326,27,884,294);
    else label('DUEL',768,178,211,'#fff2dc',762);
    label(jp?'決闘者':'DUEL',169,163,91,'white',288);
    label(jp?'大会':'CUP',1376,163,94,'white',227);
    label('TOURNOI     /     DIRIGEABLE',768,446,111,'#f5fbff',1433);
    label(qualified?'TOURNOI    •    QUART DE FINALE':'DUEL   •   EXHIBITION       '+wins+' / 3',768,609,89,'#ffde82',1429);
    texture.needsUpdate=true;
  }
  image.src='/sealed/marque-fr.webp';
  paint();
  exhibits.push(Promise.all([cityLetters(),image.decode().catch(()=>{})]).then(([jp])=>{
    letters=jp;
    if(!closed)paint(jp);
  }));
  return quarter=>{
    if(closed||qualified===quarter)return;
    qualified=quarter;
    paint(letters);
  };
}

export function flightScene(scene,state,eco,reduced,exhibits){
  const root=new T.Group();
  scene.add(root);
  root.name='Dirigeable';
  const tower=duelTower(scene,eco,reduced,exhibits);
  const hull=envelope(root,eco);
  const wins=flights(state).size;
  const run=makeFlightDeck(root,eco,wins);
  const displays=telemetry(root,eco,exhibits,wins);
  const gate=new T.Box3(new T.Vector3(17.94,.15,-15.03),new T.Vector3(18.64,4.99,-9.41));
  const plane=new T.Plane(yAxis,0);
  const beacon=new T.Sphere(new T.Vector3(),1.14);
  const temp=new T.Vector3();
  let base=root;
  const here=(out,x,y,z)=>out.set(x,y,z).applyAxisAngle(yAxis,base.rotation.y).add(base.position);
  let aboard=false,ashore=false;
  function pick(ray,spot){
    if(aboard){
      if(ashore){
        for(const stop of landingStops){
          here(beacon.center,stop.x,apron.y+.8-base.position.y,stop.z);
          if(ray.intersectsSphere(beacon))return stop;
        }
        if(!ray.intersectPlane(plane,temp))return;
        temp.sub(base.position).applyAxisAngle(yAxis,-base.rotation.y);
        const nearest=landingPoint(temp.x,temp.z);
        if(Math.hypot(nearest.x-temp.x,nearest.z-temp.z)<.83)return nearest;
        return;
      }
      if(ray.intersectsSphere(beacon))return {...pit};
      if(!ray.intersectPlane(plane,temp))return;
      temp.sub(base.position).applyAxisAngle(yAxis,-base.rotation.y);
      if(Math.abs(temp.x)<7.1&&Math.abs(temp.z)<12.85)return deckPoint(temp.x,temp.z);
    }else if(Math.hypot(spot.x-terminal.x,spot.z-terminal.z)<24&&ray.intersectsBox(gate))return terminal;
  }
  function position(t,view,focus){
    aboard=view==='skydeck';
    ashore=aboard&&!!focus.ashore;
    displays?.(!!focus?.locator?.air);
    const photo=view==='photo'&&focus.shot==='flight';
    // The local clock on board is continuous through menus, match
    // preparation and the reveal. Resuming a file resets only the orbit.
    root.rotation.y=flightPath(reduced?0:t,root.position,photo);
    base=ashore||focus?.locator?.tower?tower.root:root;
    plane.constant=ashore?-apron.y:-base.position.y;
    here(beacon.center,0,1.16,platform.z);
    const index=focus?.flight?.host??(focus?.locator?.air||focus?.locator?.tower?focus.index:null);
    return index==null?null:{
      x:base.position.x-Math.sin(base.rotation.y)*1.59,
      z:base.position.z-Math.cos(base.rotation.y)*1.59,
      altitude:base.position.y+.017,deckAngle:base.rotation.y,index
    };
  }
  function draw(view,focus,camera,eye,aim,hero,rival,t,elapsed,mobile){
    const from=(x,y,z)=>here(eye,x,y,z),to=(x,y,z)=>here(aim,x,y,z);
    if(view==='photo'){
      const wide=Math.max(1,.534/camera.aspect);
      from(mobile?54*wide:33,mobile?17:13,mobile?-73*wide:-38);to(0,10.02,-.5);
      return;
    }
    if(view==='table'){
      from(-4.84,3.36,8.35);to(1.81,1.42,-2.62);return;
    }
    if(base===tower.root&&view==='takeoff'){
      tower.arrival(elapsed,camera,eye,aim,hero,t);
      return;
    }
    if(view==='flight'||view==='takeoff'||view==='salute'){
      const u=reduced?.42:smoothstep(elapsed,0,view==='salute'?7:5.38);
      if(view==='salute'){
        hero.root.visible=true;
        here(hero.root.position,0,.066,.5);
        hero.root.rotation.y=root.rotation.y+Math.PI;
        hero.update(t);
        hero.duelPose(1,{lp:8000,occupied:[]});
      }
      if(view==='salute'&&u<.318){
        from(-3.645+.9*u,1.613,-1.69);to(.71,1.54,.663);
      }else{
        const phase=view==='salute'?(u-.318)/.682:u;
        const radius=mobile?Math.max(72,52/camera.aspect):49;
        const a=-.88+1.714*phase;
        from(radius*Math.cos(a),10.82+6.01*phase,radius*Math.sin(a));
        to(0,mobile?6.83:9.35,1.42);
      }
      return;
    }
    const p=focus,angle=base.rotation.y;
    if(view==='talk'){
      here(rival.root.position,0,.068,platform.z);
      rival.root.rotation.y=angle+.13;
      rival.root.visible=true;
      rival.update(t,{phase:0,weight:0},!reduced);
      from(.51,1.86,platform.z+(mobile?2.16:1.75));
      to(mobile?0:Math.min(.83,.43*camera.aspect),mobile?1.19:1.47,platform.z);
      return;
    }
    if(view==='prepare'||view==='skycup'){
      from(3.28,3.17,7.44);to(0,1.55,-4.33);return;
    }
    if(!aboard)return;
    const {x,z,yaw,pitch,first}=p;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const d=first?0:mobile?5.81:5.07;
    let arm=d;
    if(ashore){
      const baseY=apron.y-base.position.y;
      if(p.lookout){
        // Give the old antenna mast and the gantry crane their own shots.
        // Leave the bottom third clear for the radio transcript.
        const radio=p.lookout==='radio',sign=radio?1:-1;
        const extra=Math.max(0,.68/camera.aspect-1);
        const progress=reduced?0:Math.sin(.36*t);
        from(sign*(14.3-2.21*progress),baseY+6.46,-34.96-11*extra);
        to(sign*(radio?29:32.83),baseY+(radio?8.83:5.21)-extra*2.7,radio?-10:-7);
        hero.root.visible=false;
        return;
      }
      for(let k=.05;k<d;k+=.14){
        const q={x:x+s*k,z:z+c*k};
        if(onLanding(q))continue;
        // The camera can hang over the low railings. It cannot pass
        // through a gate, its sign or an adjacent column.
        if(q.z>apron.back-.87||Math.abs(q.x)>apron.end-.56||q.z>apron.high&&Math.abs(q.x)>apron.right-1){
          arm=Math.max(0,k-.27);break;
        }
      }
      const h=clamp(1.74+arm*(.26+pitch),1.53,5.7);
      from(x+s*arm,baseY+h,z+c*arm);
      to(x-s*2.88,baseY+1.54-pitch*2.88,z-c*2.88);
      hero.root.visible=arm>1.82;
      here(hero.root.position,x,baseY+.06,z);
      hero.root.rotation.y=angle+p.bearing;
      hero.update(t,p.walk,false);
      return;
    }
    for(let k=.05;k<d;k+=.16){
      if(Math.abs(x+s*k)>6.49||Math.abs(z+c*k)>10.981){arm=Math.max(.0,k-.174);break;}
    }
    const height=clamp(1.84+arm*(.258+pitch),1.53,5.87);
    from(x+s*arm,height,z+c*arm);
    const tilt=Math.atan2(1.51-pitch*2.88-height,arm+2.88);
    const a=arm<2?.0:clamp(tilt,Math.atan2(2.22-height,arm)-.449,Math.atan2(-height,arm)+.449);
    to(x-s*2.88,height+Math.tan(arm<2?tilt:a)*(arm+2.88),z-c*2.88);
    hero.root.visible=arm>1.82;
    here(hero.root.position,x,.069,z);
    hero.root.rotation.y=angle+p.bearing;
    hero.update(t,p.walk,false);
    rival.root.visible=true;
    const dx=p.x-platform.x,dz=p.z-platform.z,gap=Math.hypot(dx,dz);
    const shift=1.69*(1-smoothstep(gap,.41,2.12));
    here(rival.root.position,platform.x+shift,.069,platform.z);
    rival.root.rotation.y=angle+Math.atan2(dx-shift,dz);
    rival.update(t+.24,{phase:0,weight:0},false,gap<3?1:0);
    here(beacon.center,platform.x+shift,1.16,platform.z);
  }
  function light(t,dusk,sun,camera){
    hull(t,dusk,sun);
    tower.draw(t,dusk,sun,camera);
    const close=camera.distanceToSquared(root.position)<93**2;
    run(t,dusk,close);
  }
  return {position,draw,pick,light,root,tower};
}
