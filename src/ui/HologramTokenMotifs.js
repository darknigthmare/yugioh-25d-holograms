import * as THREE from 'three';
import { createTokenGeometryTools } from './HologramTokenGeometry.js';

// Original palettes for native definitions that have no direct illustration.
// Only visual metadata is used, never a live card's name, effects or controller.
const FINISHES = Object.freeze({
  moult: ['#bf7143','#ffd78b'], beetrooper: ['#315f5d','#ebb967'],
  'baby-mantis': ['#65b46e','#c3ed89'], snack: ['#cc8743','#fbd177'],
  'white-fluff': ['#7aa271','#fffaf4'], 'elfnote-seraphim': ['#da98e2','#ffd28d'],
  scapegoat: ['#a3b5ec','#f8db93'], escapegoat: ['#e99b8f','#ffedb3'],
  lunalight: ['#6b6eab','#f3cf85'], otoshidamashi: ['#bf7443','#f7deaf'], support: ['#d6c197','#57b899'],
  'phantom-glimmer': ['#2c314a','#8967cb'], 'squid-ink': ['#4c426d','#c09ed1'], shinsen: ['#ebdddd','#db7959'],
  'vilepawn-salmon': ['#d67372','#ffcc7e'], lamp: ['#24688c','#63dfcf'],
  fire: ['#fd9839','#e55364'], fireball: ['#fac743','#fe7737'], nytro: ['#ff5c7a','#ffc460'],
  'centur-ion': ['#9c5188','#fcab4b'], paralyzing: ['#8c80c0','#ff9a66'], surprise: ['#e769a7','#ffd374'],
  imposter: ['#599aaf','#b9f1df'], parasomnia: ['#8f7fb8','#e6e3f7'], epigonos: ['#6b96ae','#bbe9ed'],
  dinomorphia: ['#453d74','#e85a88'], alligator: ['#456956','#b1d098'],
  wyvern: ['#377a73','#9ad2aa'], swordsoul: ['#4e6497','#afe6fa'], 'hundred-apples': ['#8dac55','#ffe371'],
  'tenyi-spirit': ['#327879','#ddc272'], stardust: ['#909fd8','#eceffe'], dragon: ['#d3737b','#fad892'],
  overflow: ['#325378','#5ad8cf'], iceblade: ['#6594c9','#d1e8fa'],
  'gadget-box': ['#c25841','#f0ba60'], bellcat: ['#558ba5','#f1c261'], 'mech-beast': ['#b5886b','#f2db99'],
  machine: ['#617e99','#badbdb'], diagram: ['#315470','#ffc764'], 'gold-pride': ['#913e51','#f8b647'],
  speedroid: ['#3d9992','#e99145'], 'world-legacy': ['#53667e','#83ebd3'], 't-g': ['#3d485e','#f47c6e'],
  'iron-rubble': ['#65647a','#bb8261'], arc: ['#406480','#debd6f'],
});

export function withTokenFinish(profile) {
  const variant = profile.tokenVisual?.variant;
  if (profile.referenceArt || profile.tokenVisual?.visualBasis !== 'native-definition' || !Object.hasOwn(FINISHES,variant)) return profile;
  const [body,accent] = FINISHES[variant];
  return { ...profile,body,accent };
}

// Native dragons share a coiled spine. Individual crests, manes and wing
// structures attach to the same shoulder pivots as the membrane underneath.
function dragon(profile, tools) {
  const { gem, orb, sheet, tendril, hoop } = tools;
  const { body, accent } = profile;
  const variant = profile.tokenVisual.variant;
  const types = {
    wyvern: ['sail',5,.82], swordsoul: ['prism',3,1.1], 'hundred-apples': ['fruit',4,.73],
    'tenyi-spirit': ['ribbon',3,.96], stardust: ['star',6,1.07], dragon: ['wish',3,.72],
    overflow: ['current',4,.9], iceblade: ['ice',7,1.22],
  };
  const [form,n,size] = types[variant];
  for(const s of [-1,1]) {
    const root = `wing-${s}-token-${form}`;
    for(let i=0;i<n;i++) {
      const t=i/(n-1), x=s*(.56+t*.97), y=1.94+t*.67, length=size*(.45+.24*Math.sin(t*Math.PI));
      if (form==='ice' || form==='prism') {
        gem(`${root}-crystal-${i}`,[x,y,-.184],[.178,length,.126],i%2?accent:'#82f4ff',s*(.23+t*.97),'accent');
      } else {
        sheet(`${root}-feather-${i}`,[x,y,-.18],[[0,.19],[s*.21,.12],[s*.31,-length*.59],[s*.16,-length],[-s*.08,-.08]],i%2?body:accent);
      }
      if(form==='star' || form==='wish') gem(`${root}-star-${i}`,[x,y+.183,-.05],[.063,.126,.033],'#ffef99');
      if(form==='fruit') {
        orb(`${root}-apple-${i}`,[x,y-.34,-.057],[.138,.13,.12],'#b63944');
        sheet(`${root}-leaf-${i}`,[x,y-.24,-.057],[[0,0],[s*.07,.149],[s*.18,.178],[s*.13,.046]],'#719d46');
      }
    }
    if(['ribbon','wish','current'].includes(form)) {
      tendril(`token-${form}-whisker-${s}`,[[s*.135,2.49,.764],[s*.435,2.38,.873],[s*.822,2.6,.55],[s*.86,2.99,.31]],.048,.007,accent);
    } else {
      for(let i=0;i<3;i++) sheet(`token-${form}-frill-${s}-${i}`,[s*.255,2.79-i*.103,.32],
        [[0,0],[s*.07,.16],[s*(.32-i*.034),.36-i*.16],[s*.14,-.08]],i%2?body:accent);
    }
    for(let i=0;i<4;i++) {
      const x=[-.06,-.15,-.27,-.32][i];
      sheet(`token-${form}-throat-${s}-${i}`,[x,2.33-i*.211,.448-i*.041],[[0,.129],[s*.176,.19],[s*.18,.007],[0,-.114]],accent);
    }
  }
  if(form==='ribbon') hoop('token-ribbon-sun',[0,2.61,-.49],.746,.04,accent);
  if(form==='current') for(let i=0;i<3;i++) hoop(`token-current-wave-${i}`,[0,.41+i*.25,0],.78+i*.146,.029,accent,[1.38,.07,i*.4]);
  gem(`token-${form}-forehead`,[0,2.88,.622],[.088,.164,.036],form==='fruit'?'#ff7d68':'#fff5ad');
}

function gadget(profile, tools) {
  const { orb, hoop, gem, sheet, block, tendril } = tools;
  const { body, accent } = profile, variant = profile.tokenVisual.variant;
  for(const s of [-1,1]) {
    const name = `token-${variant}-${s}`;
    switch(variant) {
      case 'bellcat':
        sheet(`${name}-ear`,[s*.13,2.881,0],[[0,0],[s*.267,.42],[s*.32,-.06]],accent);
        for(let i=0;i<3;i++) tendril(`${name}-whisker-${i}`,[[s*.135,2.61,.245],[s*.37,2.6,.27],[s*.56,2.49+i*.135,.224]],.018,.005,accent);
        if(s===1) orb('token-bellcat-bell',[0,2.392,.266],[.137,.136,.124],accent);
        break;
      case 'mech-beast':
        tendril(`${name}-antler`,[[s*.196,2.87,0],[s*.458,3,.039],[s*.58,3.36,-.04],[s*.43,3.51,-.18]],.119,.016,accent);
        orb(`${name}-cheek`,[s*.1,2.566,.261],[.12,.1,.119],accent);
        break;
      case 'machine': case 'speedroid': case 'gold-pride': {
        const racing=variant==='speedroid', gold=variant==='gold-pride';
        const r=racing?.334:gold?.266:.41, x=s*(r+.515), y=gold?2.32:racing?.63:1.85;
        hoop(`${name}-wheel`,[x,y,-.15],r,.08,body);
        hoop(`${name}-rim`,[x,y,-.15],r-.061,.035,accent);
        for(let i=0;i<4;i++) block(`${name}-spoke-${i}`,[x,y,-.15],[.046,2*r,.069],accent,i*Math.PI/4);
        if(gold) sheet(`${name}-fin`,[s*.52,2.395,-.141],[[0,0],[s*.784,.622],[s*.61,.18],[s*.2,-.12]],accent);
        if(racing) sheet(`${name}-spoiler`,[s*.31,2.34,-.16],[[0,0],[s*.71,.22],[s*.75,.01],[s*.25,-.23]],accent);
        break;
      }
      case 'gadget-box': case 'diagram':
        block(`${name}-case`,[s*.62,2.04,-.33],[.84,.98,.487],body);
        block(`${name}-lid`,[s*.768,2.726,-.33],[.888,.159,.592],accent,s*.48);
        for(let i=0;i<3;i++) {
          if(variant==='diagram') gem(`${name}-signal-${i}`,[s*.942,1.718+i*.27,-.053],[.06,.078,.041],['#ff676c','#ffde70','#9cffc4'][i]);
          else block(`${name}-band-${i}`,[s*.794,1.68+i*.29,-.075],[.508,.071,.045],accent);
        }
        break;
      case 'world-legacy':
        for(let i=0;i<3;i++) gem(`${name}-pillar-${i}`,[s*(.52+i*.278),2.55-i*.342,-.28],[.163,.745-i*.067,.174],i%2?body:accent,-s*.39,'accent');
        break;
      case 't-g':
        for(let i=0;i<4;i++) orb(`${name}-segment-${i}`,[s*(.51+.101*i),2.54-.375*i,-.293],[.346,.289,.248],i%2?body:accent);
        break;
      case 'iron-rubble':
        for(let i=0;i<6;i++) block(`${name}-scrap-${i}`,[s*(.69+i*.113),.301+(i%3)*.271,.29-i*.22],[.372,.377,.39],i%2?body:accent,i*.79);
    }
  }
}

export function buildTokenMotif(profile, helpers) {
  const v = profile.tokenVisual.variant, { body, accent } = profile;
  const { part } = helpers;
  const { taperedCurve, curvedSheet } = createTokenGeometryTools(helpers);
  const orb = (name,p,r,tint,role='body') => part(name,new THREE.SphereGeometry(1,12,8),role,p,r,undefined,tint);
  const hoop = (name,p,r,t,tint,rot) => part(name,new THREE.TorusGeometry(r,t,6,24),'accent',p,undefined,rot,tint);
  const gem = (name,p,r,tint,angle=0,role='eye') => part(name,new THREE.OctahedronGeometry(1),role,p,r,[0,0,angle],tint);
  const sheet = (name,p,outline,tint,rot) => curvedSheet(name,'accent',outline,.054,p,rot,tint,{camber:.071,curl:.027});
  const block = (name,p,r,tint,angle=0) => part(name,new THREE.BoxGeometry(...r),'accent',p,undefined,[0,0,angle],tint);
  const tendril = (name,path,r0,r1,tint) => taperedCurve(name,'accent',path,r0,r1,tint,14,8);
  const tools = { orb, hoop, gem, sheet, block, tendril };
  if (profile.tokenAnatomy === 'dragon') return dragon(profile,tools);
  if (profile.tokenAnatomy === 'gadget') return gadget(profile,tools);

  switch(v) {
    case 'lamp':
      tendril('token-lamp-lure',[[-.43,1.978,0],[-.69,2.421,0],[-1.133,2.41,.065],[-1.28,2.14,.11]],.049,.017,accent);
      orb('token-lamp-bulb',[-1.28,2.116,.108],[.134,.166,.138],'#e2ffa6','eye');
      break;
    case 'vilepawn-salmon':
      for(let i=0;i<9;i++) orb(`token-salmon-roe-${i}`,[(i%5)*.279-.54,i<5?.67:.905,(i%2)*.154],[.151,.159,.149],'#f4a147');
      break;
    case 'paralyzing':
      orb('token-paralyzing-cap',[0,2.927,0],[.959,.411,.521],accent);
      for(let i=-2;i<=2;i++) orb(`token-paralyzing-spot-${i}`,[i*.33,3.046,.465-.026*i*i],[.107,.088,.05],'#fff0cc');
      break;
    case 'surprise':
      for(let i=0;i<11;i++) {
        const a=Math.PI*2*i/11;
        gem(`token-surprise-spark-${i}`,[1.367*Math.sin(a),1.87+1.342*Math.cos(a),0],[.052,.203,.064],i%2?accent:'#fffadc',-a);
      }
      break;
    case 'imposter':
      orb('token-imposter-mask',[0,2.435,.231],[.507,.352,.082],accent);
      for(const s of [-1,1]) hoop(`token-imposter-rim-${s}`,[s*.197,2.43,.342],.151,.026,'#213144');
      break;
    case 'scapegoat':
      tendril('token-scapegoat-nightcap',[[0,2.111,0],[.212,2.524,0],[.75,2.623,.049],[.988,2.204,.103]],.515,.048,'#646bbc');
      orb('token-scapegoat-pompom',[.98,2.192,.103],[.174,.179,.171],accent);
      break;
    case 'lunalight':
      part('token-lunalight-crescent',new THREE.TorusGeometry(.52,.077,8,24,Math.PI*1.35),'accent',[0,2.894,-.06],undefined,[0,0,Math.PI*.82],accent);
      gem('token-lunalight-star',[.119,2.95,-.054],[.1,.214,.081],'#fff4b5');
      break;
    case 'otoshidamashi':
      orb('token-otoshidamashi-knot',[0,1.637,1.234],[.148,.145,.1],'#ac3742');
      for(const s of [-1,1]) hoop(`token-otoshidamashi-bow-${s}`,[s*.244,1.616,1.136],.166,.074,'#e35456');
      break;
    case 'parasomnia':
      for(let i=0;i<3;i++) hoop(`token-parasomnia-ripple-${i}`,[0,.453+i*.201,0],.442+i*.14,.026,body,[1.571,0,0]);
      break;
    case 'epigonos':
      for(const s of [-1,1]) gem(`token-epigonos-reflection-${s}`,[s*1.01,1.48,-.04],[.226,.427,.214],accent,-s*.221,'accent');
      break;
    case 'arc':
      hoop('token-arc-rim',[0,1.72,-.316],1.119,.049,accent);
      for(let i=0;i<=8;i++) gem(`token-arc-jewel-${i}`,[1.114*Math.cos(i*Math.PI/8),1.728+1.114*Math.sin(i*Math.PI/8),-.319],[.084,.166,.065],'#8bffdf',i*Math.PI/8-Math.PI/2);
      break;
    case 'fire': case 'fireball': case 'nytro': case 'centur-ion': {
      const n={fire:3,fireball:7,nytro:5,'centur-ion':4}[v];
      for(let i=0;i<n;i++) {
        const a=i*Math.PI*2/n,x=Math.sin(a),y=Math.cos(a);
        tendril(`token-${v}-ember-${i}`,[[x*.42,1.404+y*.512,-.18],[x*.845-y*.15,1.462+y*.746,-.178],[x*1.078+y*.21,1.46+y*1.048,-.1]],.17,.01,i%2?body:accent);
      }
      if(v==='nytro') hoop('token-nytro-ring',[0,1.45,0],.992,.047,'#ffea7f',[1.164,.25,0]);
      if(v==='centur-ion') sheet('token-centur-ion-crown',[0,1.668,.344],[[-.639,.41],[-.135,.166],[0,.38],[.135,.166],[.639,.41],[.387,0],[0,-.114],[-.387,0]],'#fbd870');
      break;
    }
    default:
      for(const s of [-1,1]) {
        const name=`token-${v}-${s}`;
        switch(v) {
          case 'dinomorphia':
            for(let i=0;i<4;i++) gem(`${name}-plate-${i}`,[s*(.401+i*.123),2.42-i*.335,-.073],[.266,.511,.147],i%2?body:accent,-s*.54,'accent');
            break;
          case 'alligator':
            orb(`${name}-jaw`,[s*.136,2.503,.866],[.225,.143,.462],accent);
            for(let i=0;i<4;i++) gem(`${name}-tooth-${i}`,[s*.302,2.532,.791+i*.124],[.054,.126,.047],'#ffebcd');
            tendril(`${name}-leg`,[[s*.084,1.866,.167],[s*.466,1.682,.163],[s*.45,1.466,.428]],.125,.074,body);
            break;
          case 'snack': case 'baby-mantis': case 'moult': case 'beetrooper': {
            const spread = {snack:.64,'baby-mantis':.49,moult:1.34,beetrooper:1.014}[v];
            const start = v==='baby-mantis'?1.804:1.387;
            for(let i=0;i<2;i++) {
              const y=start-i*.12;
              sheet(`wing-${s}-${name}-leaf-${i}`,[s*.122,y,-.243],[[0,0],[s*spread*.57,.422],[s*spread,.683],[s*spread*.847,.147],[s*spread*.354,-.18]],i===1?body:accent,[.19,s*.172,-s*i*.744]);
            }
            break;
          }
          case 'escapegoat': case 'support': case 'squid-ink': case 'shinsen': {
            const [x,y,z] = {escapegoat:[.62,1.79,-.056],support:[.44,1.37,-.16],'squid-ink':[.313,2.578,-.01],shinsen:[.769,1.682,-.128]}[v];
            sheet(`${name}-fin`,[s*x,y,z],[[0,0],[s*.57,.634],[s*.741,.178],[s*.413,-.213],[0,-.279]],accent);
            break;
          }
          case 'white-fluff':
            for(let i=0;i<3;i++) orb(`${name}-floss-${i}`,[s*(.56+i*.179),2.567+i*.197,.033],[.092,.088,.098],accent);
            break;
          case 'elfnote-seraphim':
            orb(`${name}-note`,[s*.889,2.264,.09],[.128,.088,.066],accent);
            block(`${name}-stem`,[s*.993,2.499,.09],[.038,.502,.037],accent);
            break;
          case 'phantom-glimmer':
            for(let i=0;i<4;i++) gem(`wing-${s}-${name}-prism-${i}`,[s*(.517+i*.317),2.084+i*.146,.018],[.097,.184,.052],i%2?accent:'#87edff',-s*.51);
        }
      }
  }
}
