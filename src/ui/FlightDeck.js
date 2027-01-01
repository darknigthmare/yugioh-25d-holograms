import * as T from 'three';
import { workshop,metal,lamp,crystal } from './StarRelief.js';

const sides=[-1,1],tau=Math.PI*2;
const steel=0x5a7190,ice=0x79eaff,red=0xbc2136,paper=0xe6e9e5,blue=0x1e69ac,ink=0x112341,bronze=0xebad5b;

// Small independent metalwork on the gondola, assembled once. Every panel,
// railing and propeller nacelle shares its colour and material attribute.
function shipyard(eco){
  const pool=workshop(eco),draw=pool.plane(),{face}=draw;
  function box(x,y,z,w,h,d,c,mat=metal,roll=0){
    const C=Math.cos(roll),S=Math.sin(roll);
    const p=(a,b,k)=>[x+.5*(a*w*C-b*h*S),y+.5*(a*w*S+b*h*C),z+k*d*.5];
    for(const s of sides){
      face(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),c,mat);
      face(p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1),c,mat);
      face(p(s,-1,-1),p(s,-1,1),p(s,1,1),p(s,1,-1),c,mat);
    }
  }
  function belt(x,y,z,r,steps,n=eco?16:32){
    const p=(a,b,t)=>[x+r*b*Math.sin(a),y+r*b*Math.cos(a),z+t*r];
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n;
      for(let j=1;j<steps.length;j++){
        const [u,v]=steps[j-1],[h,d,color,mat]=steps[j];
        face(p(a,u,v),p(b,u,v),p(b,h,d),p(a,h,d),color,mat);
      }
    }
  }
  function roof(x,y,z,w,d,height,offset,taper,c){
    const a=offset[0],b=offset[1],p=(u,v,k)=>[
      x+u*(w*.5-k*taper)+k*a,y+k*height,z+v*(d*.5-k*taper)+k*b
    ];
    for(const s of sides){
      face(p(-1,s,0),p(1,s,0),p(1,s,1),p(-1,s,1),c,metal);
      face(p(s,-1,0),p(s,1,0),p(s,1,1),p(s,-1,1),c,metal);
      const k=(s+1)/2;
      face(p(-1,-1,k),p(1,-1,k),p(1,1,k),p(-1,1,k),c,metal);
    }
  }
  return {draw,plane:pool.plane,box,belt,roof,geometry:pool.geometry};
}
function tail(yard){
  const {face}=yard.draw;
  for(let k=0;k<4;k++){
    const a=(k+.5)*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
    const p=(z,r,t)=>[r*c-t*s,14.4+r*s+t*c,z];
    for(const side of sides){
      face(p(12.1,4.2,side*.4),p(21.86,10.06,side*.144),p(29.48,10.06,side*.093),p(24.6,1.53,side*.235),paper,metal);
      face(p(16.82,7.01,side*.27),p(20.24,9.12,side*.194),p(28.99,9.12,side*.13),p(27.46,6.23,side*.18),
        k%2?blue:red,metal);
      face(p(23.61,1.05,side*.233),p(27.46,6.23,side*.193),p(29.48,10.06,side*.123),p(30.017,10.06,-side*.094),ink,metal);
    }
    face(p(21.86,10.06,-.144),p(29.48,10.06,-.093),p(29.48,10.06,.093),p(21.86,10.06,.144),ice,lamp);
    face(p(12.1,4.2,-.4),p(21.86,10.06,-.144),p(21.86,10.06,.144),p(12.1,4.2,.4),steel,metal);
  }
}

function gondola(yard,eco){
  const {box,roof,belt,plane}=yard;
  roof(0,-3.3,1.44,6.24,18.3,1.49,[0,-1.06],-2.7,steel);
  roof(0,-1.81,.38,11.64,23.7,.58,[0,-.38],-.77,ink);
  roof(0,-1.23,0,13.18,25.24,.15,[0,0],-.15,ice);
  roof(0,-1.08,0,13.48,25.54,.922,[0,0],-.73,paper);
  box(0,-.122,0,14.94,.114,27.054,ink);
  // The aft elevator opens onto the free deck. The forward cabins sit
  // underneath it so a first-person view across the bow stays clear.
  roof(0,-2.14,-10.98,5.51,2.65,.84,[0,-.77],-.47,0x236587);
  for(let j=-4;j<=4;j++)box(j*.695,-1.676,-13.02,.087,1.08,.14,steel);
  for(const s of sides){
    const x=s*7.33;
    box(s*6.244,-.97,0,.4,.52,24.34,ink);
    box(x,-.29,0,.26,.38,26.94,steel);
    box(x,-.042,0,.193,.108,26.94,s<0?red:blue,lamp);
    for(let i=-1;i<=1;i++){
      const z=10.72*i;
      // Standing rigging connects the platform to the reinforced seams.
      const support=x+s*.235;
      box(support,.18,z,.813,1.46,1.11,steel);
      box(support,.811,z,.838,.131,1.14,ice,lamp);
      for(const d of sides){
        box(s*6.063,6,z+d*.365,eco?.091:.056,11.98,.067,paper,metal,s*.252);
        const supportZ=z+1.079*d;
        box(s*6.295,6.71,supportZ,.154,12.77,.165,steel,metal,s*.164);
        box(s*7.31,.41,supportZ,.37,1.07,.42,ink,metal,s*.164);
        box(s*7.17,1.36,supportZ,.22,.97,.22,paper,metal,s*.164);
        box(s*7.066,1.92,supportZ,.24,.14,.245,s<0?blue:red,lamp,s*.164);
        if(!eco)for(let k=0;k<4;k++){
          const y=.32+.156*k;
          box(s*(7.21-y*.16),y,supportZ,.182,.056,.21,steel,metal,s*.164);
        }
      }
    }
    // Thrust fans and banks of cabin lights.
    for(const d of sides){
      const z=7.21*d;
      box(7.23*s,.475,z,4.84,.475,2.21,steel,metal,s*.21);
      const x=9.59*s;
      belt(x,1.14,z,1.72,[
        [.862,-.564],[.94,-.574,ice,lamp],[1,-.465,steel,metal],[1,.376,paper,metal],
        [.942,.426,s===1?red:blue,metal],[.864,.427,paper,metal],[.829,.285,ink,metal],
        [.832,-.438,ink,metal],[.862,-.564,steel,metal]]);
      belt(x,1.14,z,.489,[[.034,-2.4],[.834,-1.55,steel,metal],[1,-1.03,blue,metal],
        [.81,.639,steel,metal],[.023,1.86,ink,metal]],12);
      if(!eco)for(let i=0;i<6;i++)box(9.59*s,1.14,z+.554,.106,3.04,.061,steel,metal,i*tau/12);
    }
    for(let j=-9;j<=9;j++){
      box(5.967*s,-1.527,j*1.078,.07,.329,.77,j%4?0x9fe5f6:0xffdf8b,lamp);
    }
    // Two end lifts keep out of the playable 11.66 × 21.36 m rectangle.
    const hatch=plane((x,y,h)=>[s*x,y,-s*(11.49-h)]);
    const cap=s<0?4.47:1.04;
    box(0,cap*.48,-s*12.23,6.58,cap,1.44,steel);
    hatch.plaque(0,cap*.511,0,6.43,.93*cap,.223,ink,metal,.121);
    for(const d of sides){
      hatch.panel(d*3.1,cap*.51,.248,.041,cap*.82,s===1?red:ice,lamp);
      if(s>0)continue;
      hatch.plaque(d*.839,1.45,.235,1.64,2.85,.158,0x8097ad,metal,.05);
      hatch.panel(d*.839,1.92,.403,1.52,.864,0x346387,crystal);
      hatch.panel(d*.839,1.34,.403,1.51,.08,paper,lamp);
      hatch.frame(d*.839,1.92,.416,1.52,.864,.033,ink,metal);
      hatch.panel(d*1.863,1.2,.25,.216,.44,steel,metal);
      hatch.panel(d*1.863,1.26,.265,.133,.168,ice,lamp);
    }
    hatch.panel(0,cap-.33,.252,5.8,.046,ice,lamp);
  }
}

function court(yard,wins,eco){
  const {box,plane}=yard;
  const {panel,ring,frame,strip}=plane((x,z,y)=>[x,y,z]);
  const ink2=0x172b43;
  panel(0,0,.001,14.64,26.87,0x233349,metal);
  for(const s of sides){
    panel(s*5.3,0,.004,3.89,26.88,0x536780,metal);
    panel(s*5.31,0,.007,3.41,26.79,0x3c4c61,metal);
    for(const z of [-8,-4,0,4,8]){
      panel(s*5.2,z,.008,3.52,.053,ink,metal);
      panel(s*5.2,z+.045,.009,3.52,.023,steel,metal);
    }
    for(const z of [-11.47,-5.7,5.7,11.47]){
      panel(s*5.31,z,.01,2.57,.108,paper,metal);
      for(const j of [1,2,3])panel(s*(.381*j+4.18),z+.51,.01,.355,.108,paper,metal);
    }
    for(let d=-1;d<=1;d+=2){
      for(let j=0;j<7;j++){
        const x=s*6.85,z=d*(.919+1.852*j);
        box(x,.653,z,.087,1.33,.092,steel);
        box(x,.34,z,.111,.137,.129,d===1?blue:red,lamp);
        if(eco)continue;
        strip(s*5.99,z,s*6.22,z+.182,.018,.105,goldTone,metal);
        strip(s*6.22,z+.182,s*6.45,z,.018,.105,goldTone,metal);
      }
    }
    for(const y of [.23,.61,1.31]){
      box(s*6.85,y,0,.076,.064,25.92,y===.61?ice:paper,y===.61?lamp:metal);
      for(const z of [-12.03,12.03])box(s*5.22,y,z,3.19,.084,.093,y===.61?ice:paper,y===.61?lamp:metal);
    }
    const hue=s<0?0xff6547:0x50cfff;
    panel(0,s*7.89,.01,6.42,9.91,ink2,metal);
    panel(0,s*7.07,.012,6.17,8.52,s<0?0x4c2635:0x153556,metal);
    for(let j=-2;j<=2;j++){
      for(let i=0;i<2;i++){
        const x=j*1.14,z=s*(3.28+1.58*i);
        frame(x,z,.025,.889,1.281,.041,hue,lamp);
        panel(x,z,.021,.847,1.219,ink,metal);
        panel(x,z+s*.534,.027,.69,.048,paper,lamp);
      }
    }
    for(const d of sides){
      frame(0,.01,.013,6.63,11.78,.033,hue,metal);
      strip(2.94*d,5.98*s,.4*d,8.25*s,.028,.088,hue,lamp);
      strip(.4*d,8.25*s,.4*d,9.26*s,.028,.088,paper,metal);
      frame(d*1.14,s*.93,.023,.82,1.12,.021,bronze,metal);
    }
    for(const x of [3.32,6.535]){
      strip(s*x,-11.8,s*x,11.8,.025,.043,paper,metal);
      strip(s*(x+.088),-11.8,s*(x+.088),11.8,.025,.043,ice,lamp);
    }
  }
  for(const [w,r,hue,mat] of [[.33,2.48,0x142738,metal],[.029,2.34,ice,lamp],[.033,2.08,paper,metal],
                                 [.172,.61,0x24445f,metal],[.052,.517,bronze,lamp]])
    ring(0,0,.032,r,w,hue,mat);
  for(let i=0;i<48;i++){
    const a=i*tau/48,p=2.21,r=i%4?2.283:2.33;
    strip(Math.cos(a)*p,Math.sin(a)*p,Math.cos(a)*r,Math.sin(a)*r,.038,
      i%4?.041:.114,i%4?steel:paper,i%4?metal:lamp);
  }
  // Indicator lights on both sides reflect actual victories in the ledger.
  for(const s of sides){
    const desk=plane((u,v,h)=>[s*(6.65-h),v,s*(5.159+u)]);
    desk.plaque(0,.867,0,3.86,1.44,.107,ink,metal,.055);
    for(let i=0;i<3;i++){
      desk.star((i-1)*1.15,.88,.118,.461,.089,wins>i?0xffd260:0x495567,wins>i?lamp:metal);
      desk.ring((i-1)*1.15,.88,.118,.547,.013,paper,lamp);
    }
  }
}
const goldTone=0xffd688;

export function makeFlightDeck(root,eco,wins){
  const night={value:0},spin={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{night,spin},side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 finish;
      varying vec4 pigment;
      varying vec3 n,local,world;
      uniform float spin;
      void main(){
        pigment=vec4(finish.rgb/255.,finish.a);
        local=position;
        n=mat3(modelMatrix)*normal;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec4 pigment;
      varying vec3 n,local,world;
      uniform float night;
      void main(){
        vec3 view=normalize(cameraPosition-world);
        vec3 N=normalize(n+vec3(.00001));
        N=faceforward(N,-view,N);
        float sky=clamp(N.y*.5+.5,0.,1.);
        float coat=.17*pow(1.-abs(dot(N,view)),2.);
        vec3 ambient=mix(vec3(.48,.47,.54),vec3(.18,.22,.33),night);
        vec3 key=mix(vec3(.47,.52,.57),vec3(.36,.44,.68),night)*sky;
        vec3 shade=pigment.rgb*(ambient+key)+coat*vec3(.52,.72,.92);
        if(pigment.a>4.5)shade=pigment.rgb*(.98+.23*night);
        if(local.y<.09&&local.y>-.01&&abs(local.x)<7.1){
          float tile=abs(fract(local.z*.99)-.5);
          float seam=smoothstep(.486,.499,tile);
          float edge=abs(fract(local.x*1.681)-.5);
          if(pigment.a<4.5)shade*=1.-.19*max(seam,smoothstep(.483,.499,edge));
        }
        float mist=1.-exp(-.000042*dot(cameraPosition-world,cameraPosition-world));
        gl_FragColor=vec4(mix(shade,mix(vec3(.65,.78,.92),vec3(.19,.21,.38),night),mist),1.);
      }`
  });
  const shell=shipyard(eco);
  gondola(shell,eco);
  tail(shell);
  const gondolaMesh=new T.Mesh(shell.geometry(),material);
  gondolaMesh.name='Dirigeable · nacelle et gouvernes';
  root.add(gondolaMesh);
  const rotor=new T.InstancedMesh(new T.BoxGeometry(2.81,.153,.102),
    new T.MeshStandardMaterial({color:0x45607d,roughness:.43,metalness:.376}),20);
  rotor.boundingSphere=new T.Sphere(new T.Vector3(0,1.14,0),14.7);
  rotor.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(rotor);
  const turn=new T.Object3D();
  let terrain;
  function draw(clock,nightLevel,near){
    night.value=nightLevel;
    if(near&&!terrain){
      const deck=shipyard(eco);
      court(deck,wins,eco);
      terrain=new T.Mesh(deck.geometry(),material);
      terrain.name='Dirigeable · piste';
      root.add(terrain);
    }
    if(terrain)terrain.visible=near;
    rotor.visible=near||!eco;
    if(!rotor.visible)return;
    let i=0;
    for(const s of sides)for(const d of sides){
      turn.position.set(s*9.59,1.14,d*7.21);
      for(let j=0;j<5;j++){
        turn.rotation.z=clock*6.15*d*s+j*Math.PI/5;
        turn.updateMatrix();
        rotor.setMatrixAt(i++,turn.matrix);
      }
    }
    rotor.instanceMatrix.needsUpdate=true;
  }
  return draw;
}
