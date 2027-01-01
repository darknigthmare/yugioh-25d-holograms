import * as T from 'three';
import { clockScreen } from '../content/StarClockSquare.js';
import { workshop } from './StarRelief.js';
import { beam } from './StarCityPromenades.js';
import { grandstand } from './TravellerSeats.js';
import { roomClip } from './StarRoomClip.js';

const sides=[-1,1],half=Math.PI*.5;
const oak=0x5c372c,chestnut=0x894834,brick=0x9b3836,clay=0x794342,cacao=0x362a33;
const cream=0xf5dfb8,chalk=0xd6c6ad,steel=0x546479,brass=0xcd9253,chrome=0xc2ced0;
const black=0x192331,plum=0x692844,lamp=0xffdc9e;
const z=clockScreen.z,front=74.849,halfWidth=5.025;
const espresso=z-3.032;

// The opening grows before either shoulder reaches the door leaves.
// It also works in reverse on a guided walk or with motion disabled.
export function cafeOpening(spot){
  const u=Math.abs(spot.x-front),v=Math.abs(spot.z-z);
  return (1-T.MathUtils.smoothstep(u,1.091,2.371))*(1-T.MathUtils.smoothstep(v,1.683,3.126));
}

// A short far plane is valid only when the camera is inside a fully
// opaque room and its entire viewing pyramid points away from the glass.
// Check the four extreme rays, then reject even a sliver of the projecting
// window frame. Reserve a margin for the near plane and the lintel.
export function cafeClip(eco){
  if(!eco)return ()=>{};
  const axis=new T.Vector3();
  const aperture=new T.Box3(new T.Vector3(front-.237,-.174,z-5.176),new T.Vector3(front+.298,3.54,z+5.176));
  return roomClip(aperture,({position:p},view)=>
    view==='walk'&&p.x>=69.56&&p.x<=front-.334&&p.y>=.34&&p.y<=2.917&&
      Math.abs(p.z-z)<=4.431,camera=>{
    for(const s of sides)for(const d of sides){
      axis.set(s,d,.5).unproject(camera).sub(camera.position);
      if(axis.x>=-.001)return;
    }
    return 13.7;
  });
}

function shutters(scene){
  const work=workshop(true);
  for(const s of sides){
    const attach=work.plane((u,y,d)=>[front+d,y,z+u*s]);
    // The direction of each leaf is encoded in the final paint byte.
    const code=s<0?0:4;
    attach.panel(.762,1.31,0,1.467,2.559,0x68b4c9,code+1);
    attach.frame(.762,1.31,.003,1.524,2.621,.072,cacao,code);
    attach.frame(.762,1.31,.009,1.423,2.508,.022,brass,code);
    attach.panel(.762,.172,.009,1.475,.239,oak,code);
    for(const dy of [-1,1])attach.panel(.762,1.232+.066*dy,.021,1.429,.043,cream,code+2);
    attach.cut(.762,1.231,.025,.293,.293,.031,cream,code+2);
    attach.cut(.762,1.231,.062,.197,.197,.018,oak,code);
    attach.panel(.134,.992,.073,.042,.583,brass,code);
  }
  // The wisps share the glass batch. They rise from the portafilters
  // and the two cups, away from the door and the player's route.
  const bar=work.plane((u,y,d)=>[70.311+d,y,z+u]);
  const table=work.plane((u,y,d)=>[u,y,z+d]);
  for(const s of sides){
    bar.panel(espresso-z+s*.23,1.636,.03,.182,.578,0xfffffb,8);
    table.panel(72.339-s*.794,1.021,s*3.59,.208,.429,0xfff8ee,8);
  }
  const uniforms={amount:{value:0},night:{value:0},time:{value:0}};
  const material=new T.ShaderMaterial({toneMapped:false,transparent:true,side:T.DoubleSide,
    forceSinglePass:true,depthWrite:false,uniforms,
    vertexShader:`
      uniform float amount,night;
      attribute vec4 finish;
      varying vec4 pigment;
      varying vec2 plume;
      varying float seed;
      void main(){
        vec3 p=position;
        plume=vec2(0.);
        seed=0.;
        if(finish.a>=8.){
          if(p.x<71.){
            seed=step(${espresso},p.z);
            plume=vec2((p.z-${espresso}-(seed-.5)*.46)/.091,(p.y-1.347)/.578);
          }else{
            seed=step(${z},p.z);
            plume=vec2((p.x-72.339+(seed-.5)*1.588)/.104,(p.y-.8065)/.429);
          }
          seed+=p.z*.11;
          pigment=vec4(finish.rgb/255.,1.-smoothstep(4.,8.,length(cameraPosition-p)));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          return;
        }
        p.z+=amount*(finish.a>=4.?1.578:-1.578);
        vec3 c=finish.rgb/255.;
        float type=mod(finish.a,4.);
        float a=type==1.?.171:type==2.?.67:1.;
        pigment=vec4(c*(1.-.219*night),a);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      uniform float time;
      varying vec4 pigment;
      varying vec2 plume;
      varying float seed;
      void main(){
        vec4 c=pigment;
        if(seed>0.){
          float p=plume.y;
          float phase=seed+time*2.7;
          float q=plume.x-.23*sin(p*6.-phase)-.091*sin(p*13.-phase*1.72);
          float veil=exp(-(q*q)/(.034+p*.16));
          c.a*=veil*(.18+.061*sin(phase*1.56-9.*p))*smoothstep(.0,.21,p)*(1.-smoothstep(.32,1.,p));
        }
        gl_FragColor=c;
      }
    `
  });
  const door=new T.Mesh(work.geometry(),material);
  door.geometry.boundingSphere.radius+=1.579;
  door.name='Café de l’Horloge · portes coulissantes';
  door.renderOrder=4;
  scene.add(door);
  return (p,range,night,t)=>{
    door.visible=range<48;
    uniforms.amount.value=cafeOpening(p);
    uniforms.night.value=night;
    uniforms.time.value=t;
  };
}

function cup(add,x,y,z,color=cream){
  add('coin',x,y+.008,z,.088,.014,.088,cream);
  add('coin',x,y+.059,z,.051,.089,.051,color);
  add('coin',x,y+.103,z,.044,.005,.044,oak);
  add('box',x,y+.061,z+.061,.012,.014,.031,color);
  add('box',x,y+.075,z+.077,.012,.043,.013,color);
  add('box',x,y+.089,z+.061,.012,.013,.031,color);
}

function counter(add,panel,eco){
  function box(...args){add('box',...args);}
  const wall=69.047;
  box(70.087,.456,z,1.008,.972,7.166,oak);
  box(70.241,.961,z,.927,.117,7.417,chestnut);
  box(70.257,1.031,z,.958,.033,7.423,brass);
  box(70.257,1.057,z,.957,.043,7.417,oak);
  box(70.618,.146,z,.073,.113,7.183,cacao);
  for(let i=-4;i<=4;i++){
    box(70.611,.535,z+.77*i,.05,.548,.68,chestnut);
    if(!eco)box(70.642,.532,z+.77*i,.041,.448,.583,oak);
  }
  box(wall,1.929,z,.141,2.334,7.385,cacao);
  // A wood veneer CRT with a tuning knob, speaker slots, VHF aerial
  // and a local tally of the cards and rounds that the player has won.
  box(70.046,1.827,z,.741,1.421,1.927,oak);
  box(70.375,1.829,z,.111,1.35,1.849,0x98603f);
  box(70.445,1.84,z-.048,.074,1.21,1.423,cacao);
  box(70.477,1.842,z-.048,.04,1.123,1.291,black);
  panel('tv',clockScreen.x,1.842,z-.048,1.224,1.064,half);
  for(const s of sides){
    const u=z+s*.792;
    box(70.116,1.105,u,.57,.146,.11,black);
    box(70.439,1.83,u,.027,1.208,.182,cacao);
    beam(add,[69.925,2.534,z],[69.701,2.957,z+.526*s],.012,steel);
    add('rock',69.701,2.957,z+.526*s,.027,.027,.027,black);
  }
  for(const y of [2.26,2.059]){
    add('coin',70.463,y,z+.791,.081,.075,.081,brass,half,false,half);
    add('coin',70.51,y,z+.791,.069,.032,.069,cacao,half,false,half);
    box(70.529,y,z+.791,.018,.099,.016,cream);
  }
  for(let i=0;i<8;i++)box(70.464,1.328+.072*i,z+.791,.023,.024,.151,steel);
  add('rock',70.477,1.938,z+.791,.024,.026,.026,0x90ffd2,0,true);

  for(const d of sides){
    const a=z+2.301*d;
    box(wall+.192,2.979,a,.39,.066,2.355,brass);
    box(wall+.28,2.921,a,.173,.086,2.23,lamp,0,true);
    for(const j of [0,1,2]){
      const y=1.432+.469*j;
      box(wall+.172,y,a,.498,.054,2.331,oak);
      box(wall+.419,y,a,.036,.049,2.331,brass);
      for(let i=-3;i<=3;i+=eco?2:1){
        const u=a+i*.286,size=.219+.071*((i+3*j+3)%3);
        const hue=[0x4c805c,0x9b4e24,0x5478a1,0xc58b49][(i+j+3)%4];
        if(j===0){
          add('coin',wall+.222,y+.093,u,.083,.131,.083,cream);
          box(wall+.22,y+.097,u-.097,.041,.087,.089,cream);
        }else{
          add('coin',wall+.222,y+size*.5+.026,u,.085,size,.085,hue);
          add('coin',wall+.222,y+size+.049,u,.048,.077,.048,cacao);
          if(!eco)add('coin',wall+.222,y+size*.426+.026,u,.087,size*.31,.087,cream);
        }
      }
    }
    if(d<0){
      const zz=espresso;
      // Espresso group and drip tray.
      box(70.057,1.124,zz,.616,.098,.951,steel);
      box(70.115,1.178,zz,.533,.034,.858,black);
      for(let j=-5;j<=5;j++)box(70.182,1.199,zz+j*.073,.392,.018,.021,chrome);
      box(70.018,1.581,zz,.56,.21,.938,0xc6ceca);
      box(70.293,1.572,zz,.039,.127,.883,black);
      box(70.291,1.644,zz,.042,.022,.921,brass);
      box(70.024,1.718,zz,.453,.078,.876,steel);
      box(69.898,1.409,zz,.22,.443,.89,cacao);
      for(const s of sides){
        const v=zz+.23*s;
        box(69.993,1.43,zz+s*.45,.463,.511,.047,steel);
        add('coin',70.194,1.446,v,.077,.068,.077,chrome);
        add('coin',70.194,1.414,v,.064,.033,.064,black);
        add('coin',70.194,1.376,v,.016,.041,.016,brass);
        box(70.319,1.431,v,.245,.031,.032,oak);
        add('orb',70.31,1.572,v,.016,.023,.023,0x9befb0,0,true);
        for(const k of sides)box(70.321,1.577,v+k*.071,.011,.036,.058,steel);
        cup(add,70.218,1.204,v);
        if(!eco)cup(add,70.06,1.761,v,brick);
      }
      cup(add,70.469,1.079,a-.025,brick);
      cup(add,70.395,1.079,a+.248);
    }else{
      box(70.235,1.535,a+.636,.165,.922,.753,cacao);
      panel('menu',70.337,1.536,a+.636,.692,.868,half);
      for(let i=0;i<4;i++)cup(add,70.449,1.079,a+.064-i*.251,i===1?brick:cream);
    }
    const xx=71.178;
    box(xx,2.799,a,.143,.413,2.252,oak);
    for(const s of sides)box(xx,3.126,a+.881*s,.029,.365,.035,brass);
    panel(d<0?'cafe':'ledger',xx+.076,2.802,a,2.124,.37,half);
  }
}

function seating(add,panel,eco){
  function box(...args){add('box',...args);}
  for(const s of sides){
    const end=z+s*4.461;
    box(72.32,.156,end-.145*s,3.172,.319,.593,oak);
    box(72.32,.284,end-.202*s,3.171,.051,.537,brass);
    box(72.32,.363,end-.217*s,3.182,.126,.539,plum);
    box(72.32,.853,end+.14*s,3.182,.929,.221,plum);
    box(72.32,1.356,end+.14*s,3.211,.077,.236,chestnut);
    for(let i=0;i<10;i++)box(70.94+.306*i,.852,end+.022*s,.019,.851,.036,brick);
    for(const d of sides){
      const x=72.34+d*.794,u=end-.771*s;
      add('coin',x,.03,u,.226,.059,.226,cacao);
      add('column',x,.362,u,.047,.697,.047,brass);
      add('coin',x,.674,u,.378,.051,.378,chestnut);
      add('coin',x,.704,u,.373,.017,.373,brass);
      add('coin',x,.719,u,.372,.016,.372,oak);
      cup(add,x,.727,u-.1*s);
      add('column',x,2.908,u,.021,.752,.021,cacao);
      add('orb',x,2.484,u,.118,.133,.118,lamp,0,true);
      add('cone',x,2.606,u,.242,.261,.242,brick);
      if(!eco)for(let k=-1;k<=1;k++)add('rock',x+.137*d,.746,u+.038*k,.062,.029,.021,brass);
    }
    const sign=end+.386*s;
    box(72.429,2.195,sign,1.884,.939,.157,oak);
    panel(s<0?'ticket':'cafe',72.429,2.195,sign-.09*s,1.781,.412,s<0?0:Math.PI);
  }
}

export function clockCafe({scene,add,eco,panel,pane,garden}){
  const box=(...args)=>add('box',...args);
  box(71.982,-.884,z,6.235,1.69,10.223,steel);
  add('tile',71.476,-.048,z,5.201,.09,10.158,oak);
  box(68.97,1.612,z,.206,3.28,10.071,clay);
  box(71.992,3.448,z,6.352,.301,10.188,chestnut);
  box(71.992,3.28,z,6.206,.056,10.091,cream);
  for(let i=0;i<8;i++){
    const u=z+(i-3.5)*1.352;
    box(72.007,3.216,u,6.123,.173,.116,oak);
    if(i%2===0)box(72.55,3.204,u+.568,.924,.094,.323,lamp,0,true);
  }
  for(const s of sides){
    box(71.969,1.613,z+s*halfWidth,6.327,3.427,.16,clay);
    const u=z+s*3.271;
    box(front,.463,u,.214,1.03,3.442,oak);
    box(front,2.983,u,.224,.848,3.527,chestnut);
    const p=(a,h)=>[front,h,u+a];
    pane(p(-1.591,.947),p(1.591,.947),p(-1.591,2.637),p(1.591,2.637),0xffc694);
    for(let i=-2;i<=2;i++){
      box(front,1.478,u+i*.813,.254,2.644,.067,oak);
      box(front+.125,1.596,u+i*.813,.037,1.351,.026,brass);
    }
    box(front,2.265,u,.166,.076,3.3,oak);
    box(front,.943,u,.414,.167,3.436,oak);
    box(front+.111,.361,u,.291,.312,3.266,brick);
    box(front+.111,.558,u,.29,.094,3.294,brass);
    for(let i=-2;i<=2;i++){
      garden.crown(front+.204,.681,u+i*.63,.212,.213,i%2?'rose':'jade');
      garden.border(front+.216,.721,u+.639*i,.287,.551,7,0x63ac62,0);
    }
    box(front,1.617,z+s*1.564,.243,3.281,.145,cacao);
    box(front+.151,1.616,z+s*1.564,.096,2.982,.076,brass);
    box(front,1.551,z+s*4.971,.631,3.19,.321,oak);
  }
  box(front,2.953,z,.361,.691,3.18,oak);
  box(front,.026,z,.213,.023,3.172,brass);
  box(front+.068,2.661,z,.173,.21,3.19,brass);
  box(front+.175,2.673,z,.088,.145,.349,black);
  add('rock',front+.237,2.67,z,.031,.033,.036,0xb7ffdf,0,true);
  panel('coffee',front+.21,3.048,z,.502,.522,half);
  counter(add,panel,eco);
  seating(add,panel,eco);

  // The coffee house has a low arcade, an illuminated enamel sign and
  // a narrow upstairs waiting room with blinds and a seaside balcony.
  box(71.872,5.14,z,6.124,3.466,10.121,clay);
  box(72.164,3.58,z,6.612,.289,10.651,cacao);
  box(72.258,3.713,z,6.757,.104,10.672,brass);
  box(72.022,6.918,z,6.65,.301,10.657,oak);
  box(72.022,7.133,z,6.593,.141,10.646,chalk);
  box(72.132,7.324,z,6.021,.326,10.08,clay);
  for(const s of sides){
    for(let k=-1;k<=1;k++){
      const u=z+k*2.636;
      box(72.003+s*3.11,5.534,u,.19,1.988,2.318,cacao);
      for(const d of sides)panel(k===s?'shutters':'blinds',72.003+s*3.211,5.526,u+d*.523,1.01,1.766,half*s);
      box(72.003+s*3.221,5.539,u,.085,1.79,.069,oak);
      box(72.003+s*3.171,4.573,u,.308,.181,2.45,chalk);
    }
    box(front+.44,4.662,z+s*4.531,.141,2.096,.274,oak);
    box(front+.67,5.794,z+s*4.52,1.656,.124,.166,brass);
    box(front+.669,4.658,z+s*4.523,1.621,.119,.146,brass);
    box(front+1.228,5.225,z+s*4.526,.112,1.067,1.056,cacao);
    panel('coffee',front+1.294,5.229,z+s*4.526,.997,.988,half);
    box(front+.151,1.166,z+s*5.096,.211,2.243,.141,oak);
    box(front+.414,5.357,z+s*4.386,.153,2.993,.571,oak);
    panel('java',front+.512,5.37,z+s*4.386,.51,2.147,half);
    add('column',front+.132,1.585,z+s*1.822,.041,2.887,.041,brass);
    add('orb',front+.134,2.152,z+s*1.824,.158,.347,.158,lamp,0,true);
  }
  for(let i=-8;i<=8;i++){
    const u=z+.606*i;
    const hue=i%2?brick:cream;
    box(front+.81,3.504,u,.613,.086,1.933,hue,half,false,.327);
    box(front+1.702,3.064,u,.093,.316,.617,hue);
  }
  box(front+1.728,2.94,z,.086,.064,10.333,cacao);
  box(front+.712,4.154,z,.194,.812,6.734,cacao);
  panel('cafe',front+.819,4.154,z,6.551,.799,half);
  for(const s of sides)box(front+.38,4.119,z+s*2.661,.887,.148,.127,oak);
  box(71.953,7.841,z-.217,2.441,.818,3.842,steel);
  for(const s of sides){
    const x=71.953+s*.726;
    add('coin',x,8.287,z,.432,.161,.432,black);
    add('coin',x,8.397,z,.377,.071,.377,steel);
  }
  const doors=shutters(scene),room=new T.Group();
  room.name='Café de l’Horloge · banquettes';
  scene.add(room);
  const customers=grandstand(room,[
    {x:71.571,y:.426,z:z+4.296,angle:Math.PI+.226,shirt:0x186c71,size:1.021,style:1},
    {x:73.021,y:.426,z:z-4.296,angle:-.232,shirt:0x3c517a,size:1.024,style:1}
  ],eco);
  return (p,range,night,t)=>{
    doors(p,range,night,t);
    room.visible=Math.hypot(p.x-72,p.z-z)<(eco?12:19);
    if(room.visible)customers(t);
  };
}
