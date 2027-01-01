import {alloy,enamel,ink,display,bay,core} from './TravellerSkin.js';

const tau=Math.PI*2;
const silver=0xdce7ed,edge=0x6a7892,dark=0x18202d;
const color={
  'battle-city':[0xd9e1e9,0xc52936,0x82c9fb],
  academy:[0xd9e1e5,0xa7343e,0x63d9eb],
  chaos:[0x56527c,0xdda953,0xd73142],
  yusei:[0xf2f0e9,0xa42a40,0xb7a3ef],
  zexal:[0xc5393a,0xe98830,0x3ec7ee],
  'arc-v':[0x838991,0xe89534,0xef9335],
  vrains:[0x695a8b,0x172b32,0x63e5dd],
  dimensions:[0x131b29,0x459adf,0x7ad0ff],
  prototype:[0xd1d9e3,0x9f414d,0x69a4de],
  sevens:[0xf0f0eb,0xd73142,0x88dcff],
  'go-rush':[0xe7eeed,0x306bbe,0x91e4f6]
};
function bevel(x,y,w,h,t=.012){
  return [[x-w+t,y-h],[x+w-t,y-h],[x+w,y-h+t],[x+w,y+h-t],
    [x+w-t,y+h],[x-w+t,y+h],[x-w,y+h-t],[x-w,y-h+t]];
}
function panel(w,b,x,y,z,width,height,c,k=ink){
  w.patch(b,[[x-width,y-height,z,0,0],[x+width,y-height,z,1,0],
    [x+width,y+height,z,1,1],[x-width,y+height,z,0,1]],c,k);
}
function round(r,n){return Array.from({length:n},(_,i)=>[r*Math.cos(tau*i/n),r*Math.sin(tau*i/n)]);}

// The blade segments use the existing five bones. This keeps card targeting,
// draw contact and LOD changes on the same actor without extra draw calls.
export function equipmentShape(w,b,id){
  if(id==='kingdom')return;
  const c=color[id];
  if(!c)throw new RangeError('Unknown Duel equipment');
  const [shell,accent,light]=c;
  const {console:base,deck,wing,bays,side}=b;
  const {n,low,fine,relief,patch,rings,strip,disc}=w;
  const facets=n(8,16,24),virtual=id==='vrains'||id==='dimensions'||id==='arc-v';
  const rush=id==='sevens'||id==='go-rush';
  const halo=id==='battle-city'||id==='chaos'||id==='zexal'||id==='prototype';
  const profile=halo?round(id==='prototype'?.091:.114,facets):rush?round(.132,6):bevel(0,0,id==='vrains'?.077:.105,id==='vrains'?.166:.131,.024);
  relief(base,profile,-.038,.052,edge);
  relief(base,profile,.014,.025,shell,alloy,.91);
  for(const [y,rx,rz] of [[-.212,.071,.071],[-.103,.073,.076]]){
    rings(base.parent,[[y,0,0,rx,rz,dark,alloy],[y+.033,0,0,rx,rz,dark,alloy]],n(5,8,12));
  }
  if(halo){
    relief(base,round(.091,facets),.04,.018,accent,alloy);
    disc(base,0,0,.059,.069,.069,id==='zexal'?0x61518b:accent,alloy,n(8,16,24));
    if(id==='battle-city'){
      for(let i=0;i<3;i++){
        const a=i*tau/3-.17;
        patch(base,[[.025*Math.cos(a),.025*Math.sin(a),.061],
          [.082*Math.cos(a+.12),.082*Math.sin(a+.12),.061],
          [.082*Math.cos(a+.6),.082*Math.sin(a+.6),.061],
          [.036*Math.cos(a+.64),.036*Math.sin(a+.64),.061]],silver);
      }
      disc(base,0,0,.063,.029,.029,0x334b66,alloy,n(6,10,16));
    }else if(id==='chaos'){
      disc(base,0,0,.061,.053,.053,0xb51b37,enamel,n(8,14,24));
      disc(base,0,0,.062,.015,.04,0x21172c,ink,n(6,10,16));
    }else{
      patch(base,round(.052,n(8,14,24)).map(([x,y])=>[x,y,.061,x/.052,y/.052]),0x805abc,core);
    }
  }else if(rush){
    relief(base,round(.101,6),.04,.014,accent,alloy);
    relief(base,bevel(0,.036,.047,.03,.004),.055,.006,dark);
    for(const sign of [-1,1])patch(base,[[sign*.062,.008,.057],[sign*.093,.022,.057],[sign*.062,.036,.057]],0xf8db54,enamel);
  }else if(id==='vrains'){
    relief(base,bevel(0,.01,.065,.132,.026),.04,.01,0x99deec,enamel);
    relief(base,bevel(0,.01,.056,.12,.021),.051,.004,0x062b36,ink);
    disc(base,0,.031,.057,.032,.04,0x63dfa9,enamel,n(8,12,20));
    disc(base,0,.031,.058,.013,.024,0x132129,ink,n(6,10,16));
    for(const s of [-1,1]){
      relief(base,[[s*.063,-.118],[s*.081,-.139],[s*.071,.136],[s*.05,.116]],.037,.018,0x8f86b3);
      panel(w,base,s*.061,.014,.058,.003,.085,0x76ec9c,enamel);
    }
  }else{
    const inset=bevel(0,.04,.074,.058,.012);
    relief(base,inset,.041,.013,accent);
    panel(w,base,0,.041,.055,.061,.037,virtual?light:0x84a5a9,ink);
    if(id==='academy')for(let j=0;j<5;j++)panel(w,base,(j-2)*.025,.1,.049,.008,.008,0xb34b48,enamel);
    if(id==='yusei')for(const s of [-1,1]){
      relief(base,[[s*.075,-.104],[s*.104,-.083],[s*.091,.118],[s*.073,.099]],.039,.014,accent);
    }
  }
  if(id!=='vrains'){
    relief(base,bevel(0,-.076,.071,.029,.006),.042,.016,dark);
    panel(w,base,0,-.076,.059,.06,.021,light,display);
  }
  if(!low&&id==='chaos'){
    for(const s of [-1,1]){
      relief(base,[[s*.055,.057],[s*.103,.137],[s*.076,.205],[s*.145,.148],[s*.129,.054]],.025,.026,accent);
      relief(base,[[s*.057,-.039],[s*.116,-.104],[s*.174,-.11],[s*.12,-.151],[s*.065,-.102]],.021,.02,accent);
    }
  }
  // Yusei's detachable Wrist Dealer occupies this same anchor so the free
  // hand can continue to reach the actual packet in the draw animation.
  if(id!=='vrains'){
    const shade=id==='dimensions'?0x1b5b95:dark;
    relief(deck,bevel(0,0,.065,.086),-.016,.062,shell);
    relief(deck,bevel(0,.004,.054,.072,.005),.047,.015,shade,virtual?enamel:alloy);
    if(!low){
      panel(w,deck,0,.028,.064,.043,.041,virtual?light:0x293d53,virtual?enamel:ink);
      for(let i=0;i<4;i++)panel(w,deck,0,.044+.003*i,.065,.046,.0007,silver,alloy);
    }
  }
  if(id==='vrains')return;
  if(id==='prototype'){
    // The disk and the wrist case are separate rigid parts joined by a
    // skinned cable. Its endpoints follow the two real device bones.
    relief(wing,round(.278,n(12,24,36)),-.045,.031,silver);
    relief(wing,round(.253,n(12,24,36)),-.013,.009,edge);
    const steps=n(6,10,16),start=[];
    for(let i=0;i<=steps;i++){
      const t=i/steps,x=side*.073*t,y=.018*t-.076*Math.sin(Math.PI*t);
      const a=w.point(base,x,y-.0028,-.028,dark,alloy,0,t,wing,t);
      const c=w.point(base,x,y+.0028,-.028,dark,alloy,1,t,wing,t);
      if(i)w.quad(start[0],start[1],c,a);
      start[0]=a;start[1]=c;
    }
  }
  if(rush){
    const bars=id==='sevens'?[[.251,.098,.235,.026],[.454,-.017,.03,.105]]:
      [[.209,-.125,.273,.031],[-.053,-.01,.032,.144],[.208,.108,.274,.03],[.46,.057,.032,.079],[.404,-.008,.087,.027]];
    for(const [x,y,a,c] of bars)relief(wing,bevel(side*x,y,a,c,.006),-.028,.035,accent);
  }
  if(!low){
    strip(wing,[[[-.07*side,-.04,-.018],[-.07*side,.04,-.018]],
      [[.079*side,-.044,-.018],[.079*side,.044,-.018]]],accent,alloy);
  }
  for(const [i,blade] of bays.entries()){
    if(rush&&(i===0||i===4))continue;
    const prototype=id==='prototype';
    let outline;
    if(prototype)outline=bevel(0,0,.047,.067,.006);
    else if(rush)outline=bevel(0,0,.064,.102,.008);
    else if(id==='chaos')outline=[[-.067,-.084],[.039,-.118],[.082,-.061],[.091,.093],[.028,.138],[-.063,.077]];
    else if(id==='arc-v'||id==='dimensions')outline=[[-.066,-.113],[.059,-.091],[.071,.102],[-.051,.116]];
    else if(id==='zexal')outline=bevel(0,0,.064,.114,.021);
    else if(id==='academy')outline=bevel(0,0,.067,.111,.008);
    else outline=[[-.067,-.114],[.052,-.102],[.067,-.084],[.062,.081],[.033,.115],[-.065,.104]];
    relief(blade,outline,-.026,virtual?.018:.039,virtual?light:shell,virtual?enamel:alloy);
    if(low)continue;
    const trim=id==='battle-city'?0x7c9fbc:id==='yusei'?0xa42a40:accent;
    relief(blade,bevel(0,0,prototype?.043:.053,prototype?.063:.087,.007),virtual?-.006:.015,.006,trim,virtual?enamel:alloy);
    panel(w,blade,0,0,virtual?.001:.022,prototype?.036:.042,prototype?.056:.071,dark,bay+i);
    if(id==='battle-city'){
      panel(w,blade,0,0,.0225,.043,.071,0x83a6bf,bay+i);
      patch(blade,[[-.053,.091,.024],[-.021,.091,.024],[.021,-.085,.024],[-.008,-.085,.024]],silver,enamel);
      patch(blade,[[.016,.057,.025],[.047,.057,.025],[.032,.024,.025]],0xc92d3b,enamel);
    }
    if(rush){
      patch(blade,[[-.024,-.085,.024],[.024,-.085,.024],[0,-.055,.024]],0xf8d34a,enamel);
      panel(w,blade,0,.09,.024,.048,.009,light,enamel);
    }
    // Five Spell/Trap slots underneath the Monster card blade.
    if(!prototype)panel(w,blade,0,-.098,.005,.034,.003,light,enamel);
    if(fine&&!prototype){
      for(const s of [-1,1]){
        panel(w,blade,s*.05,-.012,.025,.0012,.061,silver,alloy);
        panel(w,blade,s*.048,-.068,-.027,.0015,.019,edge,alloy);
      }
      for(let j=0;j<=i;j++)panel(w,blade,(j-i*.5)*.011,.092,.017,.002,.003,dark);
    }
  }
}

export function deployEquipment(b,duel){
  const id=b.equipment;
  if(!id||id==='legacy'||id==='kingdom')return;
  if(id==='prototype'){
    b.wing.scale.set(1,1,1);
    b.wing.rotation.set(0,0,0);
    b.wing.position.set(b.side*.44,-.012,-.015);
    const places=[[-.169,0],[0,.176],[0,0],[.169,0],[0,-.176]];
    for(let i=0;i<5;i++){const [x,y]=places[i];b.bays[i].position.set(x,y,0);b.bays[i].rotation.set(0,0,0);}
    return;
  }
  const ready=id==='yusei'?1:Math.max(0,Math.min(1,duel/.81));
  const active=ready*ready*(3-2*ready);
  const factor=.074+.926*active;
  if(id==='battle-city'||id==='academy'){
    // Five rigid trays form two hinged banks. Folding changes their
    // transforms, never the dimensions of the cards or the hard shell.
    b.wing.scale.set(1,1,1);
    b.wing.position.set(b.side*.073,.018,0);
    const angle=Math.PI*(1-active),c=Math.cos(angle),s=Math.sin(angle);
    const hinge=.064+2*.129;
    for(let i=0;i<5;i++){
      const a=i-2,dx=i*.129+.064-hinge,dy=(id==='academy'?.003:.011)*a*a;
      const moving=i>2;
      const x=moving?hinge+c*dx-s*dy:hinge+dx;
      const y=moving?s*dx+c*dy:dy;
      b.bays[i].position.set(b.side*x,y,moving?.054*(1-active):0);
      b.bays[i].rotation.set(0,0,b.side*((id==='academy'?.035:.167)*a+(moving?angle:0)));
    }
    return;
  }
  for(let i=0;i<5;i++){
    const blade=b.bays[i],a=i-2;
    if(id==='sevens'||id==='go-rush'){
      blade.position.set(b.side*(.057+.133*(i-1)*factor),.008,0);
      blade.rotation.set(0,0,0);
      b.wing.rotation.z=b.side*(id==='go-rush'?-.29:.065);
    }else if(id==='academy'){
      blade.position.set(b.side*(.065+.129*i*factor),.003*a*a*factor,.016*i*(1-factor));
      blade.rotation.z=b.side*a*.035*factor;
    }else if(id==='chaos'){
      blade.position.set(b.side*(.073+.124*i*factor),.017*i*i*factor,.017*i*(1-factor));
      blade.rotation.z=b.side*(-.13+.147*i)*factor;
    }else if(id==='zexal'||id==='arc-v'||id==='dimensions'){
      blade.position.set(b.side*(.071+.132*i*factor),.006*a*a*factor,.02*i*(1-factor));
      blade.rotation.z=b.side*a*.08*factor;
    }
  }
  if(id==='yusei'){
    b.wing.scale.set(1,1,1);
    b.wing.rotation.set(0,-b.side*.06,-b.side*.07);
    b.wing.position.x=b.side*.073;
    for(let i=0;i<5;i++){
      b.bays[i].position.set(b.side*(.064+.129*i),.011*(i-2)**2,0);
      b.bays[i].rotation.z=b.side*(i-2)*.167;
    }
  }
}
