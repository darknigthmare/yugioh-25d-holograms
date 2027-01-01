import { ShapeUtils,Vector2 } from 'three';
import { stone,metal } from './StarRelief.js';

// Metres from the middle of the slab. The cuts, painted inlays and raised
// edges share a single indexed mesh so the stele also works at low detail.
const sides=[-1,1];
const sandstone=0xc19663,light=0xe6bf82,shadow=0x775135,ink=0x452a24;
const flax=0xecd7a8,fold=0xaf8451,hair=0x292831,blue=0x244461,lapis=0x246177;
const copper=0xbf673e,bronze=0xad743c,gold=0xe6ab54,leaf=0xffdb81,verdigris=0x418c82;

function sculptor(work,orientation=1){
  const at=(x,y,d)=>[x*orientation,y,d];
  const w=work.plane(at);
  function paint(points,d,color,material=stone,edge=0,rise=.006){
    const path=points.map(([x,y])=>new Vector2(x,y));
    const triangles=ShapeUtils.triangulateShape(path,[]);
    const face=points.map(([x,y])=>at(x,y,d));
    for(const [a,b,c] of triangles)w.face(face[a],face[b],face[c],null,color,material);
    if(!edge)return;
    const winding=ShapeUtils.isClockWise(path)?-1:1;
    const join=path.map((p,i)=>{
      const q=path[(i+1)%path.length];
      return new Vector2(q.y-p.y,p.x-q.x).normalize().multiplyScalar(winding);
    });
    const rim=path.map((p,i)=>{
      const a=join[(i+join.length-1)%join.length],b=join[i];
      const m=edge/Math.max(.66,1+a.dot(b));
      return at(p.x+(a.x+b.x)*m,p.y+(a.y+b.y)*m,d-rise);
    });
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      w.face(rim[i],rim[j],face[j],face[i],color,material);
    }
  }
  function line(points,d,width,color=ink,material=stone){
    let last=points[0];
    for(let j=1;j<points.length;j++){
      w.strip(...last,...points[j],d,width,color,material);
      last=points[j];
    }
  }
  function oval(x,y,d,rx,ry,c,mat=stone,edge=0,count=w.eco?12:20){
    paint(Array.from({length:count},(_,i)=>{
      const a=i*Math.PI*2/count;
      return [x+rx*Math.cos(a),y+ry*Math.sin(a)];
    }),d,c,mat,edge);
  }
  return {...w,paint,oval,line};
}

function robes(w,skin,royal){
  const {paint,line,eco,strip,panel,plaque}=w;
  // A stride, two sandals and a pleated kilt. The rear leg and hip lie
  // on a lower plane so their contours hold in raking light.
  paint([[-1.60,2.24],[-1.365,2.17],[-1.487,1.81],[-1.523,1.686],[-1.616,1.54],
    [-1.688,1.263],[-1.625,1.194],[-1.489,1.175],[-1.46,1.136],[-1.831,1.136],
    [-1.824,1.195],[-1.761,1.279],[-1.733,1.581],[-1.705,1.698]],.085,skin,stone,.012);
  paint([[-1.37,2.212],[-1.103,2.185],[-.936,1.867],[-.918,1.769],[-.895,1.63],
    [-.928,1.304],[-.875,1.245],[-.664,1.178],[-.638,1.137],[-1.032,1.137],
    [-1.012,1.282],[-1.087,1.674],[-1.111,1.726]],.091,skin,stone,.012);
  for(const [x,y,a] of [[-1.64,1.145,.32],[-.828,1.145,-.113]]){
    panel(x,y,.098,.406,.043,shadow);
    strip(x-.069,y+.029,x-.026,y+.081,.098,.024,light,stone);
    strip(x-.134,y+.156,x+.008,y+.156+a*.142,.094,.035,blue,stone);
    strip(x-.134,y+.156,x+.008,y+.156+a*.142,.097,.012,gold);
  }
  if(!eco){
    line([[-1.12,2.109],[-.97,1.805],[-1.001,1.705],[-.954,1.694]],.093,.009,fold);
    line([[-1.538,1.84],[-1.574,1.697],[-1.625,1.623]],.088,.009,fold);
  }
  paint([[-1.586,2.78],[-1.154,2.78],[-1.006,2.398],[-.956,2.043],
    [-1.318,1.986],[-1.701,2.113]],.103,flax,stone,.014);
  for(let i=0;i<(eco?6:12);i++){
    const u=i/(eco?6:12);
    strip(-1.51+.325*u,2.672,-1.685+.692*u,2.125+.165*u*u-.236*u,.106,.011,fold,stone);
  }
  paint([[-1.571,2.709],[-1.146,2.709],[-.864,2.211],[-1.247,2.118]],.114,royal?light:flax,stone,.009);
  for(let i=0;i<(eco?4:8);i++){
    const u=i/(eco?4:8);
    strip(-1.428+.259*u,2.633,-1.243+.354*u,2.139+.081*u,.117,.012,fold,stone);
  }
  line([[-1.53,2.68],[-1.237,2.158],[-.894,2.226]],.116,.021,royal?blue:lapis);
  plaque(-1.361,2.747,.114,.468,.129,.009,bronze,metal,.012);
  panel(-1.358,2.747,.126,.42,.056,blue);
  for(let i=0;i<6;i++)panel(-1.549+i*.064,2.747,.128,.021,.054,gold,metal);
  plaque(-1.176,2.747,.128,.108,.115,.008,gold,metal,.013);
  w.cut(-1.176,2.747,.138,.059,.059,.004,royal?copper:verdigris,stone);
}

function head(w,skin,royal){
  const {paint,oval,line,strip,ring,eco}=w;
  // Profiles with a frontal eye, mineral eyeliner and a narrow headband.
  paint([[-1.516,4.049],[-1.41,4.208],[-1.204,4.194],[-1.093,4.119],
    [-1.076,4.031],[-1.07,3.985],[-1.017,3.881],[-1.066,3.865],
    [-1.055,3.829],[-1.061,3.80],[-1.064,3.756],[-1.093,3.719],
    [-1.247,3.736],[-1.234,3.584],[-1.502,3.594]],.104,skin,stone,.009);
  paint([[-1.129,3.95],[-1.186,3.976],[-1.279,3.943],[-1.189,3.919]],.109,flax);
  line([[-1.318,3.986],[-1.192,4.015],[-1.106,3.992]],.111,.015,hair);
  line([[-1.377,3.946],[-1.279,3.943],[-1.187,3.976],[-1.128,3.952]],.112,.014,hair);
  line([[-1.279,3.943],[-1.194,3.917],[-1.127,3.952]],.112,.009,hair);
  oval(-1.178,3.946,.115,.026,.026,hair,stone,0,10);
  if(!eco)oval(-1.167,3.96,.118,.007,.007,flax,stone,0,6);
  line([[-1.101,3.879],[-1.069,3.866],[-1.029,3.88]],.109,.009,ink);
  line([[-1.151,3.816],[-1.108,3.811],[-1.058,3.818]],.109,.011,ink);
  strip(-1.227,3.746,-1.307,3.785,.108,.009,shadow,stone);
  const end=royal?3.545:3.715;
  paint([[-1.098,4.11],[-1.121,4.211],[-1.222,4.286],[-1.371,4.307],
    [-1.503,4.279],[-1.612,4.173],[-1.656,4.011],[-1.71,end],
    [-1.465,end+.015],[-1.413,3.973],[-1.339,4.081]],.112,hair,stone,.01);
  for(let i=0;i<(eco?4:7);i++){
    const u=i/(eco?4:7);
    line([[-1.312-.141*u,4.277],[-1.393-.224*u,4.102],
      [-1.462-.211*u,end+.026]],.116,.012,royal?lapis:0x735554);
    if(!eco&&royal)strip(-1.465-.211*u,end+.072,-1.474-.211*u,end+.111,.118,.022,bronze);
  }
  strip(-1.642,4.089,-1.091,4.157,.12,.074,gold);
  strip(-1.642,4.089,-1.091,4.157,.122,.034,royal?lapis:copper,stone);
  for(let i=0;i<5;i++)w.cut(-1.604+.106*i,4.094+.013*i,.125,.061,.041,.005,leaf,metal);
  oval(-1.434,3.885,.123,.052,.082,skin,stone,.007);
  line([[-1.457,3.894],[-1.436,3.931],[-1.409,3.906],[-1.429,3.867]],.127,.011,ink);
  ring(-1.454,3.8,.129,.037,.023,gold,metal,.003,12);
  if(royal)w.cut(-1.454,3.738,.133,.066,.087,.009,leaf,metal);
}

function collar(w,royal){
  const arc=(radius,i,n)=>{
    const a=2.984*i/n+.0788;
    return [-1.363-radius*Math.cos(a),3.619-radius*.784*Math.sin(a)];
  };
  const n=w.eco?10:17;
  for(let j=0;j<n;j++){
    for(const [outer,inner,d,color] of [[.385,.339,.122,bronze],[.339,.246,.123,royal?blue:lapis],[.246,.191,.124,gold],[.191,.148,.125,ink]]){
      w.paint([arc(outer,j,n),arc(outer,j+1,n),arc(inner,j+1,n),arc(inner,j,n)],d,color,color===gold?metal:stone);
    }
    w.strip(...arc(.37,j+.5,n),...arc(.261,j+.5,n),.128,.02,j%2?gold:flax);
  }
  w.cut(-1.362,3.286,.133,.132,.179,.01,gold,metal);
  w.cut(-1.362,3.286,.145,.081,.11,.008,copper,stone);
}
function openPalm(w,skin){
  const {paint,line,strip,star}=w;
  paint([[-1.137,3.535],[-.993,3.401],[-.884,3.184],[-.73,3.216],
    [-.436,3.247],[-.373,3.277],[-.31,3.356],[-.282,3.346],[-.279,3.312],
    [-.321,3.252],[-.285,3.255],[-.142,3.334],[-.118,3.327],[-.124,3.297],
    [-.101,3.313],[-.081,3.287],[-.116,3.253],[-.095,3.248],[-.093,3.226],
    [-.125,3.195],[-.123,3.176],[-.139,3.148],[-.245,3.088],[-.364,3.061],
    [-.467,3.073],[-.749,2.976],[-.895,2.937],[-.992,2.981],[-1.16,3.183]],
    .093,skin,stone,.01);
  line([[-.124,3.297],[-.255,3.216],[-.301,3.203]],.096,.01,ink);
  line([[-.116,3.253],[-.234,3.18],[-.281,3.162]],.096,.01,ink);
  line([[-.125,3.195],[-.218,3.138],[-.274,3.121]],.096,.01,ink);
  strip(-.373,3.271,-.349,3.197,.096,.008,shadow,stone);
  strip(-1.105,3.14,-.974,3.258,.096,.034,bronze);
  strip(-1.127,3.174,-.99,3.287,.096,.021,blue,stone);
  // Three gilded, five-point recesses, readable even in the middle panel.
  paint([[-.836,3.223],[-.47,3.28],[-.42,3.049],[-.765,2.958]],.108,bronze,metal,.011);
  paint([[-.795,3.203],[-.5,3.246],[-.459,3.065],[-.742,2.995]],.112,blue);
  for(let i=0;i<3;i++)star(-.719+i*.092,3.106+i*.02,.116,.048,.009,leaf,metal);
  strip(-.83,3.222,-.769,2.964,.115,.013,leaf);
  strip(-.466,3.278,-.423,3.052,.115,.013,leaf);
}

function raisedTablet(w,skin){
  const {paint,line,strip,ring}=w;
  paint([[-1.159,3.537],[-1.052,3.509],[-.94,3.346],[-.889,3.252],
    [-.866,3.163],[-.757,3.227],[-.64,3.328],[-.592,3.372],[-.517,3.392],
    [-.454,3.374],[-.428,3.242],[-.528,3.192],[-.665,3.038],[-.811,2.932],
    [-.925,2.927],[-1.023,3.003],[-1.195,3.296]],.095,skin,stone,.013);
  const a=-.219,c=Math.cos(a),s=Math.sin(a);
  const at=(u,v)=>[-.375+c*u-s*v,3.456+s*u+c*v];
  function tile(width,height,d,color,edge){
    paint([at(-width,-height),at(width,-height),at(width,height),at(-width,height)],
      d,color,stone,edge);
  }
  tile(.169,.267,.109,shadow,.017);
  tile(.146,.244,.114,light,.006);
  strip(...at(-.079,-.027),...at(.079,-.027),.118,.015,fold,stone);
  for(let i=0;i<5;i++){
    const u=i*.038-.076;
    strip(...at(u,-.049),...at(u,-.169),.118,.009,bronze,stone);
  }
  ring(...at(0,.108),.118,.086,.013,blue,stone,0,14);
  ring(...at(0,.108),.119,.053,.053,copper,stone,.007,14);
  paint([[-.603,3.258],[-.571,3.386],[-.49,3.445],[-.431,3.461],[-.406,3.434],
    [-.414,3.408],[-.481,3.378],[-.426,3.359],[-.392,3.362],[-.36,3.344],
    [-.369,3.32],[-.355,3.293],[-.381,3.272],[-.384,3.244],[-.407,3.228],
    [-.411,3.204],[-.46,3.19],[-.523,3.191]],.13,skin,stone,.006);
  line([[-.483,3.373],[-.52,3.362],[-.535,3.34]],.134,.009,ink);
  line([[-.37,3.32],[-.431,3.317],[-.482,3.326]],.134,.009,ink);
  line([[-.381,3.272],[-.448,3.268],[-.492,3.279]],.134,.009,ink);
  line([[-.407,3.229],[-.464,3.23],[-.5,3.24]],.134,.009,ink);
  strip(-.669,3.326,-.552,3.167,.106,.08,gold);
  strip(-.669,3.326,-.552,3.167,.108,.038,lapis,stone);
  strip(-1.078,3.134,-.942,3.289,.102,.056,bronze);
  strip(-1.078,3.134,-.942,3.289,.104,.026,blue,stone);
}

function handOnHeart(w,skin){
  const {paint,line,strip}=w;
  paint([[-1.626,3.486],[-1.503,3.423],[-1.548,3.223],[-1.595,3.096],
    [-1.454,3.152],[-1.355,3.2],[-1.322,3.282],[-1.29,3.317],[-1.264,3.301],
    [-1.283,3.242],[-1.199,3.311],[-1.171,3.307],[-1.165,3.282],
    [-1.146,3.291],[-1.128,3.276],[-1.129,3.258],[-1.11,3.262],[-1.1,3.235],
    [-1.133,3.19],[-1.109,3.181],[-1.11,3.162],[-1.176,3.086],
    [-1.298,3.047],[-1.5,2.914],[-1.695,2.853],[-1.783,2.878],
    [-1.824,2.958],[-1.794,3.134],[-1.758,3.356],[-1.702,3.451]],.139,skin,stone,.011);
  line([[-1.165,3.282],[-1.225,3.224],[-1.262,3.197]],.142,.009,ink);
  line([[-1.129,3.258],[-1.193,3.19],[-1.232,3.168]],.142,.009,ink);
  line([[-1.133,3.19],[-1.176,3.147],[-1.205,3.136]],.142,.009,ink);
  strip(-1.755,3.337,-1.571,3.288,.143,.05,gold);
  strip(-1.755,3.337,-1.571,3.288,.145,.024,lapis,stone);
  strip(-1.518,3.167,-1.431,2.942,.144,.127,bronze);
  strip(-1.518,3.167,-1.431,2.942,.146,.069,blue,stone);
  for(let i=0;i<3;i++)w.cut(-1.507+i*.031,3.129-i*.079,.15,.057,.063,.008,gold,metal);
}

function loweredHand(w,skin){
  const {paint,line,strip}=w;
  paint([[-1.563,3.416],[-1.583,3.228],[-1.715,2.948],[-1.66,2.826],
    [-1.573,2.666],[-1.546,2.625],[-1.512,2.61],[-1.491,2.559],[-1.455,2.512],
    [-1.479,2.484],[-1.529,2.517],[-1.505,2.438],[-1.521,2.404],
    [-1.619,2.404],[-1.664,2.464],[-1.687,2.575],[-1.808,2.731],
    [-1.897,2.914],[-1.848,3.147],[-1.777,3.382],[-1.704,3.449]],.126,skin,stone,.009);
  for(let i=0;i<3;i++){
    const x=-1.613+i*.038;
    line([[x,2.419],[x-.017,2.477],[x-.019,2.506]],.129,.009,ink);
  }
  for(const [a,b,x,y] of [[-1.809,3.278,-1.577,3.192],[-1.743,2.637,-1.573,2.731]]){
    strip(a,b,x,y,.13,.076,bronze);
    strip(a,b,x,y,.131,.044,blue,stone);
    strip(a,b,x,y,.133,.014,gold);
  }
}

function duelist(w,royal){
  const skin=royal?0xc48251:0xa95836;
  robes(w,skin,royal);
  if(royal)raisedTablet(w,skin);
  else openPalm(w,skin);
  w.paint([[-1.701,3.492],[-1.541,3.572],[-1.416,3.594],[-1.202,3.57],
    [-1.105,3.53],[-1.093,3.398],[-1.147,3.166],[-1.188,2.971],
    [-1.16,2.759],[-1.567,2.759],[-1.532,2.958],[-1.639,3.154]],.099,skin,stone,.013);
  w.line([[-1.119,3.422],[-1.2,3.308],[-1.227,3.221]],.103,.01,ink);
  w.line([[-1.162,3.089],[-1.301,3.072],[-1.426,3.094]],.103,.008,shadow);
  w.strip(-1.289,2.905,-1.264,2.903,.103,.015,ink,stone);
  head(w,skin,royal);
  collar(w,royal);
  if(royal)handOnHeart(w,skin);
  else loweredHand(w,skin);
}
function wing(w){
  const {paint,line,eco}=w;
  // Three fans of separately cut feathers, tapering to the edge of the stone.
  paint([[.173,4.763],[.339,4.943],[.524,5.013],[1.088,4.966],
    [1.874,5.03],[1.764,4.772],[1.657,4.722],[1.241,4.702],
    [.694,4.575],[.218,4.463]],.075,blue,stone,.01);
  const feathers=eco?10:17;
  function fan(u,v){
    return [.251+u*(1.217+.34*v),4.193+.418*Math.sin(1.691*u)+v*(.479-.223*u)];
  }
  for(let i=0;i<feathers;i++){
    const u=i/feathers,a=u+.038/feathers,b=u+.942/feathers;
    paint([fan(a,1),fan(a,.11),fan((a+b)*.5,0),fan(b,.11),fan(b,1)],
      .08,i%4===0?copper:lapis,stone,.004);
    paint([fan(a,1.227),fan(a,.686),fan((a+b)*.5,.521),fan(b,.686),fan(b,1.227)],
      .087,i%3===0?gold:light,stone,.004);
    if(!eco)w.strip(...fan((a+b)*.5,.42),...fan((a+b)*.5,.106),.083,.01,gold);
  }
  paint([[.244,4.81],[.524,4.941],[1.115,4.895],[1.756,4.976],
    [1.715,4.908],[1.095,4.827],[.554,4.878],[.263,4.747]],.096,verdigris,stone,.006);
  line([[.244,4.798],[.542,4.928],[1.119,4.881],[1.74,4.969]],.102,.018,gold,metal);
  paint([[.231,4.435],[.301,4.283],[.241,4.025],[.146,3.966],[.162,4.164],[.133,4.403]],.096,blue,stone,.006);
  line([[.23,4.433],[.248,4.279],[.221,4.12],[.177,4.005]],.098,.023,gold,metal);
}

function solarDisc(w){
  const {ring,strip,cut,eco}=w;
  const n=eco?24:48;
  ring(0,4.616,.091,.406,.062,bronze,metal,.015,n);
  ring(0,4.616,.105,.348,.034,blue,stone,.018,n);
  ring(0,4.616,.119,.316,.025,leaf,metal,.016,n);
  ring(0,4.616,.135,.292,.081,copper,stone,.016,n);
  ring(0,4.616,.151,.211,.211,0xd97540,stone,.008,n);
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12;
    strip(.344*Math.sin(a),4.616+.344*Math.cos(a),.391*Math.sin(a),4.616+.391*Math.cos(a),
      .108,.019,leaf);
  }
  strip(0,4.226,0,2.14,.073,.043,shadow,stone);
  strip(0,4.228,0,2.14,.074,.016,gold);
  for(const [y,s] of [[4.077,.158],[3.859,.078],[2.756,.079],[2.581,.139]])
    cut(0,y,.077,s,s*1.314,.012,blue,stone);
}

function offering(w){
  const {panel,plaque,rim,strip,line,paint,ring}=w;
  // Two upright, inward-facing stone tablets. Their channel continues down
  // the stepped pedestal to the line on the Duel floor.
  const at=(u,v)=>[.257+u-.084*v,1.974+v+.084*u];
  const slab=(l,h,d,c,mat=stone)=>paint([at(-l,-h),at(l,-h),at(l,h),at(-l,h)],d,c,mat,.007);
  slab(.197,.339,.081,shadow);
  slab(.182,.317,.093,light);
  slab(.146,.276,.102,blue);
  slab(.126,.255,.109,fold);
  for(const d of sides){
    const u=d*.031;
    strip(...at(u,-.19),...at(u,-.076),.117,.012,ink,stone);
    line([at(u,-.049),at(d*.063,.005),at(d*.082,.074),at(0,.026)],.119,.015,ink);
  }
  ring(...at(0,.148),.116,.054,.054,copper,stone,.004,12);
  paint([[.028,1.14],[.394,1.14],[.303,1.397],[.351,1.58],[.028,1.58]],.084,bronze,stone,.011);
  panel(.179,1.373,.088,.203,.349,blue);
  rim(.179,1.373,.092,.169,.279,.017,.007,gold,metal);
  w.cut(.179,1.373,.096,.097,.171,.011,copper,stone);
  plaque(.241,1.153,.103,.461,.107,.008,light,stone,.015);
  plaque(.276,1.626,.109,.522,.142,.011,light,stone,.015);
  panel(.276,1.617,.123,.456,.034,blue);
}

function lotus(w,x,y,d,s){
  for(const i of sides){
    w.paint([[x,y],[x+i*.67*s,y+.327*s],[x+i*s,y+.867*s],
      [x+i*.332*s,y+.669*s]],d,verdigris);
  }
  w.cut(x,y+.694*s,d+.001,.856*s,1.392*s,.006,light,stone);
}

function cartouche(w){
  const {paint,line,ring,strip,panel,eco}=w;
  const x=2.148;
  function capsule(center,height,r,d,c){
    const n=eco?6:10,points=[];
    for(const s of sides)for(let i=0;i<=n;i++){
      const a=i*Math.PI/n;
      points.push([x+s*r*Math.cos(a),center+s*(height*.5+r*Math.sin(a))]);
    }
    paint(points,d,c,stone,.009);
  }
  const symbols=[3.758,3.298,2.838,2.378];
  for(const [r,d,c] of [[.219,.071,bronze],[.184,.079,blue],[.16,.089,sandstone]])
    capsule(3.059,1.855,r,d,c);
  panel(x,1.954,.094,.515,.066,blue);
  panel(x,1.918,.097,.435,.017,gold,metal);
  for(const y of [2.143,2.605,3.066,3.528,3.988])
    panel(x,y,.093,.26,.014,shadow);
  ring(x,symbols[0],.094,.109,.026,lapis,stone,.004,14);
  ring(x,symbols[0],.096,.051,.051,copper,stone,.004,10);
  lotus(w,x,symbols[1]-.103,.094,.124);
  for(let i=0;i<3;i++){
    const y=symbols[2]+(i-1)*.076;
    line([[x-.116,y-.021],[x-.058,y+.021],[x,y-.021],[x+.058,y+.021],[x+.116,y-.021]],.094,.014,blue);
  }
  ring(x,2.422,.094,.071,.021,bronze,metal,0,12);
  strip(x,2.274,x,2.367,.094,.019,blue,stone);
  panel(x,2.293,.096,.12,.021,blue);
  for(const y of [1.399,4.546]){
    panel(x,y,.069,.341,.481,shadow);
    panel(x,y,.075,.306,.435,blue);
    lotus(w,x,y-.085,.081,.136);
    strip(x-.092,y+.166,x+.092,y+.166,.084,.013,gold);
  }
}

function slab(w){
  const {plaque,panel,frame,paint,line,eco}=w;
  // Large bedding planes. Chips are cuts in the silhouette, hairline
  // fractures are built into the surface, and the pigment is discontinuous.
  const arch=[[-2.562,.702],[-2.563,2.77],[-2.539,2.837],[-2.568,2.91],
    [-2.57,4.826],[-2.517,4.968],[-2.32,5.114],[-1.661,5.244],
    [-1.561,5.239],[-1.504,5.263],[-.655,5.354],[.036,5.38],[.765,5.338],
    [1.29,5.281],[1.346,5.26],[1.392,5.269],[2.329,5.119],[2.508,4.982],
    [2.57,4.846],[2.561,1.537],[2.522,1.389],[2.562,1.327],[2.562,.702]];
  paint(arch,.05,sandstone,stone,.033,.031);
  for(const side of sides){
    const points=[[2.45,.746],[2.45,4.841],[2.421,4.899],[2.257,5.001],[1.59,5.13],[.646,5.224],[0,5.247]];
    for(const i of [0,1])line(points.map(([x,y])=>[side*(x-.033*i),y-.041*i]),.057+i*.002,i?.019:.031,i?light:shadow);
    line([[side*1.902,1.107],[side*1.902,4.914]],.061,.019,shadow);
    line([[side*1.936,1.106],[side*1.936,4.897]],.062,.017,light);
    if(!eco){
      const crack=[[2.57,2.814],[2.391,2.63],[2.362,2.369],[2.27,2.322],[2.14,2.106]];
      line(crack.map(([x,y])=>[side*x,side>0?y:5.767-y]),.06,.006,shadow);
    }
  }
  panel(0,1.075,.061,4.89,.016,light);
  panel(0,.907,.064,4.821,.278,blue);
  frame(0,.906,.066,4.849,.318,.018,bronze);
  const n=eco?7:10;
  for(let i=-n;i<=n;i++){
    const x=i*2.193/n;
    lotus(w,x,.805,.068,.134);
    if(i<n)panel((i+.5)*2.193/n,.915,.082,.022,.209,gold,metal);
  }
  plaque(0,.373,.027,5.42,.721,.118,0x443832,stone,.055);
  plaque(0,.686,.104,5.48,.093,.061,bronze,metal,.016);
  panel(0,.635,.151,5.362,.019,light);
  panel(0,.114,.151,5.344,.026,bronze,metal);
}

// Two bundled papyrus stems, one green and one dried, fill the narrow
// side panels without covering the cuts in the principal slab.
function papyrus(w){
  const {paint,line,strip,panel,eco}=w;
  const x=3.764;
  for(const s of [-1,0,1]){
    const u=x+s*.188,y=4.279-.312*Math.abs(s);
    const color=s?verdigris:lapis;
    strip(x+s*.046,1.882,u,y,.053,.054,shadow,stone);
    strip(x+s*.046,1.909,u,y,.062,.032,s?verdigris:gold,stone);
    const r=s?.162:.211;
    paint([[u,y],[u-r,y+.199],[u-r*.664,y+.307],[u,y+.357],
      [u+r*.664,y+.307],[u+r,y+.199]],.078,color,stone,.01);
    const n=eco?1:2;
    for(let i=-n;i<=n;i++){
      const a=i/n;
      strip(u,y+.064,u+a*r*.843,y+.317-.104*Math.abs(a),.089,.014,light);
    }
    panel(u,y+.025,.094,.126,.041,bronze,metal);
  }
  for(const s of sides){
    line([[x,2.116],[x+s*.149,2.409],[x+s*.274,2.766],[x+s*.304,3.126]],.067,.049,blue);
    strip(x+s*.274,2.766,x+s*.303,3.127,.074,.012,light);
    line([[x,2.476],[x+s*.218,2.923],[x+s*.335,3.521]],.071,.021,gold,metal);
    line([[x,1.875],[x+s*.312,1.795],[x+s*.164,1.731],[x,1.776]],.081,.031,blue);
  }
  w.plaque(x,2.113,.081,.345,.148,.014,gold,metal,.021);
  panel(x,2.113,.103,.288,.053,blue);
}

export function carvedStele(work){
  const w=sculptor(work);
  slab(w);
  for(const i of sides){
    const half=sculptor(work,i);
    cartouche(half);
    papyrus(half);
    duelist(half,i===-1);
    offering(half);
    wing(half);
  }
  solarDisc(w);
}
