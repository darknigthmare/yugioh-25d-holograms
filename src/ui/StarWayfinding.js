import * as T from 'three';
import { distance } from '../content/StarCircuit.js';

// Sample the actual planned polyline at walking distance intervals. The
// arrows turn at doorways and stop short of the character on the dais.
export function routeMarks(start,path,step,emit) {
  let a=start,offset=1.48;
  for(const b of path){
    const len=distance(a,b);
    if(len>0){
      const yaw=Math.atan2(b.x-a.x,b.z-a.z);
      for(;offset<len;offset+=step){
        const r=offset/len;
        if(!emit(a.x+(b.x-a.x)*r,a.z+(b.z-a.z)*r,yaw))return;
      }
      offset-=len;
    }
    a=b;
  }
}

export function guideLights(scene){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([
    -.29,0,-.12, 0,0,.097, .29,0,-.12, .29,0,.011, 0,0,.261, -.29,0,.011
  ],3));
  g.setIndex([0,5,4,0,4,1,1,4,3,1,3,2]);
  const m=new T.MeshBasicMaterial({transparent:true,opacity:.83,depthWrite:false,toneMapped:false,side:T.DoubleSide});
  const arrows=new T.InstancedMesh(g,m,13),angle=new T.Object3D();
  const color=new T.Color(),gold=new T.Color(0xffcc66),lit=new T.Color(0xffffef);
  arrows.frustumCulled=false;
  arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  arrows.name='Route to the next encounter';
  scene.add(arrows);
  return (origin,path,t)=>{
    let n=0;
    routeMarks(origin,path,1.52,(x,z,yaw)=>{
      const pulse=.5+.5*Math.cos(t*4.29-n*.86);
      angle.position.set(x,.104,z);
      angle.rotation.set(0,yaw,0);
      angle.scale.setScalar(1+.15*pulse);
      angle.updateMatrix();
      arrows.setMatrixAt(n,angle.matrix);
      arrows.setColorAt(n,color.lerpColors(gold,lit,pulse));
      return ++n<13;
    });
    arrows.count=n;
    arrows.visible=n>0;
    if(n)arrows.instanceMatrix.needsUpdate=arrows.instanceColor.needsUpdate=true;
  };
}

// A single, depth-tested pass keeps glow local to real lamps. No full-size
// render target or extra scene render is needed for bloom.
export function lanterns(scene) {
  const pos=[],rgb=[],radii=[];
  function point(x,y,z,color,size){
    pos.push(x,y,z);
    rgb.push(...new T.Color(color).toArray());
    radii.push(size);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('radius',new T.Float32BufferAttribute(radii,1));
    const uniforms={px:{value:1},night:{value:0}};
    const lamps=new T.Points(g,new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,vertexColors:true,
      vertexShader:`
        attribute float radius;
        varying vec3 hue;
        varying float brightness;
        uniform float px,night;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          float range=length(mv.xyz);
          if(range>=80.||mv.z>0.){
            gl_Position=vec4(0.,0.,-2.,1.);
            gl_PointSize=1.;
            return;
          }
          brightness=(.24+.32*night)*(1.-smoothstep(28.,80.,range));
          hue=pow(color,vec3(.4545));
          mv.xyz+=normalize(-mv.xyz)*min(.5,radius*.26);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(radius*px/max(-mv.z,.3),1.,122.);
        }`,
      fragmentShader:`
        varying vec3 hue;
        varying float brightness;
        void main(){
          vec2 uv=2.*gl_PointCoord-1.;
          float haze=max(.0,1.-dot(uv,uv));
          gl_FragColor=vec4(hue,brightness*haze*haze*haze*haze);
        }`
    }));
    lamps.name='Harbour lights';
    scene.add(lamps);
    return (height,camera,night)=>{
      uniforms.px.value=height*.5*camera.projectionMatrix.elements[5];
      uniforms.night.value=night;
    };
  }
  return {point,finish};
}
