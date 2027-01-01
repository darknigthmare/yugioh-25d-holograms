import * as THREE from 'three';
import { sculptor } from './HologramSculpt.js';

const {CatmullRomCurve3,Vector3,MathUtils}=THREE;
const {sin,cos,abs,PI}=Math;
const {lerp}=MathUtils;
const mirrored=[-1,1];

/** Shared authored skull frame: illustration compositions follow real eyes. */
export function getArmoredDrakeHeadFrame(profile){
  if(!['armored-blue-dragon','spiked-black-dragon'].includes(profile?.anatomy))return null;
  const black=profile.anatomy==='spiked-black-dragon';
  return {origin:[.007,2.911,.486],yaw:black?-.48:-.405,pitch:black?.081:.22,scale:black?1.26:1.22,eyes:[0,3.193,.622]};
}

// The two single-necked models and their larger relative share a rib
// structure. Author the breast and overlapping belly scales as fitted
// cross sections, with dark recesses below raised shell edges.
export function drakeBody(profile,build){
  const dark=profile.id==='red-eyes',triple=profile.heads===3;
  const {sweep,stack,surface}=sculptor(build);
  const metal=dark?'#4c435f':triple?'#5889b8':'#78b3ce';
  const blue=dark?'#625f7d':triple?'#42739f':'#4782a6';
  const seam=dark?'#110e21':'#1f4469';
  const rim=dark?'#897c9b':triple?'#b8daef':'#e0f6ff';
  const nail=dark?'#6a648d':triple?'#accce6':'#e3f2f9';
  const size=triple?1.12:1,depth=triple?.066:0;
  stack('dragon-fitted-breast','body',metal,[
    [0,.54,-.27,.14,.132,.43],[0,.65,-.18,.298,.257,.73],
    [0,.928,-.144,.49*size,.426,.68],[0,1.129,-.141,.435*size,.416,.4],
    [0,1.323,-.137,.342*size,.373,.56],[0,1.624,-.102,.473*size,.425,.89],
    [0,1.801,-.047,.535*size,.442],[0,1.987,-.026,.568*size,.44],
    [0,2.13,-.062,.528*size,.425,1.18],[0,2.23,-.111,.459*size,.342,.82],
    [0,2.32,-.094,.25*size,.214,.45]
  ],18,(v,a,k)=>{
    if(k>4)v.y+=.104*abs(sin(a));
    return 1-.56*(1-Math.max(0,cos(a)))*Math.max(0,1-abs(k-4)*.26);
  });
  const keel=[
    [.713,.18,.207],[.904,.29,.315],[1.106,.266,.312],[1.314,.24,.319],
    [1.525,.275,.357],[1.721,.33,.417],[1.911,.39,.455],[2.114,.401,.429]
  ];
  for(let i=0;i<keel.length-1;i++){
    const [y,w,z]=keel[i],[top,width,front]=keel[i+1];
    surface('belly-scale-'+i,'body',i<4?blue:metal,10,5,(u,v,x,row)=>{
      const s=u*2-1;
      const t=[0,.09,.19,.3,.76,1.12][row];
      const lip=[-.009,.027,.039,.037,.021,.002][row];
      return [lerp(w,width,t)*size*s,
        lerp(y,top,t)+abs(s)*.101-.042*(1-abs(s)),
        lerp(z,front,t)+lip-.137*s*s+depth,
        [.25,.47,1.48,1.06,1,.41][row]*(1-.38*abs(s))];
    });
  }
  for(const s of mirrored){
    const l=dark?.095:.0;
    for(let i=0;i<3;i++){
      const y=1.16+i*.265;
      sweep(`dragon-segmented-flank-${s}-${i}`,'body',blue,[
        [s*.269*size,y-.025,.261+depth,.056,.072,.46],
        [s*(i===0?.34:.392)*size,y+.076,.139,.108,.073],
        [s*(i===0?.374:.481)*size,y+.105,-.095,.087,.104,1.17],
        [s*(i===1?.298:.451)*size,y+.201,-.32,.081,.082],
        [s*.354*size,y+.307,-.566-l,.01,.012,.51]
      ],7,{axis:[0,1,0]});
    }
    sweep('dragon-hinged-pauldron-'+s,'body',metal,[
      [s*.286*size,2.128,-.137,.131,.161,.44],[s*.425*size,2.101,-.076,.267,.3],
      [s*.532*size,1.977,.057,.296,.336,1.07],[s*.603*size,1.855,.17,.247,.302,1.22],
      [s*.603*size,1.801,.191,.218,.221,.61],[s*.61*size,1.758,.199,.146,.175,.42],
    ],12);
    sweep('dragon-clavicle-blade-'+s,'accent',rim,[
      [s*.057,1.96,.437+depth,.036,.027,.47],[s*.22,2.066,.385+depth,.106,.064],
      [s*.356*size,2.135,.24+depth,.117,.086],[s*.515*size,2.265,.032,.081,.082],
      [s*(dark?.79:.622)*size,2.431+l,-.115,.005]
    ],8,{axis:[0,1,0]});
    // A cocked thigh, folded shin and raised heel share one outline.
    stack('dragon-folded-haunch-'+s,'body',metal,[
      [s*.522,.398,-.187,.101,.122,.42],[s*.513,.535,-.033,.207,.22,.71],
      [s*.546,.702,.059,.289,.31],[s*.559,.836,.023,.32,.377],
      [s*.502,1.012,-.087,.316,.399,1.05],[s*.479,1.226,-.185,.27,.25],
      [s*.425,1.346,-.246,.16,.152,.83],[s*.386,1.389,-.277,.037,.029,.53]
    ],12,(v,a,i)=>1-.34*abs(cos(a))*(i<3?1:0));
    const shift=(s===1?.155:-.126)+(dark?.052:0);
    stack('dragon-sculpted-hock-'+s,'body',blue,[
      [s*.523,.169,.103+shift,.151,.25,.5],[s*.561,.253,.006+shift,.188,.217],
      [s*.578,.381,-.154,.154,.156,.9],[s*.571,.523,-.109,.147,.194],
      [s*.554,.735,.109,.179,.187,.76],[s*.537,.87,.15,.105,.094,.49]
    ],10);
    sweep('dragon-heel-spur-'+s,'body',metal,[
      [s*.59,.378,-.126,.091],[s*.67,.417,-.272,.083],
      [s*.73,.492,-.436,.032],[s*.78,.573,-.53,.005]
    ],7);
    sweep('dragon-leg-blade-'+s,'body',metal,[
      [s*.493,.319,-.176,.082,.095],[s*.658,.55,.204,.147,.137],
      [s*.697,.777,.331,.174,.134],[s*.723,.94,.198,.162,.137,1.2],
      [s*.854,1.213,-.271,.096,.073],[s*(dark?1.06:.938),1.435+l,-.481,.006]
    ],10);
    const foot=s*.562;
    sweep('dragon-foot-'+s,'body',metal,[
      [foot,.276,-.06+shift,.127,.097,.5],[foot,.226,.139+shift,.188,.139],
      [foot,.181,.36+shift,.258,.147],[foot,.145,.517+shift,.283,.112],
      [foot,.125,.675+shift,.186,.073,.68]
    ],11,{fixed:[0,0,1]});
    for(let k=-1;k<=1;k++){
      const name='talon-'+s+'-'+(k+1),x=foot+.153*k,b=shift-.067*abs(k);
      sweep(name+'-joint','body',blue,[
        [x,.144,.413+b,.107,.099,.46],[x+.013*k,.161,.55+b,.119,.14],
        [x+.029*k,.177,.66+b,.103,.119,1.43],[x+.041*k,.114,.746+b,.087,.077,.39]
      ],7);
      sweep(name+'-hook','accent',nail,[
        [x+.022*k,.166,.655+b,.066,.081,.69],[x+.055*k,.156,.77+b,.092,.084],
        [x+.086*k,.131,.844+b,.061,.071,1.17],[x+.113*k,.065,.933+b,.031,.036],
        [x+.122*k,.018,.964+b,.004,.006]
      ],7);
    }
    if(!triple)continue;
    const suffix=String(s),advance=s===1?.209:-.075,raise=s===1?.382:-.096;
    const location=(x,y,z)=>[x*s,y+raise,z+advance];
    sweep('ultimate-forearm-'+suffix,'body',blue,[
      [s*.496,1.971,.086,.165],[s*.634,1.792+raise*.448,.32,.2],
      [...location(.83,1.37,.574),.162],[...location(.821,1.308,.703),.171],
      [...location(.782,1.198,.927),.191,.155],[...location(.688,1.11,1.218),.133,.118]
    ],12);
    sweep('ultimate-knuckle-shield-'+suffix,'body',metal,[
      [...location(.689,1.077,1.123),.084],[...location(.921,1.334,.729),.151],
      [...location(1.014,1.491,.531),.133],[...location(1.122,1.741,.379),.01]
    ],9);
    sweep('ultimate-armored-palm-'+suffix,'body',metal,[
      [...location(.727,1.167,.978),.103,.108],[...location(.676,1.102,1.18),.267,.183],
      [...location(.657,.946,1.335),.297,.166],[...location(.637,.883,1.41),.185,.083,.46]
    ],11);
    for(let c=-1;c<=1;c++){
      const a=.658+.176*c;
      sweep('ultimate-front-claw-'+suffix+'-'+(c+1),'accent',nail,[
        [...location(a,.994,1.212),.072,.087,.63],[...location(a,.998,1.416),.104,.112],
        [...location(a+.026*c,.937,1.565),.084,.091,1.14],
        [...location(a+.052*c,.778,1.671),.047,.064],[...location(a+.061*c,.634,1.691),.008]
      ],8);
    }
    sweep('ultimate-thumb-'+s,'body',nail,[
      [...location(.497,1.109,1.181),.091],[...location(.359,.998,1.219),.074],
      [...location(.284,.881,1.307),.047],[...location(.283,.738,1.356),.005]
    ],8);
  }
  const tail=triple
    ?[[0,.96,-.31],[.267,.607,-1.013],[.835,.264,-1.669],[1.495,.353,-1.601],[1.875,.743,-1.169],[1.93,1.208,-.666]]
    :[[0,1,-.39],[.22,.6,-.93],[.63,.34,-1.44],[1.09,.43,-1.74],[1.37,dark?.96:.69,-1.82],[1.44,dark?1.63:1.018,-1.75]];
  const arc=new CatmullRomCurve3(tail.map(p=>new Vector3(...p)));
  // A continuous curve, with the overlap and edge of each plate on it.
  const segments=triple?11:9;
  for(let i=0;i<segments;i++){
    const rows=[[-.125,.78,seam],[.065,.98,.44],[.231,1.09,1.25],[.813,1,1],[1.116,.916,.66]].map(([t,q,c])=>{
      const v=Math.max(0,(i+t)/segments);
      const r=.238*Math.max(.024,1-v*.968)**.656;
      return [...arc.getPoint(v).toArray(),r*q,r*q,c];
    });
    sweep('dragon-tail-band-'+i,'body',metal,rows,9);
  }
}
export function drakeWings(profile,build) {
  const dark=profile.id==='red-eyes',triple=profile.heads===3;
  const {sweep,surface}=sculptor(build);
  const metal=dark?'#34334a':triple?'#87afcf':'#acd7ed';
  const rim=dark?'#696279':triple?'#437396':'#bdedff';
  const membrane=profile.membrane??'#4374a0';
  // Bat-like fans. All the rows above and below each finger reach
  // precisely the same curve as the raised rib, including in flight.
  for(const s of mirrored){
    const tag='wing-'+s+'-';
    const scale=triple?1.066:dark?1.078:.994;
    const root=new Vector3(s*.28,2.25,-.2);
    const wrist=new Vector3(s*1.087*scale,dark?3.581:3.294,-.458);
    const bend=new Vector3(s*.875,2.831,-.8);
    const points=[
      [2.208,dark?4.149:3.848,-1.239],
      [2.001,dark?2.104:2.235,-1.567],
      [1.357,dark?1.578:1.885,-1.273],
      [.762,1.304,-.879],[.239,1.519,-.253]
    ].map(([x,y,z])=>new Vector3(x*scale*s,y,z));
    const ray=(index,t)=>{
      const p=wrist.clone().lerp(points[index],t),arc=sin(PI*t);
      const q=index===4;
      p.x+=s*(q?-.155:.075)*arc;
      p.y+=arc*(index===0?.14:q?-.147:.062);
      p.z-=arc*(q?.228:.125);
      return p;
    };
    sweep(tag+'shoulder-fold','body',metal,[
      [...root.toArray(),.137],[s*.552,2.412,-.481,.127],[...bend.toArray(),.104],
      [s*.931*scale,3.126,-.683,.103],[...wrist.toArray(),.104]
    ],9);
    for(let i=0;i<points.length;i++){
      const rows=Array.from({length:6},(_,k)=>{
        const t=k*.2;
        return [...ray(i,t).toArray(),lerp(i===0?.102:.063,i===0?.008:.017,t)];
      });
      sweep(tag+(i?'rib-'+(i-1):'upper-blade'),'body',i===0?metal:rim,rows,7);
      if(!i)continue;
      surface(tag+'membrane-'+i,'dark',membrane,6,7,(u,v,x,y)=>{
        const t=.023+.977*v,a=ray(i-1,t),b=ray(i,t);
        const p=a.lerp(b,u),stretch=sin(PI*u);
        // Folds taper into the single wrist. No coplanar faces or
        // repeated vertices at the crest. The dark edge meets the ribs.
        p.y+=stretch*t*t*(i===1?.101:.281);
        p.z-=stretch*(.176*sin(PI*t)+.132*t);
        p.x-=stretch*s*(i===1?.174:.027)*t*t;
        const shade=(.427+.573*stretch)*(1-.29*sin(PI*t));
        return [...p.toArray(),(i===2&&x===3&&y===6)?1:shade];
      });
    }
    sweep(tag+'talon','body',metal,[
      [...wrist.clone().lerp(bend,.17).toArray(),.077],[...wrist.toArray(),.097],
      [wrist.x+.03*s,wrist.y+.163,wrist.z-.053,.076],
      [wrist.x+.21*s,wrist.y+(dark?.493:.354),wrist.z-.227,.007]
    ],8);
    if(dark)for(let i=0;i<3;i++){
      const start=ray(0,.176+i*.274);
      sweep(tag+'edge-spike-'+i,'body',metal,[
        [...start.toArray(),.076],[start.x+.053*s,start.y+.183,start.z-.114,.061],
        [start.x+.127*s,start.y+.346,start.z-.266,.009]
      ],7);
    }
  }
}

// The city casts the same local sculpt as the Duel without loading the
// monster gallery. Other anatomical profiles share the loft and sweep tools.
export function drakeTools(build){
  const {part,sphere,cone}=build;
  // Closed varying cross-sections narrow the long illustrated snout in both
  // width and height, rather than extruding a constant-width sagittal outline.
  const skullLoft=(sections,radial=12)=> {
    const positions=[],uv=[],indices=[],stride=radial+1;
    for(let row=0;row<sections.length;row++) {
      const [z,y,width,height]=sections[row];
      for(let col=0;col<=radial;col++) {
        const a=col*Math.PI*2/radial;positions.push(Math.cos(a)*width,y+Math.sin(a)*height,z);uv.push(col/radial,row/(sections.length-1));
        if(row<sections.length-1&&col<radial) {
          const a=row*stride+col,b=a+stride;indices.push(a,a+1,b,a+1,b+1,b);
        }
      }
    }
    for(const [row,sign] of [[0,-1],[sections.length-1,1]]) {
      const [z,y]=sections[row],center=positions.length/3;positions.push(0,y,z);uv.push(.5,.5);
      for(let col=0;col<radial;col++) {
        const a=row*stride+col,b=a+1;indices.push(...(sign<0?[center,b,a]:[center,a,b]));
      }
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
    const normals=geometry.attributes.normal;
    for(let row=0;row<sections.length;row++) {
      const a=row*stride,b=a+radial,n=new THREE.Vector3().fromBufferAttribute(normals,a).add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);
    }
    return geometry;
  };

  // Radius at each control point makes the tip of a horn, lock, claw or fold
  // an extension of the same closed surface. One shared ring per station keeps
  // the silhouette smooth across the seam and during joint transforms.
  function sweep(name, material, rows, tint, radial = 8, segments = (rows.length - 1) * 3) {
    const path = new THREE.CatmullRomCurve3(rows.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const frames = path.computeFrenetFrames(segments, false);
    const positions = [], uv = [], indices = [];
    const center = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      path.getPointAt(t, center);
      // Interpolate radii in the same curve parameter as the control points.
      const u = path.getUtoTmapping(t) * (rows.length - 1);
      const j = Math.min(Math.floor(u), rows.length - 2);
      const r = THREE.MathUtils.lerp(rows[j][3], rows[j + 1][3], u - j);
      for (let k = 0; k < radial; k++) {
        const a = 2 * Math.PI * k / radial;
        v.copy(center).addScaledVector(frames.normals[i], r * Math.cos(a))
          .addScaledVector(frames.binormals[i], r * Math.sin(a));
        positions.push(v.x, v.y, v.z);
        uv.push(k / radial, t);
        if (i === segments) continue;
        const m = i * radial + k, n = i * radial + (k + 1) % radial;
        indices.push(m, n, m + radial, n, n + radial, m + radial);
      }
    }
    for (const i of [0, segments]) {
      const c = positions.length / 3;
      positions.push(...path.getPointAt(i / segments).toArray());
      uv.push(.5, .5);
      for (let k = 0; k < radial; k++) {
        const m = i * radial + k, n = i * radial + (k + 1) % radial;
        indices.push(...(i ? [c, m, n] : [c, n, m]));
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.userData.lodSweep = { radial, rows: segments + 1, cap: true, interpolated: segments >= 2 * (rows.length - 1) };
    geometry.computeVertexNormals();
    part(name, geometry, material, [0, 0, 0], undefined, undefined, tint);
  }

  // Align a torus with the tangent of its underlying articulated section.
  function band(name, material, center, normal, radius, gauge, tint, segments = 16) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal.clone().normalize());
    const geometry = new THREE.TorusGeometry(radius, gauge, 5, segments);
    geometry.applyQuaternion(q);
    part(name, geometry, material, center, undefined, undefined, tint);
  }

  // Surface and landmarks use the same head-local frame. Each of the
  // three skulls rotates around its own point on the shared horizontal
  // jaw hinge, with no translation of the hinge during an attack.
  function cranialFrame(x, y, z, yaw, pitch, scale) {
    const primary = new THREE.Matrix4().makeTranslation(0,y,z)
      .multiply(new THREE.Matrix4().makeRotationX(pitch))
      .scale(new THREE.Vector3(scale,scale,scale))
      .multiply(new THREE.Matrix4().makeTranslation(0,-2.91,-.36));
    const offset = [x,0,0], rotation = [0,yaw,0];
    const matrix = new THREE.Matrix4().makeTranslation(...offset)
      .multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(primary);
    return {
      point: (u,v,w) => new THREE.Vector3(u,v,w).applyMatrix4(matrix).toArray(),
      shell: (name, material, sections, color, sides=12) => {
        const geometry = skullLoft(sections,sides).applyMatrix4(primary);
        part(name,geometry,material,offset,undefined,rotation,color);
      }
    };
  }

  function armoredDrake(profile){
    const black = profile.anatomy === 'spiked-black-dragon';
    const plate = black ? '#787089' : '#d5f3ff';
    const tooth = black ? '#aaa6b1' : '#f0f5f2';
    drakeBody(profile,build);
    drakeWings(profile,build);
    const ink = black ? '#100e20' : '#235176';
    const highlight = black ? '#c1bad5' : '#ddf6ff';
    const neck = black
      ? [[0,1.926,-.02,.294],[.273,2.282,-.051,.257],[.443,2.759,.046,.212],
          [.299,3.105,.163,.208],[-.026,3.13,.316,.206]]
      : [[0,1.942,-.032,.286],[.269,2.294,-.091,.217],[.334,2.582,-.087,.192],
          [.237,2.968,.028,.189],[-.036,3.132,.293,.176]];
    const spine = new THREE.CatmullRomCurve3(neck.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    sweep('dragon-continuous-swept-neck','body',neck,profile.body,14,28);
    for (let i=1;i<=8;i++) {
      const t=.105*i, u=t*4, j=Math.floor(u);
      const r=THREE.MathUtils.lerp(neck[j][3],neck[j+1][3],u-j);
      band('neck-collar-' + i,'accent',spine.getPoint(t).toArray(),spine.getTangent(t),r,.024,i%2?plate:ink);
      if (black || i%2===0) {
        const [x,y,z] = spine.getPoint(t).toArray();
        sweep('spine-' + i,'body',[[x+.108,y,z-.094,.081],[x+.262,y+.081,z-.141,.065],
          [x+.329,y+.271,z-.349,.006]],plate);
      }
    }
    const end = black ? 1.39 : 1.267;
    const fall = black ? .72 : .41;
    const skullFrame=getArmoredDrakeHeadFrame(profile);
    const { point: snout, shell } = cranialFrame(...skullFrame.origin,skullFrame.yaw,skullFrame.pitch,skullFrame.scale);
    build.emitter?.(snout(0,2.968-.46*fall,end-.094));
    const head = (name, material, sections, color) => shell(name,material,sections,color,16);
    head('dragon-head-0','body',[[.039,3.13,.201,.191],[.326,3.177,.288,.231],
      [.681,3.15,.228,.137],[.998,3.108,.166,.094],[end-.071,3.046,.127,.081],
      [end,2.961,.061,.034]],black?'#302b42':'#6aaed5');
    head('jaw-0','body',[[.368,2.928,.149,.084],[.625,2.877-fall*.16,.184,.087],
      [.911,2.866-fall*.74,.139,.092],[end-.219,2.88-fall,.106,.064],
      [end-.091,2.94-fall,.044,.027]],profile.body);
    head('jaw-dragon-mouth-lining','dark',[[.495,2.971,.154,.046],[.635,2.913-fall*.16,.165,.074],
      [.894,2.943-fall*.74,.132,.069],[end-.216,2.946-fall,.086,.037]], black ? '#833851' : '#6d415e');
    sphere('dragon-muzzle-0','body',snout(0,3.013,end-.021),[.077,.086,.071],1,plate);
    // The centreline is a projecting hooked blade on the dark skull, and a
    // continuous, rear-swept casque on the pale illustration.
    if (black) {
      sweep('dragon-hooked-nasal-blade','body',[[...snout(0,3.141,.968),.07],
        [...snout(0,3.14,1.31),.089],[...snout(0,3.069,1.532),.055],
        [...snout(0,2.871,1.692),.004]],'#928ca3',10);
      sweep('dragon-single-crown-spike','body',[[...snout(0,3.169,1.1),.072],
        [...snout(0,3.375,1.054),.049],[...snout(0,3.581,.971),.006]],plate);
    } else {
      sweep('dragon-ivory-crown-blade','body',[[...snout(0,3.01,end),.036],
        [...snout(0,3.286,.802),.109],[...snout(0,3.429,.178),.105],
        [...snout(0,3.538,-.267),.072],[...snout(0,3.627,-.758),.005]],plate,12,16);
    }
    for (const side of [-1, 1]) {
      const s = side;
      sweep('dragon-recessed-lateral-ridge-' + s,'dark',[[...snout(s*.124,3.055,end-.111),.007],
        [...snout(s*.209,3.124,.776),.019],[...snout(s*.293,3.126,.367),.018],
        [...snout(s*.456,3.207,-.134),.006]],ink);
      sweep('dragon-chiseled-lip-' + s,'body',[[...snout(s*.091,2.968,end-.023),.013],
        [...snout(s*.178,3.05,.814),.03],[...snout(s*.232,3.049,.463),.031],
        [...snout(s*.338,3.052,.133),.008]],highlight);
      sweep('dragon-armored-temple-' + s,'body',[[...snout(s*.151,3.197,.941),.039],
        [...snout(s*.23,3.282,.546),.078],[...snout(s*.256,3.325,.135),.098],
        [...snout(s*.318,3.438,-.342),.029],[...snout(s*.376,3.475,-.628),.007]],black?'#514c64':'#8fc5e1');
      sweep('jaw-dragon-inner-gum-' + s,'dark',[[...snout(s*.146,2.951,.559),.033],
        [...snout(s*.154,2.886-fall*.47,.799),.027],[...snout(s*.085,2.955-fall,end-.162),.009]],'#a24f67');
      sphere('dragon-eye-socket-' + s,'dark',snout(s*.239,3.195,.584),[.104,.087,.134],1,ink);
      sphere('dragon-eye-0-' + s,'eye',snout(s*.266,3.193,.622),[.087,black?.045:.073,.124],1,profile.eye);
      sphere('dragon-eye-pupil-' + s,'dark',snout(s*.317,3.192,.659),[.038,.047,.043],0,'#071b2b');
      sphere('dragon-eye-glint-' + s,'eye',snout(s*.334,3.216,.695),[.021,.016,.017],0,'#f6f8ff');
      for (let i=0; i<7; i++) {
        const x=.183-.014*i, z=.585+.092*i;
        const h=3.037-.008*i;
        cone('fang-0-' + s + '-' + i,'accent',snout(s*x,h-.057,z),[.031,.136,.037],[Math.PI,0,-s*.19],tooth);
      }
      for (let i=0; i<5; i++) {
        const k=i/4, x=.143-.044*k, z=.658+k*(end-.876), y=2.958-fall*(.21+.732*k);
        sweep('jaw-dragon-fang-' + s + '-' + i,'accent',[[...snout(s*x,y-.033,z),.036],
          [...snout(s*x,y+.038,z+.031),.029],[...snout(s*x,y+.103,z+.017),.004]],tooth,6);
      }
      sweep('dragon-long-ridged-nasal-armor-' + s,'accent',[[...snout(s*.176,3.312,.073),.066],
        [...snout(s*.132,3.297,.573),.058],[...snout(s*.095,3.21,.946),.034],
        [...snout(s*.024,3.063,end),.016]],plate);
      sweep('dragon-swept-eye-brow-' + s,'body',[[...snout(s*.181,3.246,.84),.036],
        [...snout(s*.247,3.257,.566),.049],[...snout(s*.313,3.31,.124),.061],
        [...snout(s*.411,3.447,-.351),.011]],plate);
      sweep('dragon-horn-0-' + s,'body',[[...snout(s*.128,3.223,.423),.101],
        [...snout(s*.204,3.481,black?.432:.016),.074],[...snout(s*.269,black?3.771:3.5,black?.215:-.708),.008]],plate);
      sweep('dragon-long-swept-occipital-fin-' + s,'body',[[...snout(s*.166,3.036,.751),.033],
        [...snout(s*.237,3.071,.314),.093],[...snout(s*.436,3.226,-.069),.056],
        [...snout(s*.594,3.384,-.477),.008]],plate);
      for (let i=0; i<(black?3:2); i++) {
        sweep('dragon-cheek-fin-' + s + '-' + i,'body',[[...snout(s*.181,3.06+i*.088,.341),.085],
          [...snout(s*.413,3.017+i*.122,.042),.083],[...snout(s*(.522+i*.108),3.045+i*.174,-.515),.005]],profile.body);
      }
      sweep('jaw-dragon-long-lower-mandible-' + s,'body',[[...snout(s*.146,2.917,.381),.077],
        [...snout(s*.201,2.792,.667),.047],[...snout(s*.116,2.854-fall,end-.214),.056],
        [...snout(s*.045,2.93-fall,end-.091),.021]],plate);
      sphere('dragon-sculpted-nostril-' + s,'dark',snout(s*.091,3.097,end-.104),[.022,.018,.033],0,ink);
      // Each wrist reaches a different distance towards the viewer. Retain
      // solid palm-to-finger contact across the full spread of the knuckles.
      const reach = s === 1 ? .24 : -.065;
      const lift = s === 1 ? .184 : .026;
      const elbow = [s*.801,1.473+lift,.556+reach];
      const palm = [s*.701,1.157+lift,1.161+reach];
      sweep('dragon-arm-' + s,'body',[[s*.472,1.932,.152,.168],[s*.64,1.764+lift*.5,.373,.172],
        [...elbow,.123]],profile.body,10);
      sphere('dragon-arm-' + s + '-elbow','accent',elbow,[.179,.18,.18],1,ink);
      sweep('dragon-wrist-' + s,'body',[[...elbow,.142],[s*.786,1.335+lift,.86+reach,.174],
        [...palm,.111]],black?'#393649':'#83b8d3',10);
      sweep('dragon-forearm-ridge-' + s,'body',[[s*.917,1.531+lift,.455+reach,.006],
        [s*.953,1.405+lift,.749+reach,.049],[s*.822,1.207+lift,1.117+reach,.011]],plate);
      band('dragon-wrist-cuff-' + s,'accent',[s*.735,1.205+lift,1.077+reach],
        new THREE.Vector3(-s*.1,-.32,.594),.126,.023,plate,12);
      sphere('dragon-rounded-claw-knuckle-' + s,'body',palm,[.257,.176,.198],1,profile.body);
      sweep('foreclaw-opposable-' + s,'body',[[s*.574,1.134+lift,1.22+reach,.089],
        [s*.433,1.063+lift,1.293+reach,.054],[s*.401,.907+lift,1.338+reach,.008]],tooth);
      for (let i=0; i<3; i++) {
        const x=s*.708+(i-1)*.16, y=1.168+lift-Math.abs(1-i)*.043, z=1.238+reach;
        sweep('foreclaw-' + s + '-' + i,'accent',[[x,y,z,.082],[x+.037*s,y-.029,z+.219,.091],
          [x+.026*s,y-.213,z+.413,.057],[x-.043*s,y-.372,z+.447,.006]],tooth);
        sweep('dragon-hinged-knuckle-' + s + '-' + i,'body',[[x,y+.058,z-.108,.047],
          [x+.026*s,y+.047,z+.084,.076],[x+.059*s,y+.011,z+.224,.034]],black?'#535068':'#83bad6',7);
      }
      if (black) {
        sweep('dragon-shoulder-hook-' + s,'body',[[s*.627,2.076,.086,.134],[s*.867,2.257,.201,.075],
          [s*.953,2.509,.297,.016]],plate);
        sweep('dragon-elbow-spur-' + s,'body',[[...elbow,.113],[s*1.026,elbow[1]+.102,elbow[2],.087],
          [s*1.173,elbow[1]+.398,elbow[2]-.047,.009]],plate);
      } else {
        sweep('dragon-shoulder-blade-' + s,'body',[[s*.428,1.835,.203,.145],[s*.579,2.057,.275,.117],
          [s*.721,2.363,.242,.007]],plate);
      }
      sweep('dragon-plated-knee-' + s,'body',[[s*.666,1.015,.026,.13],[s*.749,.812,.161,.161],
        [s*.682,.547,.397,.088],[s*.637,.412,.631,.006]],black?'#3c3a53':'#76a7cb');
    }
    return true;
  }

  return {skullLoft,sweep,band,cranialFrame,armoredDrake};
}
