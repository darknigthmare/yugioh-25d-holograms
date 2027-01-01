import * as T from 'three';
import { badges } from '../content/StarCircuit.js';
import { valleys } from '../content/StarValley.js';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';

const finishes={
  classic:[0x63293d,0xe4a452,0xffe6a1],
  'tribute-investment':[0x873215,0xffbb39,0xffbd3d],
  'ritual-balance':[0x125852,0x68cead,0x66ffbf],
  'three-dragons':[0x25399b,0x76adf7,0x8ddfff],
  'synchronization':[0x536e87,0xeeeef1,0x96ffc9],
  'rank-four':[0x221b45,0xb277f7,0xffca61],
  'link-exchange':[0x094996,0x45dffc,0xff6664]
};

const sides=[-1,1],tau=Math.PI*2;
const white=0xffffff,thread=0xe6be86,ink=0x111629,blue=0x203758;
const hide=3,edging=4;
const starSeats=Array.from({length:10},(_,i)=>({x:(i%5-2)*.214,y:i>=5?-.728:-.352}));
const gemSeats=valleys.map((v,i)=>({x:(i-(valleys.length-1)/2)*.181,y:-1.061,color:v.hue}));

// Separate painted materials in the close-up share a single indexed
// mesh. The broad soft lights on the leather become narrow reflections
// on the bevels, including when a film is replayed with a different skin.
function atelier(eco){
  return new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    uniforms:{leather:{value:new T.Color()},alloy:{value:new T.Color()},time:{value:0}},
    vertexShader:`
      attribute vec4 finish;
      varying vec3 pos,N,E;
      varying vec4 coat;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        pos=position;
        coat=finish;
        N=normalMatrix*normal;
        E=-mv.xyz;
      }`,
    fragmentShader:`
      uniform vec3 leather,alloy;
      uniform float time;
      varying vec3 pos,N,E;
      varying vec4 coat;
      float grain(vec2 q){
        vec3 a=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 eye=normalize(E);
        vec3 n=normalize(N);
        if(dot(n,eye)<0.)n=-n;
        vec3 ray=reflect(-eye,n);
        float grazing=1.-clamp(dot(n,eye),0.,1.);
        float key=max(0.,dot(n,vec3(-.408,.632,.659)));
        float fill=max(0.,dot(n,vec3(.864,.458,.177)));
        float k=floor(coat.w+.5);
        vec3 tint=coat.rgb/255.;
        vec3 c=tint;
        float x=pos.x,y=pos.y,z=pos.z;
        float noise=grain(floor(vec2(x+.52*z,y-.21*z)*226.));
        if(k==3.||k==4.){
          vec3 pigment=k==3.?leather:vec3(.15,.128,.176);
          float seam=.7+.3*smoothstep(-.043,.061,z);
          float creases=.5+.5*sin(117.*y+3.1*sin(19.*x)+.717*sin(y*14.+z*25.));
          float shine=pow(max(0.,dot(ray,vec3(-.442,.772,.442))),7.);
          c=pigment*tint*(.57+.56*key+.25*fill)*seam;
          c+=vec3(.122,.108,.142)*shine+.143*grazing*grazing;
          c*=.93+.137*noise;
          ${eco?'':'c*=.89+.144*creases; c+=.041*grain(floor(pos.xy*109.));'}
        }else if(k==1.||k==2.){
          float line=dot(ray,vec3(.645,.737,-.18))+.176*x+.086*y;
          float streak=.5+.5*sin(13.*line+1.123);
          float highlight=pow(max(0.,1.-abs(line-.27)),15.);
          float rim=pow(max(0.,1.-abs(line+.84)),8.);
          vec3 base=k==1.?alloy*tint:tint;
          c=base*(.433+.249*key+.316*streak+.167*fill);
          c+=vec3(.974,.907,.786)*(.635*highlight+.31*rim);
          c+=vec3(.31,.44,.55)*grazing*grazing;
          c*=.975+.04*noise;
        }else if(k==5.){
          c*=1.08+.122*sin(7.*x+3.*y+time);
        }else{
          c*=.73+.373*key+.052*noise;
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
}

// The web of the hand closes below the four knuckles. Each finger has
// two flex lines, a reinforced leather tip and a fitted metal band.
function hand(w,eco){
  const n=eco?10:14;
  const grip=[
    [-.116,-.024,-.017,.405,.159],[.057,-.027,0,.468,.206],[.26,-.026,0,.537,.228],
    [.472,-.006,-.013,.576,.235],[.689,.006,-.025,.564,.212],[.817,.007,-.028,.493,.152],
    [.864,.004,-.043,.392,.113],[.917,0,-.076,0,0]
  ];
  profile(w,grip.map(row=>[...row,white,hide]),eco?16:24);
  const fingers=[[-.374,-.098,1.595,.126],[-.12,-.036,1.738,.131],[.134,.034,1.628,.122],[.371,.079,1.372,.105]];
  for(const [x,lean,tip,r] of fingers){
    const height=tip-.668;
    const centre=t=>x+lean*t;
    const bend=t=>.011-.112*t*t;
    const rows=[
      [.01,.88],[.136,1.133],[.246,1.025],[.379,.955],[.415,1.024],
      [.439,1.118,metal],[.493,1.093,metal],[.516,1.008,metal],
      [.538,.92],[.659,.896],[.686,.806,edging],[.711,.898,edging],
      [.826,.887,edging],[.903,.803,edging],[.965,.542,edging],[1,0,edging]
    ];
    profile(w,rows.map(([t,d,k=hide])=>[.668+t*height,centre(t),bend(t),r*d,r*d*1.058,white,k]),n);
    // Narrow knuckle protectors follow the individual pitch of the hand.
    for(const t of [.217,.466]){
      const v=.668+t*height,z=bend(t)+r*1.182;
      w.cut(centre(t),v,z,r*.812,r*.629,.014,t>.4?ink:thread,t>.4?crystal:metal);
    }
    if(!eco)for(let j=0;j<5;j++){
      const t=.51+.029*j,v=.668+t*height;
      w.strip(centre(t)-.049,v,centre(t)-.048,v+.012,bend(t)+r*.894,.009,thread);
    }
  }
  profile(w,[
    [.037,-.388,.015,.096,.073],[.161,-.458,.032,.141,.135,white,hide],
    [.328,-.558,.026,.172,.165,white,hide],[.473,-.619,.017,.163,.151,white,hide],
    [.598,-.691,-.026,.144,.139,white,hide],[.612,-.694,-.03,.162,.148,white,metal],
    [.672,-.716,-.044,.156,.14,white,metal],[.685,-.719,-.045,.139,.128,white,metal],
    [.761,-.741,-.052,.128,.123,white,edging],[.846,-.753,-.078,.114,.11,white,edging],
    [.919,-.762,-.14,.067,.067,white,edging],[.946,-.769,-.16,0,0,white,edging]
  ],n);
  for(const d of sides){
    w.strip(d*.413,.168,d*.49,.502,.123,.028,ink,edging);
    for(let i=0;i<7;i++){
      const x=d*(.416+i*.01),y=.182+i*.044;
      w.strip(x,y,x+d*.006,y+.022,.148,.012,thread);
    }
  }
}

function cuff(w,eco){
  // A rounded cuff with a flatter front for the two rows of bezels.
  const rings=[
    [-1.188,.578,.236],[-1.171,.642,.259,edging],[-1.136,.667,.278,metal],
    [-1.094,.668,.278,metal],[-1.072,.651,.261,metal],[-.984,.648,.255,edging],
    [-.932,.651,.254,metal],[-.902,.635,.248,edging],[-.242,.587,.236,hide],
    [-.191,.581,.232,metal],[-.128,.574,.227,edging],[-.066,.586,.241,metal],
    [-.013,.57,.239,metal],[.024,.518,.216,edging],[.044,.406,.16,hide]
  ];
  const shape=p=>Math.sign(p)*Math.abs(p)**.52,n=eco?14:20;
  function point([y,r,d],j){
    const theta=tau*j/n;
    return [shape(Math.sin(theta))*r,y,shape(Math.cos(theta))*d];
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
    const a=rings[i-1],b=rings[i];
    w.face(point(a,j),point(a,j+1),point(b,j+1),point(b,j),white,b[3]);
  }
  w.plaque(0,-.54,.166,1.188,.841,.089,0x939090,hide,.046);
  w.frame(0,-.54,.259,1.074,.714,.013,white);
  for(const y of [-.54,-.933,-.145]){
    w.panel(0,y,.264,1.089,.018,thread,metal);
    if(!eco)for(let i=-9;i<=9;i++)w.panel(i*.056,y+.027,.265,.032,.008,thread);
  }
  for(const s of sides){
    w.strip(.546*s,-.113,.612*s,-.96,.237,.064,white,metal);
    for(const y of [-.259,-.539,-.821]){
      const x=s*(.534-y*.069);
      w.cut(x,y,.256,.068,.071,.036,white,metal);
    }
  }
  // Raised rims and dark inset seats remain visible as the stars arrive.
  for(const {x,y} of starSeats){
    const n=eco?10:16;
    w.ring(x,y,.259,.106,.106,ink,0,0,n);
    w.ring(x,y,.26,.106,.017,white,metal,.046,n);
    w.ring(x,y,.306,.089,.012,thread,metal,-.023,n);
    w.ring(x,y,.289,.076,.076,blue,0,0,n);
  }
  w.plaque(0,-1.061,.233,1.203,.218,.048,white,metal,.018);
  w.panel(0,-1.061,.2815,1.16,.172,ink);
  for(const {x,y} of gemSeats){
    w.ring(x,y,.282,.094,.094,ink,0,0,4);
    w.ring(x,y,.284,.091,.022,white,metal,.067,4);
    w.ring(x,y,.351,.069,.069,blue,0,-.039,4);
    for(const s of sides)w.cut(x+s*.07,y,.343,.023,.042,.026,thread,metal);
  }
}

function closeGlove(eco){
  const work=workshop(eco),w=work.plane();
  hand(w,eco);
  cuff(w,eco);
  // Clipped corners, nested enamel shoulders, and a fine inner wire
  // frame all seven decorations without changing their attachment point.
  const plaque=work.plane((x,y,z)=>[(x+y)*Math.SQRT1_2,.427+(y-x)*Math.SQRT1_2,z]);
  plaque.plaque(0,0,.138,.714,.714,.134,ink,edging,.023);
  plaque.rim(0,0,.275,.694,.694,.039,.037,white,metal);
  plaque.rim(0,0,.312,.616,.616,.018,-.015,thread,metal);
  plaque.plaque(0,0,.296,.58,.58,.043,ink,0,.02);
  plaque.frame(0,0,.343,.525,.525,.011,white,metal);
  for(const s of sides)for(const d of sides){
    plaque.cut(s*.289,d*.289,.318,.041,.046,.026,thread,metal);
    plaque.strip(s*.168,d*.237,s*.238,d*.171,.346,.012,thread);
  }
  return new T.Mesh(work.geometry(),atelier(eco));
}

// Extend the tapered cuff into the sleeve of the tournament uniform.
// The under-cuff starts behind the lowest valley stone. The whole sleeve
// shares the leather and alloy program already used by the close-up.
function makeSleeve(eco,material){
  const work=workshop(eco),w=work.plane();
  const rings=[
    [-1.12,.51,.21,ink],[-1.21,.56,.236,ink],[-1.252,.569,.253,white,metal],
    [-1.29,.565,.242,white,metal],[-1.32,.529,.232,ink],[-1.407,.55,.278,0x263e6f],
    [-1.51,.537,.281,0x1d3255],[-1.559,.552,.32,0x304f86],[-1.635,.559,.314,0x243b6b],
    [-1.697,.546,.295,0x214169],[-1.73,.54,.316,0x1e3657],[-2.045,.589,.33,0x314e84],
    [-2.121,.605,.35,white,metal],[-2.188,.606,.35,0x11233d],[-2.214,.602,.349,thread,metal],
    [-2.255,.604,.34,0x081325],[-2.53,.614,.36,0x264b80],[-2.72,.634,.385,0x1a3864],
    [-3.34,.71,.448,0x2d4376],[-4.74,.84,.523,0x143265],[-6.3,.96,.58,ink]
  ];
  profile(w,rings.map(([y,r,d,c,k])=>[y,0,-.045,r,d,c,k]),eco?14:22);
  for(const s of sides){
    for(let i=11;i<rings.length-1;i++){
      const corner=(index,edge)=>{
        const [y,r,d]=rings[index],angle=.62+edge*.062;
        return [s*r*Math.sin(angle),y,-.045+d*Math.cos(angle)+.013];
      };
      w.face(corner(i,-1),corner(i,1),corner(i+1,1),corner(i+1,-1),thread,metal);
    }
  }
  const sleeve=new T.Mesh(work.geometry(),material);
  sleeve.name='Uniforme du tournoi';
  return sleeve;
}

// A brilliant cut has a lower pavilion, an outer girdle and a small,
// level table. Stars use the same setting with five alternating points.
function brilliant(star){
  const vertices=[],segments=star?10:4;
  const at=(i,k)=>{
    const r=star?(i%2?.466:1):.863;
    const a=tau*i/segments+(star?0:Math.PI*.25);
    const radius=r*[.46,1,.944,.478][k];
    return [Math.sin(a)*radius,Math.cos(a)*radius,(star?.117:.637)*[-1.24,-.26,.033,.947][k]];
  };
  for(let i=0;i<segments;i++){
    for(let k=0;k<3;k++){
      const a=at(i,k),b=at(i+1,k),c=at(i+1,k+1),d=at(i,k+1);
      vertices.push(...b,...a,...c,...a,...d,...c);
    }
    const a=at(i,3);
    vertices.push(...at(i+1,3),...a,0,0,a[2]*(star?1.494:1.021));
  }
  const gem=new T.BufferGeometry();
  gem.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  gem.computeVertexNormals();
  return gem;
}

function jewelry(color,clock) {
  const mat=new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.seconds=clock;
    shader.vertexShader='varying vec3 facet,viewRay;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        facet=normalMatrix*normal;
        viewRay=-mvPosition.xyz;
      `);
    shader.fragmentShader='varying vec3 facet,viewRay;uniform float seconds;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 n=normalize(facet),e=normalize(viewRay);
        float cut=dot(reflect(-e,n),vec3(.39,.823,.392));
        float band=.5+.5*cos(cut*9.+seconds*.62+viewRay.x*2.7);
        float sparkle=pow(band,12.);
        float rim=1.-abs(dot(e,n));
        diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.285))*(.413+.845*band);
        diffuseColor.rgb+=vec3(.41,.46,.54)*sparkle+.036*rim;
      `);
  };
  mat.customProgramCacheKey=()=>'ceremony-jewel';
  return mat;
}

// All the reflected highlights fit into one transparent layer. The
// recorded badges decide which gems can light up, including in replays.
function jewelLights(stones,clock){
  const pos=[],uv=[],rgb=[],seats=[],indices=[];
  for(const [i,stone] of stones.entries()){
    const {x,y,z}=stone.position,c=stone.material.color;
    for(const dy of sides)for(const dx of sides){
      pos.push(x+dx*.234,y+dy*.234,z+.038);
      rgb.push(c.r,c.g,c.b);
      uv.push(dx,dy);
      seats.push(i);
    }
    const a=4*i;
    indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('tint',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('seat',new T.Float32BufferAttribute(seats,1));
  g.setIndex(indices);
  const levels=new Float32Array(stones.length);
  const mat=new T.ShaderMaterial({
    uniforms:{time:clock,levels:{value:levels}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
    vertexShader:`
      uniform float levels[${stones.length}],time;
      attribute vec3 tint;
      attribute float seat;
      varying vec3 colorant;
      varying float flash;
      varying vec2 offset;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        offset=uv;
        colorant=tint;
        float strength=levels[int(seat)];
        float flicker=.5+.5*cos(time*2.2+seat*3.1);
        flash=strength*(.45+.55*flicker*flicker);
      }`,
    fragmentShader:`
      varying vec3 colorant;
      varying float flash;
      varying vec2 offset;
      void main(){
        float radial=1.-min(length(offset),1.);
        vec2 ray=abs(offset-vec2(-.063,.118));
        float shine=pow(max(0.,1.-max(ray.x,ray.y)),2.)*max(0.,1.-min(ray.x,ray.y)*31.);
        float halo=radial*radial;
        gl_FragColor=vec4(colorant*(.427*halo+.345*halo*halo)+shine,flash);
      }`
  });
  const mesh=new T.Mesh(g,mat);
  return {mesh,levels};
}

function gloveModel(g,stars,eco){
  const group=new T.Group();
  const mat=(color,metalness=.1)=>new T.MeshStandardMaterial({color,metalness,roughness:.36});
  const base=mat(0x63293d), dark=mat(0x221f34),empty=mat(0x4e3e52), brass=mat(0xe4a452,.48);
  empty.side=T.DoubleSide;
  const relief=closeGlove(eco),uniforms=relief.material.uniforms;
  const gleam=jewelry(0xffdf7c,uniforms.time);
  function add(shape,m,x,y,z,w,h,d){
    const part=new T.Mesh(g[shape],m);
    part.position.set(x,y,z);part.scale.set(w,h,d);group.add(part);
    return part;
  }
  add('orb',base,0,.37,0,.63,.79,.27);
  add('box',dark,0,-.54,0,1.22,1.05,.46);
  for(const sign of [-1,1]){
    add('box',brass,0,-.54+sign*.53,0,1.31,.12,.58);
    add('box',brass,sign*.59,-.54,.22,.07,.99,.14);
    for(const dy of [-.29,0,.29])add('orb',gleam,sign*.59,-.54+dy,.31,.033,.033,.022);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.291,h=[.61,.71,.67,.5][i];
    add('orb',base,x,.94,0,.151,h,.19);
    add('box',brass,x,1.117,.05,.255,.096,.314);
    add('orb',dark,x,1.33,.034,.137,h*.47,.152);
  }
  add('orb',base,-.625,.4,0,.22,.47,.19).rotation.z=.62;
  add('box',brass,0,.415,.239,.79,.73,.11).rotation.z=.785;
  add('box',mat(0x132745),0,.415,.3,.68,.64,.12).rotation.z=.785;
  const insignia=jewelry(white,uniforms.time);
  const emblems=[];
  function emblem(shape,name,x,y,w,h,angle=0) {
    const m=add(shape,insignia,x,.43+y,.402,w,h,.064);
    m.rotation.z=angle;
    m.name=name;
    emblems.push(m);
  }
  emblem('star','classic',0,0,.339,.339);
  emblem('box','tribute-investment',0,-.116,.371,.086);
  for(const s of [-1,0,1]){
    emblem('box','tribute-investment',s*.137,.015,.083,s?.185:.29,-s*.44);
    emblem('orb','tribute-investment',s*.19,s?.119:.19,.048,.048);
    emblem('box','three-dragons',s*.12,s?-.082:.121,.141,.141,Math.PI/4);
  }
  emblem('seal','ritual-balance',0,0,1,1);
  emblem('box','ritual-balance',0,0,.146,.146,.785);
  for(const s of [-1,1]){
    emblem('seal','synchronization',.074*s,0,.736,.736);
    emblem('orb','rank-four',.155*s,.155*s,.055,.055);
    emblem('box','link-exchange',s*.115,s*.201,.094,.174,-.79);
    emblem('box','link-exchange',s*.201,s*.115,.174,.094,-.79);
  }
  emblem('star','synchronization',0,0,.101,.101);
  emblem('seal','rank-four',0,0,1.087,1.087);
  emblem('star','rank-four',0,0,.146,.146);
  emblem('box','link-exchange',0,0,.17,.17,Math.PI/4);
  const slots=starSeats.map(({x,y},i)=>{
    add('orb',brass,x,y,.245,.111,.123,.064);
    add('orb',dark,x,y,.275,.102,.107,.049);
    const slot=add('star',i<stars?gleam:empty,x,y,.338,.095,.095,.22);
    return {slot,x,y};
  });
  const stones=gemSeats.map(({x,y,color})=>{
    add('box',brass,x,y,.304,.125,.125,.058).rotation.z=Math.PI/4;
    const inset=add('box',dark,x,y,.342,.102,.102,.049);
    inset.rotation.z=Math.PI/4;
    const gem=add('box',jewelry(color,uniforms.time),x,y,.376,.078,.078,.044);
    gem.rotation.z=Math.PI/4;
    gem.visible=false;
    return gem;
  });
  const wearable=group.clone();
  const wornStones=stones.map(gem=>wearable.children[group.children.indexOf(gem)]);
  const copies=wearable.children.filter(m=>m.name);
  // The fitted hand carries the original moving gems, emblems and stars.
  // Its fingers bend independently, so leave the rigid hand in the atelier.
  const movable=new Set([...emblems,...stones,...slots.map(item=>item.slot)]);
  for(const part of movable){
    const copy=wearable.children[group.children.indexOf(part)];
    copy.userData.inlay=part.name?'hand':'cuff';
  }
  wearable.userData.leather=base.color;
  wearable.userData.metal=brass.color;
  const jewel=brilliant(false),star=brilliant(true);
  for(const part of group.children){
    if(!movable.has(part))part.visible=false;
    else if(part.geometry===g.star)part.geometry=star;
  }
  for(const gem of stones)gem.geometry=jewel;
  const lights=jewelLights(stones,uniforms.time);
  group.add(relief,lights.mesh);
  let equipped,lit=stars;
  function equip(key='classic',total=stars){
    if(total!==lit){
      slots.forEach(({slot},i)=>{
        const copy=wearable.children[group.children.indexOf(slot)];
        copy.material=slot.material=i<total?gleam:empty;
      });
      lit=total;
    }
    if(equipped===key)return;
    if(!Object.hasOwn(finishes,key))key='classic';
    const [leather,edge,stone]=finishes[key];
    base.color.setHex(leather);
    brass.color.setHex(edge);
    insignia.color.setHex(stone);
    uniforms.leather.value.copy(base.color).convertLinearToSRGB();
    uniforms.alloy.value.copy(brass.color).convertLinearToSRGB();
    emblems.forEach((m,i)=>{copies[i].visible=m.visible=m.name===key;});
    equipped=key;
  }
  function setStones(won,featured){
    let any=false;
    for(let i=0;i<stones.length;i++){
      const earned=!!won[i];
      stones[i].visible=wornStones[i].visible=earned;
      any||=earned;
      lights.levels[i]=earned?(featured===valleys[i].id?1.31:.274):0;
    }
    lights.mesh.visible=any;
  }
  return {glove:group,wearable,equip,slots,stones,setStones,clock:uniforms.time,relief};
}

function trophy(eco,clock) {
  const work=workshop(eco),w=work.plane();
  const levels=[
    [-1.08,0],[-1.08,.67],[-1.046,.699],[-1.023,.689],[-.917,.676,ink,crystal],
    [-.899,.683],[-.851,.577],[-.838,.464,blue,crystal],[-.782,.424],
    [-.739,.323,blue,crystal],[-.665,.151],[-.59,.131],[-.54,.145],[-.524,.147],
    [-.491,.102],[-.326,.115,ink,crystal],[-.283,.166],[-.253,.166],
    [-.226,.141],[-.177,.198],[-.102,.213,blue,crystal],[-.056,.299],[-.043,.255],
    [.006,.27],[.078,.365],[.36,.611],[.645,.714],[.844,.751],
    [.881,.778],[.908,.765],[1.046,.762,ink,crystal],[1.063,.789],[1.115,.803],
    [1.139,.753],[1.118,.718],[.816,.691],[.433,.524],[.112,0,thread]
  ];
  profile(w,levels.map(([y,r,c=white,k=metal])=>[y,0,0,r,r,c,k]),eco?20:32);
  // Fluting and inlaid star band around the bowl, with the same motif
  // repeated in miniature around the dark foot of the cup.
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    const radial=work.plane((x,y,z)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)]);
    radial.star(0,.977,.771,.055,.014,thread,lamp);
    radial.cut(0,-.967,.69,.067,.053,.021,white,metal);
    if(i===0||i===1||i===15)continue;
    const ribs=[[.037,.315,.019],[.367,.618,.069],[.651,.72,.041],[.82,.752,0]];
    const point=([y,r,b],j)=>[Math.sin(a+j*b)*r,y,Math.cos(a+j*b)*r];
    for(let k=1;k<ribs.length;k++)for(const d of sides){
      const p=ribs[k-1],q=ribs[k];
      const peak=([y,r])=>point([y,r+.044,0],0);
      w.face(peak(p),point(p,d),point(q,d),peak(q),d===1?white:thread,metal);
    }
  }
  // Sweep a pair of solid crescent handles. The grip widens near the
  // shoulders, then disappears into the sides of the bowl.
  const span=eco?16:24,n=eco?6:9;
  for(const s of sides){
    function grip(i,j){
      const a=i*3.743/span-1.955,b=j*tau/n;
      const r=.041+.023*Math.sin(a+1.86)**2+.04*Math.sin(a*1.94)**4;
      const u=.365+.035*Math.sin(a)+Math.cos(b)*r;
      return [s*(.608+Math.cos(a)*u),.553+Math.sin(a)*u*1.046,r*Math.sin(b)];
    }
    for(let i=0;i<span;i++)for(let j=0;j<n;j++)
      w.face(grip(i,j),grip(i,j+1),grip(i+1,j+1),grip(i+1,j),white,metal);
  }
  const medal=work.plane((x,y,d)=>[x,.631+y*.969-d*.248,.769+y*.248+d*.969]);
  for(let i=0;i<14;i++){
    const a=i*tau/14,p=i===0?.428:i%2?.482:.534;
    medal.strip(.307*Math.sin(a),.307*Math.cos(a),p*Math.sin(a),p*Math.cos(a),-.051,.027,white,metal);
  }
  medal.ring(0,0,-.096,.421,.032,thread,metal,.162);
  medal.ring(0,0,.066,.389,.036,white,metal,.024);
  medal.ring(0,0,.09,.353,.353,ink,crystal,-.023);
  medal.ring(0,0,.095,.329,.011,white,metal);
  medal.star(0,0,.092,.294,.13,white,metal);
  medal.star(0,0,.161,.147,.083,0xfff2ae,lamp);
  const surface=atelier(eco);
  surface.uniforms.alloy.value.setHex(0xffbf5c).convertLinearToSRGB();
  surface.uniforms.time=clock;
  return new T.Mesh(work.geometry(),surface);
}

// Keep the award clear of the captions and the letterbox on narrow screens.
export function awardShot(eye,aim,aspect,progress) {
  const narrow=aspect<.84;
  const distance=narrow?Math.max(5.58,2.06/aspect):5.61-.49*progress;
  const offset=aspect<1.17?0:Math.min(3.82,aspect*2.54-1.91);
  const drop=narrow?.91:.127;
  eye.set(-offset,64-drop,distance);
  aim.set(-offset,64-drop,0);
}

export function createCeremony(g,state,scene) {
  const eco=g.orb.parameters?.widthSegments<=8;
  const seal=new T.TorusGeometry(.223,.033,eco?5:8,eco?24:38);
  const {glove,wearable,slots,equip,stones,setStones,clock,relief}=gloveModel({...g,seal},state.stars,eco);
  // The royal-blue bezel belongs to the twelve street signatures. Keep
  // it separate from the stakes, the six stones and the recorded rewards.
  const wreath=new T.InstancedMesh(g.box,jewelry(0xff97cc,clock),12);
  wreath.name='Couronne du circuit';
  wreath.visible=false;
  const jewel=new T.Object3D();
  for(let i=0;i<12;i++){
    const theta=i*tau/12;
    jewel.position.set(.447*Math.sin(theta),.43+.447*Math.cos(theta),.415);
    jewel.rotation.z=-theta+.785;
    jewel.scale.set(.063,.063,.029);
    jewel.updateMatrix();
    wreath.setMatrixAt(i,jewel.matrix);
  }
  glove.add(wreath);
  let history=state.history,round=history?.length,live=badges(state);
  const cup=trophy(eco,clock);
  const sparks=new T.InstancedMesh(g.star,new T.MeshBasicMaterial({color:0xffdb82,toneMapped:false}),48);
  const spark=new T.Object3D();
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparks.frustumCulled=false;
  scene.add(glove,cup,sparks);
  glove.position.y=64;
  sparks.position.y=64;
  let previous=false;
  let sleeve=null;
  const tilt=new T.Euler();
  function raise(camera,elapsed,reduced){
    if(!sleeve){
      sleeve=makeSleeve(eco,relief.material);
      glove.add(sleeve);
    }
    sleeve.visible=true;
    const height=.494*Math.tan(T.MathUtils.degToRad(camera.fov*.5));
    const portrait=camera.aspect<.87;
    const progress=reduced?1:T.MathUtils.smoothstep(elapsed,0,.54);
    const lift=1-progress;
    // Frame the fingertips and both ends of the cuff even at peak sway.
    const size=height*Math.min(portrait?.383:.409,camera.aspect*.799);
    const x=portrait?Math.min(.045,camera.aspect*.102):Math.min(.6,camera.aspect*.369);
    const y=portrait?.294:.089;
    const sway=reduced?0:.014*Math.sin(elapsed*1.67);
    glove.position.set((x-.53*lift)*height,(y-1.68*lift+sway)*height,-.494)
      .applyQuaternion(camera.quaternion).add(camera.position);
    tilt.set(-.31-.33*lift,-.21+sway*3,-.31+.381*lift,'ZXY');
    glove.quaternion.setFromEuler(tilt).premultiply(camera.quaternion);
    glove.scale.set(-size,size,size);
  }
  function update(view,focus,t,elapsed,reduced,eye,aim,aspect) {
    if(sleeve?.visible){
      sleeve.visible=false;
      glove.position.set(0,64,0);
      glove.scale.setScalar(1);
    }
    const memory=view==='film'&&focus?.memory;
    const total=memory?.stars??state.stars;
    if(history!==state.history||round!==state.history?.length){
      history=state.history;
      round=history?.length;
      live=badges(state);
    }
    setStones(memory?.badges??live,view==='film'&&focus?.valley?.id);
    equip(memory?.finish??state.finish,total);
    const film=view==='film'&&!!focus;
    const active=view==='glove'||(film&&(reduced||elapsed>=2.1));
    wreath.visible=view==='glove'&&!!state.sparring?.length;
    if(wreath.visible){
      wreath.count=state.sparring.length;
      wreath.frustumCulled=false;
      wreath.material.color.setHex(wreath.count===12?0x87ffef:0xff97cc);
    }
    cup.visible=active&&film&&focus.index===7;
    glove.visible=active&&!cup.visible;
    sparks.visible=active&&film&&!reduced;
    if(!active&&!previous)return false;
    previous=active;
    clock.value=reduced?0:t;
    const age=film&&!reduced?elapsed-2.1:5;
    const p=T.MathUtils.smoothstep(age,0,4.6);
    if(active)awardShot(eye,aim,aspect,p);
    const face=Math.atan2(eye.x,eye.z);
    glove.rotation.set(-.088,face+Math.sin(clock.value*.9)*(film?.14:.29),-.06);
    cup.position.y=64.27-.62*(1-T.MathUtils.smoothstep(age,0,2.8));
    cup.rotation.y=face+Math.sin(clock.value*.7)*.23;
    const gain=film&&focus.index<6?(memory?.gain??state.lastGain??0):0;
    for(let i=0;i<slots.length;i++){
      const {slot,x,y}=slots[i];
      const order=i-(total-gain);
      const incoming=order>=0&&order<gain;
      const phase=incoming?T.MathUtils.smoothstep(age-.58*order,.25,2.5):1;
      const lift=1-phase;
      const size=1+1.9*lift;
      slot.position.set(x*phase+(order===0?-.59:.59)*lift,
        y+lift*(1.39-y)+.26*Math.sin(phase*Math.PI),.338+.29*lift+.37*Math.sin(phase*Math.PI));
      slot.rotation.z=lift*Math.PI*2;
      slot.rotation.y=.42*Math.sin(phase*Math.PI*2);
      slot.scale.set(.095*size,.095*size,.22*size);
    }
    if(sparks.visible){
      for(let i=0;i<sparks.count;i++){
        const a=i*2.39996,u=(age*.41+i*.127)%1;
        const radius=(.74+i%4*.125)*(.75+.4*u);
        spark.position.set(Math.sin(a)*radius,-1.1+3.1*u,Math.cos(a)*radius);
        spark.rotation.set(0,age*3+i,age*.4+i);
        spark.scale.setScalar((.021+.012*(i%3))*Math.sin(u*Math.PI));
        spark.updateMatrix();
        sparks.setMatrixAt(i,spark.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    return active;
  }
  return {wearable,glove,cup,slots,stones,update,raise};
}
