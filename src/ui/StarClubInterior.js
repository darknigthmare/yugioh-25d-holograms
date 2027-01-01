import * as T from 'three';
import { workshop,metal,crystal,silk,lamp } from './StarRelief.js';

const brass=0xcb8845,gold=0xffd785,navy=0x10213c,walnut=0x6a382b,pearl=0xffe6b5;
const velvet=0x90263f,sides=[-1,1],paving=6,runner=7,wood=8,glass=9;

// Four periodic pigments in one mipmapped tile. Keep the fine warp
// threads independent from the stone grain and brushed brass streaks.
function pigments(eco){
  const n=eco?64:128,data=new Uint8ClampedArray(n*n*4);
  let seed=3411;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const a=Float32Array.from({length:64*64},rand);
  const mix=(p,q,k)=>p+(q-p)*k;
  function noise(x,y,size){
    const u=x*size,v=y*size,i=Math.floor(u),j=Math.floor(v);
    const s=u-i,t=v-j;
    const m=size-1;
    const x0=i&m,x1=(i+1)&m,y0=(j&m)*64,y1=((j+1)&m)*64;
    const p=s*s*(3-2*s);
    return mix(mix(a[x0+y0],a[x1+y0],p),mix(a[x0+y1],a[x1+y1],p),t*t*(3-2*t));
  }
  for(let j=0;j<n;j++){
    const brush=rand()-.5;
    for(let i=0;i<n;i++){
      const x=i/n,y=j/n,k=(i+j*n)*4;
      const cloud=noise(x,y,4)*.68+noise(x,y,8)*.21+noise(x,y,16)*.11;
      const dust=noise(x,y,32)*.65+noise(x,y,64)*.35;
      const seam=Math.sin(Math.PI*(x*2+y*3+2.6*cloud+.19*dust));
      const thread=((j+(i&3))&3)===0;
      data[k]=cloud*124+97/(1+222*seam*seam)+dust*24;
      data[k+1]=101+(thread?71:0)+57*rand()+20*cloud;
      data[k+2]=148+brush*94+45*rand()+28*cloud;
      data[k+3]=110+cloud*69+53*dust+22*rand();
    }
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n);
  map.name='Club · marble, velvet, brass, oak';
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=eco?1:2;
  map.needsUpdate=true;
  return map;
}

function finish(eco){
  const material=new T.MeshLambertMaterial({side:T.DoubleSide});
  material.grain=pigments(eco);
  material.customProgramCacheKey=()=>eco?'club-eco':'club';
  material.onBeforeCompile=shader=>{
    shader.uniforms.clubMap={value:material.grain};
    const bridge='varying vec3 hallPosition; varying vec4 hallColor;\n';
    shader.vertexShader=bridge+'attribute vec4 finish;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        hallColor=vec4(finish.rgb/255.,finish.w);
        hallPosition=position;
      `);
    shader.fragmentShader=bridge+'uniform sampler2D clubMap;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=hallPosition;
        vec2 uv=p.y<.107?p.xz:vec2(abs(p.x)>12.2&&p.z<46.4?p.z:p.x,p.y);
        vec3 pigment=hallColor.rgb*hallColor.rgb;
        float id=floor(hallColor.a+.5);
        vec3 glow=vec3(.0);
        if(id==1.){
          // Broad reflections and the directional grain of the brass.
          float brush=texture2D(clubMap,uv*vec2(.31,1.12)).b;
          vec3 reflected=reflect(normalize(vViewPosition),normalize(vNormal));
          float stripe=sin(dot(reflected,vec3(3.21,6.41,2.4))+brush*.71)*.5+.5;
          pigment*=.37+.53*brush+.43*stripe;
          glow=pigment*(.056+.38*stripe*stripe*stripe);
        }else if(id==2.||id==9.){
          float ray=sin(uv.x*1.683+uv.y*.97);
          float sheen=texture2D(clubMap,uv*.27).a;
          glow=pigment*(.09+.69*sheen+.31*ray)+.06*smoothstep(.86,.95,ray);
        }else if(id==5.){
          glow=pigment*.595;
          pigment*=.375;
        }else if(id==7.||id==3.){
          float thread=texture2D(clubMap,uv*.78).g;
          pigment*=thread*1.49;
          if(id==3.)pigment*=.96+.29*sin(uv.x*21.35);
          else{
            float row=abs(mod(p.z-1.85+1.,2.)-1.);
            float stitch=abs(mod(p.x+1.,2.)-1.)+row;
            float threadLine=1.-smoothstep(.013,.052,abs(stitch-.568));
            pigment*=1.+.39*threadLine;
          }
          glow=.16*pigment;
        }else if(id==8.){
          float grain=texture2D(clubMap,uv*vec2(1.48,.24)).a;
          float wood=.5+.5*sin(uv.x*124.+19.*grain);
          pigment*=.41+.36*wood+.57*grain;
          glow=.14*pigment;
        }else{
          float patina=texture2D(clubMap,uv*.254).r;
          pigment*=.54+patina*1.35;
          if(id==6.){
            // Fine joints between slabs and a reflection of the real
            // strip lights above the aisle, broken by the stone grain.
            vec2 tile=abs(fract((uv-vec2(0.,20.85))*.5)-.5);
            float joint=.5-max(tile.x,tile.y);
            pigment*=.46+.54*smoothstep(.0,.017,joint);
            vec3 R=normalize(cameraPosition-p);
            vec2 ceiling=uv-R.xz*(8.4/max(.14,R.y));
            float bars=abs(mod(ceiling.y-22.4+1.97,3.94)-1.97);
            float sheen=1.-smoothstep(.0,.79,bars+patina*.39);
            float bright=(1.-smoothstep(8.,9.2,abs(ceiling.x)))*(1.-smoothstep(10.,13.,abs(ceiling.y-34.22)));
            glow=vec3(.099,.087,.059)*sheen*bright;
            float rim=exp(-.51*abs(abs(p.x)-11.74));
            float row=abs(mod(p.z-25.85+4.,8.)-4.);
            glow+=rim*vec3(.038,.121,.156)*(1.-smoothstep(.0,2.33,row));
            ${eco?'':`
              float light=sin(ceiling.x*.49+.5*patina)*.5+.5;
              glow+=vec3(.018,.049,.071)*light*(1.-R.y);
            `}
          }else glow=.17*pigment;
        }
        diffuseColor.rgb*=pigment;
        totalEmissiveRadiance+=glow;
      `);
  };
  return material;
}

function carpet(work,colors){
  const floor=work.plane((x,z,y)=>[x,y,z]);
  // The actual architecture tiles continue outside this hall and at
  // its four thresholds. The thin inlay stays below the navigation dots.
  floor.panel(0,34.415,.002,26.14,24.78,0x293f58,paving);
  floor.panel(0,34.235,.004,3.14,25.14,velvet,runner);
  for(const s of sides){
    floor.panel(6.39*s,29.85,.004,9.52,2.48,0x15516a,runner);
    for(const d of sides){
      floor.panel(6.39*s,29.85+1.14*d,.008,9.52,.045,gold,metal);
      floor.panel(6.39*s,29.85+1.026*d,.008,9.52,.038,brass,metal);
      floor.panel(6.08*s,34.45+d*12.01,.006,8.94,.085,brass,metal);
    }
    floor.panel(s*10.603,34.417,.007,.053,24.21,brass,metal);
    for(const z of [25.85,33.85,41.85]){
      floor.frame(6.28*s,z,.009,8.02,1.021,.038,brass);
      for(const x of [2.4,9.83])floor.cut(x*s,z,.01,.267,.452,.003,pearl);
    }
    for(const z of [24,28,40,44]){
      floor.cut(.986*s,z,.009,.265,.557,.006,gold);
    }
  }
  // Six stones on the compass rose match the six display lights.
  const z=33.85,n=floor.eco?28:48;
  floor.ring(0,z,.021,3.862,3.862,navy,0,0,n);
  floor.ring(0,z,.025,3.803,.082,gold,metal,0,n);
  if(!floor.eco)floor.ring(0,z,.025,3.59,.05,brass,metal,0,n);
  floor.ring(0,z,.026,2.166,2.166,velvet,runner,0,n);
  floor.ring(0,z,.029,2.171,.108,brass,metal,0,n);
  floor.star(0,z,.033,1.863,.006,gold);
  floor.star(0,z,.041,1.32,.004,0x8c4b26);
  floor.star(0,z,.047,.967,.007,pearl,lamp);
  for(let i=0;i<6;i++){
    const a=(i<3?-1:1)*(.5+(1-i%3)*.255)*Math.PI;
    const x=Math.sin(a),y=Math.cos(a);
    const at=(r,u)=>[x*r+y*u,z+y*r-x*u];
    for(const s of sides){
      floor.strip(...at(2.288,0),...at(2.93,s*.515),.029,.056);
      floor.strip(...at(3.461,0),...at(2.93,s*.515),.029,.056);
    }
    floor.cut(...at(2.923,0),.033,.497,.58,.008,colors[i],lamp);
  }
  for(let i=0;i<(floor.eco?16:32);i++){
    const a=i*Math.PI/(floor.eco?8:16),x=Math.sin(a),y=Math.cos(a);
    floor.strip(3.323*x,z+3.323*y,3.455*x,z+3.455*y,.028,.059);
  }
}

// Six matching inlays on the original interaction discs. Each receives
// the same light colour as its Deck and its stone in the central rose.
function badges(work,displays,colors){
  const floor=work.plane((x,z,y)=>[x,y,z]);
  for(const {x,z,number} of displays){
    const tint=colors[number];
    if(!floor.eco)floor.ring(x,z,.065,.713,.036,brass,metal,0,20);
    floor.star(x,z,.073,.505,.024,tint,crystal);
    if(!floor.eco)for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      floor.cut(x+.539*Math.sin(a),z+.539*Math.cos(a),.068,.075,.106,.007,gold,metal);
    }
  }
}

function cases(work,displays,colors){
  for(const {x,z,number} of displays){
    const s=Math.sign(x),tint=colors[number];
    const w=work.plane((u,y,d)=>[s*(13.07-d),y,z+u]);
    // The scan is at depth .38. The metal rim sits just ahead and
    // follows the outside of its 2.71 × 3.952 m opening.
    w.panel(0,2.589,.005,3.688,4.956,walnut,wood);
    w.rim(0,2.638,.398,3.045,4.217,.118,.043,brass);
    w.frame(0,2.638,.448,2.81,4.031,.026,pearl);
    for(const d of sides){
      w.plaque(1.693*d,2.636,.158,.226,4.741,.259,navy,0,.048);
      w.panel(1.693*d,2.636,.427,.054,3.34,tint,lamp);
      for(const edge of sides){
        w.cut(1.689*d,2.633+edge*1.992,.461,.254,.489,.097,gold,metal);
        w.panel(1.514*d,2.633+edge*1.824,.451,.119,.306,tint,lamp);
      }
    }
    w.plaque(0,.271,.267,3.72,.295,.355,brass,metal);
    w.plaque(0,4.982,.143,3.724,.232,.365,brass,metal);
    w.panel(0,4.94,.524,3.192,.048,tint,lamp);
    // Folded silk and the faceted tournament badge frame each Deck.
    for(const d of sides){
      const offset=2.428*d;
      if(Math.abs(z+offset-29.85)<2.833)continue;
      w.panel(offset,2.577,.021,1.178,4.777,navy);
      w.frame(offset,2.577,.041,1.154,4.62,.036,brass);
      w.panel(offset,2.994,.073,.953,3.48,s<0?velvet:0x155372,silk);
      w.panel(offset,4.722,.084,1.113,.113,brass,metal);
      w.panel(offset,1.233,.085,.959,.109,brass,metal);
      w.cut(offset,1.039,.089,.949,.426,.094,brass,metal);
      w.cut(offset,3.667,.092,.441,.772,.103,tint,crystal);
      w.cut(offset,1.724,.092,.371,.525,.103,tint,crystal);
    }
  }
}

function trophies(work,back,s){
  const cx=s*11.444;
  back.panel(cx,2.735,.017,3.053,4.99,walnut,wood);
  back.rim(cx,2.735,.031,3.086,4.949,.13,.12,brass);
  for(let i=0;i<3;i++){
    const y=.487+i*1.535;
    back.panel(cx,y+.718,.075,2.667,1.361,navy);
    back.plaque(cx,y,.098,2.743,.115,.417,brass,metal);
    back.panel(cx,y+1.329,.119,2.514,.044,pearl,lamp);
    for(const d of sides){
      const x=cx+d*.62;
      const q=work.plane();
      const depth=46.667;
      const tint=[0xa4643b,0xb4cbe6,gold][i];
      const levels=[[.074,.304,navy],[.209,.304,navy],[.306,.138,tint],
        [.493,.069,tint],[.635,.186,tint],[1.046,.319,tint],[1.103,.339,pearl]];
      // Only the front half is exposed by the inset cabinet.
      const count=q.eco?3:5;
      function edge(i,j){
        const [dy,r]=levels[j],a=Math.PI*i/count;
        return [x+r*Math.cos(a),y+dy,depth-r*.504*Math.sin(a)];
      }
      for(let j=1;j<levels.length;j++)for(let i=0;i<count;i++){
        q.face(edge(i,j-1),edge(i+1,j-1),edge(i+1,j),edge(i,j),levels[j][2],metal);
      }
      back.panel(x,y+.117,.487,.336,.074,tint,metal);
      for(const e of sides){
        const edge=x+.407*e;
        back.strip(x+.15*e,y+.619,edge,y+.814,.314,.065,tint);
        back.strip(edge,y+.814,edge,y+.984,.314,.071,tint);
        back.strip(edge,y+.984,x+.239*e,y+.984,.314,.069,tint);
      }
    }
  }
}

function gallery(work,colors){
  const back=work.plane((x,y,d)=>[x,y,46.965-d]);
  const front=work.plane((x,y,d)=>[x,y,22.047+d]);
  const top=work.plane((x,z,d)=>[x,8.305-d,z]);
  for(const s of sides){
    trophies(work,back,s);
    // Fluted pilasters frame the existing logo, leaving its entire
    // transparent raster and the route signs uncovered.
    back.plaque(s*6.522,4.201,.049,.461,8.25,.214,walnut,wood);
    for(const x of [6.369,6.514,6.657])back.panel(s*x,4.179,.284,.049,7.598,brass,metal);
    for(const y of [.467,7.913])back.plaque(s*6.514,y,.215,.589,.441,.174,gold,metal);
    for(const x of [4.966,5.673]){
      back.panel(s*x,1.311,.018,.653,2.109,0x275474,glass);
      back.frame(s*x,1.311,.029,.632,2.074,.042,brass);
    }
    // A fan of glass above the lintel closes the gap to the roof.
    for(const bar of [0,1,2,3]){
      const x=s*(.516+1.031*bar);
      front.panel(x,7.747,.031,1.033,1.602,0x176782,glass);
      front.frame(x,7.747,.054,1.014,1.612,.062,brass);
      front.strip(x-.456*s,7.023,x+.46*s,8.457,.076,.056,gold);
    }
    for(const offset of [2.547,3.141]){
      front.strip(0,4.967,offset*s,6.853,.127,.067,brass);
    }
    front.panel(7.5*s,5.406,.059,10.245,.637,walnut,wood);
    // A pair of narrow brass rails underneath the roof lamps.
    for(let i=0;i<7;i++){
      const z=22.4+i*3.94;
      top.panel(0,z+s*.24,.021,17.92,.097,brass,metal);
      if(!top.eco)top.panel(s*8.46,z,.028,.487,.711,0x214563,glass);
    }
  }
  front.panel(0,5.745,.203,3.753,1.817,navy);
  front.rim(0,5.745,.221,3.786,1.794,.113,.095,brass);
  front.star(0,5.745,.329,.721,.119,gold);
  for(const s of sides)for(const x of [.909,1.311])front.cut(x*s,5.745,.332,.273,.431,.071,pearl);
  back.panel(0,1.34,.011,9.52,2.218,walnut,wood);
  back.frame(0,1.34,.109,9.434,2.138,.061,brass);
  back.frame(0,5,.239,12.119,4.671,.053,gold);
  for(const s of sides){
    for(const y of [2.936,7.05]){
      back.strip(s*5.243,y+.135,s*5.811,y+.135,.266,.075,gold);
      back.strip(s*5.782,y+.127,s*5.782,y-.179,.266,.071,gold);
    }
    for(const x of [8.294,11.631]){
      back.panel(s*x,6.857,.019,2.758,2.558,navy);
      back.frame(s*x,6.857,.031,2.708,2.517,.072,brass);
      for(const d of sides)back.strip(s*x,6.856+d*1.108,s*x+.928,6.856,.099,.071,gold);
      for(const d of sides)back.strip(s*x,6.856+d*1.108,s*x-.928,6.856,.099,.071,gold);
    }
  }
  // Six small cut stones repeat the ordering on the tour of the room.
  colors.forEach((c,i)=>{
    const x=(i-2.5)*.873;
    back.cut(x,.603,.121,.451,.407,.111,c,lamp);
  });
}

function create(scene,eco,displays,colors){
  const work=workshop(eco);
  carpet(work,colors);
  badges(work,displays,colors);
  cases(work,displays,colors);
  gallery(work,colors);
  const geometry=work.geometry();
  const normals=geometry.attributes.normal.array;
  for(let i=0;i<normals.length;i++)normals[i]=-normals[i];
  const mesh=new T.Mesh(geometry,finish(eco));
  mesh.receiveShadow=!eco;
  mesh.name='Club · interior';
  scene.add(mesh);
  return mesh;
}

export function clubInterior(scene,eco,displays,colors){
  let room;
  return eye=>{
    const near=eye.z>14&&eye.z<55&&Math.abs(eye.x)<21&&eye.y<11;
    if(near&&!room)room=create(scene,eco,displays,colors);
    if(room)room.visible=near;
  };
}
