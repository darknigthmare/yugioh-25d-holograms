import * as T from 'three';
import { fresnel,relief,transmission,fibre } from './StarSurfaceResponse.js';

export const cloth=0,alloy=1,enamel=2,skin=3,hair=4,ink=5,eye=6,display=7,leather=8,edge=9,bay=10;
export const yoke=15,denim=16,raglan=17,webbing=18,core=19;
export const tailoring=20,suiting=21,facing=22;
const tau=Math.PI*2;
const {lerp}=T.MathUtils;
export function dye(color,factor){
  const c=x=>Math.min(255,Math.round((x&255)*factor));
  return c(color>>16)<<16|c(color>>8)<<8|c(color);
}

// One draw per visible actor. Each piece is authored in joint coordinates,
// then sewn to one or two joints in the rest pose. Smooth seams at the
// elbow, knee and collar survive very different poses on the same pattern.
export function pattern(level){
  // Pre-size the working buffers to avoid repeated growth of boxed arrays
  // on the first frame of a cutscene. Only the occupied range survives.
  const limit=[1280,5120,16384][level];
  const positions=new Float32Array(3*limit),paint=new Uint8Array(4*limit);
  const tex=new Uint16Array(2*limit),joints=new Uint8Array(4*limit),weights=new Uint8Array(4*limit);
  const indices=new Uint16Array(6*limit);
  let count=0,length=0,underlay=0;
  // Hidden cap and rear layers sit behind most of the close silhouette.
  // Submit them last, letting early depth rejection skip their shading.
  // Vertex order, normal accumulation and triangle winding stay intact.
  function underHair(){underlay=length;}
  const low=level===0,fine=level===2;
  const n=(a,b,c)=>level===0?a:level===1?b:c;
  function point(b,x,y,z,color,surface=cloth,u=0,v=0,mix=b,t=0){
    const i=count++,origin=b.userData.origin;
    positions[i*3]=origin.x+x;
    positions[i*3+1]=origin.y+y;
    positions[i*3+2]=origin.z+z;
    paint[i*4]=color>>16;
    paint[i*4+1]=color>>8;
    paint[i*4+2]=color;
    paint[i*4+3]=surface;
    tex[i*2]=T.DataUtils.toHalfFloat(u);
    tex[i*2+1]=T.DataUtils.toHalfFloat(v);
    joints[i*4]=b.userData.index;
    joints[i*4+1]=mix.userData.index;
    const w=Math.round(255*t);
    weights[i*4]=255-w;
    weights[i*4+1]=w;
    return i;
  }
  function triangle(a,b,c){
    indices[length++]=a;
    indices[length++]=b;
    indices[length++]=c;
  }
  function quad(a,b,c,d){
    triangle(a,b,c);
    // Both halves use the same last vertex for the flat surface finish.
    if(d!==undefined)triangle(d,a,c);
  }
  // [elevation, lateral and forward offsets, radii, colour, finish,
  // optional second bone, influence and local joint]. A single profile
  // can cross several joints without opening a seam at a bent elbow.
  function rings(b,rows,sides=n(5,8,12),shape,covered){
    const first=count;
    let prev;
    for(const [j,[y,x,z,w,d,c,k,other,ratio,local=b]] of rows.entries()){
      const start=count;
      for(let i=0;i<sides;i++){
        const a=i*tau/sides;
        const p=x+w*Math.sin(a),q=z+d*Math.cos(a);
        if(shape)shape(local,p,y,q,c,k,other,ratio,a,j);
        else point(local,p,y,q,c,k,i/sides,j/(rows.length-1),other,ratio);
        if(!j||covered?.(a,y))continue;
        const next=(i+1)%sides;
        quad(prev+i,prev+next,start+next,start+i);
      }
      prev=start;
    }
    return first;
  }
  // A cut piece is double-sided. Winding is consistent on its two faces.
  function patch(b,path,color,surface=cloth){
    const first=count;
    for(const [i,[x,y,z,u,v]] of path.entries()){
      point(b,x,y,z,color,surface,u,v);
      if(i>=2)triangle(first,first+i-1,first+i);
    }
  }
  function strip(b,path,color,surface=cloth){
    const first=count;
    for(const [i,[left,right,c=color]] of path.entries()){
      const j=first+i*2;
      point(b,...left,c,surface,0,i/(path.length-1));
      point(b,...right,c,surface,1,i/(path.length-1));
      if(i)quad(j-2,j-1,j+1,j);
    }
  }
  // A beveled relief stamped from an XY outline, e.g. a buckle or card bay.
  function relief(b,outline,z,height,color,surface=alloy,rim=.89,back=true){
    const base=count,size=outline.length;
    let x=0,y=0;
    for(const [px,py] of outline){x+=px/size;y+=py/size;}
    for(const [px,py] of outline)point(b,px,py,z,dye(color,.67),surface);
    for(const [i,[px,py]] of outline.entries()){
      const j=(i+1)%size;
      point(b,lerp(x,px,rim),lerp(y,py,rim),z+height,color,surface);
      quad(base+i,base+j,base+j+size,base+i+size);
    }
    patch(b,outline.map(([px,py])=>[lerp(x,px,rim),lerp(y,py,rim),z+height]),color,surface);
    if(back)patch(b,outline.map(([px,py])=>[px,py,z]).reverse(),dye(color,.52),surface);
  }
  function disc(b,x,y,z,w,h,color,surface=alloy,segments=n(5,9,16),rotation=0){
    const start=point(b,x,y,z,color,surface);
    for(let i=0;i<segments;i++){
      const a=i*tau/segments+rotation;
      point(b,x+w*Math.cos(a),y+h*Math.sin(a),z,color,surface);
      triangle(start,start+1+i,start+1+(i+1)%segments);
    }
  }
  function geometry(articulated=true){
    const geo=new T.BufferGeometry();
    if(count>limit||length>indices.length)throw new RangeError('Traveller mesh exceeds its detail budget');
    const order=new Uint16Array(length);
    order.set(indices.subarray(underlay,length));
    if(underlay)order.set(indices.subarray(0,underlay),length-underlay);
    geo.setIndex(new T.BufferAttribute(order,1));
    geo.setAttribute('position',new T.BufferAttribute(positions.slice(0,count*3),3));
    geo.setAttribute('pigment',new T.BufferAttribute(paint.slice(0,count*4),4));
    if(!articulated){
      geo.computeVertexNormals();
      return geo;
    }
    // Area-weighted vertex normals. Accumulate in 32 bits and pack
    // directly into the normalized attribute used by the skin shader.
    const accumulated=new Float32Array(count*3);
    for(let i=0;i<length;i+=3){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
      const x=positions[c]-positions[b],y=positions[c+1]-positions[b+1],z=positions[c+2]-positions[b+2];
      const u=positions[a]-positions[b],v=positions[a+1]-positions[b+1],w=positions[a+2]-positions[b+2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
      for(let j=0;j<3;j++){
        const p=3*indices[i+j];
        accumulated[p]+=nx;
        accumulated[p+1]+=ny;
        accumulated[p+2]+=nz;
      }
    }
    const normal=new T.Int8BufferAttribute(count*3,3,true);
    for(let i=0;i<accumulated.length;i+=3){
      const x=accumulated[i],y=accumulated[i+1],z=accumulated[i+2];
      const k=127/(Math.sqrt(x*x+y*y+z*z)||1);
      normal.array[i]=Math.round(x*k);
      normal.array[i+1]=Math.round(y*k);
      normal.array[i+2]=Math.round(z*k);
    }
    const uv=new T.Float16BufferAttribute(tex.subarray(0,count*2),2);
    geo.setAttribute('normal',normal);
    geo.setAttribute('uv',uv);
    geo.setAttribute('skinIndex',new T.BufferAttribute(joints.slice(0,count*4),4));
    geo.setAttribute('skinWeight',new T.BufferAttribute(weights.slice(0,count*4),4,true));
    return geo;
  }
  return {low,fine,n,point,quad,rings,strip,patch,relief,disc,geometry,underHair};
}

// The jacket uses the same authored panel coordinates at all distances.
// Pick up the turned edge of each lapel on the detailed material.
const tailored=/* glsl */`
  vec3 lapel(vec2 uv,vec3 fabric){
    float u=uv.x;
    float aa=clamp(.65*fwidth(u),.004,.145);
    float bevel=smoothstep(.011,.213,u);
    float piping=stitch(u-.884,.018,aa);
    float seam=stitch(u-.817,.042,aa);
    float t=uv.y*47.;
    float dash=smoothstep(.13,.41,fract(t))*(1.-smoothstep(.19,.62,fwidth(t)));
    fabric*=.671+.439*bevel-.257*seam-.36*smoothstep(.904,1.,u);
    return fabric+(.71+.4*dash)*piping*(vec3(.014,.019,.027)+.321*fabric);
  }
  vec3 blazer(vec2 uv,vec3 fabric){
    float u=abs(uv.x-.5);
    float aa=clamp(.47*fwidth(u)+.32*fwidth(uv.y),.0009,.025);
    float shoulder=uv.y-.378-.029*sin(14.*u);
    float dart=u-.137-.163*uv.y;
    float seam=min(abs(dart),min(u,abs(shoulder)));
    float tape=stitch(seam-.005,.0013,aa);
    float pleat=dart+.033*uv.y;
    float fold=cos(39.*pleat);
    float waist=1.-smoothstep(.168,.336,uv.y);
    float gather=sin(85.*uv.y+21.*u)*smoothstep(.149,.296,u)*waist;
    fabric*=1.-.41*stitch(seam,.003,aa)+.086*fold+.093*gather;
    return fabric+tape*(.37*fabric+vec3(.007,.009,.012));
  }
  vec3 sleeveSeam(vec2 uv,vec3 fabric){
    float aa=clamp(.22*fwidth(uv.x)+.5*fwidth(uv.y),.0009,.021);
    float dart=.147*(uv.x-.24)+.006*sin(21.*uv.y);
    float pocket=uv.y+.134+.048*(uv.x-.5);
    float seam=min(abs(dart),abs(pocket));
    float fold=uv.y+.347+.092*(uv.x-.61);
    float bend=1.-smoothstep(.024,.121,abs(fold));
    float ripple=.134*sin(144.*fold)+.114*cos(67.*fold+.3);
    fabric*=1.+bend*ripple-.32*stitch(seam,.0027,aa);
    return fabric+stitch(seam-.005,.0011,aa)*(.301*fabric+.009);
  }
`;

// Patterns bind a vertex to two joints at most. Keep Three's normal and
// shadow transforms intact while avoiding the two unused matrix fetches.
const skinJoints=/* glsl */`
  #ifdef USE_SKINNING
    mat4 boneMatX=getBoneMatrix(skinIndex.x);
    mat4 boneMatY=skinWeight.y>0.?getBoneMatrix(skinIndex.y):mat4(0.);
    const mat4 boneMatZ=mat4(0.);
    const mat4 boneMatW=mat4(0.);
  #endif
`;

// Evaluate the fibre slopes and roughness while still in the normal
// stage. Three lights the perturbed surface before the ink wash below.
const materialMaps=/* glsl */`
  vec3 warp=nap;
  vec3 textureResponse=vec3(0.);
  float microRoughness=.69;
  float fiber=uvDetail.x;
  if(k==4.&&uvDetail.x>-1.5){
    fiber+=.034*sin(6.*uvDetail.y+.34*uvDetail.x);
    float fine=1.-smoothstep(.008,.045,fwidth(fiber));
    textureResponse.x=.058*sin(151.*fiber)*fine;
    microRoughness=.359+textureResponse.x;
    normal=surfaceNormal(normal,warp,textureResponse.xy);
  }else if(k==0.||k==8.||k>=15.&&k!=19.){
    vec2 grain=vec2(weave.x+.79*weave.z,weave.y+.46*weave.x);
    vec2 phase=grain*vec2(1067.,1382.);
    textureResponse=surfaceWeave(phase,surfaceFilter(fwidth(phase)));
    if(k==22.||k==8.||k==18.)microRoughness=.425;
    microRoughness+=textureResponse.z;
    normal=surfaceNormal(normal,warp,textureResponse.xy);
  }
  #if NUM_DIR_LIGHTS > 0
    vec3 lamp=directionalLights[0].direction;
    vec3 lampColor=min(vec3(1.23),directionalLights[0].color*.34);
  #else
    vec3 lamp=vec3(-.408,.612,.677);
    vec3 lampColor=vec3(.46,.484,.527);
  #endif
`;

const skinLight=/* glsl */`
  // The earlobe has a thinner profile than the cheek or the palm. The
  // warm transmitted edge is multiplied by the character's own skin dye.
  float thin=.136;
  if(uvDetail.x<-.5)thin=.991;
  else if(uvDetail.x>3.&&uvDetail.x<4.875)thin=.28+.38*smoothstep(.02,.81,uvDetail.y);
  else if(uvDetail.x>1.5&&weave.z>.125){
    float bridge=ring((vec2(abs(weave.x),uvDetail.y)-vec2(.0,.038))*vec2(1.,.758),.013,.018);
    thin+=.34*bridge;
  }
  vec3 scatter=surfaceScatter(base*vec3(.694,.215,.173),normal,V,lamp,thin);
  float direct=max(0.,dot(normal,lamp));
  float lightSide=smoothstep(-.23,.54,dot(normal,lamp));
  float specular=max(0.,8.*dot(normal,H)-7.);
  specular*=specular*specular;
  outgoingLight*=mix(vec3(.981,.908,.882),vec3(1.,1.012,1.),lightSide);
  outgoingLight+=lampColor*(scatter+(.069+.133*fresnel)*specular*direct);
`;

const strandLight=/* glsl */`
  // Two anisotropic lobes follow the curve of each strand. A secondary
  // reflection in the hair dye survives a backlit close-up.
  float localKey=smoothstep(-.38,.69,dot(normal,lamp));
  float shine=surfaceSheen(normal,warp,H,microRoughness);
  float hazy=surfaceSheen(normal,warp,H,.617);
  vec3 tint=mix(vec3(.34,.459,.66),base,.69);
  float threads=clamp(.467+7.86*textureResponse.x,.216,.997);
  outgoingLight+=lampColor*(shine*vec3(.095,.092,.127)*threads+.263*hazy*tint)*localKey;
  outgoingLight+=fresnel*(cool*.072+.108*lampColor*(.188+.812*localKey));
`;

const clothLight=/* glsl */`
  float highlight=surfaceSheen(normal,warp,H,microRoughness);
  float silk=1.-microRoughness;
  float direct=max(0.,dot(lamp,normal));
  vec3 threadColor=mix(vec3(.049,.064,.083),base,.63);
  outgoingLight*=1.+.5*textureResponse.z;
  outgoingLight+=lampColor*threadColor*highlight*silk*(.26+1.236*direct);
  outgoingLight+=fresnel*cool*.118;
`;

// Upper and lower light break differently on skin and painted fabric. The
// coloured sky and the spot on the arena still tint both. Vertex paint is
// authored in sRGB. Three applies exposure and the campaign's final curve.
export function wardrobeMaterial(iris,eco=false){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide});
  m.customProgramCacheKey=()=>eco?'duelist-lite':'duelist-fibre';
  const controls=m.userData={
    iris:{value:new T.Color(iris)},look:{value:new T.Vector2()},lids:{value:new T.Vector2(1,1)},life:{value:8000},
    voice:{value:new T.Vector4(1,0,0,0)},strain:{value:new T.Vector2()},
    pads:{value:new Float32Array(5)},consoleLight:{value:new T.Vector2()},
    glove:{value:new T.Color(0x63293d)},seam:{value:new T.Color(0xfac477)}
  };
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,controls);
    // Interpolate colour across a cuff, never the finish identifier.
    const vary='varying vec3 dye; flat varying float finish; varying vec2 uvDetail; varying vec3 weave;\n'+
      (eco?'':'varying vec3 nap;\n');
    shader.vertexShader=vary+'attribute vec4 pigment;\n'+shader.vertexShader
      .replace('#include <skinbase_vertex>',skinJoints).replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        dye=pow(pigment.rgb/255.,vec3(2.2));
        finish=pigment.a;
        uvDetail=uv;
        weave=position;
        ${eco?'':`
        nap=finish==4.?vec3(3.84*position.x,5.1*(position.y-1.855),4.21*(position.z-.022)):
          vec3(-.119,1.,.092);
        #ifdef USE_SKINNING
          nap=mat3(skinMatrix)*nap;
        #endif
        nap=mat3(modelViewMatrix)*nap;
        nap-=vNormal*dot(nap,vNormal);
        nap=normalize(nap+vec3(.00001));`}
      `);
    shader.fragmentShader=vary+fresnel+(eco?'':relief+transmission+fibre)+`
      uniform vec3 iris,glove,seam;
      uniform vec2 look,lids,consoleLight,strain;
      uniform vec4 voice;
      uniform float life,pads[5];
      float ring(vec2 p,float r,float a){
        return 1.-smoothstep(r-a,r+a,length(p));
      }
      // Conceal the iris under either eyelid. A dark limbal ring, a pair
      // of catchlights and a lower caustic remain legible as the gaze moves.
      vec3 gaze(vec2 p){
        float openness=weave.x<0.?lids.x:lids.y;
        // Close to an ink stroke at impact or in a blink. A visible
        // sliver of iris under a closed lid reads as a vacant stare.
        if(openness<.129)return vec3(.022,.007,.013);
        p.y*=openness;
        vec2 q=(p-look)*vec2(1.364,1.184);
        float aa=clamp(fwidth(q.x)+fwidth(q.y),.016,.26)*.46;
        float r=length(q);
        float lid=smoothstep(.028,.282,p.y+.421*p.x*p.x);
        float edge=smoothstep(.36,.53,abs(p.x));
        vec3 white=mix(vec3(.993,.931,.945),vec3(.285,.227,.393),lid);
        white=mix(white,vec3(.623,.334,.328),.71*edge);
        float angle=atan(q.y,q.x);
        float ray=.5+.5*cos(angle*35.+27.*r+2.6*cos(angle*6.));
        float threads=.42*ray+.23*cos(angle*13.-9.*r)+.32*sin(angle*56.-31.*r);
        float detail=1.-smoothstep(.018,.056,aa);
        float lens=1.-smoothstep(-.36,.15,q.y);
        vec3 pigment=iris*(.394+1.37*lens+.524*threads*detail);
        pigment+=vec3(.29,.184,.078)*ring((q+vec2(.01,.25))*vec2(1.,1.91),.144,.063);
        pigment=mix(pigment,vec3(.012,.009,.038),smoothstep(.314-aa,.358+aa,r));
        pigment=mix(pigment,vec3(.009,.004,.026),smoothstep(-.041,.318,q.y)*.823);
        float collarette=1.-smoothstep(.001,.014+aa,abs(length(q*vec2(1.13,.887))-.198));
        pigment+=iris*collarette*(.293+.51*lens);
        float pupil=.188-.028*strain.x+.021*strain.y;
        pigment=mix(pigment,vec3(.005,.003,.019),ring(q*vec2(1.138,.909),pupil,aa));
        float wet=ring((q+vec2(.049,.18))*vec2(.61,2.6),.072,aa);
        pigment+=vec3(.066,.081,.114)*wet;
        vec2 glint=q+look*.33;
        // Thin bands of sky in the upper cornea. Anchor the glints to
        // the key light, so they slide across the iris during a saccade.
        float arc=glint.y+.73*glint.x*glint.x+.24*glint.x;
        float band=1.-smoothstep(.017,.039+aa,abs(arc-.202));
        pigment+=vec3(.08,.128,.211)*band*detail*(1.-smoothstep(.17,.33,glint.x));
        pigment+=1.96*ring((glint-vec2(-.137,.134))*vec2(.967,1.136),.076,aa);
        pigment+=.83*ring(glint-vec2(.168,-.147),.037,aa);
        pigment+=.84*detail*ring(glint-vec2(-.053,.188),.029,aa);
        pigment+=.74*detail*ring(glint-vec2(-.079,-.26),.018,aa);
        vec3 eye=mix(white,pigment,ring(q,.397,aa));
        return mix(vec3(.019,.007,.013),eye,smoothstep(.129,.28,openness));
      }
      vec3 lips(vec3 skin,vec2 p){
        float x=p.x/(.0219*voice.x);
        float aa=clamp(fwidth(p.y)+.41*fwidth(p.x),.00027,.0058)*.72;
        float arch=1.-min(1.,x*x);
        float open=voice.y*pow(arch,.786);
        float y=p.y-.012-.0037*x*x*voice.z+.00027*cos(5.2*x)*arch;
        float bow=.00034*arch*(1.-cos(8.7*x));
        float top=bow+.00091*arch+.0057*open;
        float bottom=-.00139*arch-.0083*open;
        float edge=min(min(top-y,y-bottom),.024*(1.-x));
        float high=ring(vec2(x*.011,y-bottom+.0017)*vec2(1.,2.83),.0035,.0017);
        float flush=ring(vec2(x*.0081,y),.0063,.0054);
        skin*=mix(vec3(1.),vec3(.992,.73,.695),.89*flush);
        skin+=vec3(.136,.102,.107)*high;
        vec3 inside=mix(vec3(.063,.009,.017),vec3(.142,.027,.038),voice.y*arch);
        float teeth=top-(.0031+.0024*voice.w)*open;
        float tongue=bottom+.0052*open-.0041*x*x;
        inside=mix(inside,vec3(.486,.081,.099),1.-smoothstep(tongue-aa,tongue+aa,y));
        inside=mix(inside,vec3(.921,.799,.754),smoothstep(teeth-aa,teeth+aa,y)*smoothstep(.17,.34,open));
        inside=mix(inside,vec3(.078,.008,.024),1.-smoothstep(-.0004,.001+aa,edge));
        return mix(skin,inside,smoothstep(-aa,aa,edge));
      }
      vec3 complexion(vec3 skin,vec3 base){
        vec2 p=vec2(abs(weave.x),uvDetail.y);
        float fringe=smoothstep(.078,.39,fract(uvDetail.x+.0625)-.0625);
        float hairline=smoothstep(.105,.156,p.y+.046*p.x);
        float shadow=ring((p-vec2(.044,.103))*vec2(.924,2.15),.027,.023);
        float edge=ring((p-vec2(.048,.067))*vec2(.72,2.4),.014,.018);
        float cheek=ring((p-vec2(.053,.054))*vec2(.77,1.14),.022,.02);
        float nostril=ring((p-vec2(.004,.033))*vec2(1.,2.2),.009,.007);
        float bridge=ring((p-vec2(.001,.046))*vec2(1.,.451),.0034,.0032);
        float chin=ring((p-vec2(0.,-.003))*vec2(.61,1.78),.012,.013);
        float lateral=ring((p-vec2(.009,.051))*vec2(1.24,.39),.006,.007);
        skin*=vec3(1.)-vec3(.139,.26,.23)*(hairline+.782*shadow+nostril+.48*lateral);
        skin+=base*(vec3(.069,-.184,-.14)*cheek+vec3(.32,.23,.14)*bridge+.058*chin+.107*edge);
        skin*=mix(vec3(1.),vec3(.64,.42,.404),fringe);
        if(p.y<.048&&p.x<.036&&weave.z>.105){
          float aa=clamp(fwidth(p.y),.00027,.0019);
          float line=p.y-.0321-.102*p.x;
          float width=1.-smoothstep(.0008,.0034,abs(p.x-.006));
          float under=1.-smoothstep(.00031,.00068+aa,abs(line));
          skin*=mix(vec3(1.),vec3(.61,.43,.418),width*under);
          skin=lips(skin,p);
        }
        // Trim along the jaw in skin space so the hair follows speech.
        // The narrow goatee and full beard use distinct silhouettes.
        if(uvDetail.x>6.5&&p.y<.058&&weave.z>.017){
          float aa=clamp(fwidth(p.y),.00031,.0033);
          float goatee=step(7.85,uvDetail.x);
          float edgeY=-.006+.026*smoothstep(.032,.096,p.x);
          float line=mix(edgeY,.0016-.253*p.x,goatee);
          float fray=.00054*cos(1148.*p.x+2.56*sin(367.*p.x));
          float beard=1.-smoothstep(-aa,aa,p.y-line-fray);
          float upper=.022-.176*p.x-.008*smoothstep(.013,.041,p.x);
          float lip=abs(p.y-upper);
          float taper=smoothstep(.003,.011,p.x)*(1.-smoothstep(.018,.041,p.x));
          float whisker=(1.-smoothstep(.0008,.0016+aa,lip-.001*taper))*sqrt(taper);
          float threads=1.-smoothstep(.00068,.00312,fwidth(p.x));
          float strands=.84+.163*threads*cos(p.x*1053.+p.y*256.);
          vec3 roots=mix(vec3(.067,.016,.018),vec3(.017,.011,.029),goatee);
          skin=mix(skin,roots*strands+skin*.043,max(beard,whisker));
        }
        return skin;
      }
      vec3 fingers(vec3 skin,float rim){
        // Signed distance to the back of the hand and progression from
        // wrist to fingertip. Both channels bend with the phalanges.
        float side=(uvDetail.x-4.)*2.568;
        float u=uvDetail.y;
        float aa=clamp(fwidth(u),.004,.073)*.6;
        float roll=rim*rim;
        float tendon=smoothstep(.04,.77,side);
        float crease=min(abs(u-.464),abs(u-.777));
        float creaseLine=1.-smoothstep(.007,.017+aa,crease);
        float pad=1.-smoothstep(.027,.117,crease);
        float blush=.42*pad+.63*smoothstep(.79,.971,u)+.47*roll;
        skin*=vec3(1.)-vec3(.118,.281,.214)*blush;
        skin*=1.-.189*creaseLine*(1.-tendon);
        if(u>.773){
          float narrow=1.-side+19.*pow(abs(u-.903),2.);
          float nail=smoothstep(.812,.84+aa,u)*(1.-smoothstep(.94,.984+aa,u));
          nail*=1.-smoothstep(.167,.241+aa,narrow);
          float gloss=1.-smoothstep(.003,.019+aa,abs(u-.938));
          vec3 lacquer=skin*vec3(.951,.747,.793)+vec3(.115,.062,.059);
          skin=mix(skin,lacquer+vec3(.159,.102,.107)*gloss,nail);
        }else if(u<.068){
          float grip=1.-smoothstep(.031,.153,abs(u));
          float wrist=1.-smoothstep(.087,.114,-u);
          float knuckle=cos(266.*weave.z);
          skin*=1.-.073*grip-.136*(1.-wrist);
          skin*=1.+knuckle*(.051*grip-.072*tendon)*wrist;
          float palm=1.-smoothstep(-.037,-.013,u);
          float line=u+.046+.76*weave.z*weave.z;
          float fold=min(abs(line+.103*weave.z),abs(line-.008-.142*weave.z));
          skin*=1.-.157*palm*(1.-tendon)*(1.-smoothstep(.00029,.0013+.125*aa,fold));
        }
        return skin;
      }
      // Seven segments follow a single counter value through consecutive
      // attacks. No extra canvas upload, digit texture or draw per frame.
      float score(vec2 uv){
        if(life<0.)return 0.;
        float width=life>9999.?5.:4.;
        vec2 p=vec2(uv.x*width,uv.y*1.6);
        float at=max(0.,width-1.-floor(p.x));
        int d=int(mod(floor(life/round(pow(10.,at))),10.));
        int digits[10]=int[10](63,6,91,79,102,109,125,7,127,111);
        int glyph=digits[d];
        float aa=clamp(fwidth(p.x)+fwidth(p.y),.023,.196)*.39;
        p=vec2(fract(p.x)-.5,p.y-.8);
        vec2 a=abs(p);
        float h=abs(a.y-.65);
        int mask=h<a.y?(p.y<0.?8:1):64;
        int rail=p.x<0.?(p.y<0.?16:32):(p.y<0.?4:2);
        float lit=0.;
        if((glyph&mask)!=0)lit=1.-smoothstep(.064-aa,.078+aa,max(a.x-.295,min(a.y,h)));
        if((glyph&rail)!=0)lit=max(lit,1.-smoothstep(.07-aa,.084+aa,max(abs(a.x-.32),abs(a.y-.32)-.201)));
        return lit;
      }
      vec3 tray(vec2 uv,vec3 glass,float state){
        vec2 d=abs(2.*uv-1.);
        float edge=max(d.x,d.y);
        float bevel=smoothstep(.71,.93,edge);
        float line=1.-smoothstep(.031,.057,abs(edge-.79));
        vec3 pulse=state>1.?vec3(2.4,.823,.109):vec3(.039,.843,1.71);
        float scan=1.-smoothstep(.0,.32,abs(uv.y-consoleLight.y));
        float reflection=.023*smoothstep(-.18,.92,uv.x+uv.y);
        glass+=vec3(.41,.69,1.)*(reflection+.086*bevel);
        float lit=state>1.?.22+.74*scan:.133;
        return glass+pulse*(lit+1.12*line+.13*bevel)*min(1.,state)*consoleLight.x;
      }
      vec3 hub(vec2 uv,vec3 tint){
        float r=length(uv);
        float a=atan(uv.y,uv.x);
        float aa=clamp(fwidth(r),.014,.14)*.51;
        float opening=consoleLight.x;
        float tick=fract(5.*a/6.283+.068);
        float vane=1.-smoothstep(.392,.483,abs(tick-.5));
        float band=1.-smoothstep(.067-aa,.079+aa,abs(r-.78));
        float inner=1.-smoothstep(.017-aa,.034+aa,abs(r-.55));
        float spark=length(uv-vec2(-.156,.22));
        vec3 light=mix(tint,vec3(.11,.61,.89),.37);
        vec3 lens=mix(vec3(.006,.011,.036),light*.48,ring(uv,.43,.08));
        lens+=vec3(.18,.37,.48)*(1.-smoothstep(.057,.274,spark));
        lens+=(.77+opening)*light*band*vane;
        lens+=light*inner*(.21+.53*opening);
        lens+=light*opening*(1.-smoothstep(.2,.52,r));
        return lens;
      }
      // Cloth folds in a rest pose, so both a felt insert and a reflective
      // tape keep their weave while the sleeve or shoulder twists.
      float stitch(float distance,float width,float aa){
        return 1.-smoothstep(width-aa,width+aa,abs(distance));
      }
      vec3 panel(vec2 uv,vec3 fabric){
        float u=abs(uv.x-.5);
        float v=uv.y;
        float y=v-.51*u;
        float aa=clamp(fwidth(uv.y)+fwidth(u),.0005,.018);
        float cut=.091+.135*v+.013*sin(9.*v-.6);
        float side=u-cut;
        float vent=v-.56*u;
        float fly=1.-smoothstep(-aa,aa,max(side-.037,.061-vent));
        float inset=smoothstep(-aa,aa,side)*(1.-smoothstep(.306,.34,u));
        vec3 lining=vec3(.013,.029,.083);
        fabric=mix(fabric*vec3(1.31,1.36,1.36),lining,.93*inset);
        fabric*=1.-.41*stitch(side,.014,aa);
        fabric+=vec3(.064,.102,.164)*stitch(side+.01,.002,aa);
        fabric+=vec3(.026,.043,.071)*stitch(side-.013,.003,aa);
        float upper=smoothstep(.279-aa,.279+aa,y);
        vec3 shoulder=vec3(.043,.097,.274);
        fabric=mix(fabric,shoulder*(.64+.61*upper),.83*upper);
        fabric*=1.-.58*stitch(y-.278,.009,aa);
        fabric+=vec3(.15,.16,.17)*stitch(y-.267,.0014,aa);
        vec3 tape=mix(vec3(.24,.45,.69),vec3(.74,.82,.94),smoothstep(.286,.314,y));
        float reflect=stitch(y-.311,.011,aa)*(1.-smoothstep(.162,.185,u));
        fabric=mix(fabric,tape,reflect);
        fabric+=vec3(.14,.26,.38)*stitch(y-.332,.002,aa);
        float dart=1.-smoothstep(-aa,aa,max(max(side-.036,.072-u),abs(vent-.116)-.012));
        float opening=1.-smoothstep(-aa,aa,max(side+.006,max(.074-u,abs(vent-.097)-.007)));
        fabric=mix(fabric,vec3(.031,.248,.456),dart);
        fabric=mix(fabric,vec3(.006,.013,.043),.93*opening);
        float zip=1.-smoothstep(.006,.007+aa,abs(vent-.103));
        fabric+=vec3(.013,.023,.04)*zip*fly;
        float seam=1.-smoothstep(-aa,aa,max(u-.004,v-.274));
        return fabric*(1.-.38*seam);
      }
      vec3 sleeve(vec2 uv,vec3 fabric){
        float u=uv.x;
        float v=uv.y;
        float aa=clamp(.24*fwidth(u)+fwidth(v),.001,.023);
        float arc=.021+.108*u;
        float cut=v+arc;
        float flap=1.-smoothstep(-aa,aa,cut);
        float outer=smoothstep(.41,.44,u);
        fabric=mix(fabric*.77,fabric*1.52,outer);
        fabric=mix(fabric,vec3(.018,.031,.086),.7*flap);
        fabric+=vec3(.22,.56,.78)*stitch(cut-.006,.003,aa);
        fabric*=1.-.39*stitch(cut+.007,.006,aa);
        float seam=stitch(.12*(u-.42),.003,aa);
        fabric+=vec3(.064,.1,.152)*seam;
        float band=stitch(v+.15,.006,aa);
        return mix(fabric,vec3(.208,.348,.633),band);
      }
      vec3 clothTape(vec2 uv,vec3 fabric){
        float edge=min(uv.x,1.-uv.x);
        float aa=clamp(fwidth(uv.x),.01,.36);
        float tube=stitch(edge-.021,.042,.6*aa);
        float threads=stitch(edge-.156,.027,aa*.69);
        float phase=fract(uv.y*54.);
        float line=smoothstep(.1,.34,phase)*(1.-smoothstep(.8,1.,phase));
        float rib=sin(uv.y*412.)*(1.-smoothstep(.002,.011,fwidth(uv.y)));
        vec3 leather=vec3(.023,.026,.046)*(1.+.179*rib);
        return mix(fabric,leather,.71)+vec3(.082,.103,.154)*(tube+.73*threads*line);
      }
      // The centre fold runs into a crushed pleat inside the knee. Keep
      // the seam on the outside of either trouser leg while the leg bends.
      vec3 trousers(vec2 uv,vec3 fabric){
        float u=uv.x;
        float h=uv.y;
        float aa=clamp(fwidth(u)+fwidth(h),.0008,.022);
        float seam=.062+.001*cos(9.*h);
        float piping=1.-smoothstep(.001,.003+aa,abs(u-seam));
        float welt=1.-smoothstep(.001,.003+aa,abs(u-seam-.006));
        float back=abs(u-.304);
        float crease=1.-smoothstep(.001,.012+aa,back);
        float flex=1.-smoothstep(.001,.06,abs(h-.47));
        float fade=1.-smoothstep(.29,.54,u);
        fabric*=.76+.18*fade+.29*crease*(1.-flex)+.28*welt-.34*piping;
        return fabric+vec3(.004,.006,.008)*welt;
      }
    `+(eco?'':tailored)+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float k=finish;
        vec3 base=dye.rgb;
        if(k==8.)base*=glove;
        if(k==9.)base*=seam;
        if(k==15.)base=panel(uvDetail,base);
        if(k==16.)base=trousers(uvDetail,base);
        if(k==17.)base=sleeve(uvDetail,base);
        if(k==18.)base=clothTape(uvDetail,base);
        ${eco?'':`if(k==20.)base=blazer(uvDetail,base);
        if(k==21.)base=sleeveSeam(uvDetail,base);
        if(k==22.)base=lapel(uvDetail,base);`}
        diffuseColor.rgb=base;
      `)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(eco?'':materialMaps))
      .replace('#include <opaque_fragment>',`
        vec3 V=normalize(vViewPosition);
        vec3 R=reflect(-V,normal);
        float facing=clamp(dot(V,normal),0.,1.);
        float rim=1.-facing;
        float fresnel=surfaceFresnel(facing,.038);
        ${eco?'':'vec3 H=normalize(V+lamp+vec3(.00001));'}
        float key=dot(normal,vec3(-.408,.612,.677));
        float sun=smoothstep(-.06,.045,key);
        float gleam=1.-smoothstep(.021,.126,abs(R.y-.52+.21*R.x));
        vec3 cool=vec3(.23,.41,.69);
        vec3 warm=vec3(1.,.79,.58);
        vec3 ambient=base*vec3(.465,.48,.61);
        vec3 lit=mix(ambient,base,.62*sun+.17*max(0.,key));
        outgoingLight=lit*.69+outgoingLight*.37;
        if(k==3.){
          vec3 tone=base*vec3(.76,.494,.515);
          float wrap=smoothstep(-.42,.19,key);
          outgoingLight=mix(tone,base*.84,wrap)*.84+outgoingLight*.186;
          outgoingLight+=rim*rim*base*vec3(.34,.1,.064);
          ${eco?'':skinLight}
          if(uvDetail.x<-.5){
            // The dark concha tapers as it curls into the lower lobe.
            vec2 e=uvDetail+vec2(2.,0.);
            vec2 p=(e+vec2(.195,.126))*vec2(.85,1.31);
            float cave=ring(p,.285,.121);
            float fork=length(e*vec2(.911,1.044)-vec2(.205,.194))-.43;
            float ridge=1.-smoothstep(.017,.103,abs(fork));
            float curve=smoothstep(-.41,.2,e.x+.74*e.y);
            outgoingLight*=vec3(1.,.876,.856)*(1.-.39*cave-.353*ridge*curve);
            outgoingLight+=base*max(0.,-.16-e.y)*vec3(.18,.032,.01);
          }else if(uvDetail.x>6.5||(uvDetail.x>1.5&&uvDetail.x<3.)){
            outgoingLight=complexion(outgoingLight,base);
          }else if(uvDetail.x>4.875){
            float tendon=abs(abs(weave.x)-.014-.291*(uvDetail.y-.462));
            float chin=smoothstep(.473,.536,uvDetail.y-.22*abs(weave.x));
            float collar=1.-smoothstep(.467,.489,uvDetail.y-.097*abs(weave.x));
            outgoingLight*=mix(vec3(1.),vec3(.669,.443,.45),.67*collar+chin);
            outgoingLight*=1.+.118*(1.-smoothstep(.0012,.012,tendon));
          }else if(uvDetail.x>3.){
            outgoingLight=fingers(outgoingLight,rim);
          }else{
            float band=smoothstep(-.39,.54,key);
            outgoingLight*=vec3(.89,.82,.836)+vec3(.109,.167,.173)*band;
            outgoingLight+=vec3(.032,.024,.021)*max(0.,key)*gleam;
          }
        }else if(k==4.&&uvDetail.x<-1.5){
          float rear=atan(weave.x,.01001-weave.z);
          float row=uvDetail.y;
          float wave=rear*13.+.74*sin(6.*row+2.*rear);
          float blade=sin(wave*5.+sin(wave*3.47))+.376*cos(wave*17.);
          float fine=1.-smoothstep(.067,.465,fwidth(wave));
          outgoingLight*=.903+.21*cos(wave)+.208*fine*blade;
          outgoingLight+=cool*rim*rim*.057+base*.184*(1.-row);
        }else if(k==4.){
          ${eco?'float fiber=uvDetail.x+.034*sin(6.*uvDetail.y+.34*uvDetail.x);':''}
          float twist=sin(14.*fiber+.78*sin(27.*fiber));
          float aa=clamp(fwidth(fiber),.007,.152);
          float detail=1.-smoothstep(.021,.09,aa);
          float curl=sin(73.*fiber+1.9*twist)+.35*sin(153.*fiber);
          float strand=.32*twist+.68*curl;
          float sheen=uvDetail.y-.413+.081*fiber+.026*twist*detail+.013*curl*detail;
          float stroke=1.-smoothstep(.004,.096,abs(sheen));
          float glint=1.-smoothstep(.009,.049,abs(sheen-.02));
          float flank=smoothstep(.834,.994,abs(uvDetail.x));
          float tips=1.-smoothstep(.677,.958,uvDetail.y);
          outgoingLight*=.964+.11*strand*detail-.284*flank;
          outgoingLight+=base*stroke*(.253+.147*strand*detail)+cool*rim*rim*.044;
          outgoingLight+=vec3(.112,.118,.139)*glint*max(key+.13,.0)*(.72+.62*strand*detail);
          outgoingLight+=vec3(.035,.042,.058)*gleam*max(key,0.)*tips;
        }else if(k==1.||k==9.){
          outgoingLight+=base*(.32+.46*gleam)+warm*.41*gleam+cool*(rim*rim*.269+.296*fresnel);
        }else if(k==2.)outgoingLight=base*1.6+base*rim;
        else if(k==5.)outgoingLight=base;
        else if(k==6.)outgoingLight=gaze(uvDetail);
        else if(k==7.){
          float wait=1.-smoothstep(.07,.117,max(abs(uvDetail.x-.5)*.51,abs(uvDetail.y-.5)));
          wait*=smoothstep(.13,.21,fract(uvDetail.x*12.));
          outgoingLight=vec3(.003,.01,.024)+mix(.066*wait,score(uvDetail),consoleLight.x)*vec3(.35,2.,2.);
        }
        else if(k==19.)outgoingLight=hub(uvDetail,base);
        else if(k>=10.&&k<15.){
          float power=pads[int(k-10.)];
          outgoingLight=tray(uvDetail,base,power);
        }else{
          float facingBand=smoothstep(.67,.94,rim);
          float edge=pow(rim,2.4);
          float bias=smoothstep(-.46,.62,normal.y);
          float gloss=gleam*max(key,.0);
          outgoingLight*=.92+.19*bias;
          outgoingLight+=base*(.16*gloss+.439*edge);
          outgoingLight+=cool*((.047+.066*sun)*edge+.141*facingBand);
          if(k==0.||k>=15.){
            // Folded cloth sits in the shadow of the chin and the inside
            // of the collar. Use bind position so the wash follows the turn.
            if(weave.y>1.396&&weave.y<1.676){
              float lift=weave.y-1.397;
              vec2 collar=vec2(weave.x,weave.z-.012)*vec2(.833,1.);
              float occlusion=1.-smoothstep(.052,.159,length(collar));
              float neck=smoothstep(.031,.158,lift)*occlusion;
              outgoingLight*=mix(vec3(1.),vec3(.48,.451,.543),neck);
            }
          }
          ${eco?'':clothLight}
        }
        ${eco?'':'if(k==4.){'+strandLight+'}'}
        // Local diffuse spill must preserve painted pupils, ink lines and
        // the self-lit wrist display. Colours here already include their
        // direct illumination and the wrap on exposed skin.
        #ifdef PROBE_ALBEDO
          #undef PROBE_ALBEDO
          #define PROBE_ALBEDO travellerReflectance
          vec3 travellerReflectance=(k==3.?base*.34:base*.59);
          if(k==5.||k==6.||k==7.||k==19.||k>=10.&&k<15.)travellerReflectance=vec3(0.);
        #endif
        #include <opaque_fragment>
      `);
  };
  return m;
}
