import { lamp,metal,crystal } from './StarRelief.js';
import { tank } from '../content/StarAquarium.js';

const sides=[-1,1];
const steel=0x456076,white=0xe6f1ee,ice=0x92fbff,blue=0x0472ad,teal=0x007789,
  navy=0x112f4f,alloy=0x91aaba,pearl=0xbdd4de,warm=0xffcf77,black=0x101f2a;

// Seven structural bays between the quay and the bleachers. The canopy
// hangs on a longer girder, with its final upright beyond the last seats.
export function seasideGallery(w,detail,panel,s){
  const u=tank.x+s*(s>0?15.786:16.445);
  const front=w.plane((z,y,h)=>[u+s*h,y,z]);
  const trim=detail.plane((z,y,h)=>[u+s*h,y,z]);
  const top=w.plane((z,d,y)=>[u+s*d,y,z]);
  const span=24.11/8,z0=26.195,middle=z0+4*span;
  front.panel(middle,1.989,0,24.126,4.031,steel,metal);
  front.panel(middle,.374,.018,24.146,.848,navy,metal);
  front.panel(middle,3.713,.025,24.147,.975,blue,metal);
  front.panel(middle,3.82,.043,24.153,.409,white,metal);
  front.panel(middle,4.12,.044,24.175,.084,ice,lamp);
  front.panel(middle,4.25,.04,24.181,.158,alloy,metal);
  top.panel(middle,-.14,4.335,24.246,.427,pearl,metal);
  for(let i=0;i<8;i++){
    const z=z0+(i+.5)*span,shape=[0,1,2,3,2,1,0,3][i];
    const y=2.024;
    front.plaque(z,y,.024,2.833,2.246,.046,navy,metal,.059);
    const poster=shape===1||shape===0;
    if(poster){
      const type=shape===1?'edition':'lagoon',h=shape===1?1.373:.459;
      front.frame(z,y,.093,2.716,h+.139,.047,pearl,metal);
      panel(type,u+s*.109,y,z,2.59,h,s*Math.PI/2);
      for(const d of sides){
        trim.panel(z,y+d*(.5*h+.171),.101,1.822,.052,ice,lamp);
        if(shape===0){
          trim.panel(z,y+d*.721,.109,2.588,.215,teal,metal);
          trim.panel(z,y+d*.813,.113,2.493,.031,pearl,metal);
        }
      }
    }else if(shape===2){
      // A ship's window reflected in a bolted steel collar.
      front.ring(z,y,.111,.987,.974,pearl,metal,.056);
      front.ring(z,y,.123,.943,.126,alloy,metal,.091);
      front.ring(z,y,.172,.832,.107,navy,metal,.063);
      front.ring(z,y,.231,.758,.051,ice,lamp);
      front.ring(z,y,.251,.721,.721,teal,10);
      if(!w.eco)for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        trim.cut(z+.891*Math.sin(a),y+.891*Math.cos(a),.204,.068,.068,.052,white,metal);
      }
    }else{
      // Louvered intakes for the plant room above the high waterline.
      front.panel(z,y,.082,2.673,1.982,black,metal);
      front.frame(z,y,.098,2.618,1.927,.091,alloy,metal);
      for(let j=0;j<9;j++){
        const v=y-.774+j*.193;
        trim.panel(z,v,.107,2.436,.154,steel,metal);
        trim.panel(z,v+.06,.117,2.436,.027,pearl,metal);
      }
      trim.panel(z,y,.126,.069,1.873,alloy,metal);
      for(const d of sides)trim.panel(z+d*.878,y-.955,.106,.477,.043,warm,lamp);
      front.panel(z,3.197,.141,1.784,.084,ice,lamp);
    }
    const a=4.603+.317*Math.cos((i+.5)*Math.PI*.25);
    for(const d of sides)trim.strip(z,4.328,z+1.376*d,a+.25,.001,.109,alloy,metal);
  }
  for(let i=0;i<=8;i++){
    const z=z0+i*span;
    front.plaque(z,2.148,.061,.24,4.307,.104,pearl,metal,.043);
    trim.panel(z,2.494,.171,.096,3.009,alloy,metal);
    trim.panel(z,.89,.169,.154,.272,ice,lamp);
    trim.panel(z,.113,.171,.132,.97,navy,metal);
  }
  // Returns close the maintenance bays against either end of the seats.
  for(const d of sides){
    const zz=middle+12.064*d;
    const plane=w.plane((a,b,c)=>[u+s*a,b,zz+d*c]);
    const cheek=w.plane((a,b,c)=>[u-s*(s>0?.31:.37)+s*c,b,a]);
    const edge=detail.plane((a,b,c)=>[u+s*a,b,zz+d*c]);
    const z=middle+d*11.229;
    cheek.panel(z,1.923,0,1.812,3.898,navy,metal);
    cheek.panel(z,.386,-.013,1.813,.26,steel,metal);
    plane.plaque(-.251,2.084,0,.694,4.216,.056,alloy,metal,.056);
    plane.panel(-.251,2.681,.06,.316,2.518,navy,metal);
    plane.panel(-.251,2.681,.072,.089,2.341,ice,lamp);
    edge.panel(-.251,.614,.069,.329,.451,blue,metal);
    edge.panel(-.251,.989,.069,.316,.065,white,lamp);
    plane.panel(-.12,4.226,.027,.419,.197,pearl,metal);
    if(d>0){
      const depth=s>0?3.04:3.58;
      top.panel(z,-.5*depth,.008,1.927,depth,steel,metal);
      plane.panel(-.5*depth,.138,.049,depth,.296,alloy,metal);
      plane.panel(-.5*depth,.238,.062,depth,.056,ice,lamp);
    }
  }
}

export function harbourWall(w,detail,panel){
  const {x}=tank;
  // Tidal stains on the dark foundation. The illuminated sign sits
  // just below the rail, above the waterline in all weather.
  const quay=w.plane((x,y,h)=>[x,y,52.85+h]);
  const trim=detail.plane((x,y,h)=>[x,y,52.85+h]);
  const cap=w.plane((x,z,y)=>[x,y,52.85+z]);
  quay.panel(x,-.746,.012,25.879,1.56,navy,11);
  quay.panel(x,-.021,.021,25.881,.231,alloy,metal);
  quay.panel(x,-.125,.037,25.881,.069,ice,lamp);
  cap.panel(x,-.312,.098,25.888,.752,pearl,metal);
  for(const d of [-1,0,1]){
    const u=x+d*7.676;
    const name=d<0?'duel':d>0?'marine':'entry';
    const width=d===0?6.207:5.203,height=d===0?.961:.695;
    quay.plaque(u,-.451,.025,width+.441,height+.254,.062,navy,metal,.078);
    quay.frame(u,-.451,.091,width+.182,height+.133,.046,alloy,metal);
    panel(name,u,-.451,52.971,width,height);
    for(const s of sides){
      trim.plaque(u+s*(.5*width+.428),-.585,.014,.305,1.378,.112,black,metal,.066);
      trim.panel(u+s*(.5*width+.428),-.282,.131,.17,.107,warm,lamp);
    }
  }
  for(const d of sides){
    for(let i=0;i<3;i++){
      const a=x+d*(11.22+.602*i);
      quay.plaque(a,-.569,.078,.348,1.516,.085,steel,metal,.047);
      trim.panel(a,-.556,.174,.198,.899,black,metal);
      trim.panel(a,-.208,.186,.157,.088,warm,lamp);
    }
    const wing=w.plane((z,y,h)=>[x+d*(12.893+h),y,z]);
    wing.panel(51.633,-.664,.019,2.517,1.584,navy,11);
    wing.panel(51.628,-.016,.031,2.524,.219,pearl,metal);
    wing.panel(51.629,-.137,.034,2.531,.067,ice,lamp);
  }
}
