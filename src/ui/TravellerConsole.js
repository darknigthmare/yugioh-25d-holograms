import { alloy,enamel,ink,display,bay,core } from './TravellerSkin.js';

const dark=0x14182f,channel=0x211c33,pearl=0xebf7ff,metal=0xa3bad9,shadow=0x394467;
const tau=Math.PI*2;
const sides=[-1,1];
function cut(x,y,w,h,t){
  return [[x-w+t,y-h],[x+w-t,y-h],[x+w,y-h+t],[x+w,y+h-t],
    [x+w-t,y+h],[x-w+t,y+h],[x-w,y+h-t],[x-w,y-h+t]];
}
function panel(w,b,x,y,z,width,height,color,k=ink){
  w.patch(b,[[x-width,y-height,z,0,0],[x+width,y-height,z,1,0],
    [x+width,y+height,z,1,1],[x-width,y+height,z,0,1]],color,k);
}

// On the last tray a folded edge is deep enough to cover the four
// runners below it. On opening it becomes the end stop of the fan.
function shroud(w,blade,coat,gem){
  const {fine,patch,strip}=w;
  const shape=[
    [-.064,.062,.007,-.048],[-.067,.095,.013,-.089],
    [-.049,.114,.019,-.109],[.045,.114,.019,-.104],
    [.065,.095,.012,-.071],[.063,.059,.009,-.043]
  ];
  strip(blade,shape.map(([x,y,a,b])=>[[x,y,a],[x,y,b]]),coat);
  strip(blade,shape.map(([x,y,a])=>[[x,y,a],[x*.887,y-.014,a+.004]]),metal,alloy);
  if(!fine)return;
  strip(blade,shape.map(([x,y,a,b])=>[[x,y,b],[x*.942,y-.009,b-.005]]),shadow,alloy);
  for(const z of [-.013,-.077]){
    strip(blade,shape.slice(1,5).map(([x,y])=>[[x*1.013,y+.001,z],[x*1.017,y+.003,z-.006]]),dark);
  }
  const plate=(x,z,a,b,c,k=alloy,y=.115)=>patch(blade,
    [[x-a,y,z-b],[x+a,y,z-b],[x+a,y,z+b],[x-a,y,z+b]],c,k);
  plate(0,-.045,.044,.024,shadow);
  plate(0,-.045,.039,.019,dark,ink,.116);
  for(const s of sides){
    plate(s*.038,-.092,.007,.004,metal,alloy,.117);
    plate(s*.038,.002,.007,.004,metal,alloy,.117);
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*.014;
    patch(blade,[[x-.01,.117,-.056],[x-.003,.117,-.056],[x+.009,.117,-.035],[x+.002,.117,-.035]],
      i<3?gem:metal,i<3?enamel:alloy);
  }
}

export function consoleShape(w,{console:base,deck,wing,bays,side},{gold,gem,coat}){
  const {n,low,fine,patch,strip,relief,disc,rings}=w;
  // The cradle lies against the outer forearm. Its local +Z is the
  // reading side in town and faces the camera as the arm is raised.
  const circle=(r,div)=>Array.from({length:div},(_,i)=>[r*Math.cos(tau*i/div),r*Math.sin(tau*i/div)]);
  const facets=n(5,10,16);
  relief(base,circle(.118,facets),-.041,.071,shadow);
  if(low)return;
  // The backs of these nested pieces are sealed by the part below.
  const inset=(b,profile,z,h,c)=>relief(b,profile,z,h,c,alloy,.89,false);
  const forearm=base.parent;
  for(const [y,x,z,o] of [[-.222,.057,.061,0],[-.103,.064,.07,.004]]){
    // Match the angular samples of the sleeve and turn each edge inward.
    // This closes the dark gap between the strap and a narrower wrist.
    rings(forearm,[
      [y-.005,0,o,x-.021,z-.019,shadow,alloy],
      [y,0,o,x,z,metal,alloy],
      [y+.005,0,o,x+.001,z+.001,dark],
      [y+.033,0,o,x+.002,z+.002,dark],
      [y+.037,0,o,x-.019,z-.017,metal,alloy]
    ],n(4,8,14));
    // Clip and release tab opposite the console, on the inner wrist.
    // Both feet of the clasp turn into the black webbing.
    const wrap=(u,h,d)=>[-side*(x+d)*Math.sin(u),y+h,o+(z+d)*Math.cos(u)];
    const clip=(u,h,k,d)=>[wrap(u,h,d),wrap(u,k,d)];
    strip(forearm,[
      clip(.257,.003,.031,-.009),clip(.327,.003,.031,.004),
      clip(.842,.003,.031,.008),clip(1.295,.003,.031,.005),clip(1.372,.003,.031,-.009)
    ],metal,alloy);
    strip(forearm,[clip(.461,.007,.027,.005),clip(.843,.007,.027,.009),clip(1.213,.007,.027,.006)],dark);
    patch(forearm,[wrap(.61,.011,.008),wrap(.884,.011,.01),wrap(.884,.024,.01),wrap(.61,.024,.008)],gold,alloy);
  }
  // Both straps carry a saddle. Its round pivot is coaxial with the
  // bracer joint, so the shell can turn without rotating the fasteners.
  const swivel=base.position.x;
  rings(forearm,[
    [-.211,side*.046,0,.02,.025,shadow],
    [-.168,swivel*.846,0,.018,.041,metal,alloy],
    [-.137,swivel,0,.034,.049,channel],
    [-.105,swivel*.846,0,.018,.041,metal,alloy],
    [-.083,side*.051,0,.021,.027,shadow]
  ],n(4,6,8));
  inset(base,circle(.105,facets),.028,.017,metal);
  inset(base,circle(.083,facets),.044,.009,dark);
  // Follow each face of the bevel for the dark vents. A constant radius
  // would project them off the case when the tray is viewed edge-on.
  for(let i=0;i<facets;i++){
    const wall=(t,z)=>{
      const a=i*tau/facets,b=(i+1)*tau/facets;
      const r=.118*(1-.11*(z+.041)/.071)+.00046;
      return [r*((1-t)*Math.cos(a)+t*Math.cos(b)),r*((1-t)*Math.sin(a)+t*Math.sin(b)),z];
    };
    const vent=(a,b,c,d,colour,finish)=>patch(base,[wall(a,c),wall(b,c),wall(b,d),wall(a,d)],colour,finish);
    vent(.091,.909,-.033,-.006,channel,ink);
    vent(.179,.821,-.004,.003,i%5===2?gem:metal,i%5===2?enamel:alloy);
  }
  disc(base,0,0,.054,.072,.072,coat,alloy,n(5,11,21));
  disc(base,0,0,.055,.057,.057,dark,alloy,n(5,11,21));
  patch(base,circle(.056,n(5,11,24)).map(([x,y])=>[x,y,.057,x/.056,y/.056]),gem,core);
  for(const s of sides){
    patch(base,[[s*.113,.041,.045],[s*.076,.069,.049],[s*.05,.01,.054],[s*.076,.03,.052]],gold,alloy);
    patch(base,[[s*.106,.051,.041],[s*.122,.043,.039],[s*.097,.073,.043],[s*.083,.066,.049]],gem,enamel);
    if(fine){
      for(let j=0;j<7;j++){
        const a=.27+j*.31,x=s*Math.sin(a),y=Math.cos(a);
        patch(base,[[.114*x,.114*y,.036],[.094*x,.094*y,.047],
          [.094*x+s*.004,.094*y+.002,.047],[.114*x+s*.004,.114*y+.002,.036]],j%2?shadow:gem,j%2?ink:enamel);
      }
      strip(base,[
        [[s*.041,-.081,-.041],[s*.081,-.075,-.041]],
        [[s*.064,.04,-.048],[s*.091,.033,-.048]],
        [[s*.027,.098,-.042],[s*.067,.083,-.042]]
      ],metal,alloy);
      for(let j=0;j<3;j++){
        const x=s*(.046-.006*j),y=-.003+j*.022;
        panel(w,base,x,y,-.049,.016,.004,metal,alloy);
      }
    }
  }
  relief(base,cut(0,-.076,.089,.046,.017),.037,.027,pearl);
  inset(base,cut(0,-.076,.078,.035,.01),.063,.008,dark);
  panel(w,base,0,-.076,.072,.066,.024,0xffffff,display);
  panel(w,base,0,-.11,.073,.053,.001,gem,enamel);
  // A spring-loaded deck and an open lip. Only the edges of the packet
  // are visible, keeping the top card hidden in the introduction.
  relief(deck,cut(0,0,.066,.084,.013),-.016,.057,shadow);
  relief(deck,cut(0,.009,.057,.08,.008),.039,.021,pearl);
  panel(w,deck,0,.017,.061,.049,.069,dark);
  relief(deck,cut(0,-.019,.063,.06,.015),.061,.014,coat);
  for(const s of sides){
    panel(w,deck,.042*s,-.022,.076,.005,.037,gold,alloy);
    patch(deck,[[.042*s,-.028,.076],[0,.033,.076],[.033*s,-.002,.076]],metal,alloy);
  }
  if(fine){
    for(let j=0;j<4;j++)panel(w,deck,0,.043+.013*j,.0615,.046,.0012,channel);
    for(const s of sides){
      for(let i=0;i<3;i++){
        const x=s*(.038-.01*i);
        patch(deck,[[x,-.049,.076],[x-.005*s,-.049,.076],[x-.012*s,-.023,.076],[x-.007*s,-.023,.076]],shadow,alloy);
      }
      disc(deck,.047*s,-.066,.077,.005,.005,metal,alloy,7);
    }
    panel(w,deck,0,-.044,.077,.006,.014,gem,enamel);
  }
  // Twin rails run from the hub to the projecting first leaf.
  for(const s of sides){
    strip(wing,[
      [[-.065*side,.016*s,.018],[-.065*side,.03*s,.001]],
      [[.014*side,.044*s,.012],[.023*side,.057*s,-.019]],
      [[.083*side,.049*s,-.003],[.084*side,.062*s,-.015]]
    ],metal,alloy);
  }
  for(const [i,b] of bays.entries()){
    // Both rails slide under the neighbouring tray as the device closes.
    // Leave room between panels for the changing angle of the hinge.
    for(const s of sides){
      const x=i===4?0:.016*side;
      if(fine)relief(b,cut(x,s*.037,.079,.011,.006),-.038,.02,shadow);
      else relief(b,[[x-.079,s*.037-.011],[x+.079,s*.037-.011],
        [x+.079,s*.037+.011],[x-.079,s*.037+.011]],-.038,.02,shadow);
      panel(w,b,x,s*.037,-.017,.078,.002,gem,enamel);
    }
    relief(b,cut(0,0,.061,.105,.015),-.025,.032,metal);
    inset(b,cut(0,0,.054,.086,.009),.004,.012,dark);
    panel(w,b,0,0,.017,.043,.071,shadow);
    panel(w,b,0,0,.0178,.039,.068,dark,bay+i);
    panel(w,b,0,-.09,.013,.036,.005,gem,enamel);
    panel(w,b,0,.083,.017,.031,.004,shadow,bay+i);
    panel(w,b,0,-.059,.019,.032,.002,shadow,bay+i);
    strip(b,[
      [[-.041,-.052,-.026],[.041,-.052,-.026]],
      [[-.026,.071,-.027],[.026,.071,-.027]],
      [[0,.101,-.027],[0,.101,-.027]]
    ],coat);
    panel(w,b,0,.042,-.028,.027,.005,gem,enamel);
    if(fine){
      for(const s of sides){
        panel(w,b,s*.048,-.034,.018,.0014,.029,gold,alloy);
        patch(b,[[s*.02,-.067,.019],[s*.035,-.054,.019],[s*.035,-.067,.019]],metal,alloy);
        patch(b,[[s*.017,.067,.019],[s*.035,.054,.019],[s*.035,.067,.019]],metal,alloy);
      }
      for(let k=0;k<=i;k++)panel(w,b,(k-i/2)*.013,-.089,.014,.003,.004,dark);
    }
  }
  shroud(w,bays[4],coat,gem);
}
