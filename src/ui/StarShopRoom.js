import * as T from 'three';
import { shopHeight,shopPoint,staff,services,door } from '../content/StarShop.js';
import { shopPrints,shelfColors } from './StarShopPrints.js';

const {PI:pi,sin,cos,min,max}=Math;
const lacquer=0x8e2533,pine=0xbc7652,gilt=0xcb9b52,wood=0x693832;
const cream=0xfde5bd,ink=0x211c29,umber=0x37232b,glass=0xb5e7ee;
const lamp=0xffefbf,led=0xffefdf;
const Y=shopHeight;

function floors(scene){
  // Join offset, grain and lacquer reflection share the same world units.
  const floor=new T.Mesh(new T.PlaneGeometry(18.6,14.92),new T.ShaderMaterial({
    vertexShader:`
      varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 world;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float seam(float r,float v){
        float w=fwidth(r)+.002;
        return 1.-smoothstep(v-w,v+w,abs(r));
      }
      void main(){
        vec2 p=world.xz;
        vec2 wood=p*vec2(4.,.54);
        wood.y+=floor(wood.x)*.473;
        float id=hash(floor(wood));
        vec2 line=min(fract(wood),1.-fract(wood));
        float groove=max(seam(line.x,.011),seam(line.y,.002))*.28;
        float u=p.x*190.+.58*sin(p.y*8.+id*6.)+1.4*sin(73.*p.x+id)+.55*cos(p.y*2.);
        float ribbon=.06*(sin(u)+sin(.338*u+cos(p.y*5.)))*(1.-smoothstep(0.,2.8,fwidth(u)));
        vec3 col=mix(vec3(.28,.11,.056),vec3(.509,.249,.132),id)*(1.+ribbon-groove);
        float mark=max(abs(p.x)-2.56,abs(p.y)-3.671);
        if(mark<0.){
          // Inlaid mat with two rows of five zones.
          vec2 field=vec2(mod(p.x+.435,.87)-.435,abs(p.y)-1.451);
          float pad=max(abs(field.x)-.366,abs(field.y)-.54);
          float motif=seam(length(p)-.62,.038)+seam(length(p)-.711,.009);
          motif+=seam(abs(abs(p.x)+abs(p.y))-.485,.029);
          motif+=seam(pad,.018)*step(abs(p.x),2.17);
          col=mix(vec3(.111,.006,.02),vec3(.343,.04,.05),abs(p.y)*.253);
          col+=vec3(.45,.232,.064)*(motif*.62+seam(mark+.178,.038)+seam(mark+.12,.009));
          col*=1.+.052*(hash(floor(p*454.))-.5);
        }
        float room=min(8.-abs(p.x),6.287-abs(p.y));
        room=min(room,max(abs(p.x)-1.42,p.y+5.54));
        float shade=.274+.726*smoothstep(-.05,1.56,room);
        vec2 v=normalize(cameraPosition-world).xz;
        vec2 refl=p-v*(4.4/max(.4,cameraPosition.y-world.y));
        float delta=length(refl)-2.916;
        float bounce=1./(1.+6.*delta*delta);
        col+=vec3(.297,.191,.113)*bounce*(mark<0.?.14:1.);
        col*=shade*(.798+.36*exp(-dot(p,p)*.025));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  floor.name='Boutique · parquet et tapis du Club';
  floor.rotation.x=-pi/2;
  scene.add(floor);
}

// A small fixed set of draw calls covers the entire shop, independently
// of the number of items on the shelves. Keep the case glass separate.
function furnishings(scene,eco){
  const groups=new Map();
  const temp=new T.Object3D(),tint=new T.Color();
  function add(x,y,z,w,h,d,color,angle=0,kind='satin',pitch=0){
    temp.position.set(x,y,z);
    temp.rotation.set(pitch,angle,0,'YXZ');
    temp.scale.set(w,h,d);
    temp.updateMatrix();
    if(!groups.has(kind))groups.set(kind,[]);
    groups.get(kind).push([temp.matrix.clone(),color]);
  }
  function finish(){
    const cube=new T.BoxGeometry(1,1,1);
    const round=new T.CylinderGeometry(.5,.5,1,eco?18:32);
    const lit=new T.MeshBasicMaterial({toneMapped:false});
    const surface=eco?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:.36,metalness:.206});
    for(const [kind,batch] of groups){
      const glass=kind==='glass';
      const material=glass?new T.MeshBasicMaterial({transparent:true,opacity:.142,depthWrite:false}):
        kind==='light'||kind==='disc'?lit:surface;
      const mesh=new T.InstancedMesh(kind==='drum'||kind==='disc'?round:cube,material,batch.length);
      mesh.name='Boutique · '+kind;
      for(const [i,[matrix,color]] of batch.entries()){
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,tint.setHex(color));
      }
      scene.add(mesh);
    }
    groups.clear();
  }
  return {add,finish};
}

function shell(add,art,eco){
  add(0,4.84,0,18.42,.205,14.9,cream);
  for(const s of [-1,1]){
    add(0,2.371,s*7.28,18.34,4.76,.18,pine);
    add(s*9.101,2.371,0,.18,4.76,14.6,pine);
    for(const angle of [0,pi/2]){
      const w=angle?13.22:17.44;
      const beam=(offset,y,h,d,tone,type)=>add(s*sin(angle)*offset,y,s*cos(angle)*offset,w,h,d,tone,angle,type);
      const edge=angle?8.7:6.96;
      beam(edge,3.98,1.792,.52,cream);
      beam(edge-.265,3.395,.577,.058,lacquer);
      beam(edge-.29,3.764,.09,.089,gilt);
      beam(edge-.284,3.077,.057,.086,wood);
      beam(edge-.519,4.294,.188,.568,wood);
      beam(edge-.523,4.179,.073,.478,ink);
      beam(edge-.523,4.151,.092,.243,lamp,'light');
    }
    for(let i=0;i<9;i++){
      const z=1.47*(i-4);
      add(s*6.355,4.624,z,3.603,.184,.146,wood);
      add(s*6.355,4.625,z+.734,3.58,.197,.028,gilt);
    }
    add(s*4.519,4.468,0,.312,.563,13.2,wood);
    add(s*4.335,4.239,0,.084,.093,13.2,gilt);
    add(s*4.473,4.196,0,.14,.123,13.2,lamp,0,'light');
    for(let i=-4;i<=4;i++){
      const x=.986*i;
      add(x,4.664,s*5.476,.127,.148,2.51,wood);
      if(!eco)add(x,4.407,s*5.785,.083,.086,.083,ink,0,'drum');
      add(x,4.451,s*5.785,.051,.572,.051,ink,0,'drum');
      const tilt=-s*.78;
      add(x,4.098,s*5.827,.237,.239,.237,ink,0,'drum',tilt);
      add(x,4.007,s*5.916,.203,.026,.203,lamp,0,'disc',tilt);
    }
    add(0,4.546,s*4.379,8.94,.436,.242,wood);
    add(0,4.314,s*4.38,8.94,.084,.122,gilt);
    add(0,4.632,s*1.407,8.94,.117,.037,wood);
    add(s*1.407,4.632,0,.037,.119,8.94,wood);
    for(const t of [-1,1]){
      add(t*8.109,2.367,s*6.391,.867,4.76,.822,wood);
      add(t*7.747,2.375,s*6.061,.144,4.749,.226,gilt);
      add(t*7.758,2.391,s*6.04,.232,4.751,.164,lacquer);
      for(const y of [.23,2.747,3.227,4.133]){
        add(t*8.109,y,s*6.391,.929,.132,.942,gilt);
      }
    }
  }
  for(const [y,w,h,color,kind] of [
    [4.67,7.53,.129,ink],[4.605,7.315,.096,gilt],
    [4.551,6.99,.066,lamp,'disc'],[4.521,6.42,.071,wood],
    [4.474,6.226,.075,cream],[4.408,4.606,.069,ink],
    [4.371,4.227,.079,lamp,'disc'],[4.332,3.954,.077,lacquer],
    [4.293,2.694,.09,gilt],[4.231,2.55,.09,led,'disc']
  ])add(0,y,0,w,h,w,color,0,kind||'drum');
  for(let i=0;i<32;i++){
    const a=pi*i/16;
    add(2.747*sin(a),4.371,2.747*cos(a),.038,.269,.799,wood,a);
  }
  // Lit blades suspended above the two groups of shelves.
  for(const s of [-1,1]){
    const x=s*5.097;
    for(const u of [-1,1])add(x+u*1.169,4.181,-5.549,.036,.824,.036,ink);
    add(x,3.748,-5.549,3.247,1.015,.124,umber);
    art.tile(x,3.748,-5.482,3.157,.943,0,s<0?art.shop:art.brand);
  }
}
function rack(add,art,items){
  const spans=[6.063,6.063,4.515,4.811,2.767,3.368,2.187];
  const shades=[0x213559,0x24334d,0x3e2d36,0x26263b,0x463033,0x24334d,0x272838];
  for(const [index,width] of spans.entries()){
    const packs=items.filter(item=>item.shelf===index);
    const {angle}=packs[0],x=packs.reduce((t,v)=>t+v.x,0)/packs.length;
    const z=packs.reduce((t,v)=>t+v.z,0)/packs.length;
    const c=cos(angle),s=sin(angle);
    const depth=index<2?.431:.874;
    function unit(offset,y,v,w,h,d,color,kind){
      add(x+c*offset+s*v,y,z-s*offset+c*v,w,h,d,color,angle,kind);
    }
    unit(0,1.596,-depth,width,3.192,.21,shades[index]);
    unit(0,.134,-depth*.34,width,.263,depth+.33,umber);
    unit(0,.237,.157,width,.05,.025,gilt);
    unit(0,2.901,-.062,width,.533,.637,wood);
    unit(0,2.876,.26,width-.02,.43,.044,shelfColors[index],'light');
    for(const dir of [-1,1]){
      unit(dir*width*.5,1.561,-depth*.369,.084,3.122,depth+.333,pine);
      unit(dir*width*.5,1.561,.138,.047,3.122,.053,gilt);
      if(index<2)unit(dir*(width*.5-.395),1.267,-depth+.118,.011,1.81,.031,wood);
    }
    if(index<2)for(let k=0;k<6;k++)unit(0,.289+k*.355,-depth+.123,width,.029,.064,wood);
    const labelWidth=min(width-.09,2.042);
    art.tile(x+s*.287,2.88,z+c*.287,labelWidth,.486,angle,art.strip(index));
    const heights=[...new Set(packs.map(item=>item.y))].sort((a,b)=>a-b);
    for(const y of heights){
      const size=max(...packs.filter(p=>p.y===y).map(p=>p.h));
      const lip=y-size*.5-.063;
      unit(0,lip,-depth*.375,width-.026,.125,depth+.305,pine);
      unit(0,lip-.021,.157,width-.01,.064,.043,wood);
      unit(0,lip+.022,.148,width-.026,.027,.014,led,'light');
      unit(0,y+size*.5+.086,-.073,width-.05,.06,.113,lamp,'light');
      if(index<2)unit(0,y+size*.5+.057,-.17,width-.063,.047,.085,ink);
    }
    if(heights.length===1){
      unit(0,.494,-depth*.217,width-.106,.632,depth*.716,umber);
      unit(0,.285,.136,width-.102,.044,.058,gilt);
      for(const dir of [-1,1]){
        unit(dir*width*.249,.532,.119,width*.485,.405,.083,pine);
        unit(dir*width*.249,.594,.188,width*.123,.061,.092,gilt);
        for(let i=0;i<5;i++)unit(dir*width*.25+(i-2)*.159,.44,.173,.091,.022,.03,wood);
      }
    }
    for(const p of packs){
      const {x,y,z,w,h,d,product}=p;
      const body=(v,dy,width,height,depth,color,kind)=>
        add(x+s*v,y+dy,z+c*v,width,height,depth,color,angle,kind);
      body(-d*.5,0,w,h,d,product.kind==='tin'?gilt:ink);
      body(-.022,0,w+.006,h-.002,.039,shelfColors[index]);
      if(index<2){
        body(-.109,h*.521,.049,.043,.388,gilt);
        body(-.001,h*.524,.093,.052,.09,gilt);
        for(const v of [-1,1])body(-.004,v*(h*.5-.01),w+.021,.034,.017,cream);
      }else{
        body(-d*.67,h*.459,w+.009,h*.063,d*.648,shelfColors[index]);
        body(-d*.316,-h*.411,w+.009,h*.041,d*.604,gilt);
      }
      art.tile(x+s*.006,y,z+c*.006,w,h,angle,art.pack(p.index),index<2?1:2);
    }
  }
}

function counter(add,art){
  add(0,1.631,-7.123,3.248,3.275,.19,umber);
  add(0,3.054,-6.795,3.76,1.158,.49,wood);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(.355+i*.286),y=2.771+i*.044;
      add(x,y,-6.501,.279,.069+i*.102,.079,gilt);
      add(x,3.201,-6.487,.134,.069+i*.035,.079,lamp,0,'light');
    }
  }
  for(const side of [-1,1]){
    const x=side*1.103;
    add(x,1.699,-6.861,.973,1.548,.15,gilt);
    add(x,1.699,-6.765,.928,1.486,.103,ink);
    art.tile(x,1.699,-6.703,.883,1.377,0,art.photo(side<0?2:1),2);
    add(side*1.515,1.278,-6.136,.174,2.57,1.21,wood);
    add(side*1.515,1.283,-5.514,.071,2.57,.14,gilt);
    add(side*1.515,2.465,-6.18,.159,.178,1.352,lamp,0,'light');
    add(side*1.515,2.589,-6.18,.226,.143,1.351,ink);
  }
  add(0,.263,-5.854,2.988,.516,.604,wood);
  add(0,.576,-5.942,2.86,.844,.122,ink);
  add(0,.853,-5.622,2.86,.201,.154,glass,0,'glass');
  add(0,.585,-5.543,2.877,.593,.018,glass,0,'glass');
  add(0,.993,-5.824,3.032,.128,.665,wood);
  add(0,1.057,-5.824,3.057,.042,.671,pine);
  add(0,.962,-5.482,3.032,.051,.041,gilt);
  add(0,.911,-5.599,2.838,.074,.071,lamp,0,'light');
  add(0,.222,-5.513,2.9,.396,.087,ink);
  add(0,.269,-5.464,2.846,.249,.062,lacquer);
  art.tile(0,.258,-5.422,1.103,.308,0,art.strip(13));
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.436;
    add(x,.662,-5.711,.378,.538,.093,gilt,0,'satin',-.269);
    art.tile(x,.674,-5.649,.343,.509,0,art.photo(4+i),2,-.269);
  }
  // Customer-facing terminal and a row of card sleeves on the counter.
  add(.99,1.151,-5.774,.549,.162,.322,ink);
  add(.99,1.389,-5.789,.636,.382,.102,ink,0,'satin',-.15);
  art.tile(.99,1.402,-5.734,.574,.318,0,art.service(0),0,-.15);
  for(let i=0;i<5;i++){
    add(-1.211+.115*i,1.147,-5.744,.099,.149,.303,shelfColors[i]);
    add(-1.211+.115*i,1.177,-5.578,.076,.044,.029,cream);
  }
  for(const [i,p] of services.entries()){
    const {x,z,angle,w}=p;
    const f=z+.078;
    add(x,1.541,f,w+.265,2.382,.098,wood);
    add(x,1.541,f-.041,w+.143,2.276,.091,cream);
    add(x,1.541,z,w+.096,2.156,.116,ink);
    art.tile(x,1.554,z-.06,1.412,2.048,angle,art.photo([5,2,7,9,0,8][i]),2);
    art.tile(x,2.89,z-.134,1.629,.447,angle,art.strip(7+i));
    art.tile(x,.199,z-.048,1.462,.328,angle,art.service(i));
    add(x,2.89,z,w+.233,.573,.246,lacquer);
    add(x,2.574,z-.113,w+.233,.052,.132,lamp,angle,'light');
  }
  add(0,1.562,6.84,16.599,3.128,.162,umber);
  for(const sign of [-1,1]){
    add(sign*.768,1.515,6.639,1.52,3.034,.23,ink);
    add(sign*.768,1.69,6.526,1.357,2.497,.128,0x30445b);
    add(sign*.106,1.252,6.393,.087,.513,.11,gilt);
    add(sign*.78,1.7,6.442,1.357,.143,.021,cream);
  }
  art.tile(0,3.519,6.283,3.405,.824,pi,art.board);
  add(0,3.519,6.463,3.599,.928,.308,ink);
  add(0,3.999,6.16,3.754,.064,.096,lamp,0,'light');
  art.tile(0,2.707,6.338,1.753,.472,pi,art.strip(14));
}
export function pickShelf(ray,items){
  const u=new T.Vector3(),v=new T.Vector3();
  let hit=null,best=Infinity;
  for(const item of items){
    const {x,y,z,angle,w,h}=item;
    u.set(sin(angle),0,cos(angle));
    const dot=ray.direction.dot(u);
    if(dot>=-1e-5)continue;
    v.set(x,y+Y,z);
    const r=(u.dot(v)-u.dot(ray.origin))/dot;
    if(r<=0||r>=best)continue;
    ray.at(r,v);
    const dx=(v.x-x)*cos(angle)-(v.z-z)*sin(angle);
    if(Math.abs(dx)>w*.5+.054||Math.abs(v.y-y-Y)>h*.5+.059)continue;
    best=r;hit=item;
  }
  if(ray.direction.y<-.001){
    const r=(Y-ray.origin.y)/ray.direction.y;
    if(r>0&&r<best){
      ray.at(r,v);
      return shopPoint(v.x,v.z);
    }
  }
  return hit;
}

function cursor(scene){
  const geo=new T.BufferGeometry();
  const segments=[];
  for(const x of [-.5,.5])for(const y of [-.5,.5]){
    for(const dir of [-1,1]){
      const a=dir<0?.394:.5,b=dir>0?.416:.5;
      const u=x*2*a,v=y*2*b,w=x*2*(a-.014),h=y*2*(b-.011);
      for(const pt of [[x,y],[u,v],[w,h],[x,y],[w,h],[x*.972,y*.978]])segments.push(...pt,.029);
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(segments,3));
  const box=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,color:0xfff793,toneMapped:false}));
  scene.add(box);
  return (item,time)=>{
    box.visible=!!item;
    if(!item)return;
    const q=.038+.012*sin(4*time);
    box.position.set(item.x+sin(item.angle)*.081,item.y,item.z+cos(item.angle)*.081);
    box.rotation.y=item.angle;
    box.scale.set(item.w+q,item.h+q,1);
  };
}

function showpiece(room,add,exhibits){
  const pivot=new T.Group();
  pivot.position.set(0,3.019,-4.962);
  room.add(pivot);
  // A ceiling-mounted mini-projector above the till, clear of the aisle.
  for(const s of [-1,1])add(s*.648,3.656,-4.962,.024,1.695,.024,gilt);
  add(0,2.788,-4.962,1.579,.168,1.579,umber,0,'drum');
  add(0,2.881,-4.962,1.524,.043,1.524,gilt,0,'drum');
  add(0,2.924,-4.962,1.343,.064,1.343,0x68d4ff,0,'disc');
  add(0,2.963,-4.962,1.246,.061,1.246,ink,0,'drum');
  add(0,2.998,-4.962,1.081,.029,1.081,0x9ae5ff,0,'disc');
  const ready=import('./HologramMonsterModels.js').then(({createHologramMonsterModel:make})=>{
    if(!room.parent)return;
    const dragon=make({id:89631139,attribute:'LIGHT'},{projection:false});
    const bounds=new T.Box3().setFromObject(dragon),size=bounds.getSize(new T.Vector3());
    const scale=min(1.48/size.x,1.27/size.y,1.51/size.z);
    dragon.position.set(-(bounds.min.x+bounds.max.x)*.5*scale,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*.5*scale);
    dragon.scale.multiplyScalar(scale);
    for(const m of dragon.children)m.castShadow=false;
    pivot.add(dragon);
  }).catch(()=>{});
  exhibits.push(ready);
  return t=>{
    pivot.rotation.y=sin(t*.673)*.649-.38;
    pivot.position.y=3.057+.04*sin(t*1.65);
  };
}

export function shelfCamera(p,eye,aim,aspect){
  const item=p.showcase;
  if(item){
    const desk=item===staff;
    const {x,z,angle}=item;
    const c=cos(angle),s=sin(angle);
    const y=desk?1.508:item.y;
    const w=desk?1.591:item.w,h=desk?1.433:item.h;
    const split=aspect>=1.15;
    const field=max(w/(aspect*(split?.415:.858)),h/(split?.696:.379));
    const range=field/(2*Math.tan(24*pi/180));
    const pan=split?field*aspect*.234:0;
    const fall=split?0:field*.249;
    const depth=desk?-.951:0;
    eye.set(x+range*s+c*pan+s*depth,Y+y,z+range*c-s*pan+c*depth);
    aim.set(x+c*pan+s*depth,Y+y-fall,z-s*pan+c*depth);
    eye.y-=fall;
    return;
  }
  const dx=sin(p.yaw),dz=cos(p.yaw);
  const attract=p.aim?.item||p.selection;
  const pitch=attract&&p.selection?Math.atan2(1.644-attract.y,1.88):p.pitch;
  const shoulder=p.first?0:p.selection?1.662:aspect<.85?.584:.729;
  const reach=p.first?0:p.selection?1.806:aspect<.85?2.879:3.162;
  eye.set(p.x+dx*reach+dz*shoulder,Y+1.663+reach*(.204+pitch*.536),p.z+dz*reach-dx*shoulder);
  eye.x=T.MathUtils.clamp(eye.x,-7.883,7.883);
  eye.y=min(Y+3.516,eye.y);
  eye.z=T.MathUtils.clamp(eye.z,Math.abs(eye.x)<1.9?-5.281:-6.237,6.182);
  if(p.selection&&Math.hypot(eye.x-p.x-dx*reach,eye.z-p.z-dz*reach)<1.317){
    eye.x=p.x+dx*reach-dz*shoulder;
    eye.z=p.z+dz*reach+dx*shoulder;
  }
  const delta=Math.hypot(eye.x-p.x,eye.z-p.z);
  const limit=delta<.817;
  if(limit)eye.set(p.x,Y+1.665,p.z);
  const offset=limit?0:shoulder*.56;
  aim.set(p.x-2.95*dx+dz*offset,Y+1.645-2.95*Math.tan(pitch),p.z-2.95*dz-dx*offset);
  if(p.selection&&!limit){
    aim.x=p.selection.x;
    aim.y=Y+p.selection.y;
    aim.z=p.selection.z;
  }
}

export function shopRoom(scene,eco,reduced,exhibits){
  let group,update,sign,spin,refresh,entries,previous,focus;
  function build(items){
    group=new T.Group();
    group.position.y=Y;
    group.name='Boutique du Club';
    scene.add(group);
    const decor=furnishings(group,eco);
    const art=shopPrints(group,eco,items,exhibits);
    floors(group);
    shell(decor.add,art,eco);
    rack(decor.add,art,items);
    counter(decor.add,art);
    spin=showpiece(group,decor.add,exhibits);
    decor.finish();
    sign=cursor(group);
    update=art.finish();
    refresh=art.refresh;
  }
  return {
    draw(open,p,camera,eye,aim,hero,merchant,t){
      if(!open){
        if(group)group.visible=false;
        return;
      }
      if(!group)build(p.items);
      group.visible=true;
      if(focus!==p.items){
        focus=p.items;
        entries=[...focus,staff,door,...services];
      }
      if(previous!==p.mode){
        refresh(p.items);
        previous=p.mode;
      }
      update(t);
      spin(reduced?0:t);
      sign(!p.showcase&&(p.aim?.item||p.active),t);
      shelfCamera(p,eye,aim,camera.aspect);
      hero.root.visible=!p.showcase&&!p.first&&Math.hypot(p.x-eye.x,p.z-eye.z)>.94;
      if(hero.root.visible){
        hero.root.position.set(p.x,Y+.021,p.z);
        hero.root.rotation.y=p.bearing;
        hero.update(t,p.walk,false);
      }
      merchant.root.visible=true;
      merchant.root.position.set(0,Y+.023,-6.523);
      merchant.root.rotation.y=T.MathUtils.clamp(Math.atan2(eye.x,eye.z+6.523),-.657,.657);
      merchant.update(t+.372,undefined,p.showcase===staff);
    },
    pick(ray){return entries&&pickShelf(ray,entries);},
    dispose(){group?.removeFromParent();}
  };
}
