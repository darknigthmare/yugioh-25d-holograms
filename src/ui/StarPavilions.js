import * as T from 'three';
import { workshop,metal,crystal,lamp } from './StarRelief.js';

const sides=[-1,1],tau=2*Math.PI;
const pale=0xffe6bc,steel=0x78929d,ink=0x182940,slate=0x3c5962,alloy=0xc4d6d3;
const iron=0x314254,copper=0xc3764c,brass=0xc79962,clay=0x9b4838,gold=0xffb55e;
const jade=0x1d665b,mint=0x8ffad3;
export const facets=[0xf36467,0xffae47,0x88cc49,0x31cbb2,0x5092dc,0xa56cd8];
const brick=3,enamel=4,timber=6,carbon=7;
const radial=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];

// Same circular pitch for every gear. The contact normals pass through
// their axes. Set each pinion a half-tooth away from the driving wheel.
const pitch=.08625;
const drive=[0,3.346,24];
function gear(x,y,teeth){
  const n=drive[2],r=pitch*(n+teeth);
  const u=Math.sign(x)*Math.sqrt(r*r-(drive[1]-y)**2);
  const a=Math.atan2(y-drive[1],u);
  return [u,y,teeth,a+Math.PI+(n*a-Math.PI)/teeth,-n/teeth];
}
export const wheels=[[...drive,0,1],gear(-1,2.258,19),gear(1,2.576,21)];

function cog(work,index){
  const [x,y,n]=wheels[index];
  const local=(u,v,h)=>[x+u,y+v,29.046-h];
  const f=work.plane(local);
  const r=n*pitch,k=index*8+8;
  const metalwork=k+metal,colour=index?brass:copper;
  const top=r+.109,root=r-.135,h=.141;

  f.ring(0,0,h,root+.016,.184,colour,metalwork,.032,n*2);
  f.ring(0,0,h+.032,root-.168,.065,gold,metalwork,-.041,n*2);
  if(!f.eco)f.ring(0,0,h+.04,root-.118,.019,iron,metalwork,-.033,n*2);
  const pt=(i,d,radialDistance,z)=>{
    const a=tau*(i+d)/n;
    return local(...radial(a,radialDistance),z);
  };
  for(let i=0;i<n;i++){
    const a=pt(i,-.293,root-.024,h),b=pt(i,.293,root-.024,h);
    const c=pt(i,.168,top,h),d=pt(i,-.168,top,h);
    f.face(a,b,c,d,colour,metalwork);
    const edge=p=>[p[0],p[1],p[2]+2*h];
    f.face(d,c,edge(c),edge(d),alloy,metalwork);
    f.face(a,d,edge(d),edge(a),steel,metalwork);
    f.face(c,b,edge(b),edge(c),steel,metalwork);
    if(!f.eco){
      const e=pt(i,.707,root-.024,h);
      f.face(b,e,edge(e),edge(b),iron,metalwork);
    }
  }
  for(let j=0;j<8;j++){
    const a=j*tau/8,r1=root-.176;
    const edge=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
    f.face(local(...edge(.09,-.137),.132),local(...edge(.09,.137),.132),
      local(...edge(r1,.081),.132),local(...edge(r1,-.081),.132),colour,metalwork);
    f.strip(...edge(.151,0),...edge(r1,0),.137,.041,iron,metalwork);
    f.cut(...edge(r1+.094,0),.178,.099,.098,.039,alloy,metalwork);
    if(!f.eco){
      for(const d of sides)f.strip(...edge(r1*.69,d*.064),...edge(r1+.03,d*.29),
        .119,.049,colour,metalwork);
      f.cut(...edge(.793,0),.142,.092,.093,.069,alloy,metalwork);
    }
  }
  for(const [z,r,w,tint,layer] of [
    [.152,.711,.189,iron,metal],[.199,.566,.554,colour,metal],
    [.23,.451,.439,ink,carbon],[.25,.408,.028,alloy,metal]
  ])f.ring(0,0,z,r,w,tint,k+layer,.02,f.eco?16:32);
  f.star(0,0,.257,.325,.117,gold,k+lamp);
}

function press(work){
  const f=work.plane((x,y,z)=>[x,y,29.242-z]);
  f.panel(0,3.065,0,13.43,6.12,0x5c372e,brick);
  for(const [j,[x,y,n]] of wheels.entries()){
    const r=pitch*n+.263;
    f.ring(x,y,.019,r,r,ink,carbon);
    for(const d of sides)f.strip(x,y,x+d*.226,5.344,.042,.233,iron,metal);
    cog(work,j);
  }
  // Two guide rails, an eccentric follower and a star-shaped punch.
  f.plaque(0,.347,.071,2.569,.656,.311,steel,metal,.112);
  f.frame(0,.336,.401,1.725,.317,.057,ink,carbon);
  f.panel(0,.336,.41,1.431,.142,0xf56c29,lamp);
  for(let i=-5;i<=5;i++)f.panel(i*.127,.336,.419,.038,.153,ink,carbon);
  for(const s of sides){
    f.plaque(s*.931,.976,.171,.196,1.313,.254,brass,metal);
    f.panel(s*.931,.98,.437,.052,1.187,alloy,metal);
    f.strip(s*.931,.846,s*1.453,.282,.325,.171,slate,metal);
    f.plaque(s*.733,1.329,.347,.173,.263,.165,alloy,metal);
    f.plaque(s*.728,1.256,.458,.106,.166,.095,ink,carbon);
    f.plaque(s*.766,.782,.397,.183,.141,.171,iron,metal);
    f.strip(s*.731,1.473,s*.123,1.13,.377,.173,steel,metal);
  }
  f.plaque(0,.73,.318,1.559,.136,.196,alloy,metal);
  f.plaque(0,1.511,.413,.691,1.007,.069,iron,32+metal);
  f.plaque(0,1.131,.481,1.241,.219,.034,copper,32+metal);
  f.star(0,.947,.498,.187,.047,gold,32+lamp);
  f.panel(0,.82,.502,.59,.037,gold,40+lamp);
  for(let j=0;j<16;j++){
    const a=j*tau/16;
    f.cut(.344*Math.cos(a),.84+.111*Math.sin(a),.522,.038,.067,.034,pale,40+lamp);
  }
}

function manometer(work,s,z,index){
  const dial=work.plane((u,y,h)=>[s*(6.713-h),y,z+u]);
  for(const [h,r,w,color,layer] of [
    [.086,.653,.139,copper,metal],[.132,.554,.554,ink,carbon],
    [.141,.485,.057,alloy,metal],[.153,.409,.409,0xefe1c5,enamel]
  ])dial.ring(0,3.365,h,r,w,color,layer,.054,dial.eco?16:32);
  for(let i=0;i<=20;i++){
    const angle=Math.PI*(.5+(i-10)*.075),x=Math.cos(angle),y=Math.sin(angle);
    const length=i%5?.322:.267;
    dial.strip(x*.364,3.365+y*.364,x*length,3.365+y*length,.214,i%5?.016:.024,i<4?0xbb2321:ink,carbon);
  }
  const theta=1.94+1.173*Math.sin(s+z);
  dial.strip(.107*Math.cos(theta),3.365+.107*Math.sin(theta),
    -.327*Math.cos(theta),3.365-.327*Math.sin(theta),.232,.044,clay,metal);
  dial.cut(0,3.365,.254,.118,.123,.052,iron,metal);
  dial.frame(0,2.489,.098,.86,.297,.044,alloy,metal);
  dial.panel(0,2.489,.1,.79,.217,ink,carbon);
  for(let i=0;i<5;i++){
    const bright=i<((index%3)+2);
    dial.panel((i-2)*.12,2.489,.109,.082,.113,bright?(index%2?mint:gold):slate,bright?lamp:carbon);
  }
}
function exterior(work,s){
  const wall=work.plane((u,v,d)=>[s*(5.2+u),v,18.108-d]);
  wall.panel(0,2.711,0,3.221,5.45,0xaa5944,brick);
  for(const h of [1.73,3.95]){
    wall.plaque(0,h,.032,2.53,1.918,.016,iron,metal);
    wall.frame(0,h,.067,2.26,1.797,.085,alloy,metal);
    for(let i=-1;i<=1;i++)for(const d of sides){
      const light=(i+d+s+h>4.67);
      wall.panel(i*.709,h+.383*d,.086,.63,.717,light?0x476777:0xe7a364,light?enamel:lamp);
      wall.panel(i*.709,h+.383*d-.316,.091,.636,.076,0x6a4431,carbon);
    }
    wall.plaque(0,h+.916,.079,2.589,.181,.17,0x612f27,timber,.052);
    wall.plaque(0,h-.921,.079,2.498,.167,.144,0x82423b,timber,.056);
  }
  for(let i=-3;i<=3;i++)wall.panel(i*.272,.473,.08,.096,.378,ink,carbon);
}

function forge(work,add,x){
  press(work);
  for(const s of sides){
    exterior(work,s);
    const inner=work.plane((z,y,h)=>[s*(6.704-h),y,z]);
    inner.panel(24,3.209,.011,10.795,6.44,0x823c2e,brick);
    for(const y of [.946,5.319])inner.panel(24,y,.028,10.516,.087,alloy,metal);
    for(let i=0;i<4;i++){
      const z=20+i*2.636;
      inner.plaque(z,3.061,.026,2.247,4.259,.023,iron,metal);
      inner.frame(z,3.067,.056,2.154,4.134,.034,alloy,metal);
      inner.plaque(z,1.659,.069,1.293,.581,.028,0x142137,metal);
      for(let j=-4;j<=4;j++)inner.panel(z+j*.106,1.66,.102,.056,.337,steel,metal);
      manometer(work,s,z,i);
      if(!inner.eco)for(const d of sides)for(const h of [1.184,4.888])
        inner.cut(z+d*.901,h,.083,.086,.089,.056,brass,metal);
      for(const d of sides){
        add('column',x+s*6.558,3.047,z+d*.813,.073,4.496,.073,copper);
        for(const y of [1.36,3.86])add('column',x+s*6.558,y,z+d*.813,.118,.122,.118,steel);
      }
    }
    for(const z of [19.49,23.89,28.19]){
      add('box',x+s*6.535,5.836,z,.264,.436,2.364,slate);
      add('box',x+s*6.395,5.799,z,.054,.204,2.241,pale,0,true);
    }
  }
}
function rosette(work){
  const f=work.plane((x,y,d)=>[x,3.257+y,29.178-d]);
  const n=f.eco?36:72;
  f.panel(0,0,.024,13.191,5.866,0x163543,enamel);
  f.ring(0,0,.044,2.944,2.944,ink,carbon,0,n);
  f.ring(0,0,.121,2.841,.104,alloy,metal,.114,n);
  f.ring(0,0,.235,2.739,.066,mint,lamp,-.068,n);
  f.ring(0,0,.211,2.528,.121,brass,metal,.056,n);
  for(let i=0;i<6;i++){
    const a=i*tau/6,c=Math.cos(a),s=Math.sin(a);
    const petal=work.plane((x,y,d)=>[x*c-y*s,3.257+y*c+x*s,29.178-d]);
    // Six hand-cut facets are held by a thin lattice of copper came.
    for(const d of sides){
      const offset=d>0?4:0;
      const r=facets[i];
      petal.strip(0,.448,d*.887,1.874,.214,.073,steel,8+metal);
      petal.strip(d*.887,1.874,0,2.414,.214,.057,alloy,8+metal);
      petal.cut(d*.388,1.693,.218,.647,1.093,.218,r,8+crystal);
      const points=[[0,.471,.266],[d*.413,1.451,.324],[0,2.376,.288],[0,1.528,.542]];
      const p=points.map(([u,v,z])=>[u*c-v*s,3.257+u*s+v*c,29.178-z]);
      petal.face(p[0],p[1],p[3],null,r,8+crystal);
      petal.face(p[1],p[2],p[3],null,r,8+crystal);
      if(!f.eco)for(let k=0;k<4;k++){
        const a=tau*(k+offset)/48;
        petal.cut(2.576*Math.cos(a),2.576*Math.sin(a),.237,.093,.092,.057,pale,lamp);
      }
    }
    petal.cut(0,2.69,.251,.246,.297,.103,facets[i],crystal);
  }
  f.ring(0,0,.471,.648,.641,steel,metal,.062);
  f.ring(0,0,.532,.594,.129,alloy,metal,.049);
  f.ring(0,0,.581,.464,.452,ink,carbon,.009);
  f.star(0,0,.604,.426,.127,pale,lamp);
  for(const s of sides){
    for(let i=0;i<5;i++){
      const u=s*(3.627+.586*i),h=1.838+1.549*Math.sin(Math.PI*(i+1)/6);
      f.plaque(u,-.114,.047,.353,h+.607,.133,jade,metal,.113);
      f.cut(u,-.114,.188,.31,h+.511,.179,facets[i+(s<0?1:0)],crystal);
      f.cut(u,-.214,.387,.058,h*.464,.118,mint,lamp);
      for(const d of sides){
        f.plaque(u,-.114+d*(h*.5+.42),.034,.497,.163,.239,steel,metal,.077);
        f.cut(u,-.114+d*(h*.5+.688),.189,.341,.351,.127,alloy,metal);
      }
    }
    f.strip(s*.864,-.158,s*3.123,2.316,.033,.059,mint,lamp);
    f.strip(s*.864,.158,s*3.123,-2.316,.033,.059,mint,lamp);
  }
}

// A gemstone suspended in brass wire. Alternate the depth and twist
// so cut faces split the sky reflection into distinct colours.
function jewels(work,s){
  const f=work.plane();
  for(let j=0;j<3;j++){
    const x=s*(4.445+j*.879),r=facets[j+(s>0?3:0)];
    const h=3.087+.221*Math.cos(x),size=1.02-.094*j;
    const gem=work.plane((u,v,d)=>[x+u,h+v*size,18.262+d]);
    const front=(y,n,w)=>{
      const a=tau*n/6+x*.38+y*.24;
      return [x+Math.cos(a)*w,h+y*size,18.27+.63*Math.sin(a)*w];
    };
    for(let k=0;k<6;k++){
      const a=front(.583,k,.292),b=front(.583,k+1,.292);
      const c=front(-.305,k,.369),d=front(-.305,k+1,.369);
      const tip=front(1.243,k,0),base=front(-1.297,k,0);
      f.face(a,b,c,null,r,crystal);
      f.face(c,b,d,null,r,crystal);
      f.face(c,d,base,null,r,crystal);
      f.face(a,b,tip,null,r,crystal);
    }
    gem.cut(0,-1.47,-.102,.263,.308,-.144,mint,crystal);
    gem.cut(0,1.39,-.102,.164,.231,-.083,brass,metal);
    gem.strip(-.404,-1.028,0,-1.59,0,.031,brass,metal);
    gem.strip(.404,-1.028,0,-1.59,0,.031,brass,metal);
    gem.strip(0,-1.632,0,-2.69,0,.034,alloy,metal);
    gem.strip(0,1.476,0,3.326,0,.036,alloy,metal);
  }
}
function garden(work,add,x){
  rosette(work);
  for(const s of sides){
    jewels(work,s);
    const post=work.plane((z,y,h)=>[s*(6.836-h),y,z]);
    for(let i=0;i<4;i++){
      const z=20.27+i*2.568;
      post.frame(z,3.208,.058,2.466,5.258,.048,jade,metal);
      post.strip(z-1.071,.716,z-.316,1.532,.081,.039,pale,metal);
      post.strip(z+1.071,.716,z+.316,1.532,.081,.039,pale,metal);
      post.cut(z,1.336,.119,.637,1.244,.086,facets[i],crystal);
      post.cut(z,4.837,.137,.769,.812,.089,jade,crystal);
      post.cut(z,4.837,.223,.118,.123,.049,mint,lamp);
      post.ring(z,4.837,.164,.691,.047,alloy,metal,0,18);
      add('box',x+s*6.568,5.799,z,.054,.204,2.124,pale,0,true);
    }
  }
}
const vertex=`
  uniform float seconds,night;
  #ifndef GREEN
    uniform vec4 axes[3];
  #endif
  attribute vec4 finish;
  varying vec3 pigment;
  varying vec3 local;
  flat varying float layer;
  varying vec3 axis;
  void main(){
    float channel=floor(finish.w*.125);
    vec3 p=position,n=normal;
    float heat=0.;
    layer=mod(finish.w,8.);
    local=position;
    axis=normal;
    float phase=seconds*.302;
    if(channel>0.){
      #ifdef GREEN
        float angle=phase*.659;
        mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec2 hub=vec2(0.,3.257);
        p.xy=hub+spin*(position.xy-hub);
        n.xy=spin*n.xy;
      #else
        if(channel<=3.){
          vec4 wheel=axes[int(channel)-1];
          float angle=wheel.z+phase*wheel.w;
          mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
          p.xy=wheel.xy+spin*(position.xy-wheel.xy);
          n.xy=spin*n.xy;
        }else{
          float cycle=seconds*2.416;
          float lower=pow(.5-.5*cos(cycle),4.);
          heat=smoothstep(.71,.95,lower);
          if(channel==4.)p.y-=.113*lower;
          else {
            float u=fract(cycle*.15915494+.5);
            p.x+=sign(p.x)*u*.967;
            p.y+=u*(1.-u)*3.11;
            p.z-=.36*u;
            p=mix(vec3(p.x,.803,p.z),p,1.-smoothstep(.42,.91,u));
          }
        }
      #endif
    }
    vec4 world=modelMatrix*vec4(p,1.);
    vec3 eye=normalize(cameraPosition-world.xyz);
    vec3 N=faceforward(n,-eye,n);
    vec3 sky=reflect(-eye,N);
    float edge=1.-abs(dot(N,eye));
    float high=smoothstep(-.26,.51,sky.y);
    float shine=pow(max(0.,dot(sky,normalize(vec3(.47,.76,-.85)))),18.);
    pigment=finish.rgb/255.;
    float light=.76+.216*dot(N,vec3(.37,.71,-.58));
    float bias=.78+.22*smoothstep(-.18,1.43,p.y);
    vec3 ambient=mix(vec3(1.,.976,.896),vec3(.49,.597,.747),night);
    if(layer==1.){
      float glow=.6+.4*sin(11.*sky.y+2.6*sky.z);
      pigment*=.57+.31*high+.322*glow;
      pigment+=.23*edge+.41*shine;
      pigment*=mix(ambient,vec3(1.),.524);
      pigment+=.081*(1.-high)*vec3(1.,.73,.45)+heat*.183;
    }else if(layer==2.){
      float band=.5+.5*cos(sky.y*17.+sky.z*6.528);
      pigment*=.57+.55*band+.23*high;
      pigment+=vec3(.13,.21,.23)*edge+.57*shine;
      pigment+=.21*smoothstep(.822,.972,abs(sky.y));
    }else if(layer==5.){
      pigment+=.133*night+.243*heat;
    }else{
      pigment*=ambient*light;
      if(layer==4.)pigment+=.127*high+.254*shine;
    }
    vec4 mv=viewMatrix*world;
    pigment=mix(pigment*bias,mix(vec3(.69,.85,.98),vec3(.135,.163,.304),night),smoothstep(34.,105.,-mv.z)*.744);
    gl_Position=projectionMatrix*mv;
  }`;

const fragment=`
  varying vec3 pigment;
  varying vec3 local;
  flat varying float layer;
  varying vec3 axis;
  float noise(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1877,.1331,.1987));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  void main(){
    vec3 color=pigment;
    vec2 p=abs(axis.x)>.75?local.zy:local.xy;
    if(layer==3.){
      vec2 uv=p*vec2(2.62,5.6);
      uv.x+=.51*mod(floor(uv.y),2.);
      float tint=noise(floor(uv));
      vec2 joint=min(fract(uv),1.-fract(uv));
      vec2 aa=fwidth(uv)*.573+.0001;
      vec2 tile=smoothstep(vec2(.014,.032)-aa,vec2(.014,.032)+aa,joint);
      color*=.711+tint*.43;
      color=mix(color*.527+vec3(.32,.33,.31),color,tile.x*tile.y);
    }else if(layer==6.){
      color*=.878+.099*sin(106.*p.y+4.*sin(4.12*p.x));
    }
    #ifndef ECO
      if(layer==1.||layer==6.||layer==3.){
        float brush=p.y*456.+p.x*16.;
        float grain=noise(floor(p*251.));
        color+=(.065*grain+.054*sin(brush)-.029)*(1.-smoothstep(.61,4.,fwidth(brush)));
        vec2 r=vec2(p.x*3.,p.y*41.);
        float scratch=smoothstep(.911,.978,noise(floor(r)));
        color+=.109*scratch*(1.-smoothstep(.015,.086,abs(fract(r.y)-.48)));
      }
    #endif
    gl_FragColor=vec4(color,1.);
  }`;

// Each animated wall is a single draw. Fixed-side bearings and the racks
// use the same material as the gear train and the moving stamp.
export function pavilionDisplay(scene,add,x,green,eco){
  const work=workshop(eco);
  (green?garden:forge)(work,add,x);
  const uniforms={seconds:{value:0},night:{value:0}};
  if(!green)uniforms.axes={value:wheels.map(([u,v,,offset,speed])=>new T.Vector4(u,v,offset,speed))};
  const geometry=work.geometry();
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,defines:{ECO:eco,GREEN:green},toneMapped:false,side:T.DoubleSide,
    vertexShader:vertex,fragmentShader:fragment
  }));
  mesh.name=green?'Verrière · sertissage des prismes':'Atelier · presse à étoiles';
  mesh.position.x=x;
  scene.add(mesh);
  return (t,night,range)=>{
    mesh.visible=range<52**2;
    uniforms.seconds.value=t;
    uniforms.night.value=night;
  };
}
