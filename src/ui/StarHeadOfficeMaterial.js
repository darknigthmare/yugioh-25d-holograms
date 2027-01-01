import * as T from 'three';
import { cityLetters } from './StarMedia.js';
import { onExhibitClose } from './CampaignResources.js';

// Coordinates in the same 1024 x 384 design grid as the signs.
export const panels={
  brand:[0,0,1024,128],company:[0,128,1024,128],
  office:[0,256,512,128],station:[512,256,512,128]
};

// The matched set of signs uses the city's own typeface. Draw the angular
// wordmark as strokes so that its weight is stable on phones and desktop.
function wordmark(ctx){
  const paths={
    D:[[[8,87],[8,9],[51,9],[65,23],[65,74],[51,87],[8,87]]],
    U:[[[8,0],[8,74],[21,87],[51,87],[64,74],[64,0]]],
    E:[[[71,9],[8,9],[8,87],[71,87]],[[8,47],[60,47]]],
    L:[[[8,0],[8,87],[68,87]]],
    S:[[[71,9],[19,9],[8,20],[8,39],[17,48],[55,48],[64,57],[64,76],[53,87],[0,87]]],
    Y:[[[8,0],[8,23],[36,50],[64,23],[64,0]],[[36,50],[36,96]]],
    T:[[[0,9],[73,9]],[[36,9],[36,96]]],
    M:[[[8,96],[8,9],[14,9],[40,48],[66,9],[72,9],[72,96]]]
  };
  ctx.save();
  ctx.transform(1.015,0,-.183,1,39,16);
  ctx.strokeStyle='#f6fbff';
  ctx.lineWidth=17;
  ctx.lineJoin='bevel';
  for(const letter of 'DUEL SYSTEMS'){
    if(letter===' '){
      ctx.translate(42,0);
      continue;
    }
    for(const [p,...points] of paths[letter]){
      ctx.beginPath();
      ctx.moveTo(...p);
      for(const q of points)ctx.lineTo(...q);
      if(letter==='D')ctx.closePath();
      ctx.stroke();
    }
    ctx.translate(letter==='M'?93:85,0);
  }
  ctx.restore();
}

export function officeLetters(eco,exhibits){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return null;
  canvas.width=eco?512:1024;
  canvas.height=canvas.width*3/8;
  const texture=new T.CanvasTexture(canvas);
  texture.name='Siège · enseignes';
  texture.anisotropy=eco?1:4;
  let closed=false;
  onExhibitClose(texture,()=>{closed=true;});
  function paint(jp){
    ctx.save();
    ctx.scale(canvas.width/1024,canvas.height/384);
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(let i=0;i<3;i++){
      const y=i*128,wash=ctx.createLinearGradient(0,y,0,y+128);
      wash.addColorStop(0,'#142d4b');
      wash.addColorStop(.58,'#071933');
      wash.addColorStop(1,'#0e2037');
      ctx.fillStyle=wash;
      ctx.fillRect(0,y,1024,128);
    }
    wordmark(ctx);
    ctx.font=jp?'700 110px CityJP':'900 108px sans-serif';
    ctx.fillStyle='#dbf6ff';
    ctx.fillText(jp?'デュエルシステム':'DUEL SYSTEMS',512,jp?184:195,960);
    ctx.font='900 65px sans-serif';
    ctx.fillStyle='#fffcde';
    ctx.fillText('SIÈGE DU TOURNOI',256,324,475);
    ctx.fillStyle='#1661a1';
    ctx.fillRect(594,266,141,108);
    ctx.fillStyle='#ffffff';
    ctx.fillText('M03',665,324,109);
    ctx.font='900 56px sans-serif';
    ctx.fillText('CENTRE',872,jp?296:324,225);
    if(jp){
      ctx.font='700 44px CityJP';
      ctx.fillStyle='#9edef6';
      ctx.fillText('中央駅',872,347);
    }
    ctx.beginPath();
    ctx.moveTo(581,286);
    ctx.lineTo(545,320);
    ctx.lineTo(581,354);
    ctx.strokeStyle='#ffca64';
    ctx.lineWidth=16;
    ctx.stroke();
    ctx.restore();
    texture.needsUpdate=true;
  }
  paint(false);
  exhibits.push(cityLetters().then(jp=>{if(jp&&!closed)paint(true);}));
  return texture;
}

// Surface bytes 0–5 are shared with the relief workshop. Additional
// channels keep the lights, service vents and lettering in the same draw.
export const beacon=6,screen=7,vent=8,tarmac=9,ice=10,glass=11,plinth=12;

export function officeMaterial(uniforms,chrome=false){
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,uniforms,defines:chrome?{CASTING:1}:{},
    vertexShader:`
      attribute vec4 finish;
      varying vec3 world,n;
      varying vec4 paint;
      void main(){
        paint=vec4(finish.rgb/255.,finish.a);
        world=position;
        n=normal;
        #ifdef CASTING
          world=(instanceMatrix*vec4(world,1.)).xyz;
          n=mat3(instanceMatrix)*normal;
        #endif
        world=(modelMatrix*vec4(world,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float dusk,wet,clock;
      uniform vec3 sun;
      varying vec3 world,n;
      varying vec4 paint;
      #ifndef CASTING
        uniform sampler2D letters;
        uniform vec4 podium[3];
      #endif
      float rand(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        return fract(dot(q+13.41,q.zxy*17.));
      }
      float band(float x,float r,float a){return 1.-smoothstep(r-a,r+a,abs(x));}
      void main(){
        vec3 eye=cameraPosition-world;
        vec3 dir=normalize(eye),N=normalize(n);
        if(dot(N,dir)<0.)N=-N;
        vec3 r=reflect(-dir,N);
        float diffuse=.57+.34*max(0.,dot(N,sun))+.19*N.y;
        float edge=pow(clamp(1.-dot(dir,N),0.,1.),3.);
        float sunset=1.-abs(1.-dusk*2.);
        vec3 mist=mix(vec3(.69,.85,.98),vec3(.135,.163,.304),dusk)+sunset*vec3(.18,.014,-.055);
        vec3 zenith=mix(vec3(.109,.455,.82),vec3(.03,.065,.187),dusk);
        vec3 sky=mix(mist,zenith,smoothstep(.0,.43,r.y));
        sky+=sunset*vec3(.38,.083,.012)*band(r.y-.068,.047,.236);
        vec3 key=mix(vec3(.98,1.,1.06),vec3(.36,.5,.75),dusk)+sunset*vec3(.31,.038,-.135);
        vec3 air=key*diffuse;
        float glint=pow(max(0.,dot(r,sun)),67.)*(1.-dusk)*(1.-wet*.61);
        float h=world.y;
        float m=paint.a;
        vec3 c=paint.rgb*air;
        #ifdef CASTING
          // Cool mirror above the horizon, warm terrace lighting below.
          float gleam=smoothstep(-.068,.071,r.y);
          vec3 alloy=mix(vec3(.107,.183,.256),sky,gleam);
          alloy+=vec3(1.,.945,.849)*band(r.y-.15,.032,.089)*(.61+.25*dusk);
          alloy+=vec3(.32,.43,.57)*band(r.y+.615,.031,.129);
          vec3 foot=mix(vec3(.45,.5,.578),vec3(.998,.791,.57),dusk);
          alloy+=foot*band(r.y+.32,.049,.145)*.53;
          float counter=max(.0,dot(N,vec3(-.32,.19,.91)));
          vec3 faceLight=mix(vec3(1.),vec3(.87,.916,.935),dusk)*(.19+.28*counter);
          c=paint.rgb*(.51*air+.32*alloy+faceLight)+(.144*edge+glint)*key;
          c+=dusk*paint.rgb*mix(vec3(.51,.43,.295),vec3(.28,.39,.62),.55+.45*N.y)*(.24+.43*edge);
          c*=.93+.07*smoothstep(19.65,23.91,h);
          if(m>4.5)c=paint.rgb;
        #else
          float tint=smoothstep(12.,50.,h);
          float occlusion=.79+.21*tint;
          if(m<.5)c*=occlusion;
          else if(m<1.5){
            float reflection=.34+.61*smoothstep(-.23,.16,r.y);
            vec3 bounce=vec3(.76,.876,.97)*(.066+.056*wet)*(.78+.36*N.y);
            c=paint.rgb*(.65*air+.46*sky*reflection+bounce)+key*(glint+.125*edge);
          }else if(m<2.5||abs(m-11.)<.1){
            float mainGlass=step(10.5,m);
            vec2 axis=normalize(vec2(N.z,-N.x)+vec2(.0001));
            float across=dot(world.xz-vec2(32.73,-30.33),axis);
            vec2 grid=vec2(across/1.391,(h+.45)/3.227);
            vec2 f=fract(grid),a=clamp(.65*fwidth(grid),.004,.296);
            vec2 frame=smoothstep(vec2(.026,.054)-a,vec2(.026,.054)+a,min(f,1.-f));
            float pane=rand(floor(grid));
            float offset=.043*pane-.021,parallax=dot(r.xz,axis);
            float sector=floor(9.*parallax+.116*across+offset);
            float roof=.16+.5*rand(vec2(sector,1.))-.018*h;
            float skyline=smoothstep(roof-.016,roof+.016,r.y+offset);
            vec3 mirror=(sky+vec3(.88,.77,.57)*glint)*mix(vec3(.22,.38,.55),vec3(1.),skyline);
            mirror+=vec3(.36,.396,.44)*band(r.y+.21*parallax-.212+offset,.038,.071)*(1.-dusk);
            mirror+=vec3(.24,.28,.36)*band(r.y+.21*parallax-.32+offset,.009,.026)*(1.-dusk);
            // Shift blinds and ceiling lights independently behind the glazing.
            vec2 interior=f+vec2(parallax*.21,-r.y*.26);
            float tier=band(interior.y-.715,.045,a.y)*band(interior.x-.5,.343,a.x);
            float blind=step(.68,pane)*smoothstep(.27,.363,interior.y);
            float slats=1.-.24*cos(interior.y*39.)*(1.-smoothstep(.03,.088,a.y));
            vec3 room=vec3(.04,.087,.138)+blind*vec3(.246,.293,.333)*slats;
            float use=step(.536,pane)*(.37+.62*pane);
            vec3 bulb=mix(vec3(1.,.723,.425),vec3(.493,.868,1.),step(.826,pane));
            room+=bulb*use*(.151+.48*tier+.522*dusk)*(.586+.414*interior.y);
            vec3 paneTint=paint.rgb*(.19+.184*pane)+mirror*(.734+.241*edge);
            vec3 win=mix(room,paneTint,.674+.044*mainGlass-.349*dusk);
            vec3 rail=vec3(.064,.119,.207)*key+vec3(.35,.47,.59)*band(f.y-.042,.012,a.y);
            float top=band(f.y-.923,.056,a.y);
            win*=1.-.245*top;
            c=mix(rail,win,frame.x*frame.y)*occlusion+mainGlass*.042*vec3(.1,.77,1.);
          }else if(m<5.5)c=paint.rgb*(.93+.26*dusk);
          else if(m<6.5)c=paint.rgb*(.71+.56*pow(.5+.5*cos(clock*3.48),8.));
          else if(m<7.5)c=texture2D(letters,paint.rg).rgb*(.95+.19*dusk);
          else if(m<8.5)c*=.65+.35*cos(h*42.)*(1.-smoothstep(.05,.2,fwidth(h)));
          else if(m<9.5||m>11.5){
            vec2 uv=world.xz*.78,a=clamp(fwidth(uv)*.56,.006,.42);
            vec2 joints=smoothstep(vec2(.021)-a,vec2(.021)+a,abs(fract(uv)-.5));
            if(m<9.5)c*=.64+.251*joints.x*joints.y+.082*rand(floor(uv+.5));
            if(h>=18.2&&h<22.){
              float shade=1.;
              for(int i=0;i<3;i++){
                vec4 p=podium[i];
                vec2 d=world.xz-p.xy;
                if(m<9.5){
                  float radius=i==1?3.322:3.164;
                  shade*=.47+.53*smoothstep(radius-.13,radius+.69,length(d));
                }else{
                  vec2 q=mat2(p.z,p.w,-p.w,p.z)*d;
                  float l=length((q-vec2(-.394,.304))*vec2(3.21,2.4));
                  float r=length((q-vec2(.394,.488))*vec2(3.21,2.4));
                  float under=smoothstep(.285,1.7,min(l,r));
                  float span=length((d+vec2(.51,-.873))*vec2(.55,.35));
                  shade*=(.15+.85*under)*(.65+.35*smoothstep(.02,1.22,span));
                }
              }
              c*=shade;
            }
          }else c=paint.rgb*(.82+.37*dusk+.122*sin(2.84*clock-h*.34));
        #endif
        float haze=1.-exp(-.000038*dot(eye,eye)*(1.+2.65*wet));
        gl_FragColor=vec4(mix(c,mist,.91*haze),1.);
      }`
  });
  if(!chrome)material.map=uniforms.letters.value;
  return material;
}
