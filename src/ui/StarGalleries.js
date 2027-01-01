import * as T from 'three';
import { workshop,profile,stone,metal,crystal,silk,frost,lamp } from './StarRelief.js';

const sides=[-1,1], tau=2*Math.PI;
const brass=0xe6ac57,gold=0xffdf8b,copper=0xae6837,navy=0x182338,ink=0x0c1528;
const pearl=0xfff0cc, jade=0x5cedb6, garnet=0xd4304c, lapis=0x357ac8;
// The same materials are used throughout, but each hall has a different
// stone, silk, stained glass and light palette.
const palettes={
  3:[0x6d5544,0x704236,0x295469,0xffdb8a],
  4:[0x29315b,0x463377,0x3e68bd,0xb5cfff],
  7:[0x2a3656,0xa2223c,0x244a8a,0xffdc7b]
};

function material(eco,index){
  return new T.ShaderMaterial({
    uniforms:{time:{value:0},brightness:{value:1}},side:T.DoubleSide,toneMapped:false,
    defines:{MUSEUM:index===3},
    vertexShader:`
    uniform float time;
    attribute vec4 finish;
    varying vec3 pigment;
    varying vec3 local;
    varying float surface;
    void main(){
      vec3 p=position;
      vec3 n=normal;
      surface=mod(finish.w,8.);
      if(finish.w>=8.){
        bool large=finish.w<16.;
        float dir=sign(p.x);
        vec2 hub=vec2(dir*(large?4.71:5.12),large?4.38:2.86);
        float a=time*(large?.18:-.36)*dir;
        mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.xy=hub+spin*(p.xy-hub);
        n.xy=spin*n.xy;
      }
      local=p;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      vec3 eye=normalize(-mv.xyz);
      vec3 N=normalMatrix*n;
      if(dot(N,eye)<0.) N=-N;
      float fill=.62+.46*max(dot(N,vec3(-.39,.48,.78)),0.);
      pigment=finish.rgb/255.;
      if(surface<.5) pigment*=fill;
      else if(surface<2.5) {
        vec3 R=reflect(-eye,N);
        float ray=dot(R,vec3(.39,.73,.45));
        float highlight=pow(max(0.,1.-abs(ray-.62)),7.);
        float edge=pow(1.-clamp(dot(N,eye),0.,1.),2.);
        float metal=surface<1.5?1.:0.;
        float glint=.5+.5*cos(ray*13.+p.x*.73);
        pigment*=.34+.42*fill+.45*glint+.19*(1.-metal);
        pigment+=vec3(.5,.47,.36)*highlight+vec3(.22,.31,.48)*edge;
      }
    }`,
    fragmentShader:`
    uniform float brightness;
    varying vec3 pigment;
    varying vec3 local;
    varying float surface;
    void main(){
      vec3 c=pigment;
      float x=local.x,y=local.y,z=local.z;
      float u=abs(x)>6.35?z:x;
      if(surface<.5){
        float pool=1.-min(1.,abs(abs(u)-4.71)*.4);
        c*=.81+pool*.24+.125*sin(1.7*y);
        ${eco?'':`float vein=sin(y*11.+u*4.+sin(u*5.)+.63*sin(y*13.+u*11.));
        c+=.048*pow(vein*.5+.5,21.);`}
      }else if(surface<2.5){
        float sheen=.5+.5*sin(u*3.1+y*1.7);
        c*=.92+sheen*.11;
        if(surface<1.5)c+=vec3(.094,.082,.046)*pow(sheen,8.);
      }else if(surface<3.5){
        c*=.84+.16*sin(u*10.4)+.083*cos(u*18.)+.088*cos(y*3.);
      }else if(surface<4.5){
        float glow=1.-min(1.,abs(y-3.85)*.41);
        c*=.69+.38*glow;
        c+=vec3(.19,.25,.26)*pow(glow,3.);
      }
      #ifdef MUSEUM
        // Alternating warm pools from the five lamps above the display
        // cases. Keep their edges soft on the curved gallery profiles.
        float sideWall=step(6.34,abs(x));
        float aisle=abs(z+5.75);
        float rearDist=min(abs(x),abs(abs(x)-4.71));
        float sideDist=min(aisle,abs(aisle-3.76));
        float spread=mix(rearDist,sideDist,sideWall);
        float drop=max(0.,5.73-y);
        float beam=1.-smoothstep(.0,.78+drop*.451,spread);
        float slope=1.-smoothstep(3.,6.38,drop);
        float flood=.716+slope*.064+.339*beam*slope;
        if(surface<4.5){
          float shine=pow(max(0.,.5+.5*cos(.94*spread)),4.);
          c=c*min(1.121,flood)+vec3(.052,.031,.011)*shine*slope;
          c+=vec3(.079,.036,.012)*exp(-17.*abs(z+.94));
          // Recesses between the uprights remain cool, even at noon.
          float seam=smoothstep(.03,.81,spread);
          c+=vec3(.012,.017,.024)*seam;
        }
      #endif
      gl_FragColor=vec4(c*brightness,1.);
    }`
  });
}

// A common black marble dado carries through all three galleries. Keep
// every plinth behind -10.50 m, clear of the last row of walkable tiles.
function colonnade(w,i){
  const [stoneHue,silkHue,glass,hue]=palettes[i];
  const {panel,plaque,rim,frame,strip,cut,star,eco}=w;
  panel(0,3.55,-10.9,13.3,7.1,stoneHue);
  plaque(0,.64,-10.88,13.28,1.28,.135,ink);
  for(const y of [.14,1.15])panel(0,y,-10.727,13.2,.058,brass,metal);
  for(const s of sides){
    const x=s*4.71;
    plaque(x,3.84,-10.89,3.04,5.08,.114,navy);
    rim(x,3.84,-10.767,2.93,4.91,.068,.041,brass);
    panel(x,3.84,-10.752,2.75,4.75,silkHue,silk);
    // A cut gemstone over the case and an illuminated stepped foot.
    for(const d of sides){
      const y=d<0?1.31:6.25;
      plaque(x,y,-10.78,2.89,.18,.22,brass,metal);
      plaque(x,y-.15*d,-10.748,2.23,.174,.165,ink);
      panel(x,y-.15*d,-10.568,1.93,.041,hue,lamp);
      if(!eco)panel(x+d*.95,.66,-10.711,.043,.66,copper,metal);
    }
    frame(x,.645,-10.707,2.55,.741,.036,copper);
    cut(x,.658,-10.698,.69,.561,.12,brass,metal);
    cut(x,.658,-10.586,.345,.258,.06,glass);
    if(!eco){
      for(const d of sides)for(const y of [.584,.71])panel(x+d*.617,y,-10.68,.521,.048,brass,metal);
    }
    for(const a of [3.126,6.291]){
      const u=s*a;
      plaque(u,3.275,-10.87,.53,6.55,.266,navy);
      for(const d of sides)panel(u+.177*d,3.27,-10.594,.046,5.35,brass,metal);
      panel(u,3.26,-10.589,.046,4.57,hue,lamp);
      for(const d of sides){
        const y=3.31+2.67*d;
        const inset=i===7&&d<0?.055:0;
        plaque(u,y,-10.589-inset,.435,.563,.073,brass,metal);
        cut(u,y,-10.514-inset,.342,.425,.012,ink);
        if(!eco){
          plaque(u,y+.317*d,-10.609-inset,.62,.116,.089,brass,metal);
          plaque(u,y-.31*d,-10.605-inset,.45,.089,.056,brass,metal,.027);
        }
      }
      cut(u,3.16,-10.573,.564,1.2,.048,brass,metal);
      cut(u,3.16,-10.532,.371,.888,.03,hue);
    }
    if(i===7){
      // Softly pleated pennants hanging above the finalists' aisles.
      for(const d of sides){
        strip(x,1.73,x+1.18*d,2.61,-10.723,.102,gold);
        strip(x+1.18*d,2.61,x+1.18*d,6,-10.723,.073,gold);
      }
      star(x,2.81,-10.713,.48,.128,gold);
    }
  }
}

function museumAisle(work,side,floor,ceiling){
  const {panel,frame,plaque,cut,eco}=work.plane((z,y,d)=>[side*(6.61-d),y,z]);
  const sand=0xb69b77,basalt=0x343135,limestone=0xe3c8a4,bronze=0xad7649;
  panel(-5.84,3.271,0,9.79,6.52,sand);
  panel(-5.75,2.911,.004,5.975,5.808,basalt);
  panel(-5.84,.388,.008,9.79,.776,0x564738);
  panel(-5.84,6.173,.01,9.79,.825,0x484040);
  for(const y of [.161,.698,5.588,5.83,6.369])
    panel(-5.84,y,.013,9.79,.043,bronze,metal);
  // Lotus capitals, limestone shafts and painted bases. Leave a shallow
  // recess between the shafts for the stela and the opposite display.
  for(const z of [-1.203,-2.767,-8.733,-10.318]){
    plaque(z,3.125,.023,.383,5.21,.098,limestone,stone,.058);
    panel(z,3.193,.124,.091,4.43,sand);
    plaque(z,.526,.026,.495,.984,.15,basalt,stone,.041);
    panel(z,.895,.179,.438,.073,bronze,metal);
    panel(z,.169,.179,.466,.044,bronze,metal);
    plaque(z,5.446,.035,.514,.407,.124,sand,stone,.038);
    for(const s of sides){
      panel(z+.094*s,3.138,.127,.013,4.18,bronze);
      cut(z+.112*s,5.465,.162,.178,.288,.023,0x2c5e65,stone);
      if(!eco)panel(z,5.444+s*.197,.164,.458,.028,bronze,metal);
    }
    cut(z,5.411,.168,.192,.301,.022,0xd4a265,stone);
  }
  for(const z of [-1.991,-9.538]){
    frame(z,3.127,.016,1.083,4.218,.037,bronze);
    panel(z,3.127,.019,.941,4.083,0x594034);
    panel(z,3.127,.023,.869,4.011,0x775541);
    for(const y of [1.328,4.928])panel(z,y,.026,.706,.031,0xe3bf89);
  }
  for(const z of [-2.114,-5.75,-9.386]){
    const u=side*4.931,span=z===-5.75?4.076:2.748;
    floor.frame(u,z,.004,2.413,span,.037,bronze);
    floor.frame(u,z,.006,2.249,span-.161,.018,limestone,stone);
    floor.cut(u,z,.007,.326,.633,.004,0x91653e,metal);
    if(!eco)for(const d of sides){
      floor.cut(u,z+d*.461,.008,.114,.217,.002,bronze,metal);
      floor.panel(u+d*.806,z,.009,.041,span-.395,sand,stone);
    }
    // Warm downlights offset from the upper rail, clear of the aisles.
    ceiling.panel(side*5.91,z,.046,.592,span*.827,basalt);
    ceiling.panel(side*5.91,z,.049,.176,span*.732,0xffe6bc,lamp);
    panel(z,6.126,.04,span*.84,.516,0x332c2c);
    panel(z,5.967,.046,span*.773,.045,0xffe1ae,lamp);
    if(!eco)for(let k=-3;k<=3;k++){
      const axis=z+k*span*.105;
      panel(axis,6.245,.047,span*.041,.158,0x856445);
    }
  }
  for(const z of [-1.39,-2.768,-5.75,-8.732,-10.318]){
    ceiling.panel(side*3.797,z,.03,2.372,.046,bronze);
    ceiling.panel(side*1.093,z,.033,2.172,.028,bronze);
  }
  for(const u of [2.043,2.58,4.994])ceiling.panel(side*u,-5.751,.052,.045,9.888,bronze);
}

function arcade(work,i){
  const [stoneHue,,glass,hue]=palettes[i], floor=work.plane((x,z,y)=>[x,y,z]);
  const ceiling=work.plane((x,z,y)=>[x,(i===7?7.13:6.59)-y,z]);
  for(const side of sides){
    // The backs of the doorway piers are visible on the return walk.
    const pier=work.plane((u,y,d)=>[side*(5.2+u),y,-.926-d*(i===3?.23:.282)]);
    if(i===3){
      // Interior of the doorway, echoing the painted dado in the aisles.
      pier.panel(0,3.111,.221,2.81,6.03,0xbda280);
      pier.panel(0,.583,.222,2.805,1.13,0x554331);
      pier.panel(0,.212,.225,2.805,.092,0xb67845,metal);
      pier.frame(0,3.438,.232,2.46,4.389,.061,0x6a4839);
      pier.panel(0,3.438,.233,2.264,4.19,0x493436);
      pier.frame(0,3.438,.236,2.131,4.013,.071,0x306277);
      pier.panel(0,3.438,.237,1.988,3.875,0x20344a);
      for(const d of sides){
        pier.strip(d*.767,4.431,d*.583,3.929,.239,.038,0xba8145);
        pier.strip(d*.583,3.929,0,3.662,.24,.062,0xba8145);
        pier.strip(d*.767,4.431,0,4.214,.239,.06,0xd19c63);
        if(!pier.eco)for(let k=1;k<=5;k++){
          const x=k*.098+.044;
          pier.strip(d*x,4.189+x*.3,d*x,3.696+x*.473,.242,.031,k%2?0x4c8f89:0x257682,stone);
        }
      }
      pier.ring(0,3.932,.249,.36,.36,0xd15d2c,stone,.012,12);
      pier.ring(0,3.932,.263,.393,.061,0xe2a752,metal,.018,12);
      pier.strip(0,3.493,0,2.35,.245,.023,0xd9ae76);
      pier.cut(0,2.104,.254,.379,.542,.012,0xc58a44,metal);
      museumAisle(work,side,floor,ceiling);
      continue;
    }
    pier.panel(0,3.456,0,2.689,4.744,stoneHue);
    pier.frame(0,3.456,.01,2.622,4.692,.051,brass);
    pier.frame(0,3.456,.021,2.287,4.346,.038,copper);
    pier.cut(0,3.456,.032,1.637,2.694,.117,brass,metal);
    pier.cut(0,3.456,.066,1.405,2.442,.101,glass);
    pier.star(0,3.456,.162,.52,.083,hue);
    for(const s of sides){
      pier.panel(s*1.022,3.456,.042,.041,2.481,hue,lamp);
      pier.cut(0,3.456+s*1.754,.035,.426,.31,.093,gold);
    }
    const w=work.plane((z,y,d)=>[side*(6.61-d),y,z]);
    const {panel,frame,cut,strip,plaque,star,eco}=w;
    panel(-5.84,3.27,0,9.79,6.48,stoneHue);
    panel(-5.84,.53,.024,9.79,1.06,navy);
    for(const y of [.16,1.051,5.88,6.05])panel(-5.84,y,.054,9.79,.054,brass,metal);
    for(const z of [-2.51,-5.75,-8.99]){
      panel(z,3.45,.036,2.39,4.25,glass,frost);
      frame(z,3.45,.043,2.4,4.29,.109,brass);
      frame(z,.596,.059,2.45,.65,.028,copper);
      // Leaded fanlights, a lozenge of frosted glass and a raised star.
      for(const s of sides){
        const x=z+s*1.061;
        strip(x,5.441,x,1.462,.061,.043,ink,stone);
        strip(x,3.45,z,5.471,.062,.059,gold);
        strip(x,3.45,z,1.437,.062,.059,gold);
        if(!eco){
          strip(x,4.66,z,5.487,.051,.041,navy,stone);
          strip(x,2.24,z,1.419,.051,.041,navy,stone);
          panel(z+s*.612,3.45,.057,.816,.046,navy);
        }
      }
      cut(z,3.45,.069,1.18,2.299,.054,navy);
      cut(z,3.45,.107,1.021,1.976,.037,glass);
      star(z,3.45,.141,.409,.046,hue);
      const divider=z-1.621;
      plaque(divider,3.261,.09,.492,6.45,.076,navy);
      panel(divider,3.451,.174,.086,4.65,hue,lamp);
      for(const s of sides){
        panel(divider+s*.169,3.3,.179,.043,6.06,brass,metal);
        plaque(divider,3.3+s*2.35,.17,.46,.206,.032,brass,metal);
      }
      const x=side*4.941;
      floor.frame(x,z,.004,2.41,3.056,.027,copper);
      floor.cut(x,z,.006,.446,.66,.003,gold,metal);
      if(!eco){
        for(const s of sides){
          floor.panel(x+s*.952,z,.008,.063,2.741,brass,metal);
          floor.strip(x,z+s*1.117,x+s*.54,z,.008,.028,brass);
          floor.strip(x,z+s*1.117,x-s*.54,z,.008,.028,brass);
        }
      }
    }
    for(const x of [2.13,2.53,5.11])ceiling.panel(side*x,-5.65,.019,.058,10.36,brass,metal);
    for(const z of [-1.23,-4.12,-7.37,-10.48]){
      ceiling.panel(side*3.79,z,.023,2.75,.081,copper,metal);
      ceiling.panel(side*1.02,z,.022,2.02,.054,brass,metal);
    }
    for(let k=0;k<8;k++){
      const z=-.81-k*1.27;
      floor.cut(side*3.461,z,.022,.153,.28,.009,hue,metal);
    }
  }
  ceiling.ring(0,-6.12,.038,1.97,.121,brass);
  ceiling.ring(0,-6.12,.041,1.68,.059,hue,lamp);
  ceiling.star(0,-6.12,.052,1.37,.11,gold);
}

function pedestal(w,y,wide,z){
  const {plaque,panel,frame,cut}=w;
  plaque(0,y*.5,-10.724,wide,y,z+10.724,navy);
  frame(0,y*.51,z+.021,wide-.37,y-.397,.036,brass);
  for(const d of sides){
    const h=y*.5+d*(y*.5-.076);
    plaque(0,h,z-.17,wide+.15,.136,.214,brass,metal);
    panel(0,h+d*.065,z+.051,wide,.026,gold,lamp);
    const x=d*(wide*.5-.399);
    cut(x,y*.5,z+.034,.357,.487,.068,brass,metal);
  }
}

function museum(w,f){
  const {panel,ring,strip,cut,plaque,frame,star,eco}=w;
  // The ten sockets and the copper seal mentioned in the Forge dialogue.
  const wine=0x932941,leather=0x671f38;
  pedestal(w,2.25,4.16,-10.677);
  f.sign(0,1.05,-10.605,2.8,.51,'PREMIER GANT',gold);
  for(const s of sides){
    for(let k=0;k<3;k++){
      const x=s*(2.19+.23*k), top=5.28+.421*k;
      panel(x,top/2,-10.848,.18,top,k%2?ink:navy);
      strip(x,1.21,x,top,-10.83,.042,copper);
      strip(x,top,s*.527,6.51,-10.817,.043,brass);
    }
    const x=s*4.71;
    cut(x,5.51,-10.713,1.41,.822,.065,brass,metal);
    cut(x,5.51,-10.668,1.011,.646,.057,navy);
    star(x,5.51,-10.609,.257,.068,gold);
    frame(x,3.913,-10.735,2.562,2.558,.062,brass);
    // Two objects in the Museum Deck, shared with the outdoor atlas.
    f.sign(x,2.127,-10.606,2.134,.35,s<0?'GARDIEN CELTIQUE':'SOLDAT DE PIERRE GÉANT',pearl);
    if(!eco)for(const d of sides){
      const u=x+d*1.133;
      strip(u,5.393,u,5.818,-10.657,.043,brass);
      cut(u,5.848,-10.617,.142,.149,.061,gold);
    }
  }
  // Sunburst inlaid into the niche, behind the actual freestanding hand.
  const y=4.106;
  ring(0,y,-10.79,2.356,2.356,ink,stone);
  for(let k=0;k<30;k++){
    const a=k*tau/30,dx=Math.sin(a),dy=Math.cos(a);
    strip(dx*.97,y+dy*.97,dx*2.176,y+dy*2.176,-10.75,k%2?.037:.103,k%2?brass:copper);
  }
  ring(0,y,-10.798,2.375,.114,brass,metal,.08);
  ring(0,y,-10.721,2.218,.044,gold,lamp);
  ring(0,y,-10.701,1.837,.071,brass);
  for(const d of sides)for(let k=0;k<6;k++){
    const a=(k+.5)*.291;
    cut(d*Math.sin(a)*2.009,y+Math.cos(a)*2.009,-10.702,.166,.228,.045,gold);
  }
  // Shelf above head height with a layered black enamel foot.
  plaque(0,2.325,-10.748,2.767,.14,.877,brass,metal);
  plaque(0,2.452,-10.585,2.435,.129,.728,navy);
  const mid=-10.244;
  plaque(0,3.066,-10.697,2.09,1.278,.719,ink);
  for(const d of sides){
    plaque(0,3.066+d*.589,-10.688,2.219,.15,.778,brass,metal);
    panel(d*1.011,3.066,-9.957,.056,1.081,copper,metal);
    for(let j=0;j<3;j++)cut(d*1.011,2.704+j*.364,-9.946,.069,.089,.056,gold);
  }
  for(let i=0;i<10;i++){
    const u=(i%5-2)*.393,v=2.805+Math.floor(i/5)*.512;
    ring(u,v,-9.946,.191,.043,brass,metal,.039,eco?8:12);
    ring(u,v,-9.937,.154,.154,wine,silk,0,8);
    star(u,v,-9.916,.148,.069,gold);
  }
  const spread=[[3.63,.786,.265],[3.999,.911,.344,leather],[4.408,.973,.35,wine],
    [4.739,.943,.293,leather],[4.97,.885,.247,wine],[5.01,0,0,leather]];
  profile(w,spread.map(([yy,r,h,c])=>[yy,0,mid,r,h,c]),eco?8:12);
  for(let j=0;j<4;j++){
    const dx=(j-1.5)*.461,h=[1.142,1.337,1.244,.967][j];
    const finger=[[0,.243,leather],[.329,.229,wine],[.395,.248,copper,metal],
      [.501,.237,gold,metal],[.533,.205,wine],[.684,.199,wine],[.749,.197,ink],[.911,.172,navy],
      [.985,.116,ink],[1,0,ink]];
    profile(w,finger.map(([t,r,c,m])=>[4.702+t*h,dx*(1+.099*t),mid,r,r,c,m]),eco?6:8);
    strip(dx*.99,4.75,dx*1.071,4.75+h*.272,-9.975,.045,brass);
  }
  profile(w,[[3.816,-.68,mid,.193,.18,leather],[4.136,-.971,mid,.274,.25,wine],
    [4.391,-1.16,mid,.25,.234,wine],[4.506,-1.216,mid,.272,.261,brass,metal],
    [4.721,-1.292,mid,.196,.181,navy],[4.79,-1.302,mid,0,0,ink]],eco?6:8);
  for(const s of sides){
    strip(s*.747,3.686,s*.899,4.422,-9.977,.062,copper);
    strip(s*.899,4.422,s*.77,4.68,-9.98,.082,brass);
  }
  cut(0,4.18,-9.963,1.613,1.046,.224,brass,metal);
  cut(0,4.18,-9.823,1.348,.876,.175,ink);
  star(0,4.183,-9.701,.421,.139,gold);
  cut(0,1.701,-10.645,.564,.394,.071,copper,metal);
  cut(0,1.701,-10.589,.249,.233,.057,gold);
}

function clockwork(w) {
  const {panel,strip,ring,star,cut,plaque,eco}=w;
  const lavender=0xc2b7ff;
  for(const s of sides){
    const x=s*4.71;
    for(const d of sides){
      const u=x+d*.841;
      panel(u,3.669,-10.743,.059,3.985,brass,metal);
      panel(u,2.51,-10.732,.134,1.072,gold,metal);
      cut(u,1.957,-10.731,.277,.341,.074,gold);
    }
    for(const large of [true,false]){
      const u=large?x:5.12*s,v=large?4.38:2.86;
      const r=large?.975:.49,n=large?24:12;
      const channel=large?8:16;
      const alloy=large?brass:0x9daeda;
      const z=large?-10.697:-10.641;
      ring(u,v,z,r,.118,alloy,metal+channel,.024,n*2);
      for(let j=0;j<n;j++){
        const a=tau*j/n;
        const dx=Math.sin(a),dy=Math.cos(a);
        strip(u+dx*(r-.031),v+dy*(r-.031),u+dx*(r+.099),v+dy*(r+.099),z+.017,.136,alloy,metal+channel);
        if(j%(n/6)===0)strip(u+dx*.132,v+dy*.132,u+dx*r,v+dy*r,z-.008,.079,alloy,metal+channel);
      }
      ring(u,v,z+.037,.16,.16,lavender,crystal,.081,8);
      if(large&&!eco){
        ring(u,v,z-.011,.49,.038,alloy,metal,0,24);
        ring(u,v,z+.043,.241,.045,gold,metal,0,16);
      }
    }
    const u=s*4.104;
    strip(u,2.242,u,3.672,-10.672,.059,brass);
    ring(u,2.181,-10.641,.333,.333,brass,metal,.071,12);
    star(u,2.19,-10.577,.243,.059,lavender);
    for(let i=0;i<4;i++)cut(x+(i-1.5)*.436,5.771,-10.681,.183,.196,.03,lavender);
  }
  // Astronomical dial behind the two mechanical hands in StarMetropolis.
  // Roman hours are drawn on the chapter ring, tangent at each hour mark.
  const y=3.64;
  ring(0,y,-10.82,2.859,2.859,ink,stone);
  ring(0,y,-10.83,2.914,.196,brass,metal,.208);
  ring(0,y,-10.612,2.747,.071,gold);
  ring(0,y,-10.691,2.659,.057,lavender,lamp);
  ring(0,y,-10.726,1.98,.056,brass);
  ring(0,y,-10.718,1.847,.042,lavender);
  for(let j=0;j<60;j++){
    const a=tau*j/60,dx=Math.sin(a),dy=Math.cos(a);
    const radial=(inner,outer,z,w,c,m)=>strip(dx*inner,y+dy*inner,dx*outer,y+dy*outer,z,w,c,m);
    if(!eco||j%5===0)radial(j%5===0?2.395:2.475,2.569,-10.697,j%5===0?.092:.034,j%5===0?gold:brass,metal);
    if(j%5!==0)continue;
    const label=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][j/5];
    const point=(u,v)=>[dx*(2.201+v)+dy*u,y+dy*(2.201+v)-dx*u];
    for(let k=0;k<label.length;k++){
      const c=label[k], x=(k-(label.length-1)/2)*.184;
      for(const d of c==='I'?[0]:sides){
        strip(...point(x+(c==='X'?-d*.073:0),-.134),...point(x+d*.073,.134),-10.677,.042,pearl,lamp);
      }
    }
    const [u,v]=point(0,-.489);
    star(u,v,-10.687,.092,.032,lavender);
    radial(.579,1.431,-10.772,.038,0x5377be,crystal);
    const [k,h]=point(0,-.992);
    cut(k,h,-10.711,.104,.104,.061,lapis);
  }
  ring(0,y,-10.744,1.519,.031,0x7394df,crystal);
  ring(0,y,-10.695,.692,.084,gold);
  ring(0,y,-10.689,.573,.573,0x33417c,metal,.056);
  star(0,y,-10.626,.49,.156,pearl);
  for(const s of sides){
    // A luminous pair of rails running below the minute wheel.
    plaque(s*2.159,1.904,-10.877,1.259,2.247,.01,navy);
    for(let j=0;j<4;j++)panel(s*2.16,.332+j*.211,-10.561,.086,.084,lavender,lamp);
    for(const d of sides)strip(s*2.715,.591+d*.089,s*.648,.591+d*.089,-10.578,.032,gold,lamp);
  }
  cut(0,.592,-10.547,.877,.427,.036,lavender);
}

function finals(w,state){
  const {strip,ring,cut,star,face,eco}=w;
  const y=4.106;
  // The ten sockets below the two wings follow actual tournament stakes.
  ring(0,y,-10.848,2.92,2.92,navy,stone);
  ring(0,y,-10.829,2.928,.128,brass,metal,.089);
  ring(0,y,-10.732,2.744,.044,gold,lamp);
  for(let i=0;i<32;i++){
    const a=i*tau/32,dx=Math.sin(a),dy=Math.cos(a);
    const r=i%2?2.291:2.448;
    strip(dx*.858,y+dy*.858,dx*r,y+dy*r,-10.782,i%2?.037:.061,i%2?0x52749b:brass,metal);
  }
  ring(0,y,-10.739,1.737,.084,brass,metal);
  for(const d of sides){
    for(let j=0;j<7;j++){
      const x0=d*(.49+j*.094), x1=d*(2.973+j*.504), h=2.342+j*.276;
      const root=[x0,h,-10.532], tip=[x1,h+1.069+j*.233,-10.56];
      const fold=[x1-d*.576,tip[1]-.59,-10.409];
      const crest=[x0,h+.281,-10.423];
      face(root,tip,fold,null,j%2?copper:brass,metal);
      face(root,tip,crest,null,j%2?brass:pearl,metal);
      strip(x0,h+.069,x1,tip[1]-.058,-10.376,.043,gold);
    }
    for(let i=0;i<5;i++){
      const x=d*(.619+i*1.127), n=d<0?4-i:i+5;
      const h=1.272;
      ring(x,h,-10.549,.461,.461,ink,stone,0,12);
      ring(x,h,-10.541,.433,.061,brass,metal,.027,12);
      star(x,h,-10.536,.326,.034,n<state.stars?gold:0x536787,n<state.stars?metal:stone);
    }
  }
  pedestal(w,.792,4.71,-10.654);
  for(const x of [-1.34,-.67,0,.67,1.34]){
    cut(x,.399,-10.606,.419,.316,.053,brass,metal);
    cut(x,.399,-10.548,.236,.153,.037,state.champion?jade:lapis);
  }
  const z=-10.6;
  // A shallow repoussé cup set into the marble. Keep it high enough for
  // the back row of the dais to remain clear, even under the foot.
  const sections=[[1.793,0,0],[1.793,1.161,.076,copper],[1.963,1.161,.084,gold],[2.118,.674,.065,brass],
    [2.158,.693,.066,copper],[2.27,.681,.077,gold],[2.477,.275,.173,copper],[2.783,.239,.138,brass],
    [2.927,.454,.206,gold],[3.073,.414,.178,copper],[3.257,.788,.267,brass],[3.672,1.172,.387,gold],
    [3.819,1.21,.401,copper],[4.348,1.333,.421,0x264676],[4.469,1.393,.445,brass],
    [4.579,1.418,.462,gold],[4.721,1.533,.516,brass],[4.908,1.53,.511,gold],[4.923,0,0,copper]];
  profile(w,sections.map(([yy,r,h,c])=>[yy,0,z,r,h,c,metal]),eco?12:20);
  for(const d of sides){
    const points=[[1.3,4.499],[1.959,4.654],[2.258,4.404],[2.012,3.864],[1.279,3.562],[.752,3.257]];
    for(let j=1;j<points.length;j++){
      const [x0,y0]=points[j-1],[x1,y1]=points[j];
      strip(d*x0,y0,d*x1,y1,-10.298,.183,brass);
      strip(d*x0,y0,d*x1,y1,-10.251,.048,gold,lamp);
    }
    cut(d*2.203,4.386,-10.227,.294,.451,.103,garnet);
    for(const i of [1,2])cut(i*d*.448,4.119,-10.144,.377,.342,.071,pearl);
  }
  cut(0,4.103,-10.166,1.411,1.448,.121,brass,metal);
  cut(0,4.103,-10.021,1.132,1.15,.09,garnet);
  star(0,4.143,-9.936,.43,.115,pearl);
  // Three gem colours recall the first Sacrifice, Ritual and Fusion decks.
  for(let i=0;i<3;i++){
    const x=(i-1)*.92,h=i===1?5.718:5.456;
    cut(x,h,-10.569,1.034,i===1?1.388:.935,.162,brass,metal);
    cut(x,h,-10.431,.717,i===1?.962:.656,.198,[0xffb640,jade,0x47acff][i]);
  }
}

// Keep the three large set pieces visible from the square. The smaller
// inlays can be skipped outside the portal, using a single draw range.
export function gallery(scene,f,index,eco,state){
  const work=workshop(eco),wall=work.plane();
  if(index===3)museum(wall,f);
  else if(index===4)clockwork(wall);
  else finals(wall,state);
  colonnade(wall,index);
  const relief=work.length();
  arcade(work,index);
  const mesh=new T.Mesh(work.geometry(),material(eco,index));
  const sin=Math.sin(f.angle),cos=Math.cos(f.angle);
  mesh.name=index===3?'Museum gallery':index===4?'Horological gallery':'Finals gallery';
  mesh.rotation.y=f.angle;
  mesh.position.set(f.x,0,f.z);
  scene.add(mesh);
  return (t,p,view)=>{
    const dx=p.x-f.x,dz=p.z-f.z,dist=dx*dx+dz*dz;
    // A view through the opposite portal can be 47 m long. Skip rooms
    // seen from the outside wall or along the far side of the harbour.
    const lateral=Math.abs(cos*dx-sin*dz),front=dx*sin+dz*cos;
    mesh.visible=dist<51*51&&front>=-13&&lateral<16+Math.max(front,0)*.62;
    if(!mesh.visible)return;
    mesh.material.uniforms.time.value=t;
    // Keep an unbroken silhouette behind the duellist in close-ups.
    mesh.material.uniforms.brightness.value=view==='talk'?.6:1;
    mesh.geometry.setDrawRange(0,dist<18*18?mesh.geometry.index.count:relief);
  };
}
