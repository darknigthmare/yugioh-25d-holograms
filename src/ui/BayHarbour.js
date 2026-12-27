import * as T from 'three';

const sides=[-1,1];
const ink=0x20324b,iron=0x45536b,limestone=0xe6c79a;
const brass=0xda8d44,oak=0x815046,ice=0x88ebe7,amber=0xffd692;
const green=0x4effcc,red=0xff6945;

// Work in quay coordinates. The first axis follows the sea wall and
// positive depth always runs inland. The passage itself stays empty.
function frontage(batch,x,z,side=0){
  const at=(u,y,v)=>side?[x+side*v,y,z+u]:[x+u,y,z+v];
  function panel(x,y,v,w,h,c,light=0){
    batch.face(c,light,at(x-w/2,y-h/2,v),at(x+w/2,y-h/2,v),
      at(x+w/2,y+h/2,v),at(x-w/2,y+h/2,v));
  }
  // All faces seen from sea, including the two ends from a grazing angle.
  function block(x,y,v,w,h,d,c,light=0){
    const l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2,f=v-d/2,g=v+d/2;
    panel(x,y,f,w,h,c,light);
    for(const u of [l,r])batch.face(c,light,at(u,a,f),at(u,a,g),at(u,b,g),at(u,b,f));
    batch.face(c,light,at(l,b,f),at(r,b,f),at(r,b,g),at(l,b,g));
  }
  function bar(x,y,u,h,v,r,c){
    const gain=r/Math.hypot(u-x,h-y),a=(h-y)*gain,b=(x-u)*gain;
    batch.face(c,0,at(x-a,y-b,v),at(x+a,y+b,v),at(u+a,h+b,v),at(u-a,h-b,v));
  }
  return {at,block,panel,bar,face:batch.face,level:batch.level};
}

function rampart(f,w,step,theme){
  const {panel,block,face,at,level}=f;
  const r=w/2,x=r-.58;
  // Base, coping, weathered line at the water's edge and a brass rail.
  block(0,-.26,-.094,w,1.9,.26,step%2?iron:0x51677a);
  panel(0,-.97,-.24,w,.56,0x2d475b);
  block(0,.82,-.21,w,.31,.52,limestone);
  block(x,.13,-.32,.82,2.77,.68,ink);
  block(x,1.49,-.32,.84,.17,.72,brass);
  const lamp=step%2?amber:theme;
  block(x,1.77,-.32,.42,.39,.39,lamp,1);
  panel(0,1.44,.05,w,.13,brass);
  level(1);
  for(const s of sides){
    // Recessed seawall panels and diagonal hazard strips on the fenders.
    panel(s*w*.257,.51,-.247,w*.44,.036,ink);
    for(const y of [.05,.31]){
      const u=x+s*.19;
      face(amber,.39,at(u-.17,y-.14*s,-.68),at(u+.17,y+.14*s,-.68),
        at(u+.17,y+.14*s+.11,-.68),at(u-.17,y-.14*s+.11,-.68));
    }
    block(s*w*.265,1.2,.06,.085,.65,.1,iron);
  }
  panel(0,1.18,.05,w,.056,ink);
  block(x,2,-.32,.58,.1,.51,ink);
  if(!level(2))return;
  // A ladder and steps down to the sea on alternate sections.
  if(step%2===0){
    for(const d of sides)block(.27*d,-.08,-.517,.071,2.3,.09,oak);
    for(let i=0;i<8;i++)panel(0,.89-.268*i,-.57,.58,.059,brass);
  }else{
    block(0,.58,-.38,1.56,.14,.41,brass);
    for(const d of sides){
      block(d*.4,.26,-.44,.29,.71,.36,ink);
      block(d*.4,.42,-.49,.32,.13,.43,amber,.67);
    }
  }
}

function warehouse(f,w,i,theme){
  const {at,panel,face,block,level}=f;
  const h=3.12+.51*(i%3),r=.41*w,c=i%3===0?0x9b5250:theme===green?0x2f6269:0x33557e;
  block(0,(h+.84)*.5,1.97,w*.93,h-.84,3.2,c);
  panel(0,h-.84,.342,r*1.93,.89,ink);
  panel(0,h-.83,.315,r*1.86,.42,i%2?amber:ice,.77);
  block(0,h,.78,w*.972,.22,2.01,brass);
  // Alternate a saw-tooth roofline with glazed ferry shelters.
  if(i%2){
    face(iron,0,at(-r,h,.31),at(r,h,.31),at(0,h+1.43,.31));
    for(const s of sides)face(c,0,at(0,h+1.45,.08),at(0,h+1.45,3.83),
      at(s*(r+.48),h+.06,3.83),at(s*(r+.48),h+.06,.08));
  }
  level(1);
  for(let j=-3;j<=3;j++)panel(j*r*.25,h-.84,.29,.14,.87,ink);
  for(const s of sides){
    block(s*r,(h+.84)*.5,.268,.24,h-.82,.29,limestone);
    face(i%2?0xa73d35:ink,0,at(0,h-1.11,.26),at(r*s,h-1.11,.26),
      at(r*s,h-1.56,-.39),at(0,h-1.56,-.39));
  }
  if(i%2){
    for(const s of sides)f.bar(0,h+1.41,s*(r+.35),h+.12,.057,.063,limestone);
    panel(0,h+.64,.21,1.24,.18,amber,.9);
  }
  if(!level(2))return;
  // Recessed doors, a lit service hatch and striped awnings.
  for(const s of sides){
    panel(s*r*.53,1.44,.318,r*.63,1.15,ink);
    for(let i=0;i<4;i++)panel(s*r*.53,1.16+i*.18,.296,r*.56,.093,iron);
  }
  panel(0,1.57,.289,1.07,1.38,iron);
  panel(0,1.72,.263,.69,.36,amber,.76);
  for(let j=-3;j<=3;j++){
    const u=j*r*.286;
    face(limestone,0,at(u-.19,h-1.12,.22),at(u+.19,h-1.12,.22),
      at(u+.19,h-1.56,-.41),at(u-.19,h-1.56,-.41));
  }
}

function hoist(f,s){
  const {block,bar,panel,level}=f;
  // Harbour trusses run parallel to the quay, outside the ferry route.
  block(-1.92*s,4.21,.86,.54,7.26,1.29,brass);
  bar(-1.92*s,2.12,2.4*s,8.52,.184,.18,brass);
  bar(-1.92*s,9.93,5.73*s,8.52,.184,.048,ink);
  block(-1.92*s,9.14,.85,.39,2.09,.61,brass);
  block(-1.92*s,10.28,.85,.38,.32,.51,red,1);
  block(.43*s,8.13,.86,10.87,.72,1.24,brass);
  block(-3.51*s,7.48,.78,2.23,1.87,1.87,iron);
  panel(-3.51*s,7.75,-.176,1.87,.55,ice,.65);
  panel(4.29*s,6.1,.19,.076,3.57,ink);
  block(4.29*s,4.29,.35,1.49,1.09,1.22,oak);
  level(1);
  for(let j=0;j<10;j++)bar((j-4.58)*s,8.43,(j-4.03)*s,7.87,.17,.076,ink);
  for(const d of sides)panel(4.29*s+d*.32,4.29,-.29,.105,1.09,brass);
  if(!level(2))return;
  for(let j=0;j<3;j++)panel(-3.51*s+(j-1)*.52,7.77,-.195,.083,.69,ink);
  for(let j=0;j<8;j++)panel(-1.92*s,1.23+j*.5,.151,.57,.084,iron);
  panel(-3.52*s,7.02,-.197,1.73,.14,amber,.89);
}

function cargo({block,panel,level},i,theme){
  const c=theme===green?0x25647c:0xa2523f;
  block(-.91,2.07,1.66,6.51,2.88,2.79,c);
  block(.86,4.59,1.71,6.28,2.16,2.58,i%2?iron:oak);
  panel(.9,5.08,.384,5.64,.18,brass);
  level(1);
  for(const d of sides){
    panel(.86+d*2.88,4.59,.377,.11,2.11,limestone);
    panel(-.91+d*3.1,2.05,.23,.11,2.88,limestone);
  }
  for(let k=0;k<8;k++)panel(-3.51+.7*k,2.04,.23,.094,2.64,ink);
  if(!level(2))return;
  for(let k=0;k<8;k++)panel(-1.59+.69*k,4.53,.39,.069,1.83,ink);
  block(3.43,1.78,1.26,1.76,1.88,1.83,oak);
  for(const d of sides)panel(3.43+d*.55,1.78,.31,.095,1.82,brass);
}

function landing({panel,block,level},w,high,theme){
  const h=high?.83:.07;
  block(0,h-.05,-.014,w,.18,.11,limestone);
  panel(0,h-.69,-.083,w,1.1,iron);
  block(0,h-.26,-.072,w,.064,.061,brass);
  block(w*.36,h+.32,-.048,.39,1.63,.24,ink);
  block(w*.36,h+1.12,-.048,.41,.153,.29,theme,1);
  level(1);
  block(0,h+.89,.076,w,.083,.061,brass);
  for(const x of [-.36*w,0])block(x,h+.41,.076,.081,.94,.062,ink);
  if(!level(2))return;
  panel(0,h+.47,.08,w,.06,iron);
  for(const x of [-.24*w,.24*w]){
    block(x,h-.41,-.09,.34,1.08,.21,ink);
    panel(x,h-.27,-.206,.33,.15,amber,.56);
  }
}

function daymark(f,c){
  const {block,at,face,level}=f;
  // Dress the existing red and green harbour beacons. The lamp itself
  // is part of the skyline, so keep its glass clear from all angles.
  for(const h of [1.33,3.1,3.89,5.2,6.82])block(0,h,0,2.14,.108,2.17,brass);
  for(const d of sides)for(const e of sides)
    block(d*.71,5.94,e*.71,.095,1.31,.1,ink);
  for(const s of sides){
    face(ink,0,at(-1.04,6.86,s*1.04),at(1.04,6.86,s*1.04),at(0,7.88,0));
    face(iron,0,at(s*1.04,6.86,-1.04),at(s*1.04,6.86,1.04),at(0,7.88,0));
  }
  block(0,7.93,0,.18,.77,.18,brass);
  block(0,8.42,0,.24,.31,.24,c,1);
  level(1);
  for(const s of sides){
    block(1.31*s,5.14,0,.07,.08,2.62,limestone);
    block(0,5.14,1.31*s,2.62,.08,.07,limestone);
    for(const d of sides)block(1.31*s,4.83,1.31*d,.091,.68,.091,iron);
  }
  block(0,4.56,0,2.84,.22,2.84,ink);
}

function build(eco){
  // The boats stay at least six metres away. Position quantization to
  // 1/128 m gives millimetre precision without floating point attributes.
  const positions=[],tint=[],index=[],sections=[];
  function face(color,light,...points){
    const i=positions.length/3;
    // Bake the different exposures of the quay, returns and ledges.
    const [a,b,c]=points;
    const top=a[1]===b[1]&&a[1]===c[1];
    const end=a[0]===b[0]&&a[0]===c[0];
    const k=light?1:top?1.12:end?.86:1;
    const r=Math.min(255,(color>>16)*k),g=Math.min(255,((color>>8)&255)*k),blue=Math.min(255,(color&255)*k);
    for(const p of points){
      positions.push(Math.round(128*p[0]),Math.round(128*p[1]),Math.round(128*p[2]));
      tint.push(r,g,blue,Math.round(light*255));
    }
    index.push(i,i+1,i+2);
    if(points.length===4)index.push(i,i+2,i+3);
  }
  function section(x,z,side,w,run){
    const start=index.length;
    const ends=[];
    function level(next){
      ends[next-1]=index.length;
      return !eco||next<2;
    }
    run(frontage({face,level},x,z,side));
    const last=index.length;
    sections.push({x,z,range:0,start,ends:[ends[0]??last,ends[1]??last,last],
      bounds:new T.Box3(new T.Vector3(x-w,-2,z-w),new T.Vector3(x+w,11,z+w))});
  }
  // These spans coincide with the two southern wings of the seawall
  // in StarHorizon. The outer width never increases into the channel.
  for(const s of sides){
    const edge=s<0?-91:-25,theme=s<0?red:green;
    const span=(166-s*edge),n=Math.round(span/11),w=span/n;
    for(let j=0;j<n;j++){
      const x=edge+s*w*(j+.5);
      section(x,108,0,w*.7,f=>rampart(f,w,j,theme));
      if(j%5===2)section(x,108,0,8,f=>hoist(f,s));
      else if(j%3!==0)section(x,108,0,w*.7,f=>warehouse(f,w,j,theme));
      else section(x,108,0,w*.7,f=>cargo(f,j,theme));
    }
    for(let j=0;j<6;j++){
      section(s*166,42+j*12,s,8,f=>rampart(f,12,j,theme));
      if(j===4)section(s*166,42+j*12,s,8,f=>hoist(f,-s));
      else section(s*166,42+j*12,s,8,f=>warehouse(f,12,j,theme));
    }
    for(let j=0;j<8;j++){
      const z=108+10.75*(j+.5);
      section(edge,z,s,8,f=>rampart(f,10.75,j,theme));
      if(j===6)section(edge,z,s,8,f=>hoist(f,s));
      else if(j%3===2)section(edge,z,s,8,f=>warehouse(f,10.75,j,theme));
      else if(j>0)section(edge,z,s,8,f=>cargo(f,j,theme));
    }
    section(edge-s*2.7,116.46,s,5,f=>daymark(f,theme));
    for(let j=0;j<6;j++){
      const high=j<2,w=high?6.55:7.61;
      const z=high?109.45+w*(j+.5):122.55+w*(j-1.5);
      section(edge-s*(high?4.55:4.95),z,s,5,f=>landing(f,w,high,theme));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Int16BufferAttribute(positions,3));
  g.setAttribute('tint',new T.Uint8BufferAttribute(tint,4,true));
  const all=new Uint16Array(index);
  g.setIndex(new T.BufferAttribute(all.slice(),1).setUsage(T.DynamicDrawUsage));
  return {g,sections,all};
}

// A single indexed mesh is shared by the quays, towers and harbour cranes.
// Only compact the visible index spans when a stretch changes detail level.
export function bayHarbour(scene,eco){
  const uniforms={night:{value:0},rain:{value:0}};
  const {g,sections,all}=build(eco);
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 tint;
      varying vec3 color;
      uniform float night,rain;
      void main(){
        vec3 p=position/128.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float d=distance(cameraPosition,p);
        float fog=smoothstep(29.,153.,d);
        vec3 air=mix(vec3(.64,.63,.74),vec3(.16,.18,.36),night);
        air+=vec3(.174,.032,.006)*(1.-abs(night*2.-1.));
        vec3 tone=tint.rgb*mix(vec3(.93,.91,.85),vec3(.33,.41,.62),night);
        tone*=.6+.32*smoothstep(-1.3,1.5,p.y);
        color=mix(tone,tint.rgb*(.85+.22*night),tint.w);
        color=mix(color,air,(.81*fog+.19*rain)*(1.-tint.w*.36));
      }`,
    fragmentShader:'varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}'
  });
  const mesh=new T.Mesh(g,material);
  mesh.scale.setScalar(1/128);
  mesh.name='Digues du détroit';
  mesh.renderOrder=71;
  mesh.frustumCulled=false;
  scene.add(mesh);
  function draw(eye,frustum,night,rain){
    let changed=false;
    for(const span of sections){
      const d=(span.x-eye.x)**2+(span.z-eye.z)**2;
      const end=d>(eco?124:154)**2||!frustum.intersectsBox(span.bounds)?span.start:
        span.ends[d<24**2?2:d<(eco?36:54)**2?1:0];
      if(span.range!==end){span.range=end;changed=true;}
    }
    if(changed){
      let n=0;
      for(const {start,range} of sections){
        if(range<=start)continue;
        g.index.array.set(all.subarray(start,range),n);
        n+=range-start;
      }
      g.setDrawRange(0,n);
      if(n){
        g.index.clearUpdateRanges();
        g.index.addUpdateRange(0,n);
        g.index.needsUpdate=true;
      }
    }
    mesh.visible=g.drawRange.count>0;
    uniforms.night.value=night;
    uniforms.rain.value=+rain;
  }
  return {draw,hide(){mesh.visible=false;},dispose(){
    mesh.removeFromParent();
    material.dispose();
    g.dispose();
  }};
}
