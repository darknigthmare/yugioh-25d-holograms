import { alloy,enamel,skin,hair,ink,eye,dye } from './TravellerSkin.js';

const sides=[-1,1],line=0x221429;
const tau=Math.PI*2;
// Match the twelve outfits, followed by the protagonist. The hair palette
// is independent of venue lighting and changes of allegiance in the Valley.
// complexion, roots, highlights, iris, jaw, brow, fringe part, length at back
const cast=[
  [0xffbf89,0x572334,0xf67839,0x277f97,.83,.003,-.38,.084],
  [0xffcfb3,0x411c35,0xc73c61,0x9248ac,.72,.001,.48,.163],
  [0xb57451,0x132344,0x268ba9,0x4cc4b2,.89,-.002,-.76,.08],
  [0xd98a54,0x321f33,0x95422b,0xcd7731,1.24,.006,.42,.095],
  [0xffd9ba,0x382955,0x8c74ce,0xae5c9e,.74,.003,.55,.47],
  [0xb76745,0x15353f,0x00a992,0xfbbe4f,.79,.005,.14,.143],
  [0xe8a97e,0x282435,0x647194,0x38698c,1.11,.008,-.53,.079],
  [0xd79062,0x6e3e32,0xf4cb83,0xc7314a,1.21,.01,-.16,.46],
  [0xffc792,0x8c3d2c,0xf7ba4f,0x358891,1.03,-.001,.79,.195],
  [0x965740,0x251e30,0x6e3e34,0xca6743,1.25,.004,-.21,.095],
  [0xffc69f,0x114765,0x5fd2ca,0x429067,.7,-.002,.01,.21],
  [0xd6886d,0x401857,0xa337c6,0xf49c42,.92,.01,-.65,.286],
  [0xffc195,0x131936,0x356fbf,0x148ada,.94,.006,-.56,.127]
];
export function portrait(id){
  const [tone,roots,sheen,iris,jaw,brow,part,length]=cast[id];
  return {tone,roots,sheen,iris,jaw,brow,part,length};
}

function face(w,{head,eyes,brows,mouth},{tone,jaw,brow,roots,id}){
  const {n,low,fine,point,quad,patch,strip}=w;
  const flush=dye(tone,.84),shade=dye(tone,.68);
  const lip=dye(tone,.46),lashes=dye(roots,.54);
  const angular=id===3||id===9||id===6;
  const noseRatio=angular?1.26:id===4||id===1||id===10?.89:1.04;
  // Side planes of the nose start between the eyes, above the cheeks.
  // The change of curvature low on the jaw controls its overall width.
  const contour=[
    [-.021,.003,.089,.02,0,shade],
    [-.018,.026*(.64+.36*jaw),.097,.004,0,flush],
    [-.012,.041*(.54+.46*jaw),.104,-.015,0,tone],
    [-.004,.057*(.54+.46*jaw),.107,-.038,0,tone],
    [.006,.067*(.59+.41*jaw),.108,-.066,.001,tone],
    [.019,.075*(.68+.32*jaw),.109,-.087,.003,tone],
    [.03,.082*(.79+.21*jaw),.111,-.099,.004,tone],
    [.036,.085,.111,-.104,.014,tone],
    [.042,.088,.112,-.107,.016,tone],
    [.054,.092,.112,-.114,.011,tone],
    [.065,.095,.112,-.122,.007,tone],
    [.081,.096,.112,-.126,.006,tone],
    [.104,.096,.111,-.129,.004,tone],
    [.119,.098,.115,-.128,.001,tone],
    [.157,.097,.113,-.119,0,flush],
    [.185,.082,.09,-.108,0,flush],
    [.214,.042,.053,-.064,0,shade],
    [.22,.001,-.006,-.011,0,shade]
  ];
  const sample=n(8,18,42);
  const levels=contour.filter((_,i)=>fine||(low?[0,3,7,11,14,17]:[0,1,3,5,7,8,11,12,14,15,17]).includes(i));
  if(fine){
    levels.splice(5,0,[.012,.071*(.61+.39*jaw),.109,-.078,.004,tone]);
    levels.splice(8,0,[.0325,.084,.111,-.102,.008,tone]);
    levels.splice(14,0,[.093,.096,.112,-.128,.005,tone]);
    levels.splice(17,0,[.129,.098,.115,-.127,.001,tone],
      [.138,.098,.115,-.125,.001,tone],[.148,.098,.114,-.122,0,tone]);
  }
  for(const [j,[y,width,front,back,nose,color]] of levels.entries()){
    for(let i=0;i<sample;i++){
      // Spend the samples at the bridge, lips and brow, not under the hair.
      const step=i*tau/sample,a=fine?step-.41*Math.sin(step):step;
      const sin=Math.sin(a),cos=Math.cos(a);
      const x=width*sin;
      const wing=.0037*Math.exp(-24500*((Math.abs(x)-.0083)**2+(y-.034)**2));
      const bridge=(Math.exp(-5600*x*x)*nose+wing)*noseRatio;
      const cheek=Math.exp(-2150*((Math.abs(x)-.044)**2+(y-.055)**2))*.006;
      const curve=Math.max(0,1-Math.abs(y-.024)/.048);
      const z=cos>0?front-(front-back)*.5*(1-Math.pow(cos,.83))+bridge+cheek:
        (front+back)*.5+((front-back)*.5-.018*curve)*cos;
      // Roll the jaw into the throat. The underside rises steeply just
      // behind the chin, then flattens out beneath the cheekbone.
      const corner=Math.max(0,1-Math.abs(y+.003)/.087);
      const lift=(angular?.016:.022)*corner*(1-cos);
      const mandible=Math.min(1,Math.max(0,(.025-y)/.037))*Math.max(0,.27+.73*cos);
      // Bake contact under the actual sections of this cut. The mask is
      // local to the forehead, so it travels with the head through any pose.
      let shadeAt=0;
      if(z>.019&&y>.059&&y<.193)for(const tuft of w.fringe){
        const dz=tuft.z-z;
        if(dz<-.008||dz>.061)continue;
        const dx=tuft.x+.14*dz-x,dy=tuft.y-.49*dz-y-.003;
        const q=(dx*dx+dy*dy)/tuft.r2;
        if(q<1)shadeAt=Math.max(shadeAt,(1-q)*tuft.shade);
      }
      const style=id===3?7:id===9?8:2;
      const side=cos<-.179?shade:cos>.319?color:dye(color,.79+.637*cos);
      const p=point(head,x,y+lift,z,side,skin,style+shadeAt*.5,y,mouth,mandible);
      if(!j){
        if(fine&&i>1)quad(p-i,p-1,p);
        continue;
      }
      const q=p+(i===sample-1?1-sample:1);
      quad(p-sample,q-sample,q,p);
    }
  }
  for(const [i,s] of sides.entries()){
    if(!low){
      // The ear is a shallow shell that faces a little forwards. The
      // thick helix curls into its own shadow, with a round lower lobe.
      const fold=[[.04,.002,dye(tone,.63)],[.43,.004,shade],[.57,.011,tone],[.76,.006,flush],
        [.85,.013,tone],[1,.009,flush],[.88,-.012,tone],[.11,-.016,shade]]
        .filter((_,j)=>fine||[0,1,4,5,7].includes(j));
      const steps=fine?13:9;
      for(const [j,[size,height,pigment]] of fold.entries()){
        for(let l=0;l<steps;l++){
          const a=tau*l/steps;
          const v=Math.cos(a)*size;
          const u=Math.sin(a)*size*(1+.172*v)-.244*(1-size);
          const x=s*(.098+.005*v+.749*height+.015*u);
          const z=.003-.007*v+.665*height-.017*u;
          const lobe=v-.172*(1-size)-.147*u*u;
          const p=point(head,x,.058+lobe*.033,z,pigment,skin,u-2,lobe);
          if(!j){
            if(l>1)quad(p-l,p-1,p);
            continue;
          }
          const next=p+(l===steps-1?1-steps:1);
          quad(p-steps,next-steps,next,p);
        }
      }
    }
    const e=eyes[i],b=brows[i];
    // Eyelashes follow paired upper and lower lid curves. Their UVs stay
    // centred on the iris, including on the mirrored side of the face.
    const steps=n(3,9,14);
    const open=1+(1-jaw)*.56;
    const lash=[],under=[],lid=[];
    let prev;
    for(let k=0;k<=steps;k++){
      const f=k/steps,x=(f-.5)*.056;
      const r=Math.sin(f*Math.PI);
      const lift=(f-.5)*brow*.76;
      const top=.013*Math.pow(r,.62)*open+.005*f+lift;
      const bottom=-.0086*Math.pow(r,.79)*open+.001*f+lift;
      const z=.0023-.45*x-7.9*x*x+.0022*r;
      const gaze=s*(x/.059+.032);
      const p=point(e,s*x,bottom,z,0xffffff,eye,gaze,bottom/.048);
      point(e,s*x,top,z,0xffffff,eye,gaze,top/.048);
      if(k)quad(prev,p,p+1,prev+1);
      prev=p;
      const thickness=.00048+.0021*f+.00247*r;
      lash.push([[s*x,top-.0012*r,z+.0005],[s*x,top+thickness,z+.0005]]);
      under.push([[s*x,bottom-.0014*r*open,z+.0003],[s*x,bottom+.00033,z+.0005]]);
      lid.push([[s*x,top+.006+.0014*r,z-.001],[s*x,top+.006+.0025*r,z-.001]]);
    }
    lash.push([[s*.035,.015+brow*.5,-.0205],[s*.037,.016+brow*.5,-.0205]]);
    strip(e,lash,line,ink);
    if(!low){
      strip(e,under,lip,ink);
      if(fine){
        strip(e,lid,shade,skin);
        // A tapered lower waterline and three outer lashes. They move
        // together with the iris and stay behind the outer upper lid.
        const rim=under.slice(2,-2).map(([v])=>{
          const [x,y,z]=v;
          return [[x,y-.00086,z+.00028],[x,y,z+.00028]];
        });
        strip(e,rim,0xf2bc9e,ink);
        const count=angular?1:3;
        for(let j=0;j<count;j++){
          const i=steps-j-1;
          const [a,b]=lash[i];
          patch(e,[a,b,[b[0]+s*(.004+.0008*j),b[1]+.0035,b[2]-.004]],line,ink);
        }
      }
      patch(e,[[.026*s,.006+brow*.5,-.015],[.035*s,.012+brow*.5,-.018],[.027*s,-.002+brow*.5,-.016]],line,ink);
    }
    const angle=.004+brow*.54;
    strip(b,[
      [[-.029*s,-angle*.37,.009],[-.029*s,.001-angle*.37,.009]],
      [[-.022*s,-angle*.38,.009],[-.021*s,(angular?.008:.004)-angle*.38,.009]],
      [[.001*s,angle*.41,.001],[.001*s,angle*.41+(angular?.007:.004),.001]],
      [[.013*s,angle*.55,-.004],[.013*s,angle*.55+(angular?.006:.003),-.004]],
      [[.024*s,angle*.52,-.012],[.023*s,angle*.52+.002,-.012]],
      [[.034*s,angle*.21,-.022],[.034*s,angle*.21,-.022]]
    ],lashes,ink);
    if(fine){
      // A warm wash under the eye, tapered towards the cheek.
      for(let j=0;j<3;j++){
        const d=.053+j*.004;
        const z=.114-.04*(d/.092)**2-.013*(d/.092)**4;
        patch(head,[[d*s,.057,z],[s*(d+.001),.057,z],[s*(d+.003),.061,z-.0023]],flush,skin);
      }
    }
  }
}
// Curls are swept closed sections, with a bright ribbon on their outer
// ridge and a dark underside. Derive a binormal from the strand tangent
// instead of billboarding it to the camera.
function tress(w,b,start,arc,tip,width,depth,out,color,highlight,free=false,swing=b){
  const fine=width<.017;
  const count=fine?w.n(2,width<.009?2:3,6):free?w.n(2,4,9):w.n(2,3,7);
  const sides=fine?w.n(3,width<.009?3:4,5):w.n(3,5,8);
  const [nx,ny,nz]=out;
  const dark=dye(color,.57),half=dye(highlight,.72);
  const lift=.081*Math.sin(91*tip[0]+34*tip[1]+13*tip[2]);
  for(let i=0;i<count;i++){
    const u=i/count,v=1-u;
    const c=j=>v*v*start[j]+2*u*v*arc[j]+u*u*tip[j];
    const d=j=>v*(arc[j]-start[j])+u*(tip[j]-arc[j]);
    const x=c(0),y=c(1),z=c(2),dx=d(0),dy=d(1),dz=d(2);
    const sx=dy*nz-dz*ny,sy=dz*nx-dx*nz,sz=dx*ny-dy*nx;
    const ax=sy*dz-sz*dy,ay=sz*dx-sx*dz,az=sx*dy-sy*dx;
    const span=.51*v+.637*Math.sin(Math.PI*u**.866);
    const r=width*span/(Math.hypot(sx,sy,sz)||1);
    const h=depth*span/(Math.hypot(ax,ay,az)||1);
    if(nz>.48&&i&&y<.231&&z>.049){
      const shade=Math.min(1,.152+width*span*56);
      w.fringe.push({x,y,z,r2:(width*span+.013)**2,shade});
    }
    for(let j=0;j<sides;j++){
      const a=j*tau/sides;
      const s=Math.sin(a)*r,t=Math.cos(a)*h;
      const pigment=j===0?(u<.72?highlight:half):j===1?half:j===sides-1?color:dark;
      const k=w.point(b,x+s*sx+t*ax,y+s*sy+t*ay,z+s*sz+t*az,pigment,hair,Math.sin(a),u+lift,swing,swing===b?0:u*u);
      if(!i)continue;
      const l=k+(j===sides-1?1-sides:1);
      w.quad(k-sides,l-sides,l,k);
    }
  }
  // A single apex closes the sweep. The shared normal avoids the facet
  // stripes from a ring of coincident points on an animated hair tip.
  const end=w.point(b,...tip,color,hair,0,1,swing,swing===b?0:1);
  for(let i=0;i<sides;i++)w.quad(end-sides+i,end-sides+(i+1)%sides,end);
  if(!w.fine||nz<.94||width<.021||tip[1]>.149||tip[2]<.052)return;
  // Separate a finer tuft from each heavy front section and let the two
  // tips fly apart. They keep the same bone and diverge only at the end.
  const s=Math.sign(tip[0])||1,t=Math.sin(93*tip[0]+71*tip[1]);
  const extra=Math.min(.012,width*.32);
  const control=[arc[0]+s*(width*.69+.008*t),arc[1]+.017*t,arc[2]+depth*1.6];
  const loose=[tip[0]+s*(extra+.009*t),tip[1]-.011+.012*t,tip[2]+.006];
  tress(w,b,start,control,loose,.004+.001*t,.004,out,color,dye(highlight,1.14),true,swing);
}

// Section the fringe around the hairline, then lay the flyaways over it.
// The temple locks following the ear turn with the jaw. The longer pieces
// have a secondary motion separate from the nape in a run or a close-up.
function sweptHair(w,head,locks,{id,roots,sheen,part}){
  const dir=part>0?-1:1,mid=dye(sheen,.69),n=w.n;
  const lock=(a,b,c,width,depth,highlight=sheen,out=[0,.31,1],owner=head)=>
    tress(w,head,a,b,c,width,depth,out,roots,highlight,true,owner);
  const bangs=(a,b,c,width,depth,highlight)=>
    lock(a,b,c,width,depth,highlight,[0,.36,1],locks[c[0]<0?0:1]);
  for(const s of sides){
    lock([s*.081,.208,.035],[s*.121,.136,.075],[s*.092,.044,.024],
      .026,.018,mid,[s*.7,.19,.61]);
  }
  if(id===9){
    // Close twisted curls. Stagger the roots so the short tips break up
    // the crown instead of forming a straight rim across the forehead.
    const count=n(4,8,14);
    for(let i=0;i<count;i++){
      const u=i/(count-1),x=.185*(u-.5),h=1-104*x*x,v=Math.sin(i*2.83);
      const lift=.021*h+.013*v;
      const y=.171-.046*(1-h);
      lock([x,y,.046+.043*h],[x+.026,.24+lift,.092+.061*h],
        [x+.057,.19+lift,.019+.009*v],n(.048,.031,.019),.023,
        i%2?sheen:mid,[x*3,.56,1]);
      if(w.fine){
        const offset=.01*v;
        lock([x,.196+offset,.053],[x-.01,.24+lift,.024],[x+.05,.177+offset,-.111],
          .021,.016,mid,[x*5,1,.1]);
        lock([x-.004,y-.006,.036+.061*h],[x+.054,.227+lift,.126+.041*h],
          [x+.059,.167+lift,.033],.009,.008,dye(sheen,1.14),[x*3,.56,1]);
      }
    }
    return;
  }
  const long=id===7;
  // Crown hair follows the fall of the parting, ending below the occiput.
  const count=n(4,6,9);
  for(let i=0;i<count;i++){
    const x=(i/(count-1)-.5)*.177,u=1-108*x*x,v=Math.sin(i*7.68);
    const y=.179+.035*u;
    lock([x,.148+.034*u,.049+.038*u],[x+.038*dir,y+.106+.024*v,.013+.021*v],
      [x+.019*dir,.104+.039*v-(long?.11:0),-.135-.043*u],
      n(.064,.046,.039),.026,i%3?mid:sheen,[x*4,1,-.12]);
  }
  if(id===2||id===3){
    // A wide, off-centre wave over the forehead, with a shorter fall on
    // the opposite side. The two cuts leave different amounts of brow.
    const loose=id===2;
    const root=-dir*(loose?.079:.056);
    const nLocks=n(3,4,6);
    for(let i=0;i<nLocks;i++){
      const u=i/(nLocks-1),v=Math.sin(i*2.39);
      const y=.137+.055*u;
      const up=(loose?.219:.186)+.106*u+.013*v;
      const down=(loose?.099:.161)+.064*u+.011*v;
      const start=[root,y,.053+u*.026],tip=[dir*(.093+u*.034),down,.087-u*.075];
      const arch=[dir*(.021+.042*u),up,.184-.058*u];
      const light=i%2?sheen:mid;
      bangs(start,arch,tip,n(.051,.042,.034),loose?.025:.02,light);
      if(w.fine){
        const x=arch[0]+.012*dir;
        bangs(start,[x,up+.009,.205-.058*u],[tip[0]+.005*dir,down-.018,.076-.072*u],.007,.005,dye(light,1.17));
      }
    }
    bangs([root*.87,.188,.071],[root*1.52,.153,.094],[-dir*.094,.071,.047],.027,.023,mid);
    if(loose){
      bangs([root,.172,.074],[-.008,.206,.188],[.077,.091,.119],.017,.017,sheen);
      if(w.fine)bangs([root,.177,.067],[.026,.155,.179],[.042,.118,.123],.005,.004,mid);
    }else{
      bangs([root,.186,.078],[.018,.216,.19],[-.035,.13,.117],.02,.017,sheen);
      if(!w.low)bangs([.044,.194,.081],[.061,.177,.169],[.059,.107,.115],.008,.008,mid);
    }
    return;
  }
  // Split fringe for the announcer and the longer, layered final coat.
  for(const s of sides){
    const x=part*.048;
    bangs([x,.199,.046],[s*.014,.272,.16],[s*.1,.13,.071],.046,.029,mid);
    bangs([x,.198,.064],[s*.046,.225,.169],[s*.091,.104,.096],.034,.021,sheen);
    if(!w.low){
      bangs([x,.208,.065],[s*.043,.212,.167],
        [s*.081,s===dir?.069:.118,.104],.015,.013,mid);
      bangs([x,.212,.027],[s*.104,.239,.123],[s*.101,.112,.069],.032,.023,sheen);
    }
    if(w.fine){
      bangs([x,.198,.054],[s*.036,.237,.184],[s*.083,.105,.106],.006,.005,dye(sheen,1.29));
      bangs([x,.21,.057],[s*.071,.199,.159],[s*.098,.077,.081],.009,.006,mid);
    }
    if(long){
      bangs([x,.225,.042],[s*.139,.256,.144],[s*.133,-.049,.021],.041,.029,mid);
      bangs([x,.216,.063],[s*.148,.234,.122],[s*.107,-.101,.043],.028,.017,sheen);
      if(!w.low)bangs([x,.211,.05],[s*.145,.206,.14],[s*.104,.01,.101],.016,.014,sheen);
      if(w.fine)bangs([x,.22,.07],[s*.158,.244,.134],[s*.152,-.063,.043],.008,.006,mid);
    }
  }
  bangs([-.004,.195,.026],[.014,.226,.183],[.056,long?.083:.113,.122],.023,.014,sheen);
  if(long)bangs([.007,.225,.058],[-.078,.249,.18],[-.03,.099,.119],.019,.011,mid);
}

// Two types of spectacles, a close-cut beard and earpieces are sewn to
// the same head joint as the face. Keep the brows and lids independent.
function accessories(w,{head},{id,gold,gem}){
  if(w.low)return;
  const {n,patch,strip,disc}=w;
  if(id===2||id===6){
    const round=id===2,metal=round?0xbf9a63:0x273049;
    for(const s of sides){
      const rim=[],segments=n(6,12,24);
      for(let j=0;j<=segments;j++){
        const a=tau*j/segments;
        const curve=x=>Math.sign(x)*Math.abs(x)**(round?1:.54);
        const point=r=>{
          const x=.044+(.035+r)*curve(Math.cos(a));
          const y=.083+((round?.03:.021)+r)*curve(Math.sin(a));
          return [s*x,y,.138-.248*x+.069*(y-.083)];
        };
        rim.push([point(0),point(.0037)]);
      }
      strip(head,rim,metal,alloy);
      strip(head,[
        [[s*.08,.084,.117],[s*.08,.09,.117]],
        [[s*.093,.087,.104],[s*.093,.094,.104]],
        [[s*.105,.086,.011],[s*.105,.094,.011]]
      ],metal,alloy);
      if(w.fine){
        patch(head,[[s*.063,.095,.123],[s*.05,.094,.126],[s*.064,.106,.123]],0xb3d2e7,alloy);
        disc(head,s*.082,.089,.119,.0024,.0024,gem,enamel,6);
      }
    }
    strip(head,[
      [[-.014,.086,.134],[-.013,.09,.134]],
      [[0,.09,.139],[0,.093,.139]],
      [[.014,.086,.134],[.013,.09,.134]]
    ],metal,alloy);
  }
  if(id===9)for(const s of sides)disc(head,s*.104,.027,.02,.008,.01,gold,alloy,8);
  if(id===6||id===9||id===0){
    const s=id===9?-1:1;
    // Fitted earpiece with a brushed rim and small speaker vents.
    const steps=w.fine?16:9;
    const profile=[[.04,.031,0x1e2c47],[.64,.031,0x233555],[.666,.032,gem],
      [.75,.032,gem],[.81,.031,0x44567b],[1,.027,0x495371],[.96,.008,0x111931]]
      .filter((_,i)=>w.fine||i!==2&&i!==4);
    for(const [j,[radius,z,colour]] of profile.entries()){
      for(let i=0;i<steps;i++){
        const a=tau*i/steps,x=.017*Math.sin(a)*radius;
        const p=w.point(head,s*(.106+x),.054+.024*Math.cos(a)*radius,z-.29*x,colour,radius===.75?enamel:alloy);
        if(!j)continue;
        const next=p+(i===steps-1?1-steps:1);
        w.quad(p-steps,next-steps,next,p);
      }
    }
    for(const i of [-1,0,1]){
      const x=i*.0036,h=i?.0026:.005;
      const z=.0316-.29*x;
      patch(head,[[s*(.105+x),.054-h,z+.0004],[s*(.107+x),.054-h,z-.00025],
        [s*(.107+x),.054+h,z-.00025],[s*(.105+x),.054+h,z+.0004]],gem,enamel);
    }
    if(id===6){
      strip(head,[
        [[s*.108,.04,.031],[s*.108,.045,.031]],
        [[s*.095,.018,.062],[s*.095,.022,.062]],
        [[s*.041,.016,.111],[s*.041,.018,.111]]
      ],0x17223c);
      disc(head,s*.039,.017,.112,.009,.004,0x17223c,ink);
    }
  }
}

function coiffure(w,{head,tail,nape,fringe:locks},{roots,sheen,length,part},id,gold,gem){
  const {n,low,fine,point,quad}=w;
  const mane=id===4||id===7||id===11;
  const tied=id===1||id===5||id===8;
  const crop=id===2||id===6||id===9;
  const star=id===12||id===0||id===11;
  const swept=crop||id===3||id===7;
  const crest=id===0?.077:star?.054:id===7?.058:crop?.002:.019;
  const under=dye(roots,id===0?.957:.742),mid=dye(sheen,.69);
  const sweep=part*.085;
  // A shaped parting closes the hairline behind overlapping curls.
  const facets=n(8,14,20),rows=n(3,4,7);
  const crown=point(head,0,.244,-.017,mid,hair,-2,0);
  for(let j=1;j<=rows;j++){
    const t=j/rows;
    for(let i=0;i<facets;i++){
      const a=i*tau/facets,front=Math.cos(a);
      const rear=star?Math.max(0,1-Math.abs(front+.45)*1.79):0;
      const q=t*(1.915-.748*front+.041*Math.sin(5.1*i)+.195*rear);
      const h=.116+.128*Math.cos(q);
      const r=Math.sin(q)+.152*rear*t*t*t;
      const tone=j<2?mid:id===0?dye(roots,1.52-.516*t):under;
      const p=point(head,.111*r*Math.sin(a),h,-.017+.143*r*front,tone,hair,-2,t);
      const l=p+(i===facets-1?1-facets:1);
      if(j===1)quad(crown,l,p);
      else quad(p-facets,l-facets,l,p);
    }
  }
  // Nape and sides. The spikes on short cuts end above the ear. Long
  // styles fan out behind the coat and swing from the base of the skull.
  const count=n(7,crop?10:12,19);
  for(let i=0;i<count;i++){
    const f=i/(count-1),a=1.02+f*(tau-2.04);
    const x=Math.sin(a),z=Math.cos(a);
    const v=Math.cos(2.94*i+id);
    const back=1-Math.max(0,z),extent=.119+crest*.64;
    const y=.137-length*(.84+.19*v)*(.8+.2*back);
    const bottom=crop?y+.031:star?y+v*.039:y;
    const endZ=z*(extent+(mane?.064:star?.059:.031))-.026;
    const tip=[x*(extent+.016*v),bottom,endZ];
    if(swept||tied){
      tip[0]*=crop?.88:.928;
      tip[1]=Math.max(.012,Math.min(.143,tip[1]));
      tip[2]-=tied?.056:.023;
      if(swept){
        const twist=.032*Math.sin(3.21*a)+.019*v;
        const flat=crop?.75:.89;
        tip[0]=tip[0]*flat+twist;
        tip[1]-=.056*back+.021*Math.sin(a*7);
        tip[2]=tip[2]*flat+.017*twist;
      }
    }
    if(id===10){
      tip[0]*=.89;
      tip[2]*=.74;
      tip[1]=-.049+z*.035;
    }
    if(id===0||id===11){
      tip[0]+=v*.036;
      tip[1]+=(id===0?.041+.024*Math.sin(4.21*i):.092)*back;
      tip[2]-=(id===0?.012:.034)*back;
    }
    const width=swept?.124+.011*v:.128;
    tress(w,head,[sweep*.37,.204,-.043],[x*width,.234+crest*(.52+.29*v),z*.16-.017],
      tip,n(.077,.053,.038),star?.043:.028,[x,0,z],
      i%3?roots:mid,i%2?mid:sheen,false,nape);
    if(fine&&swept&&i%2){
      tress(w,head,[sweep*.31,.184,-.038],[x*(width+.04),.249-.026*back,z*.199-.017],
        [tip[0]+x*.012,tip[1]-.014,tip[2]+z*.017],.018,.009,[x,0,z],mid,sheen,true,nape);
    }
    if(fine&&star){
      tress(w,head,[sweep,.169,-.027],[x*.104,.25+.028*v,z*.12-.048],
        [x*(.15+.032*v),.127+.068*v,z*.203-.037],.022,.025,[x,.32,z],roots,i%2?sheen:mid,true,nape);
      tress(w,head,[sweep,.229,-.019],[x*.128,.25+.041*v,z*.167-.026],
        [tip[0]+x*.012,tip[1]-.014,tip[2]-.007],.009,.008,[x,0,z],mid,sheen,true,nape);
    }
    if(!low&&!fine&&star&&i%2===0){
      tress(w,head,[sweep,.214,-.027],[x*.136,.27+.019*v,z*.195-.037],
        [tip[0]+x*.019,tip[1]-.031,tip[2]+z*.018],.008,.007,[x,.14,z],mid,sheen,true,nape);
    }
  }
  if(!low&&id===0){
    // The undercut begins behind the ears. Overlap the curls at the neck
    // and vary their lengths so that the hair ends on an uneven edge.
    const layers=fine?10:7;
    for(let i=0;i<layers;i++){
      const a=1.332*(1-2*i/(layers-1));
      const x=Math.sin(a),z=-Math.cos(a);
      const v=Math.sin(4.102*i+.43);
      tress(w,head,[x*.09,.183,z*.107-.017],[x*.136,.114+v*.017,z*.195-.012],
        [x*.089+v*.014,.031+.016*v+.02*z,z*.112-.018],fine?.034:.044,.017,
        [x,.078,z],roots,dye(sheen,.521+.123*v),false,nape);
    }
  }
  if(!low&&id===12){
    for(const s of sides)for(const j of [0,1,2]){
      const x=s*(.058+.023*j);
      tress(w,head,[x*.8,.187,-.065],[x*1.56,.126,-.237+.068*j],
        [x*1.126,.019+.009*s+.017*Math.sin(j*3.514+s),-.179+.06*j],.008,.007,
        [x*6,.21,-1],mid,dye(sheen,.95),true,nape);
    }
  }
  w.underHair();
  const front=(p,q,r,width,light=sheen,thick=.019)=>
    tress(w,head,p,q,r,width,thick,[0,.36,1],roots,light,true,locks[r[0]<0?0:1]);
  const dir=part>0?-1:1;
  if(swept)sweptHair(w,head,locks,{id,roots,sheen,part});
  else{
    // A broken rhythm at the parting, then an asymmetrical fringe. Leave
    // at least one full eyebrow visible under the longer diagonal sweep.
    for(const s of sides){
      const long=part*s<0;
      const size=.087+.014*s*part;
      front([sweep,.221,.008],[s*size*.85,.215+crest,.136],
        [s*.103,crop?.127:.052-length*.23,.064],.049,mid,.035);
      front([sweep,.212,.031],[s*.105,.222,.102],[s*(.109+crest*.47),.1-length*.39,.057],.033,sheen,.026);
      front([sweep,.218,.048],[s*.076,.177+crest*.51,.127],
        [s*(long?.077:.094),long?.092:.111,.118],.031,mid);
      if(!low){
        front([sweep,.216,.002],[s*.14,.169,.079],[s*.099,.057-length*.28,.076],.021,mid,.014);
        front([sweep,.228,.029],[s*.116,.244+crest*.7,.089],[s*(.117+crest),.103+.8*crest,.017],.034,sheen,.031);
      }
      if(fine||!low&&star){
        front([sweep,.241,.015],[s*.058,.219,.138],[s*.087,.071,.091],.008,dye(sheen,1.2),.006);
        front([sweep,.229,.016],[s*.095,.202,.143],[s*.094,.08,.092],fine?.012:.008,mid,.009);
      }
    }
    const fringe=id===0?.134:id===1?.101:id===4?.071:id===5?.124:.088;
    front([sweep,.224,.011],[sweep-dir*.03,.197+crest,.167],[dir*.019,fringe,.137],.041,sheen,.024);
    front([sweep*.74,.231,.009],[dir*.009,.222+crest*.68,.161],
      [dir*.071,crop?.159:.113,.117],.041,mid,.027);
    if(!low){
      front([sweep,.221,.028],[sweep+dir*.035,.214,.16],[dir*.059,.139,.121],.021,sheen,.016);
      front([sweep,.221,.039],[sweep-dir*.038,.192,.149],[sweep-.011*dir,.099,.111],.023,mid,.014);
      if(fine)front([sweep,.235,.011],[sweep+dir*.018,.239,.159],[.038*dir,.098,.139],.009,dye(sheen,1.36),.006);
    }
    if(star){
      const peaks=n(3,6,12),h=id===0?.177:id===11?.152:.126;
      for(let i=0;i<peaks;i++){
        const s=(i/(peaks-1)-.5)*2,u=1-s*s;
        const lift=h*(.36+.7*u+.15*Math.sin(5*i+id));
        tress(w,head,[s*.064,.178,.034],[s*.102,.229+.067*u,.098],
          [s*.136+dir*.094*u,.161+lift-.032*s,-.084*(1+u)],n(.056,.041,.032),.029,
          [s,.91,.35],roots,i%3?sheen:mid,true);
      }
    }
  }
  if(tied||mane){
    const h=tied?.31+length:length*.91;
    const bundle=n(4,6,10);
    for(let i=0;i<bundle;i++){
      const s=i/(bundle-1)-.5,u=Math.cos(i*3.23);
      tress(w,tail,[s*.054,.008,0],[s*.16,tied?.112:-.087,tied?-.197:-.088],
        [s*(mane?.43:.24)+.018*u,-h+.065*u,-.132-.041*u],
        n(.059,.046,.039),.038,[s,.18,-1],i%3?roots:mid,i%2?sheen:mid,true);
    }
    if(tied)w.rings(tail,[
      [-.042,0,-.013,.051,.034,under],[-.032,0,-.025,.057,.044,gold,alloy],
      [.014,0,-.036,.052,.045,gem,enamel],[.026,0,-.041,.051,.044,gold,alloy]
    ],n(5,8,12));
  }
  if(!low&&(id===1||id===5||id===10||id===4)){
    for(const s of [-1,1]){
      const x=.108*s;
      w.rings(head,[
        [-.038,x,.024,.001,.001,gem,enamel],[-.012,x,.022,.009,.009,gem,enamel],
        [-.001,x,.019,.004,.004,gold,alloy],[.027,x,.014,.002,.002,gold,alloy],
        [.034,x,.013,.008,.008,gold,alloy],[.041,x,.01,.004,.004,gold,alloy]
      ],n(3,5,8));
    }
  }
}
export function sculpt(w,b,palette){
  const {id,gold,gem}=palette;
  w.fringe=[];
  coiffure(w,b,palette,id,gold,gem);
  face(w,b,palette);
  accessories(w,b,palette);
}
