import * as T from 'three';

// Machined aluminium shells share one mesh per player. Each ring has
// separate normals at the bevels. The short illuminated slits, sockets
// and catches keep their angular spacing even on small displays.
export function podium(light,side){
  const ring=new T.Group();
  const positions=[],tints=[],normals=[],indexes=[];
  const bright=new T.Color(light),dark=new T.Color(0x10213a);
  const gold=new T.Color(0xe4b979),blue=new T.Color(0x3e6689),silver=new T.Color(0xa6bacd);
  const n=96,tau=Math.PI*2;
  const wall=(r,y,q,h,tint,begin=0,end=n)=>{
    const inv=1/Math.hypot(y-h,r-q);
    const v=(q-r)*inv,w=(y-h)*inv;
    for(let i=begin;i<=end;i++){
      const a=i*tau/n,s=Math.sin(a),c=Math.cos(a);
      const k=positions.length/3;
      positions.push(r*s,y,r*c,q*s,h,q*c);
      normals.push(s*w,v,c*w,s*w,v,c*w);
      for(let j=0;j<2;j++)tints.push(tint.r,tint.g,tint.b);
      if(i>begin)indexes.push(k-2,k-1,k,k,k-1,k+1);
    }
  };
  // Starting at the upper cap, follow the lathed profile down.
  wall(0.001,-.012,1.08,-.012,blue);
  wall(1.08,-.012,1.11,-.012,gold);
  wall(1.11,-.012,1.305,-.012,dark);
  wall(1.305,-.012,1.407,-.012,bright);
  wall(1.407,-.012,1.53,-.012,dark);
  wall(1.53,-.012,1.64,-.012,silver);
  wall(1.64,-.012,1.704,-.102,gold);
  wall(1.704,-.102,1.704,-.255,dark);
  wall(1.704,-.255,1.68,-.302,bright);
  wall(1.68,-.302,1.68,-.42,blue);
  wall(1.68,-.42,1.48,-.5,silver);
  wall(1.48,-.5,1.14,-1.057,dark);
  wall(1.14,-1.057,1.21,-1.13,gold);
  wall(1.21,-1.13,1.21,-1.184,bright);
  wall(1.21,-1.184,1.06,-1.245,dark);
  for(let i=0;i<n;i+=8){
    wall(1.71,-.136,1.71,-.21,bright,i,i+5);
    wall(1.51,-.47,1.19,-1.017,blue,i,i+5);
    wall(1.51,-.47,1.19,-1.017,silver,i,i+1);
    wall(1.382,-.001,1.66,-.001,i%24===0?gold:blue,i,i+1);
  }
  const block=new T.BoxGeometry();
  function beam(x,y,z,w,h,d,tilt,tint){
    const from=positions.length/3;
    const v=new T.Vector3(),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),tilt*side);
    const {position,normal}=block.attributes;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i);
      v.set(v.x*w,v.y*h,v.z*d).applyQuaternion(q);
      positions.push(v.x+x*side,v.y+y,v.z+z);
      v.fromBufferAttribute(normal,i).applyQuaternion(q);
      normals.push(v.x,v.y,v.z);
      tints.push(tint.r,tint.g,tint.b);
    }
    for(const i of block.index.array)indexes.push(from+i);
  }
  for(const s of [-1,1]){
    beam(1.61,-.77,.68*s,1.39,.31,.29,.45,blue);
    beam(1.63,-.778,.842*s,1.33,.092,.034,.45,bright);
    beam(1.94,-.417,.67*s,.52,.33,.41,0,gold);
    beam(1.56,-.21,.57*s,.61,.173,.213,0,silver);
  }
  block.dispose();
  const g=new T.BufferGeometry();
  for(const [key,data] of [['position',positions],['normal',normals],['color',tints]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,3));
  g.setIndex(indexes);
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.34});
  // Brushed metal catches a cool return from the sky and a warm strip
  // from the arena rail. Use the actual view vector on each camera.
  material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 axis = inverseTransformDirection(normal,viewMatrix);
      vec3 sheen = inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      float rim = .16 + .28*max(0.,axis.y+.28);
      float strip = pow(max(0.,1.-abs(sheen.y-.14)),9.);
      vec3 steel = vec3(.51,.68,.85)*rim + vec3(.58,.65,.76)*strip;
      outgoingLight += vColor.rgb*(steel + .33);
      #include <opaque_fragment>`);
  };
  const housing=new T.Mesh(g,material);
  housing.name='Plateforme de Duel';
  ring.add(housing);
  return ring;
}

// A shadow catcher below the platform also works in Eco, where no
// depth map is allocated. Signed distances keep it independent of the
// output resolution. The LP monitors and wrist platforms have their
// own footprints. No image, second depth pass or framebuffer copy.
export function arenaContact(){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      float box(vec2 a,vec2 size){
        vec2 d=abs(a)-size;
        return length(max(d,0.))+min(0.,max(d.x,d.y));
      }
      void main(){
        vec2 q=vec2(p.x,-p.y)-vec2(.31,-.23);
        float d=box(q,vec2(8.42,10.32));
        d=min(d,box(q-vec2(0.,11.5),vec2(7.23,1.65)));
        d=min(d,box(q+vec2(0.,11.53),vec2(5.1,1.67)));
        d=min(d,length(q-vec2(-10.08,2.37))-1.55);
        d=min(d,length(q-vec2(10.08,-4.41))-1.55);
        float a=.34*(1.-smoothstep(-.44,1.35,d))+.15*(1.-smoothstep(-.4,.15,d));
        gl_FragColor=vec4(.02,.049,.112,a);
      }`});
  const shadow=new T.Mesh(new T.PlaneGeometry(27,30),mat);
  shadow.rotation.x=-Math.PI*.5;
  shadow.position.y=-.629;
  shadow.renderOrder=-2;
  shadow.name='Ombre du plateau';
  return shadow;
}
