import * as T from 'three';
import { pattern,dye } from './TravellerSkin.js';

const sides=[-1,1],ink=0x1e1c32,white=0xf5ebdf,denim=0x26314f;

// The smallest commuters are still articulated. Colour IDs combine pivot
// and dye so a carriage full of coats can share three static silhouettes.
export function commuter(style,eco){
  const hood=style===0,long=style===1,sport=style===2;
  const skin=long?0xbc7752:hood?0xf2cca1:0xefc4ab;
  const hair=long?0x372039:hood?0x18162f:0x814031;
  const {rings,patch,strip,geometry}=pattern(0);
  const clothes=7;
  const local={userData:{origin:new T.Vector3(),index:0}};
  const base=long?.637:hood?.907:.971,waist=long?.162:hood?.173:.145;
  rings(local,[
    [base,0,long?-.064:0,long?.237:.18,.156,0xaaa3b3,clothes],
    [.993,0,0,.169,.129,0xe3dae7,clothes],
    [1.124,0,0,waist,.116,0xcec1cf,clothes],
    [1.334,0,.004,.191,.136,0xffffff,clothes],
    [1.398,0,0,.193,.117,0xffffff,clothes],
    [1.469,0,0,.069,.074,0xf2e5e6,clothes]
  ].filter((_,i)=>long||i!==1),6);
  patch(local,[[-.081,1.403,.132],[.081,1.403,.132],[.036,1.124,.126],[-.036,1.124,.126]],hood?denim:white);
  patch(local,[[-.09,1.401,.133],[0,1.336,.146],[.089,1.401,.133],[0,1.462,.092]],hood?denim:white);
  patch(local,[[-.052,.998,.139],[.052,.998,.139],[.034,1.127,.126],[-.034,1.127,.126]],hood?denim:white);
  if(!eco){
    patch(local,[[-.133,1.373,-.102],[.133,1.373,-.102],[0,1.305,-.153]],white);
    patch(local,[[-.091,1.367,-.112],[.091,1.367,-.112],[0,1.328,-.148]],denim);
    if(hood)rings(local,[[1.264,0,-.116,.038,.043,denim],[1.381,0,-.114,.143,.092,denim],[1.481,0,-.102,.122,.095,white]],5);
    else patch(local,[[.09,1.405,.128],[.127,1.404,.11],[.127,1.363,.11],[.092,1.364,.135]],denim);
  }
  rings(local,[[1.43,0,0,.06,.062,skin],[1.585,0,.01,.054,.06,skin]],4);
  rings(local,[
    [1.534,0,.065,.028,.041,dye(skin,.81),1],
    [1.604,0,.022,.093,.11,skin,1],
    [1.699,0,.009,.102,.122,skin,1],
    [1.753,0,-.001,.083,.086,skin,1]
  ],6);
  rings(local,[
    [1.568,0,-.081,.096,.076,hair,1],
    [1.709,0,-.012,.137,.151,dye(hair,1.39),1],
    [1.801,0,-.011,.092,.093,dye(hair,1.13),1],
    [1.819,.011,-.038,.017,.024,hair,1]
  ],6);
  for(const s of sides){
    patch(local,[[.014*s,1.634,.136],[.074*s,1.643,.104],[.061*s,1.618,.118],[.027*s,1.619,.131]],ink,1);
    patch(local,[[.014*s,1.666,.138],[.074*s,1.675,.112],[.046*s,1.673,.129]],ink,1);
    patch(local,[[.13*s,1.724,.061],[.105*s,long?1.342:1.55,.086],[.081*s,1.708,.128]],hair,1);
    patch(local,[[.011*s,1.78,.111],[.099*s,1.714,.123],[.073*s,1.616,.143]],hair,1);
    patch(local,[[.037*s,1.752,.133],[long?.033:-.027,1.658,.158],[-.049*s,1.724,.143]],dye(hair,1.49),1);
    patch(local,[[.017*s,1.634,.138],[.031*s,1.637,.135],[.026*s,1.623,.135]],white,1);
    patch(local,[[.05*s,1.639,.124],[.07*s,1.64,.115],[.054*s,1.625,.124]],white,1);
    patch(local,[[.012*s,1.591,.131],[.025*s,1.591,.119],[0,1.585,.13]],ink,1);
    if(!eco){
      patch(local,[[.093*s,1.765,-.094],[.162*s,1.697,-.095],[.128*s,1.55,-.097]],hair,1);
      patch(local,[[.082*s,1.724,.118],[.11*s,1.58,.075],[.058*s,1.693,.133]],dye(hair,1.31),1);
      patch(local,[[.037*s,1.637,.134],[.045*s,1.636,.131],[.041*s,1.63,.133]],white,1);
      patch(local,[[s*.026,1.349,.146],[s*.078,1.398,.137],[s*.048,1.453,.098]],hood?white:ink);
    }
    const a=s<0?2:3,l=s<0?4:5;
    const free=sport?skin:0xe9e1d9;
    const sleeve=sport?a:a+clothes;
    rings(local,[
      [.869,.274*s,.045,.04,.046,free,sleeve],
      [1.079,.268*s,-.013,.056,.06,free,sleeve],
      [1.214,.248*s,0,.061,.065,free,sleeve],
      [1.223,.248*s,0,.066,.068,0xffffff,a+clothes],
      [1.373,.21*s,0,.08,.08,0xf4eee8,a+clothes],
      [1.431,.154*s,0,.031,.047,0xeddfdd,a+clothes]
    ].filter((_,i)=>sport||i!==2),eco||sport?4:5);
    rings(local,[
      [.724,.243*s,.094,.017,.028,skin,a],
      [.802,.271*s,.073,.032,.048,skin,a],
      [.88,.274*s,.046,.03,.044,skin,a]
    ],4);
    if(!eco){
      patch(local,[[.23*s,1.255,.071],[.28*s,1.267,.065],[.269*s,1.32,.064],[.202*s,1.299,.067]],white,a);
      patch(local,[[.258*s,.823,.109],[.232*s,.771,.133],[.246*s,.846,.082]],skin,a);
    }
    rings(local,[
      [.09,.108*s,.004,.061,.071,ink,l],
      [.483,.095*s,.037,.064,.071,denim,l],
      [.807,.088*s,-.003,.094,.103,sport?ink:denim,l],
      [1,.082*s,0,.077,.089,sport?ink:denim,l]
    ],eco?4:5);
    rings(local,[
      [.012,.11*s,.055,.078,.152,white,l],
      [.064,.11*s,.056,.072,.149,long?ink:denim,l],
      [.132,.11*s,.001,.067,.073,ink,l]
    ],5);
  }
  if(!sport||!eco){
    strip(local,[
      [[-.104,1.432,.091],[-.083,1.447,.086]],
      [[-.062,1.371,.142],[-.032,1.388,.147]],
      [[.009,1.261,.153],[.043,1.288,.149]],
      [[.123,1.042,.105],[.149,1.065,.101]],
      [[.123,.932,.092],[.156,.942,.076]]
    ],ink);
    if(!eco){
      strip(local,[
        [[-.104,1.432,-.091],[-.083,1.447,-.086]],
        [[-.062,1.371,-.142],[-.032,1.388,-.147]],
        [[.009,1.261,-.147],[.043,1.288,-.149]],
        [[.123,1.042,-.104],[.149,1.065,-.101]]
      ],ink);
      patch(local,[[.107,1.009,.122],[.181,1.021,.067],[.179,.89,.075],[.109,.876,.125]],ink);
      patch(local,[[.103,1.009,.127],[.181,1.026,.071],[.139,.957,.112]],0x684041);
    }
  }
  if(!eco&&(sport||long))rings(local,[
    [long?1.363:1.412,0,-.225,.033,.067,hair,1],
    [1.632,0,-.183,.089,.079,hair,1],
    [1.763,0,-.109,.048,.067,hair,1]
  ],5);
  patch(local,Array.from({length:8},(_,i)=>[.34*Math.cos(i*.7854),.011,.223*Math.sin(i*.7854)]),ink,6);
  return geometry(false);
}

export function commuterMaterial(){
  const m=new T.MeshLambertMaterial({vertexColors:true,transparent:true,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.vertexShader=`
      attribute vec4 pigment;
      attribute vec4 pace;
      mat2 swing(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float joint=mod(pigment.a,7.);
      bool arm=joint==2.||joint==3.;
      bool leg=joint==4.||joint==5.;
      bool head=joint==1.;
      bool shadow=joint==6.;
      float dir=mod(joint,2.)<.5?-1.:1.;
      float stepDir=dir*pace.x;
      float raised=max(0.,dir*pace.y);
      float pivot=arm?1.354:.977;
      float pitch=arm?.369*stepDir-.096:(leg?-.321*stepDir:0.);
      float turn=shadow||leg?0.:head?pace.w:pace.x*.103;
      objectNormal.yz=swing(pitch)*objectNormal.yz;
      objectNormal.xz=swing(turn)*objectNormal.xz;
    `).replace('#include <color_vertex>',`
      #include <color_vertex>
      vec3 base=pow(pigment.rgb/255.,vec3(2.2));
      vColor.rgb=pigment.a<7.?base:vColor.rgb*base;
      if(pigment.a==6.)vColor.a*=.29;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(arm){
        if(position.y<1.078){
          vec2 bend=vec2(1.079,-.013);
          transformed.yz=swing(-.18-.27*raised)*(position.yz-bend)+bend;
        }
        transformed.yz=swing(pitch)*(transformed.yz-vec2(pivot,0.))+vec2(pivot,0.);
      }
      if(leg){
        // Keep the stance shoe level while its mate lifts and bends.
        float progress=clamp((pivot-position.y)/.89,0.,1.);
        float knee=1.-abs(progress*2.-1.);
        transformed.z+=.32*stepDir*progress+.118*raised*knee;
        transformed.y+=.143*raised*raised*progress;
      }
      transformed.xz=swing(turn)*transformed.xz;
      if(!shadow)transformed.y+=pace.z*smoothstep(.121,.984,position.y);
    `);
  };
  return m;
}
