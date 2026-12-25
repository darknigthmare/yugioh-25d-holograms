import * as THREE from 'three';
import { createTokenGeometryTools } from './HologramTokenGeometry.js';

const sides = [-1, 1];
const TAU = Math.PI * 2;
const shell = '#36516e', dark = '#182338', silver = '#cedfec', gold = '#ffbf57';
const cyan = '#4efaff', amber = '#ffcd56', violet = '#ac70fa', rose = '#ff509c';

// Original mechanical forms for native variants with no dedicated illustration.
// No textures, animation callbacks, per-part materials or gameplay data.
export function buildTokenCircuitAnatomy(profile, helpers) {
  const variant = profile.tokenVisual?.variant;
  const anatomy = profile.tokenAnatomy;
  if (anatomy !== 'network' && anatomy !== 'clock' && anatomy !== 'cyber-polyhedron') return false;
  const { part, rod, box, ring } = helpers;
  const { roundedSolid, taperedCurve, curvedSheet } = createTokenGeometryTools(helpers);
  function disc(name, material, position, radius, depth, tint, segments = 24) {
    part(name, new THREE.CylinderGeometry(radius,radius,depth,segments), material, position, undefined, [Math.PI/2,0,0], tint);
  }
  function jewel(name, position, scale, tint, rotation) {
    part(name, new THREE.OctahedronGeometry(1), 'eye', position, scale, rotation, tint);
  }
  function bezel(name, position, radius, tube, tint) {
    part(name, new THREE.TorusGeometry(radius,tube,6,24), 'accent', position, undefined, undefined, tint);
  }
  function lens(name, center, radius, tint) {
    const [x,y,z] = center;
    disc(`${name}-socket`, 'dark', center, radius, radius*.75, dark, 12);
    disc(`${name}-iris`, 'eye', [x,y,z+radius*.43], radius*.66, radius*.16, tint, 12);
    bezel(`${name}-rim`, [x,y,z+radius*.4], radius*.88, radius*.1, silver);
  }

  if (anatomy === 'clock') {
    const y = 1.85;
    disc('token-clock-case', 'dark', [0,y,-.035], .82, .39, shell, 40);
    disc('token-clock-face', 'body', [0,y,.185], .735, .068, '#e4eee9', 40);
    bezel('token-clock-rim', [0,y,.175], .77, .074, gold);
    bezel('token-clock-rear-band', [0,y,-.2], .773, .053, gold);
    bezel('token-clock-inner-dial', [0,y,.225], .435, .012, shell);
    for (let i=0; i<60; i++) {
      const a = TAU*i/60, hour = i%5 === 0;
      const radius = hour ? .588 : .646;
      box(hour ? `token-clock-hour-marker-${i/5}` : `token-clock-minute-${i}`, 'dark',
        [Math.sin(a)*radius,y+Math.cos(a)*radius,.23], [hour ? .046 : .018,hour ? .154 : .048,.016], [0,0,-a], dark);
      if (i%15 === 0) jewel(`token-clock-cardinal-${i}`, [Math.sin(a)*.5,y+Math.cos(a)*.5,.245], [.035,.045,.021], '#b74724', [0,0,-a]);
    }
    for (const [name, length, angle, tint, z] of [['short',.44,.99,shell,.268],['long',.601,-.68,dark,.319]]) {
      roundedSolid(`token-clock-${name}-hand`, 'dark', [[-.027,-.13],[-.041,length-.1],[0,length],[.041,length-.1],[.027,-.13]], .029, [0,y,z], [0,0,angle], tint, .006);
    }
    rod('token-clock-seconds', 'accent', [-.08,y+.12,.35], [.34,y-.46,.35], .017,.012,'#dd4327');
    lens('token-clock-pivot', [0,y,.358], .095, amber);
    // Openwork on the reverse and a bridge supporting the pendulum.
    for (const [index,x,dy,r,n] of [[0,-.24,.12,.34,16],[1,.29,-.18,.226,11]]) {
      bezel(`token-clock-wheel-${index}`, [x,y+dy,-.296], r, .043, gold);
      disc(`token-clock-axle-${index}`, 'accent', [x,y+dy,-.29], .077,.157,silver);
      for (let i=0;i<n;i++) {
        const a = TAU*i/n;
        box(`token-clock-tooth-${index}-${i}`, 'accent', [x+Math.sin(a)*r,y+dy+Math.cos(a)*r,-.298], [.061,.131,.068], [0,0,-a], gold);
      }
      for (let i=0;i<5;i++) {
        const a = TAU*i/5;
        rod(`token-clock-spoke-${index}-${i}`, 'accent', [x,y+dy,-.296], [x+Math.sin(a)*r,y+dy+Math.cos(a)*r,-.296], .021,.036,gold);
      }
    }
    for (const side of sides) {
      for (let i=0;i<3;i++) {
        const x = side*(.67-i*.035);
        curvedSheet(`wing-${side}-clock-fin-${i}`, 'accent', [[0,0],[side*.26,.27],[side*(.87-i*.11),.58],[side*(.66-i*.085),.16],[side*.32,-.024],[0,-.16]], .082,
          [x,2.14-i*.245,-.04], [0,side*.24,0], i===1 ? '#40c7ca' : '#90e2e6', {camber:.09,curl:-.12,subdivisions:1});
      }
    }
    rod('token-clock-crown-stem', 'accent', [0,2.57,0], [0,2.82,0], .09,.115,gold);
    bezel('token-clock-bow', [0,2.96,0], .168,.042,gold);
    rod('token-clock-pendulum', 'accent', [0,1.16,0], [.166,.56,0], .059,.047,gold);
    lens('token-clock-bob', [.166,.56,0], .202, amber);
    return true;
  }

  if (anatomy === 'network' && variant === 'spool') {
    rod('token-spool-barrel', 'dark', [0,1.04,0], [0,2.4,0], .52,.52,shell);
    for (const side of sides) {
      const y = 1.72+side*.67;
      part(`token-spool-flange-${side}`, new THREE.CylinderGeometry(.769,.769,.153,24), 'body', [0,y,0], undefined, undefined, silver);
      rod(`token-spool-hub-${side}`, 'dark', [0,y,0], [0,y+side*.26,0], .33,.214,dark);
      ring(`token-spool-flange-inlay-${side}`, 'accent', [0,y,0], .767, undefined, .031, gold);
      part(`token-spool-connector-${side}`, new THREE.TorusGeometry(.253,.022,4,16), 'eye', [0,y+side*.195,0], undefined, [Math.PI/2,0,0], cyan);
      const path = [[0,y-side*.13,-.56],[-side*.58,y-side*.19,-.44],[-side*1.08,y-side*.24,-.09],[-side*.95,y+side*.32,-.09],[-side*.625,y+side*.52,.12]];
      taperedCurve(`token-spool-lead-${side}`, 'body', path, .058,.045,side>0 ? '#309de6' : '#6eeee3', 22, 7);
      lens(`token-spool-plug-${side}`, path.at(-1), .145, side>0 ? amber : cyan);
    }
    // Two interleaved winding paths. The pitch leaves a small shadow groove.
    for (const side of sides) {
      const winding = Array.from({length:49}, (_,i) => {
        const a = Math.PI+i*TAU/16;
        return [Math.sin(a)*.56,1.18+i*.926/48+(side+1)*.077,Math.cos(a)*.56];
      });
      taperedCurve(`token-spool-winding-${side}`, 'accent', winding, .069,.069,side>0 ? '#309de6' : '#6eeee3', 54, 6);
    }
    return true;
  }

  if (anatomy === 'network' && variant === 'cynet') {
    const y = 1.72;
    part('token-cynet-hub', new THREE.DodecahedronGeometry(.565), 'body', [0,y,0], undefined, [.38,.15,0], shell);
    lens('token-cynet-heart', [0,y,.486], .345, cyan);
    disc('token-cynet-pupil', 'dark', [0,y,.671], .14,.021,shell,6);
    disc('token-cynet-glint', 'eye', [-.038,y+.04,.69], .044,.024, '#dbfefe', 8);
    disc('token-cynet-backplate', 'accent', [0,y,-.47], .344,.163,silver,6);
    disc('token-cynet-power', 'eye', [0,y,-.559], .215,.027,cyan,6);
    const node = (i, radius, z) => [radius*Math.sin(i*TAU/6), y+radius*Math.cos(i*TAU/6), z];
    for (let i=0;i<6;i++) {
      const z = i%2 ? .32 : -.32;
      const hub = node(i,1.04,z);
      rod(`token-cynet-spoke-${i}`, 'body', [0,y,0], hub, .118,.063,silver);
      rod(`token-cynet-outer-rail-${i}`, 'accent', hub, node(i+1,1.04,-z), .039,.039,'#179cea');
      rod(`token-cynet-crosslink-${i}`, 'eye', hub, node(i+2,1.04,z), .015,.015,cyan);
      part(`token-cynet-node-${i}`, new THREE.IcosahedronGeometry(.216), 'body', hub, undefined, [0,0,i*.42], '#2e82ae');
      lens(`token-cynet-port-${i}`, node(i,1.04,z+.182), .116, i%2 ? amber : cyan);
    }
    return true;
  }

  if (anatomy === 'network' && variant === 'link') {
    // Keep the centres on the long axis of the chain so both links still
    // interlock when the pair opens sideways instead of hanging diagonally.
    const cross = profile.tokenVisual.pose === 'cross';
    const axis = cross ? -.174 : .66;
    for (const side of sides) {
      const pos = [side*.506*Math.cos(axis),1.77+side*.506*Math.sin(axis),0];
      const rotation = new THREE.Euler(side*.785+(cross ? .276 : 0), 0, axis, 'ZXY').reorder('XYZ');
      const rot = [rotation.x,rotation.y,rotation.z];
      // Follow each tilted loop with a separate run of luminous traces.
      for (const edge of [-1,1]) {
        const track=Array.from({length:13},(_,i)=>{
          const a=edge*(.744+i*.125);
          return new THREE.Vector3(side*.709*Math.cos(a),.606*Math.sin(a),.156)
            .applyEuler(rotation).add(new THREE.Vector3(...pos)).toArray();
        });
        taperedCurve(`token-link-track-${side}-${edge}`,'eye',track,.029,.012,side>0?cyan:amber,12,6);
        jewel(`token-link-node-${side}-${edge}`,track[9],[.071,.063,.078],'#fcfaf2',rot);
        if (cross) {
          const tip = new THREE.Vector3(side*.644,edge*.481,0).applyEuler(rotation).add(new THREE.Vector3(...pos));
          curvedSheet(`token-link-fin-${side}-${edge}`, 'accent',
            [[0,0],[side*.269,edge*.236],[side*.108,edge*.406],[-side*.242,edge*.166]],
            .076,tip.toArray(),rot,silver,{camber:.11,curl:-.071,subdivisions:1});
          jewel(`token-link-fin-light-${side}-${edge}`,tip.toArray(),[.077,.147,.117],side>0 ? cyan : amber,rot);
        }
      }
      part(`token-link-loop-${side}`, new THREE.TorusGeometry(.596,.144,8,36), 'body', pos, [1.18,1,1], rot, side>0 ? '#2ebbd8' : '#eaa238');
      for (const face of sides) {
        const normal = new THREE.Vector3(0,0,face*.135).applyEuler(rotation);
        part(`token-link-inlay-${side}-${face}`, new THREE.TorusGeometry(.596,.024,5,32), 'eye',
          normal.add(new THREE.Vector3(...pos)).toArray(), [1.18,1,1], rot, side>0 ? cyan : '#fff8c5');
      }
      for (let i=0;i<3;i++) {
        const a = i*.49-.49;
        const p = new THREE.Vector3(side*.7*Math.cos(a),.596*Math.sin(a),0).applyEuler(rotation).add(new THREE.Vector3(...pos));
        part(`token-link-clasp-${side}-${i}`, new THREE.DodecahedronGeometry(.193), 'accent', p.toArray(), undefined, rot, shell);
        jewel(`token-link-light-${side}-${i}`, [p.x,p.y,p.z+.157], [.067,.067,.061], cyan);
      }
    }
    return true;
  }

  if (anatomy === 'network' && variant === 'congester') {
    part('token-congester-nucleus', new THREE.DodecahedronGeometry(.61), 'body', [0,1.72,0], undefined, [.2,0,.24], '#572589');
    lens('token-congester-aperture', [0,1.72,.54], .392, rose);
    part('token-congester-pupil', new THREE.OctahedronGeometry(1), 'dark', [0,1.72,.747], [.106,.242,.062], undefined, dark);
    jewel('token-congester-glint', [-.067,1.818,.792], [.043,.063,.034], '#ffebff');
    bezel('token-congester-rear-conduit', [0,1.72,-.425], .4,.044,violet);
    const around = (a, r, z) => [Math.sin(a)*r,1.72+Math.cos(a)*r,z];
    for (let i=0;i<7;i++) {
      const a = i*TAU/7, scale = i%2 ? .91 : 1.09;
      const end = around(a+.51, 1.045*scale, i%2 ? -.19 : .26);
      taperedCurve(`token-congester-feed-${i}`, 'accent', [around(a,.39,-.08),around(a,.84,-.14),around(a+.23,1.16*scale,-.13),end], .087,.045,violet, 15,6);
      part(`token-congester-satellite-${i}`, new THREE.DodecahedronGeometry(.253*scale), 'dark', end, undefined, [.52,a,0], '#532776');
      const [x,y,z] = end;
      for (const face of sides) {
        jewel(`token-congester-flare-${i}-${face}`, [x,y,z+face*.237*scale], [.115,.161,.098], i%2 ? '#b697ff' : rose, [0,0,-a]);
      }
      jewel(`token-congester-mote-${i}`, around(a+.21,1.36*scale,.17), [.042,.102,.046], '#eeb6ff', [0,0,-a]);
    }
    return true;
  }

  if (anatomy === 'cyber-polyhedron' && variant === 'ignister') {
    const y = 1.77;
    const lights = ['#ff3e58','#ffbb31','#53ff8b','#49caff','#c062ff','#faf5ff'];
    part('token-ignister-prism', new THREE.IcosahedronGeometry(.7), 'dark', [0,y,0], [1,1.16,1], [.3,.18,0], '#3b265e');
    for (let i=0;i<6;i++) {
      const a = i*TAU/6;
      const rot = [0,0,-a];
      const pos = [0,y,i%2 ? -.23 : .12];
      const panel = [[-.13,.43],[-.31,.9],[.09,1.36],[.055,.976],[.29,.79],[.19,.425]];
      roundedSolid(`token-ignister-vane-${i}`, 'body', panel, .217, pos, rot, '#604088');
      for (const face of sides) {
        roundedSolid(`token-ignister-inlay-${i}-${face}`, 'eye', [[-.105,.654],[-.224,.89],[.025,1.19],[-.03,.9],[.117,.804]], .032, [0,y,pos[2]+face*.114], rot, lights[i], .009);
      }
      jewel(`token-ignister-spark-${i}`, [.81*Math.sin(a+.5),y+.81*Math.cos(a+.5),.42], [.059,.109,.064], lights[i], rot);
    }
    lens('token-ignister-core', [0,y,.621], .387, '#c273ff');
    bezel('token-ignister-collector', [0,y,-.51], .337,.053,violet);
    jewel('token-ignister-rear-spark', [0,y,-.583], [.154,.244,.085], '#e898ff');
    jewel('token-ignister-star', [0,y,.829], [.14,.273,.116], '#fffaec');
    return true;
  }

  if (anatomy === 'cyber-polyhedron' && variant === 'stag') {
    // The shell and mandibles remain split even when viewed from the side.
    part('token-stag-carapace', new THREE.SphereGeometry(1,18,12), 'dark', [0,1.38,0], [.67,.91,.49], undefined, dark);
    part('token-stag-head', new THREE.DodecahedronGeometry(.53), 'body', [0,2.13,.099], [1,.76,.82], undefined, shell);
    for (const side of sides) {
      const s = x => side*x;
      part(`token-stag-shell-${side}`, new THREE.SphereGeometry(1,14,10), 'body', [s(.317),1.29,.24], [.348,.807,.341], [0,0,s(-.16)], '#478f77');
      taperedCurve(`token-stag-shell-seam-${side}`, 'accent', [[s(.217),.66,.434],[s(.285),1.21,.579],[s(.37),1.62,.556],[s(.417),1.94,.445]], .033,.019,gold, 15,7);
      for (let i=0;i<3;i++) {
        const y = 1.58-i*.282;
        const x = .545-i*.041;
        jewel(`token-stag-spot-${side}-${i}`, [s(x),y,.516], [.049,.095,.034], '#affaa1', [0,0,s(-.41)]);
        taperedCurve(`token-stag-abdomen-${side}-${i}`, 'accent', [[0,y-.29,-.47],[s(.36),y-.24,-.39],[s(.575),y-.08,-.16]], .04,.016,'#4db699', 10,5);
      }
      const mandible = [[s(.2),2.26,.21],[s(.54),2.57,.248],[s(.583),2.99,.35],[s(.319),3.326,.39]];
      taperedCurve(`token-stag-mandible-${side}`, 'accent', mandible, .154,.013,gold, 20,8);
      rod(`token-stag-fork-${side}`, 'accent', [s(.575),2.753,.29], [s(.228),2.887,.32], .109,.009,gold);
      jewel(`token-stag-eye-${side}`, [s(.225),2.16,.487], [.145,.063,.038], amber, [0,0,s(.27)]);
      for (let i=0;i<3;i++) {
        const y = 1.76-i*.29, x = [.81,1.089,.88][i];
        const joint = [s(x),y+.116-i*.087,.084];
        rod(`token-stag-leg-${side}-${i}`, 'body', [s(.43),y,0], joint, .107,.068,shell);
        rod(`token-stag-tarsus-${side}-${i}`, 'accent', joint, [s(x+.293-i*.102),y-.155-i*.227,.27], .093,.011,gold);
        part(`token-stag-joint-${side}-${i}`, new THREE.IcosahedronGeometry(.12), 'dark', joint, undefined, undefined, dark);
      }
    }
    return true;
  }
  return false;
}
