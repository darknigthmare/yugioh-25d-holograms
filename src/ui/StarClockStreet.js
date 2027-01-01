import { beam } from './StarCityPromenades.js';

const sides=[-1,1],half=Math.PI*.5;
const graphite=0x20324b,steel=0x50687b,chrome=0xb3c3cf,chalk=0xd6d5c7;
const ruby=0xb22d38,marine=0x155a8e,jade=0x26746d,sky=0x3387aa;
const lamp=0xffdb9c,gold=0xd2a159,blue=0xc9f9ff,leather=0x774632;

// All coordinates are in street metres. Short projections face the
// plaza. The uninterrupted centre of each lane belongs to the player.
function gateSigns({add,panel}){
  const box=(...args)=>add('box',...args);
  const x=94,z=19.577;
  // Two slim steel fins over the eastern suspension deck.
  for(const s of sides){
    const u=x+s*2.821;
    box(u,2.088,z,.235,5.992,.311,graphite);
    box(u,2.161,z,.281,3.813,.266,steel);
    box(u-.076*s,2.507,z,.173,2.80,.337,chrome);
    box(u-.172*s,2.487,z,.03,2.791,.291,blue,0,true);
    for(const k of [1.32,3.864,5.069])box(u,k,z,.329,.09,.396,chrome);
    beam(add,[u,3.46,z],[u-1.024*s,4.812,z],.081,steel);
  }
  box(x,4.667,z,4.723,1.128,.33,graphite);
  box(x,5.272,z,6.115,.147,.611,chrome);
  box(x,5.373,z,5.863,.07,.364,steel);
  box(x,4.04,z,4.953,.119,.431,steel);
  box(x,3.979,z,4.361,.042,.207,blue,0,true);
  panel('clock',x,4.668,z-.179,4.617,1.087,Math.PI);
  panel('rail',x,4.668,z+.179,4.617,1.087);
}

function checkIn({add,eco,panel,pane,garden}){
  const x=82.54,box=(...args)=>add('box',...args);
  // A registration arcade under the six-storey curtain wall. The two
  // upright cards flank the registration counter at normal eye level.
  box(x,1.737,24.047,15.92,3.487,.258,graphite);
  box(x,3.451,24.578,16.216,.268,1.684,steel);
  box(x,3.652,24.588,16.321,.196,1.681,chrome);
  box(x,4.548,24.091,16.057,1.623,.513,chalk);
  box(x,5.469,24.186,16.418,.237,.731,steel);
  box(x,5.629,24.069,16.291,.124,.497,chrome);
  box(x,4.546,24.426,6.601,1.579,.303,ruby);
  panel('ticket',x,4.536,24.592,6.447,1.485);
  box(x,2.734,24.436,4.918,.713,.461,graphite);
  panel('admission',x,2.723,24.679,4.748,.611);
  box(x,.491,24.409,4.712,1.024,.456,steel);
  box(x,.938,24.517,4.876,.129,.728,chrome);
  box(x,.804,24.667,4.724,.094,.069,blue,0,true);
  for(let i=-1;i<=1;i++){
    const u=x+i*1.527;
    box(u,1.102,24.431,.084,.257,.134,steel);
    box(u,1.269,24.548,.591,.368,.121,graphite,0,false,-.27);
    box(u,1.284,24.609,.508,.289,.03,sky,0,true,-.27);
    box(u,1.318,24.637,.34,.044,.023,blue,0,true,-.27);
    if(!eco)for(let k=-1;k<=1;k++)box(u+k*.14,1.223,24.631,.114,.074,.026,blue,0,true,-.27);
    box(u,.37,24.66,1.429,.68,.069,marine);
    add('star',u,.424,24.709,.192,.192,.201,blue,0,true);
  }
  for(const d of sides){
    // Split shop windows and aluminium sills.
    const u=x+d*4.584;
    box(u,1.729,24.23,1.394,1.882,.144,steel);
    box(u,1.729,24.304,1.169,1.712,.006,chalk);
    for(const a of [2.523,3.737,5.381,7.63]){
      const v=x+d*a;
      box(v,1.819,24.421,.179,3.762,.642,steel);
      box(v,1.952,24.731,.204,2.646,.102,chrome);
      box(v,1.967,24.795,.071,2.501,.041,blue,0,true);
      box(v,.337,24.533,.335,.687,.641,graphite);
    }
    for(const [a,w] of [[3.157,.97],[6.522,2.064]]){
      const v=x+d*a;
      const p=(j,h)=>[v+j*w*.5,h,24.49];
      pane(p(-1,.451),p(1,.451),p(-1,2.72),p(1,2.72),0x6ba2bf);
      box(v,2.917,24.402,w,.363,.203,steel);
      box(v,.275,24.397,w,.54,.39,chalk);
      box(v,.516,24.481,w,.123,.456,chrome);
      box(v,2.43,24.52,w,.062,.083,chrome);
      if(a>5){
        panel(d>0?'shutters':'blinds',v,1.549,24.214,1.938,2.295);
        box(v,1.49,24.526,.054,2.143,.099,steel);
      }
    }
    for(let i=0;i<4;i++){
      const v=x+d*(3.974+.921*i);
      box(v,4.547,24.351,.71,1.148,.13,steel);
      panel(i===2?'shutters':'blinds',v,4.548,24.427,.63,1.036);
    }
    // A row of planting offsets the white upper floor.
    const bx=x+d*5.306;
    box(bx,3.819,24.813,3.673,.251,.517,jade);
    for(let i=-2;i<=2;i++){
      garden.crown(bx+i*.733,4.021,24.901,.436,.281,i===d?'rose':'jade');
      garden.border(bx+i*.694,4.17,24.913,.467,.472,7,0x68ad64,0);
    }
    box(x+d*5.671,3.262,25.126,3.73,.107,.347,lamp,0,true);
    for(const j of [0,1,2,3]){
      const v=x+d*(.618+1.872*j);
      box(v,5.983,24.161,.118,.794,.486,steel);
    }
    for(const y of [6.943,10.425])box(78.55+d*2.386,y,23.484,.117,2.031,.176,steel);
  }
  for(const y of [3.13,5.743])box(90.818,y,18.176,.528,.069,.704,graphite);
  // Protective skirts at ground level extend toward the footbridge.
  box(90.792,1.043,20.313,.266,1.993,6.656,jade);
  box(90.887,1.993,20.316,.252,.117,6.683,chrome);
}

function avenue({add,panel,pane,eco}){
  const box=(...args)=>add('box',...args);
  // A stepped retail arcade. Section depths change as the buildings
  // meet the two glass towers that already face the water.
  for(const [a,b,h,back,hue] of [
    [24.66,33.29,8.666,102.218,marine],
    [33.29,40.844,6.804,100.414,sky],
    [40.844,47.165,7.044,101.492,ruby],
    [47.165,51.827,4.241,101.447,jade]
  ]){
    const front=99.942,z=(a+b)*.5,w=b-a;
    box((back+front)*.5,h*.5-.914,z,back-front,h+1.827,w,steel);
    box((back+front)*.5,h+.137,z,back-front+.416,.281,w+.126,chalk);
    box(front-.153,h-.097,z,.37,.341,w-.142,hue);
    box(front-.334,h-.246,z,.062,.067,w-.192,blue,0,true);
    box(front-.068,1.513,z,.151,3.134,w-.104,graphite);
    box(front-.267,.46,z,.511,.961,w-.203,steel);
    box(front-.324,.956,z,.673,.136,w-.193,chrome);
    box(front-.519,3.006,z,1.189,.216,w-.054,hue);
    box(front-.52,2.871,z,1.186,.076,w-.071,chrome);
    box(front-.548,2.818,z,.468,.096,w-.493,lamp,0,true);
    for(const d of sides){
      const end=z+d*(w*.5-.175);
      box(front-.317,1.611,end,.628,3.26,.261,graphite);
      box(front-.645,1.834,end,.064,1.87,.123,chrome);
      box(front-.348,h*.5+1.479,end,.482,h-2.971,.262,chalk);
      box(front-.625,h*.5+1.489,end,.078,h-3.201,.082,hue);
    }
    if(a<47){
      const p=(u,v)=>[front-.631,v,z+u];
      const span=w*.5-.336;
      pane(p(-span,1.01),p(span,1.01),p(-span,2.67),p(span,2.67),0x6199c4);
      box(front-.659,2.684,z,.086,.093,w-.583,chrome);
      box(front-.659,.963,z,.086,.056,w-.593,chrome);
      for(const d of sides)for(const k of [.18,.93])box(front-.601,1.827,z+w*.33*k*d,.111,1.741,.054,chrome);
      box(front-.162,3.841,z,.498,1.363,w-.538,hue);
      panel(a<30?'models':a<40?'cards':'ticket',front-.423,3.844,z,w-.612,1.214,-half);
    }
    if(a<30){
      for(let i=0;i<4;i++){
        const u=z+(i-1.5)*1.422;
        panel(i%2?'shutters':'blinds',front-.113,1.772,u,1.236,1.369,-half);
        box(front-.368,1.513,u,.353,.152,1.414,graphite);
        box(front-.398,2.121,u,.35,.148,1.414,graphite);
      }
      for(let i=-2;i<=2;i++){
        const zz=z+i*1.536;
        box(front-.031,6.521,zz,.192,3.687,1.316,graphite);
        panel(i>0?'shutters':'blinds',front-.139,6.521,zz,1.217,3.221,-half);
      }
      box(100.947,3.907,24.42,2.214,7.837,.479,marine);
      panel('toys',100.947,4.258,24.168,1.389,5.917,Math.PI);
      continue;
    }
    if(a<40){
      box(99.566,1.735,z,.468,.064,w-.343,chrome);
      for(let i=0;i<6;i++)for(let j=0;j<2;j++){
        const zz=34.599+i*.825,y=1.293+j*.831;
        box(99.829,y,zz,.086,.684,.506,marine);
        if(!eco)box(99.684,y-.335,zz,.25,.043,.561,gold);
      }
      for(let i=-2;i<=2;i++){
        const zz=z+i*1.225;
        panel(i>0?'shutters':'blinds',99.911,5.392,zz,1.117,1.466,-half);
        box(99.79,5.382,zz,.068,1.619,.046,chrome);
      }
      for(const d of sides){
        // Exterior mounts for the two full-size posters.
        box(100.11,9.321,36.732+d*2.271,.894,5.683,.277,steel);
        box(100.06,12.663,36.732+d*2.271,.778,1.898,.233,chrome);
        box(99.586,13.814,36.732+d*2.271,.487,.231,3.983,chalk);
      }
      continue;
    }
    if(a<47){
      for(let i=-2;i<=2;i++){
        const u=z+i*1.048;
        panel(i===0?'shutters':'blinds',99.837,1.779,u,.925,1.446,-half);
        box(99.716,5.789,u,.33,1.781,.929,graphite);
        box(99.538,5.79,u,.046,1.627,.877,sky);
      }
      box(99.123,6.291,z-.621,.213,5.699,1.44,graphite);
      for(const h of [4.215,7.655])box(99.562,h,z-.621,.847,.141,.161,steel);
      panel('red',99.005,6.291,z-.621,1.361,5.553,-half);
      continue;
    }
    for(const u of [47.87,49.29])box(99.915,1.101,u,.451,2.121,1.351,u<49?ruby:marine);
    box(99.611,1.058,50.832,.52,2.171,.949,jade);
    panel('meeting',99.331,1.137,50.832,.444,1.871,-half);
  }
}
function greenMargin({add,eco,garden,panel}){
  const box=(...args)=>add('box',...args);
  box(74.339,-.479,31.584,1.771,2.088,13.617,steel);
  box(74.336,.538,31.584,1.751,.139,13.647,chalk);
  box(74.374,.671,31.584,1.451,.126,13.549,leather);
  box(74.366,-.361,50.371,1.721,1.781,2.937,jade);
  box(74.353,.493,50.374,1.747,.128,2.949,chalk);
  for(const [i,z] of [26.432,31.828,36.421,50.41].entries()){
    garden.plant(add,74.329,z,6.513+(i%2)*.586,i%2===0,'oak');
    const count=i===3?1:2;
    for(let k=-count;k<=count;k++){
      const v=z+k*.751;
      garden.crown(74.473,.941,v,.534,.419,k%2?'lime':'jade');
      garden.border(74.701,.863,v,.758,.682,5,k%2?0xaac755:0x418061,0);
    }
    // Brushed-steel caps, smooth timber slats and concealed lighting.
    box(74.746,.712,z,.841,.121,2.481,leather);
    if(!eco)for(let k=-1;k<=1;k++)box(74.892+k*.094,.78,z,.087,.042,2.392,gold);
    box(75.207,.414,z,.078,.073,2.131,lamp,0,true);
  }
  for(const [u,v,s] of [[74.672,28.621,1],[74.617,34.068,1],[74.719,49.294,1],
    [98.994,26.688,-1],[99.101,40.34,-1],[98.994,50.018,-1]]){
    const h=5.133;
    add('column',u,h*.5,v,.081,h,.081,graphite);
    add('column',u,.529,v,.142,1.101,.142,steel);
    add('coin',u,1.048,v,.161,.116,.161,chrome);
    const a=u+s*.638;
    box(a,h,v,1.476,.127,.391,steel);
    box(a+.373*s,h-.091,v,.652,.116,.371,chrome);
    box(a+.409*s,h-.178,v,.531,.133,.336,lamp,0,true);
    beam(add,[u,h-.983,v],[a+s*.291,h,v],.082,graphite);
    if(v<39){
      box(a-s*.141,3.575,v,.666,2.312,.078,marine);
      for(const d of sides)panel(v>31?'games':'red',a-s*.141,3.575,v+d*.05,.581,2.266,d>0?0:Math.PI);
      for(const y of [2.414,4.745])box(a-.149*s,y,v,1.016,.046,.128,chrome);
    }
  }
  // Mooring bolts and seaward edging frame the otherwise open horizon.
  box(87,-.511,52.784,25.852,.327,.321,jade);
  for(const d of sides)for(let i=0;i<3;i++){
    const u=87+d*(4.718+i*3.554);
    box(u,-.511,52.843,.536,1.946,.763,steel);
    box(u,.507,52.843,.563,.094,.774,chrome);
    box(u,.569,52.843,.361,.153,.369,blue,0,true);
    box(u,1.049,52.223,.282,.13,.461,graphite);
    box(u,-1.092,53.263,.421,1.81,.171,graphite);
    if(!eco)for(let j=0;j<4;j++)box(u,-.477-.328*j,53.369,.456,.062,.105,steel);
  }
}

export function clockStreet(options){
  gateSigns(options);
  checkIn(options);
  avenue(options);
  greenMargin(options);
}
