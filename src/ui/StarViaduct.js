import * as T from 'three';
import { workshop,lamp,metal,crystal } from './StarRelief.js';

// The link road runs behind the exhibition halls between two underpasses.
// Keep its piers clear of the north footpaths and the monorail. Distances
// are in metres, including the traffic gaps used in the two directions.
const road=-24.33, level=6.66, start=25.31, finish=103.25;
const sides=[-1,1];
const iron=0x30445b,white=0xe0e2d9,cold=0x7491a9,ink=0x0f1929,lime=0x83dfbf;
const red=0xe72935,amber=0xffc857,steel=0x79868f;

export function cityViaduct(add,eco){
  function box(x,y,z,w,h,d,c,lit=false){
    add('box',x,y,road+z,w,h,d,c,0,lit);
  }
  for(const s of sides){
    const W=finish-start,X=s*(finish+start)/2;
    box(X,level-.418,0,W,.77,7.994,cold);
    box(X,level-.065,0,W,.13,7.915,0x293342);
    for(const dir of sides){
      box(X,level-.76,dir*2.7,W,.53,.44,iron);
      box(X,level+.255,dir*3.846,W,.56,.27,0x93aeb9);
      box(X,level+.56,dir*3.846,W,.068,.296,white);
      box(X,level+.705,dir*3.846,W,.063,.071,cold);
      box(X,level+.009,dir*3.31,W,.012,.122,white);
    }
    for(let k=0;k<16;k++){
      const x=s*(start+2.42+k*4.85);
      box(x,level+.011,0,2.52,.012,.116,0xefe3b6);
      if(eco&&k%2)continue;
      for(const dir of sides){
        box(x,level+.589,dir*3.846,.093,.234,.089,iron);
        box(x,level+.364,dir*4.01,.169,.103,.08,dir===s?amber:lime,true);
        if(k%2===1&&dir===s){
          box(x,level+2.017,dir*3.992,.082,3.98,.105,iron);
          box(x,level+4.083,dir*3.343,.12,.146,1.42,cold);
          box(x,level+4.016,dir*2.998,.149,.124,.741,0xffe6bc,true);
        }
      }
    }
    for(const u of [34.62,44.9,63.6,78.56,93.8]){
      const x=s*u;
      box(x,-.64,0,3.46,2.17,6.17,iron);
      box(x,.42,0,3.52,.34,6.28,steel);
      for(const d of sides){
        box(x,2.86,1.96*d,1.62,4.987,1.18,steel);
        box(x,4.86,1.96*d,1.79,.93,1.83,cold);
        box(x,3.21,2.554*d,.29,3.36,.063,iron);
      }
      box(x,5.235,0,2.07,.75,7.12,iron);
      box(x,5.48,0,2.33,.23,7.58,cold);
    }
    for(const u of [26.11,101.38]){
      const x=s*u,dir=(u<30?1:-1)*s;
      // Box girders and the portico form the dark mouths. The cars
      // wrap while hidden behind these deep end walls.
      box(x,1.79,0,5.88,6.67,9.43,iron);
      box(x,5.87,0,5.91,1.49,9.96,steel);
      box(x,11.06,0,5.91,1.57,9.96,iron);
      box(x+dir*2.999,11.55,0,.135,.21,10.05,white);
      box(x+dir*1.262,8.52,0,.31,4.365,9.23,ink);
      box(x+dir*2.988,10.72,0,.061,.099,9.04,lime,true);
      for(const d of sides){
        box(x,8.484,d*4.409,5.984,3.79,1.086,iron);
        box(x+3.01*dir,8.91,d*4.48,.133,5.96,.417,cold);
        box(x+3.018*dir,10.31,d*1.94,.131,.15,.977,white,true);
        box(x+3.017*dir,8.476,d*4.077,.125,.23,.616,amber,true);
      }
    }
  }
}

function carBody(eco){
  // Y is up. +X is the nose. Keep all the panel edges at the same
  // stations across colours, including the two-tone fastback roof.
  const body=workshop(eco),{face}=body.plane();
  const profiles=[
    [-2.08,.64,.676,.731],[-2.025,.739,.724,.803],[-1.88,.8,.882,.978],[-1.39,.84,.931,1.025],
    [-1.12,.847,1.123,1.219],[-.86,.842,1.298,1.41],[-.62,.845,1.358,1.458],[-.27,.846,1.376,1.466],
    [.15,.843,1.36,1.44],[.479,.841,1.309,1.397],[1.209,.85,.857,.977],[1.65,.834,.809,.899],
    [1.914,.799,.744,.836],[2.048,.754,.697,.751],[2.11,.646,.688,.718]
  ];
  let prev;
  for(const [j,[x,w,b,h]] of profiles.entries()){
    if(eco&&[1,4,6,8,12,13].includes(j))continue;
    const tinted=j>=4&&j<=10;
    const shoulder=Math.min(.825,b-.015);
    const half=[[-w*.822,.196],[-w,.326],[-w*1.011,.591],[-w,.691],[-.969*w,shoulder],
      [-w*(.946-(b-shoulder)*.39),b],[-.635*w,h-.019],[-.364*w,h]];
    const ring=[...half,...half.slice().reverse().map(([z,y])=>[-z,y])].map(([z,y])=>[x,y,z]);
    if(prev)for(let k=0;k<ring.length;k++){
      const seg=Math.min(k,14-k),next=(k+1)%ring.length;
      const window=tinted&&(seg===4||((j<=5||j===10)&&seg>=5));
      const c=window?0x274365:seg<=0?ink:0xffffff;
      face(prev[k],ring[k],ring[next],prev[next],c,window?crystal:c===ink?metal:0);
    }
    if(!j||j===profiles.length-1)
      for(let k=0;k<7;k++)face(ring[k],ring[k+1],ring[14-k],ring[15-k],0xffffff);
    prev=ring;
  }
  for(const d of sides){
    const side=body.plane((x,y,p)=>[x,y,(.86+p)*d]);
    for(const x of [-1.288,1.328]){
      const segments=eco?10:20,r=.35;
      const tread=i=>[x+Math.sin(i*2*Math.PI/segments)*r,.311+Math.cos(i*2*Math.PI/segments)*r];
      for(let i=0;i<segments;i++){
        const [u,v]=tread(i),[a,b]=tread(i+1);
        face([u,v,.759*d],[a,b,.759*d],[a,b,.88*d],[u,v,.88*d],ink,metal);
      }
      side.ring(x,.311,.02,r,r,0x0d1521,metal,0,segments);
      side.ring(x,.311,.024,.223,.223,steel,metal,0,segments);
      if(!eco){
        side.ring(x,.311,.027,.194,.194,iron,metal,0,segments);
        for(let i=0;i<5;i++){
          const a=i*Math.PI*.4;
          side.strip(x,.311,x+Math.sin(a)*.207,.311+Math.cos(a)*.207,.03,.052,0xbac8cf);
        }
        side.ring(x,.311,.036,.076,.076,ink,metal,0,8);
      }
    }
    side.panel(0,.334,0,1.89,.054,cold,metal);
    if(!eco){
      // Laminate the B pillar to the glass by following its rake.
      const pane=body.plane((x,y,p)=>[x,y,(.816+p-.33*(y-.825))*d]);
      pane.strip(-.17,.838,-.237,1.371,.009,.078,ink);
      pane.strip(-1.361,.844,1.135,.844,.017,.024,white);
      side.strip(-.171,.337,-.17,.82,0,.014,iron);
      side.panel(.024,.732,.001,.172,.051,cold,metal);
      side.panel(-.848,.732,0,.163,.044,cold,metal);
      side.plaque(.89,.889,-.083,.174,.096,.167,ink,metal,.03);
      side.panel(.901,.874,.09,.15,.045,cold,metal);
    }
    const ends=body.plane((x,y,p)=>[(d===1?2.112+p:2.084+p)*d,y,x]);
    for(const sign of sides){
      const blinker=d>0?0xfff9cd:0xfe1522;
      ends.strip(.298*sign,.579,.629*sign,.625,.007,.157,ink);
      for(const row of [-1,1])ends.strip(.315*sign,.583+row*.033,.623*sign,.631+row*.033,.011,.036,blinker,lamp);
      const bend=(x,z,h)=>[d*x,h,z*sign];
      face(bend(d>0?2.128:2.1,.617,.679),bend(1.919,.8,.732),bend(1.919,.8,.661),bend(d>0?2.128:2.1,.617,.61),blinker,lamp);
    }
    ends.panel(0,.413,0,.84,.273,ink,metal);
    ends.panel(0,.535,.002,.508,.113,ink,metal);
    if(!eco){
      for(const j of [0,1,2,3])ends.panel(0,.317+j*.065,.007,.803,.012,cold,metal);
      ends.panel(0,.632,.005,.258,.025,white,metal);
      ends.panel(0,.63,.009,.096,.069,iron,metal);
      ends.panel(0,.267,.008,1.063,.052,steel,metal);
    }
    ends.panel(0,.394,.021,.347,.148,white,metal);
  }
  const shade=body.plane((x,z,y)=>[x,y,z]);
  // The wheel contact height is y=-.039. An octagonal shadow avoids
  // exposing a rectangle when the road is viewed from the monorail.
  shade.panel(0,0,-.021,3.98,1.49,0x172233,metal);
  for(const d of sides){
    const x=1.99*d;
    face([x,-.021,-.745],[x,-.021,.745],[x*1.096,-.021,.613],[x*1.096,-.021,-.613],0x172233,metal);
  }
  return body.geometry();
}

const colours=[0xe9f3f5,0x134478,0xc43236,0x61b8c2,0xf1ad37,0x4c5c6e,0xead8b9];
const count=6,span=finish-start;
export function vehiclePose(t,i){
  const dir=i<2*count?1:-1,ang=i%count,id=(i-ang)/count;
  const s=id%2?1:-1;
  const sign=dir*s;
  const x=T.MathUtils.euclideanModulo(t*(sign>0?9.09:10.4)+ang*span/count+1.915*Math.sin(ang*3+id)+id*2.65,span);
  return {x:s*(sign===1?start+x:finish-x),y:level+.039,z:road-dir*1.765,yaw:dir===1?0:Math.PI};
}
export function cityTraffic(scene,eco){
  const night={value:0},sun={value:new T.Vector3()};
  const material=new T.ShaderMaterial({
    uniforms:{night,sun},side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 finish;
      varying vec4 pigment;
      varying vec3 n,world;
      void main(){
        pigment=vec4((finish.a<.5?instanceColor:vec3(1.))*finish.rgb/255.,finish.a);
        // A taller cabin for the hatchbacks. Scale only the canopy so
        // the wheels keep the same contact patch on the asphalt.
        vec3 local=position;
        float roof=smoothstep(.845,1.37,local.y);
        float wagon=1.-step(.4,instanceColor.r);
        local.y+=roof*(.04+instanceColor.g*.145);
        local.x-=roof*max(-local.x,0.)*.51*wagon;
        if(finish.a<.5&&local.y>1.246&&instanceColor.g>.55)pigment.rgb*=vec3(.29,.37,.45);
        n=mat3(instanceMatrix)*normal;
        world=(instanceMatrix*vec4(local,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec4 pigment;
      varying vec3 n,world;
      uniform float night;
      uniform vec3 sun;
      void main(){
        vec3 N=normalize(n+vec3(.0001)),view=normalize(cameraPosition-world);
        N=faceforward(N,-view,N);
        vec3 col=pigment.rgb;
        float metal=pow(max(0.,1.-abs(dot(N,view))),2.);
        if(pigment.a<4.5){
          col*=.46+.33*max(dot(N,sun),0.)+.21*max(N.y,0.);
          vec3 ray=reflect(-view,N);
          if(pigment.a>1.5){
            float high=smoothstep(.02,.85,ray.y);
            float tint=(.04+.21*high+.22*metal)*(1.-.57*night);
            float strip=1.-smoothstep(.0,.035,abs(ray.y-.28));
            col+=vec3(.21,.57,.83)*tint+vec3(.29,.38,.42)*strip;
          }
          col+=vec3(.17,.28,.46)*metal+vec3(.96,.75,.53)*pow(max(dot(ray,sun),0.),44.);
          col*=mix(vec3(1.),vec3(.45,.59,.78),night);
        }
        vec3 haze=mix(vec3(.63,.78,.9),vec3(.12,.17,.3),night);
        float fog=1.-exp(-.000048*dot(cameraPosition-world,cameraPosition-world));
        gl_FragColor=vec4(mix(col,haze,fog),1.);
      }`
  });
  const cars=new T.InstancedMesh(carBody(eco),material,count*4);
  const object=new T.Object3D(),color=new T.Color(),bounds=[];
  for(const s of sides)bounds.push(new T.Box3(
    new T.Vector3(s*64.2-41,level,road-3),new T.Vector3(s*64.2+41,level+1.7,road+3)));
  cars.name='Viaduc · circulation';
  cars.frustumCulled=false;
  scene.add(cars);
  const matrix=new T.Matrix4(),frustum=new T.Frustum();
  return (t,camera,light,dusk)=>{
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const left=frustum.intersectsBox(bounds[0]),right=frustum.intersectsBox(bounds[1]);
    cars.visible=left||right;
    if(!cars.visible)return;
    const max=count*4;
    let n=0;
    for(let i=0;i<max;i++){
      const p=vehiclePose(t,i);
      if(p.x<0?!left:!right)continue;
      object.position.set(p.x,p.y,p.z);
      object.scale.set(1+.096*Math.sin(i*3),1,1);
      object.rotation.y=p.yaw;
      object.updateMatrix();
      cars.setMatrixAt(n,object.matrix);
      cars.setColorAt(n++,color.setHex(colours[i%colours.length],T.LinearSRGBColorSpace));
    }
    night.value=dusk;sun.value.copy(light);
    cars.count=n;
    cars.instanceMatrix.needsUpdate=cars.instanceColor.needsUpdate=true;
  };
}
