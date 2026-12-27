import * as T from 'three';

// A twig carries five folded leaves with a raised midrib. They share the
// same geometry on the pines, flowering trees and flower beds.
export function leafSpray(){
  const p=[],tints=[];
  for(let i=0;i<5;i++){
    const a=2.4*i,r=.43+.19*Math.sin(i*1.35),b=.122+.047*Math.cos(i*.79);
    const origin=[.063*Math.cos(a),.18*i-.32,.063*Math.sin(a)];
    const reach=origin[1]+.28+.055*Math.sin(i);
    const tip=[r*Math.cos(a),reach,r*Math.sin(a)];
    const edge=d=>[.58*tip[0]-d*b*Math.sin(a),origin[1]+.068,.58*tip[2]+d*b*Math.cos(a)];
    for(const v of [origin,edge(1),tip,origin,tip,edge(-1)])p.push(...v);
    for(const value of [.61,.9,1.52,.62,1.52,1.03])tints.push(value,value,value*.98);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geo.computeVertexNormals();
  return geo;
}

// The shader moves the entire twig in phase with its supporting bough.
// Ambient light filters through the leaves near the edge of each crown.
export function canopy(time,weather,eco,sprays=false){
  const m=new T.MeshStandardMaterial({roughness:.92,flatShading:true,vertexColors:sprays,
    side:sprays?T.DoubleSide:T.FrontSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.uniforms.leafNoise=weather;
    shader.vertexShader='uniform float windTime; varying vec3 branch;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 anchor=instanceMatrix[3].xyz;
      float breeze=sin(windTime*1.72+anchor.x*.54+anchor.z*.32);
      transformed.x+=.107*breeze*(1.+position.y);
      transformed.y+=.038*cos(windTime*2.7+anchor.z);
      branch=(instanceMatrix*vec4(position,1.)).xyz;
    `);
    if(eco)return;
    shader.fragmentShader='uniform sampler2D leafNoise; varying vec3 branch;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=(branch.xz+branch.y*vec2(.57,.84));
        vec4 vein=texture2D(leafNoise,st*.28);
        float fleck=smoothstep(.42,.64,vein.r+.126*(vein.g-.5));
        diffuseColor.rgb*=.71+.44*fleck;
      `).replace('#include <opaque_fragment>',`
        float lightThrough=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
        outgoingLight+=diffuseColor.rgb*(.18+.17*fleck)*lightThrough;
        #include <opaque_fragment>
      `);
  };
  return m;
}
