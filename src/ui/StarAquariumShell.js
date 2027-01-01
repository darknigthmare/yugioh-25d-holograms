import { aquarium,aquariumGate,lagoon,tank } from '../content/StarAquarium.js';
import { lamp,metal,crystal } from './StarRelief.js';
import { edgePoint,tankSegments } from './StarAquariumPools.js';
import { harbourWall,seasideGallery } from './StarAquariumQuay.js';

const sides=[-1,1],tau=Math.PI*2;
const steel=0x456076,white=0xe6f1ee,ice=0x92fbff,blue=0x0472ad,teal=0x007789,
  navy=0x112f4f,alloy=0x91aaba,pearl=0xbdd4de,azure=0x039ad0,warm=0xffcf77;
const {x,z}=tank;

function coping(w,detail,pool){
  const n=tankSegments(pool,w.eco),h=pool.surface,b=pool.floor,small=pool===lagoon;
  for(let i=0;i<n;i++){
    const a=i*tau/n,c=(i+1)*tau/n;
    const at=(u,y,r)=>edgePoint(pool,u,y,r);
    const band=(m,lo,hi,r1,r2,tint,layer=metal)=>{
      m.face(at(a,lo,r1),at(c,lo,r1),at(c,hi,r2),at(a,hi,r2),tint,layer);
    };
    band(w,.002,b-.027,.142,.119,teal,9);
    band(w,b-.027,b+.071,.119,.047,pearl);
    band(w,b+.071,b+.071,.047,-.034,steel);
    band(w,h-.039,h+.02,.034,.049,alloy);
    band(w,h+.02,h+.043,.049,-.003,white);
    band(w,h+.043,h+.034,-.003,-.036,steel);
    band(detail,b-.064,b-.039,.141,.143,ice,lamp);
    band(detail,h-.023,h-.009,.048,.048,ice,lamp);
    if(i%(w.eco?4:8)!==2)continue;
    const pane=(r,s,t)=>edgePoint(pool,a+r/Math.max(pool.rx,pool.rz),s,t);
    const joint=(u,lo,hi,r,tint)=>{
      detail.face(pane(-u,lo,r),pane(u,lo,r),pane(u,hi,r),pane(-u,hi,r),tint,metal);
    };
    joint(.078,.008,b-.03,.146,steel);
    if(!w.eco)joint(.026,.038,b-.053,.15,white);
    if(small||i%(n/4)!==2)continue;
    // The central sightline is a single uninterrupted acrylic pane.
    if(Math.abs(Math.cos(a))>.92)continue;
    joint(.043,b+.054,h-.012,.007,alloy);
    joint(.029,b+.151,h-.131,.013,pearl);
  }
  if(!small){
    const landing=detail.eco?8:12;
    for(const s of sides)for(let k=0;k<landing;k++){
      const a=s*(.271+k*.118);
      const p=edgePoint(pool,a,.011,.484),q=edgePoint(pool,a+.057*s,.011,.484);
      const u=edgePoint(pool,a+.057*s,.011,.6),v=edgePoint(pool,a,.011,.6);
      detail.face(p,q,u,v,k%3?steel:ice,k%3?metal:lamp);
    }
  }
}

// Foundations join the city's shared instanced batches at creation. The
// above-water galleries and their materials can then come and go on demand.
export function aquaticFoundations(add){
  // The concrete slab and its mooring skirt reach the bay below -1.24 m.
  add('box',x,-.931,35.65,25.8,1.83,34.4,steel);
  add('box',aquariumGate.x,-.82,16.3,5.87,1.60,4.51,steel);
  for(const s of sides){
    const depth=s>0?2.978:3.63;
    add('box',x+s*(12.817+depth/2),-.947,38.145,depth,1.81,24.49,navy);
    const a=aquariumGate.x+s*2.761;
    add('box',a,.276,16.525,.179,.596,4.962,navy);
    add('box',a,.606,16.525,.199,.073,4.962,white);
    add('box',a,1.037,16.525,.109,.081,4.962,alloy);
    add('box',a,.982,16.525,.118,.032,4.962,ice,0,true);
    for(let i=0;i<4;i++)add('box',a,.55,14.148+i*1.584,.134,1.12,.148,steel);
    add('box',aquariumGate.x+s*2.929,2.054,18.62,.65,4.09,.859,steel);
  }
}

function platform(w,detail){
  const deck=w.plane((u,v,h)=>[u,h,v]);
  const top=detail.plane((u,v,h)=>[u,h,v]);
  deck.panel(x,35.65,.002,25.83,34.4,0xc3d0d5,6);
  deck.panel(aquariumGate.x,16.297,.002,5.88,4.306,0xc3d0d5,6);
  deck.ring(x,aquarium.z,.009,3.825,3.825,navy,7,0,w.eco?60:96);
  deck.ring(x,aquarium.z,.007,3.846,.053,alloy,metal,0,w.eco?60:96);
  for(const s of sides){
    const stop=x+s*11.932;
    const front=w.plane((u,y,h)=>[stop+s*h,y,u]);
    front.panel(23.01,.481,.003,8.739,1.083,steel,metal);
    front.panel(50.788,.411,.003,2.88,.889,steel,metal);
    for(const [a,b] of [[19.12,26.99],[49.966,52.13]]){
      const len=b-a,u=(a+b)*.5;
      for(const [y,h,color] of [[1.062,.083,white],[.921,.031,ice],[.21,.181,alloy]])
        front.panel(u,y,-.041,len,h,color,color===ice?lamp:metal);
      for(let i=0;i<=Math.ceil(len/1.76);i++){
        const z=a+len*i/Math.ceil(len/1.76);
        front.plaque(z,.532,-.057,.128,1.082,-.043,navy,metal,.02);
      }
    }
    // Yellow tactile strip and the two painted edges of the access ramp.
    top.panel(aquariumGate.x+s*2.274,16.449,.008,.072,4.54,white);
    top.panel(aquariumGate.x+s*2.12,16.449,.008,.169,4.54,blue);
    for(let i=0;i<(w.eco?24:48);i++)top.panel(aquariumGate.x+s*1.95,14.291+i*(w.eco?.194:.097),.012,.109,.054,warm);
  }
  const rail=w.plane();
  rail.panel(x,-.195,52.121,24.002,1.579,steel,metal);
  rail.panel(x,.571,52.121,24.01,.092,white,metal);
  rail.panel(x,.552,52.099,24.01,.043,ice,lamp);
  for(const y of [.742,1.061]){
    rail.panel(x,y,52.124,24.057,.065,y>1?white:alloy,metal);
    deck.panel(x,52.124,y+.033,24.057,.111,alloy,metal);
  }
  for(let i=-6;i<=6;i++){
    rail.plaque(x+i*1.988,.556,52.138,.144,1.14,-.132,navy,metal,.017);
    top.panel(x+i*1.988,52.077,1.128,.162,.169,pearl,metal);
  }
  for(const pool of [tank,lagoon])coping(w,detail,pool);
}

function portal(w,detail,panel){
  const u=aquariumGate.x;
  const front=w.plane((x,y,h)=>[x,y,18.79-h]);
  const trim=detail.plane((x,y,h)=>[x,y,18.79-h]);
  const floor=detail.plane((x,z,h)=>[x,h,z]);
  const back=w.plane((x,y,h)=>[x,y,19.073+h]);
  // This gateway is high enough for the walk camera when crossing the
  // overhead suspension span. The glass nursery opens onto its left.
  for(const d of sides){
    const at=u+d*2.929;
    const cheek=w.plane((z,y,h)=>[at+h,y,z]);
    front.plaque(at,2.035,.593,.747,4.08,.257,white,metal,.087);
    front.plaque(at,1.856,.853,.369,3.476,.043,navy,crystal,.03);
    front.panel(at,1.986,.914,.109,3.034,ice,lamp);
    front.plaque(at,.197,.766,.832,.387,.274,steel,metal,.045);
    trim.frame(at,.214,1.046,.721,.264,.021,alloy,metal);
    cheek.panel(18.572,1.974,-d*.378,.799,3.927,navy,crystal);
    cheek.panel(18.599,1.984,-d*.389,.49,3.454,alloy,metal);
    for(let i=0;i<3;i++)cheek.panel(18.478+i*.154,2.079,-d*.394,.069,2.851,steel,metal);
    back.plaque(at,1.794,-.23,.751,3.592,.156,pearl,metal,.06);
    back.panel(at,1.927,-.069,.34,3.034,navy,crystal);
    back.panel(at,1.927,-.061,.118,2.743,ice,lamp);
  }
  front.plaque(u,4.367,.451,7.551,1.76,.631,navy,metal,.197);
  front.frame(u,4.356,1.091,7.218,1.436,.056,ice,lamp);
  front.frame(u,4.356,1.098,6.99,1.266,.034,alloy,metal);
  panel('entry',u,4.365,17.684,6.882,1.166,Math.PI);
  back.plaque(u,4.311,-.33,7.536,1.61,.378,blue,metal,.14);
  back.frame(u,4.321,.061,7.318,1.396,.061,pearl,metal);
  panel('return',u,4.344,19.145,6.798,1.188);
  floor.panel(u,18.531,3.508,6.498,1.65,steel,metal);
  for(const d of sides)floor.panel(u,18.457+d*.319,3.493,5.25,.093,ice,lamp);
  const roof=w.plane((x,z,h)=>[x,h,z]);
  const at=(i,t,dh=0)=>{
    const a=i/16-.5;
    return [u+a*8.331,5.471+.272*Math.cos(4*a)+.192*t+.112*a+dh,18.742+t*1.638];
  };
  for(let i=0;i<16;i++){
    for(const d of sides){
      const lift=d>0?.161:0;
      w.face(at(i,-1,lift),at(i+1,-1,lift),at(i+1,1,lift),at(i,1,lift),d>0?blue:pearl,8);
      w.face(at(i,d),at(i+1,d),at(i+1,d,.173),at(i,d,.173),white,metal);
    }
    trim.face(at(i,-1,.026),at(i+1,-1,.026),at(i+1,-1,.057),at(i,-1,.057),ice,lamp);
    if(i%2===0)trim.face(at(i,-1,-.03),at(i,-1,.001),at(i,1),at(i,1,-.03),alloy,metal);
  }
  for(const d of sides){
    const i=d<0?0:16;
    w.face(at(i,-1),at(i,1),at(i,1,.161),at(i,-1,.161),alloy,metal);
  }
  roof.panel(u,18.585,5.133,6.988,1.581,alloy,metal);
  front.panel(u,5.234,.169,6.394,.557,blue,metal);
  back.panel(u,5.265,-.455,6.394,.845,navy,metal);
}

function nursery(w,detail,panel){
  // The sheltered side of the ticket office contains the nursery and
  // an exhibit of three actual cards from the visiting player's Deck.
  const front=w.plane(),trim=detail.plane(),above=detail.plane((x,z,y)=>[x,y,z]);
  const q=lagoon.x;
  front.plaque(q,2.104,19.462,6.08,1.139,.148,steel,metal,.079);
  front.plaque(q,2.194,19.598,5.939,.983,.071,navy,crystal,.047);
  trim.frame(q,2.194,19.672,5.807,.91,.039,ice,lamp);
  panel('lagoon',q,2.184,19.686,5.683,.844);
  for(const s of sides){
    const u=q+2.937*s;
    front.plaque(u,1.396,19.448,.226,2.802,.191,steel,metal,.043);
    trim.panel(u,1.396,19.657,.086,2.657,ice,lamp);
    front.plaque(u,2.86,19.448,.411,.421,.261,navy,metal,.107);
    front.panel(u,2.86,19.721,.173,.166,white,lamp);
  }
  const wall=w.plane((z,y,h)=>[-81.043-h,y,z]);
  const edge=detail.plane((z,y,h)=>[-81.043-h,y,z]);
  wall.plaque(21.333,1.871,-.026,4.981,3.546,.091,navy,metal,.043);
  for(let i=0;i<3;i++){
    const z=19.783+1.528*i;
    wall.plaque(z,1.541,.046,1.416,2.112,.089,white,metal,.041);
    edge.frame(z,1.541,.15,1.349,2.041,.039,i===1?warm:ice,lamp);
    panel(['first','terrain','second'][i],-81.221,1.541,z,1.271,1.904,-Math.PI/2);
    wall.panel(z,.317,.046,1.326,.054,ice,lamp);
    wall.panel(z,2.711,.049,1.326,.056,ice,lamp);
  }
  panel('flag',-81.224,3.115,21.313,1.496,.653,-Math.PI/2);
  // The inside gallery is supported by a line of beams above the tank.
  // The other side is flush with the railing outside the public floor.
  const ledge=w.plane((z,y,h)=>[-98.878+h,y,z]);
  const post=detail.plane((z,y,h)=>[-98.878+h,y,z]);
  for(const z of [21.937,24.626]){
    ledge.plaque(z,1.789,-.18,.419,3.603,.245,white,metal,.056);
    post.plaque(z,1.847,.064,.209,3.283,.048,navy,metal,.032);
    post.panel(z,1.856,.113,.063,3.181,ice,lamp);
    const beam=w.plane((x,y,h)=>[x,y,z+h]);
    beam.strip(-98.862,2.647,-97.46,3.426,0,.148,steel,metal);
    beam.panel(-98.171,3.399,0,1.58,.214,alloy,metal);
  }
  ledge.plaque(23.271,1.756,-.207,2.407,2.963,.246,navy,metal,.068);
  post.frame(23.271,1.756,.047,2.249,2.822,.059,ice,lamp);
  panel('info',-98.793,1.756,23.271,2.043,2.574,Math.PI/2);
  ledge.panel(20.746,1.86,-.177,1.943,1.479,navy,metal);
  panel('map',-99.037,1.86,20.746,1.829,1.223,Math.PI/2);
  above.panel(-98.937,20.746,2.617,.183,2.058,alloy,metal);
  // The next qualifying match is advertised above, not on the water.
  front.plaque(-78.06,5.325,24.833,4.824,2.774,.166,navy,metal,.136);
  trim.frame(-78.06,5.325,25.011,4.563,2.511,.058,ice,lamp);
  panel('edition',-78.06,5.325,25.016,4.387,2.254);
  for(const d of sides){
    const u=-78.08+d*1.122;
    front.plaque(u,1.817,24.816,1.946,2.889,.123,steel,metal,.089);
    trim.frame(u,1.817,24.948,1.761,2.713,.036,pearl,metal);
    panel(d<0?'arena':'info',u,1.817,24.969,1.632,2.583);
  }
  const pane=detail.plane((u,y,h)=>[u,y,24.821+h]);
  pane.panel(-78.13,3.654,.123,5.116,.074,ice,lamp);
  pane.panel(-78.13,3.501,.117,5.172,.22,alloy,metal);
}
// A continuous cantilevered shade with a steel truss every second bay.
// Its two rolled edges lift towards the centre of the arena.
function roof(w,detail,s,panel){
  const n=w.eco?16:32,rows=w.eco?3:6;
  function point(i,j,lift=0){
    const t=i/n-.5,a=j/rows;
    const wave=Math.cos(t*2*Math.PI),flare=.7-.548*wave;
    return [
      x+s*(8.75+a*7.71+.97*t*t+.302*wave*a),
      7.26+flare-.63*a+.321*Math.sin(a*Math.PI)+.51*wave*(1-a)+lift,
      38.25+t*(24.82-a*.71)
    ];
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<rows;j++){
      w.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),i%4<2?white:pearl,8);
      if(i*8%n===0){
        const edge=(u,h)=>point(i,u,h);
        detail.face(edge(j,-.185),edge(j+1,-.185),edge(j+1,.132),edge(j,.132),steel,metal);
        const a=edge(j,-.163),b=edge(j+1,-.163);
        detail.face(a,b,[b[0],b[1],b[2]+.122],[a[0],a[1],a[2]+.122],alloy,metal);
      }
    }
    for(const j of [0,rows]){
      const edge=(u,h)=>point(u,j,h);
      w.face(edge(i,-.293),edge(i+1,-.293),edge(i+1,.114),edge(i,.114),navy,metal);
      w.face(edge(i,.114),edge(i+1,.114),edge(i+1,.202),edge(i,.202),white,metal);
      const ribbon=(u,h)=>{const a=edge(u,h);a[0]-=s*.025;return a;};
      detail.face(ribbon(i,-.151),ribbon(i+1,-.151),ribbon(i+1,-.076),ribbon(i,-.076),ice,lamp);
    }
  }
  for(let i=0;i<=n;i+=n/8){
    const top=point(i,rows);
    const screen=w.plane((u,y,z)=>[x+s*u,y,z]);
    const y=top[1],z=top[2]-(i===n?.14:0);
    const far=s>0?15.606:16.264;
    screen.plaque(far,y*.49,z,.344,y,.19,pearl,metal,.044);
    screen.strip(far,y-2.23,11.148,y+.07,z+.075,.221,alloy,metal);
    screen.strip(far-.76,y-1.946,13.028,y-.068,z+.125,.084,steel,metal);
    const bar=detail.plane((a,b,c)=>[x+s*(far-.161+c),b,a]);
    bar.plaque(z,y*.511,0,.291,y*.986,-.137,steel,metal,.032);
    bar.panel(z,y*.59,-.14,.087,y*.61,ice,lamp);
  }
  // Wayfinding marks suspended near the front rail.
  for(const [i,t] of [31.91,44.73].entries()){
    const u=x+s*10.416;
    const sign=w.plane((z,y,h)=>[u+s*h,y,z]);
    sign.plaque(t,6.642,.195,6.846,1.128,-.209,navy,crystal,.141);
    sign.frame(t,6.642,-.023,6.590,.934,.049,white,metal);
    panel(i?'duel':'marine',u-s*.041,6.647,t,6.359,.808,-s*Math.PI/2);
    for(const p of sides){
      sign.panel(t+2.333*p,7.581,.168,.1,1.269,steel,metal);
      const light=w.plane((z,y,h)=>[u+s*.61+s*h,y,z]);
      light.panel(t+p*4.173,7.096,0,1.108,.118,alloy,metal);
      light.panel(t+p*4.173,7.628,.024,.138,1.061,navy,metal);
      for(let j=0;j<3;j++){
        const a=t+p*(3.816+j*.357);
        light.plaque(a,6.865,.093,.303,.453,-.164,navy,metal,.024);
        light.panel(a,6.865,-.079,.221,.376,j%2?white:ice,lamp);
      }
    }
  }
}

function stands(w,detail,panel){
  const seats=[],shirts=[0x186999,0x985446,0x327e7f,0xddaf71,0xccddd6,0x706389];
  const n=20;
  for(const s of sides){
    // The back of the east seats shares a seawall with the gardens
    // of the astrolabe. Keep its maintenance aisle outside the planters.
    const at=(z,y,d)=>[x+s*(11.927+d*(s>0?.821:1)),y,z];
    const front=w.plane(at);
    const rail=detail.plane(at);
    const deck=w.plane((z,d,y)=>at(z,y,d));
    const top=detail.plane((z,d,y)=>at(z,y,d));
    const back=4.348;
    const seatStart=27.46,len=22.11,centre=seatStart+len*.5;
    const angles=[-.089,-.141,.053,.141];
    for(let i=0;i<4;i++){
      const d=.06+i*1.065,y=1.173+i*.641;
      front.panel(centre,y-.321,d,len,.645,i%2?0x7991a7:steel,metal);
      deck.panel(centre,d+.533,y,len,1.066,0x91a6b0);
      front.panel(centre,y-.014,d-.039,len,.118,pearl,metal);
      front.panel(centre,y-.111,d-.046,len,.059,navy,metal);
      const aisle=centre-.026;
      for(let j=0;j<3;j++){
        const u=.491+j*.315;
        const h=y-.638+j*.21;
        deck.panel(aisle,d-.346+u,h,1.806,.321,alloy,metal);
        front.panel(aisle,h-.129,d-.5+u,1.805,.246,steel,metal);
        top.panel(aisle,d-.479+u,h+.009,1.807,.051,warm,lamp);
      }
      for(let k=0;k<n;k++){
        if(k===9||k===10)continue;
        const z=seatStart+1.105*(k+.5),seat=d+.68;
        const j=23*i+11*k+s*3;
        const paint=(j+i)%7===0?white:(j+i)%3===0?azure:s<0?blue:teal;
        const block=at(z,0,seat);
        const style=j%7===0?2:Math.abs(j%2);
        // Seat and back are folded shells with a gap under the cushion.
        deck.panel(z,seat,y+.182,.759,.47,paint,metal);
        front.panel(z,y+.128,seat-.227,.759,.116,paint,metal);
        const foot=at(z-.38,y+.18,seat+.201);
        const head=at(z+.38,y+.603,seat+.272);
        front.face(foot,at(z+.38,y+.18,seat+.201),head,at(z-.38,y+.603,seat+.272),paint,metal);
        if(!w.eco){
          top.panel(z,seat+.272,y+.603,.761,.063,alloy,metal);
          rail.panel(z,y+.093,seat,.199,.197,navy,metal);
          rail.panel(z,y+.498,seat+.248,.246,.076,pearl,metal);
        }
        if(w.eco?(j+91)%5!==0:(j+91)%7>=4)continue;
        seats.push({x:block[0]-s*.079,y:y+.188,z,angle:-Math.PI*s/2+angles[Math.abs(j%4)],
          size:.976+.11*Math.sin(j),shirt:shirts[Math.abs(j%shirts.length)],style});
      }
    }
    front.panel(centre,.269,.012,len,.593,steel,metal);
    for(const side of sides){
      const zz=centre+side*len*.5;
      const end=w.plane((d,y,r)=>at(zz+r*side,y,d));
      for(let i=0;i<4;i++)end.panel(.591+i*1.065,.581+i*.32,0,1.066,1.171+i*.643,
        i%2?navy:blue,crystal);
      end.strip(.178,1.926,back,4.427,0,.087,alloy,metal);
      for(const h of [.178,2.117,back])end.panel(h,1.251+.606*h,.036,.106,1.362,alloy,metal);
      end.plaque(2.346,.598,.018,2.92,.641,.051,white,metal,.061);
      panel(side>0?'access':'gate',at(zz,0,2.346)[0],.598,zz+side*.093,s>0?2.235:2.749,.534,side>0?0:Math.PI);
    }
    // A solid parapet hides the foundations from the players below.
    front.panel(centre,.481,-.042,len,.954,navy,metal);
    front.panel(centre,.156,-.091,len,.308,alloy,metal);
    front.panel(centre,.915,-.088,len,.114,white,metal);
    front.panel(centre,.343,-.092,len,.047,ice,lamp);
    deck.panel(centre,-.014,.983,len,.255,pearl,metal);
    for(let i=0;i<6;i++){
      const z=centre+(i-2.5)*3.571;
      front.plaque(z,.617,-.079,3.319,.486,-.069,steel,metal,.043);
      panel(i%2?'duel':'marine',x+s*11.769,.617,z,3.101,.385,-s*Math.PI/2);
      rail.panel(z+1.743,.583,-.085,.102,.592,alloy,metal);
    }
    front.panel(centre,2.148,back,len,4.292,navy,metal);
    front.panel(centre,3.994,back-.042,len,.146,teal,metal);
    front.panel(centre,4.294,back-.042,len,.257,white,metal);
    for(let j=0;j<12;j++){
      rail.panel(centre+(j-5.5)*1.779,3.956,back-.091,.107,.959,pearl,metal);
    }
    roof(w,detail,s,panel);
    seasideGallery(w,detail,panel,s);
  }
  return seats;
}
// The visiting team sits in a second gallery above the nursery. The
// spring points hug the two end walls, leaving a clear promenade below.
function balcony(w,detail,panel,seats){
  const front=w.plane(),trim=detail.plane(),top=detail.plane((x,z,y)=>[x,y,z]);
  const deck=w.plane((x,z,y)=>[x,y,z]);
  const width=16.803,x=-89.542,z=24.542;
  deck.panel(x,z-1.024,3.407,width,2.38,navy,metal);
  front.panel(x,3.886,z-2.117,width,1.043,steel,metal);
  front.panel(x,3.417,z-2.234,width,.092,white,metal);
  front.panel(x,3.728,z-2.143,width,.446,navy,crystal);
  panel('marine',x,3.722,z-2.167,5.16,.362,Math.PI);
  for(let i=0;i<8;i++){
    const u=x+(i-3.5)*2.036;
    top.panel(u,z-1.1,3.384,.078,2.13,alloy,metal);
    top.panel(u,z-1.174,3.364,.152,.991,ice,lamp);
    trim.panel(u,3.728,z-2.167,.077,.456,pearl,metal);
  }
  front.panel(x,3.726,z+.166,width,.64,white,metal);
  front.panel(x,3.784,z+.186,width,.457,blue,metal);
  front.panel(x,3.581,z+.199,width,.057,ice,lamp);
  for(const d of sides){
    const lower=x+d*8.116;
    const edge=w.plane((z,y,h)=>[lower+h,y,z]);
    front.panel(lower,5.121,z+.149,.55,2.718,pearl,metal);
    front.panel(lower,5.342,z+.158,.219,2.102,teal,metal);
    edge.panel(z-1.313,4.783,d*.274,2.916,2.735,alloy,metal);
    const u=x+d*6.842;
    trim.panel(u,3.82,z+.207,2.23,.235,navy,metal);
    panel('gate',u,3.826,z+.221,1.919,.213);
    top.panel(u,z-.079,3.396,2.329,.082,ice,lamp);
    const sign=x+d*2.831;
    panel('marine',sign,3.834,z+.214,5.376,.318);
    top.panel(sign,z-.079,3.396,5.376,.082,white,lamp);
  }
  for(let i=0;i<2;i++){
    const y=4.066+i*.586,d=z-.994*i;
    front.panel(x,y-.273,d,width,.546,steel,metal);
    deck.panel(x,d-.5,y,width,1.01,alloy,metal);
    for(let j=0;j<16;j++){
      if(j===4||j===11)continue;
      const u=x+(j-7.5)*.958;
      const colour=j%6===0?white:j%3===0?azure:navy;
      deck.panel(u,d-.622,y+.17,.729,.492,colour,metal);
      front.panel(u,y+.098,d-.378,.729,.144,colour,metal);
      front.panel(u,y+.338,d-.856,.729,.393,colour,metal);
      if(w.eco?(j+2*i)%3===1:(j+i)%5===0)continue;
      const style=j%7===0?2:(i+j)%2;
      seats.push({x:u,y:y+.182,z:d-.521,angle:(8-j)*.023+.11*Math.sin(4*j+i),
        size:.978+.109*Math.sin(j+12*i),shirt:[0xd6ac42,0x498caa,0xe57842,0x484781,0x944c49][(j+4*i)%5],style});
    }
  }
  front.panel(x,5.131,z-2.111,width,2.169,navy,crystal);
  for(const d of sides){
    front.panel(x+d*4.137,5.629,z-2.049,8.231,.107,ice,lamp);
    for(let j=0;j<10;j++){
      const u=x+d*(.41+j*.817);
      trim.panel(u,5.334,z-2.083,.114,1.817,alloy,metal);
      trim.panel(u,5.86,z-2.023,.814,.049,j%2?steel:blue,metal);
    }
  }
  for(let i=-1;i<=1;i++)front.panel(x+6.877*i,5.749,z-2.108,.239,1.417,alloy,metal);
  const a=(i,j,dy)=>[
    x+(i/16-.5)*(17.174+.073*j),
    6.408+.103*j+.237*Math.cos((i/16-.5)*Math.PI)+dy,
    z-2.421+1.178*j
  ];
  for(let i=0;i<16;i++){
    w.face(a(i,0,0),a(i+1,0,0),a(i+1,3,0),a(i,3,0),white,8);
    w.face(a(i,3,-.331),a(i+1,3,-.331),a(i+1,3,.064),a(i,3,.064),navy,metal);
    w.face(a(i,3,.064),a(i+1,3,.064),a(i+1,3,.192),a(i,3,.192),pearl,metal);
    trim.face(a(i,3.017,-.176),a(i+1,3.017,-.176),a(i+1,3.017,-.111),a(i,3.017,-.111),ice,lamp);
    if(i%2===0)w.face(a(i,0,-.197),a(i,3,-.197),a(i,3,.117),a(i,0,.117),alloy,metal);
  }
}

export function aquaticWorks(main,finish,panel){
  const w={...main.plane(),plane:main.plane},detail={...finish.plane(),plane:finish.plane};
  platform(w,detail);
  harbourWall(w,detail,panel);
  portal(w,detail,panel);
  nursery(w,detail,panel);
  const seats=stands(w,detail,panel);
  balcony(w,detail,panel,seats);
  return seats;
}
