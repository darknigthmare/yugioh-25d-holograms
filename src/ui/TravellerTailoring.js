import * as T from 'three';

// Rings follow the height, width and depth of each garment. A fourth-
// power profile rounds the corners of panels without losing their flat
// fronts. All actors share the same patterns and dye them per instance.
function pattern(sections,segments,square){
  const vertices=[],faces=[],uv=[],finish=[];
  const round=x=>square?Math.sign(x)*Math.sqrt(Math.abs(x)):x;
  for(const [j,[y,w,front,back,dye,metal,visor=0]] of sections.entries()){
    for(let i=0;i<segments;i++){
      const a=i/segments*Math.PI*2;
      const x=round(Math.sin(a)),z=round(Math.cos(a));
      const mask=visor*Math.max(0,Math.min(1,z*4));
      vertices.push(w*x,y,(front+back)*.5+(front-back)*.5*z);
      finish.push(dye,metal,mask);
      uv.push(x,y);
      if(!j)continue;
      const b=j*segments+i,c=j*segments+(i+1)%segments;
      faces.push(b-segments,c-segments,b,b,c-segments,c);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('finish',new T.Float32BufferAttribute(finish,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

// Sculpt in head coordinates to keep the independently animated eyes,
// speech light, earrings, crests and chin straps in front of the glass.
function helmet(){
  const divisions=16;
  const shell=pattern([
    [-.084,.001,.04,.038,.06,0],
    [-.056,.111,.135,-.096,.09,.2],
    [-.018,.134,.18,-.171,.56,.8],
    [-.008,.141,.184,-.181,.27,.25],
    [.031,.163,.189,-.221,.043,.1],
    [.064,.182,.194,-.239,.04,.3],
    [.084,.194,.207,-.25,.84,.83],
    [.089,.196,.214,-.253,.51,.28,1],
    [.143,.209,.231,-.259,.69,.15,1],
    [.209,.205,.211,-.246,.91,.26,1],
    [.218,.207,.214,-.244,.2,.9],
    [.23,.213,.208,-.24,.97,.78],
    [.243,.216,.182,-.235,.41,.29],
    [.276,.212,.149,-.221,.84,.31],
    [.335,.179,.104,-.185,.74,.3],
    [.391,.089,.034,-.122,.85,.39],
    [.406,.001,-.034,-.036,.72,.3]
  ],divisions,false);
  // Drop the visor over the cheekbones. The two low ridges run from
  // the brow to the nape, so the hero also has relief from behind.
  const pos=shell.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
    if(y>.06&&y<.245&&z>0)pos.setY(i,y-.019*(x/.21)**2);
    if(y>.268&&x>.031&&Math.abs(z)>.078&&Math.min(i%divisions,divisions-i%divisions)%3===1)
      pos.setY(i,y+.011);
  }
  shell.computeVertexNormals();
  // Normalise the pattern to the existing crown pivot and extents.
  return shell.translate(0,-.169,.045).scale(1/.217,1/.254,1/.215);
}

export function tailoredParts(){
  const helmetShell=helmet();
  const panel=pattern([
    [-.501,.001,.04,.03,.18,0],
    [-.481,.519,.502,-.452,.71,.55],
    [-.361,.469,.487,-.486,.47,.12],
    [.268,.537,.559,-.497,.79,.09],
    [.463,.512,.513,-.482,.48,.27],
    [.501,.001,.035,.01,.54,.04]
  ],8,true);
  // Rounded greaves and shoulder pads use the same reinforced leather
  // pattern. The lower lip forms a welt at the sole or rolled sleeve.
  const leather=pattern([
    [-.964,.001,.042,.04,.09,.05],
    [-.961,.829,.833,-.792,.13,.12],
    [-.766,.938,.923,-.868,.62,.47],
    [-.68,.948,.934,-.893,.24,.31],
    [-.488,.993,.975,-.954,.76,.19],
    [.074,.954,.921,-.969,.87,.23],
    [.64,.816,.636,-.832,.68,.34],
    [.898,.591,.399,-.598,.93,.33],
    [.98,.001,-.08,-.09,.84,.55]
  ],10,true);
  const material=new T.MeshStandardMaterial({roughness:.55,metalness:.18});
  material.onBeforeCompile=shader=>{
    const vary='varying vec3 tailoring; varying vec2 stitch;\n';
    shader.vertexShader=vary+'attribute vec3 finish;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n tailoring=finish; stitch=uv;');
    shader.fragmentShader=vary+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float glass=tailoring.z;
        float alloy=tailoring.y;
        vec3 pigment=diffuseColor.rgb;
        float u=abs(stitch.x);
        float edge=1.-smoothstep(.012,.065,abs(u-.718));
        float seam=edge*step(.29,fract(stitch.y*11.));
        diffuseColor.rgb=mix(vec3(.009,.015,.039),pigment,tailoring.x);
        diffuseColor.rgb*=1.-edge*.61;
        diffuseColor.rgb+=seam*vec3(.56,.38,.18);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003,.006,.02),glass);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.66,.21,max(alloy,glass));
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=mix(.06,.68,alloy);
      `)
      .replace('#include <opaque_fragment>',`
        vec3 V=normalize(vViewPosition);
        vec3 R=reflect(-V,normal);
        float rim=1.-max(0.,dot(normal,V));
        float soft=pow(max(0.,R.y),3.);
        float gleam=1.-smoothstep(.015,.059,abs(R.y-.56+.18*R.x));
        outgoingLight+=glass*(vec3(.02,.043,.09)*soft+vec3(.021,.071,.105)*gleam
          +vec3(.02,.13,.19)*rim*rim);
        outgoingLight+=alloy*(pigment+.2)*(.09+gleam*.35+soft*.17)*(1.-glass);
        #include <opaque_fragment>
      `);
  };
  return {helmet:helmetShell,panel,leather,material};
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
  };
}
