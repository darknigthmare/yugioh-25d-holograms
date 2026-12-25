// The two local illustrations both use silhouettes. In one the limbs are
// shared by two overlapping beasts. The printed OP11 scene has five dragons.
const sides = [-1,1];
const shadow = '#18152b';
const gold = '#d69150';
const cream = '#fff2ce';

function clone({ orb, sheet, arc, spike }) {
  // Two heads and four separate forelimbs emerge from a joined dark pelvis.
  orb('token-clone-pelvis',[-.06,1.61,.06],[.32,.39,.26],shadow,'dark');
  for(const s of sides) {
    const y = s===1 ? 2.15 : 2.79;
    const x = s===1 ? 1.19 : -.22;
    const key = 'token-clone-'+s;
    const at=(a,b,z=0)=>[x+s*a,y+b,z];
    const chest = s===1 ? [.6,1.81,-.14] : [.1,2.19,.15];
    arc(key+'-neck',[[0,1.66,0],chest,at(-.193,-.26),at(-.05,-.07)],.24,.144,s===1?cream:gold,'body',16,12);
    orb(key+'-chest',chest,[.31,.4,.23],s===1?cream:gold,'body',s===1?-.66:.11,16);
    orb(key+'-head',at(0,0,.04),[.245,.181,.18],cream,'body',s*.08,16);
    arc(key+'-snout',[at(.06,.02,.05),at(.22,.033,.095),at(.34,-.02,.107)],.118,.054,gold);
    spike(key+'-jaw',at(.04,-.12,.083),at(.29,-.23,.096),.082,cream,.045);
    orb(key+'-eye',at(.11,.049,.201),[.057,.022,.018],'#fa4225','eye',-s*.45,8);
    spike(key+'-ear',at(-.043,.085,.016),at(-.12,.294,.01),.082,'#77462c');
    for (let j=0;j<6;j++) {
      const dx=j*.042, dy=j*.091;
      spike(key+'-mane-'+j,at(-.114-dx,.12-dy,.093),at(-.42-dx,.18-dy*1.28,.052),.107,j%2?cream:'#ab6c38');
    }
    for(const j of sides) {
      spike(key+'-fang-'+j,at(.21,-.022,.11+j*.065),at(.23,-.154,.118+j*.065),.032,cream);
    }
    const knee=s===1?[.1,.924,.07]:[-.607,1.68,.018];
    const ankle=s===1?[-.43,.688,.09]:[-.89,1.053,.15];
    arc(key+'-hindleg',[[-.06,1.53,0],knee,ankle],.205,.108,shadow,'dark',14);
    orb(key+'-joint',knee,[.185,.188,.19],shadow,'dark');
    for(let i=-1;i<=1;i++) {
      const [a,b,c]=ankle;
      arc(key+'-rear-claw-'+i,[ankle,[a-.09+i*.139,b-.18,c+.18],[a-.282+i*.143,b-(s===1 ? .397 : .29),c+.296]],.1,.003,shadow,'dark',8);
    }
  }
  const arms = [
    [[.1,2.2,.13],[-.48,2.276,.18],[-.785,2.528,.22],-1,.25],
    [[.171,2.18,.32],[.414,1.761,.4],[.461,1.28,.481],.073,-1],
    [[.55,1.836,-.08],[.487,2.79,-.03],[.946,2.914,.046],1,-.062],
    [[.683,1.701,-.164],[.78,1.356,-.114],[.868,.81,.028],.13,-1]
  ];
  arms.forEach(([shoulder,elbow,wrist,dx,dy],i)=>{
    const key = 'token-clone-forelimb-'+i;
    const [x,y,z]=wrist;
    arc(key,[shoulder,elbow,wrist],.163,.065,i<2?gold:cream,'body',14);
    arc(key+'-cuff',[elbow,[elbow[0]*.33+x*.67,elbow[1]*.33+y*.67,z],wrist],.142,.047,'#633221','dark',8);
    orb(key+'-paw',wrist,[.13,.132,.1],gold,'body',0,10);
    for(let j=-1;j<=1;j++) {
      arc(key+'-talon-'+j,[wrist,[x+.185*dx+.114*dy*j,y+.185*dy+.116*dx*j,z+.067],
        [x+.267*dx+.139*dy*j-.068*dy,y+.27*dy+.139*dx*j-.122*dx*dx,z+.22]],.058,.002,cream,'accent',8);
    }
  });
  sheet('token-clone-mane-ruff',[[-.02,1.68],[.06,1.83],[.259,1.817],[.166,1.452],[.12,1.601],[-.033,1.497]],.247,cream);
}

function duelDragons({ orb, arc, sheet, spike }) {
  const red = '#f84c91';
  // Place the four smaller heads at the corners of the printed picture.
  const corners = [
    [-1,1,'#ebcf64','crown'],[1,1,'#ec5eec','crest'],
    [-1,-1,'#28f1ec','coil'],[1,-1,'#697dfe','spines'],
  ];
  corners.forEach(([s,h,tint,type])=>{
    const key='token-duel-'+type;
    const x=s*1.182, y=h===1 ? 3.087 : .93;
    const at=(a,b,z=0)=>[x+a*s,y+b,z-.54];
    const path=h===1
      ? [at(-.62,-.43),at(-.19,-.53),at(.092,-.28),at(0,0)]
      : [at(-.319,-.16),at(-.05,-.47),at(.222,-.29),at(.16,-.088),at(0,0)];
    arc(key+'-outline',path.map(([a,b,c])=>[a,b,c-.037]),.173,.116,tint,'eye',15);
    arc(key+'-neck',path,.144,.093,shadow,'dark',15);
    orb(key+'-head',at(-.045,.03,.016),[.195,.121,.112],shadow,'dark',s*.09,10);
    arc(key+'-jaw-rim',[at(.1,.11,.047),at(-.074,.153,.05),at(-.3,-.04,.03)],.016,.008,tint,'eye',7,6);
    spike(key+'-snout',at(-.11,.024,.016),at(-.302,-.047,.056),.089,shadow,.062,'dark');
    orb(key+'-eye',at(-.101,.054,.129),[.046,.015,.016],tint,'eye',s*.34,8);
    for(let j=0;j<3;j++) {
      const size=(type==='crown' ? .36 : .224)-j*.053;
      spike(key+'-crest-'+j,at(.028+j*.06,.072-j*.065,.024),at(.258+j*.053,size,.022),.069,shadow,.002,'dark');
    }
    const lower = h===-1;
    const wing = [[.067,-.149],[.315,.29],[.457,lower ? .64 : .178],[.502,.06],[.47,-.17],[.36,-.071],[.29,-.27],[.214,-.272]];
    const outline = wing.map(([a,b])=>[x+s*a,y+b]);
    sheet(key+'-wing',outline,-.66,shadow,'dark');
    arc(key+'-edge',outline.slice(0,4).map(([a,b])=>[a,b,-.64]),.018,.003,tint,'eye',10,6);
    if (lower) for(let j=0;j<3;j++)
      spike(key+'-dorsal-'+j,at(.19,-.16-j*.1),at(.428,-.285-j*.13),.047,tint);
  });

  const key='token-duel-center';
  orb(key+'-body',[0,1.921,.09],[.278,.447,.193],shadow,'dark',-.137,16);
  const tail=[[.045,1.74,.11],[.36,1.17,.13],[.199,.89,.23],[-.117,1.102,.27],[-.329,1.446,.32]];
  arc(key+'-tail-rim',tail.map(([x,y,z])=>[x,y,z-.04]),.184,.046,red,'eye',18);
  arc(key+'-tail',tail,.17,.036,shadow,'dark',18,10);
  orb(key+'-head',[-.11,2.286,.22],[.173,.221,.143],shadow,'dark',-.33);
  for(const s of sides) {
    const wing='wing-'+s+'-token-duel';
    arc(wing+'-glint',[[s*.23,2.01,.027],[s*.919,2.32,.019],[s*1.68,2.698,.034]],.011,.003,red,'eye',7,6);
    const outline=[[.088,2.181],[.354,2.67],[.816,2.83],[1.4,2.874],[1.81,2.786],[1.35,2.568],[1.4,2.503],[.97,2.34],[.653,2.12],[.284,1.93]].map(([x,y])=>[s*x,y]);
    sheet(wing+'-mantle',outline,-.16,shadow,'dark',.129,2);
    arc(wing+'-edge',outline.slice(0,5).map(([x,y])=>[x,y,-.13]),.032,.013,red,'eye',17);
    for(let j=0;j<7;j++){
      const a=.32+j*.152,b=2.16+j*.085;
      sheet(wing+'-feather-'+j,[[s*a,b],[s*(a+.39),b+.053],[s*(a+.224),b-.094],[s*(a+.351),b-.169],[s*a,b-.126]],-.128,shadow,'dark');
      spike(wing+'-tip-'+j,[s*a,b-.123,-.117],[s*(a+.147),b-.31,-.116],.042,red);
    }
    orb(key+'-eye-'+s,[-.121+s*.05,2.306,.364],[.028,.012,.011],'#ff6a7d','eye',s*.26,8);
    spike(key+'-horn-'+s,[-.098+s*.096,2.393,.21],[-.01+s*.189,2.617,.069],.061,shadow);
    arc(key+'-arm-'+s,[[s*.144,2.097,.087],[s*.398,1.954,.131],[s*.53,1.707,.302]],.095,.048,shadow);
    const talon=[s*.31,1.01-s*.391,.072];
    arc(key+'-leg-'+s,[[0,1.69,.044],[s*.248,1.431,.009],talon],.14,.071,shadow);
    for(let j=-1;j<=1;j++) spike(key+'-claw-'+s+'-'+j,talon,[s*.368+j*.107,talon[1]-.23,.13],.054,shadow);
  }
}

export function buildDragonTableau(tools, code) {
  if (code === '86871615') clone(tools);
  else duelDragons(tools);
}
