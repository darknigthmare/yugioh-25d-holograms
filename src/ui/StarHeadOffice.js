import * as T from 'three';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';
import { officeLetters,officeMaterial,panels,glass,vent,ice,screen,beacon,tarmac,plinth } from './StarHeadOfficeMaterial.js';
import { chromeDragons,plinths } from './StarHeadOfficeDragons.js';

const X=32.73,sides=[-1,1],circle=Math.PI*2;
const pearl=0xf5f8ee,steel=0x93acc0,slate=0x52667c,navy=0x14283f,black=0x08182c;
const blue=0x097fc8,cyan=0x81edff,white=0xf5fbfe,amber=0xffc951,red=0xe91941;

function shell(eco){
  const workshop3D=workshop(eco),base=workshop3D.plane(),{face}=base,labels=[];
  const front=workshop3D.plane((x,y,z)=>[X+x,y,z]);
  const roof=workshop3D.plane((x,z,y)=>[X+x,y,z]);
  // Chamfered decks share the same stations. The glass, parapets and
  // roof rings can therefore taper independently without visible gaps.
  function rim([y,z,w,d,c=0,x=0]){
    const a=w/2,b=d/2;
    return [[c-a,b],[a-c,b],[a,b-c],[a,c-b],[a-c,-b],[c-a,-b],[-a,c-b],[-a,b-c]]
      .map(([u,v])=>[X+x+u,y,z+v]);
  }
  function slab(a,b,color,style=0,cap=0){
    const p=rim(a),q=rim(b);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      if(i%2&&!(a[4]||b[4]))continue;
      face(p[i],p[j],q[j],q[i],color,style);
    }
    for(const ring of [p,q]){
      for(const [i,j,k,l] of [[0,1,4,5],[1,2,3,4],[5,6,7,0]]){
        if(i&&!a[4])continue;
        face(ring[i],ring[j],ring[k],ring[l],color,cap);
      }
    }
  }
  function box(x,y,z,w,h,d,c,style=0,cut=0,cap=0){
    slab([y,z,w,d,cut,x],[y+h,z,w,d,cut,x],c,style,cap);
  }
  function sign(x,y,z,width,height,angle=0,panel=panels.brand){
    const c=Math.cos(angle)*width/2,s=Math.sin(angle)*width/2;
    labels.push([workshop3D.length(),panel]);
    const p=(a,b)=>[X+x+a*c,y+b*height/2,z-a*s];
    face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),white,screen);
  }
  const extra=[];
  const detail=draw=>{if(!eco)extra.push(draw);};
  const station={eco,workshop3D,base,front,roof,box,slab,sign,detail};
  viaduct(station);
  terrace(station);
  offices(station);
  helipad(station);
  const distanceCount=workshop3D.length();
  for(const draw of extra)draw();
  const geometry=workshop3D.geometry();
  geometry.userData.distanceCount=distanceCount;
  geometry.setDrawRange(0,geometry.index.count);
  // Signs sample the atlas in place of albedo. Store the two coordinates
  // in the unused colour bytes instead of adding UVs to the entire city.
  const {finish}=geometry.attributes;
  for(const [i,[x,y,w,h]] of labels){
    const l=Math.round((x+4)*255/1024),r=Math.round((x+w-4)*255/1024);
    const t=255-Math.round((y+3)*255/384),b=255-Math.round((y+h-3)*255/384);
    const k=geometry.index.getX(i);
    finish.setXY(k,l,b);finish.setXY(k+1,r,b);finish.setXY(k+2,r,t);finish.setXY(k+3,l,t);
  }
  return geometry;
}

// The rear foundation carries the glass floors. The forecourt bears
// on the tunnel headwall at the west and a cantilever on the east.
function viaduct({workshop3D,box,front,slab,sign,detail}){
  box(0,.32,-36.93,21.42,1.21,13.34,slate,0,1.2,tarmac);
  box(0,1.529,-36.93,20.36,9.92,12.79,navy,crystal,1.35);
  box(0,11.44,-36.93,21.18,.66,13.12,steel,metal,1.41);
  box(0,12.09,-36.93,20.97,.24,13.02,cyan,lamp,1.41);
  box(0,12.32,-36.93,21.26,1.64,13.24,slate,0,1.41);
  for(const s of sides){
    const wall=workshop3D.plane((x,y,d)=>[X+s*(10.18+d),y,-36.93-s*x]);
    wall.panel(0,6.51,.032,5.75,9.91,slate,vent);
    for(const d of sides){
      wall.plaque(d*3.19,6.5,.04,.48,9.95,.258,pearl,metal);
      wall.panel(d*3.19,6.5,.315,.16,9.87,cyan,lamp);
      box(s*8.46,.83,-36.93+d*6.37,1.13,11.71,.746,pearl,metal,.168);
    }
    wall.plaque(0,8.514,.024,5.86,1.57,.224,navy,metal,.087);
    sign(s*10.451,8.514,-36.93,5.56,1.36,s*Math.PI/2,panels.office);
    wall.plaque(0,3.407,.028,5.114,4.099,.179,navy,metal,.16);
    for(const hand of sides){
      wall.panel(1.088*hand,3.417,.237,2.117,3.75,blue,crystal);
      wall.panel(.137*hand,3.454,.26,.061,1.31,pearl,metal);
    }
    wall.plaque(0,5.563,.018,5.982,.283,.992,pearl,metal,.065);
    wall.panel(0,5.564,1.021,5.69,.105,white,lamp);
    detail(()=>{
      for(const d of sides){
        for(const y of [2.78,4.11,4.35])wall.panel(d*1.088,y,.27,2.117,.066,white,lamp);
        wall.panel(d*.137,3.454,.288,.061,1.31,pearl,metal);
        for(let i=0;i<5;i++)wall.strip(d*(.17+.488*i),6.79,d*(.29+.488*i),7.18,.093,.173,amber,lamp);
      }
    });
  }
  // The viaduct and its lamps use a 4.1 m clear box above the road.
  // No strut continues through the tunnel, the rail or either lane.
  box(-6.62,11.829,-24.331,5.8,1.914,9.714,slate,metal,.125);
  box(-6.51,1.12,-29.89,5.69,12.78,1.716,steel,metal,.118);
  slab([2.31,-30.841,1.079,1.18,.128,6.54],[11.54,-29.99,2.06,2.052,.286,7.65],slate,metal);
  slab([11.209,-29.91,2.046,1.989,.176,7.65],[13.94,-24.516,2.342,12.027,.32,7.65],steel,metal);
  box(1.773,13.225,-24.68,16.591,.523,11.789,slate,metal,.443);
  front.plaque(-6.62,12.769,-19.477,5.492,1.423,.128,navy,metal,.073);
  front.panel(-6.62,12.766,-19.314,5.14,1.166,black,vent);
  // The platform is west of the tunnel mouth. Keep the left arrow
  // above the passing cars, visible through the carriage windows.
  front.plaque(-6.62,8.827,-19.348,5.864,6.012,.121,steel,metal,.09);
  front.panel(-6.62,8.816,-19.189,5.566,5.708,navy,crystal);
  front.plaque(-6.62,10.384,-19.161,5.377,1.677,.125,black,metal,.069);
  sign(-6.62,10.384,-18.988,5.153,1.481,0,panels.station);
  for(const y of [6.628,9.288,11.497])front.panel(-6.62,y,-19.144,5.666,.098,pearl,metal);
  for(const s of sides){
    front.panel(-6.62+s*2.39,12.757,-19.288,.216,1.128,amber,lamp);
    front.plaque(1.896+s*4.68,8.747,-30.51,.744,5.412,.275,steel,metal,.146);
    front.panel(1.896+s*4.68,8.747,-30.213,.162,3.814,cyan,lamp);
  }
  front.plaque(1.896,8.613,-30.495,8.438,4.764,.134,black,metal,.16);
  front.panel(1.896,8.67,-30.322,8.041,4.134,blue,glass);
  front.panel(1.896,10.631,-30.265,8.056,.169,amber,lamp);
  sign(0,8.52,-43.356,14.63,2.44,Math.PI,panels.company);
  detail(()=>{
    // Recessed fixtures follow the road. They are never seen from
    // above the landing pad or beyond the far side of the district.
    for(let i=0;i<7;i++){
      const x=-2.208+1.483*i;
      box(x,12.69,-24.57,.341,.615,9.92,navy,metal);
      box(x,12.61,-24.57,.114,.081,9.22,cyan,lamp);
      box(x,6.239,-30.284,.108,4.24,.23,pearl,metal);
    }
  });
}

function terrace({eco,front,base,roof,box,slab,sign,detail}){
  slab([13.66,-30.12,20.63,21.676,1.46],[14.68,-29.53,22.43,24.644,2.132],navy,metal);
  box(0,14.676,-29.53,22.63,.213,24.864,cyan,lamp,2.132);
  box(0,14.889,-29.53,22.86,2.894,25.09,navy,metal,2.132);
  box(0,17.78,-29.53,23.01,.461,25.32,pearl,metal,2.132,tarmac);
  front.frame(0,16.33,-16.957,16.03,2.53,.125,steel);
  sign(0,16.33,-16.923,15.66,2.16);
  for(const s of sides){
    sign(s*11.47,16.33,-26.44,11.86,2.16,s*Math.PI/2,panels.company);
    front.plaque(s*8.554,16.311,-16.982,.847,2.37,.153,red,metal,.064);
    front.panel(s*8.554,16.311,-16.809,.527,2.166,red,lamp);
    roof.panel(s*11.17,-25.94,18.257,.101,13.61,cyan,lamp);
    const edge=(x,y,z)=>[X+s*x,y,z];
    const p=(u,y)=>edge(9.298+2.09*u,y,-16.939-2.09*u);
    for(const y of [15.29,17.402])base.face(p(0,y),p(1,y),p(1,y+.092),p(0,y+.092),steel,metal);
    for(let i=0;i<5;i++){
      const u=.053+.171*i;
      base.face(p(u,15.63),p(u+.085,15.63),p(u+.18,17.087),p(u+.095,17.087),i===4?red:cyan,ice);
    }
    detail(()=>{
      for(let i=0;i<4;i++){
        const x=s*(8.291+i*.131);
        front.strip(x,15.299,x+s*.125,17.324,-16.788,.054,pearl,metal);
      }
      for(let i=0;i<6;i++)roof.panel(s*10.966,-19.64-2.348*i,18.269,.161,.483,amber,lamp);
    });
  }
  // Twin lifts open onto the viewing platform behind the sculptures.
  // Lower doors, recessed landing and canopies leave the wings clear.
  box(0,18.22,-25.295,7.88,5.511,.953,navy,metal,.362);
  box(0,22.372,-25.066,8.243,.338,1.314,steel,metal,.219);
  box(0,22.71,-25.066,8.243,.084,1.314,cyan,lamp,.219);
  for(const s of sides){
    const x=s*2.087;
    front.plaque(x,20.091,-24.815,3.376,3.687,.171,slate,metal,.169);
    for(const d of sides){
      front.panel(x+d*.738,20.111,-24.621,1.412,3.31,blue,glass);
      front.panel(x+d*.175,20.81,-24.576,.143,.112,white,lamp);
    }
    front.panel(x,22.134,-24.77,1.229,.136,amber,lamp);
    front.panel(x,23.212,-24.774,3.117,.594,steel,vent);
  }
  for(const {x,y,z} of plinths){
    const r=x===X?3.322:3.164,n=eco?12:24;
    profile(base,[
      [18.23,x,z,r,r,slate],[18.412,x,z,r*.994,r*.994,slate,metal],
      [18.573,x,z,r*.927,r*.927,steel,metal],
      [y-.64,x,z,r*.927,r*.927,navy,vent],
      [y-.479,x,z,r,r,pearl,metal],[y-.307,x,z,r,r,cyan,lamp],
      [y-.146,x,z,r,r,steel,metal],[y,x,z,r*.911,r*.911,white],
      [y,x,z,0,0,slate,plinth]
    ],n);
    roof.ring(x-X,z,y+.014,r*.857,.051,cyan,ice,0,n);
    roof.ring(x-X,z,y+.019,r*.768,.081,steel,metal,0,n);
    detail(()=>{
      for(let j=0;j<12;j++){
        const a=circle*j/12,dx=Math.sin(a),dz=Math.cos(a);
        const point=(u,v)=>[x-X+u*dx+v*dz,z+u*dz-v*dx];
        const from=point(r*.791,-.024),to=point(r*.825,.034);
        roof.strip(...from,...to,y+.038,j%3===0?.169:.066,j%3===0?amber:pearl,lamp);
        const [u,v]=point(r*.987,0);
        box(u,18.357,v,.18,y-18.696,.17,slate,metal);
        const [w,q]=point(r*1.018,0);
        box(w,18.476,q,.068,y-19.084,.07,j%3===0?amber:cyan,lamp);
      }
    });
  }
}

// The fins support both observation decks. Construct each bevel from
// the same sections as its carrier so no stripe detaches on the bends.
function spires({eco,workshop3D,slab,box}){
  for(const s of sides){
    const cuts=[
      [18.239,-32.17,1.668,10.87,.385,9.638],
      [35.25,-29.605,2.447,9.515,.546,8.971],
      [50.36,-28.011,2.916,9.465,.636,10.61],
      [58.41,-28.33,.75,2.13,.14,12.01]
    ];
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i];
      slab([...a.slice(0,5),s*a[5]],[...b.slice(0,5),s*b[5]],pearl,metal);
      // Stations on the outer face, front and rear. Each is narrower
      // near the spire. The centre steel rail follows the same crease.
      function rail(face){
        return workshop3D.plane((u,t,k)=>{
          const at=j=>T.MathUtils.lerp(a[j],b[j],t);
          const y=at(0),z=at(1),w=at(2)/2,d=at(3)/2,cut=at(4),x=at(5);
          return face?[X+s*(x+u*(w-cut)),y,z+face*(d+k)]:
            [X+s*(x+w+k),y,z+u*(d-cut)];
        });
      }
      const wall=rail(0),lip=rail(1),spine=rail(-1);
      lip.plaque(0,.5,.002,1.89,1,.086,navy,metal,.018);
      lip.plaque(0,.5,.092,1.49,.956,.091,red,metal,.024);
      lip.panel(.815,.5,.102,.069,.921,cyan,ice);
      wall.plaque(0,.5,.004,1.478,1,.092,steel,metal,.012);
      wall.panel(0,.5,.103,1.314,.975,navy,vent);
      wall.panel(.339,.5,.119,.511,.963,blue,crystal);
      wall.panel(.671,.5,.113,.054,.966,cyan,lamp);
      spine.panel(0,.5,.014,1.432,.994,slate,vent);
      if(eco)continue;
      lip.panel(-.589,.5,.193,.047,.836,0xffbd9c,lamp);
      spine.panel(-.541,.5,.038,.128,.932,0xf2c995,lamp);
      for(let j=0;j<(i===3?2:5);j++){
        const step=i===3?.5:.2;
        const t=(j+.5)*step;
        wall.plaque(-.264,t,.127,.522,.052,.054,slate,metal,.009);
        wall.panel(-.264,t,.192,.474,.021,pearl,metal);
        lip.panel(0,t,.198,1.31,.003,0x911433);
      }
    }
    box(s*12.01,58.4,-28.33,.392,.618,.376,navy,metal);
    box(s*12.01,59.018,-28.33,.407,.447,.398,red,beacon);
    for(const [h,z,w] of [[28.46,-30.08,1.32],[43.57,-28.36,2.37],[50.12,-28.6,2.69]]){
      const offset=s*(6.841+w/2);
      box(offset,h-.694,z,w,.929,5.08,slate,metal,.141);
      box(offset,h+.231,z,w,.122,5.14,cyan,lamp,.146);
      box(offset,h+.351,z,w,.238,5.29,pearl,metal,.168);
    }
  }
}

function monogram({front,box}){
  // Free-standing channel letters. Chamfered strokes set the scale of
  // the glass behind the two-storey mark without an opaque billboard.
  const path=points=>new T.Shape(points.map(([x,y])=>new T.Vector2(x+.221*y-4.477,y+37.28)));
  const left=path([[-.18,-.377],[2.98,-.377],[3.94,.571],[3.94,2.973],[2.98,3.911],[-.18,3.911]]);
  left.holes.push(path([[.716,.502],[2.568,.502],[3.019,.961],[3.019,2.595],[2.568,3.044],[.716,3.044]]));
  const right=path([
    [8.44,3.911],[5.174,3.911],[4.346,3.076],[4.346,2.11],[5.098,1.336],
    [7.105,1.336],[7.417,1.02],[7.417,.771],[7.112,.456],[4.459,.456],
    [4.459,-.377],[7.51,-.377],[8.313,.428],[8.313,1.371],[7.518,2.178],
    [5.482,2.178],[5.247,2.418],[5.247,2.752],[5.509,3.044],[8.44,3.044]
  ]);
  const strike=path([[-1.85,-.377],[-.568,-.377],[-.568,.471],[-1.85,.471]]);
  for(const y of [37.31,39.07,40.81]){
    box(0,y-.139,-23.988,9.81,.278,1.09,slate,metal,.106);
  }
  for(const letter of [left,right,strike]){
    const geometry=new T.ExtrudeGeometry(letter,{depth:.278,bevelThickness:.084,bevelSize:.073,bevelSegments:1});
    const {position,normal}=geometry.attributes;
    const point=i=>[X+position.getX(i),position.getY(i),position.getZ(i)-23.451];
    for(let i=0;i<position.count;i+=3){
      const z=normal.getZ(i);
      const c=z>.99?(letter===strike?red:white):z>.05?steel:navy;
      front.face(point(i),point(i+1),point(i+2),null,c,z>.99?lamp:metal);
    }
    geometry.dispose();
  }
}

function offices(station){
  const {eco,box,slab,sign}=station;
  // Above the rear service spine the glass leans towards the bay, then
  // flares out again. The recess at 44 m clears the airship's four fans.
  const a=[18.214,-32.83,20.786,14.49,2.32];
  const b=[28.57,-31.32,16.616,12.69,1.93];
  const c=[43.542,-28.15,14.21,9.04,1.714];
  const d=[51.34,-28.23,15.864,10.42,1.883];
  slab(a,b,navy,glass);
  slab(b,c,blue,glass);
  slab(c,d,blue,glass);
  for(const [y,z,w,depth,cut] of [b,c]){
    box(0,y-.274,z,w+.32,.284,depth+.34,navy,metal,cut+.07);
    box(0,y,z,w+.66,.316,depth+.82,pearl,metal,cut+.168);
    box(0,y+.31,z,w+.71,.131,depth+.86,cyan,lamp,cut+.176);
  }
  for(const s of sides){
    // Chamfered vertical mullions, interrupted by the two deck rims.
    for(const [p,q] of [[a,b],[b,c],[c,d]]){
      const rail=([y,z,w,depth,cut])=>[y,z+depth/2,w/2-cut];
      const [[h,j,u],[k,l,v]]=[rail(p),rail(q)];
      const post=(offset,width,color,style)=>{
        slab([h,j,width,.284,0,s*(u+offset)],[k,l,width,.284,0,s*(v+offset)],color,style);
      };
      post(0,.177,steel,metal);
      if(!eco)post(-.164,.036,pearl,lamp);
      const back=([y,z,w,d],width,x)=>[y,z-d/2,width,.355,0,x];
      const m=s*1.204;
      slab(back(p,1.74,m),back(q,1.74,m),slate,vent);
      slab(back(p,.171,m+s*1.101),back(q,.171,m+s*1.101),pearl,metal);
    }
  }
  spires(station);
  monogram(station);
  slab([50.36,-28.969,15.304,10.937,1.58],[51.41,-28.94,19.003,12.981,2.046],pearl,metal);
  box(0,51.405,-28.94,18.897,.189,12.827,cyan,lamp,2.046);
  box(0,51.59,-28.94,18.83,3.521,12.655,navy,crystal,2.046);
  box(0,55.108,-28.94,19.15,.431,12.965,pearl,metal,2.046);
  for(const s of sides){
    const z=-28.94+s*6.356;
    box(0,52.078,z,13.61,2.633,.203,navy,metal,.063);
    sign(0,53.409,z+s*.138,13.347,2.402,s===1?0:Math.PI,s===1?panels.company:panels.brand);
  }
}

function helipad({eco,base,roof,box,detail}){
  const y=56.212,z=-28.944,n=eco?24:48;
  profile(base,[
    [55.531,X,z,5.964,5.964,navy],
    [55.914,X,z,6.894,6.894,navy,metal],
    [56.006,X,z,6.976,6.976,amber,lamp],
    [y,X,z,6.976,6.976,steel,metal],
    [y,X,z,0,0,slate,tarmac]
  ],n);
  roof.ring(0,z,y+.018,6.631,.11,white,lamp,0,n);
  roof.ring(0,z,y+.023,5.201,.21,amber,lamp,0,n);
  roof.panel(0,z,y+.031,2.526,.83,white,lamp);
  for(const s of sides)roof.panel(s*1.72,z,y+.031,.945,4.708,white,lamp);
  // A pair of lift overruns and access stairs stay outside the touchdown
  // circle. Paint the clear approach along the north / south centreline.
  for(const s of sides){
    const x=8.076*s,b=z-2.67*s;
    box(x,55.525,b,2.143,1.492,2.66,slate,vent,.231);
    box(x,57.017,b,2.243,.147,2.764,navy,metal,.268);
    box(x,57.164,b,2.007,.085,2.096,steel,metal,.15);
    box(x,55.548,b+1.348*s,1.243,1.234,.053,navy,metal);
    box(x,56.801,b+1.364*s,1.312,.101,.072,cyan,ice);
    for(let i=0;i<4;i++){
      const step=s*(7.051+.241*i),h=.676-i*.167;
      box(step,55.532,z,.241,h,1.379,slate,metal);
      roof.panel(step,z,55.54+h,.104,1.345,amber,lamp);
    }
    for(const d of sides){
      const bz=z+d*2.365;
      if(d!==-s)box(x,55.539,bz,1.82,.375,1.724,steel,vent,.245);
      roof.strip(d*.749,z+s*5.87,0,z+s*6.272,y+.044,.186,white,lamp);
    }
    detail(()=>{
      for(const d of sides){
        box(x+.433*d,55.931,b+1.413*s,.041,.292,.066,steel,metal);
        for(let i=0;i<5;i++){
          const a=i*.218-.436;
          roof.strip(x+.535*d,b+a,x+.691*d,b+a,57.264,.122,navy,metal);
        }
        const side=z+4.49*d;
        box(s*8.796,55.539,side,.135,.54,.138,steel,metal);
        box(s*8.796,56.079,side,.139,.155,.14,red,beacon);
        for(let i=0;i<5;i++){
          const depth=z+d*(.475+i*.643);
          roof.strip(s*9.244,depth,s*9.493,depth+.334,55.567,.106,amber,lamp);
        }
      }
    });
  }
  for(let i=0;i<12;i++){
    const a=i*circle/12,d=Math.sin(a),s=Math.cos(a);
    box(d*6.81,y,z+s*6.81,.222,.09,.221,cyan,lamp);
    detail(()=>{
      const mark=(r,k)=>[d*r+s*k,z+s*r-d*k];
      if(i%3!==0){
        roof.strip(...mark(5.827,-.428),...mark(5.827,.428),y+.031,.184,amber,lamp);
        roof.strip(...mark(6.223,-.325),...mark(6.223,.325),y+.031,.073,white,lamp);
      }
      for(const k of [-.922,-.377,.377,.922]){
        roof.strip(...mark(6.369,k),...mark(6.463,k),y+.034,.041,navy,metal);
      }
    });
  }
}

export function createHeadOffice(scene,eco,exhibits=[]){
  const geometry=shell(eco);
  const uniforms={
    dusk:{value:0},wet:{value:0},clock:{value:0},sun:{value:new T.Vector3()},
    podium:{value:plinths.map(({x,z,angle,scale})=>new T.Vector4(x,z,Math.cos(angle)/scale,Math.sin(angle)/scale))},
    letters:{value:officeLetters(eco,exhibits)}
  };
  const material=officeMaterial(uniforms);
  const tower=new T.Mesh(geometry,material);
  tower.name='Siège · tour de verre';
  const dragons=chromeDragons(eco,officeMaterial(uniforms,true));
  const {ranges}=dragons.geometry.userData;
  scene.add(tower,dragons);
  return {
    update(t,eye,night,rain,sun,reduced){
      uniforms.clock.value=reduced?0:t;
      uniforms.sun.value.copy(sun);
      uniforms.dusk.value=night;
      uniforms.wet.value=Number(rain)||0;
      const d=dragons.boundingSphere.center.distanceToSquared(eye);
      const level=!eco&&d<42**2?2:d<(eco?54:79)**2?1:0;
      dragons.geometry.setDrawRange(...ranges[level]);
      geometry.setDrawRange(0,d>75**2?geometry.userData.distanceCount:geometry.index.count);
    },
    dispose(){tower.visible=dragons.visible=false;}
  };
}
