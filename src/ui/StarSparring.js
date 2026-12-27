import * as T from 'three';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';

const launch=.48,impact=1.08,pitch=.225,distance=3.35;
const palettes={
  LIGHT:[0xffbf42,0xfff7ce],DARK:[0xb367ff,0xff87d8],EARTH:[0xff9644,0xffdc7c],
  WIND:[0x38f8b4,0xafffff],WATER:[0x399aff,0x65ffff],FIRE:[0xff4c24,0xffdb4d],
  DIVINE:[0xffeb81,0xffaf69]
};
const {smoothstep}=T.MathUtils;

// Shift the principal point, so the two faces remain legible on either
// side of the HTML. The eye stays within the clear space of the encounter.
function compose(root,focus,eye,aim,camera,w,h){
  const wide=w>=840&&h>=500||w>=610&&h<=499&&w/h>=1.36;
  const span=2*distance*Math.tan(camera.fov*Math.PI/360);
  const scale=span*Math.min((wide?.48:.934)*w/h/3.32,(wide?.86:.385)/2.82);
  const dx=wide?.235*w:0,dy=wide?0:.284*h;
  const lens=camera.view;
  if(!lens?.enabled||lens.width!==w||lens.height!==h||lens.offsetX!==dx||lens.offsetY!==dy)
    camera.setViewOffset(w,h,dx,dy,w,h);
  const angle=focus.angle||0;
  aim.set(focus.x,1.31*scale+.132,focus.z);
  eye.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch));
  eye.multiplyScalar(distance).add(aim);
  root.rotation.y=angle;
  root.position.copy(aim);
  root.scale.setScalar(scale);
  return h*scale/span;
}

const vertex=/* glsl */`
  varying vec2 p;
  void main(){
    p=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const common=/* glsl */`
  uniform vec3 tint,hot;
  uniform float t,hit,charge,phase;
  varying vec2 p;
  float flare(float d,float w){return 1./(1.+d*d/(w*w));}
  float line(float d,float w){
    float aa=max(.001,fwidth(d)*.5);
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
`;

// Both emitters are drawn on the actual pavement. A second ellipse and
// the moving arcs are the reflected charge of the attack between them.
const pavement=/* glsl */`
  ${common}
  void main(){
    vec2 v=vec2(abs(p.x)-.82,p.y);
    float r=length(v),a=atan(v.y,v.x);
    float marks=line(r-.718,.026)*step(.42,cos(32.*a+t));
    marks+=line(r-.631,.012)+line(r-.798,.009)+line(r-.519,.037)*step(.31,cos(a*3.-t*1.6));
    float glow=flare(r-.68,.067)+.5*flare(r,.25);
    float wave=hit*flare(r-.3-.43*phase,.124);
    vec3 side=p.x<0.?tint:vec3(1.,.43,.32);
    float fade=1.-smoothstep(.825,.94,r);
    gl_FragColor=vec4(mix(side,hot,.3),(.91*marks+.58*glow+wave)*(.82+.16*charge)*fade);
  }`;

// Light behind the combatants, not a replacement for the printed cards.
const backdrop=/* glsl */`
  ${common}
  uniform float shield;
  void main(){
    vec2 q=vec2(abs(p.x)-.82,p.y+.042);
    float r=length(q),a=atan(q.y,q.x);
    bool right=p.x>0.;
    float defensive=right?shield:0.;
    float edge=r*(1.+defensive*.038*cos(6.*a));
    float spin=a+(right?-1.:1.)*.39*t;
    float ticks=step(.49,cos(42.*spin));
    float optical=line(edge-.729,.006)+line(edge-.789,.015)*ticks;
    optical+=line(edge-.816,.005)*step(.18,sin(3.*spin));
    float beam=flare(edge-.707,.08);
    float fade=1.-smoothstep(.72,1.02,r);
    float chargeGlow=right?hit:charge;
    vec3 col=right?mix(vec3(1.,.31,.2),vec3(.39,.84,1.),defensive):tint;
    float shieldWave=defensive*hit*flare(edge-.29-.56*phase,.071);
    vec3 glow=(.95*optical+.33*beam+.245*chargeGlow+shieldWave)*col;
    gl_FragColor=vec4(vec3(.025,.056,.127)+glow,
      fade*clamp(.83+optical,.55,1.));
  }`;

// Front and bevel on a single solid. At battle resolution keep a dim,
// cracked echo of destroyed cards so the comparison remains reviewable.
function print(map,uniforms){
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms,art:{value:map},damage:{value:0},lost:{value:0},target:{value:0}},
    toneMapped:false,
    vertexShader:`
      varying vec2 v;
      varying float front;
      void main(){
        front=normal.z;
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint,hot;
      uniform float damage,lost,target,charge,hit,phase,shield;
      uniform sampler2D art;
      varying vec2 v;
      varying float front;
      void main(){
        vec3 paper=texture2D(art,v).rgb;
        vec3 edge=mix(tint,vec3(1.,.52,.23),target);
        vec2 d=min(v,1.-v)*vec2(.6854,1.);
        float rim=1.-smoothstep(.001,.008,min(d.x,d.y));
        paper+=rim*edge+.022*charge*(1.-target)*hot;
        paper+=damage*vec3(.49,.19,.09);
        if(shield*target*hit>0.){
          vec2 b=(v-vec2(.43,.48))*vec2(.6854,1.);
          float ring=length(b)-.085-phase*.56;
          float wave=1./(1.+700.*ring*ring);
          paper+=vec3(.19,.62,1.)*hit*(wave+.25*rim);
        }
        if(lost>0.){
          vec2 b=(v-vec2(.48,.53))*vec2(.6854,1.);
          float r=length(b),a=atan(b.y,b.x);
          float seam=r*sin(5.*a+sin(7.*a)*.76+sin(29.*r)*.35);
          float cracks=1.-smoothstep(.003,.008+fwidth(seam)*.4,abs(seam));
          vec3 ash=vec3(.36,.44,.54)*dot(paper,vec3(.3,.56,.14));
          paper=mix(paper,ash+vec3(.42,.062,.025)*(cracks+rim),lost);
        }
        if(front<.5)paper=mix(edge,hot,.7);
        gl_FragColor=vec4(paper,1.);
        #include <colorspace_fragment>
      }`
  });
  // Expose this texture to the campaign's WebGL context-loss pass.
  material.map=map;
  return material;
}

// The luminous core and twisting strands are on an open tube directed
// from the attacker's portrait to the opposing card. A guarded hit can
// send a shorter pulse back to the attacking side.
function arc(u,eco){
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    vertexShader:`
      uniform float t,travel;
      varying vec2 coord;
      void main(){
        coord=uv;
        float q=uv.y,bend=sin(q*3.141593);
        float radius=.034+.049*bend+.076*exp(-65.*(q-travel)*(q-travel));
        vec3 v=vec3((q-.5)*1.46,position.x*radius+.168*bend+.091,position.z*radius+.143);
        v.y+=.018*bend*sin(q*29.-t*19.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader:`
      uniform float t,travel;
      uniform vec3 tint,hot;
      varying vec2 coord;
      void main(){
        float q=coord.y;
        float trail=travel-q;
        float band=smoothstep(-.036,.01,trail)*(1.-smoothstep(.06,.68,trail));
        float a=coord.x*18.85+q*19.4-t*28.;
        float facing=abs(cos(6.283185*coord.x));
        float core=pow(.5+.5*cos(a),5.);
        float ball=exp(-430.*trail*trail)*facing*facing;
        float fade=smoothstep(0.,.068,q)*(1.-smoothstep(.927,1.,q));
        gl_FragColor=vec4(mix(tint,hot,core)+.56*ball,
          ((.14+core)*band+.69*ball)*fade*facing);
      }`
  });
  return new T.Mesh(new T.CylinderGeometry(1,1,1,eco?8:12,eco?16:28,true),material);
}

function fragments(u,eco){
  const count=eco?54:132,seed=[];
  for(let i=0;i<count;i++)seed.push(i/count,i%2,0);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(seed,3));
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      uniform vec3 hot,tint;
      uniform float t,charge,phase,hit,returning,px;
      varying vec3 hue;
      varying float alpha;
      void main(){
        float id=position.x,rnd=fract(sin(id*217.6)*183.743);
        float spin=6.283185*fract(id*29.12);
        float height=sin(spin),depth=cos(spin*4.);
        float back=position.y*returning;
        float angle=spin+2.4*t;
        vec3 p=vec3(-.82+.64*cos(angle),.19+.57*sin(angle),.09+.2*depth);
        float pulse=sin(t*4.4+spin)*.26+.54;
        alpha=charge*pulse;
        if(t>=${impact}){
          float s=clamp(phase-.092*back,0.,1.);
          float radius=(.39+rnd*.94)*sqrt(s);
          p=vec3(mix(.71,-.79,back)+radius*cos(spin),.142+height*radius-.22*s*s,.17+.39*depth*s);
          alpha=hit*(1.-s*.4)*smoothstep(.0,.035,s);
        }
        hue=mix(tint,hot,rnd);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(px*(.025+rnd*.103),2.,45.);
      }`,
    fragmentShader:`
      varying vec3 hue;
      varying float alpha;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        float core=exp(-22.*d);
        float ray=1./(1.+196.*p.x*p.x)+1./(1.+196.*p.y*p.y);
        gl_FragColor=vec4(hue+core,alpha*(.42*ray+core+.19)*(1.-smoothstep(.15,1.,d)));
      }`
  });
  const points=new T.Points(geometry,material);
  points.frustumCulled=false;
  return points;
}

// A two-row atlas before and after the impact. Values come directly from
// the battle result, including field bonuses and damage prevented by DEF.
function readout(duel){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return;
  canvas.width=1024;
  canvas.height=256;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  const {attacker,defender,result}=duel;
  for(const [side,card] of [attacker,defender].entries()){
    const guard=card.position==='defense';
    const hit=side?result.defenderDamage:result.attackerDamage;
    const lost=side?result.defenderDestroyed:result.attackerDestroyed;
    for(let row=0;row<2;row++){
      const color=row&&(hit||lost)?'#ff927a':side?'#ffcd94':'#91efff';
      ctx.setTransform(1,0,0,1,256+side*512,64+row*128);
      ctx.beginPath();
      ctx.moveTo(-224,0);
      for(const [x,y] of [[-185,-54],[185,-54],[224,0],[185,54],[-185,54]])ctx.lineTo(x,y);
      ctx.closePath();
      ctx.lineWidth=5;
      ctx.fillStyle='#06132a';
      ctx.fill();
      ctx.strokeStyle=color;
      ctx.stroke();
      ctx.fillStyle=color;
      ctx.font='bold 59px sans-serif';
      const stat=guard?'DEF '+card.def:'ATK '+card.atk;
      ctx.fillText(row&&hit?'−'+hit+' LP':row&&lost?'Détruit':stat,0,3,378);
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.repeat.y=.5;
  map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(3.28,.41),
    new T.MeshBasicMaterial({map,transparent:true,toneMapped:false,depthWrite:false}));
  mesh.name='Sparring · comparison';
  mesh.position.set(0,-1.052,.015);
  mesh.renderOrder=5;
  return mesh;
}

function projection(scene,duel,eco,reduced,notify){
  const root=new T.Group(),lens=new T.Group(),images=new Map();
  root.name='Sparring';
  scene.add(root);
  lens.rotation.x=-pitch;
  root.add(lens);
  const {attacker,defender,field,result}=duel;
  const [base,bright]=palettes[attacker.attribute]||palettes.LIGHT;
  const guard=defender.position==='defense';
  const counter=result.attackerDestroyed||result.attackerDamage>0;
  const u={
    tint:{value:new T.Color(base).convertLinearToSRGB()},
    hot:{value:new T.Color(bright).convertLinearToSRGB()},
    t:{value:0},hit:{value:0},charge:{value:0},phase:{value:0},travel:{value:0},
    px:{value:1},shield:{value:+guard},returning:{value:+counter}
  };
  function overlay(w,h,shader,blending){
    return new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
      uniforms:u,vertexShader:vertex,fragmentShader:shader,transparent:true,
      depthWrite:false,toneMapped:false,blending
    }));
  }
  const baseLight=overlay(3.53,1.98,pavement,T.AdditiveBlending);
  baseLight.rotation.x=-Math.PI*.5;
  baseLight.position.y=-1.31;
  root.add(baseLight);
  const glow=overlay(3.79,1.99,backdrop,T.NormalBlending);
  // Keep the entire halo behind both bevels even at maximum recoil.
  glow.position.z=-.46;
  glow.renderOrder=1;
  lens.add(glow);
  const labels=readout(duel);
  if(labels)lens.add(labels);
  const cards=[attacker,defender,field].map((card,i)=>{
    const src=getLocalCardImagePath(card?.id,'small');
    if(!src)return null;
    const map=images.get(src)??new T.Texture();
    map.colorSpace=T.SRGBColorSpace;
    images.set(src,map);
    const material=print(map,u);
    material.uniforms.target.value=i===1?1:0;
    const height=i===2?.55:1.482;
    const mesh=new T.Mesh(new T.BoxGeometry(height*268/391,height,.026),material);
    mesh.name='Sparring · '+card.id;
    mesh.visible=false;
    mesh.position.set((i?1:-1)*.82,-.047,0);
    if(i===2)mesh.position.set(0,.965,-.084);
    lens.add(mesh);
    return mesh;
  });
  // Both positions can be occupied by copies of the same printed card.
  // Decode the original once and reveal its copies together.
  if(globalThis.Image){
    for(const [src,map] of images){
      const image=new Image();
      map.image=image;
      image.onload=()=>{
        if(!images.has(src))return;
        map.needsUpdate=true;
        for(const mesh of cards)if(mesh?.material.map===map)mesh.visible=true;
        notify?.();
      };
      image.src=src;
    }
  }
  const strike=!reduced&&arc(u,eco),sparks=!reduced&&fragments(u,eco);
  if(strike){
    strike.renderOrder=3;
    sparks.renderOrder=4;
    lens.add(strike,sparks);
  }
  return {
    duel,root,
    update(elapsed,px){
      const t=reduced?2.45:Math.min(2.45,Math.max(0,elapsed));
      const load=smoothstep(t,0,launch)*(1-smoothstep(t,launch,.92));
      const hit=smoothstep(t,impact-.045,impact)*(1-smoothstep(t,impact+.079,impact+.73));
      const phase=smoothstep(t,impact,impact+.79);
      const cast=smoothstep(t,launch,impact);
      glow.scale.setScalar(1-glow.position.z*root.scale.x/distance);
      u.t.value=t;
      u.px.value=px;
      u.charge.value=load;
      u.hit.value=hit;
      u.phase.value=phase;
      if(labels)labels.material.map.offset.y=t>=impact+.19?0:.5;
      if(strike){
        const rebound=counter&&t>impact;
        strike.visible=t>=launch&&t<impact+(counter?.49:.27);
        strike.scale.x=rebound?-1:1;
        u.travel.value=rebound?(t-impact)/.292:(t-launch)/(impact-launch);
        sparks.visible=load>.005||hit>.005;
      }
      for(let i=0;i<2;i++){
        const card=cards[i];
        if(!card)continue;
        const destroyed=i?result.defenderDestroyed:result.attackerDestroyed;
        const injured=destroyed||(i?result.defenderDamage:result.attackerDamage)>0;
        const lag=i?0:.12;
        const bounce=smoothstep(t,impact+lag,impact+.13+lag)*(1-smoothstep(t,impact+.13+lag,impact+.48+lag));
        const loss=destroyed?smoothstep(t,impact+.18+lag,impact+.62+lag):0;
        card.material.uniforms.lost.value=loss;
        card.material.uniforms.damage.value=injured?bounce:0;
        const dir=i?1:-1;
        const dash=i?0:Math.sin(cast*Math.PI);
        card.position.x=dir*(.82+.082*bounce)-.058*load*(1-i)+.162*dash;
        card.position.y=-.047+.056*dash-.063*loss;
        card.position.z=.084*dash-.103*bounce-.094*loss;
        card.rotation.set(.051*bounce,-dir*(.084+.26*bounce+.21*dash),
          (i&&guard?Math.PI/2:0)-dir*(.068*loss+.061*bounce));
        card.scale.setScalar(1-.157*loss+.036*dash);
      }
    },
    close(){
      root.removeFromParent();
      if(labels){
        const map=labels.material.map;
        map.image.width=map.image.height=1;
        map.dispose();
      }
      for(const map of images.values()){
        if(map.image)map.image.onload=null;
        map.dispose();
      }
      images.clear();
      root.traverse(o=>{
        o.geometry?.dispose();
        o.material?.dispose();
      });
    }
  };
}

// A single, short-lived projection. Nothing is created on the ordinary
// walk or in the decision dialog. Replay and resize share the same maps.
export function sparring(scene,eco,reduced,notify){
  let active,lens;
  function close(){
    active?.close();
    active=null;
    lens?.clearViewOffset();
    lens=null;
  }
  return {
    draw(focus,eye,aim,camera,w,h,t){
      if(!focus?.duel?.result){close();return;}
      if(active?.duel!==focus.duel){
        close();
        active=projection(scene,focus.duel,eco,reduced,notify);
      }
      lens=camera;
      const pixels=compose(active.root,focus,eye,aim,camera,w,h);
      active.update(t,pixels);
    },
    close
  };
}
