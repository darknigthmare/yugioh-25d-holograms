import * as T from 'three';
import { grain } from './StarValleyMaterial.js';
import { workshop,profile,stone,metal,crystal,lamp } from './StarRelief.js';
import { valleys } from '../content/StarValley.js';

// X is relative to each field centre, Z stays in harbour space. Yami,
// Umi and the quarry all meet the same six metre wide stone causeway.
const sides=[-1,1],tau=2*Math.PI;
const brass=0xcb8841,gold=0xffd787,ivory=0xffefbf,bronze=0x9c5330,ink=0x192036;
const slate=0x383351,violet=0xc795ff,wine=0x793466,blue=0x1a5877,teal=0x318e90;
const foam=0xc5fffa,aqua=0x51eff4,pink=0xf0736c,ochre=0xc7733c,sand=0xefbc7c;
const rockFace=3,channel=4,signal=6,rotor=7,waterfall=8,pearl=9,flagstone=10;
const eclipse=[0,10.4,.136],tideWheel=[8.719,3.941,.419],pulley=[0,10.945,-.255];
const yami={stone:slate,light:violet,edge:wine,base:0x15162b,paving:0x594f74,patch:0x684e78};
const umi={stone:blue,light:aqua,edge:teal,base:0x103550,paving:0x608e90,patch:0x487081};
const waste={stone:0x834333,light:gold,edge:ochre,base:0x4b3034,paving:0xc4916c,patch:0xab7752};

// From the monorail the bronze understructure would otherwise reflect
// the sky like a mirror when the individual flagstones are culled.
function causeway({work,palette:p,add}){
  const floor=work.plane((x,z,y)=>[x,y,z]);
  add('box',0,-.87,-61.5,25.2,1.7,29.2,p.base);
  floor.panel(0,-61.5,-.009,25.2,29.2,p===umi?teal:p.stone,p===umi?channel:flagstone);
  floor.panel(0,-61.5,-.006,5.83,29.12,p.patch,flagstone);
  floor.panel(0,-60,-.003,25.16,5.85,p.paving,flagstone);
  for(const s of sides){
    floor.panel(2.94*s,-61.5,-.002,.145,29.15,brass,metal);
    floor.panel(0,-60+2.94*s,-.001,25.17,.145,brass,metal);
  }
}

function terrain({work,eco,palette:p,place,random}){
  const floor=work.plane((x,z,y)=>[x,y,z]);
  // Squared flagstones and brass drains align at both ends of each path.
  for(let i=0;i<13;i++)for(let j=0;j<15;j++){
    const x=(i-6)*1.937,z=-61.5+(j-7)*1.945;
    const colour=random();
    const path=Math.abs(x)<2.9||(-63<z&&z< -57);
    if(!path&&p===umi){
      floor.panel(x,z,.002,1.929,1.937,teal,channel);
    }else{
      const stain=path?(colour<.38?p.patch:p.paving):
        colour<.136?p.edge:colour<.47?p.patch:p.stone;
      floor.panel(x,z,.004,1.917,1.925,stain,flagstone);
    }
    if(!path&&p===waste){
      const q=colour>.53?1:-1;
      const crack=[[x-.93,z-.83*q],[x-.63+random()*.51,z-.24*q],[x+.34,z-.22],[x+.96,z+.91*q]];
      for(let k=1;k<4;k++){
        const [u,v]=crack[k-1],[a,b]=crack[k];
        floor.strip(u,v,a,b,.008,.015+random()*.034,p.base,stone);
      }
    }
    if(!path&&p===yami){
      if(!eco)for(const s of sides)for(const d of sides){
        const tx=x+.896*s,tz=z+.896*d;
        floor.strip(tx-.219*s,tz,tx,tz-.219*d,.009,.071,brass);
      }
      if(i%2&&j%2)floor.star(x,z,.014,.383,.012,wine);
    }
  }
  for(const s of sides){
    floor.panel(11.98*s,-61.5,.009,.32,29.1,p.base);
    floor.panel(11.98*s,-61.5,.012,.06,29.1,brass,metal);
    for(const z of [-75.67,-47.33]){
      floor.panel(0,z,.009,25.2,.23,p.edge);
      floor.panel(0,z,.013,25.2,.063,brass,metal);
    }
    for(const x of [2.83,3.027]){
      floor.panel(s*x,-61.5,.014,x>3?.074:.036,29.2,brass,metal);
      floor.panel(0,-60+s*x,.016,25.2,x>3?.074:.036,brass,metal);
    }
    for(let i=0;i<9;i++){
      floor.cut(s*2.92,-73.8+i*3.1,.019,.289,.57,.018,p.light,lamp);
      floor.cut((i-4)*2.92,-60+s*2.93,.019,.42,.27,.018,gold);
    }
    if(!eco)for(let i=0;i<6;i++)for(const d of sides){
      const u=s*(3.74+1.399*i);
      floor.star(u,-60+2.42*d,.026,.173,.018,gold);
    }
  }
  // The lit stones leave room for the animated guide arrows when the
  // player walks north from the crossroads.
  for(let i=0;i<6;i++){
    const z=-61.27-i*1.185;
    for(const s of sides){
      floor.cut(1.462*s,z,.018,.247,.578,.021,p.light,signal);
      floor.strip(1.462*s,z-.347,1.462*s,z-.836,.019,.036,brass);
    }
  }
  floor.ring(0,-60,.021,1.121,.064,brass);
  for(let i=0;i<8;i++){
    const a=i*tau/8,c=Math.cos(a),s=Math.sin(a);
    const r=i===4?1.67:i%2?.743:1.276;
    for(const d of sides){
      floor.face([0,.066,-60],[s*.392+c*d*.214,.029,-60+c*.392-s*d*.214],
        [s*r,.035,-60+c*r],null,i===4?p.light:d<0?brass:ivory,i===4?signal:metal);
    }
  }
  const z=place.z;
  floor.ring(0,z,.018,2.978,2.978,p.base);
  floor.ring(0,z,.024,2.941,.178,brass,metal,.014);
  floor.ring(0,z,.026,2.636,.067,p.light,lamp);
  floor.ring(0,z,.028,2.482,2.482,p.stone,stone);
  floor.ring(0,z,.031,1.777,1.777,p.base,stone);
  floor.ring(0,z,.046,1.723,.054,p.light,signal);
  for(let i=0;i<24;i++){
    const a=tau*i/24,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[s*u+c*v,.047,z+c*u-s*v];
    if(i%4===0)floor.star(2.205*s,z+2.205*c,.046,.289,.022,ivory,signal);
    else floor.face(at(2.06,0),at(2.19,.084),at(2.35,0),at(2.19,-.084),gold,metal);
    if(!eco)floor.strip(s*2.74,z+c*2.74,s*2.94,z+c*2.94,.04,.063,ink,stone);
  }
  floor.star(0,z,.05,1.56,.013,gold,metal);
  floor.star(0,z,.066,1.167,.009,p.light,signal);
}

// The arch is a lintel above the path, with no supports on its six
// metres of clear width. The name faces south, backlit from both ends.
function lintel({w,work,add,place,addLabel,palette:p,near}){
  for(const s of sides){
    const x=4.64*s;
    add('box',x,2.31,-79.75,2.29,7.88,2.37,p.stone);
    for(const [h,width] of [[.17,2.88],[.63,2.68],[4.54,2.601],[5.16,2.84],[6.903,2.9]]){
      add('box',x,h,-79.75,width,.378,width,p.edge);
      add('box',x,h+.183,-79.75,width+.047,.099,width+.047,brass);
    }
    w.plaque(x,2.61,-78.557,1.88,3.63,.179,p.base,stone,.113);
    w.frame(x,2.61,-78.35,1.548,3.145,.046,brass);
    w.cut(x,2.61,-78.329,.889,2.745,.314,p.light,signal);
    // Both rear buttresses and the inside wall are visible from the aqueduct.
    const rear=work.plane((u,y,z)=>[x+u,y,-80.946-z]);
    const returnWall=work.plane((u,y,z)=>[x-s*(1.151+z),y,-79.75+u*s]);
    near.push(()=>{
      for(const panel of [rear,returnWall]){
        panel.panel(0,2.652,.012,1.58,3.349,p.base);
        panel.frame(0,2.652,.021,1.616,3.267,.067,brass);
        panel.panel(0,2.652,.032,.069,2.986,brass);
        panel.cut(0,2.652,.036,.741,1.671,.16,p.light,signal);
        for(const h of [1.357,3.944])panel.star(0,h,.046,.202,.036,gold);
      }
    });
    for(const y of [1.01,4.22])w.star(x,y,-78.337,.241,.124,gold);
    w.plaque(x,6.042,-78.442,1.007,1.564,.14,brass,metal,.132);
  }
  add('box',0,6.042,-79.668,11.917,1.615,2.45,p.base);
  for(const s of sides){
    add('box',0,6.042+s*.79,-79.668,12.137,.14,2.68,brass);
    add('box',0,6.042+s*.937,-79.668,12.319,.187,2.74,p.stone);
    w.cut(s*3.67,6.042,-78.415,.602,.866,.167,gold);
  }
  const title=place.title.toUpperCase();
  const width=title.length>5?6.48:3.85;
  w.frame(0,6.042,-78.414,width+.19,1.385,.057,brass);
  addLabel(0,6.042,-78.386,width,1.242,title,p.light);
  addLabel(0,6.042,-80.944,width,1.242,title,p.light,Math.PI);
  for(const s of sides){
    for(let i=0;i<5;i++){
      const x=s*(.603+i*1.196);
      w.cut(x,5.245,-78.298,.162,.133,.071,ivory);
      w.cut(x,6.832,-78.298,.162,.133,.071,ivory);
    }
    add('box',0,5.151,-79.684+s*.785,7.166,.101,.078,p.light,0,true);
  }
}

// Faceted spires frame the bronze tracery of an eclipsed rose window.
function crypt({w,work,add,eco,random,near}){
  function tower(x,z,h,r){
    const rings=[[-1.71,1.13],[.38,1.13,ink],[.7,1.08,brass,metal],[1,.887,slate],
      [h*.53,.82,slate],[h*.56,.886,wine],[h*.593,.94,brass,metal],[h*.63,.86,ink],
      [h*.68,.73,slate],[h*.85,.633,slate],[h*.87,.704,gold,metal],[h,.044,ink],
      [h+.22,0,violet,lamp]];
    profile(w,rings.map(([y,k,c,m])=>[y,x,z,r*k,r*k,c,m]),8);
    add('rock',x,h+.183,z,.169,.418,.169,violet,0,true);
    if(h<8)return;
    for(let i=0;i<8;i++){
      const a=i*tau/8,s=Math.sin(a),c=Math.cos(a);
      const rib=work.plane((u,y,d)=>[x+c*u+s*d*r,y,z-s*u+c*d*r]);
      rib.cut(0,h*.768,.681,r*.324,h*.17,.095,0xdd75cb,lamp);
      near.push(()=>{
        rib.panel(0,h*.314,.853,r*.463,h*.378,ink);
        rib.cut(0,h*.314,.861,r*.319,h*.31,.127,violet,crystal);
        if(eco)return;
        const k=r*.225;
        rib.frame(0,h*.313,.861,k*2,h*.368,.038,brass);
        rib.cut(0,h*.311,.985,k*.63,h*.144,.042,ivory);
        rib.panel(0,h*.768,.791,.031,h*.173,gold);
      });
    }
  }
  for(const s of sides){
    tower(9.116*s,-81.084,15.87,2.678);
    tower(13.655*s,-82.964,11.419,1.964);
    tower(4.576*s,-79.927,12.33,1.27);
    for(const z of [-71.28,-52.41])tower(14.54*s,z,z< -60?10.51:6.514,1.613);
    for(let i=0;i<6;i++){
      const x=s*(4.59+i*1.635),y=4.81+random()*5;
      add('rock',x,.23,-85.486,1.36,y,2.211,i%2?ink:slate);
      add('rock',x,y*.68,-85.41,.84,y*.66,.82,i%2?0x824197:0x57206c);
    }
    // A fan of glass blades frames the entrance to the tomb.
    for(let i=0;i<5;i++){
      const x=(6.493+.918*i)*s;
      const base=-77.148-.345*i,h=1.752+Math.sin(i*.68)*2.66;
      profile(w,[[-.9,x,base,.636,.758],[h*.566,x+.19*s,base,.406,.442,wine],
        [h,x+.396*s,base,0,0,i%2?violet:0x7051be,crystal]],6);
    }
  }
  // A rose window eclipses the sky. The radial bronze tracery moves
  // independently of the dark central disk.
  const y=eclipse[1],z=-79.475;
  w.ring(0,y,z,3.791,3.791,ink,stone);
  w.ring(0,y,z+.01,3.832,.26,wine,stone,.27);
  w.ring(0,y,z-.379,3.79,.019,slate,stone,.447);
  w.ring(0,y,z-.369,3.787,3.787,wine,stone);
  w.ring(0,y,z-.387,3.425,.071,gold);
  w.star(0,y,z-.406,2.844,-.314,violet,signal);
  w.ring(0,y,z+.07,3.571,.163,gold,metal,.19);
  w.ring(0,y,z+.064,3.38,.053,violet,lamp);
  w.ring(0,y,z+.106,2.738,2.738,0x52227e,crystal);
  w.ring(0,y,z+.136,1.94,1.94,violet,lamp);
  w.ring(.033,y+.09,z+.173,1.83,1.83,0x110e2a,stone);
  w.ring(0,y,z+.205,1.171,.04,brass);
  w.star(0,y,z+.229,.989,.288,violet,signal);
  for(let i=0;i<16;i++){
    const a=i*tau/16,s=Math.sin(a),c=Math.cos(a);
    w.strip(2.253*s,y+2.253*c,2.995*s,y+2.995*c,z+.218,.097,brass,rotor);
    w.star(3.091*s,y+3.091*c,z+.252,i%2?.162:.31,.127,gold,rotor);
    if(!eco)w.cut(2.247*s,y+2.247*c,z+.221,.181,.252,.069,ivory,rotor);
  }
}

function locks({w,add,eco}){
  for(const s of sides){
    const x=tideWheel[0]*s;
    // Two spillways are open in the front wall of a high cistern.
    add('box',x,3.257,-82.664,6.724,9.12,6.902,blue);
    add('box',x,7.598,-82.61,7.12,.54,7.33,teal);
    add('box',x,7.9,-82.61,7.26,.141,7.397,gold);
    for(let j=0;j<4;j++){
      const y=1.47+j*1.668;
      add('box',x,y,-85.963,6.843,.163,.462,teal);
      add('box',x,y+.069,-86.211,6.927,.056,.053,brass);
    }
    for(const d of sides){
      const u=x+d*1.63;
      add('column',u,2.826,-86.561,.37,8.641,.37,bronze);
      for(const y of [.779,2.041,4.876,7.073])
        add('column',u,y,-86.561,.436,.152,.436,brass);
    }
    for(const d of sides){
      const u=x+2.931*d;
      const h=10.832+s*d*1.72;
      profile(w,[[-1.88,u,-79.64,1.235,1.235],[.381,u,-79.64,1.267,1.267,teal],
        [.554,u,-79.64,1.153,1.153,brass,metal],[7.756,u,-79.64,.902,.902,blue],
        [7.95,u,-79.64,1.075,1.075,gold,metal],[8.729,u,-79.64,1.181,1.181,teal],
        [8.892,u,-79.64,1.18,1.18,brass,metal],
        [h,u,-79.64,0,0,foam,crystal]],eco?8:12);
      add('rock',u,h,-79.64,.379,.549,.379,aqua,0,true);
      w.strip(u,1.02,u,7.511,-78.548,.085,brass);
      w.cut(u,4.745,-78.473,.575,3.668,.226,foam,crystal);
      w.star(u,7.798,-78.408,.42,.202,ivory);
    }
    const ribbons=eco?7:13;
    for(let i=0;i<ribbons;i++){
      const left=x-1.947+3.89*i/ribbons;
      const col=[0x3e96bf,0x6cc9ce,0x4ab4d1,0x79d9be][i%4];
      const at=(u,j)=>[left+u*(3.894/ribbons),7.968-(j*j)*.251,-78.987+.308*j+.063*Math.sin((i+u)*1.31)];
      for(let j=0;j<6;j++)w.face(at(0,j),at(1,j),at(1,j+1),at(0,j+1),col,waterfall);
    }
    for(let j=0;j<11;j++){
      add('rock',x+(j-5)*.417,-.16,-76.496,.358,j%2?.59:.491,.375,j%3?foam:aqua);
    }
    // A bronze tide wheel and its paddles turn with the sluice.
    const z=-76.946,y=tideWheel[1];
    w.ring(x,y,z-.187,2.752,.024,bronze,metal,.304);
    w.ring(x,y,z,2.749,.264,bronze,stone,.213);
    w.ring(x,y,z+.215,2.698,.091,gold);
    w.ring(x,y,z+.22,2.478,.041,ivory,lamp);
    w.ring(x,y,z+.257,.679,.679,blue,stone,.31);
    w.ring(x,y,z+.369,.622,.154,brass,metal,.229);
    w.star(x,y,z+.561,.475,.178,aqua,signal);
    for(let i=0;i<12;i++){
      const a=i*tau/12,c=Math.cos(a),q=Math.sin(a);
      w.strip(x+q*.478,y+c*.478,x+q*2.519,y+c*2.519,z+.17,.164,brass,rotor);
      w.strip(x+q*2.616,y+c*2.616,x+q*2.931,y+c*2.931,z+.248,.563,teal,rotor);
      w.cut(x+q*2.616,y+c*2.616,z+.269,.205,.211,.085,ivory,rotor);
    }
  }
  // Large ridged fan, assembled from concave flutes about a pearl.
  for(let i=-6;i<=6;i++){
    const at=(u,r,v)=>[Math.sin(u*.205)*r,7.012+Math.cos(u*.205)*r,-79.625+v];
    const radius=4.293+1.317*Math.cos(i*.32);
    for(const s of sides){
      const a=at(i,1,.46),b=at(i+.49*s,1,.583),c=at(i+.49*s,radius*.936,.091),d=at(i,radius,.422);
      w.face(a,b,c,d,s>0?0x45b4b1:0x9fe5c4,crystal);
      w.face(c,d,at(i,radius-.312,.518),at(i+.49*s,radius*.936-.31,.158),gold,metal);
    }
  }
  w.ring(0,8.561,-78.839,1.51,.188,brass,metal,.266);
  w.ring(0,8.561,-78.726,1.342,1.342,aqua,signal,.664);
  w.ring(0,8.561,-78.256,1.059,1.059,foam,pearl,.471);
  for(const s of sides)for(let i=0;i<6;i++){
    const a=1.386-.263*i;
    const x=s*1.421*Math.sin(a),y=8.561+1.423*Math.cos(a);
    add('rock',x,y,-78.457,.114,.117,.117,i%2?foam:gold,0,true);
  }
}

function quarry({w,add,eco,random,near}){
  // Offset layers of sandstone at a succession of quarry faces.
  function mesa(x,z,h,r,d){
    const layers=[[-1.734,1,0],[.151,.99,0,0x753735],[.222,.897,.01,ochre],
      [.314,.79,.07,0xc28350],[.425,.786,.024,0x973731],[.456,.818,.09,0xb35e32],
      [.611,.713,.029,0xc17143],[.674,.786,-.012,0x8c3d31],[.703,.826,-.034,sand],
      [.842,.724,-.094,0xb86546],[.878,.814,-.084,0x7d372a],[.932,.876,-.073,0xc06c43],
      [1,.804,-.068,sand],[1,0,-.068,sand]];
    const profileLayers=eco||r<2?layers.filter((_,i)=>![3,5,7,9].includes(i)):layers;
    profile(w,profileLayers.map(([v,k,o,c])=>[v<0?v:v*h,x+o*r,z,k*r,k*d,c,rockFace]),r<2?6:8);
  }
  for(const s of sides){
    mesa(9.68*s,-84.216,s<0?15.296:11.03,5.291,3.585);
    mesa(5.396*s,-83.555,8.5,2.117,2.566);
    mesa(13.312*s,-80.177,8.131,2.778,3.814);
    mesa(12.79*s,-85.173,s<0?9.044:16.926,2.722,2.137);
    mesa(8.843*s,-79.187,s<0?6.764:8.61,3.139,2.13);
    for(let i=0;i<3;i++){
      const height=2.711+random()*5;
      near.push(()=>mesa(s*14.79,-73.22+i*3.93,height,1.772,1.843));
    }
    for(const h of [1.764,2.311]){
      for(let i=0;i<8;i++){
        const x=s*(4.005+1.099*i);
        const y=h-.033*i;
        add('column',x,y,-76.701,.213,1.112,.213,bronze,Math.PI*.5,false,Math.PI*.5);
        add('column',x+.49*s,y,-76.701,.276,.098,.276,brass,Math.PI*.5,false,Math.PI*.5);
      }
    }
    for(let i=0;i<3;i++){
      const x=s*(5.112+3.157*i);
      add('box',x,1.091,-77.209,.394,4.611,.575,0x5e3d31);
      add('box',x,2.143,-76.55,.181,1.278,.177,0x996949);
      w.cut(x,2.148,-76.438,.176,.176,.047,gold);
    }
    // The fossil is an ammonite mould set into the exposed wall.
    const x=8.727*s,y=s>0?5.515:4.714,z=-76.858;
    w.ring(x,y,z-.291,2.106,2.106,0x8b4634,rockFace,.277);
    w.ring(x,y,z-.267,2.11,.151,ochre,rockFace,.114);
    w.ring(x,y,z-.134,1.977,.054,sand,stone,.019);
    const n=eco?34:52;
    const edge=(i,k)=>{
      const a=(i/n)*tau*2.156;
      const r=.142*Math.pow(1.195,a)*k;
      return [x+s*r*Math.sin(a),y+r*Math.cos(a),z+.312*k];
    };
    for(let i=0;i<n;i++){
      w.face(edge(i,.401),edge(i+1,.401),edge(i+1,.97),edge(i,.97),i%3?0xda9866:0xb26b42,stone);
      w.face(edge(i,.97),edge(i+1,.97),edge(i+1,1.112),edge(i,1.112),ivory,metal);
      if(!eco)w.face(edge(i,.498),edge(i+.102,.498),edge(i+.102,1.021),edge(i,1.021),gold);
    }
    // Rock anchors secure the exposed strata along the quarry wall.
    if(!eco)for(let j=0;j<8;j++){
      const a=tau*j/8;
      w.cut(x+2.044*Math.sin(a),y+2.044*Math.cos(a),z-.046,.114,.114,.055,brass);
    }
  }
  // A mine hoist with a cable pulley turns over the broken aqueduct.
  for(const y of [7.256,8.095,10.48]){
    add('box',0,y,-79.731,12.499,.234,.488,0x59352f);
    add('box',0,y,-79.474,12.521,.062,.032,brass);
  }
  for(let i=-4;i<=4;i++){
    w.strip(1.344*i,8.093,i*1.344+.68,10.501,-79.433,.197,bronze);
    w.strip(1.344*i+.68,10.501,i*1.344+1.344,8.093,-79.478,.195,bronze);
  }
  const z=-78.966,y=pulley[1];
  w.ring(0,y,z,2.062,.273,bronze,metal,.214);
  w.ring(0,y,z+.23,1.995,.098,gold,signal);
  w.ring(0,y,z+.221,.645,.645,ink,metal,.161);
  w.star(0,y,z+.376,.471,.156,ivory,signal);
  for(let i=0;i<8;i++){
    const a=tau*i/8;
    w.strip(Math.sin(a)*.452,y+Math.cos(a)*.452,Math.sin(a)*1.815,y+Math.cos(a)*1.815,z+.132,.193,brass,rotor);
    w.cut(Math.sin(a)*1.942,y+Math.cos(a)*1.942,z+.261,.33,.32,.115,gold,rotor);
  }
  for(const s of sides){
    w.strip(s*1.93,11.413,s*11.431,4.155,z-.561,.058,ink,stone);
    add('box',s*4.697,8.759,-79.736,.421,3.984,.579,0x56332b);
    add('rock',s*4.697,11.002,-79.736,.201,.449,.201,gold,0,true);
  }
}

// A narrow strip of natural shoreline extends beyond the paving. Nothing
// solid rises above the player's feet until the far edge of the deck.
function shores(ctx){
  const {w,palette:p,eco,random,add,place,addLabel}=ctx;
  function crystalCluster(x,z,h){
    for(let i=0;i<(eco?3:5);i++){
      const length=h*(i?.46+.41*random():1),r=length*.194;
      const t=i*tau/5;
      const u=x+Math.sin(t)*.382,v=z+Math.cos(t)*.341;
      profile(w,[[-.36,u,v,r,r],[length*.71,u,v,r,r,i%2?0x764d91:0x432686,crystal],
        [length,u+.165*Math.sin(t),v+.152*Math.cos(t),0,0,i===0?0xf08aff:0x9b7acb,crystal]],5);
    }
  }
  function blackthorn(x,z,h){
    const shift=random()-.5;
    profile(w,[[-1.42,x,z,.582,.531],[h*.26,x+shift,z,.348,.372,ink],
      [h*.68,x+.451,z,.163,.196,slate],[h,x,z,0,0,ink]],6);
    for(let i=0;i<5;i++){
      const d=i%2?-1:1;
      const y=h*(.277+.119*i);
      const u=x+.19+d*(.92-random()*.151),v=z+random()*.611;
      const t=u+d*.28;
      profile(w,[[y,x+.33,z,.179,.17],[y+.581,u,v,.095,.091,slate],
        [y+1.566,t,v,0,0,ink]],4);
      if(i%2){
        w.strip(u,y+.578,u,y-.06,v,.038,brass);
        w.cut(u,y-.268,v,.273,.561,.157,violet,lamp);
      }
    }
  }
  // Triangular blades twist as the tip of a frond turns into the light.
  function grass(x,z,shade,high,tint){
    for(let i=0;i<(eco?4:8);i++){
      const a=i*2.39,c=Math.cos(a),s=Math.sin(a);
      const h=high*(.43+.75*random());
      const point=(u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v];
      const tip=point(0,h,.284+.266*random()),mid=point(0,.614*h,.121);
      for(const d of sides){
        w.face(point(0,-.116,0),point(.121*d,h*.539,.213),mid,null,shade);
        w.face(mid,point(.121*d,h*.539,.213),tip,null,d<0?shade:tint);
      }
    }
  }
  function coral(x,z,h,col){
    const pinkTip=col===pink?0xffbe83:0xff9b89;
    const r=h*.069;
    const left=[-.71,-.31,.04,.45,.76];
    const off=left.map(a=>[x+a*.31*h,z+(.18*random()-.09)*h]);
    for(let i=0;i<5;i++){
      if(eco&&i%2)continue;
      const [u,v]=off[i],y=h*(.887-.27*Math.abs(left[i])+.18*random());
      const bend=u+.171*Math.sin(i+.4);
      profile(w,[[.012,x,z,r,r],[y*.429,u,v,r*.72,r*.71,col],
        [y*.663,bend,v,r*.624,r*.61,col],[y,u,v,r*.522,r*.52,pinkTip],
        [y+r*.395,u,v,0,0,pinkTip]],4);
      if(!eco&&i%2)profile(w,[[y*.49,u,v,r*.51,r*.51],
        [y*.739,u+.02,v+.36,r*.29,r*.31,col],
        [y*.917,u+.065,v+.39,0,0,pinkTip]],4);
    }
  }
  function cactus(x,z,h){
    const r=h*.078;
    profile(w,[[-.38,x,z,r,r],[h*.861,x,z,r,r,0x307963],
      [h*.958,x,z,r*.863,r*.86,0x518648],[h,x,z,0,0,0x9eae61]],7);
    for(const s of sides){
      const y=h*(s>0?.55:.31);
      const u=x+s*(h*.248);
      profile(w,[[y,x,z,r*.68,r*.61],[y+.17*h,u,z,r*.61,r*.61,0x356350],
        [y+.343*h,u,z,r*.62,r*.63,0x76894c],[y+.368*h,u,z,0,0,sand]],6);
      if(s>0)add('rock',u,y+.37*h,z,.168,.123,.155,pink);
    }
  }
  function border(x,z,az,length){
    const u=Math.cos(az),v=-Math.sin(az);
    const count=Math.ceil(length/2.1);
    add('box',x,-.747,z,length,1.39,1.63,p.base,az);
    add('box',x,.029,z,length,.229,1.59,p.edge,az);
    for(let i=0;i<count;i++){
      const a=((i+.5)/count-.5)*length;
      const px=x+a*u,pz=z+a*v;
      const isSea=p===umi;
      const tone=p===yami?0x494063:isSea?0x3e7e80:0x945333;
      const h=.347+.49*random();
      add('rock',px,.12,pz,1.465,h,.859,tone,az);
      if(!eco){
        add('rock',px+.49*u,.148,pz+.49*v,.685,.461,.82,p===waste?ochre:p.edge,az);
        grass(px,pz,isSea?0x1c7978:tone,isSea?1.87:1.04,p===yami?0x9652b2:isSea?0x83ecc9:sand);
      }
      if(p===yami){
        if(i%3===0)blackthorn(px,pz,3.464+random()*2);
        else crystalCluster(px,pz,1.044+random()*1.316);
      }else if(isSea){
        coral(px,pz,1.65+random()*2.57,i%2?0xc43956:pink);
      }else if(i%3===1)cactus(px,pz,1.705+random()*1.62);
      else {
        const h=1.9+random()*1.649;
        profile(w,[[-.88,px,pz,.884,.82],[h*.54,px,pz,.84,.795,ochre,rockFace],
          [h*.648,px,pz,.748,.731,0xb95634],[h*.78,px,pz,.69,.683,sand,rockFace],
          [h,px+.109,pz,.363,.46,ochre,rockFace],[h+.058,px+.12,pz,0,0,sand]],6);
      }
    }
  }
  // Short walls and recesses on either side of the main approach.
  for(const s of sides){
    border(s*13.996,-69.935,Math.PI/2,11.967);
    border(s*13.996,-51.744,Math.PI/2,8.483);
    border(s*8.46,-45.612,0,9.081);
    const x=s*13.075;
    for(const z of [-63.868,-56.132]){
      const u=x+s*.376;
      add('column',u,1.46,z,.359,5.833,.359,p.base);
      for(const y of [.51,3.33,4.311])add('column',u,y,z,.435,.229,.435,brass);
      add('rock',u,4.738,z,.283,.491,.283,p.light,0,true);
    }
    const angle=Math.PI/2*s;
    add('box',x,5.014,-60,8.52,1.27,.825,p.base,angle);
    for(const y of [4.364,5.669]){
      add('box',x,y,-60,8.796,.143,.993,brass,angle);
      add('box',x,y+.067,-60,7.912,.045,1,p.light,angle,true);
    }
    const neighbour=valleys[valleys.findIndex(v=>v.id===place.id)+s];
    for(const side of sides){
      const sign=side===s?place:neighbour||place;
      const title=sign.title.toUpperCase();
      addLabel(x+side*.438,5.014,-60,title.length>5?5.897:3.47,1.123,title,sign.hue,side*Math.PI/2);
    }
    if(p!==umi){
      const x=1.52*s;
      add('box',x,.213,-46.714,3.098,.394,.43,p.base);
      add('box',x,.674,-46.714,3.137,.085,.215,brass);
      add('column',x*2,.354,-46.72,.167,1.353,.167,bronze);
    }
  }
  if(p===waste){
    // At the foot of the aqueduct, inspection plates and outfalls trace
    // the pipes back into the cut. The thin anchor bolts are near-only.
    const rear=ctx.work.plane((x,y,z)=>[x,y,-87.661-z]);
    for(const s of sides)for(const offset of [7.651,12.714]){
      const x=s*offset;
      rear.plaque(x,1.733,-1.207,3.717,5.27,1.323,0x693331,stone,.27);
      rear.frame(x,1.746,.142,3.278,4.87,.135,bronze);
      rear.ring(x,2.406,.173,1.282,1.282,ink);
      rear.ring(x,2.406,.191,1.36,.189,brass,metal,.116);
      rear.ring(x,2.406,.234,1.072,.043,gold,metal,.074);
      rear.star(x,2.406,.241,.888,.173,gold,signal);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        rear.cut(x+1.246*Math.sin(a),2.406+1.246*Math.cos(a),.288,.097,.097,.06,gold);
      }
      for(let j=0;j<3;j++){
        const u=x+(j-1)*.79;
        rear.panel(u,.351,.156,.371,1.171,bronze);
        rear.panel(u,.41,.178,.07,1.011,gold,metal);
      }
    }
  }
  if(p===yami){
    add('box',-14.386,-.687,-60,2.521,1.92,7.138,ink);
    add('box',-13.769,.762,-60,.465,1.285,6.97,wine);
    for(const y of [.89,1.419])add('box',-13.769,y,-60,.546,.065,7,brass);
    for(let i=-2;i<=2;i++)crystalCluster(-14.76,-60+i*1.176,4.389-Math.abs(i)*1.031);
  }
}
// Keep all pigments and animated surfaces in a single draw. The same
// camera lighting and cast shadows also fall on the basins and flagstones.
function relief(uniforms,eco){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    const varyings=`
      uniform float hour, phase, complete;
      varying vec3 local, tint, polish;
      varying float surface;
    `;
    shader.vertexShader=varyings+'attribute vec4 finish; uniform vec3 axis; varying vec3 viewer;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        mat2 spin=mat2(1.);
        if(finish.w==7.){
          // The two locks counter-rotate. A wheel centred on the
          // causeway, however, has a single axis across both halves.
          float angle=axis.z*hour*(axis.x>0.&&position.x<0.?-1.:1.);
          float s=sin(angle),c=cos(angle);
          spin=mat2(c,s,-s,c);
          objectNormal.xy=spin*objectNormal.xy;
        }
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        tint=finish.rgb/255.;
        surface=finish.w;
        if(surface==7.){
          vec2 hub=vec2(sign(position.x)*axis.x,axis.y);
          transformed.xy=hub+spin*(position.xy-hub);
        }
        local=position;
        viewer=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz;
        vec3 viewDir=normalize(viewer);
        vec3 face=normalize(mat3(modelMatrix)*objectNormal);
        float edge=1.-abs(dot(viewDir,face));
        vec3 sky=reflect(-viewDir,face);
        polish=vec3(dot(sky,vec3(.571,.733,.371)),edge*edge,sky.y);
      `);
    shader.fragmentShader=varyings+grain+'uniform vec3 accent;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Avoid per-pixel class changes on perspective-interpolated faces.
        float layer=floor(surface+.5);
        vec3 pigment=tint;
        vec2 faceUV=vec2(local.x+local.z*.677,local.y);
        float depth=1.-smoothstep(17.,48.,length(vViewPosition));
        if(layer==0.&&local.y>.12){
          // Courses of dressed stone. Alternating half-block offsets
          // keep joints continuous around the spires.
          vec2 p=faceUV*vec2(.842,1.773);
          p.x+=.5*mod(floor(p.y),2.);
          vec2 block=fract(p);
          float seam=crease(block.y,.036)+.7*crease(block.x,.042);
          float stone=grain(faceUV*vec2(2.84,5.63));
          pigment*=.927+stone*.149+depth*(.127*hash(floor(p))-.07-.214*seam);
          pigment+=vec3(.014,.019,.036)*polish.y;
        }else if(layer==3.){
          vec2 p=vec2(faceUV.x,local.y*1.397+.148*faceUV.x);
          float erosion=grain(p*vec2(.743,.367));
          float banks=grain(p*vec2(.417,3.669)+erosion*1.643);
          float fault=sin(p.x*1.52+2.68*erosion+.474*banks);
          float seam=sin(p.y*8.46+erosion*8.17+banks*.433);
          pigment*=.752+.279*erosion+.221*banks;
          pigment*=1.-.193*crease(fault,.092)*smoothstep(.24,.62,erosion)-.137*crease(seam,.21);
          pigment+=vec3(.104,.074,.038)*smoothstep(.478,.842,banks);
          ${eco?'':'pigment*=.871+.256*grain(p*vec2(5.2,17.92));'}
        }else if(layer==10.){
          vec2 tile=vec2(1.937,1.945);
          vec2 q=(local.xz+vec2(0.,61.5))/tile+.5;
          vec2 border=tile*(.5-abs(fract(q)-.5));
          float d=min(border.x,border.y);
          float stain=grain(local.xz*1.78);
          float chip=grain(local.xz*6.92);
          float rim=.025*chip+.01;
          pigment*=.821+.241*stain+.097*chip;
          pigment*=.547+.453*smoothstep(.0,.049,d-rim*.75);
          pigment+=vec3(.071,.064,.053)*crease(d-rim-.031,.021)*depth;
          ${eco?'':'pigment*=.91+.165*grain(local.xz*18.15);'}
          pigment=wetStone(pigment,local.xz,vec2(4.64,-78.3),accent,hour,phase);
        }
        diffuseColor.rgb*=pow(max(vec3(.001),pigment),vec3(2.1));
        if(layer==1.||layer==7.){
          float broad=pow(abs(polish.x),6.)+.41*polish.y;
          float line=crease(polish.z-.467,.091)+.74*crease(polish.z+.183,.128);
          diffuseColor.rgb*=.79+.31*polish.z+.29*line;
          totalEmissiveRadiance+=(.117+.28*line+.41*broad)*diffuseColor.rgb+vec3(.159,.216,.249)*broad;
          ${eco?'':`
            float grainLine=dot(local,vec3(61.,233.,29.));
            diffuseColor.rgb*=.967+.058*sin(grainLine)*(1.-smoothstep(.64,3.4,fwidth(grainLine)));
          `}
        }
        if(layer==2.){
          // Air-glass rim, coloured refraction and etched panes.
          vec2 p=faceUV*vec2(2.19,1.21);
          float lead=min(abs(sin(p.x+p.y)),abs(sin(p.x-p.y)));
          float glare=pow(1.-abs(polish.z-.617)*.58,7.);
          float shimmer=sin(5.16*p.x-2.11*p.y+9.*polish.x);
          float pane=.97-.412*crease(lead,.091)*(1.-smoothstep(28.,53.,length(vViewPosition)));
          diffuseColor.rgb*=.615+.28*shimmer;
          totalEmissiveRadiance+=pane*(.119+.232*glare+.26*polish.y)*pigment+
            vec3(.173,.238,.248)*glare+vec3(.103,.091,.156)*polish.y;
        }
        if(layer==4.){
          vec2 xz=local.xz;
          vec2 drift=vec2(.113,-.293)*hour;
          float swell=grain(xz*.713+drift);
          vec2 uv=xz*vec2(1.636,2.373)+vec2(.73,.15)*hour+swell*3.06;
          float ridge=sin(uv.y+sin(uv.x*1.43-hour*.4))+
                          .91*cos(uv.x+1.31*cos(uv.y*1.22+hour*.61));
          float veins=crease(ridge,.081);
          float ripple=grain(uv*vec2(1.31,4.173));
          float current=crease(ripple-.66,.04)*depth;
          float foam=1.-smoothstep(0.,.39,min(abs(xz.x)-2.87,abs(xz.y+60.)-2.74)+swell*.26);
          float sky=polish.y*.38+.29*swell+.09*ripple;
          diffuseColor.rgb=mix(vec3(.004,.045,.086),vec3(.047,.354,.446),sky);
          totalEmissiveRadiance+=vec3(.096,.387,.463)*(.44*veins+.091*current+foam*.61+sky*.239);
          totalEmissiveRadiance+=vec3(.45,.622,.71)*smoothstep(.65,.94,ripple)*(.14+.69*polish.y);
        }
        if(layer==5.||layer==6.){
          float live=layer==5.?1.:.265+.735*complete;
          vec3 shine=layer==5.?tint:mix(tint,vec3(1.,.87,.41),complete*.93);
          if(layer==6.&&local.y<.1)live*=.92+.19*cos(2.28*local.z+hour*4.8);
          totalEmissiveRadiance+=shine*shine*live*(.68+phase*.21);
          diffuseColor.rgb*=.16;
        }
        if(layer==8.){
          float v=hour*4.05+local.y-local.x*.178;
          float spray=grain(vec2(local.x*13.4,sin(local.x*7.28)+v*1.27));
          float rim=1.-smoothstep(.15,2.13,local.y+.68*spray);
          float streak=grain(vec2(7.7*local.x+.18*spray,v*.243));
          diffuseColor.rgb=mix(vec3(.006,.096,.114),vec3(.078,.376,.481),streak);
          totalEmissiveRadiance+=vec3(.346,.619,.874)*(.21*spray+.19*streak+rim*.58)+
            vec3(.83,.91,.94)*smoothstep(.48,.91,spray+.137*streak)*(.47+rim*.62);
        }
        if(layer==9.){
          vec2 uv=local.xy-vec2(0.,8.561);
          float lens=sqrt(max(.0,1.14-dot(uv,uv)));
          float glint=1.-smoothstep(.0,.279,distance(uv,vec2(-.391,.471)));
          vec3 sky=mix(vec3(.067,.113,.237),vec3(.529,.778,.716),lens);
          diffuseColor.rgb=mix(sky,vec3(.957,.714,.256),complete*.77);
          totalEmissiveRadiance+=glint*vec3(2.,2.,1.7)+.094*lens;
        }
      `);
  };
  mat.customProgramCacheKey=()=>eco?'basin-eco':'basin';
  return mat;
}

// A single point buffer stores two families of motes per district.
// Their flight is calculated on the GPU and freezes with the stage clock.
function atmosphere({place,palette,random,eco},uniforms){
  const pos=[],tweaks=[];
  const crypt=palette===yami,sea=palette===umi;
  const count=eco?106:252;
  for(let i=0;i<count;i++){
    const s=i%2===0?-1:1;
    const source=i<count*.46;
    const x=source?s*(6.767+random()*3.84):s*(2.87+random()*9.22);
    const z=source?-76.169:-50.584-random()*23.867;
    const y=crypt&&source?4+random()*6.67:random()*2;
    pos.push(x,y,z);
    tweaks.push(random(),random(),source?1:0);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('drift',new T.Float32BufferAttribute(tweaks,3));
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,4.2,-64),21);
  const surface=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{...uniforms,kind:{value:crypt?0:sea?1:2}},
    vertexShader:`
      attribute vec3 drift;
      uniform float hour,phase,complete,kind;
      varying vec3 pigment;
      varying float strength,lantern;
      void main(){
        float q=drift.x,r=drift.y,source=drift.z;
        float turn=q*6.28+.453*hour;
        float size=.045+q*.079;
        float life=fract(q+hour*(.116+.09*r));
        vec3 p=position;
        lantern=0.;
        if(kind<.5){
          p.x+=.529*sin(turn*2.+7.32*r);
          p.z+=.529*cos(turn*2.);
          p.y=mix(.53+position.y+.926*cos(turn*1.691),position.y*(1.-life),source);
          lantern=source*step(.76,r);
          size+=lantern*.326;
          pigment=mix(vec3(.794,.419,1.),vec3(1.,.839,.467),lantern);
        }else if(kind<1.5){
          life=fract(q+hour*mix(.141,.512+r*.629,source));
          p.y=mix(life*(1.+p.y),.071+life*(1.-life)*(1.02+4.57*r),source);
          p.x+=sin(turn*4.316+r*12.)*.349;
          p.z+=mix(cos(3.21*turn)*.434,life*(.48+r*.873),source);
          size=mix(.071+.119*q,.046+.115*r,source);
          pigment=vec3(.474,.921,1.);
        }else{
          life=fract(q+hour*(.071+.149*r));
          p.x+=8.7*(life-.5);
          p.y=position.y*.69+.17+.39*cos(turn*3.);
          p.z+=.623*sin(6.31*r+turn*1.316);
          size+=.216*source;
          pigment=mix(vec3(.949,.461,.283),vec3(1.,.861,.519),r);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float d=-mv.z;
        float fade=smoothstep(.03,.27,life)*(1.-smoothstep(.76,1.,life));
        strength=fade*(.41+.38*r+.18*phase)*smoothstep(.72,3.8,d)*(1.-smoothstep(27.,46.,d));
        pigment=mix(pigment,vec3(1.,.819,.453),complete*.49);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size*759./max(.78,d),1.6,42.);
      }`,
    fragmentShader:`
      varying vec3 pigment;
      varying float strength,lantern;
      uniform float kind;
      void main(){
        vec2 uv=2.*gl_PointCoord-1.;
        float r=dot(uv,uv);
        float halo=max(1.-r,0.);
        float core=halo*halo*halo;
        if(lantern>.5){
          float diamond=abs(uv.x)*1.41+abs(uv.y);
          core+=1.-smoothstep(.32,.43,diamond);
        }else if(kind==1.){
          core=.37*core+.56*smoothstep(.21,.6,r)*halo;
        }
        gl_FragColor=vec4(pigment,core*strength);
      }`
  });
  const points=new T.Points(geo,surface);
  points.name='Drift · '+place.title;
  points.position.x=place.x;
  return points;
}
export function valleyWest({scene,add,addLabel,eco,places}){
  const sections=places.map(place=>{
    const palette=place.id==='59197169'?yami:place.id==='22702055'?umi:waste;
    const work=workshop(eco),w=work.plane();
    let seed=Number(place.id);
    const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const ctx={work,w,eco,palette,place,random,near:[],
      add:(shape,x,...args)=>add(shape,x+place.x,...args),
      addLabel:(x,...args)=>addLabel(x+place.x,...args)};
    lintel(ctx);
    if(palette===yami)crypt(ctx);
    else if(palette===umi)locks(ctx);
    else quarry(ctx);
    // Record one contiguous range for the skyline and paved causeway.
    causeway(ctx);
    const distant=work.length();
    for(const detail of ctx.near)detail();
    shores(ctx);
    terrain(ctx);
    const axis=palette===yami?eclipse:palette===umi?tideWheel:pulley;
    const uniforms={hour:{value:0},phase:{value:0},complete:{value:0},axis:{value:new T.Vector3(...axis)},
      wet:{value:0},accent:{value:new T.Color(place.hue).convertLinearToSRGB()}};
    const geometry=work.geometry();
    // The relief workshop stores normals opposite to the triangle winding.
    // Lambert lighting expects the cross product on its front faces.
    const normals=geometry.attributes.normal.array;
    for(let i=0;i<normals.length;i++)normals[i]=-normals[i];
    const walls=new T.Mesh(geometry,relief(uniforms,eco));
    walls.receiveShadow=true;
    walls.name=place.title;
    walls.position.x=place.x;
    const dust=atmosphere(ctx,uniforms);
    scene.add(walls,dust);
    return {place,walls,dust,distant,uniforms};
  });
  return (t,eye,night,passed,overlook=false,wet=0)=>{
    for(const {walls,place,dust,distant,uniforms} of sections){
      const d=(eye.x-place.x)**2+(eye.z+65)**2;
      // The overlook camera travels through the high east rim of the
      // quarry. Hide this relief only for the dedicated aqueduct shots.
      walls.visible=d<130**2&&!(overlook&&place.x===-17);
      dust.visible=walls.visible&&d<39**2;
      if(!walls.visible)continue;
      uniforms.hour.value=t;
      uniforms.phase.value=night;
      uniforms.wet.value=wet;
      uniforms.complete.value=passed.has(place.id)?1:0;
      walls.geometry.setDrawRange(0,d>54**2?distant:walls.geometry.index.count);
    }
  };
}
