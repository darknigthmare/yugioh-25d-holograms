import * as T from 'three';

// The office floors are in metres. A cut corner connects the front to the
// side, so the same glazing continues around each building without a seam.
// One indexed shell for the district, including setbacks and roof plant.
export function skyline(scene,eco){
  const vertices=[],normal=[],glass=[],paint=[],index=[];
  const e=new T.Vector3(),n=new T.Vector3(),v=new T.Vector3();
  const chalk=0xd6e0e0,steel=0x657e92,pearl=0x95acb7,charcoal=0x344259,signal=0xe52c41;
  const cool=0x37658b,lagoon=0x307587,sky=0x6ba8c7,indigo=0x394975;
  // 0 solid, 1 curtain wall, 2 strip windows, 3 apartments, 4 lights,
  // 5 roof tiles, 6 ventilation, 7 photovoltaic glazing.
  function face(p,q,r,s,color,type=0,style=0){
    const base=vertices.length/3;
    e.fromArray(q).sub(v.fromArray(p));
    n.fromArray(s).sub(v).crossVectors(e,n).normalize();
    const nx=Math.round(n.x*127),ny=Math.round(n.y*127),nz=Math.round(n.z*127);
    const across=Math.max(1,Math.round(e.length()/(type===3?2.36:1.55)));
    const floors=Math.max(1,Math.round((s[1]-p[1])/(type===3?2.82:3.26)));
    for(const [a,i,j] of [[p,0,0],[q,1,0],[r,1,1],[s,0,1]]){
      vertices.push(...a);
      normal.push(nx,ny,nz);
      paint.push(color>>16,(color>>8)&255,color&255,type);
      glass.push(i*across,j*floors,style);
    }
    index.push(base,base+1,base+2,base,base+2,base+3);
  }
  let serial=0;
  function tower(x,z,y,w,d,h,color,type=0,cut=.05,dx=0,dz=0,taper=0,lid=0){
    const style=++serial*.073;
    function ring(offset,u,v,shrink){
      const a=w/2-shrink,b=d/2-shrink,c=Math.min(cut,a*.98,b*.98);
      return [[-a+c,b],[a-c,b],[a,b-c],[a,-b+c],[a-c,-b],[-a+c,-b],[-a,-b+c],[-a,b-c]]
        .map(([i,j])=>[x+i+u,y+offset,z+j+v]);
    }
    const foot=ring(0,0,0,0),cap=ring(h,dx,dz,taper);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      face(foot[i],foot[j],cap[j],cap[i],color,i%2&&cut<.7?0:type,style);
    }
    for(const [a,b,c,d] of [[0,1,4,5],[1,2,3,4],[5,6,7,0]])
      face(cap[a],cap[b],cap[c],cap[d],type&&type<4?steel:color,lid,style);
  }
  function block(x,z,base,w,d,height,color,type=1,cut=1.2){
    const top=base+height;
    tower(x,z,base,w,d,height,color,type,cut);
    tower(x,z,top,w+.2,d+.2,.39,type===3?chalk:pearl,0,cut,0,0,0,5);
    // Alternate plant layouts to break up the skyline in the airship
    // and tournament opening shots. Units sit on the roof slab.
    const side=(Math.round(Math.abs(x+z))%2||type===1)?1:-1;
    const hut=type===3?.79:type===2?1.38:.97;
    tower(x-w*.18*side,z,top+.39,w*.39,d*.6,hut,steel,6,.16,0,0,0,5);
    tower(x-w*.18*side,z,top+.39+hut,w*.405,d*.63,.115,pearl,0,.1,0,0,0,5);
    tower(x-w*.21*side,z+d*.1,top+.505+hut,w*.18,d*.23,.37,charcoal,6,.07);
    for(let i=0;i<2;i++){
      const base=top+.49+i*.106;
      tower(x+w*.207*side,z+(i-.5)*d*.305,base,w*.315,d*.279,.136,0x293f5a,0,.01,0,0,0,7);
    }
    if(height>=20){
      tower(x-w*.14*side,z-d*.12,top+.505+hut,.36,.36,1.8,chalk);
      tower(x-w*.14*side,z-d*.12,top+2.305+hut,.14,.14,2.1,steel);
      tower(x-w*.14*side,z-d*.12,top+4.405+hut,.15,.15,.27,signal,4);
    }
    if(eco)return;
    for(const s of [-1,1]){
      tower(x+w*.207*side,z+s*d*.151,top+.39,.81,d*.193,.158+.053*s,charcoal);
      tower(x+s*(w*.5-.72),z,top+.39,.08,.08,1.49,steel);
      tower(x+s*(w*.5-.72),z,top+1.88,.125,.125,.14,0xff4841,4);
      // Recessed service rails facing the alleys.
      tower(x,z+s*(d*.5-.11),top+.39,w+.18-2*cut,.13,.228,chalk);
    }
  }

  // A continuous foundation behind the arena. Never encroach on the
  // monorail (-16), the aqueduct or the six sanctuaries (from -47).
  tower(0,-37.4,-2,89.4,15.2,2.14,steel,0,2);
  tower(0,-37.4,.14,89.45,15.25,.18,pearl,0,2);
  for(const s of [-1,1]){
    const x=s*13.85;
    // Raked glass fins and white outrigger blades frame the roof.
    tower(x,-30.4,.25,9.3,9.9,11.06,steel,2,1.2);
    tower(x,-30.4,11.31,9.3,9.9,.61,chalk,0,1.2);
    tower(x,-30.4,11.92,9.24,9.84,16.3,s===1?cool:lagoon,1,2.15,s*2.7,-.85,.99);
    for(const wing of [-1,1]){
      const ax=x+wing*3.86,tilt=s*2.7-wing*.94;
      tower(ax,-30.5,11.84,1.06,8.52,17.4+s*wing*1.7,chalk,0,.47,tilt,-.75,.28);
      tower(ax,-26.18,11.86,.52,.19,16.23+s*wing*1.7,wing*s>0?signal:pearl,0,.05,tilt,-1.03,.042);
      tower(ax,-26.06,11.86,.11,.08,16.23+s*wing*1.7,0xc3ebff,4,.02,tilt,-1.03);
    }
    tower(x+s*2.7,-31.25,28.22,7.44,8.12,.59,chalk,0,1.6);
    tower(x+s*2.7,-31.25,28.81,5.05,6.53,1.14,charcoal,0,1.24);
    tower(x+s*2.7,-31.25,29.95,4.76,6.3,.19,0xc6f5ff,4,1.26);
    tower(x+s*2.9,-31.25,30.14,.36,.45,4.9,pearl);
    tower(x+s*2.9,-31.25,35.04,.18,.22,.21,0xff524b,4);

    const east=s===1;
    // The eastern end of the slab carries the headquarters. Its terrace
    // starts above the tunnel roof and looks across the clock precinct.
    if(east)tower(21.79,-24.25,-1.7,2.781,9.92,13.525,steel,2,.29);
    else{
      block(-24.3,-24.25,-1.7,8.1,9.92,23.1,steel,2,.29);
      block(-25.8,-36.49,.32,10.22,11.18,22.6,pearl,3,2.94);
      block(-37.4,-35,.32,10.15,9.53,36.4,sky,1,1.42);
    }
    block(s*6.86,-39.26,.32,10.6,8.6,east?12.4:17.2,steel,2,.23);
    tower(s*5.19,-39.4,8.28,10.07,6.77,1.93,sky,1,.4);
    // Upper stories on either side of the museum and the clock.
    block(s*23.38,-10.73,5.2,8.73,5.62,east?4.12:13.33,east?chalk:cool,east?3:2,.36);
    block(s*23.03,4.87,8.61,8.88,3.54,east?11.8:6.4,east?steel:pearl,3,.43);

    // Low-rise shop buildings above the Club and over the bridge entries.
    // These face the square. Keep the centre line open for the roof camera.
    const z=24.35;
    block(s*10.86,z,8.56,6.95,7.74,east?8.53:5.76,east?lagoon:steel,3,.6);
    block(s*17.53,z,8.56,6.26,7.74,east?12.37:8.51,east?sky:indigo,2,.28);
    tower(s*17.6,z,-1.6,6.04,7.6,10.16,steel,2,.4);
    for(let floor=0;floor<(east?4:3);floor++){
      const y=8.65+floor*2.79;
      tower(s*10.86,20.54,y,6.84,1.14,.21,chalk);
      tower(s*10.86,20.15,y+.55,6.76,.14,.91,floor%2?steel:pearl);
      tower(s*10.86,20.15,y+1.03,6.81,.16,.08,chalk);
    }
    // The station shops reach z=-29 and the working cranes extend to
    // z=27. Keep a second street behind them, clear of the north basins.
    const mid=s*120;
    for(const dir of [-1,1]){
      const offset=mid+dir*10.47;
      tower(offset,-35.6,-2.1,13.3,10.15,3.1,steel,0,.58);
      block(offset,-35.6,1,11.74,9.7,(dir===s?24.36:15.15)+(east?4:0),east?lagoon:pearl,east?1:3,1.74);
      block(mid+dir*(!east&&dir>0?10.83:14.37),36.8,-1.86,10.66,8.23,dir===s?16.32:11.66,east?pearl:cool,2);
      if(east&&dir<0)block(105.4,46.84,-1.86,8.28,10.4,25.9,cool,1,1.1);
      else if(!east&&dir>0)block(-119.486,40.93,-1.86,8.28,10.4,19.1,steel,3,.6);
      else block(mid+dir*24.15,43,-1.86,8.28,10.4,east?27.69:19.1,dir===s?sky:steel,dir===s?2:3,.6);
    }
    // Hotel towers at each end of the waterfront leave a gap behind
    // the visitor stands and keep the skyline clear of the monorail.
    block(162*s,-22.3,-1.86,13.1,12.7,east?23.24:31.32,sky,1,2.4);
    block(169*s,28.6,-1.86,15.64,9.41,east?18.56:26.15,pearl,3,.54);
    block(185*s,-9,-1.86,14.5,16,east?33:19.23,east?steel:lagoon,2,.56);
    block(188*s,13,-1.86,15.6,11.6,east?21.37:15.8,cool,1,1.73);

    // Two waterfront pavilions share the abutments of the suspension
    // bridges. Roof plant tops out below 31 m on the airship approach.
    // The full-length windows face the dial and the tide instrument.
    if(east){
      // Recess the north frontage of Clock Square behind the café.
      // A low wing faces the bridge, the curtain wall turns towards
      // the fountain with a freestanding rib at each chamfer.
      tower(82.57,19.65,-1.83,16.3,8.62,2.1,steel,0,.61);
      tower(82.57,19.65,.27,16.3,8.62,6.11,lagoon,1,.61);
      tower(82.57,19.65,6.38,16.46,8.78,.21,chalk,0,.69,0,0,0,5);
      tower(82.57,19.65,6.59,16.31,8.63,.085,0xffe6be,4,.65);
      tower(82.57,19.65,6.675,16.49,8.81,.176,pearl,0,.68);
      block(78.68,19.65,6.851,7.44,7.81,10.28,cool,2,.61);
      block(86.05,19.65,6.851,7.96,7.77,17.42,sky,1,.776);
      for(const d of [-1,1]){
        const x=86.05+3.38*d;
        tower(x,23.668,6.851,.62,1.11,18.34,chalk,0,.12,-d*.744,-.184,.062);
        tower(x,24.247,6.851,.124,.064,18.34,0xc0eaff,4,.01,-d*.744,-.207);
        tower(x-d*.744,23.49,25.191,.558,.992,.123,steel);
      }
      tower(86.05,19.77,25.78,.31,.31,2.82,steel);
      tower(86.05,19.77,28.6,.15,.15,1.43,pearl);
      tower(86.05,19.77,30.03,.17,.17,.23,signal,4);
      continue;
    }
    // The western pavilion wraps around the nursery. The upper studio
    // looks out over the water, with the tall office above the east wing.
    const pier=-85.55,wing=-78.102;
    tower(pier,17.41,-1.83,9.54,4.14,2.52,steel,0,.51);
    tower(pier,17.41,.69,9.66,4.27,.18,chalk,0,.56,0,0,0,5);
    tower(pier,17.41,.87,9.47,4.1,5.38,indigo,1,.48);
    tower(pier,17.41,6.25,9.62,4.27,.14,pearl,0,.55);
    tower(pier,17.41,6.39,9.56,4.21,.12,0x93f1ff,4,.53);
    tower(pier,17.41,6.51,9.71,4.3,.28,chalk,0,.57,0,0,0,5);
    tower(pier,17.41,6.79,8.12,3.13,.97,steel,6,.24);
    tower(pier,17.41,7.76,8.32,3.21,.17,chalk,0,.24);
    tower(wing,20.15,-1.83,5.76,9.32,2.52,steel,0,.52);
    tower(wing,20.15,.69,5.76,9.32,6.1,cool,1,.511);
    tower(wing,20.15,6.79,5.84,9.41,.294,chalk,0,.61);
    block(wing+.496,20.15,7.084,4.629,9.14,14.82,lagoon,2,.56);
    for(const dir of [-1,1]){
      const z=20.15+dir*3.778;
      tower(wing+2.688,z,7.084,.884,.697,15.81,chalk,0,.19,.624,-dir*.413,.113);
      tower(wing+3.156,z,7.084,.112,.187,15.81,0x8befef,4,.032,.491,-dir*.413);
    }
    tower(wing,20.15,23.61,.244,.268,4.002,steel);
    tower(wing,20.15,27.612,.165,.167,2.21,pearl);
    tower(wing,20.15,29.822,.182,.183,.235,signal,4);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true));
  geo.setAttribute('grid',new T.Float32BufferAttribute(glass,3));
  geo.setAttribute('paint',new T.Uint8BufferAttribute(paint,4));
  geo.setIndex(index);
  const uniforms={dusk:{value:0},wet:{value:0},sun:{value:new T.Vector3()}};
  const towers=new T.Mesh(geo,new T.ShaderMaterial({uniforms,toneMapped:false,
    vertexShader:`
      attribute vec4 paint;
      attribute vec3 grid;
      varying float localHeight;
      varying vec3 vNormal,world,facade;
      varying vec4 pigment;
      void main(){
        pigment=vec4(paint.rgb/255.,paint.a);
        world=(modelMatrix*vec4(position,1.)).xyz;
        localHeight=position.y;
        vNormal=normal;
        facade=grid;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float dusk,wet;
      varying float localHeight;
      uniform vec3 sun;
      varying vec3 vNormal,world,facade;
      varying vec4 pigment;
      float randomCell(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec3 eye=world-cameraPosition;
        vec3 n=normalize(vNormal),d=reflect(normalize(eye),n);
        vec3 wash=mix(vec3(.69,.85,.98),vec3(.135,.163,.304),dusk);
        float evening=1.-abs(2.*dusk-1.);
        wash+=vec3(.18,.014,-.055)*evening;
        vec3 col=pigment.rgb;
        float diffuse=.57+.39*max(0.,dot(n,sun))+.09*n.y;
        vec3 mono=mix(vec3(.94,1.,1.09),vec3(.38,.47,.68),dusk)*diffuse;
        float style=pigment.a;
        // The narrow streets are shaded by the opposite storefronts.
        // A warm band of sunlight picks out the parapets at dusk.
        float height=smoothstep(4.,24.,localHeight);
        float shade=.82+.18*height;
        vec3 wall=col*mono*shade*(1.+vec3(.31,.07,-.12)*evening*height);
        if(style>.5 && style<3.5){
          vec2 uv=facade.xy;
          vec2 edge=min(fract(uv),1.-fract(uv));
          vec2 aa=clamp(.65*fwidth(uv),vec2(.002),vec2(.23));
          float apartment=step(2.5,style),ribbon=step(1.5,style);
          vec2 gaps=vec2(.022+.012*ribbon+.064*apartment,.071+.084*ribbon+.049*apartment);
          vec2 bars=smoothstep(gaps-aa,gaps+aa,edge);
          float panel=bars.x*bars.y;
          float pane=randomCell(floor(uv)+floor(facade.z*92.));
          float high=smoothstep(-.19,.47,d.y+pane*.034);
          vec3 sky=mix(wash,mix(vec3(.19,.51,.85),vec3(.08,.11,.27),dusk),high);
          sky+=vec3(1.,.75,.46)*pow(max(0.,dot(d,sun)),98.)*(1.-dusk);
          // The lower glazing reflects the silhouette of the opposite
          // skyline. Parallax follows the eye, not the texture grid.
          float sector=floor(13.*(d.x+d.z*.71)+facade.z);
          float horizon=(.19+.45*randomCell(vec2(sector,facade.z)))-localHeight*.014;
          float across=smoothstep(horizon-.025,horizon+.02,d.y+pane*.026);
          sky*=mix(vec3(.28,.42,.55),vec3(1.),across);
          float occupied=smoothstep(.71,.74,pane);
          float blind=step(.66,pane)*step(.58,fract(uv.y));
          vec3 room=mix(vec3(.094,.163,.22),vec3(.53,.67,.7),blind);
          float strip=1.-smoothstep(.0,.06+aa.y,abs(fract(uv.y)-.74));
          room+=vec3(1.,.79,.51)*occupied*(.11+strip*.34+dusk*.51);
          float fresnel=pow(max(0.,1.-abs(dot(n,d))),3.);
          vec3 paneColor=mix(room,sky*(.72+.26*fresnel)+col*(.24+.15*pane),.71-.28*apartment-.26*dusk);
          paneColor*=.84+.16*height;
          float rail=1.-smoothstep(.0,.009+aa.y,abs(fract(uv.y)-gaps.y));
          wall+=vec3(.12,.15,.14)*rail;
          // Thin silver reveals run down the sunward side of each pane.
          float trim=1.-smoothstep(.01,.012+aa.x,abs(fract(uv.x)-gaps.x));
          wall+=vec3(.16,.18,.16)*trim*bars.y*diffuse;
          col=mix(wall,paneColor,panel);
        }else if(style>4.5){
          float solar=step(6.5,style);
          vec2 uv=world.xz*mix(vec2(.73,.88),vec2(1.48,2.16),solar);
          vec2 edge=min(fract(uv),1.-fract(uv));
          vec2 blur=clamp(fwidth(uv)*.48,.006,.42);
          vec2 joints=smoothstep(vec2(.02)-blur,vec2(.02)+blur,edge);
          float seam=1.-joints.x*joints.y;
          float stain=randomCell(floor(uv)+floor(29.*facade.z));
          col=wall*(.9+.13*stain-.31*seam);
          if(style>6.5){
            col+=vec3(.052,.105,.167)*(.62+.59*stain)+.25*seam;
            col+=.48*pow(max(0.,dot(d,sun)),24.)*vec3(1.,.84,.61)*(1.-dusk);
          }else if(style>5.5){
            float slat=.5+.5*cos(world.y*39.);
            col=wall*(.53+.47*slat*(1.-smoothstep(.03,.16,fwidth(world.y))));
          }
        }else if(style>3.5)col*=.9+.32*dusk;
        else col=wall;
        float mist=1.-exp(-.000048*dot(eye,eye)*(1.+2.65*wet));
        col=mix(col,wash,mist*.9);
        gl_FragColor=vec4(col,1.);
      }`
  }));
  towers.name='Business district · curtain walls';
  scene.add(towers);
  return (night,rain,sun)=>{
    uniforms.dusk.value=night;
    uniforms.wet.value=Number(rain)||0;
    uniforms.sun.value.copy(sun);
  };
}
