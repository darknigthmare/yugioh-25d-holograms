const sides = [-1,1];
const silver = '#cfdae7';
const indigo = '#26304a';
const ink = '#181828';
const bone = '#f4e7bd';

// The three plated figures have completely different poses. The arm paths
// keep each gauntlet aligned with its elbow, including the crossed forearms.
function arm({orb,arc,spike}, key, [a,b,c], skin, plate, nails, fingers=4, length=.2) {
  arc(key+'-arm',[a,b,c],.146,.064,skin,'body',14,10);
  orb(key+'-elbow',b,[.13,.131,.121],plate);
  spike(key+'-gauntlet',b,c,.158,plate,.069);
  const joint = b.map((v,i)=>v*.844+c[i]*.156);
  spike(key+'-cuff',b,joint,.176,silver,.158);
  orb(key+'-palm',c,[.112,.112,.086],skin,'body',0,10);
  const dx=c[0]-b[0],dy=c[1]-b[1],l=Math.hypot(dx,dy);
  for(let i=0;i<fingers;i++) {
    const d=(i-(fingers-1)*.5)*.069;
    const at=(t,r,z)=>[c[0]+(t*dx-r*dy)/l,c[1]+(t*dy+r*dx)/l,c[2]+z];
    const tip=i===0 ? length*1.16 : length;
    arc(key+'-finger-'+i,[at(.04,d*.55,0),at(.143,d*1.24,.067),at(tip,d*1.44,.111)],.042,.027,skin,'body',8,6);
    spike(key+'-claw-'+i,at(tip,d*1.44,.111),at(tip+.091,d*1.114,.181),.036,nails);
  }
}

function face({orb,spike,sheet}, key, y, z, metal, eyes, mask) {
  orb(key+'-head',[0,y,z],[.231,.276,.209],metal,'body',0,16);
  for(const s of sides) {
    orb(key+'-eye-'+s,[s*.094,y-.02,z+.191],[.077,.038,.027],eyes,'eye',s*.396,10);
    sheet(key+'-visor-'+s,[[0,y+.017],[s*.214,y+.147],[s*.169,y+.013],[s*.07,y-.032],[0,y-.073]],z+.211,mask,'accent',.017);
    spike(key+'-cheek-'+s,[s*.203,y-.043,z+.116],[s*.081,y-.244,z+.174],.068,mask);
  }
  spike(key+'-chin',[0,y-.109,z+.141],[0,y-.279,z+.119],.095,metal);
}

function cuirass({orb,sheet,arc}, key, skin, plate, trim) {
  orb(key+'-core',[0,2.098,0],[.349,.617,.224],skin,'body',0,12);
  orb(key+'-upper-body',[0,2.346,0],[.536,.291,.297],skin,'body',0,12);
  sheet(key+'-sternum',[[0,1.67],[-.201,1.784],[-.143,2.342],[0,2.534],[.143,2.342],[.201,1.784]],.195,plate,'dark',.093,2);
  for(const s of sides) {
    const edge=[[s*.48,2.42,.207],[s*.391,2.195,.311],[s*.138,2.126,.335],[0,2.209,.361]];
    orb(key+'-breast-'+s,[s*.21,2.336,.142],[.27,.211,.203],plate,'body',s*.29,12);
    arc(key+'-piping-'+s,edge,.032,.018,trim);
    orb(key+'-pauldron-'+s,[s*.567,2.51,0],[.27,.214,.238],plate,'body',s*.11,12);
    arc(key+'-shoulder-trim-'+s,[[s*.366,2.44,.159],[s*.542,2.369,.209],[s*.799,2.414,.125],[s*.873,2.61,.028],[s*.795,2.799,0]],.044,.009,trim);
  }
}

function angel(tools, blue) {
  const {orb,arc,sheet,spike}=tools;
  const sgn=blue?1:-1;
  const skin=blue?'#2c93e9':'#d72e29', cloth=blue?'#246aae':'#b31f2c', metal='#161826';
  const key='token-angel';
  cuirass(tools,key,skin,metal,silver);
  face(tools,key,2.782,.14,skin,'#ffde44',silver);
  orb(key+'-brow-gem',[0,2.843,.381],[.037,.069,.021],blue?'#ff6a26':'#67dcff','eye');
  for(let j=-2;j<=2;j++) spike(key+'-crest-'+j,[j*.054,2.985,.062],[j*.121-.098*sgn,3.361-Math.abs(j)*.068,.017],.071,ink);
  for(let i=-5;i<=5;i++) {
    const x=i*.128, z=Math.cos(i*.25);
    sheet(key+'-pleat-'+i,[[x*.42-.069,1.782],[x*.42+.069,1.796],[x+.134,.345],[x,.26],[x-.134,.341]],z*.354-.119,i%2?skin:cloth,'body',.076,2);
  }
  spike(key+'-skirt',[0,.325,0],[0,1.812,0],.578,cloth,.245,'body');
  for(const s of sides) {
    const raised=s!==sgn;
    arm(tools,key+'-'+s,[[s*.444,2.344,0],[s*.849,raised?2.107:1.941,.035],[s*(raised ? .821 : 1.04),raised?1.638:1.497,raised ? .456 : .023]],skin,metal,skin);
    arc(key+'-sash-'+s,[[s*.286,1.818,.102],[s*.149,1.701,.242],[0,1.667,.277],[-s*.242,1.749,.181]],.077,.063,cloth);
    const chain=Array.from({length:13},(_,k)=>[s*(.272-k*.054),1.598-.423*Math.sin(k*.127),.296+.047*Math.sin(k*.334)]);
    arc(key+'-chain-'+s,chain,.022,.023,ink);
    chain.forEach((c,i)=>orb(key+`-link-${s}-${i}`,c,[.035,.021,.017],i%2?silver:indigo,'accent',s*.41,6));
    const root='wing-'+s+'-token-angel';
    for(let j=0;j<12;j++) {
      const t=j/11, x=.956+1.07*Math.sin(t*Math.PI*.863), y=2.589+1.386*t;
      const a=.321+t*.54, b=2.481+t*.679;
      const edge=[[s*a,b],[s*(x*.66+.212),y-.138],[s*x,y],[s*(x*.689+.187),y+.091],[s*(a-.068),b+.137]];
      sheet(root+'-primary-'+j,edge,-.314-j*.013,blue?j%2?'#15244d':'#243864':j%2?'#471624':'#70182a','dark',.059);
      spike(root+'-barb-'+j,[s*a,b,-.243],[s*x,y,-.277],.027,ink,.003,'dark');
    }
    arc(root+'-arch',[[s*.266,2.461,-.226],[s*.794,2.899,-.199],[s*1.021,3.679,-.311],[s*1.338,4.093,-.444]],.117,.004,ink);
    for(let j=0;j<5;j++)
      spike(root+'-small-feather-'+j,[s*.127,2.841+j*.04,.02],[s*(.625-j*.041),2.962+j*.069,.009],.064,skin);
  }
}

function phantasm(tools) {
  const {orb,arc,spike,sheet}=tools;
  const key='token-phantasm',plate='#283c63',skin='#67354c';
  cuirass(tools,key,skin,plate,bone);
  face(tools,key,2.881,.182,plate,'#ff2934',indigo);
  spike(key+'-crown',[0,3.059,.165],[0,3.55,.209],.149,plate);
  arc(key+'-tail',[[.042,1.635,-.08],[-1.079,.929,-.236],[-.913,.537,-.071],[.197,.668,-.18],[1.039,.864,-.237],[1.192,.381,-.061]],.15,.011,plate,'body',28,10);
  for (const s of sides) {
    const wing='wing-'+s+'-token-phantasm';
    sheet(wing+'-mantle',[[s*.26,2.48],[s*.39,3.622],[s*.917,3.173],[s*1.188,2.206],[s*1.103,.627],[s*.849,1.073],[s*.53,.914]],-.421,'#3b4562','dark',.178,2);
    arc(wing+'-rim',[[s*.27,2.411,-.215],[s*.406,3.609,-.35],[s*1.027,2.753,-.344],[s*1.133,1.166,-.37],[s*1.102,.628,-.414]],.079,.017,plate,'accent',22);
    for(let j=0;j<3;j++) {
      const x=.274+j*.263;
      arc(key+`-crest-${s}-${j}`,[[s*x,2.555,.037],[s*(x+.14),2.983-j*.099,.049],[s*(x+.165),3.619-j*.189,.051]],.138,.006,plate);
    }
    for(let j=0;j<4;j++) {
      const y=2.881-j*.116;
      arc(key+`-pauldron-claw-${s}-${j}`,[[s*.444,y,.229],[s*.728,y+.054,.26],[s*.915,y-.217,.196]],.091,.006,bone,'accent');
    }
    spike(key+'-helmet-trim-'+s,[s*.364,2.896,.168],[s*.432,3.371,.116],.031,silver);
    arm(tools,key+'-'+s,[[s*.546,2.528,.06],[s*.476,1.994,.29],[-s*.198,2.31,.465+s*.101]],skin,plate,silver,5,.165);
    const foot=[s*.232,.758,-.105], knee=[s*.363,1.174,.409];
    arc(key+'-bent-leg-'+s,[[s*.194,1.79,0],knee,[s*.19,1.117,-.206],foot],.211,.096,skin);
    orb(key+'-knee-'+s,knee,[.206,.237,.195],plate);
    for(let i=-1;i<=1;i++) arc(key+`-digit-${s}-${i}`,[foot,[s*.232+i*.134,.519,.004],[s*.232+i*.134,.309,.199]],.066,.004,bone,'accent',8);
  }
}

function vassal(tools) {
  const {orb,arc,spike,sheet}=tools;
  const key='token-vassal',plate='#7585c6',citrine='#ffd344';
  cuirass(tools,key,'#325363',plate,indigo);
  face(tools,key,2.862,.093,plate,'#ff4b76',silver);
  spike(key+'-forehead',[0,2.95,.344],[0,3.351,.114],.072,'#b01335');
  for(let i=0;i<10;i++) {
    const a=i*.567;
    const x=.537*Math.cos(a)-.105,y=2.938+.544*Math.sin(a);
    orb(key+'-crown-lobe-'+i,[x,y,-.281],[.21,.223,.198],i%2?indigo:'#b69627','accent',a);
    spike(key+'-crown-ribbon-'+i,[0,2.792,-.329],[x,y,-.38],.154,i%2?citrine:ink,.129,'body');
  }
  for (const s of sides) {
    const wrist=s===-1?[-1.112,1.909,.294]:[.588,2.248,.473];
    arm(tools,key+'-'+s,[[s*.485,2.464,.02],s===-1?[-.812,2.069,.167]:[.875,2.729,.08],wrist],plate,plate,'#dc2038',5);
    const [x,y,z]=wrist;
    orb(key+'-charge-'+s,wrist,[.271,.267,.259],citrine,'glow');
    for(let j=0;j<7;j++){
      const a=j*.897;
      const at=(r,k=0)=>[x+r*Math.cos(a+k),y+r*Math.sin(a+k),z+.144];
      arc(key+`-spark-${s}-${j}`,[at(.048),at(.243,.26),at(.317,-.13),at(.619,.056)],.023,.002,'#ffdc6a','eye',8,5);
    }
    for(let i=0;i<3;i++) {
      spike(key+`-mask-spur-${s}-${i}`,[s*.128,2.786+i*.05,.271],[s*(.242+i*.048),2.553+i*.157,.258],.05,citrine);
      orb(key+`-plate-${s}-${i}`,[s*.532,2.53-i*.094,-.021],[.286,.119,.286],indigo,'accent',-s*.307);
    }
    sheet(key+'-cape-'+s,[[s*.064,1.766],[s*.351,1.744],[s*.979,.317],[s*.484,.218],[s*.068,.319]],-.026, citrine,'body',.112,2);
    for(let i=0;i<5;i++){
      const y=1.485-i*.224;
      spike(key+`-stripe-${s}-${i}`,[s*(.462+i*.098),y,.066],[s*(.203+i*.081),y-.073,.091],.037,'#6a3c2a');
    }
  }
  arc(key+'-support',[[0,1.734,0],[-.121,1.142,0],[-.382,.261,0]],.192,.103,indigo);
  const knee=[.621,1.258,.457];
  arc(key+'-raised-leg',[[0,1.636,.19],knee,[.037,.502,.466],[-.057,.308,.569]],.181,.069,plate,'body',20,12);
  spike(key+'-knee',knee,[.729,1.492,.641],.152,'#4dcc8d');
}

function skyblaster(tools) {
  const {orb,arc,spike,sheet}=tools;
  const key='token-skyblaster',skin='#87283b',plate='#4a344f';
  orb(key+'-carapace',[0,1.997,0],[.856,.367,.699],skin,'body',0,20);
  orb(key+'-face',[0,1.953,.694],[.246,.178,.222],skin);
  orb(key+'-snout',[0,2.093,.733],[.293,.151,.427],plate,'body',0,16);
  for(let j=-2;j<=2;j++) orb(key+'-tooth-'+j,[.043*j,1.884,.895],[.023,.036,.026],bone,'body',0,8);
  for(const s of sides) {
    const wing='wing-'+s+'-token-skyblaster';
    const outline = [[.049,3.15],[.824,3.296],[1.718,3.042],[2.223,2.64],[2.383,1.923],[2.19,1.214],[1.418,.506],[1.861,1.307],[1.758,2.185],[1.433,1.224],[1.463,2.309],[1.114,1.838],[1.08,2.638]].map(([x,y])=>[s*x,y]);
    sheet(wing+'-crescent',outline,-.364,plate,'dark',.179,2);
    arc(wing+'-edge',outline.slice(0,7).map(([x,y])=>[x,y,-.326]),.073,.006,ink,'dark',28);
    arc(wing+'-glint',outline.slice(0,7).map(([x,y])=>[x,y,-.232]),.031,.004,'#ac3558','eye',28);
    arc(wing+'-support',[[s*.538,2.142,-.242],[s*1.04,2.36,-.297],[s*.935,2.878,-.277]],.096,.019,ink);
    orb(key+'-vent-'+s,[s*.278,2.394,.258],[.246,.226,.511],skin,'body',0,12);
    orb(key+'-hollow-'+s,[s*.278,2.402,.741],[.163,.153,.076],ink,'dark');
    arc(key+'-neck-rib-'+s,[[s*.193,1.744,.332],[s*.333,1.779,.597],[s*.461,2.072,.627]],.042,.026,'#3c9bb8','accent');
    arc(key+'-tusk-'+s,[[s*.349,2.191,.413],[s*.521,2.238,.479],[s*.732,2.511,.391]],.136,.004,bone);
    orb(key+'-eye-'+s,[s*.119,1.984,.916],[.065,.063,.032],'#ffdf50','eye');
    orb(key+'-shoulder-'+s,[s*.789,2.03,.133],[.491,.312,.441],plate,'body',0,16);
    for (let i=0;i<3;i++) {
      orb(key+`-rivet-${s}-${i}`,[s*(.662+i*.142),2.096,.578-i*.009],[.036,.037,.034],silver,'accent',0,8);
    }
    const hand=[s*1.011,.973+s*.161,.814];
    arc(key+'-arm-'+s,[[s*.874,2.013,.126],[s*1.332,1.767,.351],hand],.149,.061,skin);
    arc(key+'-leg-'+s,[[s*.368,1.865,-.236],[s*.788,1.568,-.347],[s*.741,1.384,-.603],[s*.97,.986,-.741]],.197,.035,skin);
    for(let i=-1;i<=1;i++) {
      const [x,y,z]=hand;
      arc(key+`-foreclaw-${s}-${i}`,[hand,[x+.254*i,y-.116,z+.163],[x+.469*i,y-.41+.21*Math.abs(i),z+.427]],.098,.004,skin);
    }
  }
}

function winged(tools) {
  const {arc,spike,orb,sheet}=tools;
  const key='token-winged',plate='#575e8c';
  orb(key+'-body',[0,1.95,0],[.227,.541,.214],indigo);
  orb(key+'-helmet',[0,2.876,.046],[.263,.427,.253],plate,'body',0,16);
  spike(key+'-mask',[0,3.051,.238],[0,2.539,.456],.131,silver);
  for(const s of sides) {
    const root='wing-'+s+'-token-winged';
    const outline=[[.17,2.39],[.581,2.727],[1.401,2.38],[2.07,1.882],[2.019,.626],[1.641,1.064],[1.121,.522],[.637,.68],[.256,.29]].map(([x,y])=>[s*x,y]);
    sheet(root+'-sail',outline,-.294,'#ae69ad','body',.223,2);
    for(const j of [3,4,6,8]) {
      const [x,y]=outline[j];
      arc(root+'-vein-'+j,[[s*.369,2.491,-.2],[s*.563+x*.374,2.259,-.139],[x,y,-.233]],.051,.009,indigo);
    }
    sheet(root+'-upper',[[s*.131,2.541],[s*.343,3.028],[s*.882,2.979],[s*.653,2.823],[s*.476,2.577]],-.067,'#af66ac');
    arc(root+'-hook',[[s*.189,2.471,.127],[s*.741,2.733,.047],[s*1.153,3.238,-.08]],.062,.003,plate);
    orb(key+'-eye-'+s,[s*.086,2.678,.297],[.037,.058,.031],'#ffdf64','eye');
    arc(key+'-antenna-'+s,[[s*.156,2.801,.227],[s*.237,3.357,.014],[s*.164,3.412,.039]],.036,.005,plate);
    for(let i=0;i<6;i++) {
      const y=2.512-i*.132;
      arc(key+`-rib-${s}-${i}`,[[0,y-.111,.21],[s*.211,y-.069,.177],[s*(.41-i*.041),y,.053]],.063,.026,plate);
    }
    arm(tools,key+'-'+s,[[s*.384,2.487,0],[s*.531,1.992,.094],[s*.958,1.304,.177]],plate,indigo,silver,4,.262);
    arc(key+'-leg-'+s,[[s*.131,1.716,0],[s*.229,1.326,.075],[s*.122,.85,.086],[s*.064,.189,-.019]],.163,.058,plate);
    orb(key+'-greave-'+s,[s*.11,.811,.162],[.103,.141,.091],silver);
  }
}

export function buildArmouredToken(tools, code) {
  switch (code) {
    case '12958920': return skyblaster(tools);
    case '93224849': return winged(tools);
    case '22404676': return vassal(tools);
    case '69890968': return phantasm(tools);
    case '85771020': case '85771021': return angel(tools, code === '85771020');
  }
}
