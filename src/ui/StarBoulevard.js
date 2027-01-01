import * as T from 'three';

const {PI}=Math,tau=PI*2,sides=[-1,1];
const shell=0xefece3,steel=0x788b9b,enamel=0x25354b,iron=0x384556,red=0xc32036;
const bright=0xedfeff,blue=0x137cb3,teal=0x57eadb,gold=0xf5c15d;

// One double-curved canopy. Fabric sections dip between radial ribs,
// tensioned by the two masts behind the arena. Only the upper surfaces
// catch sunlight. The glass dome below stays visible through the oculus.
export function arenaCanopy(scene,add,eco){
  const pos=[],tints=[],ix=[];
  const point=(a,r,h)=>{
    const x=Math.cos(a),z=Math.sin(a);
    return [x*r*10.36,h,-26.91+z*r*7.51];
  };
  const n=eco?48:96;
  const color=new T.Color();
  function profile(r,y,r2,y2,hue,depth=0){
    for(let i=0;i<n;i++){
      const start=pos.length/3, a=tau*i/n,b=tau*(i+1)/n;
      const dip=k=>depth*(1-Math.cos(16*k))*.5;
      for(const p of [point(a,r,y-dip(a)),point(b,r,y-dip(b)),point(b,r2,y2-dip(b)),point(a,r2,y2-dip(a))])
        pos.push(...p);
      color.setHex(hue);
      for(let j=0;j<4;j++)tints.push(color.r,color.g,color.b);
      ix.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  profile(.826,8.35,.916,10.15,0x354e6e);
  profile(.916,10.15,.975,10.33,steel);
  profile(.975,10.33,1.043,10.56,0xe9ebed);
  profile(1.043,10.56,1.056,10.98,red);
  profile(1.056,10.98,1.009,11.67,enamel);
  profile(1.009,11.67,.957,11.86,0x99dbf7);
  profile(.957,11.86,.916,14.22,0x2d587e);
  profile(.916,14.22,1.014,15.016,shell);
  profile(1.014,15.016,1.034,15.45,0x416998);
  profile(1.034,15.45,1.098,15.81,0xd7e9ef);
  profile(1.098,15.81,1.1,16.08,steel);
  profile(1.1,16.08,.88,17.04,shell,.186);
  profile(.88,17.04,.74,17.47,0x91c3d6,.186);
  profile(.74,17.47,.724,17.52,enamel,.186);
  profile(.724,17.52,.52,18.16,shell,.186);
  profile(.52,18.16,.452,18.46,0xafbfd3,.186);
  profile(.452,18.46,.425,18.57,shell,.186);
  profile(.425,18.57,.425,17.71,enamel,.186);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.27,side:T.DoubleSide});
  const roof=new T.Mesh(geometry,mat);
  roof.name='Dôme · membranes et lanterneau';
  roof.castShadow=roof.receiveShadow=true;
  scene.add(roof);
  function stay(p,q,w,c,lit=false){
    const [x,y,z]=p,[dx,dy,dz]=q.map((v,i)=>v-p[i]);
    add('column',x+dx/2,y+dy/2,z+dz/2,w,Math.hypot(dx,dy,dz),w,c,Math.atan2(dx,dz),lit,
      Math.atan2(Math.hypot(dx,dz),dy));
  }
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    const lip=point(a,1.1,16.09),centre=point(a,.88,17.09),seam=point(a,.452,18.52);
    stay(lip,centre,.089,steel);
    stay(centre,seam,.075,shell);
    stay(point(a,.916,10.15),point(a,.916,14.28),.103,iron);
    if(!eco)stay(point(a,.922,14.12),point(a,1.1,15.81),.14,shell);
    if(i%2!==0&&!eco)stay(centre,point(a,.52,18.21),.029,0xa6ebff,true);
  }
  for(const s of sides){
    const tip=[s*9.5,23.16,-29.54];
    stay([s*7.3,10.12,-29.06],tip,.224,shell);
    stay([s*10.32,10.12,-28.8],tip,.163,iron);
    add('orb',...tip,.128,.139,.129,0xff4841,0,true);
    for(const i of [1,2,3,4,5,6]){
      const a=s<0?PI-i*PI/8:i*PI/8;
      stay(tip,point(a,i>4?.452:i<3?1.1:.88,i>4?18.52:i<3?16.09:17.09),.036,shell);
    }
  }
}

// The road is closed during the tournament. Recess every machine and
// support in the architecture so even the two-way NPC lanes remain free.
export function boulevard(f,east,eco){
  const {put,box,bar,light,sign}=f;
  const dir=east?1:-1;
  const face=(x,y,z,r,c,lit=false)=>put('coin',x,y,z,r,.046,r,c,0,lit,PI*.5);
  const pole=(x,y,z,w,h,c=steel)=>put('column',x,y,z,w,h,w,c);
  const u=-dir*7.56;
  pole(u,2.52,.016,.115,5.04,enamel);
  pole(u,.66,.016,.208,1.32,steel);
  pole(u,.081,.016,.276,.162,iron);
  for(const y of [1.32,3.83,4.84,4.98])pole(u,y,.016,.142,.08,shell);
  // Overhanging signal with paired brackets and three sun hoods.
  box(u+2.795*dir,4.82,.423,5.653,.123,.14,steel);
  box(u,4.82,.232,.13,.256,.52,enamel);
  bar(u,4.2,u+dir*1.41,4.82,.42,.089,.092,iron);
  const cross=-dir*2.628;
  box(cross,4.53,.624,1.39,.51,.288,enamel);
  box(cross,4.53,.775,1.4,.51,.018,steel);
  for(let i=-1;i<=1;i++){
    const x=cross+i*.458;
    face(x,4.53,.81,.192,iron);
    face(x,4.53,.838,.146,i===1?0xff4432:i===-1?0x125856:0x80522a,i===1);
    box(x,4.74,.94,.331,.033,.299,enamel);
    if(!eco)for(const d of sides)box(x+.164*d,4.713,.935,.027,.093,.26,enamel);
  }
  // Japanese-style restriction disc, pedestrian priority, rain cabinet.
  face(u,3.56,.238,.398,shell);face(u,3.56,.27,.374,red);
  box(u,3.56,.302,.565,.125,.028,shell);
  box(u,2.73,.125,.58,.67,.193,iron);
  box(u,2.73,.225,.483,.584,.03,0x162535);
  face(u,2.9,.263,.059,teal,true);
  bar(u,2.8,u-.034,2.62,.26,.042,.053,teal,true);
  for(const s of sides){
    bar(u-.028,2.656,u+.134*s,2.489,.26,.044,.052,teal,true);
    bar(u,2.788,u+.139*s,2.708,.26,.044,.052,teal,true);
  }
  box(u,1.02,.141,.373,.473,.199,gold);
  face(u,1.02,.25,.072,red);
  if(east)for(const d of sides){
    const x=-dir*(d===1?16.18:8.41);
    // Standalone cabinet, coin slot, three banks of canned drinks.
    const paint=d===1?0xd9e4e6:red;
    box(x,1.071,-1.043,1.35,2.142,.814,paint);
    box(x,.157,-1.043,1.4,.249,.874,iron);
    box(x,1.558,-.625,1.198,.963,.063,enamel);
    light(x,1.562,-.58,1.136,.889,.024,0xbce7ed);
    box(x,.523,-.636,1.12,.315,.096,iron);
    box(x,.526,-.583,1.035,.188,.021,enamel);
    box(x+.394,.855,-.579,.303,.332,.113,enamel);
    light(x+.399,.905,-.512,.204,.044,.026,teal);
    face(x+.392,.803,-.511,.046,steel);
    if(eco)continue;
    for(let i=0;i<3;i++){
      const y=1.293+i*.296;
      box(x,y-.092,-.54,1.156,.098,.104,shell);
      for(let j=0;j<7;j++){
        const at=x+(j-3)*.153;
        const pack=[blue,0xa21938,0xeff1df,0xe6b441,0x145553][(j+2*i)%5];
        pole(at,y+.044,-.52,.053,.172,pack);
        pole(at,y+.135,-.52,.037,.025,i===1?red:shell);
        light(at,y-.103,-.478,.083,.026,.016,j%4?blue:red);
      }
    }
  }
  // A pair of bollards mark the former carriage return, outside the
  // 6.8-metre route to the galleries. The arena lights continue inside.
  for(const side of sides){
    const x=side*3.599;
    pole(x,.377,.092,.121,.754,enamel);
    pole(x,.673,.092,.125,.104,shell);
    pole(x,.317,.092,.126,.069,red);
  }
  if(east){
    // End machines leave a clear view of the centre flight kiosk.
    sign(-12.112,2.983,-.42,3.926,.753,'DIRIGEABLE',bright);
    box(-12.112,2.474,-.539,4.17,.094,1.034,steel);
    light(-12.112,2.429,-.014,3.831,.043,.041,bright);
  }
}

export function monument(f,east){
  const {box,bar,put}=f;
  const wall=east?0x536279:0xe6d6bf;
  for(const s of sides){
    const dx=s*6.99;
    box(dx,3.54,.103,.38,7.08,.253,wall);
    if(east){
      for(const y of [1.16,4.93,6.1])box(s*5.45,y,.21,3.39,.091,.073,steel);
      continue;
    }
    const x=s*3.856;
    // Reeded columns supporting a limestone entablature.
    box(x,.356,.025,.707,.712,.51,wall);
    put('coin',x,.856,.11,.343,.213,.343,0x907864);
    put('trunk',x,3.061,.11,.257,4.308,.257,wall);
    for(let i=0;i<3;i++){
      const w=.41+.092*i;
      box(x,5.25+.146*i,.11,w,.142,w,i===1?0xbc9361:wall);
    }
    bar(0,8.48,s*5.62,6.93,.186,.51,.214,0xc0ad8e);
    bar(0,8.54,s*5.62,6.99,.311,.132,.093,shell);
    for(let i=0;i<6;i++)box(s*(4.28+i*.474),5.828,.14,.196,.24,.21,0xc9bca5);
  }
}
