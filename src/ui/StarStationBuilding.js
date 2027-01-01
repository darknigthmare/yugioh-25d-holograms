import * as T from 'three';
import { gateZ,escalatorX,flight,steps,tread,rise,landing,topZ,platformY,platformEdge,stationHeight,
  counterZ,counterGap,displayCards } from '../content/StarStation.js';
import { doorPositions,fullScale,rollingStock,trainCenter } from './StarCityMonorail.js';
import { grandstand } from './TravellerSeats.js';
import { ink,graphite,blue,cerulean,milk,steel,alloy,chrome,tint,amber,led,red,green,
  sides,half,fittingRoom,stationPanels } from './StarStationParts.js';

const flame=0xb32c41;
const platform=platformY,edge=platformEdge;
const width=59.4,trainZ=edge-fullScale*.83-.145;
// The waiting area sits in a recess behind the pedestrian lane.
const benches=topZ+.828;

function marble(root){
  // Ceiling strips reflect at their mirrored elevation. The same per-tile
  // grain breaks up the reflected edge and the terrazzo joint.
  const geometry=new T.BufferGeometry(),points=[],faces=[];
  function level(x1,x2,z1,z2,y){
    const i=points.length/3;
    points.push(x1,y,z1,x2,y,z1,x1,y,z2,x2,y,z2);
    faces.push(i,i+2,i+1,i+1,i+2,i+3);
  }
  level(-11,11,0,18,0);
  level(-width/2,width/2,edge,topZ,platform);
  const height=steps*rise;
  level(-2.87,2.87,-flight-landing,-flight,height);
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setIndex(faces);
  const dusk={value:0};
  const surface=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{night:dusk},
    toneMapped:false,
    vertexShader:`
      varying vec3 p;
      varying vec3 eye;
      void main(){
        p=position;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 p,eye;
      uniform float night;
      float rand(vec2 v){
        vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float dist(float x,float repeatAt){
        return abs(fract(x/repeatAt+.5)-.5)*repeatAt;
      }
      void main(){
        vec2 uv=p.xz*1.25;
        float onDeck=step(4.,p.y);
        vec2 aa=clamp(.65*fwidth(uv),vec2(.0002),vec2(.38));
        vec2 bevel=min(fract(uv),1.-fract(uv));
        float grain=rand(floor(uv*205.))-.5;
        float speck=rand(floor(uv*96.))-.5;
        float polish=rand(floor(uv))-.5;
        vec2 fill=smoothstep(.001-aa,.005+aa,bevel);
        float mask=fill.x*fill.y;
        vec3 base=mix(vec3(.497,.554,.605),vec3(.545,.573,.595),onDeck);
        base*=.98+.065*polish+(.084*grain+.058*speck)*(1.-smoothstep(.008,.04,aa.x));
        base*=.78+.22*mask;
        float band=step(7.21,abs(p.x))*(1.-onDeck);
        base*=1.-band*.13;
        float wall=mix(max(abs(p.x)-6.83,p.z-14.8),max(abs(p.x)-26.,p.z+13.6),onDeck);
        base*=1.-.47*smoothstep(-.18,2.48,wall);
        float gate=length(vec2(dist(p.x-1.2,2.4),max(0.,abs(p.z-4.4)-.91)));
        base*=1.-.62*(1.-smoothstep(.12,1.14,gate))*(1.-step(7.5,abs(p.x)));
        float lengthwise=dist(p.z-1.6,4.);
        vec3 tint=mix(vec3(.94,1.02,1.075),vec3(.72,.80,.935),night);
        base*=tint;
        base*=1.-.11*smoothstep(.6,2.,lengthwise);
        float nearGate=1.-smoothstep(.09,3.8,abs(p.z-4.4));
        vec2 lit=p.xz-eye.xz*(mix(7.,4.7,onDeck)/max(.03,eye.y));
        lit.x+=grain*.026;
        float streak=mix(dist(lit.x-2.4,4.8),dist(lit.y+16.06,3.8),onDeck);
        float blur=clamp(.1+dot(eye,eye)*.0015+polish*.1,.09,.75);
        float shine=.117/(.49+streak*streak/blur/blur);
        base+=vec3(.72,.9,1.)*shine*mask;
        base+=nearGate*vec3(.02,.07,.07)*(1.-smoothstep(.2,.8,gate));
        float spill=1.-smoothstep(.03,1.92,abs(p.z+18.47));
        base+=vec3(.19,.132,.025)*spill;
        gl_FragColor=vec4(base,1.);
      }`
  }));
  surface.name='Gare · grès poli';
  root.add(surface);
  return dusk;
}

function terminal(parts,display,eco){
  const {box,metal,rod,glass}=parts,{panel,poster}=display;
  box(0,-.284,9,22,.55,18,steel);
  // Raised route tiles meet the grooves across the stairs and ticket gates.
  box(0,.01,8.48,.42,.019,16.9,0xc58b2f);
  for(let i=-1;i<=1;i++)box(i*.122,.023,8.48,.064,.017,16.9,amber);
  for(const z of [.54,2.6,6.34,14.4]){
    box(0,.012,z,12.9,.021,.43,0xe6a43b);
    if(!eco)for(let k=-34;k<=34;k++)for(const j of sides)
      box(k*.184,.03,z+.092*j,.076,.012,.076,amber);
  }
  for(const s of sides){
    // Fluted stone piers and a blue glass curtain wall.
    box(s*10.79,4.87,8.69,.2,9.78,17.92,ink);
    box(s*9.52,.46,8.53,.2,.96,17.18,steel);
    for(let i=0;i<6;i++){
      const z=1.5+i*3;
      box(s*10.62,4.68,z,.057,8.74,2.964,i%3?0x295771:0x326480);
      glass(s*9.56,4.62,z,2.96,8.51,0x6abbd3,-s*half);
      box(s*9.5,4.44,z-1.5,.21,8.88,.18,steel);
      for(const y of [1.01,4.2,5.2,8.63])box(s*9.5,y,z,.17,.118,3,alloy);
      if(!eco){
        for(const y of [4.33,5.32,8.44])box(s*9.39,y,z,.05,.024,3,led,true);
        for(let k=0;k<8;k++)box(s*10.34,4.723,z-1.2+k*.34,.12,.87,.19,steel);
      }
      const x=s*8.98;
      if(i%2===0){
        metal(x,4.44,z-.12,.6,8.96,.79,milk);
        for(const y of [.29,1.43,4.78,7.88])box(x,y,z-.12,.66,.085,.85,steel);
        box(x-s*.316,3.07,z-.12,.027,3.7,.28,blue);
        box(x-s*.339,3.07,z-.12,.027,3.62,.054,led,true);
      }
    }
    const sign=s>0?'ticket':'kiosk';
    const color=s>0?blue:flame;
    const edge=s*8.94;
    box(s*9.48,1.94,counterZ,1.26,3.91,7.41,ink);
    for(const z of [6.69,14.02])box(edge,1.98,z,.31,3.97,.11,alloy);
    box(edge,3.71,counterZ,.63,.94,7.31,color);
    panel(sign,s*8.61,3.71,counterZ,3.49,.89,-s*half);
    box(edge,3.2,counterZ,.93,.12,7.35,chrome);
    box(s*8.45,3.144,counterZ,.045,.089,7.08,led,true);
    for(let j=-1;j<=1;j++){
      const z=counterZ+j*counterGap;
      if(s>0){
        metal(9.2,1.36,z,.74,2.72,1.92,alloy);
        metal(8.73,.66,z,.51,1.35,1.8,milk);
        box(8.616,1.41,z,.53,.42,1.87,steel,false,0,0,-.43);
        box(8.812,2.02,z,.14,.97,1.57,graphite);
        panel('line',8.731,2.298,z,1.46,.267,-half);
        box(8.731,1.892,z-.21,.053,.44,.91,0x66c7d0,true);
        box(8.68,1.95,z+.49,.08,.2,.19,ink);
        box(8.647,1.969,z+.49,.044,.03,.146,amber,true);
        box(8.473,1.085,z,.12,.216,.81,ink);
        box(8.433,1.136,z,.08,.018,.735,green,true);
      }else{
        const id=displayCards[j+1];
        box(-8.81,1.54,z,.14,2.94,2.01,graphite);
        poster(id,-8.728,1.78,z,1.92,1.92,half);
        box(-8.684,.661,z,.114,.144,1.94,red,true);
        metal(-8.69,.25,z,.55,.41,1.99,steel);
      }
    }
    // Backlit posters on each stair pier.
    const x=s*7.52;
    box(x,4.14,-.814,3.31,8.46,.492,ink);
    box(x,1.03,-.528,3.18,1.91,.158,steel);
    for(const sign of sides){
      box(x+sign*1.587,4.11,-.514,.1,8.17,.23,milk);
      box(x+sign*1.506,4.12,-.45,.034,8.11,.144,led,true);
    }
    poster(s<0?5:4,x,3.24,-.426,2.94,2.94);
    panel('tournament',x,5.416,-.404,2.94,1.26);
    for(const y of [1.699,4.781,6.116]){
      box(x,y,-.448,3.02,.087,.266,alloy);
      box(x,y+.046,-.385,2.96,.038,.076,led,true);
    }
    panel(s<0?'info':'staff',x,1.154,-.407,2.96,.747);
    if(!eco)for(let j=0;j<14;j++)box(x+(j-6.5)*.216,7.15,-.517,.071,1.72,.23,steel);
    box(x,-.162,-.316,3.744,.266,.716,steel);
    for(const x of [2.4,7.2]){
      for(let j=0;j<4;j++){
        const z=2.2+j*4.2;
        box(s*x,8.182,z,.288,.116,3.95,graphite);
        box(s*x,8.097,z,.173,.066,3.77,led,true);
        for(const v of sides)rod(s*x,8.69,z+1.63*v,.026,.979);
      }
    }
  }
  // Railway map, gate instructions and platform names on separate
  // beams to keep the sight line from the entrance through to the train.
  const frame=(x,y,z,w,h,sign,back)=>{
    box(x,y,z,w+.14,h+.148,.245,ink);
    for(const s of sides){
      const top=9.33;
      rod(x+s*w*.424,(top+y+h*.5)/2,z,.046,top-y-h*.5,alloy);
      box(x+s*(w*.5+.052),y,z,.047,h+.16,.186,chrome);
    }
    panel(sign,x,y,z+.131,w,h);
    if(back)panel(back,x,y,z-.131,w,h,Math.PI);
  };
  frame(0,4.42,gateZ,5.38,1.068,'stairs','exit');
  frame(-5.93,4.41,gateZ,5.14,1.847,'depart','line');
  frame(5.93,4.41,gateZ,5.14,.91,'line','depart');
  frame(0,7.23,1.27,8.95,1.933,'name','name');
  for(const s of sides)frame(s*6.92,7.208,1.27,4.242,1.772,'tournament','tournament');
  frame(0,5.63,16.92,7.2,1.61,'name','exit');
  box(0,2.52,17.24,21,5.06,.27,graphite);
  for(let i=-2;i<=2;i++){
    box(i*3.47,2.25,17.024,3.4,4.4,.221,0x27445f);
    glass(i*3.47,2.27,16.896,3.35,4.29,tint,Math.PI);
    for(const j of sides){
      box(i*3.47+j*1.677,2.26,16.87,.085,4.41,.137,alloy);
      box(i*3.47+j*.8,1.28,16.87,1.48,.16,.08,amber);
    }
  }
  for(const s of sides)panel('line',s*5.52,2.73,16.77,5.32,.93,Math.PI);
}
function gates(root,{box,metal,rod,glass},eco){
  for(let i=0;i<6;i++){
    const x=(i-2.5)*2.4;
    metal(x,.607,gateZ,.56,1.176,2.44,chrome);
    metal(x,.194,gateZ,.579,.264,2.333,graphite);
    metal(x,1.208,gateZ,.565,.071,2.39,ink);
    box(x,.52,gateZ+1.222,.36,.19,.018,steel);
    box(x,1.155,gateZ+.01,.595,.058,2.13,cerulean);
    for(const s of sides){
      metal(x,1.22,gateZ+s*.798,.456,.15,.525,steel);
      box(x,1.305,gateZ+s*.798,.38,.032,.429,ink);
      box(x,1.326,gateZ+s*.798,.31,.021,.34,0x0d889e,true);
      box(x,1.341,gateZ+s*.798,.22,.01,.14,green,true);
      box(x,.908,gateZ+s*1.229,.381,.36,.04,ink);
      for(const d of sides)
        box(x+d*.064,.96,gateZ+s*1.254,.064,.196,.03,green,true,0,0,d*.688);
      if(!eco)for(let k=-2;k<=2;k++)
        box(x+k*.052,.528,gateZ+s*1.237,.023,.091,.012,ink);
    }
  }
  for(const s of sides){
    rod(s*8.15,.664,gateZ,.068,1.33);
    glass(s*7.218,.694,gateZ,2,.924);
    for(const y of [.243,1.192])rod(s*7.214,y,gateZ,.045,2.35,chrome,0,0,half);
  }
  const fins=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.36,metalness:.27}),10);
  fins.name='Gare · portillons automatiques';
  fins.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(fins);
  const arm=new T.Object3D(),color=new T.Color();
  // Each pair retracts into the cabinets before reaching the pedestrian.
  return p=>{
    let n=0;
    for(let i=-2;i<=2;i++){
      const gap=Math.max(Math.abs(p.x-i*2.4)*1.6,Math.abs(p.z-gateZ));
      const open=1-T.MathUtils.smoothstep(gap,1.32,2.76);
      for(const s of sides){
        arm.position.set(i*2.4+s*(.47+.511*open),.75,gateZ);
        arm.scale.set(.91-.638*open,.6,.078);
        arm.updateMatrix();
        fins.setMatrixAt(n,arm.matrix);
        fins.setColorAt(n++,color.setHex(open>.1?cerulean:flame));
      }
    }
    fins.instanceMatrix.needsUpdate=fins.instanceColor.needsUpdate=true;
  };
}

function stairs(root,{box,metal,rod,glass},eco){
  const slope=Math.atan(rise/tread),length=Math.hypot(flight,rise*steps);
  const end=topZ*.5;
  box(0,(platform-1.42)*.5,end,12.41,.2,-topZ*1.1,graphite,false,0,Math.atan(platform/-topZ));
  box(0,rise*steps/2-.16,end,5.852,rise*steps,landing,graphite);
  for(const s of sides){
    const x=s*escalatorX;
    box(s*8.28,3.98,end-.381,4.6,8.17,-topZ-.762,graphite);
    box(s*6.02,3.926,end-.266,.07,8.19,-topZ-.532,tint);
    for(let i=1;i<=6;i++){
      box(s*5.96,4.29,-i*1.68,.125,8.49,.08,alloy);
      box(s*5.89,4.15,-i*1.68,.03,8.24,.037,led,true);
    }
    box(s*3.23,rise*steps-.46,end,.78,1.1,landing,graphite);
    box(s*3.23,rise*steps+.096,end,.722,.079,landing,chrome);
    for(const dir of sides){
      const x=s*(dir===1?2.59:3.71);
      glass(x,rise*steps+.601,end,landing,1,tint,half);
      rod(x,rise*steps+1.1,end,.051,landing,chrome,0,half);
      for(const z of [-flight,-flight-landing])rod(x,rise*steps+.58,z,.043,1.12);
    }
    for(const v of sides){
      const u=x+v*1.068;
      box(u,rise*steps+.301,end,.21,.9,landing,steel);
      rod(u,rise*steps+1.11,end,.067,landing,ink,0,half);
      metal(u,.57,.027,.29,1.124,.71,alloy);
      metal(u,platform+.56,topZ-.027,.29,1.124,.71,alloy);
      for(const [y,z] of [[1.14,.33],[platform+1.14,topZ-.33]]){
        box(u,y,z,.209,.041,.19,s<0?green:amber,true);
        box(u,y-.184,z,.173,.132,.065,s<0?green:amber,true);
      }
    }
  }
  for(let f=0;f<2;f++){
    const z0=-f*(flight+landing),y0=f*steps*rise;
    const zm=z0-flight*.5,ym=y0+steps*rise*.5;
    for(let i=0;i<steps;i++){
      const y=y0+(i+1)*rise,z=z0-(i+.5)*tread;
      box(0,y-.167,z,5.6,.334,tread+.001,i%2?0xa9bbc7:0xb1bfc9);
      box(0,y-.1,z+tread*.5,5.6,.124,.012,0x758697);
      box(0,y-.001,z+.116,5.6,.024,.044,ink);
      if(!eco)box(0,y+.004,z+.151,5.604,.01,.016,chrome);
      for(const s of sides){
        box(s*2.612,y-.045,z+.157,.28,.072,.026,led,true);
        box(s*2.038,y+.007,z,.051,.011,tread,s<0?blue:amber,true);
      }
    }
    for(const s of sides){
      box(s*3.23,ym-.355,zm,.782,1.057,length,graphite,false,0,slope);
      box(s*3.23,ym+.149,zm,.748,.073,length,chrome,false,0,slope);
      box(s*2.815,ym+.135,zm,.086,.084,length,blue,true,0,slope);
      box(s*2.81,ym+.018,zm,.24,.112,length,steel,false,0,slope);
      rod(s*2.56,ym+1.16,zm,.046,length,chrome,0,slope+half);
      for(let j=0;j<=4;j++){
        const py=y0+steps*rise*j*.25,pz=z0-flight*j*.25;
        rod(s*2.56,py+.607,pz,.042,1.12,alloy);
        if(!eco)rod(s*2.56,py+.184,pz,.093,.162,steel);
        metal(s*2.56,py+1.151,pz,.1,.1,.114,alloy);
      }
      const x=s*escalatorX;
      box(x,ym-.26,zm,2.21,.43,length,ink,false,0,slope);
      for(const d of sides){
        const u=x+d*1.109;
        box(u,ym+.185,zm,.191,.44,length,alloy,false,0,slope);
        box(u,ym+.11,zm,.211,.17,length,s<0?green:amber,true,0,slope);
        glass(u,ym+.678,zm,length,.698,0xa4dae2,half,0,slope);
        rod(u,ym+1.124,zm,.067,length,ink,0,slope+half);
        rod(u,ym+1.015,zm,.048,length,alloy,0,slope+half);
      }
    }
  }
  const belt=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({metalness:.34,roughness:.61}),72);
  belt.name='Gare · escalators';
  const base=new T.Matrix4(),color=new T.Color();
  belt.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(belt);
  return t=>{
    let i=0;
    for(const s of sides){
      const phase=t*1.72/tread;
      for(let j=0;j<34;j++){
        const z=-(j+((-s*phase)%1+1)%1)*tread;
        const y=stationHeight(z);
        base.makeScale(2.06,.22,tread-.008).setPosition(s*escalatorX,y-.089,z);
        belt.setMatrixAt(i,base);
        belt.setColorAt(i++,color.setHex(j%2?0x526479:0x788795));
      }
    }
    belt.count=i;
    belt.instanceMatrix.needsUpdate=belt.instanceColor.needsUpdate=true;
  };
}

function canopy({box,skylight},eco){
  // Segmental roof trusses, paired ribs and translucent roof lights.
  function arch(z,y,radius,depth,segments,w,open=false){
    const point=i=>{
      const a=-.773+1.546*i/segments;
      return [radius*Math.sin(a),y+radius*(Math.cos(a)-Math.cos(.773))];
    };
    for(let i=0;i<segments;i++){
      const [x0,y0]=point(i),[x1,y1]=point(i+1),x=(x0+x1)/2,h=(y0+y1)/2;
      const span=Math.hypot(x1-x0,y1-y0),roll=Math.atan2(y1-y0,x1-x0);
      box(x,h,z,w+span,.14,.204,milk,false,0,0,roll);
      box(x,h-.41,z,w+span,.084,.144,alloy,false,0,0,roll);
      box(x,h-.502,z,.87*span,.037,.087,led,true,0,0,roll);
      if(!eco)box(x0,y0-.21,z,.063,.436,.06,steel);
      if(open)continue;
      const rise=(Math.max(0,depth-z)-Math.max(0,-z))*.287;
      box(x0,y0+.145+rise/2,z-depth/2,.106,.143,Math.hypot(depth,rise),steel,false,0,Math.atan2(rise,depth));
      skylight(x,h+.168+rise/2,z-depth/2,x1-x0,y1-y0,depth,rise);
    }
  }
  for(let i=0;i<=6;i++){
    const z=16.95-i*4.38,y=8.11+Math.max(0,-z)*.287;
    arch(z,y,13.61,4.38,eco?12:18,.03,i===6);
    for(const s of sides){
      box(s*9.48,y/2,z,.33,y,.376,alloy);
      box(s*9.388,y-1.602,z,.247,3.21,.542,steel);
      box(s*8.994,y-.843,z,.161,2.55,.168,chrome,false,0,0,-s*.659);
    }
  }
}
function platformWorks(parts,display,eco){
  const {box,metal,rod,glass}=parts,{panel,poster}=display;
  const mid=(topZ+edge)/2;
  box(0,platform-.27,mid,width,.52,topZ-edge,ink);
  box(0,platform-.12,edge,width,.18,.11,milk);
  box(0,platform+.009,edge+.187,width,.017,.26,0xcc442a);
  box(0,platform+.016,edge+.536,width,.017,.26,0xe6a43b);
  box(0,platform+.016,edge+.76,width,.018,.052,amber,true);
  box(0,platform+.014,edge+1.079,width,.016,.06,milk);
  for(let i=-49;i<=49;i++){
    box(i*.59,platform+.029,edge+.535,.537,.009,.032,0x854413);
    if(!eco)for(const d of sides)
      box(i*.59,platform+.026,edge+.534+d*.087,.48,.012,.037,amber,true);
  }
  for(const x of doorPositions){
    const y=platform+.029;
    box(x,y,edge+.35,1.98,.039,.672,steel);
    box(x,y+.014,edge+.343,1.67,.022,.59,ink);
    box(x,y+.032,edge+.118,1.54,.019,.071,green,true);
    for(const s of sides){
      box(x+s*.146,y+.031,edge+.378,.397,.018,.094,milk,true,-s*.59);
      box(x+s*.823,y+.021,edge+1.69,.048,.019,2.38,milk);
      box(x+s*.927,y+.014,edge+1.69,.101,.017,2.38,blue);
    }
  }
  for(let i=-5;i<=5;i++){
    const x=i*5.42;
    for(const z of [-16.06,-12.24]){
      box(x,10.38,z,5.424,.17,.244,steel);
      box(x,10.28,z,4.89,.069,.151,led,true);
      if(!eco)for(const s of sides)
        rod(x+1.75*s,10.587,z,.02,.438,chrome);
    }
    const a=10.881;
    box(x,a,mid,5.43,.193,9.23,alloy);
    box(x,a-.22,mid,.24,.314,9.14,ink);
    for(const z of [edge-.392,topZ+.379]){
      box(x,a-.189,z,5.46,.399,.155,blue);
      box(x,a-.396,z,5.353,.029,.135,led,true);
    }
    if(!eco)for(let k=-2;k<=2;k++)
      box(x+k*1.065,a-.116,mid,.092,.057,9.083,milk);
    if(Math.abs(x)<6)continue;
    const pier=Math.abs(i)===3?benches+.128:benches-.13;
    box(x,platform+2.812,pier,.357,5.639,.38,milk);
    metal(x,platform+.59,pier,.561,1.18,.534,steel);
    box(x,platform+4.945,benches-1.11,.16,2.42,.25,chrome,false,0,-1.12);
    box(x,platform+1.224,benches-.134,5.342,.15,.166,alloy);
    glass(x,platform+1.514,benches-.16,5.3,3,0x87c9e6);
    box(x,platform+3.03,benches-.169,5.406,.113,.132,steel);
    box(x,platform+4.94,benches-.628,.35,1.247,1.738,steel);
    if(Math.abs(i)===3){
      box(x,platform+2.05,benches-.227,4.051,3.54,.122,graphite);
      poster(i<0?4:5,x,platform+2.514,benches-.319,2.35,2.35,Math.PI);
      panel('logo',x,platform+.827,benches-.319,2.35,.661,Math.PI);
    }
  }
  box(0,platform-1.42,trainZ,244,1.285,4.84,steel);
  const far= -25.15;
  box(0,platform-.267,far,145,.352,2.79,graphite);
  for(let i=-12;i<=12;i++){
    const x=i*5.37;
    box(x,platform+1.96,far,.214,4.323,.226,alloy);
    box(x,platform+.514,far,5.37,1.216,.193,steel);
    glass(x,platform+2.581,far,5.33,2.93,0x82c5d6);
    box(x,platform+4.044,far,5.37,.158,.24,chrome);
    box(x,platform+4.138,far,5.48,.06,.24,blue,true);
    if(!i||Math.abs(i)===4){
      box(x,platform+2.38,far+.21,5.06,1.21,.19,ink);
      panel('name',x,platform+2.38,far+.333,4.932,1.063);
    }else if(Math.abs(i)%3===1){
      box(x,platform+2.227,far+.21,2.704,2.727,.19,graphite);
      poster((i+12)%12,x,platform+2.227,far+.333,2.548,2.548);
    }
  }
  for(const i of [-3,-2,-1,0,1,2,3]){
    const x=i*7.665;
    const sign=i===0?'name':i<0?'west':'east';
    const z=-17.783;
    box(x,9.12,z,6.052,1.327,.228,graphite);
    box(x,8.438,z,6.053,.066,.24,chrome);
    for(const s of sides)rod(x+s*2.519,10.191,z,.041,.87,steel);
    panel(sign,x,9.12,z+.124,5.82,1.184);
    panel('exit',x,9.12,z-.124,5.82,1.184,Math.PI);
  }
  for(const s of sides){
    const x=s*28.985;
    box(s*19.014,platform-.27,topZ+.459,21.314,.52,.945,ink);
    box(s*19.014,platform-.021,topZ+.363,21.314,.042,.837,steel);
    box(s*19.014,platform+.042,benches-.044,21.314,.117,.148,alloy);
    box(s*19.014,platform+5.967,topZ+.399,21.314,.36,1.28,alloy);
    box(s*19.014,platform+5.724,topZ+.379,21.314,.091,.119,led,true);
    glass(x,platform+1.225,topZ+.356,.726,2.439,tint,-s*half);
    glass(x,platform+1.225,mid,8.11,2.439,tint,-s*half);
    for(let i=0;i<5;i++)rod(x,platform+1.273,edge+i*2.041,.065,2.514);
    for(const h of [.11,1.19,2.45])rod(x,platform+h,mid,.05,8.125,alloy,0,half);
    box(s*8.404,platform+2.91,topZ-.49,4.367,1.8,.26,ink);
    panel('depart',s*8.404,platform+2.91,topZ-.648,4.267,1.686,Math.PI);
    for(let i=0;i<6;i++){
      const u=s*(12.67+i*.799);
      metal(u,platform+.509,benches-.537,.755,.124,.712,blue);
      metal(u,platform+.922,benches-.177,.748,.78,.137,cerulean,0,-.139);
      for(const d of sides){
        rod(u+d*.287,platform+.272,benches-.545,.053,.541);
        rod(u+d*.338,platform+.726,benches-.52,.03,.485,chrome,0,half);
      }
    }
  }
}

// In the street, six of the towers sit on existing shops. The station
// uses the same skyline above its own elevated service levels.
function foundations(towers,{box},eco){
  const {scale,position}=towers;
  for(const s of sides)for(const [u,v,h,w,d] of [
    [23.38,-10.73,5.2,8.73,5.62],[23.03,4.87,8.61,8.88,3.54],[10.86,24.35,8.56,6.95,7.74]
  ]){
    const x=position.x+s*u*scale.x,z=position.z+v*scale.z;
    const width=w*scale.x,depth=d*scale.z,base=position.y+h*scale.y;
    box(x,base-8,z,width-.17,16.03,depth-.22,graphite);
    box(x,base-.262,z,width+.07,.531,depth+.065,steel);
    box(x,base-.563,z,width,.079,depth,blue,true);
    for(let i=0;i<3;i++){
      const y=base-2.013-i*3.13;
      box(x,y,z,width-.062,2.173,depth-.08,0x32536d);
      box(x,y+1.002,z,width+.021,.135,depth+.012,alloy);
      if(!eco)box(x,y-.196,z,width,.114,depth,0xa9d0dc,true);
    }
    for(const dir of sides){
      for(let j=0;j<5;j++)box(x+(j-2)*width*.226,base-5.174,z+dir*(depth*.5-.064),
        .18,9.296,.204,steel);
      for(const k of sides)box(x+dir*(width*.5-.058),base-5.174,z+depth*.297*k,
        .173,9.296,.171,steel);
    }
  }
}

export function stationBuilding(root,eco,city=root.parent){
  const parts=fittingRoom(root,eco),display=stationPanels(root,eco,city);
  const dusk=marble(root);
  terminal(parts,display,eco);
  const doors=gates(root,parts,eco);
  const escalators=stairs(root,parts,eco);
  canopy(parts,eco);
  platformWorks(parts,display,eco);
  const passengers=grandstand(root,[-5,-2,-1,1,3,4].map((i,n)=>({
    x:Math.sign(i)*(12.67+Math.abs(i)*.799),y:platform+.571,z:benches-.527,
    angle:Math.PI+(n%2?.17:-.04),style:n%2,size:1.034+.058*(n%3),
    shirt:[0x943642,0x505675,0x216766][n%3]
  })),eco);
  const towers=city.getObjectByName('Business district · curtain walls');
  if(towers){
    const business=towers.clone();
    business.geometry.userData.sharedCampaignResource=true;
    business.material.userData.sharedCampaignResource=true;
    business.name='Gare · tour des finales';
    business.position.set(-6,-2.36,-11);
    business.scale.set(1.72,1.33,1.67);
    root.add(business);
    foundations(business,parts,eco);
  }
  parts.finish();
  display.finish();
  const train=new T.Group();
  train.name='Rame à quai';
  train.scale.setScalar(fullScale);
  root.add(train);
  const motion=rollingStock(train,eco,dusk);
  return (focus,pose,t,night)=>{
    train.position.set(pose.x-trainCenter*fullScale,platform+.376*fullScale,trainZ);
    train.visible=pose.x>-64;
    passengers(t);
    motion(pose,t);
    dusk.value=night;
    doors(focus);
    escalators(t);
  };
}
