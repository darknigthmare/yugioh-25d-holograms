import * as T from 'three';
import { sailingPose,westBerth } from './BayLink.js';

const sides=[-1,1],turn=Math.PI*2;
const brass=0xe6a751,edge=0xffdb8b,bronze=0x9c5f32,enamel=0x152338;

function layout(island){
  return island?
    {x:0,z:15.8,span:2.28,height:2.25,radius:.38,depth:.38}:
    {x:westBerth.x,z:53.81,span:3.48,height:2.38,radius:.48,depth:.416};
}

// A single batch for both fittings. The two outward-facing dials repeat
// on the reverse, so the punch reads from the stairs and from the launch.
function lanterns({span,height,radius,depth},eco){
  const pos=[],finish=[],index=[];
  const n=eco?12:20;
  const metal=0,glass=1,lower=2,upper=3,first=4,second=5;
  function face(col,kind,...points){
    const i=pos.length/3;
    for(const p of points){
      pos.push(...p);
      finish.push(col>>16,(col>>8)&255,col&255,kind);
    }
    index.push(i,i+1,i+2);
    if(points.length===4)index.push(i,i+2,i+3);
  }
  for(const s of sides){
    const x=s*span;
    // Clasp around the existing post. Keep its axis and the clear width
    // of both landings. Top and bottom lenses open on different routes.
    function sleeve(y,h,a,b,col,kind=metal){
      const point=(i,r,v)=>[x+r*Math.cos(i*turn/n),height+v,r*Math.sin(i*turn/n)];
      for(let i=0;i<n;i++)face(col,kind,point(i,a,y),point(i,b,y+h),point(i+1,b,y+h),point(i+1,a,y));
    }
    for(const sign of sides){
      const lens=sign>0?upper:lower;
      sleeve(.29*sign,sign*.25,.325,.302,enamel);
      sleeve(.48*sign,sign*.06,.308,.376,edge);
      sleeve(.54*sign,sign*.057,.376,.366,brass);
      sleeve(.597*sign,sign*.255,.366,.359,0xffffff,lens);
      sleeve(.852*sign,sign*.074,.359,.363,brass);
      sleeve(.926*sign,sign*.097,.363,.27,bronze);
      sleeve(1.023*sign,sign*.057,.294,.259,edge);
      for(let i=0;i<8;i++){
        const at=(a,v)=>[x+.37*Math.cos(a),height+sign*v,.37*Math.sin(a)];
        const a=i*turn/8;
        face(brass,metal,at(a-.058,.59),at(a-.058,.86),at(a+.058,.86),at(a+.058,.59));
      }
    }
    sleeve(-.29,.58,.319,.319,bronze);
    // Fluted bezel with recessed enamel, minute marks and a faceted
    // five-point star. Opposite halves light up until the return voyage.
    for(const f of sides){
      const at=(a,r,d)=>[x+radius*r*Math.sin(a),height+radius*r*Math.cos(a),f*(depth+d)];
      function rim(a,b,r,R,d,D,col,kind=metal){
        face(col,kind,at(a,r,d),at(b,r,d),at(b,R,D),at(a,R,D));
      }
      for(let i=0;i<n;i++){
        const a=i*turn/n,b=(i+1)*turn/n;
        rim(a,b,1,1,-.167,-.057,i%2?bronze:brass);
        rim(a,b,1,.6,-.167,-.19,bronze);
        rim(a,b,1,.95,-.057,-.009,edge);
        rim(a,b,.95,.85,-.009,-.009,brass);
        rim(a,b,.85,.803,-.009,-.041,bronze);
        face(enamel,metal,at(a,.803,-.041),at(b,.803,-.041),at(0,0,-.041));
        if(!eco||i%2===0)rim(a-.035,a+.035,.858,.934,-.006,-.006,edge,glass);
      }
      for(let i=0;i<10;i++){
        const a=i*turn/10,b=(i+1)*turn/10;
        const r=i%2?.34:.793,R=i%2?.793:.34;
        const half=(i<5)===(s<0)?first:second;
        face(edge,metal,at(0,0,-.034),at(a,r,-.034),at(b,R,-.034));
        face(i%2?0xffdcb4:0xfff9cd,half,at(0,0,.005),at(a,r*.89,-.026),at(b,R*.89,-.026));
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('finish',new T.Uint8BufferAttribute(finish,4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function lanternMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 finish;
      uniform float phase,joinLight;
      uniform vec3 tint;
      varying vec3 hue;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        vec3 base=finish.xyz/255.;
        vec3 n=normalize(normalMatrix*normal);
        vec3 eye=normalize(-v.xyz);
        float glint=pow(abs(dot(n,normalize(vec3(.3,.9,.44)+eye))),16.);
        float rim=1.-abs(dot(n,eye));
        hue=base*(.53+.47*abs(dot(n,vec3(.39,.8,.44))))+vec3(.4,.26,.1)*glint;
        float kind=finish.w;
        if(kind==1.)hue=base;
        if(kind==2.||kind==3.){
          bool amber=phase==2.||phase==4.;
          bool lit=phase>1.&&amber==(kind==3.);
          float stripe=sin(55.*position.y)*.055;
          hue=tint*(lit?1.:.28)+vec3(.08,.08,.102)+rim*.35+stripe;
        }
        if(kind>=4.){
          float lit=kind==4.?1.:joinLight;
          hue=mix(vec3(.25,.136,.096),mix(tint,base,.37)+.19*glint,lit);
        }
      }`,
    fragmentShader:'varying vec3 hue;void main(){gl_FragColor=vec4(hue,1.);}'
  });
}

// Billboards and ribbons of reflected light in one additive pass. Luminous
// wakes, never physical buoys, where the city taxi crosses the ferry lane.
function lights(island,eco,{span,height,depth,x:origin,z:pier}){
  const pos=[],data=[],index=[],uv=[];
  function glow(x,y,z,kind,size,step){
    const i=pos.length/3;
    for(const a of sides)for(const b of sides){
      pos.push(x,y,z);
      data.push(kind,size,step);
      uv.push(a,b);
    }
    index.push(i,i+1,i+2,i+1,i+2,i+3);
  }
  const total=island?(eco?7:11):(eco?11:17);
  const sea=island?-2.3:-1.24;
  // The second punch appears beneath the hull as it leaves the berth.
  const berth=sailingPose(island,0);
  glow(berth.x-origin,sea,berth.z-pier,5,island?1.54:2.08,0);
  for(const s of sides){
    // Use the jewels already set on top of each lintel.
    glow(span*s,island?6.55:6.61,0,6,1.56,s);
    for(const f of sides){
      const z=f*(depth+.026);
      glow(span*s,height,z,0,.97,s);
      for(const row of sides)glow(span*s,height+row*.725,z,1,.95,row);
    }
    if(!eco)for(let i=0;i<10;i++){
      const angle=i*2.4;
      glow(span*s+.45*Math.sin(angle),height,.45*Math.cos(angle),2,.046,i*.1+(s+1)*.025);
    }
    for(let i=0;i<=total;i++){
      const u=Math.pow(i/total,.62),p=sailingPose(island,u);
      const w=island?1.67:2.13+.73*Math.sin(p.progress*Math.PI);
      const x=p.x-origin+s*w*Math.cos(p.yaw);
      const z=p.z-pier-s*w*Math.sin(p.yaw);
      const scale=island?.73:1;
      glow(x,sea,z,3,scale,p.progress);
      glow(x,sea,z,4,scale,p.progress);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('light',new T.Float32BufferAttribute(data,3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius+=2;
  return geo;
}

function glowMaterial(uniforms,island){
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,
    // Add light to the scene, without writing the billboard's rectangular
    // silhouette into the alpha mask used by the quay reflection.
    transparent:true,depthWrite:false,forceSinglePass:true,blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      attribute vec3 light;
      uniform float time,phase,joinLight;
      varying vec2 coord;
      varying vec3 effect;
      void main(){
        float kind=light.x,r=light.y,k=light.z;
        bool amber=phase==2.||phase==4.;
        coord=uv;
        float gain=.20+.036*sin(2.*time+k);
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        if(kind==0.){
          gain+=.48*sin(joinLight*3.141593);
        }else if(kind==1.){
          gain=phase>1.&&amber==(k>0.)?.42:0.;
        }else if(kind==2.){
          float v=fract(time*.37+k);
          p.y+=(amber?1.:-1.)*(.25+1.6*v);
          p.x+=.12*sin(2.*time+22.*k);
          gain=phase>1.?sin(v*3.141593):0.;
        }else if(kind==6.){
          gain=amber?(.32+.19*joinLight)*(.87+.25*cos(time*2.65+k)):0.;
        }else if(kind>=3.){
          float pulse=.5+.5*cos(time*2.65-k*18.);
          gain=(.58+.42*pulse)*(amber?joinLight:phase>=3.?.58+.42*joinLight:0.);
          // The submerged branch only carries as far as the near lights.
          if(!amber)gain*=1.-smoothstep(15.,29.,distance(cameraPosition,p));
          if(cameraPosition.y<p.y)gain=0.;
          if(kind==5.){
            gain*=joinLight*(amber?0.:1.);
            p.xz+=r*uv;
          }else if(kind==4.){
            vec2 across=normalize(cameraPosition.xz-p.xz+vec2(.0001,0.));
            p.xz+=mat2(across.y,-across.x,across)*vec2(.86,1.53)*r*uv;
          }
          ${island?'p.y+=.13*sin(p.x*.67+time*.9)+.083*sin(p.z*.91+p.x*.4+time*1.6);':''}
          p.y+=kind==3.?(amber?.18:.12):${island?'.115':'.028'};
        }
        effect=vec3(kind,gain,k);
        vec4 v=viewMatrix*vec4(p,1.);
        if(kind!=4.&&kind!=5.)v.xy+=r*uv;
        gl_Position=gain>0.?projectionMatrix*v:vec4(0.,0.,2.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying vec3 effect;
      uniform float time;
      uniform vec3 tint;
      void main(){
        float r=dot(coord,coord),kind=effect.x;
        float amount=pow(max(0.,1.-sqrt(r)),2.);
        vec3 color=tint;
        if(kind==5.){
          // Fold a five-point star into one sector and measure each edge.
          float a=atan(coord.x,coord.y);
          float angle=abs(mod(a+.62832,1.25664)-.62832);
          float side=sqrt(r)*dot(vec2(sin(angle),cos(angle)),vec2(.94,.34));
          float edge=abs(side-.284);
          amount=exp(-33.*edge)*(.87+.13*sin(time*1.3+coord.y*46.))+.18*amount;
        }else if(kind==4.){
          float drift=coord.y*38.+effect.z*23.+time*2.1;
          float chop=.5+.5*sin(drift+.68*sin(drift*1.8+3.*coord.x));
          float smear=exp(-7.*abs(coord.x+.143*sin(drift)))*(.33+.67*chop);
          amount=smear*max(0.,1.-r)+.32*amount;
        }else if(kind>=2.){
          vec2 crossRay=abs(coord);
          float lamp=kind==3.?1.:.41;
          float glint=exp(-lamp*16.*(crossRay.x+crossRay.y));
          glint+=exp(-lamp*49.*min(crossRay.x,crossRay.y))*amount;
          color=tint*(.42*amount+1.52*glint)+vec3(glint*.54);
          amount=1.;
        }
        gl_FragColor=vec4(color,amount*effect.y);
      }`
  });
}

export function baySignal(scene,{island,eco,reduced}){
  let group,start=-Infinity;
  const uniforms={phase:{value:0},time:{value:0},joinLight:{value:0},tint:{value:new T.Vector3()}};
  function draw(phase,t,active){
    if(!active||!phase){
      if(group)group.visible=false;
      start=-Infinity;
      return;
    }
    if(!group){
      const pier=layout(island);
      group=new T.Group();
      group.name='Les deux poinçons';
      group.position.set(pier.x,0,pier.z);
      group.add(new T.Mesh(lanterns(pier,eco),lanternMaterial(uniforms)));
      group.add(new T.Mesh(lights(island,eco,pier),glowMaterial(uniforms,island)));
      scene.add(group);
    }
    // A resumed voyage already has both punches. Only the live handover
    // brightens the missing half and starts up the chain of lights.
    const previous=uniforms.phase.value;
    if(previous!==phase){
      start=group.visible&&!reduced&&(previous===2||previous===3)&&phase>=4?t:-Infinity;
      uniforms.phase.value=phase;
      if(phase===3||phase===5)uniforms.tint.value.set(.081,.97,.88);
      else uniforms.tint.value.set(1,phase===1?.79:.54,.092);
    }
    group.visible=true;
    uniforms.joinLight.value=phase<4?0:T.MathUtils.smoothstep(t-start,0,1.1);
    uniforms.time.value=reduced?0:t;
  }
  function dispose(){
    if(!group)return;
    group.removeFromParent();
    for(const mesh of group.children){
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    group=null;
  }
  return {draw,dispose};
}
