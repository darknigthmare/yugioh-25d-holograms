import * as T from 'three';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { resolveHologramMonsterProfile } from './CombatVisualProfiles.js';
import { sparkDirection, sparkFragment } from './HologramParticles.js';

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

// The same finite spray follows projected cards and live battle figures.
// All mouths contribute to one draw. Keep the seed buffer immutable so
// a paused/replayed impact follows the same ballistic paths.
function fragments(u,eco){
  const count=eco?54:132;
  const seed=new T.BufferAttribute(new Float32Array(count*3),3);
  for(let i=0;i<count;i++){
    const a=2.399963*i;
    seed.setXYZ(i,Math.sin(a),Math.cos(a),(.5+i*61%count)/count);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',seed);
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:/* glsl */`
      ${sparkDirection}
      uniform vec3 hot,tint,outlets[3],hitPoint;
      uniform float t,technique,charge,phase,hit,returning,px,travel,scale,heads,cardArc;
      void main(){
        float rnd=position.z, side=position.x, up=position.y;
        float z=fract(rnd*31.41)*2.-1.;
        bool water=technique==8.;
        bool flame=technique==5.;
        bool slash=technique==1.||technique==7.;
        bool bolt=technique==2.||technique==9.;
        bool orbit=technique==4.||technique==11.||technique==12.;
        vec3 a=outlets[heads>1.?gl_VertexID%3:0];
        vec3 b=hitPoint;
        bool rebound=t>${impact}&&returning>.5&&gl_VertexID%2==1;
        if(rebound){vec3 old=a;a=b;b=old;}
        float q=clamp(travel,0.,1.);
        float trail=.31;
        vec3 dir=b-a;
        vec3 v=vec3(side,up,z*.61);
        float radius=.037+.08*rnd;
        float opacity;
        vec3 point;
        if(t<${launch}){
          float angle=4.8*t+z;
          vec3 swirl=vec3(side*cos(angle)-up*sin(angle),side*sin(angle)+up*cos(angle),z*.7);
          point=a+swirl*(.16+.38*(1.-charge)+.18*rnd)*scale;
          v=vec3(-swirl.y,swirl.x,.0)-swirl*.58;
          opacity=charge*(.33+.36*rnd);
        }else if(t<${impact}||(rebound&&travel<1.)){
          // Short-lived sparks peel away from the head as the bolt travels.
          float age=fract(rnd*7.31+travel*1.58);
          float fraction=travel-age*(slash?.19:.45);
          float f=clamp(fraction,.0,1.);
          float spin=f*11.-t*8.+z;
          float roll=orbit?.86:flame?.58:water?.27:.45;
          vec2 crossSection=vec2(side*cos(spin)-up*sin(spin),side*sin(spin)+up*cos(spin));
          vec3 axis=length(dir)>.001?normalize(dir):vec3(1.,0.,0.);
          vec3 normal=normalize(cross(axis,abs(axis.y)<.91?vec3(0.,1.,0.):vec3(0.,0.,1.)));
          vec3 upright=cross(normal,axis);
          float spread=.044+.121*age+.074*rnd;
          if(orbit)spread=.13+.154*rnd;
          if(bolt)spread=.09+.094*abs(sin(19.*f));
          vec2 offset=crossSection*spread;
          if(water)offset.y+=.05*sin(f*16.-t*13.)+.23*age-.38*age*age;
          if(flame)offset.y+=.32*age*age;
          if(slash)offset=vec2(z*.071,side*.37);
          offset.y+=.168*cardArc*sin(f*3.141593);
          point=a+f*dir+scale*(normal*offset.x+upright*offset.y);
          v=axis+roll*(upright*crossSection.x-normal*crossSection.y);
          if(flame)v.y+=.5*age;
          if(water)v.y-=.91*age;
          trail=orbit?.24:slash||bolt?.95:.64;
          opacity=smoothstep(-.1,.044,fraction)*(.16+.48*rnd)*(1.-age*.79);
          opacity+=charge*(1.-smoothstep(.0,.24,q))*.33;
        }else{
          float s=rebound?clamp((t-${impact}-.292)/.44,0.,1.):phase;
          float age=s*(1.+.54*(1.-s));
          float speed=.28+.64*rnd;
          float gravity=water?.78:flame?-.34:.36;
          vec3 impulse=vec3(side,water?abs(up)+.19:up,z*.73)*speed;
          point=b+scale*(impulse*age-vec3(.0,gravity*age*age,.0));
          v=impulse-vec3(.0,2.*gravity*age,.0);
          opacity=hit*smoothstep(.0,.04,s)*(.59+.34*rnd);
          trail=water?.58:flame?.42:orbit?.19:.9;
          radius*=1.24;
        }
        vec3 col=mix(tint,hot,rnd*.87);
        if(flame)col.g*=1.-.67*phase;
        // The beam uses display-space tints. Convert the particle colour
        // to linear RGB for the shared fragment shader and HDR targets.
        col=col*(col*(.305306*col+.682171)+.012523);
        pointSpark(point,v,col,opacity*${eco?'1.':'.72'},trail);
        gl_PointSize=clamp(px*radius*${eco?'.76':'.66'},2.,34.);
      }`,
    fragmentShader:sparkFragment
  });
  const points=new T.Points(geometry,material);
  points.name='Attaque · particules';
  points.frustumCulled=false;
  return points;
}

function jets(attack,projected=false){
  return {
    technique:{value:Math.max(0,techniques.indexOf(attack))},
    outlets:{value:[new T.Vector3(-.73,.091,.143),new T.Vector3(),new T.Vector3()]},
    hitPoint:{value:new T.Vector3(.73,.091,.143)},
    heads:{value:1},scale:{value:1},cardArc:{value:+projected}
  };
}

// In the street, the moving emitter belongs to the figure, not to the
// card on the ground. Keep the impact circle round on a long shot too.
export const techniques=['impact','blade','lightning','dragon-burst','dark-magic','dragon-flame',
  'cyber-beam','pincer','water','spark-bolt','stardust','time-magic','faith-light'];
const spectrum={
  'dragon-burst':[0x1dbaff,0xe2fcff],lightning:[0x8161ff,0xd3faff],
  'dragon-flame':[0xff351f,0xffd697],'cyber-beam':[0xff4c79,0xffd8de],
  pincer:[0x7aff90,0xe8ffb2],water:[0x3889ff,0x97ffed],
  'spark-bolt':[0xffa43d,0xffffa7],stardust:[0x7feeff,0xecfff8],
  'time-magic':[0xff9633,0xfff5bc],'faith-light':[0xffc159,0xfff9ea]
};
function strikeSheet(u){
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 uv0;
      void main(){
        uv0=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 hot,tint;
      uniform float t,hit,charge,phase,travel,returning,width,technique,reverse,energy;
      varying vec2 uv0;
      float glow(float d,float w){return w*w/(w*w+d*d);}
      float line(float d,float w){
        float aa=fwidth(d)*.48+.002;
        return 1.-smoothstep(w-aa,w+aa,abs(d));
      }
      float arc(vec2 v,float spin,float r){
        float a=atan(v.y,v.x)+spin;
        return line(length(v)-r,.009)*smoothstep(-.86,-.56,sin(a*3.));
      }
      void main(){
        vec2 p=(uv0-.5)*vec2(width+1.52,1.52);
        float x=p.x+width*.5,q=x/width;
        float v=clamp(travel,0.,1.);
        vec2 a=vec2(x,p.y),b=vec2(x-width,p.y);
        vec2 front=vec2(x-v*width,p.y);
        float flight=smoothstep(-.05,.08,travel)*(1.-smoothstep(1.,1.32,travel));
        float tail=smoothstep(-.03,.04,v-q)*smoothstep(-.026,.018,q)*flight;
        float luminance=.0;
        float local=length(a);
        luminance+=charge*(1.16*glow(local,.092)+.56*arc(a,t*6.,.086+.12*charge));
        if(technique==1.){
          // A cutting edge with a bright tip and a trailing crescent.
          float k=front.y*front.y*1.17+.28*front.y;
          float slash=front.x+k-.043;
          float ends=1.-smoothstep(.19,.42,abs(front.y));
          luminance+=flight*ends*(1.42*glow(slash,.017)+.34*glow(slash+.065,.044));
          luminance+=.28*tail*glow(p.y+.32*(q-v),.019);
        }else if(technique==2.){
          float along=(1.-abs(2.*clamp(q,0.,1.)-1.));
          float a0=q*39.+floor(t*19.)*.7;
          float bolt=p.y-along*(.106*sin(a0)+.07*sin(2.07*a0+3.)+.026*sin(4.81*a0));
          luminance+=tail*(1.71*glow(bolt,.014)+.55*glow(bolt+.083*along*sin(a0*.54),.008)
            +.32*glow(bolt,.111));
        }else if(technique==3.){
          float aperture=.052+.046*sin(q*3.14159);
          float helix=aperture*cos(32.*q-t*17.);
          luminance+=tail*(.64*glow(p.y,aperture*.32)+.33*glow(abs(p.y)-abs(helix),.009)
            +.113*glow(p.y,aperture*1.32));
          luminance+=flight*glow(length(front),.061)*.63;
        }else if(technique==4.){
          float radius=length(front);
          luminance+=flight*(glow(radius,.13)+.82*arc(front,t*11.,.19)+.62*arc(front,-t*8.,.245));
          luminance+=.64*tail*glow(p.y-.07*sin(27.*q-18.*t),.03);
          luminance+=charge*line(local-.318,.011);
        }else if(technique==5.){
          float y=p.y+.021*sin(x*18.-t*13.)+.02*sin(x*27.-t*19.);
          float plume=abs(y)-(.041+.081*q)*(1.+.21*sin(33.*x+41.*y-t*15.));
          luminance+=tail*(.4*glow(plume,.026)+.53*glow(p.y,.083+.042*q));
          luminance+=flight*.65*glow(length(front),.125);
        }else if(technique==6.){
          float wave=sin(x*15.-t*19.);
          float edge=abs(p.y)-.099-.029*wave;
          luminance+=tail*(.88*glow(p.y,.023)+.49*glow(edge,.012));
          luminance+=flight*glow(max(abs(front.y),abs(front.x))-.102,.015);
        }else if(technique==7.){
          float pulse=.062+.21*(1.-v);
          float pincer=front.x+1.67*pow(abs(abs(front.y)-pulse),2.);
          luminance+=flight*glow(pincer,.016)*smoothstep(.082,.18,abs(front.y)+v*.096)
            *(1.-smoothstep(.21,.39,abs(front.y)));
          luminance+=.34*tail*glow(abs(p.y)-.066-.15*(1.-q),.041);
        }else if(technique==8.){
          float wave=sin(14.*x-t*17.)+.33*sin(39.*x-t*36.);
          float crest=p.y-wave*(.03+.09*q);
          luminance+=tail*(.42*glow(crest,.073)+.56*glow(crest-.052,.014));
          luminance+=flight*(.73*arc(front,t*11.,.156)+.52*glow(length(front),.11));
        }else if(technique==9.){
          float d=abs(p.y)-.062*abs(cos(21.*x-t*18.));
          luminance+=tail*(.84*glow(d,.013)+.41*glow(p.y,.048));
          luminance+=flight*glow(min(abs(front.x),abs(front.y)),.015)
            *(1.-smoothstep(.017,.218,length(front)));
        }else if(technique==10.){
          float r=length(front);
          float a=atan(front.y,front.x)+t*5.;
          float spike=pow(abs(cos(a*3.)),14.);
          luminance+=flight*(.95*glow(r,.068+.164*spike)+.47*arc(front,t,.141));
          luminance+=tail*(.55*glow(p.y,.041)+.42*glow(abs(p.y)-.164*abs(sin(x*9.-t*11.)),.009));
        }else if(technique==11.){
          float r=length(front);
          float angle=atan(front.y,front.x);
          float ticks=step(.49,cos(12.*angle));
          float hand=glow(sin(angle+t*6.)*r,.013);
          luminance+=flight*(.78*glow(r-.204,.012)+.89*glow(r-.167,.013)*ticks
              +.77*hand*(1.-smoothstep(.065,.19,r)));
          luminance+=.38*tail*glow(p.y,.033);
        }else if(technique==12.){
          float r=length(front);
          float a=atan(front.y,front.x);
          luminance+=flight*(.8*glow(r-.24,.012)+.79*glow(r,.05+.25*pow(abs(cos(2.*a)),19.)));
          luminance+=.42*tail*glow(p.y,.083);
        }else{
          float angle=atan(front.y,front.x);
          float d=length(front);
          luminance+=flight*(.96*glow(d,.108)+line(d-.148-.028*sin(angle*7.+t*9.),.019));
          luminance+=tail*.32*glow(p.y,.083);
        }
        vec2 centre=mix(b,a,reverse);
        float r=length(centre),angle=atan(centre.y,centre.x);
        float spike=pow(abs(cos(7.*angle-.35)),13.);
        float shock=r-.085-.54*sqrt(phase);
        float burst=glow(r,.11+.115*spike)+.79*glow(shock,.016)+.36*glow(shock-.044,.009);
        burst+=spike*smoothstep(-.63,-.06,-r)*.52;
        luminance+=burst*hit*.56;
        float crop=1.-smoothstep(.61,.76,max(abs(p.y),abs(p.x)-.5*width));
        vec3 hue=mix(tint,hot,smoothstep(.34,1.31,luminance));
        gl_FragColor=vec4(hue*min(1.12,luminance)*crop,.95*energy);
      }`
  }));
  mesh.name='Attaque · projection';
  mesh.frustumCulled=false;
  mesh.renderOrder=3;
  return mesh;
}

export function battlePulse(attacker,eco,reduced){
  const root=new T.Group();
  const {attack,heads}=resolveHologramMonsterProfile(attacker);
  const contact=attack==='blade'||attack==='pincer'||attack==='impact';
  if(reduced)return {root,contact,update(){}};
  const [base,bright]=spectrum[attack]||palettes[attacker.attribute]||palettes.LIGHT;
  const breath=attack==='dragon-burst'||attack==='dragon-flame';
  const reach=breath?.233:attack==='dark-magic'?.216:contact?.18:.1;
  const altitude=breath?.684:attack==='dark-magic'?.664:attack==='lightning'?.815:.563;
  const u={tint:{value:new T.Color(base).convertLinearToSRGB()},energy:{value:1},
    hot:{value:new T.Color(bright).convertLinearToSRGB()},
    ...jets(attack),width:{value:1},reverse:{value:0},
    t:{value:0},hit:{value:0},charge:{value:0},phase:{value:0},travel:{value:0},px:{value:1},returning:{value:0}};
  const beam=strikeSheet(u),sparks=fragments(u,eco);
  sparks.renderOrder=4;
  root.add(beam,sparks);
  const sheets=[beam];
  if(heads===3){
    for(let i=0;i<2;i++){
      const side=strikeSheet({...u,width:{value:1},tint:{value:new T.Color(i?0x81d0ff:0x586fff).convertLinearToSRGB()}});
      sheets.push(side);
      root.add(side);
    }
  }
  const source=new T.Vector3(),target=u.hitPoint.value;
  const x=source.clone(),y=source.clone(),z=source.clone(),basis=new T.Matrix4();
  // Only the visible combatants receive this light. Reuse one moving
  // source for the three converging jets, without relighting the city.
  const illumination=eco?null:{
    point:{value:new T.Vector3()},
    inverseRadius:{value:1},
    tint:{value:new T.Color(base).lerp(new T.Color(bright),.16)},
    energy:0,
    get value(){return root.visible?this.energy:0;}
  };
  return {root,contact,illumination,update(t,start,end,size,px,result,outlets,direct=false){
    const counter=!!result.attackerDestroyed||result.attackerDamage>0;
    const rebound=counter&&t>impact;
    target.set(end-(direct?.04:.11)*size,direct?1.06:.054+size*.565,direct?.14:.314*size);
    u.energy.value=outlets?.length===3?.406:1;
    u.heads.value=outlets?.length===3?3:1;
    u.scale.value=size;
    u.reverse.value=+rebound;
    u.t.value=t;
    u.returning.value=+counter;
    u.px.value=px;
    u.charge.value=smoothstep(t,0,launch)*(1-smoothstep(t,launch,.92));
    u.hit.value=smoothstep(t,impact-.045,impact)*(1-smoothstep(t,impact+.079,impact+.73));
    u.phase.value=smoothstep(t,impact,impact+.79);
    // Fit the jet in 3D, starting at each animated mouth, converging at
    // the same point. Keep height perpendicular to its actual direction.
    for(const [i,sheet] of sheets.entries()){
      const outlet=outlets?.[i];
      sheet.visible=t>.01&&t<impact+.74&&(!i||!!outlet);
      if(i&&!outlet)continue;
      if(outlet)source.copy(outlet);
      else source.set(start+reach*size,.054+altitude*size,.324*size);
      x.subVectors(target,source);
      const length=Math.max(.15,x.length()/size);
      x.normalize();
      z.set(-x.z,0,x.x).normalize();
      y.crossVectors(z,x);
      basis.makeBasis(x,y,z);
      sheet.position.lerpVectors(source,target,.5);
      sheet.quaternion.setFromRotationMatrix(basis);
      sheet.scale.set((rebound?-1:1)*(length+1.52)*size,1.52*size,1);
      sheet.material.uniforms.width.value=length;
      u.outlets.value[i].copy(source);
    }
    u.travel.value=rebound?(t-impact)/.292:(t-launch)/(impact-launch);
    if(illumination){
      const {point}=illumination;
      const head=T.MathUtils.clamp(u.travel.value,0,1);
      point.value.lerpVectors(u.outlets.value[0],target,rebound?1-head:head);
      if(u.heads.value===3){
        const [main,left,right]=u.outlets.value;
        x.addVectors(left,right).addScaledVector(main,-2);
        point.value.addScaledVector(x,(rebound?head:1-head)/3);
      }
      point.value.z+=.091*size;
      root.localToWorld(point.value);
      illumination.inverseRadius.value=1/Math.max(.01,.7*size);
      const flight=smoothstep(t,launch-.11,launch+.18)*(1-smoothstep(t,impact-.14,impact));
      illumination.energy=2.28*u.charge.value+1.84*flight+3.03*u.hit.value;
    }
    sparks.visible=t>.01&&t<impact+.73;
  }};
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
  const {attack}=resolveHologramMonsterProfile(attacker);
  const [base,bright]=spectrum[attack]||palettes[attacker.attribute]||palettes.LIGHT;
  const guard=defender.position==='defense';
  const counter=result.attackerDestroyed||result.attackerDamage>0;
  const u={
    ...jets(attack,true),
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
        sparks.visible=t>.01&&t<impact+.73;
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
