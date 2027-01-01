import * as T from 'three';
import { railLine } from './StarRailService.js';
import { cabin,fitOut } from './StarPassenger.js';
import { grandstand } from './TravellerSeats.js';

const ink=0x14283d, navy=0x214062, steel=0x7087a1, cyan=0x81f1fc, enamel=0xe6e9d8;
const amber=0xffbd5e, brass=0xb57a42, lacquer=0xbc3c45;
const sides=[-1,1], pitch=5.13, doorX=1.69, halfGap=.33;
export const trainCenter=pitch*1.5;
export const fullScale=2.84;
export const doorPositions=Array.from({length:8},(_,i)=>
  ((Math.floor(i/2)-1.5)*pitch+doorX*(i%2?1:-1))*fullScale);

// Cross sections of a carriage, clockwise from the left sill. The two
// driving cabs taper along the track rather than scaling a box.
function body(atPlatform){
  const profile=[[-.62,-.51],[-.76,-.38],[-.76,-.16],[-.70,.30],[-.59,.48],
    [-.37,.56],[.37,.56],[.59,.48],[.70,.30],[.76,-.16],[.76,-.38],[.62,-.51]];
  const tint=[steel,enamel,ink,navy,enamel,enamel,enamel,navy,ink,enamel,steel,ink];
  const vertices=[],colors=[];
  function triangle(a,b,c,paint){
    const color=new T.Color(paint);
    vertices.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
  }
  for(let j=0;j<4;j++){
    // Split the platform side at the doorposts to expose a recessed vestibule.
    const rings=[-2.47,-doorX-halfGap,-doorX+halfGap,doorX-halfGap,doorX+halfGap,2.47].map(x=>[x,1,1,0]);
    if(!j)rings.unshift([-3.95,.32,.11,-.29],[-3.73,.79,.38,-.22],[-3.25,.97,.68,-.14]);
    if(j===3)rings.push([3.25,.97,.68,-.14],[3.73,.79,.38,-.22],[3.95,.32,.11,-.29]);
    let prev;
    for(const [x,w,h,dy] of rings){
      const next=profile.map(([z,y])=>[pitch*j+x,y*h+dy,z*w]);
      for(let i=0;i<profile.length;i++){
        const k=(i+1)%profile.length;
        if(!prev){
          triangle([x+pitch*j,dy,0],next[k],next[i],ink);
          continue;
        }
        if(x===rings.at(-1)[0])triangle([x+pitch*j,dy,0],next[i],next[k],ink);
        if((x===-doorX+halfGap||x===doorX+halfGap)&&i>=7&&i<=9)continue;
        if(atPlatform&&i===8&&x===doorX-halfGap)continue;
        const windshield=(x<=-2.47||x>2.47)&&i>=3&&i<=7&&Math.abs(x)<3.6;
        const paint=windshield?0x1c4868:tint[i];
        triangle(prev[i],next[k],next[i],paint);
        triangle(prev[i],prev[k],next[k],paint);
      }
      prev=next;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const hull=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.29}));
  hull.castShadow=true;
  return hull;
}

// The sliding leaves, door glazing and running lights stay in the same
// two instance buffers as the fixtures. Only the moving entries change.
function carriageDetails(train,eco,atPlatform){
  const batches=[[],[]],dummy=new T.Object3D();
  function part(x,y,z,w,h,d,color,lit=false,tilt=0,roll=0,slide=0,lamp=0){
    dummy.position.set(x,y,z);
    dummy.rotation.set(tilt,0,roll);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    batches[+lit].push({matrix:dummy.matrix.clone(),color:new T.Color(color),slide,lamp});
  }
  for(let j=0;j<4;j++){
    const x=pitch*j;
    if(j<3){
      part(x+pitch*.5,0,0,.2,.79,1.24,ink);
      if(!eco)for(let k=0;k<3;k++)part(x+2.49+k*.068,0,0,.024,.82,1.35,steel);
    }
    part(x,-.505,0,4.76,.11,1.15,navy);
    part(x,.58,0,2.7,.062,.77,steel);
    if(!eco)for(let k=0;k<8;k++)part(x-.76+k*.21,.615,0,.107,.015,.6,navy);
    // A continuous warm saloon behind the openings, with floor, seats,
    // a grab rail on each side and a line of ceiling lights.
    part(x,-.402,.18,4.89,.046,1.18,0x57738b);
    if(!eco||atPlatform){
      part(x,-.373,.492,4.83,.012,.29,0x263e53);
      part(x,-.373,.72,4.83,.013,.047,ink);
    }
    if(!atPlatform){
      part(x,.024,-.44,4.86,.94,.06,0xffd393,true);
      part(x,.122,-.385,4.74,.34,.04,0x354c66,true);
      part(x,-.21,-.25,4.88,.18,.43,lacquer);
    }
    if(!eco&&!atPlatform){
      part(x,-.065,-.345,4.78,.137,.101,0x8f2d3f);
      part(x,-.127,-.099,4.73,.019,.106,0xc45c52);
      for(let k=-4;k<=4;k++)part(x+k*.508,-.107,-.209,.017,.19,.246,0x842e36);
    }
    part(x,.396,.452,4.83,.042,.31,0xfff9c4,true);
    for(const s of sides){
      part(x,.36,.698*s,4.92,.025,.02,cyan,true);
      part(x,.55,.49*s,4.72,.045,.086,enamel,true);
      part(x,-.23,.765*s,2.71,.083,.01,lacquer);
      if(!eco){
        part(x,-.295,.765*s,2.71,.019,.01,amber,true);
        part(x,-.443,.706*s,4.91,.039,.037,steel);
      }
      for(const q of sides){
        const door=x+doorX*q;
        part(door,-.56,.59*s,.82,.16,.12,ink);
        part(door,-.405,.783*s,.79,.036,.086,amber,true);
        for(const leaf of sides){
          const slide=s>0?leaf:0,dx=door+.172*leaf;
          part(dx,.024,.749*s,.336,.884,.041,enamel,false,-s*.124,0,slide);
          part(dx,.132,.761*s,.213,.346,.019,0x233d59,false,-s*.124,0,slide);
          if(!eco||atPlatform){
            part(dx,.14,.775*s,.174,.26,.013,0x468caf,true,-s*.124,0,slide);
            part(dx,-.23,.803*s,.334,.084,.013,lacquer,false,-s*.124,0,slide);
          }
          if(atPlatform&&s>0){
            for(const b of sides){
              part(dx+.116*b,.132,.779,.008,.376,.01,steel,false,-.124,0,slide);
              part(dx,.132+.183*b,.779-.023*b,.234,.008,.008,steel,false,-.124,0,slide);
            }
            part(dx,.24,.769,.172,.028,.004,0x8cc7d7,true,-.124,0,slide);
            part(dx,-.129,.804,.25,.005,.006,navy,false,-.124,0,slide);
            part(dx,-.316,.806,.334,.019,.011,navy,false,-.124,0,slide);
            part(dx,-.357,.814,.32,.014,.012,steel,false,-.124,0,slide);
          }
          if(s>0){
            const rail=atPlatform?.015:.025;
            part(door+.245*leaf,.012,.34,rail,.79,rail,atPlatform?0xcc924d:amber,!atPlatform);
            if(!eco||atPlatform){
              for(const y of [-.365,.355])part(door+.245*leaf,y,.34,.055,.034,.055,ink);
              if(!atPlatform)part(door+.18*leaf,.017,-.332,.042,.171,.048,navy);
              part(dx-.132*leaf,.007,.793*s,.019,.793,.02,ink,false,-s*.124,0,slide);
              part(dx-.069*leaf,-.119,.802*s,.043,.063,.023,amber,true,-s*.124,0,slide);
            }
          }
        }
        part(door,.445,.636*s,.468,.052,.04,amber,true,-s*.59,0,0,s>0?2:0);
        part(x+2.256*q,-.23,.765*s,.416,.083,.01,lacquer);
        if(!eco&&(!atPlatform||s>0))for(const slope of sides)
          part(x+2.246*q,.045,.745*s,.23,.033,.02,amber,true,-s*.125,.85*slope);
      }
      if(atPlatform&&s>0){
        part(x,.257,.711,2.724,.094,.035,ink,false,-.125);
        part(x,-.136,.756,2.724,.071,.036,ink,false,-.125);
        for(let k=0;k<=5;k++){
          const dx=x+(k-2.5)*.535;
          part(dx,.065,.734,.038,.395,.034,navy,false,-.125);
        }
        for(const y of [-.108,.228]){
          part(x,y,.76-y*.125,2.73,.011,.008,steel,false,-.125);
          part(x,y-.01,.76-y*.125,2.73,.009,.009,ink,false,-.125);
        }
        part(x,.294,.724,2.63,.011,.008,cyan,true);
        part(x,-.318,.766,2.71,.012,.008,navy);
        continue;
      }
      for(let k=-2;k<=2;k++){
        const dx=x+k*.532;
        part(dx,.074,.738*s,.453,.322,.03,(atPlatform||(k+j)%4)?0x5086aa:0xe9a767,true,-s*.125);
        part(dx,.182,.742*s,.448,.04,.018,cyan,true,-s*.125);
        if(!eco){
          part(dx,-.052,.77*s,.446,.077,.016,0x2d5272,true,-s*.125);
          part(dx+.097,.095,.758*s,.038,.246,.01,0x8dbfcd,true,-s*.125,-.412);
        }
      }
    }
  }
  for(const s of sides){
    const x=s===-1?0:3*pitch;
    part(x+s*3.93,-.295,0,.08,.113,.43,ink);
    part(x+s*3.975,-.294,0,.018,.036,.39,amber,true,0,0,0,s);
    for(const q of sides) {
      part(x+s*3.747,-.235,q*.445,.102,.107,.283,ink);
      part(x+s*3.798,-.231,q*.446,.065,.065,.263,amber,true,0,0,0,s);
      part(x+s*3.415,-.071,q*.595,.53,.048,.077,amber,true,0,-s*.46,0,s);
      part(x+s*3.096,-.291,q*.74,1.22,.084,.029,lacquer,false,0,-s*.105);
      if(!eco)part(x+s*2.88,.368,q*.262,.73,.021,.047,steel,false,0,-s*.395);
    }
  }
  const moving=[],lights=[],cube=new T.BoxGeometry();
  const meshes=batches.map((items,i)=>{
    const mat=i?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial({metalness:.27,roughness:.34});
    const mesh=new T.InstancedMesh(cube,mat,items.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.name=i?'Monorail lights':'Monorail fittings';
    items.forEach(({matrix,color,slide,lamp},k)=>{
      mesh.setMatrixAt(k,matrix);
      mesh.setColorAt(k,color);
      if(slide)moving.push({a:mesh.instanceMatrix.array,k:k*16+12,x:matrix.elements[12],z:matrix.elements[14],slide});
      if(lamp)lights.push({k,lamp});
    });
    train.add(mesh);
    return mesh;
  });
  const lamp=new T.Color();
  let prevOpen,prevDir,prevStatus;
  return ({dir,open,closing})=>{
    if(prevOpen!==open){
      prevOpen=open;
      for(const {a,k,x,z,slide} of moving){
        a[k]=x+slide*.348*open;
        a[k+2]=z+Math.min(open*4,1)*.056;
      }
      for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true;
    }
    const status=closing?0xff8647:open?0x6dffae:cyan;
    if(prevDir===dir&&status===prevStatus)return;
    prevDir=dir;prevStatus=status;
    for(const {k,lamp:type} of lights){
      lamp.setHex(type===2?status:dir===type?0xfffbcf:0xff3434);
      meshes[1].setColorAt(k,lamp);
    }
    meshes[1].instanceColor.needsUpdate=true;
  };
}

function railway(add,eco){
  for(const s of sides){
    for(const z of [-16.7,-15.4]){
      add('box',s*95,7.6,z,100,.46,.32,ink);
      add('box',s*95,7.62,z+.17,100,.07,.07,cyan,0,true);
    }
    for(let i=48;i<145;i+=12){
      if(i===120)continue;
      // The promenade behind the outer stations is also used by walkers.
      const offset=i===108||i===132?3.04:0;
      add('box',s*i,2.9,-16-offset,.71,8.73,offset?1.54:1.98,steel);
      add('box',s*i,-.98,-16-offset,1.66,1.41,2.8,ink);
      if(offset)add('box',s*i,5.87,-16-offset/2,1.32,4,.54,steel,0,false,.894);
      add('box',s*i,6.97,-16,2.4,.85,2.42,ink);
      add('box',s*i,6.85,-16,2.42,.09,2.44,cyan,0,true);
      if(!offset)for(const q of sides){
        add('box',s*i+q*1.33,5.99,-16,1.33,3.55,.46,steel,Math.PI/2,false,q*.79);
        const z=-16+q;
        add('box',s*i,2.52,z,.411,5.48,.046,navy);
        add('box',s*i,3.013,z+q*.029,.087,3.24,.043,cyan,0,true);
        if(!eco)for(let k=0;k<3;k++)add('box',s*i,.376+k*.21,z+q*.029,.27,.078,.057,brass);
      }
      if(!offset)for(const y of [-.04,5.229])
        add('box',s*i,y,-16,.897,.292,2.24,brass);
    }
    for(let i=1;i<145;i+=3)add('box',s*i,7.37,-16,.34,.15,1.82,steel);
  }
}

function centreAccess(add,label,x,z){
  const white=0xe6e9e3,blue=0x1677a5,face=z+.376;
  const layer=(u,y,v,w,h,d,c,lit=false)=>add('box',x+u,y,z+v,w,h,d,c,0,lit);
  // The pylons and ticket scanners are behind the edge of the walkable
  // square. All other furniture hangs from the deck or lies in the paving.
  for(const s of sides){
    const u=s*2.087;
    layer(u,3.015,-3.15,.42,6.03,.54,white);
    layer(u,.36,-3.064,.49,.72,.554,steel);
    layer(u,3.21,-2.865,.24,4.21,.041,blue);
    layer(u,3.178,-2.833,.047,4.064,.02,cyan,true);
    layer(u,5.975,-1.839,.144,.127,2.788,steel);
    layer(u,5.871,-1.815,.076,.035,2.584,0xdafaff,true);
    layer(u,1.311,-2.882,.61,1.143,.439,navy);
    layer(u,1.485,-2.647,.501,.516,.024,ink);
    layer(u,1.54,-2.627,.423,.221,.011,blue,true);
    layer(u,1.187,-2.613,.281,.042,.022,0x68ffcf,true);
    layer(u-.84*s,6.46,-.19,.105,.694,.112,steel);
    layer(u+.708*s,6.44,-.19,.105,.694,.112,steel);
    layer(s*3.23,5.46,.008,.077,1.396,.683,steel);
    layer(s*3.128,5.45,.351,.062,1.12,.054,cyan,true);
    for(let i=0;i<5;i++){
      const v=-1.349+.304*i;
      layer(s*.895,.038,v,.355,.051,.281,i%2?0xd89a2f:0xc88120);
      for(const d of sides)layer(s*.895+d*.084,.073,v,.052,.025,.225,amber);
    }
    layer(s*1.257,.02,-.427,.057,.032,2.146,white);
    add('box',x+.179*s,.067,z-.318,.47,.02,.113,white,-s*.574,true);
  }
  for(const y of [4.76,6.16]){
    layer(0,y,-.021,6.52,.109,.86,white);
    layer(0,y,.425,6.34,.04,.018,0xe6faff,true);
  }
  layer(0,5.46,0,6.45,1.31,.68,ink);
  layer(-.405,5.46,.371,.038,.989,.06,steel);
  label(x+1.328,5.457,face,3.203,.932,'M03   CENTRE',white);
  layer(0,4.238,0,5.36,.063,.76,steel);
  layer(0,4.194,.036,4.76,.03,.118,0xf1fcff,true);
  layer(0,.019,-.017,2.378,.043,2.157,ink);
  layer(0,.042,.996,2.398,.028,.075,0x87f6f7,true);
  layer(0,.047,-1.052,2.398,.024,.091,blue,true);
  for(let i=-1;i<=1;i++)layer(i*.299,.056,.57,.181,.019,.04,cyan,true);
}

function entrance(add,label,{station:{x,z},title,index},color){
  if(!index)return centreAccess(add,label,x,z);
  for(const s of sides){
    const p=z-3.46;
    const leg=index>2?3.6:2.35;
    for(const dir of sides)add('box',x+7.299*s+dir*1.63,6.518,-13.741,.092,.382,.103,steel);
    add('box',x+s*leg,5.67,z-1.6,.33,4.27,.31,navy,0,false,-.964);
    for(const dy of [0,.62,5.9])add('coin',x+s*leg,dy+.21,p,.39,.39,.39,brass);
    add('column',x+s*leg,3.46,p,.27,6.9,.27,navy);
    add('box',x+s*leg,3.42,p+.27,.083,5,.04,color,0,true);
    add('box',x+s*3.83,5.89,z-.37,.47,3.39,.25,steel,Math.PI/2,false,s*1.06);
    add('box',x+s*(leg+.13),1.03,p+.28,.5,1.46,.36,ink);
    add('box',x+s*(leg+.13),1.44,p+.47,.34,.45,.061,color,0,true);
    add('box',x+s*(leg+.13),.97,p+.47,.19,.05,.058,amber,0,true);
  }
  for(const y of [4.76,6.16])add('box',x,y,z,6.2,.12,1.02,brass);
  add('box',x,5.46,z,5.92,1.32,.68,ink);
  label(x,5.44,z+.352,5.32,.94,title.toUpperCase(),color,0);
  for(const side of sides)add('box',x+side*2.83,5.43,z+.36,.055,1,.05,color,0,true);
  for(const offset of [-1,0,1]) add('star',x+offset,6.47,z+.35,.218,.218,.35,color,0,true);
  add('tube',x,.025,z,1.83,.04,1.83,color,0,true);
  add('tube',x,.052,z,1.72,.03,1.72,ink);
  for(const side of sides)add('box',x+side*.36,.08,z,.95,.018,.17,color,-side*.61,true);
}

// The south platform aligns with all eight doorways on the line. The roof
// cantilevers from the far side to keep the travelling camera lane free.
function platform(add,label,{station:{x},title,index},signs,eco){
  const color=signs[index],width=20.84;
  const box=(dx,y,z,w,h,d,c,lit=false,tilt=0)=>add('box',x+dx,y,z,w,h,d,c,0,lit,tilt);
  box(0,7.2,-15.58,width,.52,4.52,ink);
  box(0,6.84,-15.58,width-.25,.28,4.38,steel);
  box(0,7.68,-14.19,width,.51,1.724,navy);
  box(0,8.003,-14.19,width,.13,1.724,0x51677e);
  for(let i=0;i<16;i++)
    add('tile',x+(i-7.5)*1.3,8.068,-14.19,1.296,.008,1.718,0xa5bed1);
  box(0,7.83,-13.27,width,.083,.061,color,true);
  box(0,7.36,-13.27,width,.073,.18,brass);
  box(0,8.08,-14.84,width,.013,.126,amber,true);
  box(0,8.078,-13.49,width,.014,.078,enamel);
  box(0,8.08,-13.359,width,.085,.14,ink);
  box(0,8.552,-13.359,width,.039,.061,brass);
  box(0,8.523,-13.359,width,.02,.031,color,true);
  for(let i=-6;i<=6;i++)
    box(i*1.713,8.304,-13.36,.053,.5,.068,navy);
  box(0,7.68,-17.38,width,.5,.75,navy);
  box(0,8.034,-17.38,width,.24,.8,steel);
  // A shorter central canopy leaves the stadium's tournament crest clear.
  const shift=index?0:4.89,cover=width-2*shift;
  box(shift,9.85,-16.97,cover+.32,.1,1.68,ink);
  box(shift,9.904,-16.97,cover+.14,.042,1.55,steel);
  box(shift,9.784,-16.13,cover+.34,.097,.06,color,true);
  box(shift,9.78,-17.83,cover+.34,.09,.04,color,true);
  for(let i=-2;i<=2;i++){
    const dx=i*5.09;
    box(dx,6.8,-15.61,.3,.49,4.4,ink);
    box(dx,6.59,-15.6,.126,.09,3.98,color,true);
    if(!index&&i<0)continue;
    box(dx,8.96,-17.57,.14,1.89,.216,ink);
    box(dx,9.59,-17.03,.15,1.16,.114,brass,false,1.237);
    box(dx,9.9,-16.96,.21,.091,1.69,brass);
    box(dx,8.88,-17.45,.052,1.42,.053,color,true);
  }
  for(const s of sides){
    for(const z of [-14.93,-13.43])box(s*10.26,8.37,z,.073,.62,.074,ink);
    box(s*10.26,8.66,-14.19,.078,.073,1.63,color,true);
    if(!index&&s<0)continue;
    box(s*3.76,9.42,-16.71,3.36,.573,.16,ink);
    label(x+s*3.76,9.42,-16.621,3.23,.529,index?title.toUpperCase():'M03   CENTRE',index?color:enamel);
    box(s*3.76,9.16,-16.62,3.65,.042,.053,index?brass:color);
    if(!index){
      for(let j=0;j<7;j++){
        box(j*1.658,9.12,-17.832,.039,1.976,.037,steel);
        box(j*1.658+.83,9.804,-17.81,1.63,.023,.056,0xe6faff,true);
      }
      for(const y of [8.14,9.197,9.704])box(4.79,y,-17.851,11.67,.036,.048,steel);
      for(const k of [-1,1]){
        box(3.76+k*1.34,9.827,-16.73,.024,.334,.023,steel);
        box(3.76+k*1.616,9.398,-16.614,.025,.48,.024,0xf9fcff,true);
      }
    }
  }
  for(let i=0;i<4;i++){
    const dx=(i-1.5)*pitch;
    if(index||dx>0)box(dx,9.714,-17.03,4.28,.116,.21,0xffebb2,true);
    box(dx,8.078,-14.19,.073,.009,1.76,ink);
    if(!eco)for(let k=-2;k<=2;k++)
      box(dx+k,7.56,-13.276,.03,.225,.025,ink);
    for(const s of sides){
      const door=dx+doorX*s;
      box(door,8.078,-14.33,.79,.01,.712,navy);
      box(door,8.09,-14.36,.46,.011,.068,color,true);
      if(!eco)for(const slope of sides){
        add('box',x+door+slope*.09,8.09,-14.54,.268,.012,.056,color,-slope*.697,true);
        box(door+slope*.307,8.083,-14.842,.046,.017,.127,ink);
        for(let i=-1;i<=1;i++)box(door+slope*(.602+i*.115),8.09,-14.84,.048,.017,.072,0xb0682e);
      }
    }
  }
}

// Each station entrance displays the same live line diagram. One instance
// per sign follows the train and changes colour at the door interlock.
function stripMaps(scene,add,signs){
  const screenX=x=>x*.017;
  for(const {station:{x,z},index} of railLine){
    add('box',x,4.471,z,5.17,.472,.617,ink);
    add('box',x,4.495,z+.31,4.15,.048,.03,steel,0,true);
    for(const stop of railLine){
      const mark=x+screenX(stop.station.x);
      add('box',mark,4.495,z+.332,.123,.16,.036,signs[stop.index],0,true);
      if(stop.index===index)add('box',mark,4.301,z+.333,.341,.05,.044,signs[index],0,true);
    }
  }
  const cursor=new T.InstancedMesh(new T.BoxGeometry(.201,.201,.064),
    new T.MeshBasicMaterial({toneMapped:false}),railLine.length);
  const marker=new T.Matrix4().makeRotationZ(Math.PI/4);
  cursor.name='Live line map';
  cursor.frustumCulled=false;
  cursor.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(cursor);
  let prev;
  return ({x,open,closing},eye)=>{
    // The small station ticks vanish at distance with the static batches.
    cursor.visible=!eye||railLine.some(({station})=>
      (station.x-eye.x)**2+(station.z-eye.z)**2+(4.5-eye.y)**2<45**2);
    if(!cursor.visible)return;
    if(prev!==x){
      prev=x;
      railLine.forEach(({station},i)=>cursor.setMatrixAt(i,marker.setPosition(station.x+screenX(x),4.511,station.z+.411)));
      cursor.instanceMatrix.needsUpdate=true;
    }
    cursor.material.color.setHex(closing?0xff8647:open?0x6dffae:0xfffbcf);
  };
}

// Steep walking and free-photo orbits can otherwise enter the underside
// of a platform or pass through the illuminated strip under its sign.
export function limitMonorailCamera(p,eye){
  const z=Math.max(0,Math.abs(eye.z+15.58)-2.46);
  if(z>7&&Math.abs(p.z+15.58)>7)return;
  // Limit only the arm that actually reaches the line. Leave elevated
  // views across the water unchanged on either side of the viaduct.
  const behind=Math.sign(p.z+15.58)===Math.sign(eye.z+15.58);
  const gap=behind?Math.min(z,Math.max(0,Math.abs(p.z+15.58)-2.46)):0;
  let ceiling=6.22;
  for(const {station} of railLine){
    const dx=Math.abs(eye.x-station.x);
    const dp=Math.abs(p.x-station.x);
    const same=(eye.x-station.x)*(p.x-station.x)>0;
    const d=same?Math.min(dx,dp):0;
    if(d<6)ceiling=Math.min(ceiling,3.98+Math.max(0,d-4.1)*1.17);
  }
  eye.y=Math.min(eye.y,ceiling+gap*1.72);
}

// The open doors use the very same upholstery, loop handles and curved
// frames as the first-person carriage. Scale the bays to the row pitch.
function saloon(train,eco,night){
  const {geometry,material}=fitOut(eco,night);
  const bays=new T.InstancedMesh(geometry,material,12);
  const seats=[],occupied=[-1,1,0,1,0,-1,1,-1,0,0,-1,1];
  const shirts=[0x3e5582,0x53756b,0x964f42,0x9a6f42,0x37457c];
  const matrix=new T.Matrix4().makeScale(.47,1,1);
  for(let i=0;i<12;i++){
    const x=Math.floor(i/3)*pitch+(i%3-1)*doorX;
    bays.setMatrixAt(i,matrix.setPosition(x,0,0));
    const side=occupied[i];
    if(side)seats.push({x:x+side*.222,y:-.227,z:-.314,angle:-side*.22,
      size:.338-.015*(i%3),style:i%2,shirt:shirts[i%shirts.length]});
  }
  bays.name='Gare · aménagement des voitures';
  train.add(bays);

  // Reflect the glazed parapet and bands of platform lighting as the
  // camera moves past the windows. The real seats remain visible behind.
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{night},
    vertexShader:`
      varying vec3 eye;
      varying vec2 uv0;
      void main(){
        vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        uv0=uv;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 eye;
      varying vec2 uv0;
      uniform float night;
      void main(){
        vec3 ref=reflect(-normalize(eye),vec3(0.,.124,.992));
        float grazing=pow(1.-abs(ref.z),2.);
        float y=ref.y-.107*uv0.y;
        float xx=ref.x-.14*uv0.x;
        float line=1.-smoothstep(.007,.03,abs(y-.21));
        float bar=1.-smoothstep(.003,.018,abs(fract(xx*3.2)-.5));
        float gloss=1.-smoothstep(.04,.44,abs(xx+y*.5));
        float seal=1.-smoothstep(.464,.497,max(abs(uv0.x-.5),abs(uv0.y-.5)));
        float sky=.26+.3*smoothstep(-.4,.51,y);
        vec3 tint=mix(vec3(.21,.56,.76),vec3(.11,.33,.51),night);
        vec3 color=mix(tint,vec3(.83,.94,1.),.156*bar+.27*gloss+.68*line);
        float opacity=sky+.43*grazing+.32*line+.13*bar;
        gl_FragColor=vec4(color*mix(.56,1.,seal),min(.96,opacity));
      }`
  });
  const windows=new T.InstancedMesh(new T.PlaneGeometry(.532,.333),glass,20);
  windows.name='Gare · reflets des baies';
  matrix.makeRotationX(-.125);
  for(let i=0;i<20;i++){
    const x=Math.floor(i/5)*pitch+(i%5-2)*.535;
    windows.setMatrixAt(i,matrix.setPosition(x,.064,.735));
  }
  train.add(windows);
  return grandstand(train,seats,eco);
}

export function rollingStock(train,eco,night){
  train.add(body(!!night));
  const passengers=night&&saloon(train,eco,night);
  const animate=carriageDetails(train,eco,!!night);
  return (pose,t)=>{animate(pose);passengers?.(t);};
}

export function buildMonorail(add,train,districts,signs,label,scene,eco=false){
  const animate=rollingStock(train,eco);
  railway(add,eco);
  for(const stop of districts){
    entrance(add,label,stop,signs[stop.index]);
    platform(add,label,stop,signs,eco);
  }
  const map=stripMaps(scene,add,signs);
  let room;
  return (pose,eye,passenger)=>{
    train.position.set(pose.x-trainCenter,8.48,-16);
    if(passenger){
      room??=cabin(train,2*pitch,eco,signs);
      room.aim(pose,eye,passenger);
    }else{
      if(room){
        room.dispose();
        room=null;
      }
      animate(pose);
    }
    map(pose,eye);
  };
}
