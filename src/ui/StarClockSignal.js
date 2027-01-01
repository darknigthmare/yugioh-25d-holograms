import * as T from 'three';
import { clockSquare,inClockCafe,inClockSquare } from '../content/StarClockSquare.js';
import { locatorRecord,locatorSlots } from '../content/StarLocator.js';

// One quad carries the floor beam and all six panes. Its lower edge stays
// on the brass emitter while the projected face hovers above it.
const vertex=`
  uniform float seconds;
  varying vec2 uv0;
  void main(){
    uv0=vec2(uv.x,2.*uv.y-1.);
    vec3 point=position;
    point.y+=.043*uv.y*sin(seconds*1.387);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
  }
`;
const fragment=`
  uniform float seconds,night,brightness;
  uniform vec3 topRow,bottomRow;
  varying vec2 uv0;
  float aa;
  float line(float d,float w){return 1.-smoothstep(w-aa,w+aa,abs(d));}
  float bevel(vec2 p,vec2 size,float r){
    vec2 d=abs(p)-size;
    return max(max(d.x,d.y),d.x+d.y+r);
  }
  void main(){
    vec2 p=uv0-.5;
    float t=seconds;
    aa=fwidth(uv0.y)+.0015;
    vec3 cyan=vec3(.373,.967,1.);
    vec3 amber=vec3(1.,.839,.379);
    if(uv0.y<0.){
      float h=uv0.y+1.;
      float width=.021+h*.339;
      float ray=abs(p.x)/width;
      float cone=(1.-smoothstep(.15,1.,ray))*(.13+.47*pow(1.-h,4.));
      float strands=line(abs(p.x)-width,.002)*.173+line(abs(p.x)-width*.74,.001)*.086;
      float glow=exp(-length(vec2(p.x,h*2.))*14.);
      float fade=1.-smoothstep(.84,1.,h);
      gl_FragColor=vec4(cyan+glow*.52,brightness*(glow+cone+strands)*fade);
      return;
    }
    float gate=bevel(p,vec2(.452,.468),.094);
    float trim=line(gate,.008)+.36*line(gate+.044,.002);
    float stripe=.4+.2*cos(285.*p.y+t*2.);
    float lift=fract(t*.27+.34);
    float sweep=line(p.y+.5-lift,.016)*smoothstep(.0,.11,lift)*(1.-smoothstep(.84,1.,lift));
    float face=1.-smoothstep(-.02,.0,gate);
    float lamp=exp(-abs(gate)*24.);
    vec2 grid=uv0*vec2(4.5,3.546)-vec2(.75,.773);
    bool inner=all(lessThan(grid,vec2(3.,2.)))&&all(greaterThan(grid,vec2(0.)));
    float light=0.,key=0.;
    if(inner){
      vec2 cell=fract(grid)-.5;
      float radius=bevel(cell,vec2(.426,.419),.126);
      vec3 held=grid.y>1.?topRow:bottomRow;
      float collected=grid.x<1.?held.x:grid.x<2.?held.y:held.z;
      float wire=line(radius,.046);
      float inset=step(radius,0.);
      light=.59*wire+collected*(.838*inset+.247*wire);
      key=collected;
    }
    float bars=line(abs(p.y)-.359,.013)*step(abs(p.x),.247);
    float indicator=lamp*.438+trim*.866+sweep*face*.372+bars*.76;
    float alpha=indicator+face*(.381+stripe*.211+light*.493);
    vec3 tint=mix(cyan,amber,key);
    vec3 col=mix(vec3(.026,.139,.258),tint,min(1.,light+.069*stripe))+
      cyan*indicator*(.851+.156*night);
    gl_FragColor=vec4(col,clamp(alpha*brightness,0.,.951));
  }
`;

// Key each panel to the same compass position as the card it lights up
// in the street map. A single projected pair is visible in free walk.
export function clockSignal(scene,state={history:[]}){
  const uniforms={seconds:{value:0},night:{value:0},topRow:{value:new T.Vector3()},
    bottomRow:{value:new T.Vector3()},brightness:{value:1}};
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    toneMapped:false,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
  const geo=new T.PlaneGeometry(1.093,1.824);
  const screens=[-1,1].map(s=>{
    const mesh=new T.Mesh(geo,material);
    mesh.name='Place de l’Horloge · cartes de localisation';
    mesh.position.set(clockSquare.x+s*2.761,.931,clockSquare.z);
    mesh.renderOrder=2;
    mesh.visible=false;
    scene.add(mesh);
    return mesh;
  });
  let stamp=-1;
  const tester=new T.Raycaster();
  return {
    draw(t,eye,night,view){
      const p=state.spot||eye;
      const inStreet=view==='walk'&&inClockSquare(p)&&!inClockCafe(p);
      const range=Math.hypot(eye.x-clockSquare.x,eye.z-clockSquare.z);
      for(const screen of screens){
        const {x,z}=screen.position,dist=Math.hypot(eye.x-x,eye.z-z);
        screen.visible=inStreet&&dist>2.32&&range<32;
        if(!screen.visible)continue;
        screen.rotation.y=Math.atan2(eye.x-x,eye.z-z);
      }
      if(!inStreet||range>=32)return;
      uniforms.seconds.value=t;
      uniforms.night.value=night;
      uniforms.brightness.value=T.MathUtils.smoothstep(range,1.42,3.459);
      if(stamp===state.history.length)return;
      stamp=state.history.length;
      const list=locatorRecord(state).pieces;
      const slots=Array(6).fill(0);
      for(const id of list)slots[locatorSlots[id]]=1;
      uniforms.topRow.value.fromArray(slots);
      uniforms.bottomRow.value.fromArray(slots,3);
    },
    picked(ray){
      if(uniforms.brightness.value<.15)return false;
      tester.ray.copy(ray);
      return screens.some(screen=>screen.visible&&tester.intersectObject(screen,false)[0]?.uv.y>.48);
    }
  };
}
