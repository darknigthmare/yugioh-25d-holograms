import * as T from 'three';

// One physical ring per link announced by the core. Alternate planes make
// the oval links interlock. One instanced draw, including the metal rims.
export function chainProjection(parent,eco){
  const geometry=new T.TorusGeometry(.164,.032,eco?8:12,eco?24:40);
  geometry.scale(.93,1.42,1);
  const material=new T.ShaderMaterial({
    toneMapped:false,
    vertexShader:`
      varying vec3 tint, n, sight;
      void main(){
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
        n=normalMatrix*mat3(instanceMatrix)*normal;
        tint=instanceColor;
        sight=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 tint, n, sight;
      void main(){
        vec3 N=normalize(n),V=normalize(sight);
        vec3 r=reflect(-V,N);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),2.);
        float key=smoothstep(.55,.65,r.y)-smoothstep(.76,.88,r.y);
        float strip=pow(max(0.,1.-abs(r.y*.8+r.x*.45+.22)),10.);
        vec3 c=tint*(.16+.42*max(N.z,0.)+1.6*fresnel+.55*strip);
        c+=vec3(.98,.94,.87)*(1.7*key+strip*.98);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const links=new T.InstancedMesh(geometry,material,5);
  links.name='Club · Maillons';
  links.count=0;
  links.frustumCulled=false;
  links.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(links);
  const pose=new T.Object3D(),color=new T.Color();
  let last,previous;
  return function update(row,active,t){
    links.visible=!!row?.length;
    if(!links.visible)return;
    const count=links.count=Math.min(5,row.length);
    const recolor=last!==active||previous!==row;
    for(let i=0;i<count;i++){
      const link=row[i],denied=link.negated||link.disabled;
      const offset=i-(count-1)*.5;
      const sway=denied?.06:.065*Math.sin(t*1.67-i*.46);
      pose.position.set(1.05+(.051*sway)-.03*offset*offset,.04-.39*offset,.21);
      pose.rotation.set(0,i%2?.88+sway:-.35+sway,.14*offset+sway);
      pose.updateMatrix();
      links.setMatrixAt(i,pose.matrix);
      if(recolor){
        color.setHex(denied?0xff4376:link.controller?0xffb16e:0x5df7ff);
        color.multiplyScalar(active===link.number?1.85:link.solved?.44:.97);
        links.setColorAt(i,color);
      }
    }
    links.instanceMatrix.needsUpdate=true;
    if(recolor){
      links.instanceColor.needsUpdate=true;
      previous=row;
      last=active;
    }
  };
}
