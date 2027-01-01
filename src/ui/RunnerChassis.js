import * as T from 'three';
import {renFirstChassis} from './RenRunnerChassis.js';

// Reconstructed outlines use the documented mechanical features. Shared
// production models retain their common geometry across official liveries.
export function runnerChassis(h){
  if(h.p.kind==='ren-first')return renFirstChassis(h);
  const {p,box,tube,loft,wheel,add,root,eco}=h;
  const n=eco?7:14,half=p.length/2;
  const sphere=(key,x,y,z,rx,ry,rz)=>add(new T.SphereGeometry(1,n,eco?5:9).scale(rx,ry,rz).translate(x,y,z),key);
  const spike=(key,x,y,z,r,length,angle=0)=>add(new T.ConeGeometry(r,length,n).rotateX(-Math.PI/2+angle).translate(x,y,z),key);
  const sidecar=['sidecar','van'].includes(p.kind);
  const long=['beast','cerberus','paradox','chariot','sergey','ancient'].includes(p.kind);
  const axle=long?Math.max(.85,half-.83):Math.max(.5,half-.48);
  if(p.kind==='eagle'){
    wheel(.86,p.front,p.front,true);
    for(const s of [-1,1])wheel(-.61,.205,.205,false,s*.51);
  }else if(p.kind==='trike'){
    for(const s of [-1,1])wheel(-axle,p.front,p.front,false,s*.52);
    wheel(axle,p.rear);
  }else if(['beast','cerberus','paradox','chariot','sergey','ancient','van'].includes(p.kind)){
    for(const s of [-1,1]){
      wheel(-axle,p.front,p.front,false,s*p.width*.31);
      wheel(axle,p.rear,p.rear,false,s*p.width*.34);
      if(p.kind==='beast')wheel(axle+.11,p.rear*.93,p.rear*.93,false,s*p.width*.44);
    }
  }else{
    wheel(-axle,p.front);wheel(axle,p.rear);
    if(sidecar)wheel(axle*.7,.32,.32,false,p.width*.62);
  }
  const w=Math.min(.39,p.width*.26),front=-half+.11,back=half-.11;
  loft('dark',[[front,.49,.045,.045],[-axle*.61,.66,w*.93,.22],[.1,.5,w,.2],[axle*.71,.51,w*.81,.18],[back,.53,.055,.05]]);
  if(p.kind!=='eagle')loft('shell',[[front,.67,.025,.025],[-axle*.72,.87,w*.78,.15],[-.44,.94,w,.21],[.06,.7,w*.83,.14],[axle*.73,.76,w*.82,.18],[back,.86,.06,.04]]);
  for(const s of [-1,1]){
    tube('alloy',[[s*.14,.38,-axle],[s*.17,.76,-axle*.65],[s*.19,.98,-.49]],.027);
    tube('alloy',[[s*.17,.37,axle],[s*.21,.48,.39],[s*.23,.66,.05]],.026);
    box('dark',s*.25,.45,.47,.12,.17,.48);
    box('alloy',s*.25,.45,.73,.11,.11,.24);
    box('light',s*.17,.83,front+.27,.075,.05,.024);
  }
  if(!['chopper','vintage','scooter','eagle'].includes(p.kind))loft('glass',[[-.91,1.14,.025,.015],[-.69,1.24,.22,.07],[-.43,1.08,.24,.1]]);

  if(['bird','blade','rose','hornet','eagle','fissure'].includes(p.kind))for(const s of [-1,1]){
    const span=p.kind==='bird'?.87:p.kind==='blade'?.73:p.kind==='rose'?.49:p.kind==='eagle'?.59:.5;
    const z=p.kind==='bird'?.46:p.kind==='fissure'?.71:-.59;
    const g=new T.Shape();g.moveTo(0,0);g.lineTo(s*span,-.31);g.lineTo(s*span*.85,.35);g.lineTo(s*.1,.58);g.closePath();
    const shape=new T.ExtrudeGeometry(g,{depth:.027,bevelEnabled:false});shape.rotateX(-Math.PI/2);
    if(p.kind==='bird'){
      const hinge=new T.Group();hinge.name='Blackbird folded wing';hinge.position.set(s*.24,.94+p.seat-.86,z);hinge.rotation.z=s*Math.PI/2;root.add(hinge);
      add(shape,'shell',hinge);
      tube('trim',[[s*.02,.025,0],[s*span,.025,.31],[s*span*.85,.025,-.35]],.018,hinge);
    }else{
      shape.translate(s*.24,.94,z);add(shape,'shell');
      tube(p.kind==='hornet'?'trim':'alloy',[[s*.26,.965,z],[s*(.24+span),.965,z+.31],[s*(.24+span*.85),.965,z-.35]],.018);
    }
  }
  if(p.kind==='bird'){
    for(const s of [-1,1]){box('dark',s*.3,.72,.92,.19,.2,.39);spike('alloy',s*.3,.72,1.15,.095,.2);}
    box('dark',0,.82,1.14,.34,.23,.27);
    for(const s of [-1,1])tube('trim',[[s*.09,.3,.2],[s*.18,.18,.27],[s*.23,.23,.39]],.023);
  }else if(p.kind==='rose'){
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const z=-.82+i*.17;sphere('shell',s*(.28+i*.025),.85,z,.13,.06,.2);
    }
    sphere('trim',0,.94,-.84,.045,.035,.045);
    if(p.id.startsWith('bloody-kiss'))loft('shell',[[.46,.86,.14,.07],[.88,1.04,.12,.1],[half-.02,1.28,.015,.025]]);
  }else if(p.kind==='eagle'){
    loft('shell',[[-half,.69,.018,.02],[-.96,.79,.19,.12],[-.51,.91,.35,.17],[.36,.74,.34,.18],[half-.08,.7,.04,.03]]);
    for(const s of [-1,1]){tube('alloy',[[s*.12,.91,.12],[s*.47,.65,-.45],[s*.51,.23,-.61]],.036);box('light',s*.53,.33,-.57,.026,.13,.14);}
    loft('glass',[[-.83,.98,.12,.02],[-.46,1.08,.2,.04]]);
  }else if(['dark','flame'].includes(p.kind)){
    for(const s of [-1,1]){
      const fin=new T.Shape();fin.moveTo(0,0);fin.lineTo(s*.51,.24);fin.lineTo(s*.35,.49);fin.lineTo(s*.14,.33);fin.closePath();
      const g=new T.ExtrudeGeometry(fin,{depth:.035,bevelEnabled:false});g.translate(s*.17,.85,.85);add(g,p.kind==='flame'?'trim':'shell');
      for(let j=0;j<4;j++)spike('alloy',s*(.12+j*.06),.62,-half+.3,.035,.22,j*.08);
    }
    if(p.id==='minerva')sphere('trim',0,.96,-.7,.1,.07,.07);
  }else if(['horse','unicorn','norse','knight'].includes(p.kind)){
    loft('shell',[[-half+.06,.84,.025,.03],[-1.02,1.08,.14,.12],[-.95,1.49,.12,.17],[-.73,1.48,.13,.14],[-.55,.97,.22,.2]]);
    for(const s of [-1,1]){
      spike('shell',s*.105,1.68,-.91,.055,.24,-.56);
      box('trim',s*.15,1.31,-.92,.025,.16,.28,.27);
      sphere('light',s*.143,1.48,-1.03,.026,.022,.035);
    }
    if(p.kind==='unicorn')spike('trim',0,1.68,-1.11,.043,.47,-.37);
    if(p.kind==='norse')for(const s of [-1,1])tube('trim',[[s*.13,1.55,-.91],[s*.29,1.69,-.88],[s*.39,1.56,-.92]],.032);
    if(p.kind==='knight'){sphere('alloy',0,1.2,-1,.18,.22,.09);for(let i=0;i<5;i++)box('dark',0,1.13+i*.04,-1.095,.22,.013,.012);}
  }else if(p.kind==='salvage'){
    for(let i=0;i<3;i++){box('alloy',0,.7,1.02+i*.06,.48,.013,.028);box('dark',-.31,.57,.24+i*.1,.14,.07,.07);}
    box('shell',-.23,.88,-.73,.11,.06,.3,.13);box('alloy',.21,.86,-.68,.14,.05,.22,-.13);
    tube('trim',[[.25,.62,.48],[.35,.86,.12],[.2,.96,-.12]],.016);
  }else if(p.kind==='trike'){
    for(const s of [-1,1]){
      loft('alloy',[[-1.46,.51,.025,.025],[-1.18,.7,.11,.11],[-.76,.7,.11,.1]]);
      tube('dark',[[s*.11,.75,-.53],[s*.55,.72,-.92],[s*.55,.44,-axle]],.042);
      box('shell',s*.51,.83,-axle,.25,.07,.55);
      box('light',s*.53,.93,-axle,.12,.022,.15);
    }
    if(p.id==='terrible-omen')spike('trim',0,1.09,-.94,.085,.56,-.8);
  }else if(p.kind==='fissure'){
    const up=p.id==='deep-fissure-alpha';
    for(const s of [-1,1]){
      tube('alloy',[[s*.27,.54,-.74],[s*.38,.7,-1.12],[s*.4,up?1.06:.68,-1.42]],.034);
      tube(p.id==='deep-fissure-gamma'?'trim':'shell',[[s*.18,.83,.66],[s*.37,.91,1.06],[s*.41,up?.56:1.04,1.36]],.065);
    }
  }else if(p.kind==='clown'){
    sphere('shell',0,.92,-1.02,.3,.28,.17);sphere('light',0,.92,-1.18,.24,.21,.03);
    for(const s of [-1,1]){sphere('dark',s*.09,1.01,-1.215,.034,.045,.022);tube('dark',[[s*.17,.88,-1.21],[s*.09,.81,-1.22],[0,.79,-1.22]],.018);}
    sphere('trim',0,.92,-1.245,.039,.037,.04);
    if(p.id!=='destiny-clown-game')for(const s of [-1,1]){spike('alloy',s*.33,.79,.99,.14,.35);box('dark',s*.33,.78,.85,.3,.28,.36);}
  }else if(['beast','cerberus','paradox','chariot','sergey','ancient'].includes(p.kind)){
    const b=p.width*.34;
    loft('shell',[[front,.54,.12,.11],[-half*.58,.9,b*.71,.35],[-.35,.75,b,.3],[half*.63,.65,b,.32],[back,.84,.08,.08]]);
    for(const s of [-1,1]){
      tube('alloy',[[s*.3,.4,.6],[s*b,.53,axle],[s*(b+.13),.71,axle]],.065);
      box('shell',s*b,.9,axle,.34,.14,p.rear*1.6);
      for(let j=0;j<3;j++)box('alloy',s*(b+.18),.71+j*.09,axle,.025,.024,.52);
    }
    const skull=(x,z,size)=>{
      sphere('shell',x,.99,z,.25*size,.29*size,.2*size);
      for(const s of [-1,1]){sphere('dark',x+s*.093*size,1.04,z-.183*size,.069*size,.073*size,.037*size);spike('trim',x+s*.2*size,1.2,z,.05*size,.32*size,.12);}
      for(let j=0;j<4;j++)box('alloy',x+(j-1.5)*.064*size,.78,z-.15*size,.037*size,.12*size,.045*size);
    };
    skull(0,front+.19,p.kind==='cerberus'?2.1:1.65);
    if(['cerberus','paradox'].includes(p.kind))for(const s of [-1,1])skull(s*b*.71,front+.58,1.55);
    if(p.kind==='cerberus')for(let j=0;j<8;j++){const g=new T.TorusGeometry(.17,.032,5,10);g.rotateY(j%2?Math.PI/2:0);g.translate(Math.sin(j*.47)*.3,.51,back-j*.26);add(g,'alloy');}
    if(p.kind==='paradox'){box('dark',-.6,1.42,-.49,.63,.77,.1);box('light',-.6,1.44,-.551,.5,.56,.012);}
    if(p.kind==='sergey')for(const s of [-1,1])for(let j=0;j<8;j++)spike('trim',s*(b+.18),.92,front+.4+j*.27,.07,.23);
    if(p.kind==='ancient')for(const s of [-1,1])tube('trim',[[s*.38,1.08,-1],[s*1.1,1.5,-.4],[s*1.45,1.28,.6],[s*.4,.92,1.3]],.066);
    if(p.id==='the-beast-dark')for(const s of [-1,1])for(let j=0;j<5;j++)box('trim',s*b,.97,-1+j*.35,.065,.016,.25,j*.1);
  }else if(['security','van','heavy','loader'].includes(p.kind)){
    for(const s of [-1,1]){box('shell',s*.27,.94,-.69,.2,.4,.43,.13);box('alloy',s*.37,.91,-.76,.025,.29,.34,.13);}
    box('dark',0,.99,-.69,.27,.25,.4);box('light',0,1.09,-.94,.21,.045,.03);
    if(p.kind==='security')for(const s of [-1,1]){box(s>0?'trim':'light',s*.23,1.22,.69,.14,.11,.12);box('shell',s*.24,.7,.74,.23,.3,.52);}
    if(p.id==='duel-chaser')box('dark',0,.88,.82,.39,.1,.43);
    if(p.kind==='heavy')for(const s of [-1,1]){box('shell',s*.41,.69,.61,.27,.26,.7);tube('alloy',[[s*.43,.45,.8],[s*.43,.77,1.02],[s*.3,.98,.75]],.035);}
    if(p.kind==='van'){
      box('shell',0,.86,.6,1.85,1.45,2.1);box('glass',0,1.65,-.51,1.59,.58,.04);box('dark',0,1.57,-.56,1.45,.46,.025);
      sphere('alloy',0,1.82,-.7,.19,.15,.13);sphere('light',0,1.83,-.83,.08,.08,.02);
    }
    if(p.kind==='loader')for(const s of [-1,1]){sphere('glass',s*.22,.91,-.84,.12,.15,.33);box('light',s*.31,.46,.33,.035,.12,.73);}
  }else if(['chopper','vintage','roadster','prototype','scooter','small'].includes(p.kind)){
    sphere('shell',0,.91,-.24,.24,.16,.3);
    const round=new T.CylinderGeometry(.13,.13,.1,n).rotateX(Math.PI/2).translate(0,1.05,-.91);add(round,'alloy');
    sphere('light',0,1.05,-.969,.115,.115,.018);
    if(p.kind==='chopper')for(const s of [-1,1])tube('alloy',[[s*.12,.44,-axle],[s*.13,.75,-axle*.82],[s*.2,1.15,-.61],[s*.35,1.33,-.29]],.025);
    if(p.kind==='scooter'){box('shell',0,.39,.1,.43,.1,1.05);loft('shell',[[-.88,.5,.19,.26],[-.64,.77,.22,.35],[-.38,.67,.2,.3]]);}
    if(p.kind==='small')for(const s of (p.id==='luna-wheelie'?[-1,1]:[0]))tube('alloy',[[s*.1,.89,.52],[s*.16,1.15,.58],[s*.23,1.48,.61]],.018);
    if(p.kind==='vintage'){box('dark',0,.79,.75,.49,.31,.52);for(const s of [-1,1])box('trim',s*.251,.8,.75,.012,.16,.23);}
  }else if(p.kind==='sidecar'){
    loft('shell',[[.04,.39,.1,.06],[.24,.57,.34,.24],[1.13,.53,.35,.27],[1.46,.49,.08,.1]].map(([z,y,w,h])=>[z,y,w,h]));
    box('shell',p.width*.51,.54,.7,.75,.55,1.41);box('dark',p.width*.51,.84,.78,.58,.04,.73);box('glass',p.width*.51,.92,.15,.61,.3,.035);
    for(const s of [-1,1])tube('alloy',[[.17,.35,s*.48],[p.width*.54,.35,s*.48],[p.width*.62,.34,.7]],.032);
    if(p.id==='greiger-sidecar')sphere('alloy',0,.94,-1.16,.2,.22,.14);
  }else if(p.kind==='car'){
    box('shell',0,.64,-.91,.93,.58,.63);box('dark',0,.72,-1.24,.6,.35,.023);
    for(let i=0;i<8;i++)box('alloy',(i-3.5)*.064,.72,-1.259,.024,.32,.017);
    for(const s of [-1,1])sphere('light',s*.4,.82,-1.27,.1,.1,.025);
  }else if(p.kind==='drill'){
    spike('alloy',0,.86,-1.31,.32,.85);for(let i=0;i<6;i++){
      const r=.045+i*.043,g=new T.TorusGeometry(r,.015,4,n);g.translate(0,.86,-1.68+i*.105);add(g,'trim');
    }
  }else if(p.kind==='booster'){
    for(const s of [-1,1]){box('shell',s*.36,.8,.66,.29,.35,.76);spike('alloy',s*.36,.82,1.08,.13,.32);box('light',s*.36,.82,1.22,.15,.13,.02);}
  }else if(p.kind==='tiger'){
    sphere('shell',0,.94,-1.06,.29,.25,.31);
    for(const s of [-1,1]){spike('shell',s*.22,1.18,-.99,.09,.2,-.8);sphere('light',s*.17,1.01,-1.29,.043,.028,.03);spike('alloy',s*.11,.77,-1.25,.025,.18,Math.PI/2);}
    for(let j=0;j<5;j++)for(const s of [-1,1])box('dark',s*.25,.95,-.91+j*.24,.021,.12,.065,.35);
  }else if(p.kind==='ant'||p.kind==='mantis'){
    for(let j=0;j<3;j++)sphere('shell',0,.81,.65-j*.64,.22+j*.04,.19+j*.03,.3);
    for(const s of [-1,1]){tube('trim',[[s*.13,1.12,-.91],[s*.26,1.37,-1.03],[s*.35,1.34,-1.24]],.02);sphere('glass',s*.17,1.01,-1.09,.1,.14,.15);}
    if(p.kind==='mantis')for(const s of [-1,1])tube('alloy',[[s*.23,.84,-.71],[s*.51,1.13,-1.11],[s*.43,.72,-1.34]],.048);
  }else if(p.kind==='dragon'){
    loft('shell',[[-1.11,.72,.04,.03],[-.92,.92,.21,.2],[-.49,.93,.27,.2],[-.21,.72,.2,.11]]);
    for(const s of [-1,1]){spike('trim',s*.18,1.16,-.63,.045,.31,-.26);sphere('light',s*.205,.98,-.87,.034,.032,.027);box('alloy',s*.22,.73,-.84,.1,.05,.41);}
  }else if(p.kind==='rocket'){
    loft('alloy',[[front,.73,.018,.018],[-1.23,.83,.19,.18],[-.34,.83,.29,.28],[.61,.75,.3,.23],[back,.76,.14,.14]]);
    for(const s of [-1,1])spike('shell',s*.26,.79,1.1,.16,.53,Math.PI);
  }else if(p.kind==='hornet'){
    for(const s of [-1,1]){spike('trim',s*.21,1.04,-1.05,.05,.41,-.24);box('trim',s*.27,.81,-.19,.06,.07,.58);}
    for(let j=0;j<4;j++)box('dark',0,.92,-.59+j*.16,.41,.035,.055,.09);
  }else if(p.kind==='streamlined'||p.kind==='swept'){
    loft('shell',[[front,.78,.018,.02],[-.9,.94,.18,.13],[-.44,.98,.31,.23],[.22,.74,.22,.13],[back,.95,.02,.02]]);
    for(const s of [-1,1])tube('light',[[s*.17,.77,-.98],[s*.28,.79,-.29],[s*.25,.76,.69]],.014);
    if(p.kind==='swept')for(const s of [-1,1])spike('shell',s*.39,.82,-.48,.12,.66,-.13);
  }
}
