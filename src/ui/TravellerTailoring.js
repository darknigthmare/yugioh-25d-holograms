import * as T from 'three';
import { fresnel,relief,fibre } from './StarSurfaceResponse.js';

// Standard campaign hems retain the physical Three.js light path. Feed
// the woven pattern to direct and environment light before the final
// thread glint. Compact and distant hems keep the plain Lambert path.
function movingFabric(shader){
  if(!shader.fragmentShader.includes('#include <roughnessmap_fragment>'))return;
  shader.fragmentShader=fresnel+relief+fibre+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 phase=vec2(garment.x+.19*garment.y,garment.y-.07*garment.x)*vec2(627.,861.);
      vec3 fabric=surfaceWeave(phase,surfaceFilter(fwidth(phase)));
      float cord=1.-smoothstep(.004,.016,abs(garment.y-.046));
      roughnessFactor=clamp(roughnessFactor-.131+fabric.z-.271*cord,.213,1.);
    `)
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 warp=surfaceAxis(normal,dFdx(-vViewPosition),dFdy(-vViewPosition),
        vec2(dFdx(garment.x),dFdy(garment.x)));
      normal=surfaceNormal(normal,warp,fabric.xy);
    `)
    .replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      float glint=surfaceFresnel(dot(eye,normal),.036);
      outgoingLight+=glint*vec3(.039,.071,.113);
      #if NUM_DIR_LIGHTS > 0
        vec3 lamp=directionalLights[0].direction;
        vec3 halfVector=normalize(eye+lamp+vec3(.00001));
        float pick=surfaceSheen(normal,warp,halfVector,roughnessFactor);
        float reflection=pick*max(0.,dot(normal,lamp))*(1.-roughnessFactor);
        outgoingLight+=reflection*directionalLights[0].color*(.173*diffuseColor.rgb+.024);
      #endif
      #include <opaque_fragment>
    `);
}

// Stamped settings with a dark bevel, central enamel and a specular lip.
// All three patterns share the same close-up material and instance tint.
export function tailoredParts(){
  function setting(radius,sides){
    const position=[],color=[],index=[];
    for(const [j,[r,z,dye]] of [[.85,-.7,.32],[1,0,.81],[radius,.48,1],[radius*.74,.51,.36],[.01,.71,.64]].entries()){
      for(let i=0;i<sides;i++){
        const angle=i*Math.PI*2/sides;
        position.push(r*Math.sin(angle),r*Math.cos(angle),z);
        color.push(dye,dye,dye);
        if(!j)continue;
        const a=j*sides+i,b=j*sides+(i+1)%sides;
        index.push(a-sides,a,b,a-sides,b,b-sides);
      }
    }
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(position,3));
    mesh.setAttribute('finish',new T.Float32BufferAttribute(color,3));
    mesh.setIndex(index);
    mesh.computeVertexNormals();
    return mesh;
  }
  const material=new T.MeshStandardMaterial({roughness:.27,metalness:.31,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 finish;\n'+shader.vertexShader.replace(
      '#include <color_vertex>','#include <color_vertex>\n vColor*=finish;');
  };
  return {material,setting:setting(.75,8),clasp:setting(.82,6),stud:setting(.76,4)};
}

// Sewn side inserts, vent and double hem of the long jackets. The outer
// surface faces -Z in the rest pose. The underside reveals a dark lining.
export function trimCoat(cloth){
  cloth.material.onBeforeCompile=shader=>{
    shader.uniforms.border={value:cloth.userData.braid};
    shader.uniforms.coat={value:cloth.userData.thread};
    const uv='varying vec2 garment;\n';
    shader.vertexShader=uv+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n garment=uv;');
    shader.fragmentShader=uv+`
      uniform vec3 border,coat;
      float stitch(float distance,float width,float aa){
        return 1.-smoothstep(width-aa,width+aa,abs(distance));
      }
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float u=abs(2.*garment.x-1.);
        float y=garment.y;
        float aa=clamp(.65*(fwidth(u)+fwidth(y)),.001,.041);
        float cut=.531-.126*y+.023*cos(y*3.);
        float seam=u-cut;
        float gloss=stitch(seam+.023,.006,aa);
        float side=smoothstep(-aa,aa,seam);
        float center=stitch(u,.006,aa);
        float inset=1.-smoothstep(.012,.068,abs(seam));
        float piped=stitch(u-.023,.004,aa)*(1.-smoothstep(.46,.51,y));
        float pleat=u+.07*y;
        float shadow=stitch(pleat-.192,.046,aa);
        vec3 base=diffuseColor.rgb*(1.17-.26*shadow+.18*cos(22.*pleat));
        base*=1.-.52*side-.31*inset-.59*center;
        base+=coat*(1.36*gloss+.96*piped);
        float hem=stitch(y-.046,.007,aa);
        float edging=stitch(u-.943,.015,aa);
        float vent=stitch(seam-.052,.012,aa);
        base=mix(base,border,.48*hem+.19*vent+.26*edging);
        float pocket=y-.43*u;
        float welt=1.-smoothstep(-aa,aa,max(max(.54-u,u-.90),abs(pocket-.333)-.032));
        float zip=1.-smoothstep(-aa,aa,max(max(.565-u,u-.90),abs(pocket-.342)-.008));
        base*=1.-.69*welt;
        base+=border*.45*zip;
        diffuseColor.rgb=gl_FrontFacing?base*.39:base;
      `)
      .replace('#include <opaque_fragment>',`
        float facing=clamp(dot(normalize(vViewPosition),normal),0.,1.);
        float rim=pow(1.-facing,2.);
        float light=smoothstep(-.4,.51,dot(normal,vec3(-.408,.612,.677)));
        outgoingLight=mix(outgoingLight,diffuseColor.rgb,.21);
        outgoingLight+=rim*(vec3(.039,.071,.122)+border*.093*light);
        #include <opaque_fragment>
      `);
    movingFabric(shader);
  };
}

// Hand-sewn piping and an eight-point compass fixed to the woven UVs, so
// the emblem follows the folds and never needs another animated mesh.
export function embroider(cloth){
  cloth.material.onBeforeCompile=shader=>{
    shader.uniforms.braid={value:cloth.userData.braid};
    shader.uniforms.enamel={value:cloth.userData.enamel};
    const uv='varying vec2 garment;\n';
    shader.vertexShader=uv+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n garment=uv;');
    shader.fragmentShader=uv+'uniform vec3 braid,enamel;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=abs(vec2(garment.x-.5,(garment.y-.368)*1.46));
        float a=max(p.x,p.y),b=min(p.x,p.y);
        float spoke=min(a+3.33*b,1.16*(.707*(a+b)+2.35*(a-b)));
        float aa=clamp(fwidth(p.x)+fwidth(p.y),.004,.055);
        float border=abs(p.x-.423);
        float fleck=smoothstep(.04,.11,fract(garment.y*25.));
        float edge=1.-smoothstep(.004,.006+aa,border);
        float rhombus=abs(p.x+p.y-.269);
        float frame=1.-smoothstep(.003,.009+aa,rhombus);
        float crest=1.-smoothstep(.191,.204+aa,spoke);
        float heart=1.-smoothstep(.044,.045+aa,p.x+p.y);
        diffuseColor.rgb*=1.-.49*frame;
        diffuseColor.rgb=mix(diffuseColor.rgb,braid,max(crest,edge*fleck));
        diffuseColor.rgb=mix(diffuseColor.rgb,enamel,max(heart,.78*frame));
      `);
    movingFabric(shader);
  };
}
