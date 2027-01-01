import * as T from 'three';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';
import { facets } from './StarPavilions.js';
import { railLine } from './StarRailService.js';

const gold=0xffc15e,ivory=0xffe6aa,blue=0x143457,copper=0xc16b34,mint=0x64ffbc;
const teal=0x1e7376,steel=0x536e89,brass=0xc19457,dark=0x0e2035,starLight=0xfff1c7;
const tau=Math.PI*2,sides=[-1,1];
const silk=3,veins=4,firefly=6,ring=7;
const pair=(r,a)=>[r*Math.sin(a),r*Math.cos(a)];

// Raised foil lettering. Each stroke uses a 4 × 6 grid, so small type
// and the five codes remain legible on either texture budget.
const strokes={
  '0':'00 40 46 06 00','1':'14 26 20','2':'06 46 43 03 00 40',
  '3':'06 46 40 00/03 43','4':'06 03 43/40 46','5':'46 06 03 43 40 00',
  A:'00 04 26 44 40/02 42',D:'00 06 26 45 41 20 00',E:'40 00 06 46/03 33',
  L:'06 00 40',M:'00 06 23 46 40',N:'00 06 40 46',O:'10 01 05 16 36 45 41 30 10',
  P:'00 06 46 43 03',R:'00 06 46 43 03/13 40',S:'46 06 03 43 40 00',T:'06 46/26 20'
};
function emboss(f,word,x,y,z,height,tint){
  const u=height/6;
  for(const [i,letter] of [...word].entries()){
    if(letter===' ')continue;
    const left=x+((i-(word.length-1)*.5)*6.92-2)*u;
    for(const stroke of strokes[letter].split('/')){
      let a;
      for(const row of stroke.split(' ')){
        const b=[left+row[0]*u,y+(row[1]-3)*u];
        if(a)f.strip(...a,...b,z,1.173*u,tint,0);
        a=b;
      }
    }
  }
}

function stripMap(f){
  const stops=[0xac3836,0xc17a14,0x236aad,0x138484,0x418252];
  f.panel(0,0,.082,1.868,.811,blue);
  f.frame(0,0,.084,1.811,.763,.019,brass,metal);
  f.ring(-.678,.243,.087,.09,.014,ivory,metal,0,14);
  f.star(-.678,.243,.088,.067,.017,gold,lamp);
  emboss(f,'PORT DES LANTERNES',.08,.242,.089,.061,ivory);
  f.panel(0,.045,.089,1.427,.041,ivory);
  for(let i=0;i<railLine.length;i++){
    const x=(i-2)*.34;
    f.ring(x,.045,.094,.102,.102,stops[i],0,0,14);
    f.ring(x,.045,.096,.102,.018,i?ivory:gold,metal,.004,14);
    emboss(f,'M0'+(i+1),x,-.179,.093,.083,i?ivory:gold);
    if(!i)f.star(x,.045,.108,.068,.018,gold,lamp);
    else f.cut(x,.045,.106,.066,.081,.013,ivory,lamp);
  }
  f.panel(0,-.283,.09,1.586,.016,brass);
}

function ticket(work){
  const f=work.plane();
  f.plaque(0,0,-.071,2.117,1.065,.142,copper,metal,.058);
  f.plaque(0,0,.071,2.117,1.065,-.142,copper,metal,.058);
  for(const s of sides){
    const c=work.plane((x,y,d)=>[x*s,y,d*s]);
    c.panel(0,0,.077,2.019,.971,ivory,silk);
    c.frame(0,0,.08,1.975,.92,.026,blue);
    if(s<0){
      stripMap(c);
      continue;
    }
    c.panel(-.211,.023,.083,1.432,.724,blue);
    c.frame(-.211,.023,.086,1.39,.69,.018,brass,metal);
    c.panel(.762,.002,.083,.349,.817,0x96402d);
    for(let i=0;i<10;i++)c.panel(.551,-.358+.081*i,.091,.022,.046,blue);
    // The departure time on the night ticket is a row of ten stars.
    c.panel(-.207,.235,.09,1.288,.187,dark);
    for(let i=0;i<10;i++)c.star(-.768+.123*i,.23,.1,.047,.012,i%2?ivory:gold,lamp);
    c.ring(.771,.183,.09,.13,.021,ivory,metal,.012,c.eco?12:24);
    c.star(.771,.183,.112,.094,.032,ivory,lamp);
    for(let j=0;j<3;j++)c.panel(.761,-.073-.043*j,.091,.203-(j%2)*.046,.027,ivory);
    for(let j=0;j<11;j++)c.panel(.637+j*.025,-.285,.094,j%2?.007:.018,.143,starLight);
    // A silhouette of the aerial line, cut out of the foil panel.
    c.strip(-.79,-.177,.39,-.177,.097,.022,ivory);
    c.strip(-.704,-.199,-.764,-.274,.099,.057,brass,metal);
    c.strip(.164,-.199,.204,-.274,.099,.057,brass,metal);
    c.plaque(-.247,-.038,.106,1.122,.202,.036,ivory,metal,.045);
    c.panel(-.248,-.081,.146,1.021,.021,copper);
    for(let j=0;j<9;j++)c.panel(-.694+j*.114,-.004,.148,.077,.07,blue);
    for(const d of sides)c.cut(-.24+d*.49,-.103,.144,.059,.059,.014,gold,lamp);
  }
}

function medal(work){
  const f=work.plane(),n=f.eco?32:60;
  const edge=(a,r,h)=>[...pair(r,a),h];
  for(let j=0;j<n;j++){
    const a=j*tau/n,b=(j+1)*tau/n;
    f.face(edge(a,.83,-.077),edge(b,.83,-.077),edge(b,.83,.077),edge(a,.83,.077),j%2?brass:copper,metal);
  }
  for(const s of sides){
    const c=work.plane((x,y,d)=>[s*x,y,d*s]);
    c.ring(0,0,.076,.835,.835,copper,metal,0,n);
    c.ring(0,0,.076,.835,.042,brass,metal,.047,n);
    c.ring(0,0,.123,.793,.048,gold,metal,-.035,n);
    c.ring(0,0,.09,.745,.744,blue,silk,.004,n);
    c.ring(0,0,.103,.637,.025,ivory,metal,.01,n);
    c.ring(0,0,.11,.612,.091,teal,metal,-.014,n);
    for(let j=0;j<32;j++){
      const a=j*tau/32,d=j%4===0;
      c.strip(...pair(.734,a),...pair(d?.645:.69,a),.107,d?.036:.024,gold,metal);
      if(d)c.cut(...pair(.679,a),.123,.086,.084,.032,ivory,metal);
    }
    // The clue names the station on the back of the stamped medal.
    if(s<0){
      c.star(0,.379,.135,.117,.052,copper,metal);
      c.star(0,.379,.166,.089,.046,gold,lamp);
      c.plaque(0,.124,.101,.569,.218,.048,copper,metal,.028);
      c.panel(0,.124,.152,.461,.141,dark);
      emboss(c,'M01',0,.124,.156,.096,starLight);
      emboss(c,'PORT DES',0,-.078,.155,.091,ivory);
      emboss(c,'LANTERNES',0,-.223,.155,.091,ivory);
      c.strip(-.267,-.339,.267,-.339,.157,.029,brass,metal);
      c.cut(0,-.407,.163,.089,.079,.047,gold,lamp);
    }else{
      c.star(0,0,.149,.551,.184,copper,metal);
      c.star(0,0,.222,.454,.146,gold,metal);
      c.star(0,0,.278,.303,.112,0xa84b2a,metal);
      c.star(0,0,.35,.152,.073,ivory,lamp);
    }
  }
}

function herbarium(work){
  const f=work.plane();
  f.ring(0,0,-.031,.936,.034,brass,metal,.082);
  f.ring(0,0,.05,.902,.024,gold,metal,0);
  for(let j=0;j<10;j++){
    const a=tau*j/10;
    f.cut(...pair(.909,a),.055,.084,.084,.044,ivory,lamp);
  }
  const main=(h,d)=>[.16*Math.sin(2.84*h),h,d];
  for(let i=0;i<9;i++){
    const p=main(-.906+i*.194,.032),q=main(-.906+(i+1)*.194,.024);
    f.strip(p[0],p[1],q[0],q[1],.031,.057-i*.004,gold,metal);
  }
  // Fold each pair of leaf surfaces over the midrib. Smaller ribs
  // follow the upper curve and catch a green edge light at night.
  for(let i=0;i<8;i++){
    const s=i%2===0?1:-1,y=-.684+i*.177;
    const h=.231+.071*Math.sin(i),len=.374+.326*Math.sin(i*.437);
    const [x0]=main(y,0);
    const m=i%2?0x41b574:0x84ba42,hi=i%2?0x73dd90:0xb6ed73;
    const leaf=(t,b)=>{
      const w=Math.sin(t*Math.PI)*.293*b;
      return [x0+s*(t*len-w*h*.72),y+h*(t*.537+t*t*.812+w*1.711),
        .029+.135*Math.sin(t*2.7)-Math.abs(w)*.36];
    };
    for(let j=0;j<6;j++){
      const a=j/6,b=(j+1)/6,u=leaf(a,0),v=leaf(b,0);
      for(const d of sides){
        const c=leaf(b,d),p=leaf(a,d);
        if(!j)f.face(u,v,c,null,d>0?hi:m,veins);
        else if(j===5)f.face(p,u,v,null,d>0?hi:m,veins);
        else f.face(u,v,c,p,d>0?hi:m,veins);
        if(j&&j<5&&!f.eco){
          const q=leaf((j+1.12)/6,.88*d);
          f.face([u[0],u[1]-.01,u[2]+.025],[u[0],u[1]+.01,u[2]+.025],
            [q[0],q[1],q[2]+.031],null,mint,lamp);
        }
      }
      f.face([u[0],u[1]-.012,u[2]+.016],[v[0],v[1]-.006,v[2]+.016],
        [v[0],v[1]+.006,v[2]+.016],[u[0],u[1]+.012,u[2]+.016],ivory,lamp);
    }
  }
  f.star(.108,.736,.126,.184,.076,gold,metal);
  f.star(.108,.736,.184,.112,.086,ivory,lamp);
  const back=work.plane((x,y,d)=>[-x,y,-d]);
  // The six luminous ribs share the colour sequence of the prism.
  for(let i=0;i<6;i++){
    const a=1.852+.499*i;
    back.cut(...pair(.908,a),.077,.126,.127,.057,facets[i],lamp);
    back.strip(...pair(.84,a),...pair(.751,a),.054,.031,ivory,metal);
  }
  back.plaque(0,-.67,.035,.651,.209,.061,brass,metal,.018);
  back.panel(0,-.67,.099,.585,.143,teal);
  emboss(back,'M05',0,-.67,.107,.105,ivory);
}

function prisms(work){
  const f=work.plane();
  for(let i=0;i<6;i++){
    const a=i*tau/6,p=Math.sin(a),q=Math.cos(a);
    const gem=f;
    const levels=[];
    for(const [h,r,s] of [[-.786,0,.321],[-.275,.211,.413],[.26,.196,.396],[.67,.086,.341],[.823,0,.309]])
      levels.push([h+.132*Math.sin(2*a),s*p,s*q,r,r,facets[i],crystal]);
    profile(gem,levels,6);
    f.cut(p*.47,.019,q*.47,.19,.199,.154,ivory,metal);
  }
  profile(f,[[-1.147,0,0,0,0],[-.514,0,0,.179,.179,0x31cbb2,crystal],
    [.581,0,0,.214,.214,0x85e2ff,crystal],[1.107,0,0,0,0,0xf4fffa,crystal]],7);
  for(const s of sides){
    const band=work.plane((u,v,d)=>[u,.206*s+.366*s*v+d,v]);
    band.ring(0,0,0,.698,.039,gold,ring,.035);
    band.ring(0,0,.035,.657,.041,ivory,ring,-.047);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      band.cut(...pair(.684,a),.044,.092,.146,.051,facets[i],ring);
    }
  }
}

function beacon(work){
  const f=work.plane();
  for(const s of sides){
    f.star(0,0,0,.779,.193*s,gold,metal);
    f.star(0,0,.184*s,.575,.136*s,ivory,lamp);
    f.star(0,0,.298*s,.284,.071*s,teal,crystal);
    f.ring(0,0,.017*s,.977,.057,brass,metal,-.032*s);
    f.ring(0,0,.031*s,.941,.028,ivory,lamp,.031*s);
    for(let j=0;j<10;j++)f.star(...pair(.944,j*tau/10),.063*s,.094,.047*s,gold,lamp);
  }
}
const vertex=`
  uniform float seconds,night,found;
  attribute vec4 color;
  varying vec3 dye;
  varying vec3 local;
  flat varying float layer;
  void main(){
    vec3 p=position,n=normal;
    layer=color.w;
    if(layer==6.){
      p.x+=.144*sin(seconds*1.873+17.*position.y);
      p.y+=.171*sin(seconds*1.173+3.74*position.z);
      p.z+=.193*cos(seconds+3.357*position.x);
    }else if(layer==7.){
      float a=seconds*.87;
      mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
      p.xz=spin*p.xz;
      n.xz=spin*n.xz;
    }
    local=position;
    vec4 world=modelMatrix*vec4(p,1.);
    vec3 eye=normalize(cameraPosition-world.xyz);
    vec3 N=normalize(mat3(modelMatrix)*n);
    N=faceforward(N,-eye,N);
    vec3 R=reflect(-eye,N);
    float edge=1.-abs(dot(eye,N));
    float high=smoothstep(-.116,.67,R.y);
    float glint=pow(max(0.,dot(R,normalize(vec3(.48,.81,-.83)))),19.);
    dye=color.rgb/255.;
    if(layer==6.||layer==5.){
      float pulse=.68+.32*cos(seconds*1.88+p.x*4.);
      dye+=pulse*(.19+.23*night-.15*found);
    }else if(layer==1.||layer==7.){
      float sheen=cos(11.*R.y+7.82*R.x);
      dye*=.793+.31*high+.21*sheen;
      dye+=.319*edge+.41*glint+.105*exp(-abs(R.y-.165)*21.);
    }else if(layer==2.){
      float shine=cos(9.767*R.y+3.41*R.x+2.18*R.z);
      dye*=.686+.43*shine+.251*high;
      dye+=.225*abs(N.y)+.41*edge+.684*glint;
    }else if(layer==4.){
      dye*=.824+.248*N.y;
      dye+=vec3(.11,.38,.153)*edge+.154*high;
    }
    dye*=mix(vec3(1.),vec3(.92,.956,1.),night);
    gl_Position=projectionMatrix*viewMatrix*world;
  }`;

const fragment=`
  uniform float seconds,found;
  varying vec3 dye;
  varying vec3 local;
  flat varying float layer;
  void main(){
    vec3 c=dye;
    if(layer==1.||layer==3.){
      float groove=(local.y+.042*local.x)*493.;
      c+=.061*sin(groove)*(1.-smoothstep(.38,3.,fwidth(groove)));
      float gleam=abs(fract(.36*local.x+.19*local.y-.288*seconds)-.5);
      c+=vec3(.254,.221,.162)*(1.-smoothstep(.018,.096,gleam))*(1.-.7*found);
    }else if(layer==2.){
      c+=.163*smoothstep(.86,.95,cos(local.y*23.+local.x*9.));
    }
    gl_FragColor=vec4(c,1.);
  }`;

// One draw per kept object, including its little constellation. Markers
// remain the same size in the city, on the post-duel arc and at sunrise.
export function souvenir(id,eco=false){
  const work=workshop(eco);
  ({harbour:ticket,mill:medal,garden:herbarium,prism:prisms,summit:beacon}[id]||beacon)(work);
  const f=work.plane();
  const spark=id==='garden'||id==='prism'?mint:gold;
  const n=eco?13:24;
  for(let i=0;i<n;i++){
    const a=tau*i/n,r=1.039+.22*Math.sin(13.852*i),w=.028+.025*Math.cos(i);
    const x=r*Math.cos(a),y=.977*Math.sin(a),z=.363*Math.cos(21.267*i);
    f.cut(x,y,z,w*1.32,w*2.35,.019,spark,firefly);
    if(!eco)f.cut(x,y,z,w*2.47,w*.651,-.014,ivory,firefly);
  }
  const geo=work.geometry();
  const color=geo.getAttribute('finish');
  geo.deleteAttribute('finish');
  geo.setAttribute('color',color);
  geo.boundingSphere=new T.Sphere(new T.Vector3(),1.77);
  const uniforms={seconds:{value:0},night:{value:0},found:{value:0}};
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,toneMapped:false,side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment
  }));
  mesh.name='souvenir-'+id;
  return mesh;
}
