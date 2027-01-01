import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';
import { cityLetters } from './StarMedia.js';

const tau=Math.PI*2;

// A single strip of pleated paper around the wire frame. The same ink is
// printed on both sides so the walk back from the workshop stays legible.
function paper(eco){
  const canvas=globalThis.document?.createElement('canvas'),pen=canvas?.getContext('2d');
  if(!pen)return null;
  const k=eco?.5:1;
  canvas.width=768*k;canvas.height=192*k;
  pen.scale(k,k);
  pen.fillStyle='#fff9e2';pen.fillRect(0,0,768,192);
  const texture=new T.CanvasTexture(canvas);
  texture.name='Port · lampions en papier';
  texture.colorSpace=T.SRGBColorSpace;
  function paint(jp){
    for(let i=0;i<3;i++){
      const x=256*i;
      pen.fillStyle=['#a61326','#e05620','#f7bc6c'][i];pen.fillRect(x,0,256,192);
      const tint=pen.createRadialGradient(x+128,96,39,x+128,96,149);
      tint.addColorStop(0,['#f3352b','#ffa34f','#fffad4'][i]);tint.addColorStop(1,'#75281a58');
      pen.fillStyle=tint;pen.fillRect(x,0,256,192);
      for(const u of [x+64,x+192]){
        const ink=i===2?'#3b1a21':'#fff4d9';
        pen.fillStyle=ink;
        pen.font='700 '+(jp?48:37)+'px '+(jp?'CityJP, ':'')+'serif';
        pen.textAlign='center';pen.textBaseline='middle';
        const glyphs=jp?['決闘','大会','港'][i]:['DU','EL','M'][i];
        for(let j=0;j<glyphs.length;j++)pen.fillText(glyphs[j],u,96+(j-(glyphs.length-1)/2)*47,54);
        for(const y of [26,164])pen.fillRect(u-59,y,118,2);
      }
      for(let j=0;j<192;j+=9){
        pen.fillStyle='#6b1a0b50';pen.fillRect(x,j,256,2);
        pen.fillStyle='#ffffe337';pen.fillRect(x,j+2,256,2);
      }
    }
    texture.needsUpdate=true;
  }
  let closed=false;
  onExhibitClose(texture,()=>{closed=true;});
  cityLetters().then(jp=>{if(!closed)paint(jp);});
  return texture;
}

export function paperLanterns(scene,eco,lights){
  const profile=[[-.41,.03],[-.41,.116],[-.334,.116],[-.323,.151],[-.255,.217],
    [-.118,.261],[.118,.261],[.255,.217],[.323,.151],[.334,.116],[.41,.116],[.41,0]];
  const wire=eco?profile.filter((_,i)=>![2,4,7,9].includes(i)):profile;
  const geometry=new T.LatheGeometry(wire.map(([y,r])=>new T.Vector2(r,y)),eco?6:11);
  const material=new T.MeshBasicMaterial({map:paper(eco),toneMapped:false});
  const time={value:0},night={value:0};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{time,night});
    shader.vertexShader=`uniform float time,night;
      varying vec2 pleat;
`+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 p=instanceMatrix[3].xyz;
        float sway=.102*sin(time*1.6+p.z*.46+p.x*.72);
        transformed.x+=sway*(.41-position.y);
        float diffuse=.57+.43*dot(normal.xz,vec2(.55,-.84));
        pleat=vec2(position.y,mix(.68+.28*diffuse,1.14,night));
        #ifdef USE_MAP
          float cell=mod(floor(13.*(p.x+p.z)),3.);
          vMapUv=vec2((cell+uv.x)/3.,.5+position.y*1.38);
        #endif`);
    shader.fragmentShader='varying vec2 pleat;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 c=abs(pleat.x)>.329?vec3(.035,.021,.022):
          diffuseColor.rgb*pleat.y*(1.17-3.1*pleat.x*pleat.x);
        diffuseColor.rgb=c+vec3(.012,.006,.003);
      `);
  };
  const batch=new T.InstancedMesh(geometry,material,lights.length),m=new T.Matrix4();
  batch.name='Port · lampions suspendus';
  for(const [i,[x,y,z]] of lights.entries())batch.setMatrixAt(i,m.makeRotationY(.64+.091*i).setPosition(x,y,z));
  scene.add(batch);
  return (t,dusk,eye)=>{
    batch.visible=Math.abs(eye.x+120)<68&&Math.abs(eye.z)<66;
    time.value=t;
    night.value=dusk;
  };
}
