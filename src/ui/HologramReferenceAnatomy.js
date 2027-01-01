import * as THREE from 'three';
import { drakeBody,drakeWings,drakeTools } from './HologramDrakes.js';
import { buildCelticGuardian } from './HologramArmour.js';
import { buildGenie, buildPrayingElf } from './HologramSpirit.js';
import { buildSkull } from './HologramFiend.js';
import { buildBull } from './HologramBull.js';
import { buildStone } from './HologramStone.js';
import { buildBeaver } from './HologramBeaver.js';
import { buildMage } from './HologramMage.js';
import { buildJester } from './HologramJester.js';
import { buildSlimeToad } from './HologramAquaticToad.js';

/** Volumes interpreted from the checked local illustration, without textures. */
export function buildReferenceMonsterAnatomy(profile, build) {
  const { part, sphere, box, cone, ring, rod, membrane } = build;
  const compactRing = (name, material, position, radius, rotation = [Math.PI / 2, 0, 0], tint, scale = [1, 1, 1]) =>
    part(name, new THREE.TorusGeometry(radius, 0.024, 6, 24), material, position, scale, rotation, tint);
  const ribbon = (name, material, points, width, tint) => {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const segments=Math.max(16,Math.min(32,points.length*2)),radial=8,stride=radial+1;
    const geometry=new THREE.TubeGeometry(curve,segments,width,radial,false);
    for(const [label,row,sign] of [['start',0,-1],['end',segments,1]]) {
      const t=row/segments,center=curve.getPointAt(t),normal=curve.getTangentAt(t).multiplyScalar(sign);
      const positions=center.toArray(),normals=normal.toArray(),uv=[.5,.5],indices=[];
      for(let i=0;i<=radial;i++) {
        const offset=(row*stride+i)*3;positions.push(...geometry.attributes.position.array.slice(offset,offset+3));
        normals.push(...normal.toArray());uv.push(.5+.5*Math.cos(i*Math.PI*2/radial),.5+.5*Math.sin(i*Math.PI*2/radial));
        if(i<radial) indices.push(...(sign<0?[0,i+1,i+2]:[0,i+2,i+1]));
      }
      const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));cap.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));cap.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));cap.setIndex(indices);
      part(`${name}-${label}-closed-cap`,cap,material,[0,0,0],undefined,undefined,tint);
    }
    part(name, geometry, material, [0, 0, 0], undefined, undefined, tint);
  };

  const {skullLoft,sweep,band,cranialFrame,armoredDrake}=drakeTools(build);
  const sculptedPlate=(name,material,vertices,position,depth=.045,tint,rotation)=> {
    const shape=new THREE.Shape();vertices.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:2,steps:1});
    geometry.translate(0,0,-depth/2);part(name,geometry,material,position,undefined,rotation,tint);
  };

  if (profile.id === 'stone-soldier') {
    buildStone(build);
    return true;
  }

  if (profile.id === 'celtic-guardian') {
    buildCelticGuardian(build);
    return true;
  }

  if (profile.id === 'magician-of-faith') {
    const skin='#ebcfb5',red='#ad343f',violet='#665791',hair='#a54186',gold='#cfb660';
    part('faith-closed-long-red-robe',new THREE.CylinderGeometry(.235,.49,1.35,24,3),'body',[0,1.096,0],[1,1,.72],undefined,red);
    rod('faith-neck','body',[0,2.311,.026],[0,2.629,.058],.147,.104,skin);
    sphere('faith-red-robed-torso','body',[0,2.004,0],[.31,.43,.22],2,red);
    sphere('faith-adult-serious-face','body',[0,2.764,.069],[.225,.285,.192],2,skin);
    sphere('faith-ponytail-knot','dark',[-.102,3.124,-.151],[.156,.128,.145],2,'#762955');
    for(let i=0;i<4;i++) {
      const t=i*.044;
      sweep('faith-layered-fringe-' + i,'dark',[[.047,3.088,.034,.057],
        [-.038+t,3.031,.176,.061],[-.151+t,2.956,.23,.033],
        [-.181+t,2.841+.017*i,.267,.004]],i%2?'#9b2866':'#c04d8a');
      sweep('faith-ponytail-fine-strand-' + i,'dark',[[-.097,3.129,-.136,.045],
        [-.29,3.288-t,-.162,.063],[-.558,3.272-t,-.195,.044],
        [-.913,3.164-t*1.6,-.254,.026],[-1.106-.025*i,2.934-t*2.8,-.193,.005]],
        i%2?'#7b2457':'#ce5894',8);
    }
    sphere('faith-purple-hair-crown','dark',[0,2.998,-.045],[.234,.17,.193],2,hair);
    sphere('faith-small-sculpted-nose','body',[0,2.705,.259],[.023,.046,.029],0,skin);
    rod('faith-serious-mouth-line','dark',[-.034,2.614,.225],[.034,2.615,.225],.006,.004,'#885f68');
    sculptedPlate('faith-deep-blue-forehead-mark','dark',[[-.019,.06],[.013,.065],[.028,.025],[.018,-.035],[-.014,-.024]],[0,2.891,.252],.008,'#373774');
    for(const side of [-1,1]) {
      sphere(`faith-pale-eye-${side}`,'eye',[side*.084,2.796,.245],[.067,.041,.016],1,'#eeead8');
      sphere(`faith-violet-iris-${side}`,'eye',[side*.081,2.796,.261],[.029,.036,.012],1,'#7472bc');
      sculptedPlate(`faith-long-pointed-ear-${side}`,'body',[[0,.055],[side*.2,.123],[side*.116,-.016],[side*-.024,-.036]],[side*.169,2.828,.017],.047,skin);
      ribbon(`faith-magenta-face-fringe-${side}`,'dark',[[side*.037,3.073,.098],[side*.199,2.958,.23],[side*.231,2.764,.214],[side*.28,2.659,.109]],.044,hair);
      const elbow = side > 0 ? [.437,1.73,.154] : [-.396,1.957,.125];
      const hand = side > 0 ? [.69,1.654,.287] : [.147,2.344,.35];
      const wrist = side > 0 ? [.627,1.666,.251] : [.055,2.213,.34];
      rod(`mage-arm-${side}-faith-red-sleeve`,'body',[side*.27,2.206,.016],elbow,.122,.107,red);
      rod(`mage-glove-${side}-faith-wide-red-sleeve`,'body',elbow,wrist,.156,.119,red);
      sphere(`mage-hand-${side}-faith-bare-hand`,'body',hand,[.095,.126,.09],1,skin);
      sculptedPlate(`faith-violet-high-collar-${side}`,'dark',[[side*-.042,-.22],[side*-.079,.15],[side*.154,.237],[side*.29,-.1]],[side*.164,2.365,-.055],.077,violet);
      sculptedPlate(`faith-long-violet-cape-panel-${side}`,'dark',[[side*-.07,.21],[side*.36,.059],[side*.55,-.67],[side*.45,-.94],[side*.16,-1.069],[side*-.044,-.72]],[side*.087,2.45,-.265],.056,violet,[0,side*.13,0]);
      for (let i=0; i<4; i++) {
        const h = hand[1] + (i-1.5)*.045;
        sweep('mage-hand-' + side + '-faith-finger-' + i, 'body',
          [[hand[0]-.073,h,hand[2]+.019,.025],[hand[0]+.025,h,hand[2]+.093,.028],
            [hand[0]+.079,h+.013,hand[2]+.053,.018]], skin, 6);
      }
      sphere('faith-dark-pupil-' + side,'dark',[side*.08,2.803,.274],[.017,.026,.007],0,'#211b35');
      rod('faith-upper-lid-' + side,'dark',[side*.028,2.824,.266],[side*.156,2.841,.241],.009,.013,'#3c2534');
      sphere('faith-eye-highlight-' + side,'eye',[side*.093,2.815,.282],[.009,.012,.006],0,'#fffae7');
      sweep('faith-arched-brow-' + side,'dark',[[side*.019,2.857,.257,.006],
        [side*.1,2.896,.237,.013],[side*.184,2.887,.188,.003]],'#531947',6);
      sweep('faith-lower-lid-' + side,'dark',[[side*.032,2.787,.268,.004],
        [side*.099,2.758,.253,.006],[side*.142,2.78,.248,.004]],'#563543',6);
      sweep('faith-hair-temple-curl-' + side,'dark',[[side*.075,3.062,.137,.063],
        [side*.184,2.996,.172,.095],[side*.242,2.843,.151,.064],[side*.206,2.69,.184,.023],
        [side*.272,2.578,.207,.007]],'#bd407d',10);
      for(let strand=0;strand<3;strand++) {
        const k=strand*.023;
        sweep('faith-cheek-curl-' + side + '-' + strand,'dark',[[side*(.145+k),3.051,.174,.017],
          [side*(.184+k),2.971,.266,.03],[side*(.199+k),2.783,.232,.023],
          [side*(.241+k),2.634,.184,.009]],strand%2?'#712152':'#db6ea7');
      }
      const sleeve = 'mage-glove-' + side + '-faith-';
      const forearm = new THREE.Vector3(...wrist).sub(new THREE.Vector3(...elbow));
      band(sleeve+'wrist-hem','dark',wrist,forearm,.126,.019,'#5a2035');
      band(sleeve+'elbow-seam','dark',elbow,forearm,.147,.016,'#74213a');
      sphere(sleeve+'elbow','body',elbow,[.152,.152,.151],1,red);
      sweep(sleeve+'wrist-bridge','body',[[...wrist,.082],
        [(wrist[0]+hand[0])*.5,(wrist[1]+hand[1])*.5,(wrist[2]+hand[2])*.5,.071],
        [...hand,.069]],skin,8);
      sweep('mage-hand-' + side + '-faith-thumb','body',[[hand[0]-.028,hand[1]+.077,hand[2]+.023,.033],
        [hand[0]-.073,hand[1]+.033,hand[2]+.059,.028],
        [hand[0]-.036,hand[1]-.024,hand[2]+.083,.019]],skin,7);
      for(let fold=0;fold<3;fold++) {
        const k=fold*.072;
        sweep('faith-folded-upper-mantle-' + side + '-' + fold,'dark',
          [[side*(.119+k),2.491,.102,.069],[side*(.275+k),2.425,.178,.097],
            [side*(.36+k),2.25,.182,.098],[side*(.415+k),1.904+.106*fold,.091,.012]],
          fold%2?'#392c5c':'#594b97',10);
        sweep('faith-cape-highlights-' + side + '-' + fold,'body',[[side*(.141+k),2.553,.148,.01],
          [side*(.285+k),2.409,.281,.021],[side*(.381+k),2.242,.288,.013],
          [side*(.422+k),1.951+.106*fold,.132,.003]],'#8975b3',6);
      }
      sweep('faith-magenta-ponytail-streamer-' + side,'dark',[[.025,3.091,-.119,.083],[-.204,3.273,-.173,.113],
        [-.506,3.239+side*.077,-.239,.095],[-.868,3.081+side*.081,-.285,.045],
        [-1.173,2.824+side*.177,-.218,.007]], hair, 10);
      for (let i=0; i<3; i++) {
        const x = side*(.1+.102*i);
        sweep('faith-violet-overmantle-' + side + '-' + i,'dark',
          [[x*.53,2.529,.124,.114],[x,2.349,.214,.152],[x*1.33,2.121,.179,.124],
            [x*1.52,1.912+.064*i,.117,.059]],i%2?'#50447e':violet,10);
        sweep('faith-lower-violet-drape-' + side + '-' + i,'dark',[[x*.41,1.773,.069,.079],
          [x*1.12,1.423,.121,.106],[x*1.46,.866,.103,.139],[x*1.83,.394,-.084,.093]],i%2?'#50447e':violet);
        sweep('faith-robe-pleat-' + side + '-' + i,'body',[[x*.46,1.747,.173,.033],[x*.681,1.083,.213,.059],
          [x*.925,.452,.291-.023*i,.066]],i%2?'#86263a':'#cb4650');
      }
      sphere(`faith-red-boot-${side}`,'body',[side*.168,.27,.114],[.112,.164,.231],1,red);
    }
    sweep('faith-free-windblown-lock','dark',[[.049,3.066,.173,.043],
      [.178,3.029,.22,.065],[.251,2.887,.224,.044],[.41,2.769,.192,.029],
      [.437,2.643,.193,.013],[.398,2.61,.192,.002]],'#82245b',7);
    sweep('faith-windblown-highlight','body',[[.06,3.081,.201,.011],
      [.174,3.037,.278,.016],[.265,2.898,.265,.008],[.398,2.773,.222,.002]],'#ef97cf',5);
    sweep('faith-backward-temple-lock','dark',[[-.013,3.091,.158,.028],
      [-.154,2.958,.201,.042],[-.252,2.748,.191,.029],[-.367,2.559,.135,.004]],'#8b275d',6);
    sweep('faith-windblown-tail-curl','dark',[[-.544,3.217,-.206,.014],
      [-.904,3.048,-.211,.021],[-1.172,2.808,-.182,.014],[-1.142,2.699,-.167,.003]],hair,5);
    compactRing('faith-gold-rope-waist-belt','accent',[0,1.763,.001],.283,undefined,gold,[1,1,.72]);
    for (let i=0; i<8; i++) {
      const x = (i-3.5)*.064;
      rod('faith-belt-braid-' + i,'accent',[x-.026,1.706,.261],[x+.051,1.811,.271],.029,.027,gold);
    }
    rod('staff','accent',[.511,.34,.287],[.847,2.813,.287],.034,.034,'#978542');
    sculptedPlate('staff-crown','accent',[[-.13,-.24],[-.22,-.12],[-.245,.065],[-.13,.245],[.083,.274],[.198,.214],[.025,.188],[-.068,.119],[-.085,-.011],[-.019,-.126],[.177,-.185],[.085,-.25]],[.879,3.02,.287],.064,gold,[0,0,3.018]);
    sphere('staff-crystal','accent',[.827,3.037,.287],[.086,.086,.081],2,'#d7bf65');

    sphere('staff-crown-inset','dark',[.875,3.034,.242],[.177,.208,.041],1,'#171829');
    for(let i=0;i<3;i++) {
      const h=2.576+i*.045;
      band('staff-gold-grip-band-' + i,'accent',[.847+(h-2.813)*.136,h,.287],
        new THREE.Vector3(.136,1,0),.044,.009,gold);
    }
    sweep('staff-gold-outer-crescent','accent',[[.691,2.851,.324,.009],
      [.881,2.769,.324,.018],[1.098,2.929,.321,.022],[1.064,3.151,.321,.015],
      [.921,3.261,.326,.012],[.732,3.224,.322,.004]],'#e3c88a',8,20);
    sphere('staff-orb-glimmer','eye',[.791,3.081,.343],[.022,.026,.014],0,'#fffebe');
    sphere('staff-crown-socket','accent',[.847,2.744,.287],[.065,.104,.071],1,gold);
    for (let i=0; i<9; i++) {
      const a = (i-4)*.367 - .08;
      rod('staff-carved-mark-' + i,'dark',[.879+.149*Math.cos(a),3.02+.207*Math.sin(a),.33],
        [.879+.182*Math.cos(a+.062),3.02+.222*Math.sin(a+.062),.33],.008,.006,'#523429');
    }
    return true;
  }

  if (profile.id === 'lanphorhynchus') {
    const silver = '#e5eff1', dark = '#474a63', seam = '#a5bbca';
    // Read from tail tip to nape. The hooked tip turns back under the first
    // loop. Its pale ventral plating follows the body even through the turn.
    const path = [[-.604,.491,.459,.007],[-1.101,.312,.309,.099],[-1.246,.689,.106,.149],
      [-.991,1.034,-.112,.163],[-.486,1.135,-.224,.186],[-.097,.691,-.178,.211],
      [.557,.706,-.194,.231],[1.092,1.286,-.043,.286],[.943,1.807,-.066,.261],
      [.459,2.218,-.169,.264],[.022,2.298,-.082,.269],[-.109,2.608,.278,.189],[-.2,2.845,.416,.153]];
    sweep('lan-continuous-dark-cyber-serpent','dark',path,dark,14,56);
    const curve = new THREE.CatmullRomCurve3(path.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
    const belly = path.map(([x,y,z,r], i) => {
      const n = curve.getTangent(i / (path.length-1));
      return [x - n.y * r * .54, y + n.x * r * .54, z + r * .35, r * .52];
    });
    sweep('lan-silver-ventral-inlay','body',belly,seam,10,56);
    for (let i = 0; i < 7; i++) {
      const t = .64 + i*.043;
      const u = t*(path.length - 1), j = Math.floor(u);
      const r = THREE.MathUtils.lerp(path[j][3],path[j+1][3],u-j);
      band('lan-segmented-silver-cyber-collar-' + i,'body',curve.getPoint(t).toArray(),curve.getTangent(t),r,.022,silver);
    }
    // Crossing the bend, the tail changes from overlapping pale plates
    // to exposed graphite. Section normals follow the actual centreline.
    for(let i=0;i<8;i++) {
      const t=.093+i*.044;
      const u=t*(path.length-1), j=Math.floor(u);
      const r=THREE.MathUtils.lerp(path[j][3],path[j+1][3],u-j);
      band('lan-tail-inset-'+i,'body',curve.getPoint(t).toArray(),curve.getTangent(t),
        r+.006,.014,i%2?seam:silver,12);
    }
    sweep('lan-inner-tail-silver-laminate','body',path.slice(1,6).map(([x,y,z,r])=>
      [x,y+.013,z+r*.446,r*.723]),seam,10,28);
    // Follow the bending tail with two staggered rows of shallow hexagons.
    // Each facet is tangent to the curve's section at its own station.
    for(let row=0; row<2; row++) {
      for(let i=0; i<11; i++) {
        const t=.128+.031*i+.0155*row;
        const u=t*(path.length-1), j=Math.floor(u);
        const r=THREE.MathUtils.lerp(path[j][3],path[j+1][3],u-j);
        const tangent=curve.getTangent(t);
        const across=new THREE.Vector3(-tangent.y,tangent.x,0).normalize();
        const normal=new THREE.Vector3().crossVectors(tangent,across);
        const angle=(row-.5)*.604;
        const radial=normal.clone().multiplyScalar(Math.cos(angle)).addScaledVector(across,Math.sin(angle));
        const lateral=new THREE.Vector3().crossVectors(radial,tangent);
        const center=curve.getPoint(t).addScaledVector(radial,r*1.003);
        const basis=new THREE.Matrix4().makeBasis(tangent,lateral,radial);
        const tile=new THREE.CylinderGeometry(1,1.083,1,6,1);
        tile.rotateX(Math.PI/2).scale(.318*r,.302*r,.133*r).applyMatrix4(basis);
        part('lan-tail-honeycomb-' + row + '-' + i,tile,'body',center.toArray(),
          undefined,undefined,(row+i)%3 ? '#b9b5cd' : '#d7d3e5');
      }
    }
    // A pitched, offset snout remains legible head-on. Only the lower beak
    // carries the jaw transform, with the hinge on the rig's rotation axis.
    part('lan-long-angular-pterosaur-skull',skullLoft([[.14,2.775,.167,.149],[.341,2.946,.245,.211],
      [.597,2.882,.195,.171],[.867,2.627,.185,.127],[1.286,2.178,.012,.012]]),
      'body',[-.091,0,0],undefined,[0,-.576,0],silver);
    part('jaw-lan-pointed-dark-beak-gap',skullLoft([[.283,2.814,.157,.077],[.613,2.729,.12,.056],
      [.907,2.506,.123,.062],[1.259,2.099,.016,.017]]),'dark',[-.091,0,0],undefined,[0,-.576,0],dark);
    for (const s of [-1,1]) {
      const wing = 'wing-' + s + '-lan-';
      const root = [s*.28,2.25,-.2], hinge = [s*.99,3.249,-.154], tip = [s*2.145,3.771,-.17];
      const eye = -.493 + s*.161;
      sphere('lan-recessed-socket-' + s,'dark',[eye,2.863,.574],[.07,.061,.102],1,dark);
      sphere('lan-small-recessed-red-eye-' + s,'eye',[eye-.016,2.844,.643],[.041,.029,.041],1,'#e3293c');
      sweep('lan-cyber-brow-'+s,'dark',[[eye+s*.097,2.934,.498,.029],
        [eye+s*.036,2.889,.622,.021],[eye-.051,2.85,.714,.009]],dark);
      sweep('lan-beak-bevel-'+s,'body',[[-.456+s*.151,2.869,.561,.04],
        [-.582+s*.108,2.563,.771,.032],[-.786+s*.012,2.169,1.082,.006]],seam);
      sweep('lan-angular-cheek-silver-panel-' + s,'body',[[s*.21-.19,2.785,.367,.101],
        [s*.225-.379,2.929,.541,.074],[s*.14-.608,2.674,.849,.022]],silver);
      for (let i=0; i<3; i++) {
        const y = 3.027 - i*.091;
        box('lan-dorsal-slit-' + s + '-' + i,'dark',[-.313 + s*.079-i*.065,y,.412 + .117*i],
          [.118,.043,.095],[.618,-.568,s*.371],dark);
      }
      const inset=wing+'casing-';
      sculptedPlate(inset+'head-plate','body',
        [[s*.031,2.174],[s*.31,2.394],[s*.474,2.307],[s*.344,2.136],[s*.125,2.074]],
        [0,0,.111],.058,'#d3dfe7');
      sculptedPlate(inset+'elbow-plate','body',
        [[s*.703,2.801],[s*.865,3.129],[s*.984,3.244],[s*1.144,3.131],
          [s*.989,3.027],[s*.835,2.787]], [0,0,-.046],.083,'#cad4dc');
      for(let row=0; row<3; row++) {
        const x=.681+.075*row, y=2.826+.107*row;
        rod(inset+'elbow-gap-'+row,'dark',[s*x,y,.002],
          [s*(x+.127),y-.059,.019],.014,.009,dark);
      }
      sweep(inset+'spine','body',[[s*.044,2.347,.117,.077],
        [s*.192,2.49,.145,.086],[s*.224,2.703,.272,.074],
        [s*.199,2.874,.353,.027]],'#d5dbe8',10);
      sweep(inset+'jawline','dark',[[-.328+s*.191,2.84,.479,.018],
        [-.481+s*.148,2.703,.674,.027],[-.709+s*.063,2.423,.988,.006]],dark);
      for(let i=0; i<3; i++) {
        const p=[s*(1.431+i*.211),2.468+i*.365,-.113];
        rod(inset+'tab-rim-'+i,'dark',p,[p[0]+s*.239,p[1]+.029,p[2]],.007,.004,seam);
      }
      for(let i=0; i<2; i++) {
        const x=.559+i*.174, y=2.493+i*.224;
        sculptedPlate(inset+'socket-'+i,'body',[[s*-.166,.031],[s*-.049,.149],
          [s*.159,.179],[s*.202,-.018],[s*.077,-.118],[s*-.119,-.094]],
          [s*x,y,-.12],.046,i?'#9697b3':'#b7bbcd');
      }
      rod(wing + 'long-silver-upper-spar','body',root,hinge,.142,.082,silver);
      rod(wing + 'long-outer-finger','body',hinge,tip,.083,.018,silver);
      sculptedPlate(wing + 'dark-cyber-membrane','dark',
        [[s*.262,2.264],[s*.976,3.26],[s*2.134,3.762],[s*1.978,2.881],
          [s*1.394,2.345],[s*.893,2.077],[s*.276,1.94]], [0,0,-.224],.063,'#555975');
      for (let j=0;j<2;j++) {
        const y=2.391+j*.267;
        sculptedPlate(wing+'root-panel-'+j,'body',[[s*.049,.113],[s*.232,.052],[s*.257,-.107],
          [s*.127,-.196],[s*-.092,-.064]],[s*(.278+j*.214),y,.024],.054,j?seam:silver);
        rod(wing+'panel-engraving-'+j,'dark',[s*(.31+j*.214),y+.066,.076],
          [s*(.452+j*.214),y-.03,.083],.014,.007,dark);
      }
      sweep(wing+'ulnar-ridge','body',[[s*.931,3.228,-.127,.038],[s*1.107,3.34,-.081,.062],
        [s*1.362,3.43,-.081,.023],[s*1.59,3.537,-.091,.009]],silver);
      sculptedPlate(wing+'reflective-membrane','dark',
        [[s*.416,2.341],[s*.978,3.216],[s*1.222,2.483],[s*.845,2.146]],
        [0,0,-.181],.027,'#626983');
      sweep(wing+'trailing-metal-lip','body',[[s*.26,1.969,-.173,.053],
        [s*.846,2.081,-.162,.047],[s*1.367,2.351,-.181,.047],
        [s*1.946,2.872,-.164,.039],[s*2.131,3.731,-.17,.01]],seam);
      sweep(wing+'blade-root','body',[[s*.102,2.254,.049,.173],
        [s*.449,2.457,.036,.151],[s*.826,2.991,-.084,.094],[s*.984,3.244,-.129,.032]],silver);
      sweep(wing+'sternal-spur','body',[[s*.244,2.207,.032,.111],
        [s*.414,1.947,.092,.104],[s*.43,1.584,.184,.012]],silver);
      sweep(wing+'ventral-dark-joint','dark',[[s*.28,2.14,.176,.026],
        [s*.427,1.862,.199,.022],[s*.43,1.603,.206,.006]],dark);
      for(let row=0;row<4;row++){
        const t=.56+row*.073;
        const x=.28+t*.71, y=2.25+t*.999;
        rod(wing+'shoulder-inlay-'+row,'dark',[s*(x-.067),y+.055,-.013],
          [s*(x+.074),y-.042,-.012],.013,.008,dark);
      }
      const axis = new THREE.Vector3(...hinge).sub(new THREE.Vector3(...root));
      for (let i=0; i<3; i++) {
        const center = new THREE.Vector3(...root).addScaledVector(axis,.19+i*.32);
        band(wing + 'spar-seam-' + i,'accent',center.toArray(),axis,.132-i*.017,.017,seam);
        sculptedPlate(wing + 'outer-silver-edge-tab-' + i,'body',
          [[0,.045],[s*.32,.128],[s*.49,.062],[s*.483,-.006],[s*.237,-.077],[s*-.032,-.064]],
          [s*(1.285+i*.211),2.431+i*.365,-.158],.072,silver);
      }
      for (const [i,x,y] of [[0,1.795,2.831],[1,1.347,2.349]])
        rod(wing + 'silver-finger-' + i,'dark',hinge,[s*x,y,-.189],.026,.013,'#4e5367');
      sculptedPlate(wing + 'elbow-flange','body',[[0,.111],[s*.37,.236],[s*.312,.107],[s*.132,-.047],[0,-.061]],
        hinge,.072,silver);
      sphere(wing + 'round-shoulder-hinge','body',[s*.282,2.258,-.049],[.191,.181,.137],2,silver);
      compactRing(wing + 'hinge-inset-ring','dark',[s*.282,2.258,.077],.119,[0,0,0],seam);
      sphere(wing + 'hub','accent',[s*.282,2.258,.092],[.057,.057,.037],1,silver);
      sphere(wing + 'elbow','body',hinge,[.111,.123,.094],1,silver);
      band(wing + 'elbow-ring','dark',[s*.99,3.249,-.063],new THREE.Vector3(0,0,1),.076,.019,seam);
    }
    return true;
  }

  if (profile.id === 'time-wizard') {
    const red='#bc4144',gold='#d9ad45',blue='#284079',violet='#753a8b',white='#edf5ff';
    sphere('clock-shell','body',[0,1.624,0],[.739,.765,.218],2,red);
    part('clock-blue-face-upper-disc',new THREE.CircleGeometry(.626,40),'dark',[0,1.64,.218],undefined,undefined,blue);
    sculptedPlate('clock-yellow-smiling-lower-face','accent',[[-.482,-.043],[-.403,-.272],[-.221,-.428],[0,-.472],[.221,-.428],[.403,-.272],[.482,-.043],[.342,-.107],[.179,-.083],[0,.027],[-.179,-.083],[-.342,-.107]],[0,1.626,.228],.025,'#e5d65d');
    part('clock-red-rounded-bezel',new THREE.TorusGeometry(.649,.11,8,36),'body',[0,1.64,.25],undefined,undefined,red);
    rod('clock-minute','accent',[0,1.54,.272],[-.235,1.342,.274],.029,.029,'#82b477');
    rod('clock-hour','accent',[0,1.54,.281],[.223,1.379,.281],.034,.034,'#82b477');
    for(const [name,side]of [['clock-minute-arrow',-1],['clock-hour-arrow',1]])sculptedPlate(name,'accent',[[side*-.095,.004],[side*.037,-.006],[side*.035,-.1]],[side*.213,1.383,.3],.022,'#82b477');
    sphere('clock-small-red-nose','body',[0,1.57,.292],[.051,.051,.036],1,red);
    function gear(name,position,radius=.27) {
      part(name,new THREE.CylinderGeometry(radius,radius,.177,12),'accent',position,undefined,undefined,gold);
      for(let tooth=0;tooth<12;tooth++) {const angle=tooth*Math.PI/6;box(`${name}-tooth-${tooth}`,'accent',[position[0]+Math.cos(angle)*radius,position[1],position[2]+Math.sin(angle)*radius],[.101,.179,.104],[0,-angle,0],gold);}
    }
    gear('clock-large-top-golden-cog',[0,2.433,.0],.377);
    band('clock-hat-gold-trim','accent',[0,2.582,0],new THREE.Vector3(0,1,0),.237,.023,gold,12);
    part('clock-flat-topped-red-cylinder-hat',new THREE.CylinderGeometry(.227,.242,.405,16),'body',[0,2.74,0],undefined,undefined,red);
    for(const side of [-1,1]) {
      sphere(`clock-large-white-eye-${side}`,'body',[side*.244,1.846,.244],[.175,.183,.072],1,white);
      sphere(`clock-blue-round-iris-${side}`,'eye',[side*.234,1.848,.304],[.107,.12,.041],0,'#2975ab');
      sphere(`clock-round-black-pupil-${side}`,'dark',[side*.221,1.862,.338],[.061,.081,.017],0,'#07142a');
      gear(`clock-gold-shoulder-cog-${side}`,[side*.652,2.3,.019],.261);
      // The dial sits in the hand on the viewer's left. The hand, staff
      // and fingers share the X-axis casting joint across the entire grip.
      const holds = side < 0, hand = holds ? 'hand-1' : 'hand--1';
      const wrist = holds ? [-.905,2.019,.309] : [.951,1.59,.155];
      rod('upper-arm-' + (-side) + '-clock-red-arm','body',[side*.649,2.21,.033],wrist,.078,.063,red);
      sphere(hand + '-clock-white-glove','body',wrist,[.169,.199,.147],1,white);
      for (let i=0; i<3; i++) {
        const [x,y,z] = wrist;
        part(hand + '-clock-knuckle-' + i,new THREE.SphereGeometry(1,6,4),'body',
          holds ? [x,y+(i-1)*.091,z+.102] : [x+(i-1)*.089,y-.155,z+.081],
          holds ? [.147,.066,.079] : [.063,.101,.069],undefined,white);
      }
      sphere('clock-catchlight-' + side,'eye',[side*.197,1.897,.356],[.024,.027,.012],0,white);
      gear(`clock-gold-hip-cog-${side}`,[side*.367,.857,.016],.255);
      sphere(`clock-large-purple-curled-shoe-${side}`,'dark',[side*.509,.567,.097],[.364,.173,.323],1,'#745591');
      sculptedPlate(`clock-purple-long-rear-cape-${side}`,'dark',[[side*-.046,.13],[side*.437,.024],[side*.796,-.655],[side*.54,-.559],[side*-.065,-.151]],[side*.139,2.412,-.225],.042,violet);
      sweep('clock-turned-toe-' + side,'dark',[[side*.601,.537,.093,.139],[side*.817,.562,.186,.155],
        [side*.907,.802,.241,.029]],'#745591',7);
      for (let i=0; i<4; i++) {
        const x=.651+i*.127, y=2.398-i*.09;
        sculptedPlate('clock-cape-feather-' + side + '-' + i,'dark',
          [[0,.143],[side*.155,.164],[side*.406,-.416],[side*.169,-.31]],
          [side*x,y,-.276-i*.031],.032,i%2?blue:violet);
      }
      sweep('clock-swept-purple-cape-' + side,'dark',[[side*.491,2.293,-.19,.079],
        [side*.817,2.501,-.18,.087],[side*1.178,2.166,-.226,.074],
        [side*1.462,1.692,-.244,.018]],violet,7);
      sweep('clock-raised-cape-tip-' + side,'dark',[[side*.539,2.316,-.159,.111],
        [side*.631,2.628,-.118,.086],[side*.613,2.842,-.109,.031]],violet,7);
      band('clock-glove-' + side + '-cuff','body',wrist,new THREE.Vector3(0,1,0),.166,.026,white,10);
      rod('clock-gold-ankle-' + side,'accent',[side*.367,.847,.015],[side*.428,.657,.05],.156,.136,gold);
      sphere(`clock-hat-black-dot-${side}`,'dark',[side*.078,2.787,.222],[.024,.031,.011],0,'#201221');
    }
    rod('sword-clock-blue-time-roulette-staff','dark',[-1.199,.926,.392],[-.753,2.581,.392],.037,.037,blue);
    part('sword-clock-gold-roulette-dial',new THREE.CylinderGeometry(.189,.189,.07,24),'accent',[-.756,2.507,.412],undefined,[Math.PI/2,0,0],gold);
    part('sword-clock-blue-roulette-face',new THREE.CircleGeometry(.147,24),'dark',[-.756,2.507,.458],undefined,undefined,blue);
    sphere('sword-clock-red-roulette-hub','body',[-.756,2.507,.481],[.045,.045,.02],0,red);

    for (let i=0;i<4;i++) {
      const a = i * Math.PI / 2;
      box('sword-clock-dial-mark-' + i, 'accent', [-.756+.107*Math.cos(a),2.507+.107*Math.sin(a),.472],
        [.046,.032,.011],[0,0,a],gold);
    }
    rod('sword-clock-dial-pointer','body',[-.882,2.459,.475],[-.621,2.558,.475],.021,.012,red);
    cone('sword-clock-gold-tip','accent',[-1.219,.878,.391],[.048,.166,.049],[Math.PI,0,-.23],gold);
    return true;
  }

  if (profile.id === 'summoned-skull') {
    buildSkull(build);
    return true;
  }

  // The original and alternate illustrations agree on three long armored
  // heads. They do not support three spherical heads on featureless poles.
  if (profile.id === 'blue-eyes-ultimate') {
    const silver='#92bcdc', seam='#25486e', ivory='#edf4f3';
    drakeBody(profile,build);
    drakeWings(profile,build);
    for(let head=0;head<3;head++) {
      // All three jaws share the animator's horizontal axis. Splay each
      // muzzle in yaw, keeping its hinge at the same height and depth.
      const side=head-1, x=side*1.119;
      const yaw=-.39+side*.056;
      const {point:pos,shell}=cranialFrame(x,2.914,.56,yaw,.084+side*.146,1.128);
      const jaw=cranialFrame(x,2.914,.56,yaw,.176,1.128);
      build.emitter?.(pos(0,2.797,1.198));
      const neck=[[x*.267,2.012,-.16,.268],[x*.65+.098,2.364,-.223,.235],
        [x+.125,2.881,.071,.207],[x-.071,3.05,.398,.203]];
      sweep('ultimate-continuous-armored-neck-' + head,'body',neck,silver,10,15);
      const arc=new THREE.CatmullRomCurve3(neck.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
      for (let i=0;i<5;i++) {
        const t=.085+i*.171;
        band('ultimate-neck-segment-' + head + '-' + i,'body',arc.getPoint(t).toArray(),
          arc.getTangent(t),.244-.012*i,.029,i%2?seam:'#6283a1',10);
      }
      shell('dragon-head-' + head,'body',[[.128,3.08,.229,.19],[.394,3.155,.26,.192],
        [.684,3.121,.202,.137],[1.084,3.045,.112,.079],[1.23,2.964,.053,.043]],'#76a8cc');
      jaw.shell('jaw-' + head,'body',[[.37,2.91,.135,.077],[.63,2.801,.164,.083],
        [.928,2.678,.114,.066],[1.123,2.72,.066,.053]],'#648aad');
      jaw.shell('jaw-ultimate-lining-' + head,'dark',[[.435,2.931,.121,.061],[.654,2.87,.149,.062],
        [.961,2.759,.095,.048],[1.089,2.777,.047,.021]],'#ae293d');
      sweep('ultimate-nasal-blade-' + head,'body',[[...pos(0,2.959,1.228),.042],
        [...pos(0,3.226,.712),.095],[...pos(0,3.373,.218),.115],
        [...pos(0,3.498,-.297),.068],[...pos(0,3.618,-.723),.006]],silver,10);
      for (const s of [-1,1]) {
        const id=head+'-'+s;
        sweep('ultimate-swept-cheek-' + id,'body',[[...pos(s*.146,3.011,.854),.02],
          [...pos(s*.213,3.031,.454),.067],[...pos(s*.312,3.017,.133),.097],
          [...pos(s*.366,3.087,-.359),.008]],'#5482ad');
        sweep('ultimate-dark-cheek-channel-' + id,'dark',[[...pos(s*.134,3.055,.928),.007],
          [...pos(s*.246,3.069,.526),.023],[...pos(s*.353,3.112,-.104),.009]],'#182942');
        sweep('ultimate-etched-forehead-' + id,'body',[[...pos(s*.036,3.051,1.143),.007],
          [...pos(s*.093,3.251,.702),.018],[...pos(s*.185,3.298,.287),.034],
          [...pos(s*.241,3.405,-.18),.007]],'#33597b');
        sweep('jaw-ultimate-external-ridge-' + id,'body',[[...jaw.point(s*.1,2.718,1.018),.009],
          [...jaw.point(s*.172,2.786,.667),.035],[...jaw.point(s*.154,2.919,.364),.042]],ivory);
        sphere('ultimate-socket-' + id,'dark',pos(s*.218,3.152,.607),[.087,.063,.115],1,'#13223c');
        sphere('ultimate-eye-' + id,'eye',pos(s*.24,3.152,.648),[.064,.043,.095],1,profile.eye);
        sphere('ultimate-pupil-' + id,'dark',pos(s*.281,3.151,.683),[.024,.028,.019],0,'#142951');
        sweep('ultimate-eye-swept-brow-' + id,'body',[[...pos(s*.123,3.108,.947),.026],
          [...pos(s*.219,3.212,.619),.052],[...pos(s*.292,3.194,.193),.024]],ivory);
        const span=head===1||s!==(head-1)?.338:.618;
        sweep('ultimate-long-swept-head-fin-' + id,'body',[[...pos(s*.158,3.047,.566),.061],
          [...pos(s*.279,3.142,.024),.111],[...pos(s*span,3.315,-.414),.013]],silver);
        sweep('ultimate-long-rear-crown-' + id,'body',[[...pos(s*.093,3.241,.363),.064],
          [...pos(s*.139,3.367,-.057),.046],[...pos(s*.272,3.485,-.577),.008]],'#7ca0bb');
        sweep('ultimate-facial-inlay-' + id,'dark',[[...pos(s*.027,3.099,1.109),.007],
          [...pos(s*.059,3.212,.826),.017],[...pos(s*.044,3.251,.73),.009],
          [...pos(s*.125,3.341,.401),.009]],'#2a3b54',6);
        for (let i=0; i<6; i++) {
          cone('ultimate-upper-fang-' + id + '-' + i,'body',pos(s*(.161-.014*i),2.987-.007*i,.573+i*.101),
            [.025,.106,.029],[Math.PI,0,0],ivory);
          cone('jaw-ultimate-fang-' + id + '-' + i,'body',jaw.point(s*(.135-.011*i),2.913-.023*i,.583+i*.087),
            [.021,.093,.026],undefined,ivory);
        }
      }
    }

    return true;
  }

  // Stardust's pale plated chest, violet shoulder jewels, swept crest and
  // many long narrow wing vanes are present in both card illustrations.
  if (profile.id === 'stardust-dragon') {
    const silver='#a5c5ce',pale='#e2eef1',violet='#523a82';
    sphere('stardust-tapered-armored-breast','body',[0,1.78,0],[.39,.67,.31],2,silver);
    sphere('stardust-narrow-pelvic-core','body',[0,1.15,-.02],[.32,.33,.28],2,silver);
    for(let row=0;row<5;row++)sculptedPlate(`stardust-chevron-belly-armor-${row}`,'body',[[-.22,.11],[-.19,-.02],[0,-.12],[.19,-.02],[.22,.11],[0,.04]],[0,1.22+row*.18,.266],.044,row%2?pale:silver);
    sweep('stardust-long-bent-armored-neck','body',[[0,2.05,-.06,.228],[.174,2.43,-.14,.187],
      [.224,2.809,-.055,.166],[0,3.045,.14,.164]],silver,10,14);
    part('stardust-narrow-long-dragon-skull',skullLoft([[.065,3.08,.178,.19],[.25,3.163,.211,.17],[.47,3.127,.18,.12],[.76,2.929,.112,.071],[1.086,2.749,.038,.03]]),'body',[0,0,0],undefined,undefined,pale);
    part('jaw-stardust-slender-lower-mandible',skullLoft([[.2,2.962,.108,.071],[.55,2.906,.12,.065],[1.017,2.701,.04,.031]]),'body',[0,0,0],undefined,undefined,silver);
    sculptedPlate('stardust-long-central-swept-crest','body',[[-.055,0],[-.09,.48],[.035,.95],[.09,.62],[.04,.04]],[0,3.19,-.07],.08,pale,[0,Math.PI/2,0]);
    for(const side of [-1,1]) {
      sweep('stardust-nasal-engraving-' + side,'dark',[[side*.051,2.804,1.039,.006],
        [side*.098,3.02,.717,.021],[side*.133,3.197,.455,.027],
        [side*.083,3.306,.215,.012]],'#376078',7);
      sweep('stardust-plated-forearm-' + side,'body',[[side*.683,1.945,.214,.093],
        [side*.788,1.777,.432,.136],[side*.855,1.623,.552,.044]],silver);
      sweep('stardust-violet-pauldron-spur-' + side,'body',[[side*.302,2.297,.194,.053],
        [side*.491,2.516,.14,.087],[side*.619,2.775,.076,.008]],violet);
      sweep('stardust-breast-engraving-' + side,'dark',[[0,1.853,.31,.017],
        [side*.217,1.966,.29,.028],[side*.336,2.163,.208,.009]],'#437184',7);
      for(let i=0;i<3;i++) {
        const y=1.179+i*.189;
        sweep('stardust-belly-seam-' + side + '-' + i,'dark',[[0,y,.307,.009],
          [side*.187,y+.085,.304,.011],[side*.269,y+.146,.202,.005]],'#598398',6);
      }
      sphere(`stardust-recessed-blue-eye-${side}`,'eye',[side*.19,3.158,.422],[.043,.032,.084],1,'#2869a4');
      sculptedPlate(`stardust-long-swept-cheek-fin-${side}`,'body',[[0,.1],[side*.22,.3],[side*.39,.56],[side*.26,.04],[side*.03,-.11]],[side*.125,3.09,-.055],.06,pale,[0,side*.23,0]);
      sculptedPlate(`stardust-long-crown-blade-${side}`,'body',[[0,0],[side*.07,.65],[side*.16,.82],[side*.14,.18]],[side*.12,3.276,-.035],.055,pale);
      sphere(`stardust-violet-shoulder-jewel-rim-${side}`,'body',[side*.42,2.336,.16],[.237,.239,.116],2,pale);
      sphere(`stardust-violet-shoulder-jewel-${side}`,'dark',[side*.425,2.338,.259],[.15,.164,.042],2,violet);
      rod(`foreleg-${side}-stardust-slender-upper-arm`,'body',[side*.36,2.28,.02],[side*.74,1.93,.22],.094,.076,silver);
      rod(`foreleg-${side}-stardust-bent-forearm`,'body',[side*.74,1.93,.22],[side*.81,1.58,.57],.085,.063,pale);
      sphere('stardust-hand-' + side,'body',[side*.807,1.591,.543],[.184,.163,.174],1,silver);
      for (let i=0;i<3;i++) {
        const x=.821+(i-1)*.112;
        sweep('stardust-front-long-claw-' + side + '-' + i,'body',[[side*x,1.591,.584,.053],
          [side*(x+.08),1.451,.856,.066],[side*(x-.11),1.311,1.036,.01]],pale);
      }
      const lift=side===-1?.46:0;
      sphere(`stardust-armored-haunch-${side}`,'body',[side*.32,1.02+lift*.45,-.035],[.23,.35,.29],2,silver);
      rod(`stardust-bent-shin-${side}`,'body',[side*.34,.88+lift*.65,.03],[side*.52,.37+lift,.23],.13,.085,pale);
      sphere(`stardust-pointed-foot-${side}`,'body',[side*.52,.23+lift,.4],[.19,.13,.3],1,pale);
      for(let claw=0;claw<3;claw++)rod(`stardust-foot-claw-${side}-${claw}`,'body',[side*.52+(claw-1)*.11,.24+lift,.55],[side*.54+(claw-1)*.12,.13+lift,.84],.04,.003,pale);
      const wing = 'wing-' + side + '-stardust';
      const shoulder=[side*.31,2.264,-.163], hinge=[side*1.333,3.691,-.234];
      sweep(wing + '-long-upper-spar','body',[[...shoulder,.104],[side*.815,3.133,-.228,.086],[...hinge,.066]],pale);
      sweep(wing + '-upper-outer-tip','body',[[...hinge,.076],[side*1.935,3.03,-.197,.074],
        [side*2.066,2.392,-.16,.046],[side*1.942,1.992,-.056,.024]],pale);
      sphere(wing + '-elbow-shell','body',hinge,[.156,.146,.126],1,pale);
      const inner = '#698a9c', blue = '#3b9abb';
      for (let vane=0; vane<9; vane++) {
        const t=vane/8, x=side*(.765+.176*vane), y=1.871+.73*Math.cos(t*Math.PI);
        // All nine ridges use the feather's actual endpoints and local plane.
        // Swept lower tips fold back towards the body as seen in the card.
        const root=[side*(1.245+.31*t),3.622-.217*t,-.337+.016*vane];
        const end=[x,y,root[2]+.147], length=Math.hypot(x-root[0],y-root[1]);
        const angle=Math.atan2(x-root[0],root[1]-y);
        const w=.116+.043*t;
        sculptedPlate(wing + '-long-layered-silver-vane-' + vane,'body',
          [[-.055,0],[.053,0],[w,-length*.36],[.081,-length*.717],[0,-length],[-w,-length*.491]],
          root,.041,vane%2?pale:silver,[0,0,angle]);
        rod(wing + '-raised-vane-ridge-' + vane,'dark',[root[0],root[1],root[2]+.039],
          [end[0],end[1],root[2]+.041],.017,.006,inner);
      }
      const boss=[side*1.899,2.103,.021];
      sphere(wing + '-wrist-armor','body',boss,[.222,.377,.144],2,silver);
      sphere(wing + '-wrist-inlay','dark',[boss[0],boss[1],.161],[.098,.266,.042],1,blue);
      for (let i=0; i<5; i++) {
        const y=1.945+.073*i;
        rod(wing + '-wrist-slit-' + i,'dark',[side*1.837,y-.021,.197],[side*1.974,y+.021,.197],.012,.012,inner);
      }
      for (let i=0; i<5; i++) {
        const w=1.883+.071*i, tip=.263+.209*i;
        const z=.041-.046*i, r=1.29+.074*i;
        const blade=[[side*w,2.104,z,.065],[side*(w-.167),1.341,z,.164],
          [side*r,.991-.109*i,z,.112],[side*tip,.301-.047*i,z,.014]];
        sweep(wing + '-lower-swept-plume-' + i,'body',blade,i%2?pale:silver);
        sweep(wing + '-lower-inlay-' + i,'dark',blade.map(([x,y,d,r])=>[x,y,d+r,.011]),inner,5);
      }
      for (let i=0;i<3;i++) {
        const h=2.927+.206*i;
        sweep(wing + '-blade-' + i,'body',[[side*(.705+.139*i),h,-.176,.063],
          [side*(.655+.149*i),h+.211,-.162,.091],[side*(.413+.153*i),h+.281,-.142,.009]],silver);
      }
      sweep('stardust-upper-eye-ridge-' + side,'dark',[[side*.079,3.629,.012,.021],
        [side*.151,3.379,.161,.037],[side*.188,3.188,.478,.011]],blue);
      sweep('stardust-brow-flange-' + side,'body',[[side*.111,3.33,.046,.081],
        [side*.225,3.219,.269,.064],[side*.163,3.134,.592,.01]],silver);
      sweep('stardust-cranial-keel-' + side,'body',[[side*.035,3.27,.18,.037],
        [side*.085,3.693,.131,.049],[side*.258,4.152,-.031,.007]],pale);
      sphere('stardust-shoulder-reflection-' + side,'eye',[side*.391,2.391,.301],[.039,.028,.012],0,'#cbc5f8');
      band('stardust-shoulder-lining-' + side,'dark',[side*.425,2.339,.248],new THREE.Vector3(0,0,1),.168,.018,inner);
      sculptedPlate(`stardust-thigh-swept-armor-fin-${side}`,'body',[[0,.2],[side*.19,.14],[side*.29,-.22],[side*.06,-.38],[side*-.06,-.04]],[side*.27,1.1+lift*.45,.15],.04,pale);
    }
    const tail=[[0,1.06,-.22],[.5,.9,-.55],[.95,1.25,-.6],[1.2,1.8,-.4],[1.32,2.15,-.3]];
    for(let i=1;i<tail.length;i++)rod(`stardust-tapered-tail-${i}`,'body',tail[i-1],tail[i],.14/i,.09/i,silver);
    return true;
  }

  if (profile.anatomy === 'armored-blue-dragon' || profile.anatomy === 'spiked-black-dragon') {
    return armoredDrake(profile);
  }

  if (profile.anatomy === 'armored-dark-magician') {
    buildMage(build);
    return true;
  }
  if (profile.anatomy === 'dark-magician-girl') {
    const skin = profile.skin;
    const rose = '#ed79ad';
    const ink = '#401d37';
    // The arc is a volume behind the raised hand. Its markings are separate
    // reliefs, so the spell remains visible from behind during a turn.
    const seal = '#ffda89';
    const centre = [0, 2.79, -.57];
    const radius = 1.04;
    for (const offset of [-.112, .112]) {
      part('casting-circle-' + offset, new THREE.TorusGeometry(radius + offset, .024, 5, 80),
        'glow', centre, undefined, undefined, seal);
    }
    for (let i = 0; i < 36; i++) {
      const theta = i * Math.PI / 18;
      const glyph = (key, dx, dy, w, h, angle) => {
        const r = radius + dy, x = dx * Math.cos(theta) - r * Math.sin(theta);
        const y = dx * Math.sin(theta) + r * Math.cos(theta);
        box('casting-inscription-' + i + '-' + key, 'eye', [x, centre[1] + y, centre[2]],
          [w, h, .027], [0, 0, theta + angle], seal);
      };
      glyph('bar', -.031, 0, .031, .151, i % 2 ? .25 : -.25);
      glyph('foot', -.048, i%3 ? -.061 : .061, .082, .026, i%2 ? -.33 : .33);
      glyph('cap', 0, i % 3 ? .042 : -.042, .124, .03, 0);
      glyph('hook', .048, 0, .018, i % 5 ? .081 : .12, i % 2 ? -.72 : 0);
    }
    rod('mage-neck','body',[0,2.434,.011],[0,2.771,.08],.153,.126,skin);
    sphere('mage-torso', 'body', [0, 2.13, 0], [0.39, 0.5, 0.27]);
    const face=new THREE.SphereGeometry(1,16,12);
    {
      const a=face.attributes.position;
      for(let i=0;i<a.count;i++) {
        const y=a.getY(i), depth=a.getZ(i);
        if(y<0) a.setX(i,a.getX(i)*(1+y*.27));
        if(y<0 && depth>0) a.setZ(i,depth*(1-.37*y));
      }
      face.computeVertexNormals();
      const n=face.attributes.normal;for(let row=0;row<=12;row++) {
        const first=row*17,last=first+16,v=new THREE.Vector3().fromBufferAttribute(n,first).add(new THREE.Vector3().fromBufferAttribute(n,last)).normalize();
        n.setXYZ(first,v.x,v.y,v.z);n.setXYZ(last,v.x,v.y,v.z);
      }
    }
    part('mage-face',face,'body',[0,2.911,.07],[.252,.293,.229],undefined,skin);
    sphere('mage-nose', 'body', [0,2.857,.291], [.016,.042,.023],0,skin);
    const lip = '#934c53';
    sweep('mage-mouth','dark',[[-.047,2.78,.273,.004],[0,2.779,.295,.007],
      [.048,2.798,.274,.004]],lip,6);
    for (const side of [-1, 1]) {
      const iris = side*.103-.015;
      sphere('mage-sclera-' + side,'eye',[side*.106,2.946,.259],[.086,.084,.039],1,'#fffae9');
      sphere('eye-' + side,'eye',[iris,2.947,.289],[.059,.076,.023]);
      sphere('eye-pupil-' + side,'dark',[iris,2.958,.307],[.035,.054,.012],0,'#182633');
      sphere('mage-catchlight-' + side,'eye',[iris+.016,2.986,.322],
        [.021,.022,.008],0,'#f9ffff');
      sweep('mage-curved-upper-eyelid-' + side,'dark',[[side*.024,2.97,.298,.006],
        [side*.091,3.021,.315,.014],[side*.166,3.009,.284,.013],
        [side*.203,3.025,.254,.003]],ink,7);
      sweep('mage-fine-lower-lid-' + side,'dark',[[side*.061,2.89,.293,.003],
        [side*.121,2.87,.29,.007],[side*.173,2.916,.271,.003]],ink,6);
      sphere(`mage-ear-${side}`, 'body', [side * 0.222, 2.92, 0.085], [0.044, 0.074, 0.05], 0, skin);
      sphere(`pauldron-${side}`, 'body', [side * 0.49, 2.43, 0], [0.23, 0.2, 0.25]);
      compactRing(`pauldron-trim-${side}`, 'accent', [side * 0.5, 2.43, 0.12], 0.17, [0, 0, 0]);
      const casts = side === 1;
      const elbow = casts ? [.592,1.949,.244] : [-.59,1.927,.19];
      const hand = casts ? [-.193,1.736,.671] : [-.755,1.593,.449];
      const shaft = new THREE.Vector3(...hand).sub(new THREE.Vector3(...elbow));
      const cuff = new THREE.Vector3(...elbow).addScaledVector(shaft,.814).toArray();
      const forearm = 'mage-glove-' + side;
      rod('mage-arm-' + side,'body',[side*.43,2.41,0],elbow,.138,.119,skin);
      sphere(forearm + '-elbow','body',elbow,[.149,.151,.142],1,profile.body);
      rod(forearm,'body',elbow,cuff,.158,.122);
      const wrist=new THREE.Vector3(...elbow).addScaledVector(shaft,.926).toArray();
      rod(forearm + '-wrist','body',cuff,wrist,.106,.08,skin);
      band('mage-glove-band-' + side,'accent',elbow,shaft,.148,.024,profile.accent);
      band(forearm + '-spiral-trim','accent',cuff,shaft,.116,.021,profile.accent);
      sphere('mage-hand-' + side,'body',hand,[.121,.143,.118],1,skin);
      const [x,y,z]=hand;
      for (let i=0; i<4; i++) {
        const dx=(i-1.5)*.056;
        const points = [[x+dx,y+.053,z+.084,.038],[x+dx,y-.023,z+.144,.036],[x+dx,y-.135,z+.091,.027]];
        sweep('mage-hand-' + side + '-sculpted-finger-' + i,'body',points,skin,6);
      }
      sweep('mage-hand-' + side + '-thumb','body',[[x-.079,y,z,.044],[x-.147,y+.054,z+.077,.041],
        [x-.158,y+.14,z+.069,.024]],skin,6);
      rod('mage-thigh-' + side,'body',[side*.154,1.428,.023],[side*.21,.9,.01],.153,.114,skin);
      rod('mage-shin-' + side,'body',[side*.21,.9,.01],[side*.25,.26,.12],.11,.1,skin);
      sphere('mage-pointed-boot-' + side,'body',[side*.25,.22,.31],[.16,.17,.34]);
      compactRing('mage-boot-band-' + side,'accent',[side*.25,.54,.08],.12);
      ribbon(`hair-long-lock-${side}`, 'dark', [[side * 0.23, 3.1, 0.09], [side * 0.31, 2.78, 0.03], [side * 0.48, 2.49, -0.16], [side * 0.71, 2.36, -0.51]], 0.095, profile.hair);
      ribbon(`hair-front-lock-${side}`, 'dark', [[side * 0.11, 3.17, 0.21], [side * 0.21, 2.89, 0.2], [side * 0.25, 2.57, 0.13]], 0.057, profile.hair);
    }
    cone('layered-robe','body',[0,1.42,0],[.54,.65,.4]);
    compactRing('robe-hem','accent',[0,1.15,0],.47,undefined,undefined,[1,1,.72]);
    compactRing('mage-waist-band', 'accent', [0, 1.76, 0], 0.34, undefined, undefined, [1, 1, 0.72]);
    sphere('mage-neckline-jewel','eye',[0,2.375,.312],[.078,.083,.026],1,'#902148');
    band('mage-neckline-bezel','accent',[0,2.375,.328],new THREE.Vector3(0,0,1),.093,.014,'#ffc16e');
    for (let i=0;i<5;i++) {
      const a=i*Math.PI*.4, b=a+Math.PI*.8;
      rod('mage-neckline-star-' + i,'accent',[.084*Math.sin(a),2.375+.084*Math.cos(a),.34],
        [.084*Math.sin(b),2.375+.084*Math.cos(b),.34],.005,.005,'#ffcc7b');
    }
    band('mage-choker','body',[0,2.584,.049],new THREE.Vector3(0,1,0),.145,.044,'#0e6190');
    sphere('mage-choker-stone','eye',[0,2.579,.227],[.047,.063,.029],1,'#d32144');
    band('mage-choker-setting','accent',[0,2.579,.225],new THREE.Vector3(0,0,1),.062,.017,'#dbad4e');
    sphere('mage-choker-shine','eye',[-.021,2.603,.257],[.012,.013,.008],0,'#ffe9ec');
    compactRing('mage-belt-star-ring', 'accent', [0, 1.72, 0.27], 0.13, [0, 0, 0]);
    for (let i = 0; i < 5; i += 1) {
      const a = i * Math.PI * 0.4;
      const b = a + Math.PI * 0.8;
      rod(`mage-belt-star-${i}`, 'accent', [Math.sin(a) * 0.1, 1.72 + Math.cos(a) * 0.1, 0.29], [Math.sin(b) * 0.1, 1.72 + Math.cos(b) * 0.1, 0.29], 0.008, 0.008, profile.staffColor);
    }
    sphere('hair-crown', 'dark', [0, 3.11, -0.04], [0.26, 0.18, 0.24], 1, profile.hair);
    const hat = [[0,3.116,0,.323],[.131,3.389,-.043,.349],[.529,3.543,-.163,.29],[.911,3.828,-.297,.166],[1.093,4.193,-.317,.01]];
    sweep('pointed-hat','body',hat,profile.body,18,29);
    const path=new THREE.CatmullRomCurve3(hat.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
    for (let i=0; i<4; i++) {
      const t=.021+i*.218, u=4*t, j=Math.floor(u);
      const r=THREE.MathUtils.lerp(hat[j][3],hat[j+1][3],u-j);
      band(i ? 'hat-gilding-' + (i-1) : 'hat-brim','accent',path.getPoint(t).toArray(),
        path.getTangent(t),r,.028,profile.accent,24);
    }
    sculptedPlate('hat-folded-triangular-brim','body',[[-.448,.114],[-.325,-.234],[-.039,.059],[.019,-.027],[.26,.221],[.087,.242]],
      [0,3.086,.251],.088,profile.body);
    sweep('hat-pink-brow-edge','accent',[[-.307,2.887,.306,.027],[-.047,3.123,.314,.023],
      [.018,3.067,.322,.018],[.251,3.295,.282,.038]],profile.accent);
    sweep('hat-high-swept-rim','accent',[[-.422,3.24,.317,.019],[-.207,3.362,.247,.028],
      [.059,3.359,.209,.029],[.251,3.295,.282,.02]],rose);
    for(let i=0;i<4;i++) {
      const n=i*.046;
      sweep('hair-sculpted-sweeping-bang-' + i,'body',[[.114+n,3.173,.234,.046],
        [-.072+n,3.097,.302,.033],[-.124+n,3.017,.321,.019],[-.166+n,2.918+.025*i,.331,.004]],
        i%2?'#f4d276':'#d19734');
    }
    sweep('hair-single-long-golden-tress','body',[[.21,3.162,.24,.046],[.219,2.923,.294,.033],
      [.253,2.689,.294,.021],[.214,2.482,.29,.004]],'#ffda73');
    sphere('hat-ear-disk','accent',[.271,3.199,.253],[.133,.159,.076],1,profile.accent);
    const twist=[];
    for (let i=0; i<=22; i++) {
      const a=i*.547,r=.008+i*.0053;
      twist.push([.271+Math.cos(a)*r,3.199+Math.sin(a)*r,.332]);
    }
    ribbon('hat-ear-spiral','accent',twist,.016,'#ef91ce');
    for(let i=0;i<5;i++) {
      sweep('hair-flowing-back-lock-' + i,'dark',[[.057,3.146,-.126,.098],[.282,2.838-.041*i,-.083,.128],
        [.741,2.696-.067*i,-.171,.086],[1.302-.093*i,2.712-.059*i,-.335,.011]],i%2?'#e7ac3d':profile.hair);
    }
    sweep('hair-left-rolled-lock','body',[[-.19,3.001,.233,.038],
      [-.244,2.85,.257,.051],[-.23,2.674,.26,.045],[-.125,2.591,.265,.006]],'#d19d44');
    sweep('hair-left-gold-lining','body',[[-.21,2.965,.269,.009],
      [-.243,2.804,.308,.015],[-.204,2.68,.291,.009],[-.13,2.594,.265,.003]],'#ffe187',6);
    sweep('hat-downturned-brim','accent',[[-.446,3.211,.301,.012],
      [-.392,3.038,.311,.018],[-.327,2.853,.316,.016],[-.146,3.025,.324,.005]],rose,6);
    sweep('mage-collar-rolled-fold','body',[[.337,2.397,.224,.01],
      [.528,2.473,.191,.046],[.756,2.511,.119,.054],[.975,2.478,.041,.004]],'#1788bf',7);
    sweep('mage-collar','accent',[[-.255,2.558,.051,.041],[0,2.429,.267,.032],[.255,2.558,.051,.041]],profile.accent);
    rod('staff','body',[.411,.902,.612],[-.696,2.427,.723],.042,.057,profile.staffColor);
    const spiral=[];
    for(let i=0;i<=28;i++) {
      const a=i*.3927,r=.023+i*.0079;
      spiral.push([-.747+Math.cos(a)*r,2.491+Math.sin(a)*r,.73]);
    }
    sphere('staff-crown','body',[-.747,2.491,.694],[.248,.237,.064],1,'#8e6734');
    ribbon('staff-gold-spiral','accent',spiral,.052,profile.staffColor);
    sphere('staff-crystal','eye',[-.745,2.492,.783],[.034,.038,.019],0,'#fff3c3');
    for(const side of [-1,1]) {
      sphere('mage-sculpted-cheek-' + side,'body',[side*.131,2.82,.196],[.061,.048,.042],1,skin);
      rod('mage-lower-lip-' + side,'body',[side*.025,2.763,.282],[side*.008,2.762,.291],.005,.006,'#cf968c');
      sweep('mage-high-folded-mantle-' + side,'body',[[side*.043,2.359,.281,.036],
        [side*.236,2.449,.214,.083],[side*.487,2.565,.093,.119],
        [side*.599,2.702,-.024,.018]],'#187eb3');
      sweep('mage-mantle-piping-' + side,'accent',[[side*.071,2.375,.301,.014],
        [side*.28,2.418,.271,.023],[side*.531,2.52,.213,.027],[side*.606,2.694,-.012,.009]],rose);
      sweep('mage-expressive-eyebrow-' + side,'dark',[[side*.036,3.042,.287,.005],
        [side*.103,3.074,.271,.009],[side*.171,3.073,.228,.003]],'#894b36',6);
      ribbon(`hair-swept-gold-outer-lock-${side}`,'dark',[[side*.17,3.15,.11],[side*.33,2.91,.075],[side*.62,2.748,-.18],[side*.91,2.75,-.39]],.047,profile.hair);
      ribbon(`hair-narrow-gold-face-strand-${side}`,'dark',[[side*.151,3.17,.238],[side*.214,2.99,.268],[side*.238,2.684,.189]],.027,'#f3d079');
      sculptedPlate(`mage-pink-folded-neckline-${side}`,'accent',[[side*-.015,.085],[side*.32,.23],[side*.25,.05],[side*.018,-.02]],[0,2.322,.237],.03,profile.accent);
    }
    return true;
  }
  if (profile.anatomy === 'sparkman') {
    const silver = '#9bc9b9', gold = '#e8c75a', gem = '#eca22a', navy = '#242e59', light = '#b3fff4';
    // A compressed airborne stance: the higher knee and opposite open palm
    // are brought forward. The armour plates overlap across the bent waist.
    sweep('sparkman-chest-mantle','body',[[-.279,2.406,.331,.047],
      [.132,2.183,.367,.069],[.412,2.483,.307,.038]],'#e5edcc',10);
    sphere('sparkman-torso','body',[.069,2.064,-.072],[.488,.663,.333],2,navy);
    sphere('sparkman-pelvis','body',[-.147,1.51,-.119],[.386,.304,.318],2,navy);
    sculptedPlate('sparkman-chest-chevron','accent',[[0,-.416],[-.466,.245],[-.344,.344],[0,.151],[.451,.327],[.541,.163]],
      [.067,2.245,.219],.081,silver,[0,-.136,.102]);
    for (const s of [-1,1]) {
      sweep(s < 0 ? 'sparkman-chest-gold-line' : 'sparkman-chest-gold-line-2','accent',
        [[.112+s*.457,2.483,.283,.032],[.11+s*.36,2.236,.34,.044],[.099,1.868,.344,.018]],gold);
    }
    for (let i=0; i<3; i++) {
      const x = .094+i*.104, y=1.517+i*.18;
      sweep('sparkman-waist-plate-' + i,'accent',[[-.374,y-.128,.069,.068],[-.141,y-.061,.249,.081],[x,y,.308,.066]],silver);
      sphere('sparkman-waist-gem-' + i,'accent',[x,y,.352],[.069,.069,.04],1,gem);
      band('sparkman-waist-socket-' + i,'accent',[x,y,.352],new THREE.Vector3(0,0,1),.085,.021,gold);
    }
    sphere('sparkman-neck','body',[.134,2.691,.036],[.198,.221,.185],1,navy);
    sphere('sparkman-helmet','accent',[.143,2.953,.277],[.271,.381,.271],2,silver);
    sculptedPlate('sparkman-faceplate-point','accent',[[-.227,.104],[0,.357],[.232,.133],[.147,-.124],[0,-.385],[-.177,-.183]],
      [.125,2.957,.481],.081,silver,[0,0,-.093]);
    sculptedPlate('sparkman-visor','dark',[[-.208,.089],[0,.018],[.206,.092],[.098,-.104],[0,-.174],[-.122,-.114]],
      [.112,2.899,.533],.043,navy);
    sphere('sparkman-visor-light','eye',[.117,2.877,.563],[.111,.021,.01],1,light);
    for (const s of [-1,1]) {
      const raised = s < 0, hand = 'hand-' + s, shoulder = raised ? [-.47,2.572,-.052] : [.677,2.418,-.014];
      const elbow = raised ? [-.926,2.429,.261] : [.856,1.921,.242];
      const wrist = raised ? [-1.029,2.601,.684] : [1.014,1.693,.731];
      const palm = raised ? [-1.091,2.509,.849] : [1.093,1.516,.903];
      const at = (u,v,z) => [palm[0]+s*u,palm[1]+v,palm[2]+z];
      sweep('sparkman-antenna-' + s,'accent',[[.124+s*.19,3.044,.273,.059],
        [.122+s*.237,3.351,.184,.041],[.135+s*.305,3.839,.051,.009]],gold);
      sweep('sparkman-helmet-edge-' + s,'accent',[[.123+s*.236,3.19,.362,.039],[.123+s*.188,2.917,.512,.031],
        [.111,2.652,.548,.014]],gold);
      sweep('sparkman-visor-slit-'+s,'eye',[[.116+s*.022,2.852,.574,.009],
        [.108+s*.123,2.902,.583,.021],[.113+s*.182,2.967,.566,.006]],light);
      sweep('sparkman-crown-ridge-'+s,'accent',[[.115+s*.206,3.121,.504,.022],
        [.132+s*.097,3.336,.358,.055],[.141+s*.023,3.601,.232,.008]],gold);
      sphere('sparkman-shoulder-' + s,'accent',shoulder,[.36,.396,.361],2,silver);
      const [a,b] = shoulder;
      sweep('sparkman-shoulder-ridge-'+s,'accent',[[a+s*.297,b-.125,.168,.018],
        [a+s*.291,b+.144,.222,.032],[a+s*.164,b+.303,.216,.039],
        [a+s*.093,b+.479,.117,.009]],gold);
      compactRing('sparkman-shoulder-rim-' + s,'accent',[a,b+.051,.261],.215,[0,0,0],gold);
      sphere('sparkman-shoulder-gem-' + s,'accent',[a,b+.079,.314],[.142,.126,.077],1,gem);
      sphere('sparkman-shoulder-flare-' + s,'eye',[a-.052,b+.112,.385],[.041,.027,.013],0,'#fffbbf');
      rod('upper-arm-' + s,'body',shoulder,elbow,.185,.151,navy);
      sphere('gauntlet-' + s + '-elbow','body',elbow,[.171,.19,.163],1,navy);
      rod('gauntlet-' + s,'accent',elbow,wrist,.212,.161,silver);
      const axis = new THREE.Vector3(...wrist).sub(new THREE.Vector3(...elbow));
      band('gauntlet-' + s + '-gold-band','accent',wrist,axis,.174,.046,gold);
      band('gauntlet-' + s + '-elbow-band','accent',elbow,axis,.213,.031,gold);
      sphere(hand,'body',palm,[.19,.21,.121],2,navy);
      sphere(hand + '-palm-energy','eye',at(0,0,.119),[.119,.132,.082],1,'#ffffff');
      sphere(hand+'-palm-falloff','glow',at(0,0,.139),[.288,.273,.174],1,'#3bceec');
      for(let ray=0;ray<5;ray++) {
        const a=(ray+.35)*Math.PI*2/5;
        const star=(r)=>at(r*Math.cos(a),r*Math.sin(a),.254);
        sweep(hand+'-discharge-'+ray,'eye',[[...star(.026),.031],[...star(.128),.024],
          [...star(.31+.114*(ray%2)),.003]],'#a6ffff',5,4);
      }
      compactRing(hand + '-palm-corona','glow',at(0,0,.149),.144,[0,0,0],light);
      for (let finger=0; finger<4; finger++) {
        const t=finger-1.5, projection = .566-.034*t*t;
        const q = raised ? -.091 : .044;
        sweep(hand + '-finger-' + finger,'body',[[...at(.114,t*.079,0),.058],
          [...at(.272,t*.128+q,.043),.046],[...at(.409,t*.186+q,.089),.043],
          [...at(projection,t*.218+q,.16),.028]],navy);
        sphere(hand + '-joint-' + finger,'body',at(.269,t*.128+q,.045),[.057,.05,.052],0,navy);
      }
      sweep(hand + '-thumb','body',[[...at(-.089,.116,0),.078],[...at(-.176,.241,.113),.063],
        [...at(-.349,.298,.124),.04]],navy);
      for (let j=0; j<6; j++) {
        const a = Math.PI*j/3;
        const zig = (r,offset) => at(r*Math.cos(a+offset),r*Math.sin(a+offset),.217);
        sweep(hand + '-electrical-arc-' + j,'glow',[[...zig(.082,0),.024],[...zig(.229,.17),.013],
          [...zig(.281,-.046),.011],[...zig(.491,.31),.004]],light,5);
      }
      for (let ray=0; ray<4; ray++) {
        const f=ray-1.5, bend=raised ? -.091 : .044;
        const tip=.566-.034*f*f;
        sweep(hand+'-finger-corona-'+ray,'glow',[[...at(.141,f*.085,.081),.031],
          [...at(.295,f*.135+bend,.102),.023],[...at(.417,f*.199+bend,.139),.017],
          [...at(tip,f*.218+bend,.176),.006]],'#4ee9ff',5,7);
      }
      sweep('sparkman-helmet-return-'+s,'dark',[[.122+s*.214,3.156,.392,.012],
        [.129+s*.176,2.969,.563,.017],[.121+s*.029,2.778,.592,.031],
        [.126+s*.016,2.673,.58,.007]],'#112544');
      sweep('sparkman-cuirass-fold-'+s,'accent',[[.067+s*.401,2.343,.279,.012],
        [.084+s*.188,2.239,.321,.036],[.103,2.19,.391,.013]],'#d1ffef');
      sweep('sparkman-shoulder-tip-'+s,'accent',[[a+s*.226,b-.014,.161,.051],
        [a+s*.311,b+.213,.139,.068],[a+s*.284,b+.378,.106,.04],[a+s*.264,b+.502,.093,.006]],silver);
      const knee = raised ? [-.868,1.668,.434] : [-.004,1.008,.331];
      const ankle = raised ? [-1.044,.609,.076] : [-.388,.251,.193];
      const [x,y,z] = ankle;
      rod('sparkman-thigh-' + s,'body',[-.148+s*.174,1.443,-.041],knee,.248,.196,navy);
      sphere('sparkman-knee-' + s,'body',knee,[.203,.214,.227],2,navy);
      sweep('sparkman-greave-'+s,'accent',[[...knee,.115],
        [x+.06,y+.282,z+.119,.143],[x,y-.078,z+.326,.034]],silver,10);
      sweep('sparkman-knee-border-'+s,'accent',[[knee[0]-.163,knee[1]-.073,knee[2]+.132,.019],
        [knee[0],knee[1]+.101,knee[2]+.22,.032],[knee[0]+.134,knee[1]+.177,knee[2]+.067,.007]],gold);
      rod('sparkman-shin-' + s,'body',knee,ankle,.192,.124,navy);
      sphere('sparkman-boot-' + s,'body',[x,y-.072,z+.141],[.166,.169,.313],1,navy);
      const shin = new THREE.Vector3(...knee).sub(new THREE.Vector3(...ankle));
      band('sparkman-boot-cuff-' + s,'accent',ankle,shin,.163,.054,gold);
      const stripe = (t,dx) => [x+shin.x*t+dx,y+shin.y*t,z+shin.z*t+.179];
      sweep('sparkman-shin-lightning-' + s,'accent',[[...stripe(1.08,.093),.012],[...stripe(.782,-.093),.039],
        [...stripe(.796,.073),.031],[...stripe(.256,-.093),.009]],gold,7);
      sculptedPlate('sparkman-back-fin-' + s,'body',[[s*-.209,-.496],[s*.094,.847],[s*.53,.358],[s*.46,-.619],[s*.185,-.237]],
        [.127+s*.763,2.637,-.432],.066,'#132442');
      sweep('sparkman-back-fin-border-' + s,'accent',[[.127+s*.56,2.145,-.389,.029],
        [.127+s*.861,3.476,-.389,.021],[.127+s*1.293,2.995,-.389,.012]],gold);
    }
    return true;
  }
  if (profile.anatomy === 'slime-toad') {
    buildSlimeToad(build);
    return true;
  }
  if (profile.anatomy === 'shine-ball') {
    const pearl = new THREE.SphereGeometry(.781, 48, 28);
    const colors = new Float32Array(pearl.attributes.position.count * 3);
    const a = new THREE.Color('#b698d3');
    const b = new THREE.Color('#56c7d0');
    const c = new THREE.Color('#f8faf0');
    const tint = new THREE.Color(), core = new THREE.Color('#354989');
    for (let i = 0; i < pearl.attributes.position.count; i += 1) {
      const x = pearl.attributes.position.getX(i);
      const y = pearl.attributes.position.getY(i);
      const z = pearl.attributes.position.getZ(i);
      // Keep the dark channel separating the three white reflections.
      const iridescence = (Math.sin(x*7+y*6+z*4+1.6*Math.sin(y*8)+.51*Math.cos(z*22+y*15)) + 1)*.5;
      const rim = 1 - Math.abs(z)/.781;

      tint.copy(core).lerp(y>0 ? a : b, .12 + .78*iridescence)
        .lerp(c, Math.min(1, .013 + rim**3*.99 + .21*Math.max(0,Math.sin(x*8+y*3))));
      colors[i * 3] = tint.r; colors[i * 3 + 1] = tint.g; colors[i * 3 + 2] = tint.b;
    }
    pearl.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    part('shine-ball-pearl-rim',new THREE.TorusGeometry(.782,.017,5,44),'eye',[0,1.835,0],
      undefined,undefined,'#edfffb');
    part('shine-ball-opalescent-core', pearl, 'eye', [0,1.835,0]);
    sphere('shine-ball-aura','glow',[0,1.835,0],[.804,.804,.804],2,'#193459');
    for (const [i,x,y,r] of [[0,-.426,-.177,.232],[1,.424,.192,.205],[2,-.246,.376,.153],
      [3,.251,-.396,.189],[4,.037,.008,.044],[5,.121,.407,.062]]) {
      const z=Math.sqrt(.781**2 - x*x-y*y);
      sphere('shine-ball-reflection-' + i,'eye',[x,1.835+y,z-.031],[r,r,.082],1,'#fffcf1');
      sphere('shine-ball-scatter-' + i,'glow',[x,1.835+y,z],[r*1.18,r*1.17,.104],1,'#4ebace');
    }
    for (let i=0; i<3; i++) {
      const points=[];
      for(let j=0;j<=18;j++) {
        // Leave the front of the pearl exposed. The middle cloud bank
        // disappears behind it and reappears at the opposite edge.
        const angle=i===1 ? Math.PI-.612+j*(Math.PI+1.224)/18 : j*Math.PI/9+i*1.82;
        const r=1.524-i*.268+.095*Math.sin(3*angle+i);
        points.push([r*Math.cos(angle), 1.116+i*.773+.107*Math.cos(2*angle)+.066*Math.sin(5*angle+.6*i),r*Math.sin(angle),.036+.016*Math.sin(5*angle)]);
      }
      for (let j=0; j<4; j++) {
        const [x,y,z,r]=points[2+j*4];
        part('shine-ball-cloud-puff-'+i+'-'+j,new THREE.SphereGeometry(1,7,5),
          'glow',[x,y,z],[.132+r,r+.026,.086+r],[0,i*.168,.211-j*.121],'#769fcf');
      }
      sweep('shine-ball-cloud-orbit-' + i,'glow',points,'#8fbfd3',6,40);
      sweep('shine-ball-mist-' + i,'glow',points.map(([x,y,z,r])=>[x,y,z,r*(1.94+.36*Math.sin(x*8))]),'#5a95bb',5,40);
    }
    return true;
  }
  if (profile.anatomy === 'metal-reflect-slime') {
    // The crop shows an irregular folded metallic mass surrounding a separate
    // spiked silver sphere, rather than the generic aquatic fish silhouette.
    const mass = [];
    for (let i = 0; i <= 40; i += 1) {
      const a = -2.2 + i / 40 * Math.PI * 2.8;
      const r = 1.15 + Math.sin(a * 2.1) * 0.14;
      mass.push(new THREE.Vector3(Math.cos(a) * r, 2.05 + Math.sin(a) * r, -0.22 + Math.sin(a * 2) * 0.2));
    }
    const curve = new THREE.CatmullRomCurve3(mass);
    const folded = new THREE.TubeGeometry(curve, 92, .354, 12, false);
    const color = new Float32Array(folded.attributes.position.count * 3);
    const shade = new THREE.Color('#4b4240'), bronze = new THREE.Color('#928477'), shine = new THREE.Color('#ede8df');
    const temp = new THREE.Color();
    for (let i = 0; i < folded.attributes.position.count; i += 1) {
      const t = folded.attributes.uv.getX(i), u = folded.attributes.uv.getY(i);
      const center = curve.getPointAt(t);
      const scale = 0.83 + 0.17 * Math.cos(t * Math.PI * 12);
      const p = new THREE.Vector3().fromBufferAttribute(folded.attributes.position, i).sub(center).multiplyScalar(scale).add(center);
      folded.attributes.position.setXYZ(i, p.x, p.y, p.z);
      temp.copy(shade).lerp(bronze, 0.62).lerp(shine, Math.max(0, Math.cos(u * Math.PI * 2 + t * Math.PI * 12)) ** 5 * 0.8);
      color.set([temp.r, temp.g, temp.b], i * 3);
    }
    folded.computeVertexNormals();folded.setAttribute('color', new THREE.BufferAttribute(color, 3));
    part('metal-slime-continuous-folded-coil', folded, 'body', [0, 0, 0]);
    for (let i = 0; i < 12; i += 1) {
      const a = i / 12 * Math.PI * 2;
      const center = [Math.cos(a) * 1.14, 2.05 + Math.sin(a) * 1.14, -.09];
      const point = (u, v, z, r) => [center[0]+u*Math.cos(a)-v*Math.sin(a), center[1]+v*Math.cos(a)+u*Math.sin(a), z, r];
      const fold = [point(-.25,-.39,.082,.048),point(-.151,-.099,.194,.102),
        point(.097,.144,.244,.159),point(.235,.384,.039,.033)];
      sweep('metal-slime-twisted-rib-' + i,'body',fold,i%2?'#685046':'#947763');
      sweep('metal-slime-specular-band-' + i,'accent',fold.map(([x,y,z,r])=>[x,y,z+r,.024]),'#fff7eb',6);
      sweep('metal-slime-shadow-line-' + i,'dark',fold.map(([x,y,z,r])=>[x+.059,y-.038,z+r*.92,.017]),'#47343a',5);
      sphere(`metal-slime-fold-${i}`, 'body', center, [0.3, 0.24, 0.28], 1, i % 3 ? '#9b8f84' : '#bdb2a8');
      ribbon(`metal-slime-bright-fold-ridge-${i}`, 'accent', [[center[0] - 0.15, center[1] - 0.11, 0.12], [center[0], center[1] + 0.13, 0.22], [center[0] + 0.16, center[1] + 0.18, 0.1]], 0.022, '#eee9e1');
    }
    ribbon('metal-slime-lower-drooping-extension', 'body', [[-0.75, 1.29, -0.05], [-1.17, 0.77, 0], [-1.03, 0.38, 0.11], [-1.33, 0.4, 0.3]], 0.19, '#9d9388');
    sphere('metal-slime-central-spiked-sphere', 'accent', [0.05, 1.94, 0.61], [0.571, 0.568, 0.541], 2, '#cddbdc');
    for (let i = 0; i < 9; i += 1) {
      const a = i / 9 * Math.PI * 2 + 0.12;
      const start = [0.05 + Math.sin(a) * 0.49, 1.94 + Math.cos(a) * 0.49, 0.64];
      const end = [0.05 + Math.sin(a) * (i === 4 ? 1.03 : 0.96), 1.94 + Math.cos(a) * (i === 4 ? 1.03 : 0.96), 0.8];
      const normal = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
      band('metal-slime-socket-' + i,'dark',start,normal,.158,.033,'#364248');
      band('metal-slime-reflection-' + i,'accent',start,normal,.191,.019,'#ffffff');
      rod(`metal-slime-silver-radial-spike-${i}`, 'accent', start, end, 0.15, 0.004, '#edf4ed');
      rod(`metal-slime-dark-spike-seam-${i}`, 'dark', [start[0] - 0.045, start[1], start[2] + 0.035], [end[0], end[1], end[2] + 0.012], 0.02, 0.002, '#26363c');
    }
    rod('metal-slime-forward-central-spike', 'accent', [0.14, 2.04, 1.08], [0.16, 2.36, 1.7], 0.17, 0.005, '#eef4eb');
    sphere('metal-slime-lower-spiked-droplet', 'accent', [0.03, 0.92, 0.69], [0.26, 0.28, 0.24], 1, '#bccdce');
    for (const side of [-1, 1]) rod(`metal-slime-lower-droplet-side-spike-${side}`, 'accent', [side * 0.12, 0.94, 0.68], [side * 0.5, 1.01, 0.73], 0.09, 0.003, '#e4ebe8');
    rod('metal-slime-long-downward-silver-point', 'accent', [0.03, 0.78, 0.69], [0.05, 0.14, 0.72], 0.12, 0.003, '#e4ebe8');
    // Red belongs to the illustration's radiating backdrop, not an invented eye.

    for (const s of [-1,1]) {
      sweep('metal-slime-folded-highlight-' + s, 'accent', [[s*.142,1.467,.941,.033],[s*.37,1.991,1.013,.077],
        [s*.158,2.395,.904,.011]], '#fff7e5');
      sweep('metal-slime-folded-shade-' + s, 'dark', [[s*.307,1.544,.931,.023],[s*.227,1.846,1.106,.051],
        [s*.129,2.181,1.147,.011]], '#27345c');
      rod('metal-slime-lower-ridge-' + s,'dark',[s*.053,.848,.849],[s*.012,.293,.743],.021,.005,'#385263');
    }
    // The metallic mass also has a cupped, claw-like fold at lower left
    // and a second roll curling from the left shoulder across the top.
    const silver='#fff6df', graphite='#382431';
    const curl=[[-1.013,2.684,.136,.194],[-.839,3.023,.21,.254],
      [-.464,3.238,.196,.318],[.087,3.1,.248,.234],[.361,3.252,.177,.149],[.279,3.483,.196,.024]];
    sweep('metal-slime-crown-roll','body',curl,'#817072',14,32);
    sweep('metal-slime-crown-crease','dark',curl.map(([x,y,z,r])=>[x,y-.083,z+.853*r,r*.14]),graphite);
    sweep('metal-slime-crown-glint','accent',curl.map(([x,y,z,r])=>[x,y+.057,z+.972*r,r*.129]),silver);
    sweep('metal-slime-crown-inner-glint','accent',curl.map(([x,y,z,r])=>[x,y-.137,z+.69*r,r*.087]),silver);
    for(let i=0;i<4;i++) {
      const dx=(i-1.5)*.139;
      const fold=[[-1.09+dx,.997,.082,.115],[-1.047+dx,.728,.219,.092],
        [-1.095+dx*1.41,.547,.415,.089],[-1.076+dx*1.97,.52+.11*i,.52,.029]];
      sweep('metal-slime-splayed-fold-' + i,'body',fold,'#837365',10);
      sweep('metal-slime-splayed-ridge-' + i,'accent',fold.map(([x,y,z,r])=>[x+.019,y,z+.863*r,r*.24]),silver,6);
      sweep('metal-slime-splayed-shadow-' + i,'dark',fold.map(([x,y,z,r])=>[x-.051,y,z+.806*r,r*.194]),graphite,6);
    }
    sweep('metal-slime-wrist-flare','body',[[-1.201,1.754,.122,.132],
      [-1.389,1.467,.217,.173],[-1.196,1.078,.221,.102],[-1.044,.718,.393,.013]],'#9e8e7e',12);
    sweep('metal-slime-wrist-glint','accent',[[-1.237,1.727,.237,.016],
      [-1.421,1.46,.357,.04],[-1.204,1.062,.322,.018],[-1.045,.718,.405,.004]],silver);
    sweep('metal-slime-spike-mirror','dark',[[.016,2.134,1.214,.036],
      [.073,2.221,1.422,.071],[.156,2.347,1.683,.007]],'#192131');
    sweep('metal-slime-raised-flange','body',[[-.774,2.759,.061,.144],[-1.162,2.622,.204,.132],
      [-1.464,2.418,.225,.105],[-1.542,3.037,.109,.012]],'#998b7d');
    sweep('metal-slime-bright-flange','accent',[[-.774,2.759,.205,.054],[-1.162,2.622,.327,.033],
      [-1.464,2.418,.332,.027],[-1.542,3.037,.119,.007]],'#fff5e6');
    return true;
  }
  if (profile.anatomy === 'armored-cobra-apophis') {
    const gold = '#d9a82e', lightGold = '#f4d665', violet = '#966084', ivory = '#ede2b9';
    sphere('apophis-armored-torso', 'body', [0, 1.97, 0.1], [0.5, 0.7, 0.33]);
    sphere('apophis-serpent-lower-coil', 'body', [-0.15, 0.47, -0.15], [0.75, 0.34, 0.62]);
    sweep('apophis-coiled-tail','body',[[-.6,.55,-.2,.243],[-.98,.3,.2,.19],[-.38,.24,.68,.161],
      [.31,.32,.47,.142],[.66,.4,-.14,.041]],profile.body,12,29);
    for (let i = 0; i < 8; i += 1) {
      sphere(`apophis-purple-ventral-plate-${i}`, 'dark', [0, 0.74 + i * 0.19, 0.36], [0.35 + i * 0.015, 0.13, 0.16], 0, violet);
      ribbon(`apophis-ventral-plate-seam-${i}`, 'dark', [[-0.27, 0.76 + i * 0.19, 0.45], [0, 0.72 + i * 0.19, 0.53], [0.27, 0.76 + i * 0.19, 0.45]], 0.015, '#3d273e');
    }
    const cobra = [[0.04, 1.14, -0.17], [0.31, 2.02, -0.46], [0.6, 2.88, -0.56], [0.58, 3.78, -0.5], [0.13, 4.18, -0.34], [-0.65, 4.08, -0.19], [-1.02, 3.93, 0.01]];
    const cobraCurve = new THREE.CatmullRomCurve3(cobra.map(p => new THREE.Vector3(...p)));
    sweep('apophis-rear-raised-cobra-neck','body',cobra.map((p,i)=>[...p,i===6?.14:.277]),profile.body,14,42);
    for (let i = 0; i < 12; i += 1) {
      const t=.195 + i*.065;
      const p = cobraCurve.getPointAt(t), axis=cobraCurve.getTangentAt(t);
      const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
      const plate=new THREE.SphereGeometry(1,14,8);
      plate.scale(.197,.131,.049).applyQuaternion(q);
      const center = new THREE.Vector3(0,0,.247).applyQuaternion(q).add(p);
      part('apophis-rear-cobra-purple-belly-' + i,plate,'dark',center.toArray(),undefined,undefined,violet);
      band('apophis-rear-collar-' + i,'dark',p.toArray(),axis,.278,.016,'#382939');

    }
    sphere('apophis-rear-cobra-skull', 'body', [-1.11, 3.97, 0.06], [.37,.163,.279], 2, '#5e4c33');
    sphere('apophis-rear-cobra-open-jaw', 'dark', [-1.055,3.605,.118], [.218,.064,.161], 1, '#514224');
    for (const side of [-1, 1]) {
      sphere(`apophis-rear-cobra-red-eye-${side}`, 'eye', [-1.152, 4.028, .093 + side * .206], [.065, .034, .026]);
      rod(`apophis-rear-cobra-ivory-fang-${side}`, 'accent', [-1.19, 3.623, .107 + side*.092], [-1.323, 3.723, .138 + side*.091], .033, .003, ivory);
    }
    sweep('apophis-cobra-throat','dark',[[-.89,3.974,.097,.129],
      [-.918,3.767,.112,.097],[-1.089,3.601,.079,.071],[-1.232,3.541,.089,.019]],'#562a34');
    sweep('apophis-rear-snout','body',[[-.81,3.916,.069,.101],
      [-1.074,3.953,.129,.162],[-1.311,4.013,.097,.114],[-1.477,4.055,.069,.063]],'#735039',12);
    for(const side of [-1,1]) {
      const z=.093+side*.18;
      sweep('apophis-cobra-orbit-' + side,'dark',[[-1.321,4.049,z-.039*side,.012],
        [-1.151,4.034,z,.044],[-1.056,3.999,z+.028*side,.009]],'#301820');
      sphere('apophis-cobra-iris-' + side,'eye',[-1.169,4.039,z+.039*side],[.057,.043,.026],1,'#fd452f');
      box('apophis-cobra-pupil-' + side,'dark',[-1.169,4.037,z+.064*side],[.011,.077,.008],[0,0,-.237],'#040914');
      sweep('apophis-cobra-tusk-' + side,'accent',[[-1.421,4.004,z-.116*side,.039],
        [-1.434,3.881,z-.111*side,.026],[-1.381,3.73,z-.117*side,.005]],ivory);
      sweep('apophis-cobra-brow-' + side,'body',[[-1.44,4.072,z-.139*side,.016],
        [-1.224,4.1,z-.03*side,.033],[-1.098,4.083,z,.027],[-.949,3.99,z,.008]],'#98613f');
    }
    ribbon('apophis-rear-cobra-forked-tongue', 'eye', [[-1.031, 3.806, 0.193], [-1.15, 3.5, 0.41], [-1.33, 3.24, 0.4]], 0.022, '#c84457');
    rod('apophis-rear-cobra-tongue-fork', 'eye', [-1.23, 3.38, 0.4], [-1.43, 3.28, 0.4], 0.017, 0.003, '#c84457');
    sphere('apophis-black-guardian-helmet', 'body', [-0.16, 2.94, 0.15], [0.3, 0.5, 0.29]);
    const face = new THREE.Shape();face.moveTo(-0.39,3.04);face.lineTo(-0.03,3.04);face.lineTo(0.02,2.67);face.lineTo(-0.16,2.44);face.lineTo(-0.35,2.67);face.closePath();
    part('apophis-pointed-black-faceplate',new THREE.ExtrudeGeometry(face,{depth:0.035,bevelEnabled:false,steps:1}),'body',[0,0,0.4],undefined,undefined,'#152532');
    for (const side of [-1, 1]) {
      ribbon(`apophis-helmet-gold-crest-${side}`, 'accent', [[-0.16 + side * 0.06, 3.38, 0.25], [-0.16 + side * 0.17, 3.2, 0.38], [-0.16 + side * 0.12, 2.83, 0.44], [-0.16 + side * 0.24, 2.65, 0.35]], 0.024, lightGold);
      sphere(`apophis-guardian-red-eye-${side}`, 'eye', [-0.16 + side * 0.105, 2.84, .447], [.07,.03,.024]);
      cone(`apophis-guardian-ivory-chin-fang-${side}`, 'accent', [-0.16 + side * 0.17, 2.55, 0.46], [0.04,0.19,0.04], [Math.PI,0,side*0.15], ivory);
      rod(`apophis-gold-brow-${side}`, 'accent', [-0.16 + side * 0.035, 2.89, 0.43], [-0.16 + side * 0.21, 2.94, 0.4], 0.026, 0.018, gold);
      sphere(`apophis-black-pauldron-${side}`, 'body', [side * 0.55, 2.51, 0.01], [0.42, 0.26, 0.4]);
      ribbon(`apophis-gold-shoulder-scroll-${side}`, 'accent', [[side * 0.2, 2.62, 0.32], [side * 0.39, 2.7, 0.37], [side * 0.71, 2.46, 0.38], [side * 0.88, 2.43, 0.29]], 0.042, lightGold);
      ribbon(`apophis-gold-chest-rim-${side}`, 'accent', [[side * 0.16, 2.49, 0.37], [side * 0.38, 2.2, 0.45], [side * 0.29, 1.88, 0.5], [0, 1.76, 0.5]], 0.046, gold);
      sphere(`apophis-chest-serpent-red-gem-${side}`, 'eye', [side * 0.15, 1.78, 0.58], [0.09, 0.115, 0.046]);
      box(`apophis-chest-serpent-eye-slit-${side}`, 'dark', [side * 0.15,1.78,0.63],[0.018,0.17,0.012],undefined,'#172228');
      rod(`apophis-chest-ivory-fang-${side}`, 'accent', [side * 0.13, 1.68, 0.52], [side * 0.2, 1.41, 0.55], 0.047, 0.003, ivory);
      sweep('apophis-serpentine-torque-' + side,'accent',[[side*.06,2.438,.483,.063],
        [side*.419,2.221,.511,.074],[side*.645,2.551,.413,.061],[side*.882,2.428,.369,.023]],gold);
      sweep('apophis-helmet-raised-rim-' + side,'accent',[[-.16+side*.169,2.694,.443,.019],
        [-.16+side*.264,2.844,.31,.032],[-.16+side*.289,3.066,.246,.028],
        [-.16+side*.102,3.412,.112,.012]],gold);
      const elbow = [side * 1.001, 1.91, 0.22];
      rod(`upper-arm-${side}-apophis`, 'dark', [side * 0.56, 2.47, 0.09], elbow, 0.16, 0.13, violet);
      for (let i = 0; i < 4; i += 1) box(`upper-arm-${side}-apophis-violet-scale-${i}`, 'dark', [side * (0.6 + i * 0.08), 2.4 - i * 0.12, 0.24], [0.235, 0.091, 0.121], [0, 0, side * 0.622], violet);
      const wrist = side === 1 ? [0.65, 1.18, 0.72] : [-0.752, 1.097, 0.53];
      rod(`gauntlet-${side}-apophis`, 'body', elbow, wrist, 0.18, 0.13);
      sphere(`hand-${side}-apophis`, 'body', wrist, [0.16, 0.2, 0.12]);
      // The blue-black cap and the engraved rim meet the mauve scales
      // at the shoulder. The forearm follows the hand's own attack joint.
      sweep('apophis-shoulder-shell-' + side,'body',[[side*.191,2.558,.044,.145],
        [side*.446,2.707,.101,.217],[side*.72,2.657,.116,.239],
        [side*.943,2.446,.179,.121]],'#1f3441',12);
      for (let rim=0; rim<2; rim++) {
        const y=2.489-rim*.077;
        sweep('apophis-shoulder-gilt-rim-' + side + '-' + rim,'accent',
          [[side*.344,y+.078,.377,.014],[side*.632,y+.149,.423,.035],
            [side*.769,y+.023,.409,.027],[side*.933,y-.004,.291,.021],
            [side*.953,y+.062,.141,.014]],rim ? gold : lightGold);
      }
      sweep('upper-arm-' + side + '-apophis-belly','dark',[[side*.56,2.45,.156,.148],
        [side*.819,2.199,.197,.155],[...elbow,.12]],violet,10);
      const mid = new THREE.Vector3(...elbow).lerp(new THREE.Vector3(...wrist),.54);
      sweep('gauntlet-' + side + '-apophis-polished-edge','accent',[[elbow[0]+side*.128,elbow[1],elbow[2]+.084,.009],
        [mid.x+side*.131,mid.y,mid.z+.097,.028],[wrist[0]+side*.098,wrist[1],wrist[2]+.071,.008]],'#97cfde');
      const axis=new THREE.Vector3(...elbow).sub(new THREE.Vector3(...wrist));
      for(let j=0;j<5;j++) {
        const center=new THREE.Vector3(...wrist).addScaledVector(axis,.13+.18*j);
        band('gauntlet-' + side + '-apophis-wrap-' + j,'accent',center.toArray(),axis,.138+.012*j,.019,j===0?gold:violet);
      }
      for (let i=0;i<4;i++) {
        const [x,y,z]=wrist, d=(i-1.5)*.077;
        sweep('hand-' + side + '-apophis-finger-' + i,'body',[[x+d,y,z+.089,.042],
          [x+d,y-.13,z+.124,.041],[x+d*.83,y-.2,z+.065,.019]],profile.body);
      }
      sphere(`apophis-gold-hip-ring-${side}`, 'accent', [side * 0.46, 1.36, 0.15], [0.16, 0.2, 0.19], 0, gold);
    }
    // The illustrated blade is a long ivory crescent, with physical thickness.
    const blade = new THREE.Shape();blade.moveTo(0.55, 1.06);blade.quadraticCurveTo(1.1, 1.55, 1.54, 2.28);blade.quadraticCurveTo(1.87, 2.96, 2.02, 3.91);blade.quadraticCurveTo(2.05, 2.65, 1.65, 1.91);blade.quadraticCurveTo(1.12, 1.21, 0.68, 0.89);blade.closePath();
    part('sword-apophis-ivory-crescent-blade', new THREE.ExtrudeGeometry(blade, {depth:0.08,bevelEnabled:true,bevelThickness:0.012,bevelSize:0.012,bevelSegments:1,steps:1,curveSegments:8}), 'accent', [0,0,0.82], undefined, undefined, ivory);
    rod('sword-apophis-dark-grip','body',[0.51,0.75,0.84],[0.69,1.17,0.84],0.06,0.06);
    ribbon('sword-apophis-serpent-guard','accent',[[0.35,0.83,0.84],[0.28,1.09,0.86],[0.4,1.23,0.86],[0.52,1.17,0.86]],0.045,gold);
    sphere('sword-apophis-red-hilt-eye','eye',[0.4,1.16,0.91],[0.045,0.065,0.03]);
    // The lower gold ornament carries the literal red slit-eye motifs.
    sphere('apophis-gold-serpent-ornament','accent',[0.87,1.01,0.64],[0.48,0.55,0.14],0,gold);
    for(let i=0;i<3;i+=1){const x=0.6+i*0.27,y=0.82+Math.sin(i*1.6)*0.32;sphere(`apophis-ornament-red-eye-${i}`,'eye',[x,y,0.79],[0.105,0.135,0.045]);box(`apophis-ornament-dark-slit-${i}`,'dark',[x,y,0.84],[0.023,0.2,0.012],undefined,'#142025');}

    for(const s of [-1,1]) {
      sweep('apophis-ornament-scroll-' + s,'accent',[[.87,.625,.815,.027],
        [.87+s*.277,.618,.792,.065],[.87+s*.437,1.044,.772,.042],[.87+s*.59,1.378,.738,.023]],lightGold);
      sweep('apophis-ornament-fang-' + s,'accent',[[.87+s*.201,.675,.74,.067],
        [.87+s*.197,.525,.754,.042],[.87+s*.124,.404,.76,.012]],ivory);
      sphere('apophis-ornament-jewel-' + s,'accent',[.87+s*.426,1.221,.79],[.096,.128,.071],1,'#b947a7');
    }
    sculptedPlate('apophis-ornament-inset','body',
      [[-.451,.214],[-.207,.115],[0,.181],[.207,.115],[.451,.214],
        [.382,-.291],[.216,-.384],[0,-.306],[-.216,-.384],[-.382,-.291]],
      [.87,1,.747],.054,'#191724');
    for(const s of [-1,1]) {
      sweep('apophis-ornament-beaded-channel-' + s,'dark',
        [[.87,1.021,.793,.073],[.87+s*.193,1.141,.811,.068],[.87+s*.414,1.294,.798,.039]],violet);
      for(let i=0; i<5; i++) {
        const x=.87+s*(.047+.067*i),y=1.044+.044*i;
        sweep('apophis-ornament-inlay-' + s + '-' + i,'dark',[[x-s*.03,y+.044,.831,.006],
          [x,y,.882,.013],[x+s*.03,y-.049,.841,.006]],'#402240',6,4);
      }
      const x=.87+s*.273;
      sweep('apophis-ornament-eyelid-' + s,'accent',[[x-s*.134,.764,.82,.016],
        [x-s*.047,.922,.829,.031],[x+s*.081,.944,.804,.025],[x+s*.154,1.082,.769,.014]],lightGold);
      sweep('apophis-ornament-lower-lid-' + s,'accent',[[x-s*.134,.77,.821,.017],
        [x,.677,.827,.031],[x+s*.133,.774,.801,.023]],gold);
      sphere('apophis-ornament-iris-glint-' + s,'accent',[x-.044,.858,.839],[.027,.033,.017],0,'#ffd6ce');
      sweep('apophis-helmet-temple-gilt-' + s,'accent',[[-.16+s*.074,3.386,.262,.007],
        [-.16+s*.186,3.238,.381,.018],[-.16+s*.201,3.025,.402,.022],
        [-.16+s*.093,2.949,.451,.011]],gold);
      sweep('apophis-guardian-eye-ridge-' + s,'dark',[[-.16+s*.023,2.804,.454,.008],
        [-.16+s*.117,2.877,.462,.02],[-.16+s*.216,2.915,.43,.008]],'#10111e');
      sweep('apophis-chest-torque-silhouette-' + s,'accent',
        [[s*.401,2.312,.487,.034],[s*.286,2.074,.542,.052],
          [s*.319,1.825,.562,.041],[s*.187,1.673,.606,.034],
          [s*.081,1.657,.622,.016]],lightGold);
      sweep('apophis-chest-torque-eye-border-' + s,'accent',[[s*.009,1.722,.634,.011],
        [s*.062,1.861,.618,.031],[s*.193,1.946,.566,.023],[s*.264,2.029,.557,.013]],gold);
      for (let i=0; i<3; i++) {
        const x=s*(.046+.052*i), y=1.923+.044*i;
        sweep('apophis-collar-pleat-'+s+'-'+i,'dark',[[x-s*.029,y+.059,.501,.012],
          [x,y,.552,.023],[x+s*.022,y-.027,.55,.009]],'#552f52');
      }
      sweep('apophis-serpent-furrow-'+s,'dark',[[s*.031,2.145,.54,.012],
        [s*.101,2.023,.564,.029],[s*.243,1.991,.563,.014]],'#321b2c');
      sweep('apophis-torque-link-' + s,'dark',[[s*.288,2.291,.494,.006],
        [s*.322,2.257,.58,.013],[s*.343,2.178,.523,.006]],'#744621');
    }
    sculptedPlate('apophis-gold-frontal-cartouche','accent',
      [[0,.153],[.065,.005],[0,-.105],[-.065,.005]],[-.161,2.998,.446],.029,gold);
    sphere('apophis-guardian-forehead-jewel','accent',[-.161,3.004,.474],[.044,.079,.036],1,'#78bce0');
    sphere('apophis-cranial-stone','accent',[-.159,2.66,.479],[.073,.091,.054],1,'#b94482');
    return true;
  }
  if (profile.anatomy === 'emerald-genie') {
    buildGenie(build);
    return true;
  }

  if (profile.anatomy === 'mystical-elf-prayer') {
    buildPrayingElf(build);
    return true;
  }

  if (profile.anatomy === 'blue-armored-rodent') {
    buildBeaver(build);
    return true;
  }
  if (profile.anatomy === 'red-armored-bull') {
    buildBull(build);
    return true;
  }

  if (profile.anatomy === 'asymmetric-jester') {
    buildJester(build);
    return true;
  }

  if (profile.anatomy === 'olive-winged-serpent') {
    const olive = '#879451', light = '#d6d98b', dark = '#273d25', vent = '#dc4525';
    const body=[[0,2.865,.345,.231],[.022,2.233,-.093,.258],[.349,1.632,-.472,.279],
      [.859,1.325,-.791,.228],[1.129,1.562,-.897,.17],[1.162,2.017,-.861,.134],[1.014,2.514,-.744,.094]];
    const curve=new THREE.CatmullRomCurve3(body.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    sweep('curse-continuous-looped-serpent-trunk','body',body,olive,14,42);
    for (let segment = 0; segment < 11; segment += 1) {
      const t = segment / 12, p = curve.getPoint(t), tangent = curve.getTangent(t), rotation = [0, 0, -Math.atan2(tangent.x, tangent.y)];
      const u=t*(body.length-1), j=Math.floor(u);
      const r=THREE.MathUtils.lerp(body[j][3],body[j+1][3],u-j);
      const edge=new THREE.Vector3(tangent.y,-tangent.x,0).normalize();
      band('curse-raised-body-rim-' + segment,'body',p.toArray(),tangent,r,.026,light,14);
      box('curse-red-segmented-ventral-plate-' + segment,'accent',[p.x,p.y,p.z+r],[r*1.04,.115,.057],rotation,vent);
      for(const s of [-1,1]) {
        const rim=p.clone().addScaledVector(edge,s*r*.58);
        sphere('curse-dark-ventral-border-' + segment + '-' + s,'dark',[rim.x,rim.y,rim.z+r],[.029,.081,.028],0,dark);
        if (segment%3===1) {
          const tip=p.clone().addScaledVector(edge,s*r*2.17);
          sweep('curse-barb-' + segment + '-' + s,'body',[[p.x,p.y,p.z,.116],[rim.x,rim.y,rim.z,.087],
            [tip.x,tip.y-.108,tip.z-.217,.011]],light);
        }
      }
    }
    // Turn the head down and left while preserving the board-space jaw pivot.
    const yaw = -.472, pitch=.157;
    const matrix = new THREE.Matrix4().makeTranslation(0,2.91,.56)
      .multiply(new THREE.Matrix4().makeRotationY(yaw))
      .multiply(new THREE.Matrix4().makeRotationX(pitch))
      .multiply(new THREE.Matrix4().makeTranslation(0,-2.91,-.56));
    function headPoint(pos) { return new THREE.Vector3(...pos).applyMatrix4(matrix).toArray(); }
    function headSweep(name,material,rows,tint,radial) {
      sweep(name,material,rows.map(([x,y,z,r])=>[...headPoint([x,y,z]),r]),tint,radial);
    }
    const headRod = (name,mat,a,b,...args) => rod(name,mat,headPoint(a),headPoint(b),...args);
    const headSphere = (name,mat,pos,...args) => sphere(name,mat,headPoint(pos),...args);
    const headRibbon = (name,mat,rows,...args) => ribbon(name,mat,rows.map(headPoint),...args);
    const headPart = (name,geometry,mat,pos,scale,rotation,tint) => {
      const origin=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)).setPosition(...pos);
      geometry.applyMatrix4(matrix.clone().multiply(origin));
      part(name,geometry,mat,[0,0,0],scale,undefined,tint);
    };
    const head = new THREE.Shape();head.moveTo(-.2, -.08);head.lineTo(-.27, .22);head.lineTo(.16, .43);head.lineTo(.74, .26);head.lineTo(1.04, -.04);head.lineTo(.58, .08);head.lineTo(.42, -.12);head.closePath();
    const skull = new THREE.ExtrudeGeometry(head, { depth: .4, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1 });
    const skullPositions = skull.attributes.position;
    // A profile extrusion alone yields a rectangular snout from the front.
    // Taper its real depth toward the source's narrow hooked nose.
    for (let vertex = 0; vertex < skullPositions.count; vertex += 1) {
      const taper = Math.max(.35, 1 - Math.max(0, skullPositions.getX(vertex) - .2) * .8);
      skullPositions.setZ(vertex, .2 + (skullPositions.getZ(vertex) - .2) * taper);
    }
    skull.computeVertexNormals();
    headPart('curse-long-angular-horned-skull', skull, 'body', [.2, 2.94, .35], undefined, [0, -Math.PI / 2, 0], light);
    headSphere('curse-raised-olive-forehead-plate', 'body', [0, 3.29, .48], [.27, .2, .23], 1, olive);
    headSphere('curse-raised-long-nasal-plate', 'body', [0, 3.17, .81], [.13, .12, .29], 1, '#a7b167');
    headRod('curse-narrow-ivory-nasal-ridge', 'accent', [0, 3.38, .49], [0, 3.16, 1.11], .042, .012, light);
    headPart('curse-dark-open-mouth',new THREE.BoxGeometry(.31,.19,.51),'dark',[0,2.885,.95],undefined,[0,0,0],'#18271b');
    headSphere('curse-red-mouth-interior', 'accent', [0, 2.85, 1.06], [.12, .105, .26], 1, '#b83628');
    headRibbon('jaw-curse-curved-hooked-lower-mandible', 'body', [[0, 2.91, .53], [0, 2.64, .67], [0, 2.69, 1.0], [0, 2.85, 1.24]], .095, light);
    for (const side of [-1, 1]) {
      headSphere(`curse-red-recessed-eye-${side}`, 'eye', [side * .229, 3.155, .6], [.024, .04, .08], 1, vent);
      headSphere(`curse-black-eye-slit-${side}`, 'dark', [side * .25, 3.155, .61], [.01, .043, .02], 0, '#172514');
      headRibbon(`curse-ivory-long-head-horn-${side}`, 'accent', [[side * .16, 3.25, .34], [side * .28, 3.55, .14], [side * .4, 3.97, -.04]], .07, light);
      headRod(`curse-head-horn-point-${side}`, 'accent', [side * .38, 3.88, -.01], [side * .47, 4.18, -.12], .065, .002, light);
      for (let tooth = 0; tooth < 3; tooth += 1) headRod('curse-ivory-upper-fang-' + side + '-' + tooth,'accent',[side*.13,3.014,.75+tooth*.15],[side*.13,2.863,.75+tooth*.15],.027,.003,'#ecead2');
      headRod('jaw-curse-long-lower-fang-' + side,'accent',[side*.1,2.695,.82],[side*.1,2.886,.82],.027,.004,'#ecead2');
      headSphere(`curse-long-red-skull-vent-${side}`, 'accent', [side * .222, 3.11, .93], [.025, .075, .19], 1, vent);
      for (let rib = 0; rib < 5; rib += 1) headRod(`curse-black-skull-vent-rib-${side}-${rib}`, 'dark', [side * .247, 3.04, .81 + rib * .049], [side * .247, 3.17, .82 + rib * .049], .009, .008, dark);
      const s=side;
      headSweep('curse-recessed-nasal-cleft-' + s,'dark',[[s*.081,3.291,.587,.019],
        [s*.13,3.234,.941,.031],[s*.159,3.11,1.204,.022],[s*.046,2.973,1.485,.006]],dark);
      headSweep('curse-ivory-hook-edge-' + s,'body',[[s*.137,3.211,.78,.024],
        [s*.211,3.141,1.013,.067],[s*.169,3.089,1.274,.079],
        [s*.091,2.911,1.504,.061],[s*.014,2.647,1.613,.006]],'#eee9a7',10);
      headSweep('curse-cranial-shadow-' + s,'dark',[[s*.043,3.376,.209,.017],
        [s*.241,3.293,.371,.038],[s*.273,3.215,.605,.018]],'#384223');
      headSweep('curse-orbital-edge-' + s,'body',[[s*.163,3.134,.851,.014],
        [s*.258,3.246,.618,.052],[s*.268,3.348,.372,.042],
        [s*.306,3.508,.138,.007]],'#c5c476');
      headSweep('curse-nostril-channel-' + s,'dark',[[s*.235,3.044,.788,.014],
        [s*.243,3.018,.963,.022],[s*.18,3.032,1.186,.007]],dark);
      headSweep('curse-mandibular-line-' + s,'dark',[[s*.214,3.01,.481,.024],
        [s*.217,2.976,.751,.049],[s*.173,2.958,.988,.013]],'#312d1d');
      headSweep('jaw-curse-outer-mandible-' + s,'body',[[s*.135,2.913,.511,.061],
        [s*.139,2.652,.691,.079],[s*.123,2.637,1.008,.056],
        [s*.071,2.74,1.257,.007]],'#c6c677');
      headSweep('jaw-curse-red-throat-' + s,'accent',[[s*.098,2.902,.641,.079],
        [s*.114,2.728,.796,.064],[s*.078,2.747,1.076,.007]],'#9c2823');
      for(let tooth=0;tooth<4;tooth++) {
        const z=.737+.097*tooth;
        headRod('jaw-curse-fang-' + s + '-' + tooth,'accent',[s*.131,2.669,z],
          [s*.156,2.798,z+.031],.029,.004,'#ebe5bb');
      }
      headSweep('curse-cheek-plating-' + side,'body',[[side*.14,2.982,.674,.051],[side*.314,3.128,.401,.091],
        [side*.341,3.218,.125,.057],[side*.457,3.387,-.139,.012]],olive);
      headSweep('curse-eye-socket-' + side,'dark',[[side*.203,3.104,.761,.031],[side*.257,3.176,.573,.065],
        [side*.243,3.232,.443,.011]],dark);
      headSphere('curse-visible-iris-' + side,'eye',[side*.257,3.175,.654],[.071,.046,.068],1,vent);
      headSphere('curse-iris-pupil-' + side,'dark',[side*.263,3.174,.709],[.018,.041,.022],0,dark);
      headSweep('curse-sagittal-crest-' + side,'accent',[[side*.138,3.122,.907,.027],[side*.187,3.324,.503,.059],
        [side*.13,3.493,.164,.043],[side*.087,3.719,-.184,.007]],light);
      headSweep('curse-scapular-hook-' + side,'accent',[[side*.137,2.226,-.09,.106],[side*.484,2.168,-.02,.119],
        [side*.645,1.99,.084,.095],[side*.745,1.656,.052,.008]],light);
      const shoulder = [side * .28, 2.25, -.2], elbow = [side * 1.02, 3.1, -.21], tip = [side * 1.95, 3.64, -.16];
      ribbon(`wing-${side}-curse-heavy-curved-leading-edge`, 'body', [shoulder, elbow, [side * 1.65, 3.18, -.19], tip], .1, olive);
      const wing = new THREE.Shape();wing.moveTo(shoulder[0], shoulder[1]);wing.quadraticCurveTo(side * .75, 3.26, elbow[0], elbow[1]);wing.quadraticCurveTo(side * 1.36, 2.99, tip[0], tip[1]);wing.quadraticCurveTo(side * 2.376, 3.202, side * 1.88, 2.44);wing.lineTo(side * 1.6, 2.7);wing.lineTo(side * 1.25, 2.37);wing.lineTo(side * 1.32, 2.16);wing.quadraticCurveTo(side * .86, 2.46, shoulder[0], shoulder[1]);wing.closePath();
      part(`wing-${side}-curse-sculpted-swept-olive-membrane`, new THREE.ExtrudeGeometry(wing, { depth: .06, bevelEnabled: false, curveSegments: 8 }), 'body', [0, 0, -.23], undefined, undefined, olive);
      ribbon(`wing-${side}-curse-dark-scalloped-trailing-rim`, 'dark', [[tip[0], tip[1], -.13], [side * 2.149, 3.074, -.13], [side * 1.88, 2.44, -.13], [side * 1.6, 2.7, -.13], [side * 1.25, 2.37, -.13], [side * 1.32, 2.16, -.13], [side * .65, 2.4, -.13]], .025, dark);
      sphere(`wing-${side}-curse-red-oval-vent`, 'accent', [side * 1.08, 2.81, -.125], [.22, .045, .022], 1, vent);
      for (let rib = 0; rib < 5; rib += 1) rod(`wing-${side}-curse-black-vent-rib-${rib}`, 'dark', [side * (.91 + rib * .073), 2.77, -.095], [side * (.91 + rib * .073), 2.85, -.095], .008, .008, dark);
      const prefix='wing-' + s + '-curse-';
      sweep(prefix+'elbow-shading','dark',[[s*.818,2.746,-.108,.008],
        [s*1.006,2.997,-.106,.043],[s*1.388,3.076,-.093,.037],[s*1.765,3.268,-.088,.009]],'#404721');
      sweep(prefix+'trailing-lip','body',[[s*.656,2.406,-.131,.009],
        [s*1.048,2.377,-.085,.039],[s*1.274,2.196,-.074,.042],[s*1.317,2.051,-.061,.009]],light);
      sweep(prefix+'rib-hook','body',[[s*1.593,2.685,-.111,.021],
        [s*1.822,2.491,-.08,.044],[s*2.133,2.447,-.067,.019],[s*2.273,2.513,-.07,.008]],light);
      sweep(prefix+'vent-ridge','dark',[[s*.842,2.794,-.103,.011],
        [s*1.066,2.891,-.101,.039],[s*1.32,2.809,-.103,.013]],'#1b2d16');
      sweep(prefix+'lower-vent-ridge','body',[[s*.812,2.783,-.097,.014],
        [s*1.053,2.733,-.092,.032],[s*1.324,2.778,-.098,.011]],light);
      headSweep('curse-nasal-bevel-'+s,'body',[[s*.056,3.346,.741,.052],
        [s*.067,3.251,1.109,.068],[s*.059,3.079,1.411,.063],
        [s*.043,2.771,1.595,.007]],'#e8e69b');
      headSweep('curse-jaw-horn-'+s,'body',[[s*.195,2.937,.596,.059],
        [s*.274,2.864,.354,.085],[s*.36,2.931,.19,.057],[s*.409,3.104,.154,.004]],light);
      headSweep('curse-crimson-spiracle-'+s,'accent',[[s*.139,3.219,.823,.024],
        [s*.168,3.176,.962,.044],[s*.129,3.112,1.152,.009]],'#bd3419');
      headSweep('curse-brow-socket-'+s,'dark',[[s*.149,3.312,.769,.019],
        [s*.162,3.269,.952,.031],[s*.108,3.106,1.227,.009]],dark);
      headSweep('curse-eye-flare-'+s,'eye',[[s*.245,3.162,.72,.009],
        [s*.303,3.183,.662,.024],[s*.273,3.197,.551,.006]],'#fb5932');
      headSweep('curse-chin-socket-'+s,'dark',[[s*.257,3.14,.542,.012],
        [s*.282,3.039,.409,.032],[s*.222,2.974,.694,.02],[s*.198,3.002,.916,.009]],dark);
      headSweep('curse-horn-ridge-'+s,'body',[[s*.213,3.292,.364,.066],
        [s*.343,3.484,.191,.042],[s*.396,3.822,.047,.026],[s*.46,4.143,-.074,.004]],'#a4aa60');
      sweep(prefix + 'pale-hook','body',[[s*1.019,3.119,-.125,.058],
        [s*1.473,3.147,-.137,.109],[s*1.909,3.548,-.146,.083],
        [s*1.998,3.835,-.107,.018],[s*1.942,4.006,-.066,.006]],light,10);
      sweep(prefix + 'dark-leading-fold','dark',[[s*.566,2.735,-.108,.017],
        [s*.968,3.012,-.091,.046],[s*1.39,3.064,-.09,.043],
        [s*1.879,3.476,-.1,.008]],dark);
      sweep(prefix + 'flared-wing-tip','body',[[s*1.653,2.933,-.124,.058],
        [s*1.934,2.708,-.137,.101],[s*2.169,2.53,-.093,.052],
        [s*2.398,2.535,-.063,.008]],light);
      sweep(prefix + 'shoulder-spine','body',[[s*.372,2.351,-.127,.059],
        [s*.684,2.831,-.102,.126],[s*.878,3.196,-.093,.069],
        [s*.965,3.479,-.074,.008]],light);
      sweep(prefix + 'lower-shadow','dark',[[s*.331,2.348,-.119,.009],
        [s*.847,2.401,-.131,.037],[s*1.252,2.226,-.139,.014]],dark);
      for(let i=0;i<4;i++) {
        const x=1.147+.199*i;
        sweep(prefix + 'flute-' + i,'body',[[s*.882,2.748,-.118,.014],
          [s*(x-.122),2.749+.051*i,-.126,.028],[s*x,2.612+.103*i,-.138,.009]],'#a4ad61',7);
      }
      rod(`curse-back-swept-scapular-spike-${side}`, 'accent', [side * .12, 1.87, -.35], [side * .72, 1.61, -.73], .1, .003, light);
      rod(`curse-loop-body-swept-spike-${side}`, 'body', [.818 + side * .17, 1.377, -.8], [.875 + side * .466, .969, -.921], .087, .003, olive);
    }
    headSweep('curse-nasal-hook','body',[[0,3.204,.943,.112],[0,3.086,1.284,.138],
      [0,2.911,1.528,.089],[0,2.624,1.613,.007]],light,12);
    headSweep('jaw-curse-chin-hook','body',[[0,2.706,.759,.071],[0,2.589,.896,.073],
      [0,2.596,1.135,.054],[0,2.717,1.361,.009]],light);
    ribbon('curse-hooked-tail-tip', 'body', [[1.014, 2.514, -.744], [.913, 2.791, -.719], [.837, 2.709, -.617], [.866, 2.548, -.519]], .07, olive);
    rod('curse-pointed-tail-terminal', 'accent', [.866, 2.548, -.519], [1.057, 2.703, -.471], .057, .002, light);
    return true;
  }
  return false;
}
