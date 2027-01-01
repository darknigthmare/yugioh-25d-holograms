import * as T from 'three';
import { visibleBatches } from './StarArchitecture.js';

// The waterfront uses a single instanced shell. Its eight-sided plan
// turns the corners of a curtain wall, tapers a hip roof, or collapses
// the four chamfers to straight seams on a quay. All forms fit the same
// conservative unit box used for culling.
function shell(){
  const pos=[],index=[],uv=[],normal=[];
  const ring=[[-.375,.5],[.375,.5],[.5,.375],[.5,-.375],[.375,-.5],[-.375,-.5],[-.5,-.375],[-.5,.375]];
  for(let i=0;i<8;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%8];
    const a=pos.length/3;
    pos.push(x,-.5,z,u,-.5,v,u,.5,v,x,.5,z);
    for(let j=0;j<4;j++)normal.push(Math.sign(z-v),0,Math.sign(u-x));
    uv.push(0,0,1,0,1,1,0,1);
    index.push(a,a+1,a+2,a,a+2,a+3);
  }
  for(const [x,z] of ring){
    pos.push(x,.5,z);
    normal.push(0,1,0);
    uv.push(x+.5,z+.5);
  }
  for(let i=1;i<7;i++)index.push(32,32+i,33+i);
  // The visible undersides of balconies, awnings and canopies are
  // rectangular. Keep the four corners inside the bevel on lamps.
  for(const [x,z] of [[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]]){
    pos.push(x,-.5,z);
    normal.push(0,-1,0);
    uv.push(x+.5,z+.5);
  }
  index.push(40,42,41,40,43,42);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Int8BufferAttribute(normal,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  return g;
}

const wall=0,glass=1,ribbon=2,home=3,loft=4,plant=5,balcony=6,hip=7;
const mast=8,lamp=9,pier=10,deck=11,terrace=12,garden=13,shop=14,fin=15;
const eave=16,awning=17,tree=18,crown=19,sign=20;
const lanternLight=21,screen=22,balustrade=23,cistern=24,blade=25;
const porcelain=0xf6ebd9,zinc=0x9caebb,iron=0x48576c,slate=0x314560;
const tile=[0x395270,0x325258,0x7d4842,0x394467,0x6a7281];
const panes=[0x487cac,0x336d85,0x7094b9,0x407980,0x4372a9,0x617291];
const stucco=[0xe8d8ae,0xb77b5f,0x818893,0xbed0cd,0xb99f79,0xefe9e2];
const accent=[0xcb4941,0x2d8194,0x394471,0x9d542d,0x30675f];
const both=[-1,1];

// The breakwaters share their centre lines with the water shader and
// the launch route. Keep the two pairs of beacons in their old places.
function waterfront(put,side,a,b,entry,eco){
  const z=side<0?-132:108;
  const dir=b===entry?-1:1;
  const x=entry;
  const w=b-a;
  const mid=(a+b)*.5;
  const edge=z+side*86;
  put(mid,z+side*43,-1.85,w,2.55,86,iron,pier);
  put(mid,z+side*43,.7,w,.156,86,0x8791a0,deck);
  for(const back of [false,true]){
    const bank=back?edge:z,sign=back?side:-side;
    put(mid,bank-sign*.28,.856,w,.548,.62,zinc,pier);
    // Stagger the crane aprons and low defences along the sea face. A
    // continuous underwater toe ties them into the foundation.
    put(mid,bank+sign*.515,-1.84,w,1.26,1.19,slate,pier);
    const n=Math.floor(w/11);
    for(let j=0;j<n;j++){
      const centre=a+(j+.5)*w/n;
      if(back){
        const d=1.89+1.47*Math.sin(j*3.75+.84*side);
        const h=1.89+.31*(j%3);
        put(centre,bank+sign*d*.46,-1.64,w/n-.12,h,d,zinc,pier,0,206);
        if(!eco){
          put(centre,bank+sign*(d+.15),-1.6,.59,2.66,.86,iron,wall,0,151);
          if(d>2){
            put(centre+1.99,bank+sign*1.76,h-1.64,.53,.42,.55,iron,mast,0,135);
            put(centre+1.99,bank+sign*1.76,h-1.22,.75,.19,.72,0xbb8652,mast,0,131);
          }
        }
      }else if(!eco)put(centre,bank,.72,.44,.93,.92,porcelain,wall,0,156);
    }
  }
  put(x+dir*.352,z+side*43,.856,.82,.59,86,zinc,pier);
  put(x-dir*2,z+side*8,-1.7,5.1,2.2,12,slate,pier);
  put(x-dir*1.7,z+side*8,.51,5.7,.32,13.1,zinc,pier);
  put(x-dir*2,z+side*28,-1.7,5.9,1.77,34,iron,pier);
  const u=x-dir*2.7,v=z+side*8.46;
  const paint=dir*side<0?0xc85542:0x317073;
  put(u,v,.83,2.4,.53,2.4,0x445771,wall);
  put(u,v,1.36,1.87,1.7,1.87,paint,mast);
  put(u,v,3.06,1.73,.86,1.73,porcelain,mast);
  put(u,v,3.92,1.61,1.14,1.61,paint,mast);
  put(u,v,5.06,2.07,.27,2.07,0x20304a,mast);
  put(u,v,5.33,1.36,1.21,1.36,dir*side<0?0xff653b:0x4dffcc,lamp);
  put(u,v,6.54,1.8,.31,1.8,0x20304a,mast);
  for(let j=0;j<(eco?2:6);j++)put(x-dir*4.9,z+side*(15+5.73*j),-.36,.74,1.4,.78,0x3c4656,mast,.28);
}

// Each plot has a local frontage (+Z). All upper courses are placed
// relative to the preceding ledge, including on the seaward side.
function building(put,rand,x,z,angle,w,d,floors,kind,eco){
  const c=Math.cos(angle),s=Math.sin(angle);
  const pick=list=>list[Math.floor(rand()*list.length)];
  const side=rand()<.5?1:-1;
  const trim=pick(accent);
  const stone=pick(stucco);
  const facade=kind===glass?pick(panes):kind===ribbon?pick([iron,zinc,porcelain]):stone;
  const gable=kind===loft||kind===shop&&rand()<.71;
  const roof=pick(tile),roofPitch=.116+.173*rand();
  const style=rand(),lantern=rand()<.584;
  const red=rand()<.68?0xff565a:0x61e5ff;
  const level=kind===glass?3.29:kind===ribbon?3.12:2.79;
  const foot=.856;
  // Keep the lobby, setbacks and roof together even at the far clip.
  // Smaller fittings still have their own, shorter detail ranges.
  const top=floors*level+(floors>7?14.1:6.8);
  const bounds={x,z,y:foot+top*.5,radius:.5*Math.hypot(w+2,d+2,top)};
  const outerShop=(kind===shop||kind===loft)&&Math.abs(z+12)>192;
  const rangeLimit=outerShop?218:top<24?273:355;
  function place(dx,dz,y,width,height,depth,color,finish=wall,range=355){
    const main=range>=rangeLimit;
    put(x+dx*c+dz*s,z-dx*s+dz*c,y,width,height,depth,color,finish,angle,
      main?rangeLimit:range,main?bounds:null);
  }
  let y=foot;
  if(floors>5){
    place(0,0,y,w+.43,3.25,d+.46,stone,shop);
    y+=3.25;
    floors--;
  }
  if(kind===home){
    // Recessed windows behind projecting reinforced concrete balconies.
    // The fascia and rail are drawn on the edge of the actual slab.
    place(0,-.346,y,w,level*floors,d-.692,facade,home);
    for(let j=0;j<floors;j++){
      if(eco&&j%2)continue;
      const partial=style<.32;
      const width=partial?w*.68:w+.147;
      place(partial?side*w*.154:0,d*.5-.211,y+j*level,width,1.08,1.097,
        style>.74?trim:style<.33?zinc:porcelain,balcony,eco?111:141);
    }
    if(!eco&&style>.413)place(side*w*.445,.481*d,y,w*.119,floors*level+.49,1.18,trim,fin,185);
    y+=floors*level;
  }else if(kind===glass||kind===ribbon){
    const steps=style<.31?1:style<.76&&floors>=12?3:floors>6?2:1;
    let dx=0;
    for(let j=0;j<steps;j++){
      const n=j===steps-1?floors:Math.ceil(.587*floors);
      const h=level*n;
      place(dx,0,y,w,h,d,facade,kind);
      if(!eco&&j===0&&n>=5){
        const rib=style<.31?w*.171:.46;
        place(dx+side*w*.344,.48*d,y,rib,h+.42,1.55,style<.31?zinc:porcelain,fin,237);
      }
      y+=h;floors-=n;
      place(dx,0,y,w+.32,.42,d+.32,j||style<.51?zinc:porcelain,terrace);
      y+=.42;
      if(j===steps-1)break;
      if(!eco)place(dx-side*w*.39,0,y,w*.124,.55,d*.61,0x507769,garden,179);
      dx+=w*(style>.76?.132:.059)*side;
      d*=.816;w*=style>.76?.681:.812;
    }
    // Move the entire penthouse group with the last setback.
    x+=dx*c;
    z-=dx*s;
    if(style<.31){
      place(0,0,y,w*.973,3.04,d*.969,pick(panes),crown);
      y+=3.04;
      w*=.704;d*=.723;
    }
  }else{
    place(0,0,y,w,level*floors,d,facade,kind);
    if(kind===loft||kind===shop){
      const low=floors===1;
      const shade=y+(low?2.25:2.46);
      place(0,d*.49,shade,w*1.024,.403,1.91,low?trim:roof,awning,178);
      if(!eco){
        if(!low)place(0,d*.5-.121,y+level+.036,w*.89,.842,.846,iron,balustrade,132);
        if(lantern)place(side*w*.327,d*.5+.531,shade-.817,.43,.936,.49,0xef6946,lanternLight,111);
        if(!low&&style<.38)place(-side*w*.456,d*.5+.692,y+2.068,.869,3.211,.441,trim,sign,146);
        if(style>.34){
          place(-side*w*.108,d*.5+.253,shade-.536,w*.522,.69,.124,style>.647?0x284867:trim,screen,124);
          place(-side*w*.108,d*.5+.234,shade+.062,w*.538,.102,.165,iron,fin,131);
        }
      }
    }
    y+=floors*level;
  }
  if(gable){
    const h=.29+Math.min(2.16,roofPitch*d);
    place(0,0,y,w+.93,h,d+.93,roof,hip);
    if(!eco){
      place(0,0,y-.139,w+1.14,.239,d+1.14,iron,eave,189);
      place(0,0,y+h-.07,w*.804,.217,.629,zinc,eave,197);
      if(style>.638)place(-side*w*.24,-.215*d,y+.312,1.84,1.537,1.65,zinc,plant,153);
      else if(style<.346){
        place(-side*w*.211,.246*d,y+.46*h,w*.251,.813,1.66,iron,loft,138);
        place(-side*w*.211,.246*d,y+.46*h+.813,w*.279,.41,1.91,roof,hip,134);
      }
    }
    return;
  }
  if(kind!==glass&&kind!==ribbon){
    place(0,0,y,w+.32,.344,d+.31,porcelain,terrace);
    y+=.344;
  }
  const hut=Math.min(2.65,.546+.079*(y-foot)+style);
  const ax=side*w*.193;
  if(eco&&y<14)return;
  // Alternate rooftop equipment by height and use. Keep the plinth
  // in view a little farther away than the tank it supports.
  const tank=!eco&&y<26&&style<.374;
  if(tank){
    const r=Math.min(w*.317,d*.354,3.08);
    place(ax,0,y,r+.28,.325,r+.28,iron,wall,194);
    place(ax,0,y+.325,r,hut+.243,r,zinc,cistern,189);
    place(ax,0,y+hut+.568,.674,.197,.674,iron,mast,171);
  }else place(ax,0,y,w*.38,hut,d*.48,style>.51?iron:zinc,plant,y>26?355:242);
  if(!eco){
    if(!tank)place(ax,0,y+hut,w*.399,.151,d*.51,zinc,wall,162);
    place(-ax,.077*d,y,w*.29,.39,d*.39,style<.49?0x386d52:slate,style<.49?garden:plant,156);
  }
  if(y>26){
    const h=1.71+rand()*5.13;
    if(!eco&&y>35&&style>.513){
      // Tapered masts on the taller apartment and office blocks.
      for(const s of both)place(ax,.268*d*s,y,.183*w,hut+h*(s===1?.58:.31),.109*d,iron,blade,269);
    }
    place(ax,0,y+hut,.307,h,.307,porcelain,mast);
    place(ax,0,y+hut+h,.328,.6,.328,red,lamp);
  }
}

// Subdivide each strip before placing anything. A separate seed per
// strip keeps the high-rise skyline stable when Eco drops the side lanes.
function district(put,randoms,eco,side,entry,a,b){
  const z=side<0?-132:108;
  const dir=b===entry?-1:1;
  const seed=5101+side*219+dir*573;
  const towards=side<0?0:Math.PI;
  const rand=randoms(seed);
  waterfront(put,side,a,b,entry,eco);
  const border=entry+dir*5.7;
  const left=dir<0?a+2:border,right=dir<0?border:b-2;
  for(let row=0;row<5;row++){
    if(eco&&row===3)continue;
    const depth=[10.4,28,48.6,66,79.18][row];
    const spacing=[13.26,16.3,18.42,13.4,11.38][row];
    const n=Math.floor((right-left)/spacing),pitch=(right-left)/n;
    for(let i=0;i<n;i++){
      const front=row===0||row===4;
      const dice=randoms(seed+row*71693+i*919);
      const x=left+(i+.5)*pitch;
      const v=z+side*(depth+(dice()-.5)*(front?1.29:2.92));
      const d=[9.42,12.41,13.55,9.52,7.26][row]-.76*dice();
      const w=pitch-(i%4?2.36:3.88)-1.59*dice();
      const twist=.059*(dice()-.5);
      const near=Math.abs(x-entry)<21;
      let kind,floors;
      if(row===4){
        kind=i%5?loft:shop;
        floors=1+Math.floor(dice()*2.38);
      }else if(row===0||row===3){
        kind=dice()<.69?home:shop;
        floors=2+Math.floor(dice()*(kind===home?5.3:2.4));
      }else{
        const centre=side<0?Math.cos(.044*(x+53))+.55*Math.cos((x-14)*.139):Math.cos(.057*(x-83));
        const district=.39+.66*dice()+.227*centre;
        const height=side<0?19:13;
        const high=row===2?height:height*.63;
        floors=Math.max(4,Math.min(height,Math.round(district*high)));
        kind=dice()<.598?glass:ribbon;
      }
      if(near){
        floors=Math.min(floors,row===2?8:4);
        kind=front?loft:home;
      }
      const quay=near&&!front;
      const angle=quay?-dir*Math.PI/2+twist:towards+twist+(row===4||row===3?Math.PI:0);
      building(put,dice,x,v,angle,quay?d:w,quay?w:d,floors,kind,eco);
      if(!eco&&front&&i%3!==1){
        const px=x+.476*pitch,pz=v+side*(row===0?-3.88:3.37);
        const h=2.06+1.79*dice();
        put(px,pz,.856,.254,h,.243,0x554036,mast,0,174);
        put(px,pz,.231+h,2.48,h*.691,2.59,0x357361,tree,0,168);
        put(px-.617,pz+.521,.043+h,1.97,h*.458,1.96,0x507d4f,tree,.32,133);
        put(px+.571,pz-.561,.52+h,1.83,h*.476,1.97,0x547b55,tree,.19,133);
        put(px-.317,pz-.147,h*1.372,1.78,h*.461,1.86,0x598959,tree,.47,144);
      }
    }
  }
  // Mooring bollards, shore power and the little parked service kiosks
  // are below the eye line towards the centre of town.
  for(let i=0;i<9;i++){
    const v=z+side*(4.2+i*9.39);
    if(i>1&&!eco){
      put(entry+dir*1.595,v,.856,.16,2.95,.16,iron,mast,0,145);
      put(entry+dir*1.595,v,3.806,.41,.61,.41,0xffddb5,lamp,0,141);
    }
    if(i%3===2)put(entry+dir*4.74,v,.856,2.39,1.97,4.62,zinc,plant);
    if(!eco)put(entry+dir*1.37,v+2.39,.856,1.28,.75,2.48,0x356255,garden,0,105);
  }
  if(!eco)for(let i=4;i<b-a-3;i+=8){
    const x=entry+dir*i;
    put(x,z+side*83.3,.856,3.2,.83,.73,0x31534e,garden,0,114);
    if(rand()<.4)put(x+2,z+side*84.2,.856,.71,.99,.67,0x856958,mast,0,105);
  }
}

function flanks(put,randoms,eco,side){
  const angle=side*Math.PI*-.5;
  put(side*185,-12,-1.7,38,2.401,240,iron,pier);
  put(side*185,-12,.701,38,.155,240,0x8394ae,deck);
  // Downtown already fills x = 162..196 at the two stations. Reserve
  // its four footprints, then continue both shorelines beyond them.
  const ranges=[[175.32,-130,-34,11.1],[175.32,36,106,11.1],
    [195.02,-129.3,-21,13.24],[195.02,23,105,13.24],[173.17,-32,21,6.91],[199.846,-21,22,6.34]];
  for(const [j,[x,first,last,d]] of ranges.entries()){
    const n=Math.floor((last-first)/13.8),pitch=(last-first)/n;
    for(let i=0;i<n;i++){
      const rand=randoms(793+side*83+j*17599+i*573);
      const z=first+(i+.5)*pitch;
      const office=j===2||j===3||j===5;
      const kind=office?(i%3?glass:ribbon):i%3===1?shop:home;
      const floors=office?Math.floor(6.6+7.86*rand()):Math.floor(2.42+3.46*rand());
      building(put,rand,x*side,z,angle,pitch-2.85,d,floors,kind,eco);
    }
  }
}

const fields=/* glsl */`
  varying vec3 world;
  varying vec2 metres;
  varying vec2 grid;
  flat varying vec2 bar,span;
  flat varying vec3 paint,wall,N;
  flat varying float finish,seed,detail;
  uniform vec3 lightDir;
  uniform float night,rain;
`;
const vertex=/* glsl */`
  ${fields}
  void main(){
    paint=instanceColor;
    finish=floor(paint.r);
    paint.r=fract(paint.r)*1.003922;
    vec3 width=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    seed=fract(instanceMatrix[3].x*.5667+instanceMatrix[3].z*.1386);
    // Measure against the near edge of a cell so long seawalls keep
    // their seams when their centre is far out of the picture.
    #ifndef ECO
      float reach=length(cameraPosition-instanceMatrix[3].xyz)-.5*length(width);
      detail=1.-smoothstep(66.,119.,reach);
    #endif
    vec3 local=position;
    vec3 n=normal;
    float cut=0.;
    #ifndef ECO
      // The same mesh covers a lantern post and a 60 m tower. Limit
      // bevel size in metres so parapets meet the walls below.
      float radius=min(width.x,width.z);
      if(finish==${glass}.)cut=radius*(.089+.222*seed);
      else if(finish==${ribbon}.)cut=radius*.079;
      else if(finish==${terrace}.)cut=radius*.051;
      else if(finish==${lamp}.||finish==${mast}.||finish==${lanternLight}.||finish==${cistern}.)cut=radius*.293;
      else if(finish==${tree}.||finish==${garden}.||finish==${crown}.)cut=radius*.298;
      else if(finish==${hip}.)cut=.213;
      if(abs(position.x)<.49)local.x=sign(local.x)*(.5-cut/width.x);
      if(abs(position.z)<.49)local.z=sign(local.z)*(.5-cut/width.z);
      if(normal.y<0.)local.xz*=1.-cut/width.xz;
    #endif
    if(finish==${hip}.){
      if(position.y>0.)local.xz*=vec2(.714,.092);
      n.y+=dot(abs(n.xz)*width.xz,vec2(.143,.454))/width.y;
    }
    if(finish==${crown}.){
      if(position.y>0.)local.xz*=.76;
      n.y+=.12*dot(abs(n.xz),width.xz)/width.y;
    }
    if(finish==${awning}.){
      local.y=.48*local.y-.46*local.z;
      n.z+=.46*normal.y*width.y/width.z;
    }
    #ifndef ECO
    if(finish==${blade}.&&position.y>0.)local.xz*=vec2(.27,.732);
    if(finish==${tree}.){
      // Stagger the meeting edges of neighbouring clusters. Sampling
      // from local position keeps side and cap vertices watertight.
      float knot=sin(21.*position.x+16.*position.z+seed*137.);
      local.xz*=position.y>0.?.593+.138*knot:.874+.125*knot;
      local.y=.768*local.y+.183*position.x*position.z+.069*knot;
      n.y+=normal.y==0.?.533:0.;
    }
    if(finish==${garden}.&&position.y>0.)local.xz*=.77;
    #endif
    vec4 p=instanceMatrix*vec4(local,1.);
    world=p.xyz;
    N=normalize(mat3(instanceMatrix)*(n/width));
    bool chamfer=abs(normal.x*normal.z)>.1;
    float w=normal.x==0.?width.x:width.z;
    span=abs(normal.y)>.5?width.xz:vec2(chamfer?max(.001,cut*1.414):w-2.*cut,width.y);
    metres=abs(normal.y)>.5?(local.xz+.5)*span:uv*span;
    bool tower=finish==${glass}.||finish==${crown}.;
    bool office=finish==${ribbon}.;
    bool home=finish==${home}.;
    vec2 pitch=vec2(tower?1.33:office?1.67:finish==${shop}.?1.91:2.19,tower?3.29:office?3.12:2.79);
    grid=metres*max(vec2(1.),floor(.5+span/pitch))/span;
    bar=tower?vec2(.032,.069):office?vec2(.043,.144):home?vec2(.113,.17):vec2(.096,.168);
    float direct=max(0.,dot(N,lightDir));
    vec3 sun=mix(vec3(1.,.98,.914),vec3(.296,.376,.663),night);
    sun+=vec3(.211,.046,-.108)*(1.-abs(night*2.-1.));
    wall=paint*sun*(.57+.511*direct+.264*N.y);
    if(finish==${lamp}.)wall=paint*(1.12+.295*night);
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }
`;

const facade=/* glsl */`
  uniform sampler2D noiseMap;
  ${fields}
  float band(float distance,float halfWidth,float aa){
    return clamp(.5+(halfWidth-abs(distance))*(.5/aa),0.,1.);
  }
  // Keep the grid and the lit-room mask identical across LODs. Subpixel
  // blinds, lacquered frames and simulated interiors fade out together.
  vec3 windows(vec3 sky,float evening){
    bool curtain=finish==${glass}.||finish==${crown}.;
    bool office=finish==${ribbon}.;
    bool house=finish==${home}.;
    bool shop=finish==${shop}.;
    bool home=house||finish==${loft}.;
    vec2 cell=fract(grid);
    vec2 edge=min(cell,1.-cell);
    vec2 aa=clamp(.489*fwidth(grid),vec2(.003),vec2(.409));
    vec2 bars=smoothstep(bar-aa,bar+aa,edge);
    float pane=bars.x*bars.y;
    float random=texture2D(noiseMap,(floor(grid)+.5)/64.+vec2(seed),-8.).a;
    float lit=smoothstep(.689-.238*night,.73-.234*night,random);
    vec3 lamp=mix(vec3(.614,.854,1.),vec3(1.,.693,.331),step(.667,random));
    lamp*=lit;
    float shadow=1.-.493*smoothstep(.626,.87,cell.y);
    vec3 glass=mix(sky,paint,curtain?.431:.176)*(.86+.147*random)*(1.-.426*night);
    vec3 room=vec3(.064,.118,.181)*(1.-.56*night);
    float reflectivity=(curtain?.854:office?.622:.389)-.149*night;
    vec3 glow=lamp*(.137+.749*night+.217*evening);
    vec3 paneTint=sky*((home||shop)?.067:0.);
    vec3 banding=wall*(.881+.133*smoothstep(.096,.239,cell.y));
    vec3 glassTint=glass*(.471+.436*smoothstep(1.,17.,world.y));
    vec3 window=mix(room,glassTint,reflectivity)*shadow+paneTint+glow;
    vec3 flatColor=mix(banding,window,pane);
    #ifdef ECO
      if(home||shop){
        float frame=band(cell.x-.5,.024,aa.x);
        float rail=band(cell.y-.34,.024,aa.y);
        flatColor=mix(flatColor,wall,.69*pane*max(frame,rail));
        flatColor*=.69+.317*smoothstep(.19,.328,metres.y);
      }
      return flatColor;
    #else
    if(detail<=0.)return flatColor;
    vec3 refl=reflect(normalize(world-cameraPosition),N);
    float sun=pow(max(0.,dot(refl,lightDir)),76.);
    glass+=vec3(.92,.675,.47)*sun*(1.-night)*(1.-rain);
    vec3 body=wall;
    float direct=max(0.,dot(N,lightDir));
    // Neighbouring skylines reflected in the lower glass, with
    // venetian blinds and small fluorescent strips further inside.
    float sector=floor(19.*refl.x+11.*refl.z+seed*3.);
    float high=.151+.173*fract(.461*sector+seed*338.);
    float view=smoothstep(high-.015,high+.022,refl.y+.017*world.y+.035*random);
    float blinds=step(.551,random)*smoothstep(.94-.77*random-aa.y,.963-.77*random+aa.y,cell.y);
    room+=blinds*vec3(.363,.43,.472)*(.731-.48*night);
    float trim=band(cell.x-bar.x,.019,aa.x)*bars.y;
    body+=vec3(.161,.179,.19)*trim*direct;
    float shade=band(cell.y-.772,.034,aa.y);
    room+=lamp*(.327+.31*night)*shade;
    if(home||shop){
      float inner=band(cell.x-.5,.021,aa.x);
      float casing=band(cell.y-.33,.021,aa.y);
      float slat=band(fract(cell.x*6.)-.5,.071,6.*aa.x);
      float screen=step(.67,random)*slat*.639;
      float reveal=max(inner,.799*casing);
      pane*=1.-.823*max(reveal,screen);
      body*=1.-.412*reveal;
      float bevel=band(cell.y-bar.y,.034,aa.y)*bars.x;
      body+=vec3(.254,.227,.183)*bevel;
      // Sliding doors in deep timber reveals. A thin ghost of the
      // sky in the glass remains visible over the opaque paper.
      float frame=band(edge.x-bar.x,.019,aa.x)*bars.y;
      float panel=band(edge.y-bar.y,.023,aa.y)*bars.x;
      float satin=smoothstep(.02,.07,abs(cell.y-.699));
      room+=vec3(.263,.251,.193)*step(.38,random)*(.28+.26*night)*satin;
      room+=vec3(.053,.081,.099)*(.68+.32*cos(4.21*grid.y));
      body*=1.-.56*max(frame,panel);
    }
    glass*=mix(vec3(.214,.315,.448),vec3(1.),view);
    window=mix(room,glass,reflectivity)*shadow+paneTint+glow;
    body*=.881+.133*smoothstep(.096,.239,cell.y);
    vec3 col=mix(body,window,pane);
    if(home||shop){
      float eave=1.-smoothstep(.0,.208,span.y-metres.y);
      float base=1.-smoothstep(.276,.409,metres.y);
      col*=1.-.479*eave-.447*base;
    }
    if(house||office){
      float lip=band(cell.y-.14,.027,aa.y);
      float dark=band(cell.y-.94,.062,aa.y);
      col=col*(1.-.392*dark)+vec3(.152,.163,.158)*lip;
    }
    if(shop||finish==${loft}.){
      float front=1.-smoothstep(2.42,2.72,metres.y);
      float lintel=band(metres.y-2.31,.28,aa.y*2.7);
      float beam=band(edge.x,.039,aa.x);
      vec3 wood=mix(vec3(.372,.218,.173),vec3(.148,.224,.299),step(.51,seed));
      col=mix(col,wood,.632*max(front*beam,lintel));
      float doorway=band(metres.x-.5*span.x,.93,aa.x*2.15);
      float stepLight=band(metres.y-.197,.12,aa.y*2.55);
      float plank=band(fract(metres.x*4.)-.5,.152,aa.x*5.);
      col=mix(col,wood*(1.+.204*plank),.471*front*doorway);
      col+=.194*stepLight*doorway;
      if(shop){
        vec3 stripe=mix(vec3(.66,.192,.173),vec3(.054,.479,.568),step(.46,seed));
        float strip=band(metres.y-2.36,.188,aa.y*2.7);
        col=mix(col,stripe*(.94+.37*night),strip);
      }
    }
    return mix(flatColor,col,detail);
    #endif
  }
`;
const surfaces=/* glsl */`
  #ifndef ECO
    // A harbour emblem for the door hangings. Use metric strokes so
    // it stays readable on the narrow, vertical hanging sign, too.
    float crest(vec2 p,float aa){
      p*=2.02;
      float radius=length(p);
      float stroke=band(radius-.41,.037,aa);
      float u=band(p.x,.047,aa)*band(p.y,.209,aa);
      float v=band(p.y-.127,.037,aa)*band(p.x,.193,aa);
      float arc=band(length(p-vec2(0.,-.011))-.229,.043,aa)*step(p.y,-.097);
      return max(max(u,v),max(stroke,arc));
    }
  #endif
  vec3 service(vec3 base,vec3 sky){
    if(finish==${lamp}.)return base;
    #ifdef ECO
    if(finish==${pier}.){
      float joint=band(fract(metres.x*.499)-.5,.027,max(.004,fwidth(metres.x)*.27));
      return base*(.928-.329*joint);
    }
    #else
    if(detail>0.){
      vec2 aa=clamp(.554*fwidth(metres),vec2(.002),vec2(.42));
      vec2 edge=min(metres,span-metres);
      if(finish==${pier}.){
        float y=world.y;
        float toe=smoothstep(-.883,-.79,y);
        float joint=band(fract(metres.x*.499)-.5,.027,aa.x*.5);
        float rail=band(edge.y,.084,aa.y);
        base*=.719+.293*toe-.267*joint+.413*rail;
        vec3 noise=texture2D(noiseMap,world.xy*.032+world.zy*.019).rgb;
        float seam=band(fract(metres.y*3.)-.5,.076,aa.y*3.);
        float tie=band(fract(metres.x*1.498)-.5,.056,aa.x*1.498);
        base*=.768+.235*noise.x+.237*noise.z-.187*tie*seam;
        base+=vec3(.051,.082,.047)*smoothstep(.493,.687,noise.y)*(1.-smoothstep(-.653,.271,y));
        if(N.y>.9)base*=.94;
      }else if(finish==${deck}.){
        // Service lanes, shallow gutters and the centre paint on asphalt.
        float across=step(edge.y,edge.x);
        float kerb=min(edge.x,edge.y);
        float road=band(kerb-3.13,1.58,aa.x);
        float mark=band(kerb-3.13,.061,aa.y);
        float dash=band(fract(mix(metres.y,metres.x,across)*.242)-.5,.295,aa.x*.231);
        base*=.646-.224*road+.31*smoothstep(.71,.83,kerb)*(1.-smoothstep(.98,1.16,kerb));
        base+=.514*dash*mark;
        vec2 tiles=abs(fract(metres*1.43)-.5);
        float joint=band(min(tiles.x,tiles.y),.023,min(aa.x,aa.y));
        base*=1.-.129*joint*(1.-road);
        float verge=band(abs(kerb-3.13)-1.51,.082,aa.x);
        base+=vec3(.482,.487,.364)*verge;
        base*=.691+.312*smoothstep(.125,1.057,kerb);
        base*=1.-.311*smoothstep(4.213,5.896,kerb);
      }else if(finish==${balcony}.||finish==${balustrade}.){
        if(N.y>.5)return base*.594;
        float h=metres.y/span.y*1.08;
        float tile=band(h-.41,.185,aa.y);
        float rail=band(h-.817,.173,aa.y);
        float post=band(fract(metres.x*.711)-.5,.067,aa.x*.711);
        base=mix(base,sky*.419,rail*(1.-post));
        base*=.67+.34*tile+.622*band(h-1.024,.073,aa.y);
        if(finish==${balustrade}.){
          float slat=band(fract(metres.x*4.86)-.5,.152,aa.x*4.86);
          base=mix(base,base*.459+.034,.69*slat);
          base+=.169*band(edge.y,.052,aa.y);
        }
      }else if(finish==${terrace}.){
        float rim=band(min(edge.x,edge.y),.296,aa.y);
        base*=N.y>.5?.707+.366*rim:.581+.62*band(metres.y-.33,.121,aa.y);
      }else if(finish==${hip}.){
        vec2 scale=vec2(2.94,1.89);
        vec2 roof=vec2((world.x+world.z)*.99,world.y);
        vec2 rib=smoothstep(vec2(.05)-aa*scale,vec2(.05)+aa*scale,abs(fract(roof*scale)-.5));
        base*=.773+.22*rib.x+.14*rib.y+.385*band(edge.x,.171,aa.x);
        base+=.119*band(edge.y,.122,aa.y);
      }else if(finish==${tree}.||finish==${garden}.){
        vec3 grain=texture2D(noiseMap,(world.xz+world.yy*.913)*.049).rgb;
        float leafy=smoothstep(.29,.746,grain.z+.133*grain.x);
        float crown=smoothstep(.17,.976,metres.y/span.y);
        base*=.552+.662*leafy+.214*crown;
        base+=vec3(.084,.141,.032)*grain.y*crown;
        vec3 buds=texture2D(noiseMap,world.xz*.119+world.yy*.157).rgb;
        float leaves=smoothstep(.329,.757,buds.z);
        base*=.78+.384*leaves;
        base+=vec3(.159,.211,.047)*leaves*leafy;
      }else if(finish==${awning}.){
        float fold=band(fract(3.43*metres.x)-.5,.063,3.43*aa.x);
        base*=1.-.394*fold;
      }else if(finish==${lanternLight}.){
        float collar=band(edge.y,.098,aa.y);
        float rib=band(fract(14.*metres.y)-.5,.136,aa.y*14.);
        base=mix(paint*(1.09+.34*night),vec3(.151,.094,.084),collar);
        base*=1.-.23*rib-.19*band(edge.y,.19,aa.y);
      }else if(finish==${sign}.){
        vec2 p=metres/span;
        float line=band(edge.x,.067,aa.x);
        vec2 q=vec2(p.x-.5,fract(4.*p.y)-.5);
        float mark=crest(q*1.393,2.1*aa.x);
        base+=vec3(.943,.839,.689)*mark+.321*line;
        base*=.84+.27*night;
      }else if(finish==${screen}.){
        vec2 q=vec2(fract(5.*metres.x/span.x)-.5,metres.y/span.y-.5);
        float stripe=band(q.x,.028,aa.x);
        float mark=crest(q,aa.x*1.57);
        base*=.771+.119*cos(q.x*13.961)+night*.23;
        base+=vec3(.879,.736,.589)*mark;
        base*=1.-.392*stripe;
      }else if(finish==${cistern}.){
        float strip=band(edge.y,.097,aa.y)+band(metres.y-.5*span.y,.057,aa.y);
        float seam=band(edge.x,.029,aa.x);
        base*=.941-.478*strip+.219*seam;
      }else if(finish==${blade}.){
        float trim=band(edge.x,.077,aa.x);
        base+=vec3(.42,.645,.681)*trim;
      }else if(finish==${plant}.){
        float louver=band(fract(4.*metres.y)-.5,.141,aa.y*4.);
        float stripe=step(.24,edge.x)*step(.096,edge.y);
        base*=1.-.568*louver*stripe;
        if(N.y>.7)base+=.1*(1.-stripe);
      }else if(finish==${fin}.){
        base*=.64+.456*smoothstep(.0,.155,edge.y);
        base+=.208*band(edge.x,.058,aa.x);
      }
      return base;
    }
    #endif
    if(finish==${terrace}.)return base*(N.y>.5?.79:1.04);
    if(finish==${plant}.)return base*.81;
    if(finish==${deck}.)return base*.433;
    if(finish==${pier}.)return base*.889;
    if(finish==${balcony}.)return base*(N.y>.5?.607:.875);
    return base;
  }
  void main(){
    float evening=1.-abs(night*2.-1.);
    float high=smoothstep(.62,24.,world.y);
    float contact=.662+.154*smoothstep(.92,3.98,world.y)+.184*high;
    vec3 sky=mix(vec3(.669,.843,.966),vec3(.132,.182,.316),night);
    sky+=evening*vec3(.248,.038,-.049);
    sky=mix(sky,seaHaze(night,rain),rain*.626);
    vec3 col;
    if(N.y<-.92)col=wall*.813;
    else if(N.y<.92&&((finish>=${glass}.&&finish<=${loft}.)||finish==${shop}.||finish==${crown}.))
      col=windows(sky,evening);
    else col=service(wall,sky);
    if(finish!=${lamp}.)col*=contact;
    float dist=length(world-cameraPosition);
    float far=smoothstep(35.,311.,dist);
    float mist=.061+.731*far+rain*(.232-.131*far);
    vec3 air=mix(vec3(.669,.802,.916),vec3(.148,.147,.297),night);
    air+=vec3(.219,.048,-.015)*evening;
    air=mix(air,seaHaze(night,rain),rain*.55);
    if(finish==${lamp}.)mist*=.334;
    col=mix(col,air,mist);
    gl_FragColor=vec4(col,1.);
  }
`;

export function shoreDistricts(scene,uniforms,eco,{mouth,haze,randoms}){
  const list=[],pose=new T.Object3D();
  function put(x,z,y,w,h,d,rgb,kind,heading=0,range=355,bounds){
    pose.position.set(x,y+.5*h,z);
    pose.scale.set(w,h,d);
    pose.rotation.y=heading;pose.updateMatrix();
    // The integer part selects the finish. Keep all eight bits of the
    // red channel in the fraction. No extra instance stream or atlas.
    const color=new T.Color().setRGB(kind+(rgb>>16)/256,((rgb>>8)&255)/255,(rgb&255)/255);
    const volume=bounds||{x,y:y+.5*h,z,radius:.5*Math.hypot(w,h,d)};
    list.push({...volume,color,matrix:pose.matrix.clone(),range});
  }
  for(const side of both){
    const [left,right]=mouth(side);
    district(put,randoms,eco,side,left,-192,left);
    district(put,randoms,eco,side,right,right,192);
    flanks(put,randoms,eco,side);
  }
  const material=new T.ShaderMaterial({
    uniforms,toneMapped:false,defines:{ECO:eco},
    vertexShader:vertex,fragmentShader:haze+facade+surfaces
  });
  const geometry=eco?new T.BoxGeometry():shell();
  return visibleBatches(scene,[{geometry,material,list,name:'Far shore',renderOrder:70}]);
}
