import { alloy,enamel,skin,ink,dye,leather,edge,yoke,denim,raglan,webbing,tailoring,suiting,facing } from './TravellerSkin.js';

const sides=[-1,1];
const white=0xefe9e2,dark=0x11142b,jean=0x1e2844,sole=0x110e21,chrome=0xc4d2e7;
const tau=Math.PI*2;

// Cut, shirt, trousers, floating hem, jacket colour (0 inherits the
// venue accent). Match the recurring host when they leave their district.
const styles=[
  ['hood',white,0x354360,0,0x252945],
  ['crop',dark,0x14324c,0,0],
  ['vest',0xfbf5e9,0x746966,0,0x234556],
  ['biker',0x773736,0x26202c,0,0x302a31],
  ['trench',0x44326e,0x242c4a,.39,0xe2e1ea],
  ['crop',0xebdbc8,0x2a3749,0,0x255845],
  ['uniform',white,0x2b3859,0,0x2c3754],
  ['formal',0x20172e,0x29233e,0,0x742240],
  ['hood',0x273150,0x2c364d,0,0],
  ['vest',0x252632,0x3e382f,0,0x99422d],
  ['sport',white,0x212338,0,0x126056],
  ['trench',0xb286ed,0x1a1935,.58,0x382448],
  ['zip',0x151b33,0x243256,.45,0x204993]
];

export function wardrobeCut(id,accent){
  const [cut,shirt,pants,hem,color]=styles[id];
  const vest=cut==='vest'||cut==='crop';
  const formal=cut==='trench'||cut==='formal'||cut==='uniform';
  const coat=color||accent;
  const sleeve=cut==='hood'?(id===0?accent:white):cut==='zip'?dye(coat,.87):vest?shirt:coat;
  return {accent,cut,shirt,pants,hem,coat,sleeve,vest,formal};
}

function jacket(w,{torso,head,hips},{id,coat,lining,gold,shirt,accent,hem,tone,cut,formal}){
  const {n,low,fine,point,quad,patch,rings,strip}=w;
  const slim=[1,4,5,10].includes(id),hood=cut==='hood',crop=cut==='crop';
  const raised=cut==='zip'||cut==='formal';
  const trim=cut==='formal'?gold:cut==='zip'?white:formal?dye(coat,1.31):accent;
  const seam=dye(coat,.63);
  const span=slim?.92:id===3||id===9?1.12:1;
  const neck=[
    [.405,-.009,.088,.074,.79,0],
    [.434,-.012,.113,.087,.83,0],
    [.458,-.016,.087,.073,.92,0],
    [.476,-.017,.068,.065,.91,.06],
    [.506,-.014,.055,.06,.84,.13],
    [.539,-.007,.054,.061,.76,.43],
    [.563,-.002,.056,.063,.69,.65],
    [.595,.004,.059,.07,.63,.87],
    [.629,.021,.062,.078,.66,.98],
    [.645,.024,.056,.065,.63,1]
  ];
  rings(torso,neck.filter((_,i)=>low?i%2===0:i>0&&i<9)
    .map(([y,z,x,d,v,t])=>[y,0,z,x*span,d,dye(tone,v),skin,head,t]),n(6,10,16),
    (b,x,y,z,c,k,other,ratio,a)=>{
      const sine=Math.abs(Math.sin(a)),front=Math.cos(a);
      const tendon=Math.max(0,1-Math.abs(sine-.68)*4);
      const line=.0025*tendon*Math.max(0,1-Math.abs(y-.523)*14);
      point(b,x+Math.sign(x)*line,y-.006*sine*(y<.49)-.005*front,z+line*front,c,k,5,y,other,ratio);
    });
  // The shirt stays attached to the waist under the open jacket.
  const waist=slim?.123:.143;
  const profile=[
    [-.026,.155,.099],[.027,.149,.106],[.063,waist+.004,.103],[.126,waist,.101],
    [.201,waist+.009,.117],[.264,.162,.13],[.316,.171,.136],[.377,.19,.133],
    [.421,.18,.117],[.448,.153,.102],[.468,.111,.084],[.478,.073,.074]
  ];
  const open=id===2?.51:hood?.16:cut==='sport'?.11:cut==='uniform'?.13:cut==='zip'?.6:.46;
  const inner=profile.map(([y,x,z],j)=>[y,0,0,x*(j===10?.831:j===9?.91:1),z,j===10?dye(shirt,.46):shirt,0,
    hips,Math.max(0,Math.min(1,(.079-y)/.098))]);
  // The sewn back of the jacket covers the inner shirt. Keep the
  // complete shoulders, neckline and all the exposed midriff on a crop.
  const covered=(a,y)=>y>=(crop?.282:.027)&&y<.44&&Math.cos(a+Math.PI/n(7,11,18))<.147;
  if(fine){
    // Turn the top of the shirt into the ribbed neck itself. A separate
    // tube here can cut through both the collar and the jacket.
    inner.splice(10,2,
      [.453,0,-.004,.114,.096,dye(shirt,.65)],
      [.458,0,-.004,.107,.099,dye(shirt,1.08)],
      [.476,0,-.006,.082,.084,dye(shirt,.97)],
      [.477,0,-.009,.061,.061,dye(shirt,.57)]);
  }
  const shirtRows=inner.filter((_,i)=>fine||(low?[0,5,10]:[0,2,4,6,8,10,11]).includes(i));
  rings(torso,shirtRows,n(7,11,18),(b,x,y,z,c,k,other,ratio,a)=>{
    const side=Math.sin(a);
    const turn=Math.min(1,Math.max(0,(y-.413)*22));
    const drop=turn*(.006*side*side+.008*Math.cos(a));
    point(b,x,y-drop,z,c,k,a/tau,y,other,ratio);
  },covered);
  const first=crop?4:hem?0:1;
  const rows=profile.filter((_,i)=>i>=first&&i<11&&(fine||
    (low?[0,1,4,7,9,10]:[0,1,2,4,6,7,8,9,10]).includes(i)));
  const count=n(10,16,30);
  const weight=y=>Math.max(0,Math.min(1,(.082-y)/.106));
  for(const [j,[y,rx,rz]] of rows.entries()){
    const angle=open+Math.max(0,y-.274)*1.23;
    const bottom=j===0;
    for(let i=0;i<=count;i++){
      const u=i/count;
      const rim=low?u:i===0?0:i===count?1:.012+.976*(i-1)/(count-2);
      const a=angle+(tau-2*angle)*rim,cs=Math.cos(a),sn=Math.sin(a);
      const wrinkled=Math.sin(a*7+y*13);
      const side=Math.abs(rim-.5);
      const ridge=.5+.5*Math.cos((side-.043)*54-3.1*y);
      const ripple=id===12?.008*ridge*(.54+.46*Math.sin(y*18)):0;
      const fold=(bottom?.006:.003)*wrinkled+ripple;
      const puff=hood?.018:0;
      const x=(rx+.016+fold+puff)*sn;
      const z=(rz+.017+fold+puff)*cs;
      const delta=.004*Math.cos(9*a)+.006*Math.sin(5*a);
      // Form the clavicle with the neck and drop the outer shoulder.
      // Fine darts contour the front at the armpit and above the belt.
      const shoulder=Math.max(0,Math.min(1,(y-.389)*19));
      const edgeDrop=shoulder*(.019*sn*sn+.005*cs);
      const h=y+(crop&&bottom?.002*sn:delta)-(bottom&&cs>0?.019:0)-edgeDrop+shoulder*.013;
      const edge=i===0||i===count;
      const armhole=Math.max(0,(Math.abs(sn)-.83)*5)*Math.max(0,1-Math.abs(y-.326)*9);
      const color=bottom?seam:edge?trim:cs<-.91?dye(coat,.87):wrinkled<-.7?dye(coat,.88):coat;
      const shade=id===12?.815+.247*ridge+.083*wrinkled:.966+.083*ridge+.069*wrinkled;
      const pigment=dye(color,shade-.256*armhole);
      const p=point(torso,x,h,z,pigment,id===12?yoke:tailoring,rim,y,hips,weight(y));
      if(j&&i)quad(p-count-2,p-count-1,p,p-1);
    }
  }
  if(fine){
    // Carry the shoulder seam right under the collar. The final row
    // curves inwards from the shoulder to hide the edge of the shirt.
    const gap=Math.max(.859,open+.361);
    for(let i=0;i<=count;i++){
      const u=i/count,a=gap+(tau-2*gap)*u;
      const x=.091*span*Math.sin(a),z=.096*Math.cos(a)-.009;
      const y=.478-.006*Math.cos(a)+.002*Math.sin(6*a);
      const p=point(torso,x,y,z,seam,id===12?yoke:tailoring,u,y);
      if(i)quad(p-count-2,p-count-1,p,p-1);
    }
  }
  if(hood){
    // Hood pulled back. The two folded halves meet between the shoulders.
    rings(torso,[
      [.249,0,-.137,.034,.029,seam],
      [.337,0,-.135,.145,.072,coat],
      [.422,0,-.116,.18,.107,coat],
      [.466,0,-.112,.165,.105,accent],
      [.489,0,-.107,.126,.082,coat],
      [.471,0,-.104,.114,.073,seam],
      [.343,0,-.107,.046,.048,lining]
    ],n(6,10,16));
  }
  for(const s of sides){
    const high=raised?.556:formal?.506:hood?.515:.478;
    const dx=raised?.139:formal?.122:.106;
    const lifted=raised||formal;
    const collar=[
      [[.091*s,.394,.138],[.122*s,.42,.125]],
      [[.068*s,.419,.126],[dx*s,high-.018,.091]],
      [[.06*s,.441,.093],[dx*s,high,.079]],
      [[.076*s,.455,.054],[(dx-.005)*s,high+.004,.036]],
      [[.087*s,.452,-.013],[(dx-.009)*s,high+.008,-.015]],
      [[.081*s,.444,-.056],[(dx-.014)*s,high+.007,-.072]],
      [[.06*s,.436,-.096],[.091*s,high+.008,-.112]],
      [[.029*s,.431,-.119],[.051*s,high+.009,-.138]],
      [[0,.43,-.124],[0,high+.009,-.141]]
    ].filter((_,j)=>fine||j%2===0);
    const lapel=raised?lining:formal?shirt:hood?accent:coat;
    strip(torso,collar.map(([a,b],i)=>[a,b,dye(lapel,i<2?.83:1)]),lapel,facing);
    if(!low){
      const tape=collar.map(([a,b])=>{
        const bias=i=>i===0?b[0]*.026:i===1?.0019:b[2]*.019;
        const t=Math.min(.19,.006/(Math.abs(b[1]-a[1])+.008));
        return [b.map((v,i)=>v+bias(i)),b.map((v,i)=>v*(1-t)+t*a[i]+bias(i))];
      });
      strip(torso,tape,raised?trim:seam);
      if(fine){
        const edge=tape.map(([outer],i)=>[outer,collar[i][1].map((v,j)=>v*(j===1?1:.976))]);
        strip(torso,edge,raised?trim:dye(lapel,1.27));
      }
      if(!lifted&&!hood){
        strip(torso,[
          [[s*.087,.452,.089],[s*.113,.413,.127]],
          [[s*.081,.396,.143],[s*.138,.383,.119]],
          [[s*.085,.353,.152],[s*.115,.338,.139]],
          [[s*.092,.335,.15],[s*.094,.303,.148]]
        ],dye(coat,1.16),facing);
      }
      if(hood){
        strip(torso,[
          [[.092*s,.456,.111],[.099*s,.456,.111]],
          [[.08*s,.382,.159],[.086*s,.381,.159]],
          [[.062*s,.314,.174],[.068*s,.312,.174]],
          [[.059*s,.237,.157],[.065*s,.236,.157]]
        ],white);
        patch(torso,[[.058*s,.237,.157],[.067*s,.239,.157],[.065*s,.213,.153],[.056*s,.218,.153]],chrome,alloy);
      }else if(formal||raised||cut==='biker'){
        const light=dye(coat,raised?1.32:1.16);
        const fold=[
          [[.076*s,.212,.133],[.081*s,.224,.128],seam],
          [[.082*s,.276,.149],[.106*s,.272,.132],light],
          [[.089*s,.323,.156],[.129*s,.321,.129],light],
          [[.093*s,.364,.154],[.146*s,.352,.121],dye(light,1.13)],
          [[.093*s,.379,.151],[.122*s,.383,.135],coat],
          [[.088*s,.411,.136],[.129*s,.419,.11],light]
        ].filter((_,i)=>fine||i!==1&&i!==2);
        strip(torso,fold,light,facing);
        strip(torso,[
          [[.088*s,.376,.153],[.134*s,.393,.128]],
          [[.074*s,.428,.128],[.153*s,.423,.094]],
          [[.069*s,.449,.096],[.113*s,.446,.09]]
        ],coat,facing);
        if(fine){
          const lip=fold.map(([a,b])=>[a,b.map((z,i)=>a[i]+(z-a[i])*.091+(i===2?.0015:0))]);
          strip(torso,lip,trim);
          strip(torso,fold.map(([,b])=>[b,[b[0],b[1]-.001,b[2]-.008]]),seam);
        }
      }
      if(!crop){
        strip(torso,[
          [[.115*s,.064,.089],[.122*s,.071,.089]],
          [[.142*s,.117,.071],[.15*s,.125,.071]],
          [[.162*s,.174,.048],[.172*s,.182,.047]]
        ],seam);
      }
      // Ribbon across the back yoke of the shorter jackets.
      if(!hood&&!formal&&id!==12){
        const y=crop?.239:.329;
        strip(torso,[
          [[0,y,-.163],[0,y+.016,-.163]],
          [[s*.092,y+.032,-.142],[s*.105,y+.048,-.142]],
          [[s*.165,y+.048,-.089],[s*.17,y+.063,-.089]]
        ],trim);
      }
    }
  }
  if(low)return;
  if(cut==='uniform'||cut==='trench'){
    const silk=id===6?0x93364a:accent;
    patch(torso,[[0,.133,.119],[-.029,.178,.13],[-.009,.421,.123],[.01,.421,.123],[.026,.178,.13]],silk);
    patch(torso,[[-.024,.454,.099],[.024,.454,.099],[.013,.412,.124],[-.013,.412,.124]],silk);
    for(const s of sides)patch(torso,[[0,.456,.097],[s*.037,.393,.146],[s*.077,.459,.096]],white);
  }else if(cut==='zip'||cut==='biker'||crop){
    for(const s of sides){
      const chain=[];
      const links=fine?8:5;
      for(let i=0;i<=links;i++){
        const t=i/links,x=(1-t)*.083,y=.435-t*.109,z=.083+.069*Math.sin(t*1.52);
        chain.push([[x*s,y,z],[(x+.004)*s,y+.004,z]]);
      }
      strip(torso,chain,chrome,alloy);
    }
    patch(torso,[[-.01,.327,.153],[.018,.318,.155],[.014,.269,.153],[-.014,.276,.153]],chrome,alloy);
    patch(torso,[[-.005,.321,.155],[.013,.314,.157],[.01,.277,.155],[-.009,.282,.155]],dark);
  }else if(id===2||id===9){
    for(const s of sides){
      patch(torso,[[.081*s,.317,.143],[.172*s,.312,.08],[.149*s,.236,.092],[.084*s,.241,.137]],seam);
      patch(torso,[[.083*s,.311,.146],[.168*s,.306,.086],[.147*s,.278,.102],[.081*s,.286,.147]],dye(coat,1.15));
    }
  }
  if(fine&&!crop){
    // Stitching on the two folded pocket openings.
    for(const s of sides)for(let i=0;i<5;i++){
      const x=.117+i*.008,y=.066+i*.016,z=.094-i*.009;
      patch(torso,[[s*x,y,z],[s*(x+.004),y+.008,z-.003],[s*(x+.002),y+.009,z-.003]],trim,ink);
    }
  }
  if(id===12||id===0||id===9){
    // Adjustable canvas messenger strap, front and back loops.
    for(const s of sides){
      const strap=[
        [[-.126,.465,.026*s],[-.091,.477,.026*s]],
        [[-.122,.451,.08*s],[-.084,.473,.081*s]],
        [[-.123,.439,.104*s],[-.085,.462,.119*s]],
        [[-.089,.391,.163*s],[-.043,.401,.168*s]],
        [[-.029,.311,.181*s],[.004,.335,.181*s]],
        [[.056,.21,.169*s],[.089,.227,.167*s]],
        [[.134,.109,.117*s],[.158,.13,.091*s]],
        [[.17,.037,.049*s],[.182,.063,.03*s]],
        [[.157,.029,.012*s],[.173,.049,.004*s]]
      ];
      if(hood){
        // The hood sits above the padded shoulder strap.
        for(const row of strap)for(const p of row)p[2]*=1.069;
      }
      strip(torso,strap,dark,webbing);
      if(fine){
        for(const side of [0,1]){
          const lip=strap.map(pair=>{
            const p=pair[side];
            return [p,[p[0],p[1],p[2]-.005*s]];
          });
          strip(torso,lip,0x15162b);
        }
      }
    }
    strip(torso,[
      [[-.126,.465,-.026],[-.091,.477,-.026]],
      [[-.125,.47,0],[-.091,.479,0]],
      [[-.126,.465,.026],[-.091,.477,.026]]
    ],dark,webbing);
    const level=hood?.194:.182;
    patch(torso,[[.011,.272,level],[.043,.298,level],[.055,.282,level-.002],[.021,.257,level-.003]],chrome,alloy);
    patch(torso,[[.019,.271,level+.001],[.043,.291,level+.001],[.048,.284,level],[.026,.264,level-.001]],dark);
  }
  if(id===12&&fine){
    // The rear adjusting loop is a separate metal casting. It brackets
    // both layers of the strap where it passes the shoulder blade.
    const loop=[[-.023,.284,-.187],[.016,.31,-.187],[.042,.277,-.182],[.002,.249,-.181]];
    patch(torso,loop,chrome,alloy);
    patch(torso,[[-.016,.282,-.188],[.015,.302,-.188],[.035,.279,-.183],[.003,.257,-.183]],dark);
    patch(torso,[[-.011,.266,-.186],[.024,.291,-.187],[.027,.287,-.187],[-.008,.262,-.186]],chrome,alloy);
    // Padded shoulder return and sliding keeper near the hip.
    strip(torso,[
      [[-.126,.437,-.107],[-.083,.463,-.122]],
      [[-.109,.423,-.149],[-.067,.436,-.151]],
      [[-.092,.39,-.169],[-.042,.401,-.174]],
      [[-.061,.349,-.18],[-.019,.37,-.18]]
    ],0x25314b,webbing);
    strip(torso,[
      [[-.061,.35,-.181],[-.017,.371,-.181]],
      [[-.058,.344,-.182],[-.013,.366,-.182]]
    ],0x748394,alloy);
    for(let i=0;i<2;i++){
      const x=.089+i*.013,y=.172-i*.017,z=-.145+i*.009;
      patch(torso,[[x,y,z],[x+.026,y+.021,z+.017],[x+.031,y+.011,z+.022],[x+.006,y-.01,z+.004]],
        i?0x8c423e:0x11192c);
    }
    // Rear welt pulls with miniature metal rivets on the jacket.
    for(const s of sides){
      patch(torso,[[s*.069,.146,-.125],[s*.077,.148,-.124],[s*.083,.124,-.127],[s*.075,.122,-.128]],chrome,alloy);
      patch(torso,[[s*.074,.128,-.129],[s*.085,.129,-.128],[s*.089,.092,-.125],[s*.079,.091,-.127]],dark);
      patch(torso,[[s*.079,.124,-.13],[s*.081,.124,-.13],[s*.084,.098,-.127]],chrome);
    }
  }
}
function belt(w,{hips},{id,coat,pants,formal,accent,hem}){
  const {n,low,fine,rings,patch,relief,strip}=w;
  const buckle=formal?0xa9a7a5:chrome;
  rings(hips,[
    [-.091,0,0,.129,.097,dye(pants,.61)],
    [-.023,0,0,.178,.117,pants],
    [.031,0,0,.169,.109,pants],
    [.106,0,0,.15,.105,dark]
  ],n(6,9,16));
  rings(hips,[
    [.039,0,0,.178,.129,dark],
    [.092,0,0,.173,.127,dark],
    [.096,0,0,.144,.091,dark]
  ],n(6,10,18));
  if(low)return;
  relief(hips,[[-.044,.043],[.043,.043],[.044,.089],[-.044,.089]],.128,.01,buckle);
  patch(hips,[[-.035,.051,.14],[.035,.051,.14],[.035,.081,.14],[-.035,.081,.14]],dark);
  patch(hips,[[-.04,.061,.142],[.009,.061,.142],[.009,.067,.142],[-.04,.067,.142]],buckle,alloy);
  const c=id===12?0x462e33:coat;
  if(hem){
    // Break the line of the long coat with a flat cross-belt and two
    // loops at the side seams. Its centre sits under the canvas strap.
    const material=id===12?0x162651:dye(coat,.8);
    const loop=dye(coat,1.14);
    function piece(a,b,y,h,colour,raise=0,steps=1){
      const points=[];
      for(let j=0;j<=steps;j++){
        const q=a+(b-a)*j/steps;
        const x=(.186+raise)*Math.sin(q),z=-(.151+raise)*Math.cos(q);
        points.push([[x,y,z],[x,y+h,z]]);
      }
      strip(hips,points,colour);
    }
    piece(-1.78,1.78,.086,.049,material,0,n(8,10,19));
    for(const s of sides){
      piece(.79*s,.936*s,.08,.063,loop,.003);
      if(fine){
        piece(.81*s,.914*s,.124,.006,chrome,.005);
        piece(1.43*s,1.56*s,.079,.063,loop,.003);
        piece(.745*s,1.727*s,.092,.002,loop,.002,5);
        piece(0,.747*s,.092,.002,loop,.002,5);
      }
    }
  }
  // Stitched Deck case with a snap closure on the outer hip.
  relief(hips,[[-.192,-.027],[-.113,-.036],[-.096,-.012],[-.103,.091],[-.191,.094]],.054,.058,c);
  patch(hips,[[-.187,.088,.114],[-.112,.085,.114],[-.113,.047,.114],[-.141,.03,.114],[-.184,.048,.114]],dye(c,.78));
  patch(hips,[[-.151,.055,.116],[-.138,.055,.116],[-.137,.041,.116],[-.151,.041,.116]],buckle,alloy);
  if(fine){
    for(let i=0;i<5;i++){
      const y=-.015+i*.018;
      patch(hips,[[-.175,y,.114],[-.173,y,.114],[-.173,y+.009,.114],[-.175,y+.009,.114]],chrome);
      patch(hips,[[.061+i*.006,.06,.134],[.063+i*.006,.06,.134],[.063+i*.006,.074,.134],[.061+i*.006,.074,.134]],accent);
    }
    for(const s of sides)patch(hips,[[.077*s,.101,.121],[.091*s,.101,.118],[.09*s,.024,.119],[.075*s,.024,.123]],dye(pants,1.5));
  }
}

function legs(w,{s,leg,shin,kneecap,ankle},{accent,pants,cut,formal,id}){
  const {n,low,fine,rings,patch,point}=w;
  const relaxed=cut==='hood'||cut==='vest';
  const light=dye(pants,1.34),shadow=dye(pants,.84),crease=dye(pants,.63);
  const k=relaxed?1.12:id===12?.94:1;
  const upper=[
    [0,0,.005,.061*k,.068*k,shadow,0,leg,0,kneecap],
    [-.45,0,.004,.062*k,.069*k,pants,0,kneecap,.73,leg],
    [-.431,0,.003,.064*k,.068*k,light,0,kneecap,.24,leg],
    [-.414,0,-.002,.061*k,.065*k,shadow],
    [-.391,0,.001,.064*k,.072*k,light],
    [-.343,0,-.004,.068*k,.076*k,pants],
    [-.249,-s*.005,-.004,.078*k,.089*k,pants],
    [-.154,-s*.007,-.009,.09,.111,pants],
    [-.078,-s*.011,-.01,.102,.127,shadow],
    [.018,-s*.012,0,.086,.1,pants],
    [.055,-s*.016,0,.051,.072,shadow]
  ];
  const lower=[
    [-.46,0,0,.045,.052,crease,0,ankle,.9],
    [-.402,0,.002,.048*k,.051*k,shadow,0,ankle,.57],
    [-.375,.001,-.003,.049*k,.056*k,crease,0,ankle,.34],
    [-.359,.001,-.002,.056*k,.062*k,pants],
    [-.345,0,.003,.053*k,.059*k,light],
    [-.328,0,.002,.046*k,.056*k,shadow],
    [-.311,.001,.001,.051*k,.058*k,pants],
    [-.266,.003,-.006,.052*k,.064*k,pants],
    [-.181,.004,-.011,.058*k,.071*k,pants],
    [-.125,.003,-.012,.061*k,.073*k,light],
    [-.072,0,-.004,.06*k,.069*k,pants],
    [-.042,0,-.003,.055*k,.066*k,crease,0,kneecap,.21],
    [-.021,0,.003,.061*k,.068*k,pants,0,kneecap,.61]
  ];
  // The calf creases slope towards the back of the knee. At the ankle,
  // the cloth gathers just above the boot rather than forming rings.
  const calf=lower.filter((_,i)=>fine||(low?[0,7]:[0,2,4,7,9,11]).includes(i));
  for(const row of calf)row[9]=shin;
  const thigh=upper.filter((_,i)=>fine||(low?[0,7,9]:[0,4,6,7,8,10]).includes(i));
  rings(leg,calf.concat(thigh),n(5,8,14),(b,x,y,z,c,surface,other,ratio,a)=>{
    const h=(b===leg?0:.466)-y;
    const cs=Math.cos(a),sn=s*Math.sin(a);
    const easing=Math.max(0,1-Math.abs(h-.455)*7,1-Math.abs(h-.815)*12);
    const crease=Math.sin(3*a*s+33*h);
    const crease2=Math.cos(a*2*s-41*h);
    const fold=easing*(.0028*crease+.0019*crease2);
    const offset=easing*(.01*sn+.005*cs*sn+.0016*crease);
    const tint=dye(c,1+.11*cs+.1*sn+.131*easing*crease2);
    point(b,x+s*sn*fold,y+offset,z+cs*fold,tint,denim,.3-.24*sn,h,other,ratio);
  });
  footwear(w,ankle,{accent,formal,id});
  if(low)return;
  if(relaxed||id===12){
    patch(leg,[[s*.036,-.16,.104],[s*.088,-.13,.061],[s*.083,-.246,.039],[s*.03,-.263,.097]],shadow);
    patch(leg,[[s*.036,-.16,.105],[s*.091,-.138,.061],[s*.086,-.175,.06],[s*.035,-.19,.103]],light);
    patch(leg,[[s*.048,-.169,.101],[s*.064,-.162,.094],[s*.064,-.173,.094],[s*.048,-.181,.101]],dark);
  }
  if(fine){
    // Fold highlights are triangular on the outside and broader where
    // the fabric compresses. There is no separate floating knee shell.
    patch(shin,[[s*.043,-.055,-.052],[s*.028,-.072,-.064],[s*.046,-.06,-.051]],shadow);
    patch(shin,[[s*.053,-.305,-.014],[s*.048,-.313,-.029],[s*.051,-.292,.009]],light);
    patch(shin,[[s*.04,-.335,-.04],[s*.023,-.34,-.052],[s*.04,-.346,-.041]],shadow);
  }
}

// Shoe panels are fitted to the same last. The heel is narrow, the toe
// box spreads at the ball of the foot and turns up clear of the pavement.
function footwear(w,ankle,{accent,formal,id}){
  const {n,low,fine,rings,patch,point,strip}=w;
  const player=id===12;
  const lining=formal?0x4c3738:player?0xd14236:id===2?0xa77546:accent;
  const leather=formal?0x2b2530:id%2?white:0x273148;
  const toe=dye(leather,1.19),welt=formal?sole:player?0xa7b0cc:0xe9ddd3;
  const boot=[
    [-.092,0,.061,.061,.138,sole],
    [-.087,0,.062,.064,.142,sole],
    [-.083,0,.062,.065,.143,welt],
    [-.062,0,.062,.064,.143,welt],
    [-.058,0,.061,.063,.142,sole],
    [-.05,0,.065,.062,.138,leather],
    [-.035,0,.048,.061,.125,toe],
    [-.021,0,.027,.059,.106,leather],
    [.014,0,.007,.055,.081,leather],
    [.056,0,0,.054,.064,leather],
    [.067,0,0,.056,.065,lining],
    [.074,0,0,.058,.066,lining],
    [.088,0,.004,.059,.066,leather],
    [.094,0,.004,.052,.059,sole],
    [.082,0,.004,.044,.052,sole]
  ];
  rings(ankle,boot.filter((_,i)=>fine||(low?[0,5,10]:[0,3,4,6,7,9,11,13]).includes(i)),n(5,8,14),
    (b,x,y,z,c,k,other,ratio,a)=>{
      const cs=Math.cos(a),sn=Math.sin(a),slope=Math.max(0,cs-.7);
      const upper=y>0;
      const rise=upper?.013*cs:Math.max(0,-.014-y)*.34*slope;
      const width=upper?1:.99+.16*Math.abs(cs)+.13*cs;
      point(b,x*width,y+rise,z,c,0);
    });
  if(low)return;
  const heel=player?0x243761:dye(leather,.79);
  for(const d of sides){
    strip(ankle,[
      [[0,-.056,-.083],[0,.057,-.068]],
      [[d*.036,-.054,-.057],[d*.039,.063,-.049]],
      [[d*.059,-.045,.017],[d*.053,.01,.004]],
      [[d*.062,-.045,.084],[d*.057,-.028,.084]]
    ],heel);
    patch(ankle,[[d*.053,-.032,.145],[d*.038,.047,.061],[d*.021,.055,.072],[d*.027,-.03,.161]],heel);
    if(!formal){
      patch(ankle,[[d*.063,-.044,.012],[d*.063,-.047,.082],[d*.061,-.036,.058],[d*.056,.027,-.016]],lining);
      patch(ankle,[[d*.064,-.032,.021],[d*.058,.033,-.006],[d*.065,-.028,.047]],welt);
    }
    if(fine){
      strip(ankle,[
        [[0,-.052,-.084],[0,-.014,-.085]],
        [[d*.04,-.052,-.056],[d*.04,-.029,-.059]],
        [[d*.057,-.051,-.013],[d*.058,-.048,-.014]]
      ],dark);
      patch(ankle,[[d*.063,-.04,.115],[d*.055,.006,.052],[d*.063,-.032,.119]],welt);
      // Slender sole grooves run around the heel as well as across the toe.
      for(let j=0;j<4;j++){
        const a=.38*j-.12,z=-.077+.142*(1-Math.cos(a)),x=.065*Math.sin(a);
        patch(ankle,[[d*x,-.086,z-.004],[d*(x+.004),-.086,z-.003],[d*x,-.073,z-.002]],sole);
      }
    }
  }
  strip(ankle,[
    [[-.013,-.04,-.085],[.013,-.04,-.085]],
    [[-.014,.019,-.077],[.014,.019,-.077]],
    [[-.013,.066,-.071],[.013,.066,-.071]],
    [[-.011,.104,-.061],[.011,.104,-.061]],
    [[-.011,.094,-.044],[.011,.094,-.044]]
  ],formal?sole:leather);
  patch(ankle,[[-.012,.028,-.079],[.012,.028,-.079],[.012,.05,-.076],[-.012,.05,-.076]],lining);
  if(!fine)return;
  patch(ankle,[[-.009,.009,-.08],[.009,.009,-.08],[.009,.013,-.08],[-.009,.013,-.08]],welt);
  patch(ankle,[[-.009,.017,-.08],[.009,.017,-.08],[.009,.021,-.08],[-.009,.021,-.08]],welt);
  for(let i=0;i<5;i++){
    const y=.042-.016*i,z=.081+i*.009+.002*i*i;
    for(const d of sides){
      const x=.029*d;
      patch(ankle,[[x,y,z],[-x,y-.012,z+.013],[-x,y-.017,z+.016],[x,y-.005,z+.003]],formal?dark:d===1?chrome:white);
      patch(ankle,[[x,y+.003,z],[x+.005*d,y,z],[x,y-.004,z+.004],[x-.005*d,y,z+.004]],chrome,alloy);
    }
  }
  // The tread reads during toe-off and closes the underside of the boot.
  patch(ankle,Array.from({length:14},(_,i)=>{
    const a=tau*i/14,cs=Math.cos(a),sn=Math.sin(a);
    return [.061*sn*(.99+.16*Math.abs(cs)+.13*cs),-.092+.02652*Math.max(0,cs-.7),.061+.138*cs];
  }),sole);
}
function sleeves(w,{s,arm,forearm,crook,wrist,fingers,thumb,thumbTip},{gold,lining,accent,coat,gem,id,vest,cut,sleeve,tone,formal,stars,equipmentSide,starSide}){
  const {n,low,fine,rings,strip,patch,point,quad}=w;
  const sleeveless=vest&&id!==1;
  const short=vest||cut==='sport',uniform=cut==='uniform',loose=cut==='hood';
  const fitted=stars&&id===12&&s===(starSide??-1);
  const equipped=s===(equipmentSide??(id===12?1:-1));
  const hide=fitted?white:equipped||formal?jean:tone,k=fitted?leather:equipped||formal?0:skin;
  const main=sleeve,light=dye(main,1.14),shade=dye(main,.72),cuff=formal?coat:lining;
  const width=loose?1.09:short?.89:1;
  const upper=[
    [-.334,0,-.003,.058,.063,main,0,crook,1],
    [-.316,0,-.003,.058,.063,main,0,crook,.74],
    [-.301,0,-.002,.058,.061,main,0,crook,.36],
    [-.285,0,0,.062,.066,dye(main,.86)],
    [-.268,0,0,.058,.063,light],
    [-.213,0,.001,.062,.068,main],
    [-.172,0,0,.066,.071,main],
    [-.158,s*.002,0,.069,.075,main],
    [-.118,s*.004,0,.074,.081,main],
    [-.088,s*.005,0,.077,.084,main],
    [-.046,s*.004,0,.081,.087,main],
    [-.001,-s*.003,0,.084,.085,main],
    [.04,-s*.011,0,.071,.075,main],
    [.063,-s*.026,0,.054,.053,main],
    [.073,-s*.044,0,.021,.022,main]
  ];
  for(const row of upper){
    row[3]*=width;row[4]*=width;
    if(sleeveless&&!low&&row[0]>-.057){
      row[3]*=.79;
      row[4]*=.83;
      row[1]-=.014*s;
    }
    if(short&&(row[0]<-.166||sleeveless)){
      row[5]=row[0]<-.3?dye(tone,.92):tone;row[6]=skin;
    }
  }
  const toneAt=short?tone:sleeve,surface=short?skin:0;
  const lower=[
    [-.298,0,.001,.023,.034,dye(hide,.94),k,wrist,.85],
    [-.282,0,.001,.032,.039,dye(hide,.86),k,wrist,.32],
    [-.253,0,0,.043,.046,fitted?hide:cuff,fitted?leather:0],
    [-.223,0,0,.047,.05,toneAt,surface],
    [-.162,0,0,.052,.054,toneAt,surface],
    [-.093,0,.005,.057,.064,toneAt,surface],
    [-.053,0,.002,.055,.062,dye(toneAt,.9),surface],
    [-.031,0,-.001,.056*width,.061*width,toneAt,surface,crook,.36],
    [-.016,0,-.003,.057*width,.063*width,toneAt,surface,crook,.74]
  ].filter((_,i)=>fine||(low?[0,4]:[0,2,3,4,5,6,7]).includes(i));
  for(const row of lower)row[9]=forearm;
  const profile=lower.concat(upper.filter((_,i)=>fine||(low?[0,5,10,14]:[0,2,5,7,10,11,13,14]).includes(i)));
  if(short&&!low&&!sleeveless){
    // End the cuff with an actual edge where the fabric meets the arm.
    const pos=profile.findIndex(row=>row[0]===-.158);
    profile.splice(pos,0,[-.164,0,0,.063,.071,main,0]);
  }
  function shape(b,x,y,z,c,k,other,ratio,a,band=false){
    const sn=Math.sin(a)*s,cs=Math.cos(a);
    const h=b===arm?y:y-.334;
    const crease=Math.sin(3*s*a-66*h);
    const drape=Math.min(1,Math.abs(h+.334)*18)*Math.max(0,1-Math.abs(h+.274)*7);
    const folded=h<-.469||h>-.088||short?0:drape*(.0056*crease+.0016*Math.sin(5*a+44*h));
    const bend=Math.max(0,1-Math.abs(h+.334)*16);
    const bulge=short?.0035*Math.max(0,1-Math.abs(h+.223)*19)*cs:0;
    const roll=folded+bulge+.0035*bend*Math.max(0,-cs);
    const t=k===skin||band?c:dye(c,.954+.076*sn+.064*cs+.036*crease+.096*drape*crease-.093*bend*cs);
    const finish=band?k:id===12&&h>=-.172?raglan:k===skin?skin:h>-.44?suiting:k;
    const rounded=Math.max(0,Math.min(1,(h+.09)*6.07));
    const axillary=.029*Math.max(0,-sn)*rounded;
    const bias=.013*drape*cs+.007*sn*Math.min(1,rounded*4);
    // Blend the deltoid into the clavicle. Lift the inner seam with the
    // chest while keeping the deltoid free to turn during the draw.
    const share=rounded*rounded*(.28-.243*sn);
    return point(b,x-s*axillary+s*sn*roll,y+bias+folded,z+cs*roll,t,finish,.5+.5*cs,h,
      share?arm.parent:other,share||ratio);
  }
  rings(arm,profile,n(5,8,14),(b,x,y,z,c,k,other,ratio,a)=>shape(b,x,y,z,c,k,other,ratio,a));
  if(!low){
    if(sleeveless){
      rings(arm,[
        [-.057,-s*.011,0,.083,.094,lining],
        [-.046,-s*.012,0,.086,.093,coat],
        [.009,-s*.012,0,.085,.093,coat],
        [.053,-s*.023,0,.069,.075,coat],
        [.076,-s*.037,0,.044,.052,coat],
        [.086,-s*.045,0,.008,.01,coat]
      ],n(4,8,12));
    }else if(!formal){
      const tape=cut==='zip'?white:cut==='sport'?accent:coat;
      // Seat the tape on the rounded sleeve. Its upper end follows the
      // same attachment weight as the shoulder cap, even at full reach.
      function tapeLine(angle,stripe,color){
        let prev;
        const path=profile.filter(row=>row[0]>=-.158);
        for(const [y,x,z,r,d] of path){
          const pointAt=u=>{
            const a=(angle+u*Math.min(.39,stripe/(r+.005)))*s;
            return shape(arm,x+(r+.0026)*Math.sin(a),y,z+(d+.0026)*Math.cos(a),
              color,0,arm,0,a,true);
          };
          const p=pointAt(-1),q=pointAt(1);
          if(prev!==undefined)quad(prev,prev+1,q,p);
          prev=p;
        }
      }
      tapeLine(1.278,.011,tape);
      if(id===12&&fine){
        // Rear dart, pocket flap and a narrow tape on the seam of the sleeve.
        tapeLine(2.42,.006,dye(main,1.48));
        patch(arm,[[-.029,-.039,-.085],[.029,-.039,-.087],[.026,-.074,-.087],[-.026,-.081,-.084]],lining);
        patch(arm,[[-.028,-.041,-.086],[.028,-.041,-.088],[.027,-.048,-.089],[-.027,-.048,-.087]],chrome,alloy);
        for(let i=0;i<3;i++){
          const x=.012*i-.016;
          patch(arm,[[x,-.056,-.089],[x+.007,-.056,-.089],[x+.012,-.067,-.089],[x+.005,-.067,-.089]],i?0x4c79ac:0xb54b48);
        }
        strip(arm,[
          [[s*.068,-.169,-.022],[s*.073,-.169,-.016]],
          [[s*.066,-.203,-.023],[s*.071,-.203,-.017]],
          [[s*.058,-.268,-.015],[s*.061,-.268,-.009]],
          [[s*.059,-.282,-.011],[s*.064,-.282,-.005]]
        ],lining);
      }
      if(id===12||id===0||id===10){
        const tag=cut==='zip'?0xea453a:lining;
        const swatch=(path,c)=>patch(arm,path.map(([x,y,z])=>[x,y,z*width]),c);
        swatch([[-.033,-.126,.086],[.028,-.126,.086],[.03,-.076,.091],[-.033,-.073,.091]],tag);
        swatch([[-.026,-.099,.09],[.021,-.1,.09],[.02,-.087,.092],[-.026,-.086,.092]],white);
        if(fine){
          for(let j=0;j<4;j++)swatch([[-.024+j*.009,-.114,.088],[-.019+j*.009,-.114,.088],[-.016+j*.009,-.105,.09]],white);
        }
      }
    }else if(uniform){
      for(const y of [-.123,-.101])rings(arm,[[y,0,0,.083,.086,gold,alloy],[y+.008,s*.003,0,.085,.089,gold,alloy]],n(5,8,12));
    }
    if(!sleeveless&&(short||loose||id===12)){
      const radius=.077*width;
      rings(arm,[
        [-.172,0,0,radius-.019,radius-.011,shade],
        [-.174,0,0,radius,radius+.003,shade],
        [-.165,0,0,radius+.003,radius+.005,cuff],
        [-.156,0,0,radius+.002,radius+.005,id===12?white:shade],
        [-.152,0,0,radius-.008,radius-.006,dye(main,.72)]
      ],n(5,8,14),(b,x,y,z,c,k,other,ratio,a)=>{
        const curve=.005*Math.cos(a)-.003*s*Math.sin(a);
        point(b,x+.001*s,y+curve,z,c);
      });
    }
  }
  if(!low&&!equipped&&!fitted){
    const trim=short?lining:shade;
    const band=[
      [-.281,0,0,.044,.052,trim],[-.229,0,0,.053,.056,trim],[-.219,0,0,.051,.056,dye(trim,1.2)]
    ];
    if(fine){
      band.unshift([-.277,0,0,.029,.035,dye(trim,.43)],[-.283,0,0,.039,.047,dye(trim,.68)]);
      band.push([-.218,0,0,.043,.045,dye(trim,.68)]);
    }
    rings(forearm,band,n(4,7,12));
    if(short||id===12){
      patch(forearm,[[-.024,-.272,.057],[.023,-.273,.057],[.02,-.232,.057],[-.02,-.232,.057]],dark);
      patch(forearm,[[-.017,-.26,.058],[.015,-.26,.058],[.014,-.248,.058],[-.015,-.248,.058]],gem,enamel);
    }
  }
  const palm=[
    [fine?-.065:-.086,0,0,fine?.019:.023,.044,hide,k],
    [fine?-.057:-.071,0,.003,.024,.047,hide,k],
    [-.04,.002*s,0,.026,.043,hide,k],
    [-.018,.001*s,0,.024,.038,hide,k],
    [.017,0,.001,.031,.042,dye(hide,.863),k,forearm,.65]
  ];
  if(fine)palm.push([.037,0,.001,.035,.041,dye(hide,.83),k,forearm,1]);
  const knuckles=rings(wrist,palm.filter((_,i)=>!low||i%2===0),n(5,8,12),(joint,x,y,z,c,surface,other,ratio,a,j)=>
    point(joint,x,y+(j<2?.004*Math.max(0,-Math.cos(a)):0),z,c,surface,4+.39*s*Math.sin(a),-y-.086,other,ratio));
  if(low){
    rings(wrist,[[-.17,-s*.017,0,.009,.03,dark],[-.08,0,0,.024,.044,jean]],5);
    return;
  }
  const covered=fitted||formal||equipped;
  const creased=dye(hide,covered?.71:.96),shine=dye(hide,covered?1.05:1.017);
  if(fine){
    // Pad the thumb and soften the break at the palm. The three
    // metacarpal folds fan towards the wrist as the fingers spread.
    rings(wrist,[
      [-.076,-s*.011,.017,.007,.013,creased,k,thumb,.19],
      [-.061,-s*.016,.021,.014,.025,hide,k,thumb,.35],
      [-.043,-s*.017,.017,.017,.026,shine,k,thumb,.37],
      [-.022,-s*.009,.019,.012,.014,hide,k,thumb,.19]
    ],9);
    if(covered)for(let i=0;i<3;i++){
      const z=(i-1)*.025;
      const x=-s*(i===1?.031:.026);
      patch(wrist,[[x,-.061,z-.004],[x,-.064,z+.006],[x*.93,-.044,z+.018]],creased,k);
    }
  }
  const roots=[];
  for(const [i,{base,middle,tip,length}] of fingers.entries()){
    const r=[.0101,.0113,.0122,.0116][i];
    const finger=[
      [1,-s*.001,.002,hide,tip,tip,0],
      [.979,-s*.001,.55,hide,tip,tip,0],
      [.923,0,.794,hide,tip,tip,0],
      [.829,0,.855,hide,tip,middle,.08],
      [.778,0,.893,creased,middle,tip,.53],
      [.744,0,.91,shine,middle,tip,.12],
      [.581,0,.92,hide,middle,middle,0],
      [.516,0,1.01,hide,middle,base,.12],
      [.464,0,1.04,creased,base,middle,.5],
      [.404,0,1.02,shine,base,middle,.14],
      [.257,0,.998,hide,base,base,0],
      [.132,s*.001,1.024,hide,base,wrist,.24],
      [fine?.01:-.11,0,1,hide,base,wrist,.93]
    ];
    const layers=finger.filter((_,j)=>fine||[0,1,2,4,7,9,12].includes(j));
    const first=rings(base,layers.map(([t,x,m,c,owner,b,f])=>{
      const y=length*((owner===middle?.464:owner===tip?.779:0)-t);
      return [y,x,0,r*m,r*m,c,k,b,f,owner];
    }),n(3,5,8),(joint,x,y,z,c,surface,other,ratio,a,j)=>{
      if(fine&&j===layers.length-1){
        const side=Math.abs(Math.sin(a));
        x*=1+.31*side;
        y+=.005*side-.003*(1-side);
        z=.0112*Math.cos(a);
      }
      point(joint,x,y,z,c,surface,4+.39*s*Math.sin(a),layers[j][0],other,ratio);
    });
    if(fine)roots.push(first+8*(layers.length-1));
    if(fine&&covered){
      const metal=fitted?edge:alloy;
      rings(base,[[-.027,0,0,r*1.092,r*1.094,fitted?white:gold,metal],[-.02,0,0,r*1.09,r*1.08,fitted?white:gold,metal]],8);
      strip(base,[
        [[s*r*.97,-.016,-.005],[s*r*.97,-.016,.005]],
        [[s*r*1.12,-.008,-.007],[s*r*1.12,-.008,.007]],
        [[s*r,-.003,-.006],[s*r,-.003,.006]]
      ],fitted?white:0x6272a1,k);
      const x=-s*r*.98;
      for(const d of [0,.006]){
        patch(middle,[[x,-.006-d,-.007],[x,-.007-d,.007],[x,-.009-d,.006],[x,-.009-d,-.006]],creased,k);
      }
      patch(tip,[[s*r*.934,-.003,-.005],[s*r*.934,-.003,.005],[s*r*.819,-.012,.003],[s*r*.819,-.012,-.003]],shine,k);
    }
  }
  if(fine){
    // Zip four finger roots (eight points each) into the twelve points
    // across the hand. Both sides use the same vertices as the webbing,
    // so the skin and its normals stay continuous as the hand opens.
    const outer=[roots[3]];
    for(let i=3;i>=0;i--)outer.push(roots[i]+1,roots[i]+2,roots[i]+3);
    outer.push(roots[0]+4);
    for(let i=0;i<4;i++)outer.push(roots[i]+5,roots[i]+6,roots[i]+7);
    const arc=[0,1,1,2,2,2,3,3,4,4,4,5,5,6];
    const join=i=>knuckles+(i<=13?arc[i]:12-arc[26-i])%12;
    for(let i=0;i<26;i++){
      const a=join(i),b=join(i+1);
      quad(outer[i],outer[(i+1)%26],b,a===b?undefined:a);
    }
    for(let i=0;i<3;i++){
      const a=roots[i],b=roots[i+1];
      quad(a+1,b+3,b+4,a);
      quad(a+7,a,b+4,b+5);
    }
  }
  rings(thumb,[
    [-.073,-s*.015,.017,.002,.001,hide,k,thumbTip,1],
    [-.07,-s*.015,.017,.008,.008,hide,k,thumbTip,1],
    [-.06,-s*.014,.016,.013,.013,hide,k,thumbTip,1],
    [-.045,-s*.012,.014,.014,.014,hide,k,thumbTip,.85],
    [-.041,-s*.012,.014,.014,.014,creased,k,thumbTip,.5],
    [-.037,-s*.011,.013,.015,.015,hide,k,thumbTip,.19],
    [-.017,-s*.006,.003,.021,.017,hide,k,wrist,.34],
    [.008,0,-.002,.015,.014,hide,k,wrist,.89]
  ],n(3,6,9),(joint,x,y,z,c,surface,other,ratio,a)=>
    point(joint,x,y,z,c,surface,4+.39*Math.cos(a),Math.max(0,-y/.073),other,ratio));
  if(fine&&covered){
    const nail=creased;
    patch(thumbTip,[[-s*.01,-.005,.014],[s*.008,-.004,.014],
      [s*.006,-.019,.013],[-s*.003,-.023,.013],[-s*.011,-.019,.013]],nail,k);
  }
  if(fitted){
    const l=white;
    rings(forearm,[
      [-.291,0,0,.046,.054,l,leather],[-.28,0,0,.053,.059,l,edge],
      [-.271,0,0,.054,.064,l,leather],[-.155,0,0,.069,.076,l,leather],
      [-.148,0,0,.071,.079,l,edge],[-.141,0,0,.064,.071,l,leather]
    ],n(5,8,12));
    function plaque(y,z,u,v,d,c,k=0){
      const path=[[y-u,z-v+.01],[y-u+.01,z-v],[y+u-.01,z-v],[y+u,z-v+.01],
        [y+u,z+v-.01],[y+u-.01,z+v],[y-u+.01,z+v],[y-u,z+v-.01]];
      const face=path.map(([a,b])=>[-.0615-.132*(a+.272)-d,a,b]);
      patch(forearm,face,c,k);
      if(!d){
        const profile=[...face,face[0]];
        strip(forearm,profile.map(([x,y,z])=>[[x,y,z],[x+.009,y,z]]),l,edge);
        if(fine){
          strip(forearm,profile.map(([x,y,z])=>[[x+.009,y,z],[x+.027,y,z*.76]]),dark);
          strip(forearm,profile.map(([x,y,z])=>[[x+.027,y,z*.76],[x+.04,y,z*.57]]),l,leather);
        }
      }
    }
    plaque(-.212,0,.074,.068,0,l,edge);
    plaque(-.212,0,.067,.062,.002,dark);
    for(let i=0;i<10;i++){
      const y=i<5?-.238:-.197,z=.0232*(i%5-2),count=n(4,6,12);
      let first;
      for(let j=0;j<=count;j++){
        const a=tau*j/count,dy=Math.cos(a),dz=Math.sin(a);
        const x=-.065-.132*(y+.272);
        first=point(forearm,x,y+.0117*dy,z+.0117*dz,l,edge);
        point(forearm,x-.001,y+.0091*dy,z+.0091*dz,l,edge);
        if(j)quad(first-2,first-1,first+1,first);
      }
    }
    for(const y of [-.26,-.218,-.177]){
      const x=-.064-.132*(y+.272);
      patch(forearm,[[x,y-.001,-.059],[x,y-.001,.059],[x-.001,y+.001,.059],[x-.001,y+.001,-.059]],l,edge);
    }
    for(let i=0;i<6;i++)plaque(-.161,.0197*(i-2.5),.0085,.0085,.004,0x1b2b4a);
    patch(wrist,[[-.041,-.015,0],[-.04,-.05,-.049],[-.039,-.09,0],[-.04,-.05,.049]],white,edge);
    patch(wrist,[[-.043,-.023,0],[-.043,-.05,-.036],[-.042,-.082,0],[-.042,-.05,.036]],dark);
    if(fine){
      for(const d of sides){
        // The soft cuff below the wrist and the outer side of the
        // star setting close around the hand, even in the draw pose.
        strip(wrist,[
          [[-.041,-.015,0],[-.024,-.009,0]],
          [[-.04,-.05,d*.049],[-.016,-.049,d*.042]],
          [[-.039,-.09,0],[-.018,-.09,0]]
        ],l,leather);
        strip(wrist,[
          [[-.041,-.015,0],[-.037,-.015,0]],
          [[-.04,-.05,d*.049],[-.036,-.05,d*.048]],
          [[-.039,-.09,0],[-.035,-.09,0]]
        ],l,edge);
        strip(forearm,[
          [[-.041,-.257,.046*d],[-.041,-.266,.046*d]],
          [[0,-.253,.068*d],[0,-.266,.067*d]],
          [[.04,-.248,.053*d],[.041,-.258,.05*d]],
          [[.061,-.245,0],[.059,-.255,0]]
        ],0x222136);
        strip(forearm,[
          [[-.046,-.175,.056*d],[-.046,-.187,.056*d]],
          [[0,-.17,.076*d],[0,-.184,.076*d]],
          [[.043,-.166,.061*d],[.044,-.177,.06*d]],
          [[.07,-.166,0],[.068,-.177,0]]
        ],0x252137);
        for(const y of [-.242,-.226,-.21,-.194]){
          const a=-.01-.132*(y+.272);
          const z=(.069+.109*(y+.271))*d;
          patch(forearm,[[a,y-.002,z],[a+.018,y+.001,z],[a+.018,y+.003,z],[a,y,z]],0xceb596,edge);
        }
        for(const y of [-.257,-.18]){
          const z=(.068+.118*(y+.263))*d;
          patch(forearm,[[-.028,y-.006,z],[-.021,y-.006,z],[-.021,y+.005,z],[-.028,y+.005,z]],l,edge);
        }
      }
      rings(forearm,[
        [-.142,0,0,.068,.075,l,leather],[-.128,0,0,.056,.063,dark],
        [-.128,0,0,.053,.058,dark]
      ],12);
      rings(forearm,[
        [-.299,0,0,.03,.044,l,leather,wrist,.41],
        [-.294,0,0,.042,.049,l,leather,wrist,.18],
        [-.288,0,0,.049,.056,l,edge]
      ],12);
    }
  }else if(fine&&equipped){
    for(const d of sides){
      strip(wrist,[
        [[s*.025,-.019,d*.014],[s*.017,-.021,d*.031]],
        [[s*.035,-.034,d*.026],[s*.023,-.037,d*.041]],
        [[s*.035,-.06,d*.033],[s*.021,-.064,d*.044]],
        [[s*.028,-.078,d*.026],[s*.018,-.081,d*.039]]
      ],0x364162);
    }
    patch(wrist,[[s*.028,-.016,-.016],[s*.028,-.016,.016],[s*.033,-.074,.039],[s*.033,-.074,-.039]],lining);
    patch(wrist,[[s*.035,-.03,-.02],[s*.035,-.03,.02],[s*.035,-.058,.029],[s*.035,-.058,-.024]],chrome,alloy);
    patch(wrist,[[s*.036,-.035,-.017],[s*.036,-.035,.017],[s*.036,-.053,.022],[s*.036,-.053,-.02]],dark);
    for(let i=-1;i<=1;i++){
      const z=.012*i;
      patch(wrist,[[s*.037,-.039,z-.004],[s*.037,-.039,z+.004],[s*.037,-.049,z+.004],[s*.037,-.049,z-.004]],i<1?gem:gold,enamel);
    }
  }
}

export function uniform(w,b,palette){
  jacket(w,b,palette);belt(w,b,palette);
  for(const side of b.limbs){
    legs(w,side,palette);
    sleeves(w,side,palette);
  }
}
