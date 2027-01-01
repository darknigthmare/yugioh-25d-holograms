import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';

// One sheet carries the enlarged local card and its projector beam.
// The bevel and the emitter are outside the printed rectangle.
function hologram(texture,hue){
  const u={
    ink:{value:texture},hue:{value:new T.Color(hue)},time:{value:0},
    solved:{value:0},beam:{value:0}
  };
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:u,
    vertexShader:`
      varying vec2 at;
      void main(){
        at=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D ink;
      uniform vec3 hue;
      uniform float time,solved,beam;
      varying vec2 at;
      float flare(float d,float w){
        float r=d/max(w,.57*fwidth(d));
        return 1./(1.+r*r);
      }
      vec4 castLight(vec2 p,vec3 tint){
        float h=clamp(1.+(p.y+2.113)/beam,0.,1.);
        float d=abs(p.x)-mix(.181,1.08,h);
        if(d>.14)discard;
        float thread=.5+.5*cos(31.3*p.x/(.178+h)+sin(.937*time+2.48*h));
        float bar=flare(h-fract(.363*time),.011);
        float line=flare(d,.013)+.36*flare(d+.32,.021);
        float edge=1.-smoothstep(-.216,.066,d);
        float arc=.143*line+.091*bar+.083*pow(thread,7.);
        float alpha=(.049+arc)*edge*(.58+1.04*abs(h-.5));
        return vec4(tint*(1.+arc),alpha);
      }
      vec4 display(vec2 p,vec3 tint){
        vec2 halfCard=vec2(1.24,1.81);
        vec2 d=abs(p)-halfCard;
        float edge=max(d.x,d.y);
        float frame=max(edge-.147,d.x+d.y-.108);
        if(frame>.35)discard;
        vec4 art=texture2D(ink,clamp(.5+.5*p/halfCard,0.,1.));
        float scan=flare(p.y+2.228-4.456*fract(time*.153),.033);
        float corner=smoothstep(-.049,.021,d.x+d.y);
        float crest=flare(frame,.021)+.56*flare(frame+.082,.013);
        float led=flare(frame,.081)*(.49+.17*sin(5.41*p.y+time));
        float sheet=1.-smoothstep(.0,.017,edge);
        float opacity=1.-smoothstep(.021,.311,frame);
        vec3 crystal=mix(tint,vec3(.927,.931,.991),corner);
        vec3 card=art.rgb+tint*.058*scan;
        vec3 color=mix(vec3(.006,.026,.057),card,sheet*art.a);
        color+=crystal*(crest+.627*led)*(1.-.91*sheet);
        return vec4(color,opacity);
      }
      void main(){
        vec3 tint=mix(hue,vec3(1.,.693,.293),solved*.61);
        gl_FragColor=at.y< -2.113?castLight(at,tint):display(at,tint);
        #include <colorspace_fragment>
      }`
  });
  // Make the source texture visible to the shared context-restore pass.
  shader.map=texture;
  const panel=new T.Mesh(new T.PlaneGeometry(3.772,8.26).translate(0,-1.77,.044),shader);
  panel.name='Projection · faisceau et carte';
  return panel;
}

export function projection(scene,place,exhibits){
  const root=new T.Group();
  scene.add(root);
  root.name=place.title+' · Terrain';
  root.visible=false;
  root.position.set(place.x,5.81,place.z);
  const texture=new T.Texture();
  if(globalThis.Image){
    const picture=new Image();
    let disposed=false;
    onExhibitClose(texture,()=>{disposed=true;});
    picture.src=place.src;
    const ready=picture.decode().then(()=>{
      if(disposed)return;
      texture.image=picture;
      texture.needsUpdate=true;
    }).catch(()=>{});
    exhibits?.push(ready);
  }
  texture.colorSpace=T.SRGBColorSpace;
  const panel=hologram(texture,place.hue);
  root.add(panel);
  const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),14);
  root.add(trim);
  const matrix=new T.Matrix4(),tint=new T.Color();
  let n=0;
  function box(x,y,z,w,h,d,c,turn=0){
    matrix.makeRotationZ(turn).scale(scale.set(w,h,d)).setPosition(x,y,z);
    trim.setMatrixAt(n,matrix);
    trim.setColorAt(n++,tint.setHex(c));
  }
  const scale=new T.Vector3(),metal=0x9caec1;
  box(0,-2.163,.057,1.91,.261,.191,0x203552);
  for(const s of [-1,1]){
    box(s*1.399,0,-.021,.067,3.376,.104,metal);
    box(0,s*1.977,-.021,2.251,.065,.096,metal);
    box(s*1.453,0,-.03,.026,2.981,.058,place.hue);
    for(const d of [-1,1]){
      box(s*1.269,d*1.839,-.021,.408,.081,.099,place.hue,-s*d*.785);
    }
  }
  for(const x of [-.546,0,.546])box(x,-2.162,.161,.407,.124,.053,0x354962);
  const u=panel.material.uniforms;
  const face=new T.Plane(),hit=new T.Vector3();
  let sealCount=0;
  return {
    pick(ray){
      if(!root.visible||!ray.intersectPlane(face,hit))return false;
      hit.sub(root.position);
      return hit.y>=-2.315&&hit.y<2.1&&hit.x**2+hit.z**2<1.516**2;
    },
    draw(t,eye,hide,seals){
      const dx=eye.x-place.x,dz=eye.z-place.z;
      const distance=dx*dx+dz*dz;
      root.visible=!hide&&distance<39**2&&distance>2.43**2&&eye.y<24;
      if(!root.visible)return;
      root.position.y=5.81+Math.sin(t*1.65+.083*place.x)*.119;
      root.rotation.y=Math.atan2(dx,dz);
      face.normal.set(dx,0,dz).normalize();
      face.constant=-face.normal.dot(root.position);
      u.time.value=t;
      u.beam.value=root.position.y-2.113;
      // Seals are append-only. A hidden panel catches up when it reappears.
      if(sealCount===(seals?.length??0))return;
      sealCount=seals?.length??0;
      let lit=0;
      for(const [i,id] of place.steps.entries()){
        const on=seals?.includes(id);
        trim.setColorAt(11+i,tint.setHex(on?0xffdd85:0x354962));
        if(on)lit++;
      }
      trim.instanceColor.needsUpdate=true;
      u.solved.value=lit/3;
    }
  };
}
