import * as T from 'three';
import { pattern,dye } from './TravellerSkin.js';

const sides=[-1,1];
const denim=0x29304a,white=0xf6ebe0,ink=0x18152c;
const complexion=[0xd89772,0xffc090,0xa86141];
const styles=[0x302440,0x743124,0x231e31];

// Author a relaxed seated pose around the contact point of the bench.
// The moving groups fit the same four-byte pigment as the walkers. No
// skeletal texture or per-person matrix updates are needed in the stands.
export function seated(style,eco,cheer=false,cabin=false){
  const skin=complexion[style],hair=styles[style];
  const body={userData:{origin:new T.Vector3(),index:0}};
  const {rings,patch,strip,point:bodyPoint,geometry}=pattern(0);
  const c=eco?5:7;
  const folded=cabin?4:c;
  const hood=style===0,long=style===1;
  const strand=dye(hair,1.56);
  rings(body,[
    [.014,0,0,.138,.115,denim],
    [.163,0,0,.178,.117,denim]
  ],folded);
  rings(body,[
    [.094,0,.016,.171,.128,0xd1c4cf,1],
    [.256,0,0,.153,.106,0xe6dfe7,1],
    [.437,0,.009,.174,.124,0xffffff,1],
    [.54,0,.02,.188,.106,0xffffff,1],
    [.594,0,.011,.078,.073,0xe3dae7,1]
  ],c);
  rings(body,[[.556,0,.016,.051,.058,skin],[.702,0,.032,.048,.052,skin]],5);
  strip(body,[
    [[-.034,.113,.155],[.034,.113,.155]],
    [[-.044,.262,.117],[.044,.262,.117]],
    [[-.079,.415,.144],[.079,.415,.144]],
    [[-.091,.528,.134],[.091,.528,.134]],
    [[-.043,.591,.094],[.043,.591,.094]]
  ],style===2?ink:white);
  if(hood&&!eco){
    rings(body,[[.412,0,-.116,.038,.043,denim],[.535,0,-.114,.143,.092,denim],[.613,0,-.102,.122,.095,white]],5);
  }
  rings(body,[
    [.652,0,.107,.027,.02,dye(skin,.82),2],
    [.678,0,.071,.073,.077,skin,2],
    [.736,0,.05,.098,.114,skin,2],
    [.819,0,.042,.104,.121,skin,2],
    [.868,0,.037,.08,.102,skin,2]
  ],c+1);
  rings(body,[
    [.682,0,-.052,.083,.061,hair,2],
    [.768,0,-.017,.118,.115,hair,2],
    [.853,0,.026,.126,.144,strand,2],
    [.928,0,.025,.076,.094,dye(hair,1.13),2],
    [.943,.011,.014,.006,.02,hair,2]
  ],c+1);
  if(long&&!eco){
    rings(body,[
      [.449,.04,-.156,.027,.039,hair,2],
      [.748,0,-.157,.092,.078,hair,2],
      [.852,0,-.107,.046,.048,hair,2]
    ],6);
  }
  for(const s of sides){
    const dark=style===2?0x562538:0x933f47;
    patch(body,[[.016*s,.745,.17],[.039*s,.756,.165],[.071*s,.752,.143],
      [.062*s,.731,.15],[.029*s,.728,.169]],ink,2);
    patch(body,[[.014*s,.781,.167],[.083*s,.796,.137],[.052*s,.793,.157]],hair,2);
    patch(body,[[0,.691,.154],[.019*s,.692,.153],[.004*s,.686,.155]],cheer?ink:dark,2);
    const fall=long?-1:hood?1:0;
    patch(body,[[.12*s,.84,.082],[.098*s,long?.569:.698,.086],[.073*s,.826,.141]],hair,2);
    patch(body,[[.012*s,.89,.105],[.113*s,.815,.116],[.081*s,.733,.142]],strand,2);
    patch(body,[[.058*s,.892,.117],[fall*.029,.775,.189],[-.062*s,.827,.15]],hair,2);
    patch(body,[[.019*s,.744,.173],[.033*s,.75,.171],[.031*s,.731,.172]],white,2);
    patch(body,[[.05*s,.75,.165],[.066*s,.749,.151],[.053*s,.732,.159]],white,2);
    patch(body,[[.036*s,.731,.171],[.05*s,.733,.166],[.044*s,.741,.169]],0x4092af,2);
    // The folded lapels overlap the shirt and pick up the car's strip lighting.
    patch(body,[[.072*s,.444,.15],[.125*s,.541,.102],[.056*s,.592,.106]],denim);
    patch(body,[[.072*s,.444,.151],[.067*s,.559,.122],[.043*s,.592,.098]],white);
    patch(body,[[.011*s,.716,.164],[.002*s,.713,.179],[0,.735,.167]],dye(skin,.91),2);
    if(!eco){
      patch(body,[[.034*s,.748,.172],[.042*s,.747,.169],[.039*s,.74,.172]],white,2);
      strip(body,[
        [[.047*s,.91,.01],[.069*s,.886,-.072]],
        [[.114*s,.82,.039],[.137*s,.832,-.073]],
        [[.121*s,.759,-.004],[.133*s,.691,-.06]]
      ],hair,2);
      patch(body,[[.101*s,.832,.126],[.118*s,.695,.088],[.053*s,.808,.165]],hair,2);
      patch(body,[[.083*s,.451,.131],[.133*s,.445,.113],[.126*s,.396,.122],[.082*s,.401,.132]],denim);
      patch(body,[[.088*s,.445,.134],[.128*s,.44,.118],[.126*s,.432,.121],[.089*s,.438,.135]],white);
      strip(body,[[[.043*s,.591,.097],[.051*s,.59,.099]],[[.03*s,.531,.133],[.036*s,.531,.135]],
        [[.025*s,.438,.152],[.03*s,.438,.154]],[[.015*s,.37,.148],[.021*s,.37,.15]]],ink);
      rings(body,[
        [.709,.098*s,.041,.002,.003,skin,2],
        [.747,.097*s,.05,.021,.015,skin,2],
        [.773,.101*s,.043,.005,.006,skin,2]
      ],4);
    }
    if(cabin||!eco){
      for(let j=0;j<(cabin?4:2);j++){
        const x=s*(.084-j*.021),h=.724+j*.009;
        const z=.143+j*.017;
        strip(body,[
          [[-.014,.913,.081],[.026,.908,.098]],
          [[x*.63,.869,z],[x*.74+s*.035,.839,z+.01]],
          [[x*.89,h+.068,z+.012],[x+s*.009,h+.071,z+.006]],
          [[x,h+.019,z-.004],[x,h+.019,z-.004]]
        ],j%2?strand:hair,2);
        patch(body,[[x*.67,.866,z+.003],[x*.74+s*.018,.84,z+.009],[x,h+.024,z]],dye(hair,1.89),2);
      }
      patch(body,[[0,.377,.155],[s*.017,.397,.157],[s*.01,.36,.158],[0,.346,.154]],0xc8b389);
    }
    const raise=cheer&&s>0;
    const wave=raise?3:1;
    const x=s*.112;
    // Rotate the long section of the thigh into the plane of the seat.
    rings(body,[
      [-.032,x,-.078,.092,.078,denim],
      [.091,x,-.097,.097,.097,denim],
      [.334,x,-.097,.084,.093,denim],
      [.426,x,-.069,.074,.066,denim]
    ],folded,(b,u,v,q,color)=>bodyPoint(b,u,-q,v,color));
    rings(body,[
      [-.344,x,.421,.063,.065,ink],
      [-.072,x,.431,.071,.087,denim],
      [.092,x,.413,.078,.088,denim]
    ],folded);
    rings(body,[
      [-.407,x,.485,.071,.146,white],
      [-.356,x,.482,.069,.147,ink],
      [-.284,x,.422,.061,.073,ink]
    ],folded);
    if(raise){
      rings(body,[
        [.453,.208,.056,.059,.069,0xfff3ea,wave],
        [.554,.267,.098,.067,.067,0xf5ebed,wave],
        [.711,.412,.18,.056,.055,0xe2deea,wave],
        [.957,.411,.27,.046,.041,0xe2deea,wave]
      ],c);
      rings(body,[
        [.923,.411,.254,.034,.033,skin,4],
        [1.01,.406,.285,.051,.035,skin,4],
        [1.041,.401,.298,.047,.029,skin,4]
      ],5);
      for(let j=-1;j<3;j++){
        const x=.391+j*.021;
        const z=1.106-.013*Math.abs(j-.47);
        rings(body,[
          [1.016,x,.298,.013,.024,skin,4],
          [z,x+.01*j,.319,.007,.012,skin,4]
        ],4);
      }
    }else{
      rings(body,[
        [.199,.14*s,.282,.043,.056,0x69719a,1],
        [.239,.207*s,.147,.061,.087,0xe2deea,1],
        [.468,.215*s,.04,.077,.081,0xffffff,1],
        [.551,.184*s,.008,.072,.077,0xf1edee,1],
        [.568,.144*s,.011,.051,.04,0xf1edee,1]
      ],c);
      rings(body,[
        [.159,.087*s,.361,.028,.044,skin],
        [.203,.123*s,.318,.04,.05,skin],
        [.231,.15*s,.267,.032,.039,skin]
      ],5);
      if(cabin){
        for(let i=0;i<4;i++){
          const x=(.056+i*.013)*s;
          const z=.376-Math.abs(i-2)*.007;
          rings(body,[
            [.151,x,z+.019,.004,.005,skin],
            [.176,x,z,.007,.012,skin],
            [.19,x+s*.009,z-.027,.009,.017,skin]
          ],4);
        }
      }
    }
  }
  return geometry(false);
}

// The train's shader uses linear RGB in the finish attribute and local
// coach units. Folding the passenger into the bay preserves the draw count.
export function seatPassenger(eco){
  const geometry=seated(0,eco,false,true);
  const {pigment}=geometry.attributes;
  const finish=new T.Float32BufferAttribute(new Float32Array(pigment.count*4),4);
  const coat=new T.Color(0x415888),shade=new T.Color();
  for(let i=0;i<pigment.count;i++){
    shade.setRGB(pigment.getX(i)/255,pigment.getY(i)/255,pigment.getZ(i)/255,T.SRGBColorSpace);
    if(pigment.getW(i)===1)shade.multiply(coat);
    finish.setXYZW(i,shade.r,shade.g,shade.b,pigment.getW(i)===2?-2:-1);
  }
  geometry.deleteAttribute('pigment');
  geometry.setAttribute('finish',finish);
  geometry.scale(.264,.291,.282).rotateY(.57);
  return geometry;
}

// One instanced draw per section. The ordinary and cheering spectators
// share the same position in the seat and an independently phased gaze.
export function grandstand(root,seats,eco){
  const clock={value:0};
  const paint=new T.MeshLambertMaterial({side:T.DoubleSide});
  paint.onBeforeCompile=shader=>{
    shader.uniforms.seatTime=clock;
    shader.vertexShader=`
      attribute vec4 pigment;
      uniform float seatTime;
      mat2 swing(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    `+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vec3 base=pow(pigment.rgb/255.,vec3(2.2));
      vColor=pigment.a==1.||pigment.a==3.?base*vColor:base;
    `).replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float seed=instanceMatrix[3].z*2.83+instanceMatrix[3].x*1.25;
      float head=sin(seatTime*1.015+seed)*.256;
      float wave=sin(seatTime*4.43+seed)*.289;
      if(pigment.a==2.)objectNormal.xz=swing(head)*objectNormal.xz;
      if(pigment.a>=3.)objectNormal.xy=swing(wave)*objectNormal.xy;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(pigment.a==2.)transformed.xz=swing(head)*transformed.xz;
      if(pigment.a>=3.){
        vec2 elbow=vec2(.208,.486);
        transformed.xy=swing(wave)*(transformed.xy-elbow)+elbow;
      }
      transformed.y+=.015*max(0.,position.y-.26)*sin(seed+seatTime*2.24);
    `);
  };
  const transform=new T.Object3D();
  const color=new T.Color();
  const sections=[];
  for(let i=0;i<3;i++){
    const section=seats.filter(s=>s.style===i);
    if(!section.length)continue;
    const group=new T.InstancedMesh(seated(i,eco,i===2),paint,section.length);
    group.name='Tournament spectators';
    for(const [j,{x,y,z,angle,size,shirt}] of section.entries()){
      transform.position.set(x,y,z);
      transform.rotation.y=angle;
      transform.scale.setScalar(size);
      transform.updateMatrix();
      group.setMatrixAt(j,transform.matrix);
      group.setColorAt(j,color.setHex(shirt));
    }
    root.add(group);
    sections.push(group);
  }
  // The train is handled by its hall. For the arena, stop sending the
  // audience when it is hidden behind distant buildings or the platform.
  return (t,eye)=>{
    clock.value=t;
    if(!eye)return;
    for(const mesh of sections){
      if(!mesh.boundingSphere)mesh.computeBoundingSphere();
      const bounds=mesh.boundingSphere;
      mesh.visible=bounds.center.distanceToSquared(eye)<((eco?36:55)+bounds.radius)**2;
    }
  };
}
