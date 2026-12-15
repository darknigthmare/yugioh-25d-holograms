import * as THREE from 'three';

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
  const sculptedPlate=(name,material,vertices,position,depth=.045,tint,rotation)=> {
    const shape=new THREE.Shape();vertices.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:2,steps:1});
    geometry.translate(0,0,-depth/2);part(name,geometry,material,position,undefined,rotation,tint);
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

  if (profile.id === 'stone-soldier') {
    const stone = '#718186', edge = '#abb8bc', shadow = '#373e48';
    const granite = '#535865', graphite = '#242331';
    // Narrow incisions alternate the lit flank and the dark core of a cut.
    // The grooves are attached to the same moving part as the stone below.
    const chisel=(name,x,y,z,h,slant) => {
      sweep(name,'dark',[[x,y,z,.002],[x+slant,y-h*.51,z,.009],
        [x+slant*.4,y-h*.72,z,.005],[x+slant*1.3,y-h,z,.002]],graphite,5,5);
      rod(name+'-rim','body',[x+.009,y,z],[x+.009+slant,y-h*.51,z],.003,.005,edge);
    };
    sculptedPlate('stone-broad-carved-block-torso', 'body',
      [[-.74,.47],[-.55,-.43],[-.34,-.59],[.34,-.59],[.55,-.43],[.74,.47],[0,.66]], [0,2.04,0], .75, stone);
    box('stone-heavy-angular-waist', 'body', [0,1.29,0], [1.03,.35,.69], undefined, shadow);
    sculptedPlate('stone-angular-helmet-shell', 'body', [[-.235,-.2],[-.275,.11],[-.19,.32],[.18,.32],[.26,.11],[.22,-.2]],
      [0,2.737,.19], .38, stone);
    box('stone-recessed-dark-face-visor', 'dark', [0,2.803,.403], [.41,.129,.065], undefined, '#142427');
    sculptedPlate('stone-carved-lower-jaw-guard', 'body', [[-.19,.08],[.19,.08],[.14,-.085],[-.135,-.085]],
      [0,2.683,.411], .092, edge);
    box('stone-helmet-central-forehead-block', 'body', [0,2.98,.396], [.244,.151,.17], undefined, edge);
    sculptedPlate('stone-helmet-dark-gorget','dark',[[-.371,.136],[-.249,-.196],[0,-.273],
      [.249,-.196],[.371,.136],[0,.261]],[0,2.604,.29],.189,granite);
    box('stone-visor-upper-lintel','body',[0,2.882,.449],[.467,.047,.061],undefined,edge);
    box('stone-visor-lower-ridge','dark',[0,2.71,.447],[.356,.03,.046],undefined,shadow);
    sculptedPlate('stone-belt-central-shield','body',[[-.171,.184],[-.137,-.11],[0,-.201],
      [.137,-.11],[.171,.184]],[0,1.163,.353],.142,granite);
    for(let i=0;i<5;i++) chisel('stone-belt-fissure-' + i,.057*(i-2),1.252,.435,.155-.021*(i%3),.007);
    for (let i = 0; i < 3; i++) box('stone-brow-notch-' + i, 'dark', [i * .075 - .075,2.947,.484], [.016,.071,.012], undefined, shadow);
    for (const s of [-1,1]) {
      const at = (x,y,z) => [s*x,y,z];
      sculptedPlate('stone-large-angular-shoulder-' + s, 'body',
        [[s*-.2,-.26],[s*-.34,.22],[s*.21,.43],[s*.48,.25],[s*.39,-.24]], at(.779,2.361,0), .67, stone, [0,s*.13,s*.04]);
      sculptedPlate('stone-collar-raised-guard-' + s,'body',[[s*-.123,.194],[s*.103,.225],
        [s*.206,.014],[s*-.074,-.251],[s*-.172,-.116]],at(.257,2.603,.283),.235,stone);
      sculptedPlate('stone-shoulder-bevel-' + s,'body',[[s*-.259,.086],[s*.186,.289],
        [s*.407,.186],[s*.351,-.071],[s*-.023,-.067]],at(.806,2.441,.303),.081,
        '#859597',[0,s*.13,s*-.07]);
      sculptedPlate('stone-shoulder-shadow-' + s,'dark',[[s*-.229,.064],[s*.371,.071],
        [s*.285,-.092],[s*-.119,-.137]],at(.824,2.227,.274),.108,shadow,[0,s*.13,s*-.07]);
      for(let i=0;i<4;i++) {
        const x=.723+.121*i;
        chisel('stone-shoulder-chip-' + s + '-' + i,s*x,2.552+.107*(i%2),.367-.016*i,
          .127+.045*(i%3),s*.022);
      }
      // The printed tubes open towards the viewer and down past the collar.
      const mouth = at(.389,2.44,.531), rear = at(.714,3.129,-.127);
      const axis = new THREE.Vector3(...mouth).sub(new THREE.Vector3(...rear)).normalize();
      const inset = new THREE.Vector3(...mouth).addScaledVector(axis,.011).toArray();
      rod('stone-long-hollow-neck-cylinder-' + s, 'body', mouth, rear, .161, .116, stone);
      rod('stone-dark-cylinder-opening-' + s, 'dark', mouth, inset, .133, .133, '#212933');
      band('stone-cylinder-bevel-' + s, 'body', inset, axis, .138, .031, edge, 10);
      for(let i=0;i<3;i++) {
        const t=[.09,.149,.813][i];
        const collar=new THREE.Vector3(...mouth).lerp(new THREE.Vector3(...rear),t);
        band('stone-pipe-socket-' + s + '-' + i,'body',collar.toArray(),axis,
          .162-.045*t,i===1?.021:.012,i===1?edge:shadow,10);
      }
      sweep('stone-tube-seam-' + s,'dark',[[s*.538,2.566,.465,.005],
        [s*.696,2.855,.247,.009],[s*.849,3.195,-.074,.004]],shadow,5);
      sphere('stone-rounded-tube-end-' + s, 'body', rear, [.117,.117,.117], 1, stone);
      box('upper-arm-' + s + '-stone-segment', 'body', at(.931,1.99,.037), [.41,.6,.47], [0,0,s*-.19], stone);
      sculptedPlate('upper-arm-' + s + '-stone-angular-cuff','body',
        [[-.219,.152],[.221,.152],[.237,-.113],[.154,-.231],[-.123,-.204],[-.218,-.141]],
        at(.908,1.879,.132),.376,granite,[0,0,-s*.275]);
      rod('upper-arm-' + s + '-stone-bevel','body',at(.719,2.003,.345),at(1.151,1.904,.337),.031,.024,edge);
      for(let i=0;i<3;i++) chisel('upper-arm-' + s + '-stone-chip-' + i,s*(.791+i*.076),
        1.954-.023*i,.329,.102+.035*i,s*.028);
      // The opening has a deep black throat and two flat bevels seen from below.
      const edgePoint = (x,y) => new THREE.Vector3(...inset)
        .addScaledVector(axis,.039).addScaledVector(new THREE.Vector3(1,0,0),x)
        .addScaledVector(new THREE.Vector3(0,.711,.714),y).toArray();
      for(const flank of [-1,1]) {
        rod('stone-pipe-upper-flat-' + s + '-' + flank,'body',
          edgePoint(-.091,flank*.101),edgePoint(.091,flank*.101),.024,.024,edge);
        rod('stone-pipe-side-flat-' + s + '-' + flank,'body',
          edgePoint(flank*.101,-.097),edgePoint(flank*.101,.097),.021,.021,granite);
      }
      sweep('stone-temple-shadow-' + s,'dark',[[s*.237,2.961,.422,.008],
        [s*.218,2.808,.482,.021],[s*.147,2.66,.47,.009]],graphite,6);
      sweep('stone-collar-facet-' + s,'body',[[s*.193,2.692,.455,.031],
        [s*.263,2.551,.446,.04],[s*.153,2.459,.42,.028],[s*.017,2.424,.417,.013]],edge,6);
      for(let chip=0;chip<2;chip++)
        chisel('stone-pipe-cut-' + s + '-' + chip,s*(.494+.108*chip),2.757+.189*chip,
          .482-.164*chip,.096,.017*s);
      const elbow = at(.846,1.797,.212);
      // Two separate depth planes keep the crossed wrists clear of one another.
      const wrist = s > 0 ? [.115,1.574,.957] : [.359,1.741,.613];
      const center = new THREE.Vector3(...elbow).lerp(new THREE.Vector3(...wrist),.5);
      const arm = new THREE.Vector3(...wrist).sub(new THREE.Vector3(...elbow));
      const block = new THREE.BoxGeometry(.413, arm.length(), .367);
      block.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),arm.normalize()));
      part('gauntlet-' + s + '-stone-heavy-forearm', block, 'body', center.toArray(), undefined, undefined, s > 0 ? stone : edge);
      const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),arm);
      for(let i=0;i<3;i++) {
        const bevel=new THREE.BoxGeometry(.451,i===1?.109:.039,.404).applyQuaternion(rotation);
        const point=new THREE.Vector3(...elbow).lerp(new THREE.Vector3(...wrist),[.113,.736,.831][i]);
        part('gauntlet-' + s + '-stone-wrist-cuff-' + i,bevel,'body',point.toArray(),
          undefined,undefined,i===1?granite:shadow);
      }
      box('hand-' + s + '-stone-opposed-thumb','body',[wrist[0]+s*.138,wrist[1]+.077,wrist[2]+.117],
        [.123,.207,.142],[0,0,-.217],stone);
      box('hand-' + s + '-stone-large-closed-fist', 'body', wrist, [.36,.423,.36], [0,0,-.47], stone);
      for (let i = 0; i < 4; i++) {
        const k = i - 1.5, id = 'hand-' + s + '-stone-carved-finger-';
        const pos = [wrist[0]+k*.047,wrist[1]+k*.092,wrist[2]+.164];
        box(id + i, 'body', pos, [.363,.097,.111], [0,0,-.47], edge);
        chisel(id + 'chip-' + i,pos[0]-.073+.049*(i%3),pos[1]+.028,pos[2]+.052,.044,.008);
        box(id + 'seam-' + i, 'dark', [pos[0],pos[1]-.04,pos[2]+.045], [.301,.014,.015], [0,0,-.47], shadow);
      }
      sculptedPlate('stone-hip-angular-plate-' + s,'body',
        [[-.219,.115],[-.142,-.134],[.121,-.193],[.271,-.124],[.188,.123]],
        at(.544,1.096,.113),.324,stone,[0,s*.164,s*.362]);
      sculptedPlate('stone-hip-raised-flank-' + s,'body',[[s*-.173,.164],[s*.012,.141],
        [s*.123,-.115],[s*-.047,-.173],[s*-.218,-.122]],at(.712,1.123,.207),
        .261,granite,[0,s*.19,s*-.487]);
      rod('stone-lower-abdominal-shadow-' + s,'dark',at(.013,1.396,.389),at(.628,1.403,.315),
        .026,.055,graphite);
      rod('stone-lower-abdominal-lip-' + s,'body',at(.013,1.452,.391),at(.584,1.462,.337),
        .024,.036,edge);
      sculptedPlate('stone-face-bevel-' + s,'body',[[s*-.051,.145],[s*.005,.187],
        [s*.092,.025],[s*.079,-.097],[s*-.024,-.168]],at(.187,2.793,.389),.097,stone);
      box('stone-large-block-thigh-' + s, 'body', at(.34,1.006,.014), [.43,.51,.49], [0,0,s*-.05], stone);
      box('stone-angular-armored-shin-' + s, 'body', at(.395,.546,.035), [.465,.48,.451], undefined, edge);
      box('stone-broad-square-foot-' + s, 'body', at(.412,.212,.182), [.5,.224,.596], undefined, stone);
      sculptedPlate('stone-bevelled-knee-' + s, 'body', [[-.2,.11],[-.16,-.15],[.16,-.15],[.2,.11],[0,.17]],
        at(.39,.743,.281), .124, stone);
      for (let crack = 0; crack < 5; crack++) {
        const x = .067 + crack * .106, y = 2.412 - (crack % 3)*.075;
        sweep('stone-fixed-chest-weathering-' + s + '-' + crack, 'dark',
          [[s*x,y,.387,.008],[s*(x-.013),y-.112,.389,.013],[s*(x+.012),y-.243,.387,.003]], shadow, 5);
      }
      for (let i = 0; i < 3; i++) {
        const x = .25 + .103 * i;
        box('stone-hip-tile-' + s + '-' + i,'body',at(x,1.22,.382),[.096,.226,.092],[0,0,-s*.05],stone);
      }
    }
    box('stone-helmet-inset-slot','dark',[0,2.967,.492],[.169,.102,.018],undefined,granite);
    box('stone-helmet-inset-plane','body',[-.009,2.977,.504],[.13,.065,.017],undefined,stone);
    box('stone-visor-slit','dark',[0,2.775,.486],[.331,.077,.018],undefined,'#111624');
    box('stone-visor-bridge','body',[0,2.811,.496],[.055,.061,.017],undefined,stone);
    sweep('stone-visor-lower-lip','body',[[-.188,2.739,.482,.013],[0,2.728,.496,.023],
      [.188,2.739,.482,.013]],edge,6);
    sculptedPlate('sword-stone-lower-pommel','body',[[0,.137],[-.069,.084],[-.064,-.069],
      [.047,-.144],[.097,-.013]],[.006,1.311,.984],.181,granite,[0,0,-.505]);
    rod('sword-stone-guard-shadow','dark',[.028,1.876,1.059],[.508,1.613,1.059],.029,.027,graphite);
    rod('sword-stone-blade-edge','dark',[.233,1.928,1.073],[.712,2.798,1.073],.013,.005,granite);
    rod('sword-stone-blade-spine','body',[.397,1.842,1.08],[.881,2.703,1.08],.021,.017,'#d7dcde');
    for(let i=0;i<5;i++) chisel('sword-stone-nick-' + i,.413+i*.079,2.121+i*.149,1.075,.056+i*.011,.033);
    rod('sword-stone-carved-grip','body',[-.016,1.286,.991],[.293,1.838,.991],.081,.081,stone);
    box('sword-stone-broad-crossguard','body',[.286,1.819,.991],[.618,.119,.177], [0,0,-.505],edge);
    sculptedPlate('sword-stone-long-chiseled-blade','body',
      [[-.107,0],[-.109,.984],[.013,1.19],[.12,.984],[.11,0]], [.31,1.87,.991],.145,edge,[0,0,-.505]);
    rod('sword-stone-facet', 'body', [.316,1.884,1.064],[.814,2.795,1.064],.027,.008,stone);
    return true;
  }

  if (profile.id === 'celtic-guardian') {
    const green='#32734a',ivory='#e4e6d9',skin='#e6c5a0',hair='#d4cc71',brown='#75402a';
    // Tiny rivets and fringes need few sides. Keep the spare resolution
    // for the original swept horns, hand, layered collar and almond eyes.
    const facet=(name,material,position,scale,tint) =>
      part(name,new THREE.SphereGeometry(1,6,4),material,position,scale,undefined,tint);
    rod('celtic-exposed-neck', 'body', [0,2.39,.02], [0,2.79,.03], .15, .111, skin);
    rod('celtic-tall-collar', 'body', [0,2.31,0], [0,2.533,0], .221, .181, ivory);
    sphere('celtic-brown-tunic-torso','dark',[0,1.997,0],[.418,.56,.27],1,brown);
    sculptedPlate('celtic-angular-green-breastplate','body',[[-.32,.23],[-.36,-.03],[-.23,-.29],[0,-.39],[.23,-.29],[.36,-.03],[.32,.23],[0,.15]],[0,2.063,.239],.082,green);
    sphere('celtic-adult-elf-face','body',[0,2.919,.06],[.232,.298,.191],2,skin);
    sphere('celtic-long-blond-hair-cap','dark',[0,3.079,-.019],[.239,.22,.208],0,hair);
    sculptedPlate('celtic-green-pointed-helmet','body',[[-.292,-.047],[-.285,.132],[-.184,.242],[0,.473],[.184,.242],[.285,.132],[.292,-.047],[0,.096]],[0,3.1,.041],.34,green);
    sphere('celtic-red-oval-helmet-jewel','eye',[0,3.234,.261],[.052,.072,.03],0,'#a92b35');
    facet('celtic-jewel-glint','eye',[-.017,3.258,.288],[.014,.016,.009],'#ffddac');
    facet('celtic-helmet-jewel-setting','dark',[0,3.234,.229],[.071,.095,.032],'#322a2b');
    facet('celtic-gorget-medal','body',[0,2.218,.326],[.112,.13,.035],ivory);
    sculptedPlate('celtic-chest-leather-panel','dark',[[-.161,.161],[-.221,-.13],[0,-.183],[.221,-.13],[.161,.161]],
      [0,1.97,.297],.019,'#a55a37');
    sphere('celtic-small-angular-nose','body',[0,2.859,.261],[.024,.049,.031],0,skin);
    rod('celtic-serious-mouth-line','dark',[-.048,2.774,.228],[.04,2.772,.228],.006,.005,'#77554c');
    for(const side of [-1,1]) {
      sculptedPlate(`celtic-long-pointed-ear-${side}`,'body',[[0,.083],[side*.34,.125],[side*.19,-.011],[side*-.03,-.075]],[side*.175,2.962,.03],.075,skin);
      rod(`celtic-ear-fold-${side}`,'dark',[side*.226,3.018,.077],[side*.403,3.054,.075],.008,.002,'#9c795e');
      sphere(`celtic-white-almond-eye-${side}`,'eye',[side*.092,2.953,.236],[.075,.042,.026],0,'#fffae5');
      sphere(`celtic-small-gold-iris-${side}`,'eye',[side*.086,2.956,.263],[.03,.038,.011],0,'#8e9152');
      sculptedPlate(`celtic-blue-triangular-cheek-mark-${side}`,'dark',[[side*-.036,.055],[side*.036,.055],[side*.019,-.076]],[side*.111,2.854,.226],.012,'#273965');
      sweep('celtic-curved-ivory-helmet-horn-' + side, 'body',
        [[side*.166,3.309,.016,.097],[side*.331,3.414,.033,.121],[side*.478,3.378,.042,.102],
          [side*.581,3.281,.061,.077],[side*.628,3.129,.068,.006]], ivory, 9);
      rod('celtic-stern-brow-' + side, 'dark', [side*.023,2.963,.262], [side*.177,3.013,.248], .013,.017,'#4a372a');
      facet('celtic-dark-pupil-' + side,'dark',[side*.081,2.959,.275],[.017,.03,.006],'#1b1729');
      facet('celtic-iris-light-' + side,'eye',[side*.076,2.968,.281],[.009,.01,.007],'#fff7e4');
      sweep('celtic-swept-helmet-wing-' + side,'body',[[side*.211,3.251,.078,.056],
        [side*.343,3.314,.098,.093],[side*.482,3.299,.093,.067],[side*.553,3.241,.11,.008]],ivory,6);
      sweep('celtic-metallic-visor-' + side,'body',[[0,3.147,.277,.021],
        [side*.132,3.114,.279,.03],[side*.287,3.033,.227,.016]],'#bbcdbc',6);
      sweep('celtic-side-lock-tip-' + side,'dark',[[side*.196,2.908,.116,.036],
        [side*.233,2.734,.093,.059],[side*.315,2.541,.068,.006]],hair,6);
      sweep('celtic-helmet-arched-trim-' + side,'dark',[[0,3.18,.226,.018],
        [side*.144,3.165,.225,.02],[side*.288,3.084,.225,.011]],'#1b4930',6);
      for (let i=0; i<4; i++) {
        const x = side * (.028 + i*.055);
        part('celtic-gold-fringe-' + side + '-' + i,new THREE.CylinderGeometry(.045,.009,.174,6),
          'dark',[x,3.082+i*.006,.245],undefined,[.098,0,side*(.016+i*.087)],i%2?hair:'#b5b556');
      }
      for(let strand=0;strand<4;strand++) {
        const pos=[side*(.207+strand*.036),2.759,-.051-strand*.031];
        part('celtic-long-blond-side-lock-' + side + '-' + strand,new THREE.CylinderGeometry(.047,.031,.567,6),
          'dark',pos,undefined,[.238,0,side*.144],strand%2?hair:'#b4b254');
      }
      sculptedPlate(`pauldron-${side}-celtic-green-shell`,'body',[[side*-.19,-.173],[side*-.24,.108],[side*.124,.164],[side*.459,.325],[side*.273,-.105]],[side*.5,2.385,-.02],.225,green);
      sweep('pauldron-' + side + '-celtic-ivory-rim','body',[[side*.299,2.248,.129,.034],
        [side*.348,2.484,.141,.058],[side*.638,2.562,.134,.056],[side*.841,2.692,.094,.069],
        [side*.965,2.685,.099,.009]],ivory,7);
      sweep('pauldron-' + side + '-shadow-line','dark',[[side*.32,2.228,.114,.007],
        [side*.541,2.235,.11,.015],[side*.777,2.296,.108,.008]],'#293438',6);
      for(let slot=0;slot<5;slot++) {
        box('pauldron-' + side + '-vent-' + slot,'dark',[side*(.421+slot*.032),2.406+slot*.005,.106],
          [.017,.083,.012],[0,0,-side*.37],'#162f2b');
      }
      rod(`upper-arm-${-side}-celtic-brown-sleeve`,'dark',[side*.565,2.28,.02],[side*.77,1.932,.141],.15,.137,brown);
      if (side > 0) {
        rod('gauntlet-rest-celtic-ivory-bracer','body',[.77,1.932,.141],[.832,2.024,.646],.151,.178,ivory);
        band('gauntlet-rest-celtic-iron-ring','body',[.831,2.019,.618],new THREE.Vector3(.062,.092,.505),.175,.026,'#778e89');
        sphere('hand-rest-celtic-skin-glove','body',[.804,1.989,.783],[.202,.141,.149],1,skin);
        for (let i=0;i<4;i++) {
          const h=2.108-i*.054;
          sweep('hand-rest-celtic-outstretched-finger-' + i,'body',[[.89,h,.804,.048],[1.023,h-.022*i,.972,.051],
            [1.005-.024*i,h-.157-.065*i,1.159-.035*i,.029]],skin,6);
        }
        rod('hand-rest-celtic-thumb','body',[.715,1.999,.811],[.447,1.87,.978],.068,.038,skin);
      } else {
        rod(`gauntlet-1-celtic-ivory-bracer`,'body',[side*.776,1.945,.145],[side*.798,1.589,.27],.14,.11,ivory);
        sphere('hand-1-celtic-skin-glove','body',[-.8,1.45,.29],[.125,.15,.107],1,skin);
        for(let i=0;i<4;i++) rod('hand-1-celtic-gripping-finger-' + i,'body',[-.896,1.353+i*.066,.347],[-.758,1.353+i*.066,.398],.033,.031,skin);
      }
      sweep('celtic-plate-border-' + side,'body',[[side*.304,2.357,.281,.028],[side*.353,2.107,.295,.031],
        [side*.237,1.806,.293,.031],[0,1.677,.299,.024]],ivory);
      sweep('celtic-high-gorget-' + side,'body',[[side*.22,2.604,.054,.056],[side*.201,2.34,.251,.043],[side*.093,2.246,.312,.021]],ivory);
      for (let i=0;i<2;i++) {
        const x=side*(.054+i*.101);
        rod('celtic-pendant-link-' + side + '-' + i,'body',[x,1.823,.311],[x,1.757,.35],.012,.012,brown);
        facet('celtic-pendant-' + side + '-' + i,'body',[x,1.69+.034*i,.357],[.05,.078,.019],ivory);
      }
      rod(`celtic-brown-thigh-${side}`,'dark',[side*.18,1.49,.012],[side*.284,.881,.035],.168,.137,brown);
      rod(`celtic-green-shin-guard-${side}`,'body',[side*.284,.837,.078],[side*.332,.268,.111],.139,.098,green);
      sphere(`celtic-green-pointed-boot-${side}`,'body',[side*.332,.195,.229],[.162,.163,.296],0,green);
      sculptedPlate(`celtic-long-blue-rear-cloak-${side}`,'dark',[[side*-.08,.18],[side*.48,.07],[side*.7,-1.89],[side*.3,-2.02],[side*-.09,-1.72]],[side*.115,2.585,-.299],.045,'#293961',[0,side*.12,0]);
      sweep('celtic-upper-arm-biceps-' + side,'dark',[[side*.574,2.283,.109,.081],
        [side*.648,2.114,.176,.139],[side*.753,1.985,.218,.08]],'#874931',8);
      sweep('celtic-raised-shoulder-flange-' + side,'body',[[side*.434,2.511,.012,.054],
        [side*.714,2.584,.019,.119],[side*.923,2.695,.013,.047]],'#55835e',7);
      sweep('celtic-cape-flute-' + side,'dark',[[side*.408,2.327,-.231,.04],
        [side*.545,1.824,-.226,.075],[side*.682,1.431,-.271,.044],[side*.79,.713,-.339,.014]],
        '#394e79',7);
      band('gauntlet-' + (-side) + '-celtic-elbow-cuff','body',[side*.77,1.932,.144],
        new THREE.Vector3(side*.209,-.351,.121),.15,.027,'#5b7467',12);
      sweep('celtic-cheek-strap-' + side,'dark',[[side*.197,2.971,.149,.009],
        [side*.181,2.783,.197,.021],[side*.088,2.651,.144,.012]],'#65533d',6);
      sweep('celtic-jaw-band-' + side,'body',[[side*.214,2.884,.147,.011],
        [side*.175,2.754,.178,.017],[side*.08,2.639,.164,.009]],ivory,6);
      for(let i=0;i<5;i++) {
        const x=side*(.04+i*.054);
        box('celtic-chest-stitch-' + side + '-' + i,'dark',[x,1.686+.019*i,.303],
          [.009,.052,.016],[0,0,-side*.168],'#4c2b21');
      }
      for(let rivet=0;rivet<3;rivet++)facet('pauldron-' + side + '-celtic-ivory-rivet-' + rivet,
        'body',[side*(.374+rivet*.156),2.294+.027*rivet,.118],[.024,.024,.019],ivory);
    }
    rod('celtic-leather-waist-belt','dark',[-.3,1.604,.246],[.3,1.604,.246],.052,.052,'#a96d41');
    sphere('celtic-round-ivory-belt-clasp','body',[0,1.604,.287],[.075,.067,.025],0,ivory);
    rod('sword-grip','dark',[-.8,1.23,.329],[-.8,1.81,.329],.048,.048,brown);
    box('sword-celtic-ivory-guard','body',[-.8,1.783,.329],[.38,.065,.082],undefined,ivory);
    sculptedPlate('sword-blade','body',[[-.075,0],[-.063,1.09],[0,1.33],[.063,1.09],[.075,0]],[-.8,1.83,.329],.057,ivory,[0,0,.45]);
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
    const bone='#d4c7bb',pale='#e3dfd3',muscle='#76377d',wing='#313e8c';
    sphere('skull-purple-muscular-torso','dark',[0,2.002,-.033],[.437,.658,.309],2,muscle);
    sphere('skull-purple-muscular-pelvis','dark',[0,1.28,-.024],[.352,.331,.273],1,muscle);
    rod('spinal-column','body',[0,1.185,.29],[0,2.596,.313],.069,.085,bone);
    for(let rib=0;rib<5;rib++) {
      const y=1.719+rib*.177,width=.36+rib*.035;
      sweep('rib-' + rib,'body',[[-width,y+.169,.182,.042],[-width*.755,y-.047,.348,.066],
        [-.133,y-.117,.406,.071],[0,y-.11,.454,.049],[.133,y-.031,.421,.064],
        [width*.749,y+.038,.352,.071],[width,y+.164,.185,.049]],bone,8,15);
    }
    sweep('skull-purple-corded-neck','dark',[[0,2.38,-.146,.294],[0,2.652,-.036,.236],[0,2.864,.05,.155]],muscle,12);
    sphere('skull-small-angular-cranium','body',[0,2.961,.066],[.249,.339,.221],2,pale);
    sweep('skull-pointed-chin','body',[[0,2.752,.217,.089],[0,2.698,.261,.069],[0,2.59,.281,.006]],bone);
    sculptedPlate('skull-nasal-cavity','dark',[[-.044,-.034],[0,.046],[.044,-.034],[0,-.012]],
      [0,2.908,.301],.028,'#483537');
    sculptedPlate('skull-pointed-nasal-mask','body',[[-.099,.135],[0,.179],[.099,.135],[.084,-.069],[0,-.157],[-.084,-.069]],[0,2.914,.181],.074,pale);
    sphere('skull-dark-grinning-mouth','dark',[0,2.805,.251],[.117,.075,.042],1,'#27232a');
    for(let tooth=0;tooth<7;tooth++)box(`skull-visible-small-tooth-${tooth}`,'body',[-.102+tooth*.034,2.811,.307],[.022,.05,.015],undefined,pale);
    for(const side of [-1,1]) {
      sweep('skull-hollow-socket-' + side,'dark',[[side*.016,2.971,.27,.021],[side*.097,2.992,.265,.054],
        [side*.185,3.065,.197,.008]],'#1d172b');
      sphere(`skull-small-fierce-green-eye-${side}`,'eye',[side*.089,2.987,.319],[.059,.024,.016],0,'#53e67d');
      sculptedPlate(`skull-high-pointed-cranial-fin-${side}`,'body',[[side*-.03,0],[side*-.08,.262],[side*.049,.313],[side*.153,.056]],[side*.081,3.047,-.012],.099,bone);
      const horn = [[side*.143,3.169,-.017,.174],[side*.384,3.249,-.048,.158],
        [side*.629,3.167,.028,.123],[side*.792,3.015,.142,.087],[side*.864,2.737,.295,.006]];
      sweep('skull-long-curved-ram-horn-' + side,'body',horn,bone,12,26);
      const arc = new THREE.CatmullRomCurve3(horn.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
      for (let i=0; i<9; i++) {
        const t=.111+i*.092, u=4*t, j=Math.floor(u);
        const radius=THREE.MathUtils.lerp(horn[j][3],horn[j+1][3],u-j);
        band('skull-ram-horn-raised-ridge-' + side + '-' + i, 'body',
          arc.getPoint(t).toArray(),arc.getTangent(t),radius,.014,'#77746b',10);
      }
      sweep('skull-raked-brow-' + side,'body',[[side*.189,3.182,.134,.073],
        [side*.164,3.081,.251,.062],[0,3.004,.314,.016]],pale);
      sweep('skull-cheekbone-' + side,'body',[[side*.209,3.009,.134,.056],
        [side*.156,2.911,.242,.048],[side*.047,2.862,.304,.019]],pale);
      sweep('skull-jowl-' + side,'body',[[side*.168,2.912,.164,.041],
        [side*.123,2.759,.232,.039],[0,2.681,.291,.027]],pale);
      for (let i=0; i<3; i++) {
        sweep('skull-neck-tendon-' + side + '-' + i,'dark',
          [[side*(.112+.031*i),2.807,.073-.04*i,.031],[side*(.134+.087*i),2.613,.11,.041],
            [side*(.164+.137*i),2.432,.236,.029]],i%2 ? '#652b6c' : '#984487');
      }
      sphere(`skull-massive-bone-shoulder-shell-${side}`,'body',[side*.727,2.391,-.026],[.419,.473,.353],2,pale);
      sweep('skull-scapular-cusp-' + side,'body',[[side*.437,2.418,.235,.073],
        [side*.567,2.654,.207,.158],[side*.757,2.775,.164,.113],
        [side*.916,2.618,.236,.027]],bone);
      sweep('skull-shoulder-cavity-' + side,'dark',[[side*.398,2.412,.271,.009],
        [side*.612,2.351,.337,.048],[side*.899,2.304,.312,.058],
        [side*1.117,2.238,.131,.013]],'#3b2b3c');
      sweep('skull-shoulder-crest-' + side,'body',[[side*.677,2.763,.173,.01],
        [side*.734,2.551,.334,.059],[side*.831,2.356,.354,.022]],pale);
      sweep('skull-horn-root-' + side,'body',[[side*.163,3.128,.128,.077],
        [side*.148,3.303,.094,.084],[side*.102,3.472,.047,.012]],pale);
      for(let j=0;j<3;j++) {
        const x=side*(.583+j*.08);
        sweep('upper-arm-' + side + '-skull-sinew-' + j,'dark',[[x,2.293,.086,.036],
          [x+side*.07,2.108,.158,.067],[x+side*.138,1.911,.13,.024]],j%2?'#592563':'#993979',6);
      }
      sweep('gauntlet-' + side + '-skull-recess','dark',[[side*.792,1.898,.287,.024],
        [side*.866,1.721,.292,.039],[side*.936,1.373,.287,.006]],'#49374a');
      sweep('gauntlet-' + side + '-skull-radial-flange','body',[[side*.779,1.384,.279,.014],
        [side*.766,1.648,.295,.079],[side*.815,1.824,.292,.021]],bone);
      sweep('skull-flared-shoulder-flange-' + side,'body',[[side*.39,2.498,.249,.065],
        [side*.555,2.292,.334,.107],[side*.863,2.204,.333,.085],[side*1.156,2.209,.076,.043]],bone,12);
      for (let i=0; i<5; i++) {
        const x=.545+i*.08;
        rod('skull-shoulder-score-' + side + '-' + i,'dark',[side*x,2.393,.306],[side*(x+.023),2.313,.321],.006,.013,'#817f74');
      }
      rod(`upper-arm-${side}-skull-purple-bicep`,'dark',[side*.663,2.321,.009],[side*.829,1.962,.063],.14,.126,muscle);
      sphere(`gauntlet-${side}-skull-ivory-elbow`,'body',[side*.834,1.897,.083],[.167,.158,.153],1,bone);
      sculptedPlate(`gauntlet-${side}-skull-long-skeletal-shell`,'body',[[side*-.13,.26],[side*-.19,.059],[side*-.11,-.41],[side*.076,-.51],[side*.148,-.239],[side*.104,.197]],[side*.873,1.73,.171],.207,pale);
      sweep('gauntlet-' + side + '-skull-outer-hook','body',[[side*.932,1.53,.228,.064],[side*1.016,1.789,.182,.099],
        [side*1.116,1.988,.019,.011]],bone);
      sweep('gauntlet-' + side + '-skull-raised-ulna','body',[[side*.732,1.833,.246,.022],[side*.827,1.663,.301,.051],
        [side*.931,1.299,.297,.023]],bone);
      for(let claw=0;claw<3;claw++) rod(`hand-${side}-skull-long-dark-claw-${claw}`,'dark',[side*.873+(claw-1)*.092,1.216,.226],[side*.889+(claw-1)*.124,.948,.307],.036,.003,'#394248');
      rod(`skull-purple-thigh-${side}`,'dark',[side*.219,1.25,-.011],[side*.318,.823,.03],.178,.151,muscle);
      sculptedPlate(`skull-long-ivory-shin-armor-${side}`,'body',[[side*-.143,.29],[side*.113,.23],[side*.183,-.22],[side*.126,-.36],[side*-.073,-.31],[side*-.156,.05]],[side*.356,.564,.12],.15,pale);
      sphere(`skull-long-bone-foot-${side}`,'body',[side*.377,.173,.261],[.201,.124,.294],1,bone);
      for(let claw=0;claw<3;claw++)rod(`skull-dark-foot-claw-${side}-${claw}`,'dark',[side*.377+(claw-1)*.126,.183,.42],[side*.396+(claw-1)*.144,.104,.619],.048,.003,'#394248');
      const shoulder=[side*.28,2.13,-.2],hinge=[side*.531,3.158,-.236],tip=[side*.742,3.642,-.232];
      rod(`wing-${side}-skull-long-blue-spar`,'dark',shoulder,hinge,.073,.048,wing);
      rod(`wing-${side}-skull-upward-blue-tip`,'dark',hinge,tip,.045,.008,wing);
      membrane(`wing-${side}-skull-solid-blue-membrane`,'dark',[[shoulder[0],shoulder[1]],[hinge[0],hinge[1]],[tip[0],tip[1]],[side*1.151,2.719],[side*1.197,1.753],[side*.817,2.168]],wing);
      sweep('wing-' + side + '-skull-outer-vein','dark',[[side*.742,3.635,-.119,.021],
        [side*1.116,2.659,-.084,.051],[side*1.191,1.756,-.119,.011]],'#273260');
      cone(`wing-${side}-skull-upper-ivory-wing-hook`,'body',[side*.722,3.618,-.232],[.075,.233,.075],[0,0,side*-.37],bone);
      for (let i=0; i<2; i++) {
        const y=1.164+i*.206;
        sweep('skull-ridged-pelvis-' + side + '-' + i,'body',[[0,y,.31,.069],[side*.262,y+.126,.283,.051],
          [side*.416,y+.082,.123,.014]],pale);
      }
      sculptedPlate(`skull-ivory-pelvic-edge-${side}`,'body',[[side*-.047,.061],[side*.25,.106],[side*.14,-.064],[side*.027,-.113]],[side*.091,1.381,.234],.05,bone);
    }
    return true;
  }

  // The original and alternate illustrations agree on three long armored
  // heads. They do not support three spherical heads on featureless poles.
  if (profile.id === 'blue-eyes-ultimate') {
    const silver='#a2c2d9', seam='#456a8c', ivory='#edf4f3';
    sphere('ultimate-broad-armored-breast','body',[0,1.64,-.11],[.6,.76,.43],2,silver);
    sphere('ultimate-heavy-pelvic-armor','body',[0,1.04,-.17],[.56,.46,.46],2,silver);
    for(let row=0;row<6;row++) {
      const width=.31-Math.abs(row-2.5)*.022;
      sculptedPlate(`ultimate-overlapping-ventral-plate-${row}`,'body',[[-width,.075],[-width*.8,-.043],[0,-.09],[width*.8,-.043],[width,.075],[0,.035]],[0,1.1+row*.18,.328],.058,row%2?silver:'#bfd3e1');
    }
    for(let head=0;head<3;head++) {
      // All three jaws share the animator's horizontal axis. Splay each
      // muzzle in yaw, keeping its hinge at the same height and depth.
      const side=head-1, x=side*1.119;
      const yaw=-.44-side*.057;
      const {point:pos,shell}=cranialFrame(x,2.914,.56,yaw,.066+side*.104,1.128);
      const jaw=cranialFrame(x,2.914,.56,yaw,.176,1.128);
      const neck=[[x*.267,2.012,-.16,.268],[x*.65+.098,2.364,-.223,.235],
        [x+.125,2.881,.071,.207],[x-.071,3.05,.398,.203]];
      sweep('ultimate-continuous-armored-neck-' + head,'body',neck,silver,10,15);
      const arc=new THREE.CatmullRomCurve3(neck.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
      for (let i=0;i<5;i++) {
        const t=.085+i*.171;
        band('ultimate-neck-segment-' + head + '-' + i,'body',arc.getPoint(t).toArray(),
          arc.getTangent(t),.236-.012*i,.023,i%2?seam:'#6283a1',12);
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
    for(const side of [-1,1]) {
      sphere(`ultimate-wide-shoulder-${side}`,'body',[side*.54,1.92,.05],[.26,.31,.28],2,silver);
      rod(`foreleg-${side}-ultimate-arm`,'body',[side*.49,1.94,.13],[side*.78,1.45,.52],.13,.11,silver);
      sphere(`foreleg-${side}-ultimate-round-knuckle`,'body',[side*.78,1.42,.55],[.16,.16,.16],1,silver);
      sweep('ultimate-knuckle-shield-' + side,'body',[[side*.756,1.312,.643,.086],
        [side*.889,1.472,.56,.165],[side*.994,1.745,.458,.032]],'#5984ad');
      sweep('ultimate-shoulder-lance-' + side,'body',[[side*.427,1.861,.251,.126],
        [side*.609,2.132,.223,.165],[side*.773,2.332,.138,.005]],silver);
      sphere('ultimate-armored-palm-' + side,'body',[side*.625,1.145,.82],[.216,.143,.183],1,'#7096b7');
      rod(`ultimate-short-wrist-${side}`,'body',[side*.78,1.4,.56],[side*.62,1.14,.8],.105,.083,silver);
      sphere(`ultimate-large-haunch-${side}`,'body',[side*.48,.91,-.035],[.36,.47,.4],2,silver);
      rod(`ultimate-bent-hindleg-${side}`,'body',[side*.48,.8,.025],[side*.6,.29,.4],.205,.13,silver);
      sphere(`ultimate-large-foot-${side}`,'body',[side*.6,.22,.57],[.3,.16,.38],1,silver);
      for(let claw=0;claw<3;claw++) {
        rod(`ultimate-front-claw-${side}-${claw}`,'body',[side*.62+(claw-1)*.12,1.14,.8],[side*.65+(claw-1)*.15,.98,1.12],.045,.004,ivory);
        rod(`ultimate-foot-claw-${side}-${claw}`,'body',[side*.6+(claw-1)*.17,.24,.79],[side*.63+(claw-1)*.18,.14,1.08],.055,.004,ivory);
      }
      const shoulder=[side*.28,2.25,-.2],elbow=[side*1.193,3.432,-.153],tip=[side*2.1,3.91,-.152];
      rod(`wing-${side}-ultimate-upper-arm`,'body',shoulder,elbow,.11,.065,silver);
      rod(`wing-${side}-ultimate-long-tip`,'body',elbow,tip,.065,.008,silver);
      membrane(`wing-${side}-ultimate-closed-membrane`,'dark',[[shoulder[0],shoulder[1]],[elbow[0],elbow[1]],[tip[0],tip[1]],[side*1.74,2.41],[side*1.52,2.56],[side*1.07,1.83],[side*.84,2.05],[side*.38,1.62]],'#6a89ad');
      for(const [i,x,y]of [[0,1.74,2.41],[1,1.07,1.83],[2,.38,1.62]])rod(`wing-${side}-ultimate-spreading-rib-${i}`,'body',elbow,[side*x,y,-.115],.041,.021,silver);
      sweep('wing-' + side + '-ultimate-raked-spur','body',[[...elbow,.095],[side*1.245,3.654,-.128,.059],
        [side*1.522,3.978,-.259,.011]],silver);
      ribbon(`wing-${side}-ultimate-rounded-scallop-border`,'body',[[side*.38,1.62,-.1],[side*.73,1.82,-.1],[side*1.07,1.83,-.1],[side*1.4,2.47,-.1],[side*1.74,2.41,-.1]],.02,silver);
    }
    const tail=[[0,1.07,-.43],[.3,.69,-.97],[.89,.42,-1.3],[1.39,.64,-1.64],[1.63,.84,-1.74]];
    for(let segment=1;segment<tail.length;segment++)rod(`ultimate-tapered-tail-${segment}`,'body',tail[segment-1],tail[segment],.23/segment,.15/segment,silver);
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
      sphere(`stardust-armored-haunch-${side}`,'body',[side*.32,1.02,-.035],[.23,.35,.29],2,silver);
      rod(`stardust-bent-shin-${side}`,'body',[side*.34,.88,.03],[side*.52,.37,.23],.13,.085,pale);
      sphere(`stardust-pointed-foot-${side}`,'body',[side*.52,.23,.4],[.19,.13,.3],1,pale);
      for(let claw=0;claw<3;claw++)rod(`stardust-foot-claw-${side}-${claw}`,'body',[side*.52+(claw-1)*.11,.24,.55],[side*.54+(claw-1)*.12,.13,.84],.04,.003,pale);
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
      sculptedPlate(`stardust-thigh-swept-armor-fin-${side}`,'body',[[0,.2],[side*.19,.14],[side*.29,-.22],[side*.06,-.38],[side*-.06,-.04]],[side*.27,1.1,.15],.04,pale);
    }
    const tail=[[0,1.06,-.22],[.18,.7,-.72],[.64,.42,-1.07],[1.12,.55,-1.31],[1.47,.72,-1.45]];
    for(let i=1;i<tail.length;i++)rod(`stardust-tapered-tail-${i}`,'body',tail[i-1],tail[i],.14/i,.09/i,silver);
    return true;
  }

  if (profile.anatomy === 'armored-blue-dragon' || profile.anatomy === 'spiked-black-dragon') {
    const black = profile.anatomy === 'spiked-black-dragon';
    const plate = black ? '#787089' : '#d5f3ff';
    const tooth = black ? '#aaa6b1' : '#f0f5f2';
    sphere('dragon-breast', 'body', [0, 1.55, -0.09], [0.48, 0.76, 0.43]);
    sphere('dragon-pelvic-armor', 'body', [0, 0.99, -0.17], [0.49, 0.43, 0.43]);
    sphere('dragon-belly', 'accent', [0, 1.54, 0.31], [0.31, 0.63, 0.12]);
    for (let i = 0; i < 5; i += 1) {
      const half=(.46-Math.abs(2-i)*.04)/2;
      sculptedPlate(`belly-scale-${i}`,'accent',[[-half,.052],[-half*.8,-.04],[0,-.071],[half*.8,-.04],[half,.052],[0,.028]],[0,1.14+i*.2,.393],.045,plate,[.05,0,0]);
    }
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
    const { point: snout, shell } = cranialFrame(.007,2.911,.486,
      black ? -.48 : -.405, black ? .081 : .22, black ? 1.26 : 1.22);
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
      sphere('dragon-eye-0-' + s,'eye',snout(s*.266,3.193,.622),[.087,black?.055:.073,.124],1,profile.eye);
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
      sphere('dragon-shoulder-armor-' + s, 'body', [s*.5,1.92,.02],[.265,.33,.32]);
      sweep('foreleg-' + s,'body',[[s*.472,1.932,.152,.168],[s*.64,1.764+lift*.5,.373,.172],
        [...elbow,.123]],profile.body,10);
      sphere('foreleg-elbow-' + s,'accent',elbow,[.179,.18,.18],1,ink);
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
      for (let i=0;i<3;i++) {
        const y=1.424+i*.249;
        sweep('dragon-ventral-groove-' + s + '-' + i,'dark',[[0,y-.09,.451,.008],
          [s*.236,y-.012,.374,.017],[s*.461,y+.077,.205,.007]],ink,6);
      }
      sphere(`haunch-${side}`, 'body', [side * 0.46, 0.83, -0.07], [0.33, 0.46, 0.38]);
      rod(`hindleg-${side}`, 'body', [side * 0.46, 0.8, 0.02], [side * 0.57, 0.3, 0.39], 0.18, 0.13);
      sphere(`dragon-foot-${side}`, 'body', [side * 0.57, 0.24, 0.55], [0.29, 0.15, 0.39]);
      for (let claw = 0; claw < 3; claw += 1) rod(`claw-${side}-${claw}`, 'accent', [side * 0.57 + (claw - 1) * 0.15, 0.23, 0.79], [side * 0.59 + (claw - 1) * 0.16, 0.12, 1.04], 0.055, 0.006, tooth);
      const shoulder = [side * 0.28, 2.25, -0.2];
      const wingElbow = [side * 1.0, 3.5, -.242];
      const tip = [side * 2.17, black ? 4.06 : 3.81, -.91];
      rod(`wing-${side}-arm`, 'body', shoulder, wingElbow, 0.13, 0.07);
      rod(`wing-${side}-tip`, 'accent', wingElbow, tip, 0.07, 0.015, plate);
      const wingOutline=new THREE.Shape();wingOutline.moveTo(shoulder[0],shoulder[1]);wingOutline.lineTo(wingElbow[0],wingElbow[1]);wingOutline.lineTo(tip[0],tip[1]);
      wingOutline.quadraticCurveTo(side*1.8,3.18,side*1.75,2.41);wingOutline.quadraticCurveTo(side*1.47,2.86,side*1.08,1.84);wingOutline.quadraticCurveTo(side*.77,2.21,side*.34,1.55);wingOutline.closePath();
      const wing=new THREE.ExtrudeGeometry(wingOutline,{depth:.045,bevelEnabled:false,curveSegments:10,steps:1});
      const wingDepth = x => -.19-.321*(x-.6)**2;
      const vertices = wing.attributes.position;
      for (let i=0;i<vertices.count;i++) {
        vertices.setZ(i,vertices.getZ(i)+wingDepth(Math.abs(vertices.getX(i)))-.023);
      }
      wing.computeVertexNormals();
      part('wing-' + s + '-membrane',wing,'dark',[0,0,0],undefined,undefined,profile.membrane);
      for (const [index,x,y] of [[0,1.75,2.41],[1,1.08,1.84],[2,.34,1.55]]) {
        const middle=(x+1)*.5;
        sweep('wing-' + s + '-rib-' + index,'accent',[[...wingElbow,.055],
          [s*middle,(3.5+y)*.5,wingDepth(middle)+.044,.041],[s*x,y,wingDepth(x),.019]],plate);
      }
      if (black) for (let spike = 0; spike < 3; spike++) {
        const x=.94+spike*.31;
        sweep('wing-' + s + '-edge-spike-' + spike,'body',[[s*x,3.469+spike*.148,wingDepth(x),.091],
          [s*(x+.094),3.765+spike*.153,wingDepth(x)-.038,.052],
          [s*(x+.265),3.93+spike*.15,wingDepth(x)-.141,.005]],profile.body);
      }
      for (let i=0;i<4;i++) {
        const y=1.177+i*.205;
        sculptedPlate('dragon-lateral-overlapping-armor-' + s + '-' + i,'body',
          [[s*-.08,.1],[s*.115,.055],[s*.09,-.095],[s*-.08,-.05]],
          [s*.426,y,.247],.055,black?'#41495c':'#cde5ee',[0,s*.44,s*-.06]);
      }
      sweep('wing-' + s + '-curved-lower-border','body',[[s*.34,1.55,wingDepth(.34),.019],
        [s*.697,1.951,wingDepth(.697),.026],[s*1.08,1.84,wingDepth(1.08),.031],
        [s*1.442,2.493,wingDepth(1.442),.027],[s*1.75,2.41,wingDepth(1.75),.021]],plate);
    }
    const tail = [[0,1,-.39,.233],[.22,.6,-.93,.191],[.63,.34,-1.44,.151],
      [1.09,.43,-1.74,.112],[1.37,black?.96:.69,-1.82,.085],[1.44,black?1.63:1.018,-1.75,.008]];
    sweep('dragon-tapered-tail','body',tail,profile.body,12,24);
    const arc=new THREE.CatmullRomCurve3(tail.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
    for (let i=0; i<6; i++) {
      const t=.179+i*.137, u=t*5, j=Math.floor(u);
      const r=THREE.MathUtils.lerp(tail[j][3],tail[j+1][3],u-j);
      band('dragon-tail-band-' + i,'accent',arc.getPoint(t).toArray(),arc.getTangent(t),r,.021,highlight);
    }
    return true;
  }

  if (profile.anatomy === 'armored-dark-magician' || profile.anatomy === 'dark-magician-girl') {
    const girl = profile.anatomy === 'dark-magician-girl';
    const skin = profile.skin;
    const rose = girl ? '#ed79ad' : '#e1a3e6';
    const ink = girl ? '#401d37' : '#241536';
    const violet = '#362056';
    // The arc is a volume behind the raised hand. Its markings are separate
    // reliefs, so the spell remains visible from behind during a turn.
    const seal = girl ? '#ffda89' : '#f1ef81';
    const centre = girl ? [0, 2.79, -.57] : [0, 2.22, -.68];
    const radius = girl ? 1.04 : 1.62;
    for (const offset of [-.112, .112]) {
      part('casting-circle-' + offset, new THREE.TorusGeometry(radius + offset, girl?.024:.033, 5, 80),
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
    rod('mage-neck','body',[0,2.434,.011],[0,2.771,.08],.153,.126,girl ? skin : profile.body);
    sphere('mage-torso', 'body', [0, 2.13, 0], [0.39, 0.5, 0.27]);
    const face=new THREE.SphereGeometry(1,16,12);
    {
      const a=face.attributes.position;
      for(let i=0;i<a.count;i++) {
        const y=a.getY(i), depth=a.getZ(i);
        if(y<0) a.setX(i,a.getX(i)*(1+y*(girl?.27:.42)));
        if(y<0 && depth>0) a.setZ(i,depth*(1-.37*y));
      }
      face.computeVertexNormals();
      const n=face.attributes.normal;for(let row=0;row<=12;row++) {
        const first=row*17,last=first+16,v=new THREE.Vector3().fromBufferAttribute(n,first).add(new THREE.Vector3().fromBufferAttribute(n,last)).normalize();
        n.setXYZ(first,v.x,v.y,v.z);n.setXYZ(last,v.x,v.y,v.z);
      }
    }
    part('mage-face',face,'body',[0,2.911,.07],[girl?.252:.231,.293,girl?.229:.206],undefined,skin);
    sphere('mage-nose', 'body', [0,2.857,.291], [girl?.016:.024,.042,.023],0,skin);
    const lip = girl ? '#934c53' : '#683f43';
    sweep('mage-mouth','dark',[[-.047,2.78,.273,.004],[0,2.779,.295,.007],
      [.048,girl?2.798:2.776,.274,.004]],lip,6);
    for (const side of [-1, 1]) {
      const iris = side*.103-(girl?.015:0);
      sphere('mage-sclera-' + side,'eye',[side*.106,2.946,.259],[.086,girl?.084:.034,.039],1,'#fffae9');
      sphere('eye-' + side,'eye',[iris,2.947,.289],[girl?.059:.031,girl?.076:.029,.023]);
      sphere('eye-pupil-' + side,'dark',[iris,2.958,.307],[girl?.035:.018,girl?.054:.025,.012],0,'#182633');
      sphere('mage-catchlight-' + side,'eye',[iris+.016,girl?2.986:2.963,.322],
        [girl?.021:.008,girl?.022:.008,.008],0,'#f9ffff');
      sweep('mage-curved-upper-eyelid-' + side,'dark',[[side*.024,girl?2.97:2.948,.298,.006],
        [side*.091,girl?3.021:2.978,.315,.014],[side*.166,girl?3.009:2.993,.284,.013],
        [side*.203,girl?3.025:3.014,.254,.003]],ink,7);
      sweep('mage-fine-lower-lid-' + side,'dark',[[side*.061,girl?2.89:2.92,.293,.003],
        [side*.121,girl?2.87:2.927,.29,.007],[side*.173,girl?2.916:2.946,.271,.003]],ink,6);
      sphere(`mage-ear-${side}`, 'body', [side * 0.222, 2.92, 0.085], [0.044, 0.074, 0.05], 0, skin);
      sphere(`pauldron-${side}`, 'body', [side * 0.49, 2.43, 0], [girl ? 0.23 : 0.31, 0.2, 0.25]);
      compactRing(`pauldron-trim-${side}`, 'accent', [side * 0.5, 2.43, 0.12], girl ? 0.17 : 0.23, [0, 0, 0]);
      const casts = side === 1;
      // In the casting pose the left side of the picture carries the
      // staff arm. Its hand keeps the animated grip even as the arm crosses.
      const shoulder = girl ? side : -side;
      const elbow = girl ? (casts ? [.592,1.949,.244] : [-.59,1.927,.19])
        : (casts ? [-.713,2.272,.436] : [.491,2.944,.205]);
      const hand = girl ? (casts ? [-.193,1.736,.671] : [-.755,1.593,.449])
        : (casts ? [.153,2.084,.86] : [-.123,3.562,.417]);
      const shaft = new THREE.Vector3(...hand).sub(new THREE.Vector3(...elbow));
      const cuff = new THREE.Vector3(...elbow).addScaledVector(shaft,.814).toArray();
      const forearm = 'mage-glove-' + side;
      rod('mage-arm-' + side,'body',[shoulder*.43,2.41,0],elbow,.138,.119,girl ? skin : profile.body);
      sphere(forearm + '-elbow','body',elbow,[.149,.151,.142],1,profile.body);
      rod(forearm,'body',elbow,cuff,.158,.122);
      const wrist=new THREE.Vector3(...elbow).addScaledVector(shaft,.926).toArray();
      rod(forearm + '-wrist','body',cuff,wrist,.106,.08,girl?skin:violet);
      if(!girl) {
        const fold = new THREE.Vector3(...elbow).addScaledVector(shaft,.384).toArray();
        band(forearm + '-flared-gauntlet','accent',fold,shaft,.151,.025,rose);
        sweep(forearm + '-reflective-seam','accent',[[elbow[0],elbow[1]+.072,elbow[2]+.086,.008],
          [fold[0],fold[1]+.083,fold[2]+.107,.023],[cuff[0],cuff[1]+.061,cuff[2]+.062,.007]],rose);
      }
      band('mage-glove-band-' + side,'accent',elbow,shaft,.148,.024,profile.accent);
      band(forearm + '-spiral-trim','accent',cuff,shaft,.116,.021,profile.accent);
      sphere('mage-hand-' + side,'body',hand,girl?[.121,.143,.118]:[.154,.179,.102],1,skin);
      const [x,y,z]=hand;
      for (let i=0; i<4; i++) {
        const dx=(i-1.5)*(girl?.056:.071);
        const points = !girl && !casts
          ? [[x+dx,y+.077,z,.034],[x+dx*1.462,y+.19,z+.073,.032],[x+dx*1.971,y+.338-.044*Math.abs(i-1.5),z+.059,.018]]
          : [[x+dx,y+.053,z+.084,.038],[x+dx,y-.023,z+.144,.036],[x+dx,y-.135,z+.091,.027]];
        sweep('mage-hand-' + side + '-sculpted-finger-' + i,'body',points,skin,6);
      }
      sweep('mage-hand-' + side + '-thumb','body',[[x-.079,y,z,.044],[x-.147,y+.054,z+.077,.041],
        [x-.158,y+.14,z+.069,.024]],skin,6);
      if (girl) {
        rod('mage-thigh-' + side,'body',[side*.154,1.428,.023],[side*.21,.9,.01],.153,.114,skin);
        rod('mage-shin-' + side,'body',[side*.21,.9,.01],[side*.25,.26,.12],.11,.1,skin);
        sphere('mage-pointed-boot-' + side,'body',[side*.25,.22,.31],[.16,.17,.34]);
        compactRing('mage-boot-band-' + side,'accent',[side*.25,.54,.08],.12);
        ribbon(`hair-long-lock-${side}`, 'dark', [[side * 0.23, 3.1, 0.09], [side * 0.31, 2.78, 0.03], [side * 0.48, 2.49, -0.16], [side * 0.71, 2.36, -0.51]], 0.095, profile.hair);
        ribbon(`hair-front-lock-${side}`, 'dark', [[side * 0.11, 3.17, 0.21], [side * 0.21, 2.89, 0.2], [side * 0.25, 2.57, 0.13]], 0.057, profile.hair);
      } else {
        const near=side===1;
        const hip=[-.046,1.613,near?.143:-.135];
        const knee=near?[.694,1.464,.654]:[.259,.921,-.05];
        const ankle=near?[.163,.561,.573]:[-.589,.481,-.154];
        const toe=near?[-.187,.183,.621]:[-1.035,.199,-.081];
        sweep('mage-thigh-' + side,'body',[[...hip,.189],[(hip[0]+knee[0])*.5,
          (hip[1]+knee[1])*.5,(hip[2]+knee[2])*.5,.221],[...knee,.17]],violet,12);
        const shin=new THREE.Vector3(...ankle).sub(new THREE.Vector3(...knee));
        const at=t=>new THREE.Vector3(...knee).addScaledVector(shin,t).toArray();
        sweep('mage-shin-' + side,'body',[[...knee,.189],[...at(.475),.187],[...ankle,.095]],profile.body,12);
        sphere('mage-round-knee-' + side,'body',knee,[.234,.23,.197],1,violet);
        for(let i=0;i<3;i++) {
          band('mage-shin-inlay-' + side + '-' + i,'accent',at(.158+i*.281),shin,
            [.194,.19,.144][i],.023,rose,12);
        }
        sweep('mage-pointed-boot-' + side,'body',[[...ankle,.118],[ankle[0]-.139,ankle[1]-.175,
          ankle[2]+.017,.131],[...toe,.008]],profile.body,10);
        band('mage-boot-band-' + side,'accent',ankle,shin,.124,.026,rose);
        sculptedPlate(`helmet-cheekguard-${side}`, 'body', [[side * 0.18, 3.12], [side * 0.3, 2.84], [side * 0.155, 2.665], [side * 0.117, 2.795]],[0,0,.16],.075,undefined,[0,side*.1,0]);
      }
    }
    if(girl) {
      cone('layered-robe','body',[0,1.42,0],[.54,.65,.4]);
      compactRing('robe-hem','accent',[0,1.15,0],.47,undefined,undefined,[1,1,.72]);
    } else {
      sphere('layered-robe','body',[0,1.647,0],[.333,.296,.263],1,violet);
      sweep('robe-hem','accent',[[-.291,1.667,.131,.021],[-.038,1.501,.288,.036],
        [.352,1.659,.395,.035],[.753,1.624,.598,.012]],rose);
    }
    compactRing('mage-waist-band', 'accent', [0, 1.76, 0], 0.34, undefined, undefined, [1, 1, 0.72]);
    if (girl) {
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
    } else {
      for (const side of [-1, 1]) {
        const near=side===1;
        const root=near?[.642,1.473,.824]:[.212,.919,.137];
        sculptedPlate('layered-skirt-plate-' + side, 'body',
          [[-.552,.245],[.045,.266],[.285,.117],[.573,-.791],[.324,-.688],[.045,.01],[-.328,-.052]],
          [root[0],root[1],root[2]-.173],.135,near?'#312653':'#523475',[0,-.076,0]);
        const curl = [];
        for (let i=0;i<=24;i++) {
          const angle = i*.417, r = .012+i*.008;
          curl.push([root[0]+Math.cos(angle)*r,root[1]+Math.sin(angle)*r,root[2]+.044]);
        }
        ribbon('robe-spiral-' + side,'accent',curl,.026,rose);
        sweep('mage-flared-robe-edging-' + side,'accent',[[root[0]-.525,root[1]+.231,root[2]-.11,.023],
          [root[0]+.063,root[1]+.253,root[2]-.083,.03],[root[0]+.272,root[1]+.119,root[2]-.076,.026],
          [root[0]+.567,root[1]-.784,root[2]-.046,.007]],rose);
      }
    }
    const hat = girl
      ? [[0,3.116,0,.323],[.131,3.389,-.043,.349],[.529,3.543,-.163,.29],[.911,3.828,-.297,.166],[1.093,4.193,-.317,.01]]
      : [[0,3.069,0,.302],[-.14,3.376,-.054,.312],[-.151,3.635,-.144,.233],
          [.135,3.847,-.237,.14],[.873,4.023,-.243,.009]];
    sweep('pointed-hat','body',hat,profile.body,18,29);
    const path=new THREE.CatmullRomCurve3(hat.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
    for (let i=0; i<4; i++) {
      const t=.021+i*.218, u=4*t, j=Math.floor(u);
      const r=THREE.MathUtils.lerp(hat[j][3],hat[j+1][3],u-j);
      band(i ? 'hat-gilding-' + (i-1) : 'hat-brim','accent',path.getPoint(t).toArray(),
        path.getTangent(t),r,.028,profile.accent,24);
    }
    if (girl) {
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
    } else {
      const axis = new THREE.Vector3(1,.048,0);
      rod('staff','body',[-1.472,2.005,.872],[.859,2.117,.872],.043,.061,profile.staffColor);
      for (const x of [-1.056,-.896,-.736,.442,.623]) {
        band('staff-band-' + x,'accent',[x,2.076+.048*x,.872],axis,.061,.021,'#7ddf9b');
      }
      sweep('staff-crown','body',[[.741,2.112,.872,.091],[.934,2.121,.872,.147],
        [1.19,2.134,.872,.106],[1.536,2.149,.872,.011]],profile.staffColor);
      for(const s of [-1,1]) {
        sweep('staff-crown-border-' + s,'accent',[[.762,2.115,.889,.021],[.947,2.118+s*.156,.931,.027],
          [1.202,2.136+s*.118,.918,.023],[1.536,2.149,.881,.018]],'#b1e7b6');
      }
      sphere('staff-crystal','eye',[.947,2.121,1.003],[.092,.089,.051],1,'#c5e767');
      band('staff-crystal-rim','body',[.947,2.121,1.005],new THREE.Vector3(0,0,1),.114,.023,'#7ddf9b');
      sweep('mage-hand--1-palm-fold','body',[[-.235,3.607,.487,.005],
        [-.146,3.532,.523,.009],[-.039,3.531,.508,.003]],'#b78872',6);
      sweep('mage-hand--1-thenar','body',[[-.24,3.628,.481,.019],
        [-.206,3.554,.496,.039],[-.207,3.464,.465,.007]],skin,7);
      for(const side of [-1,1]) {
        sweep('mage-dark-visor-edge-' + side,'dark',[[0,2.92,.312,.008],
          [side*.138,2.975,.308,.016],[side*.247,3.024,.237,.008]],ink,6);
        sculptedPlate('mage-helmet-overhang-' + side,'body',[[0,.121],[side*.207,.162],
          [side*.249,.066],[side*.179,-.006],[0,-.079]],[0,3.013,.266],.039,'#392260');
        sweep('mage-curved-visored-brow-' + side,'accent',[[0,2.951,.309,.011],
          [side*.155,2.991,.296,.019],[side*.243,3.07,.252,.005]],rose);
        sweep('pauldron-' + side + '-rolled-inner-rim','body',[[side*.21,2.453,.149,.019],
          [side*.309,2.637,.15,.073],[side*.543,2.74,.17,.065],[side*.788,2.688,.141,.009]],'#653579',8);
        sweep('mage-shoulder-highlight-' + side,'accent',[[side*.218,2.482,.178,.005],
          [side*.338,2.657,.222,.017],[side*.575,2.745,.227,.009],[side*.773,2.692,.148,.002]],'#efd7fa',6);
      }
      sweep('mage-tall-helmet-spine','accent',[[0,3.053,.319,.023],[-.323,3.341,.208,.037],
        [-.267,3.679,.099,.037],[.122,3.926,-.158,.032],[.867,4.025,-.235,.006]],rose);
      sweep('mage-visor-rim','accent',[[-.231,3.082,.117,.024],[0,3.005,.314,.026],[.231,3.082,.117,.024]],profile.accent);
    }
    for(const side of [-1,1]) {
      sphere('mage-sculpted-cheek-' + side,'body',[side*.131,2.82,.196],[.061,.048,.042],1,skin);
      rod('mage-lower-lip-' + side,'body',[side*.025,2.763,.282],[side*.008,2.762,.291],.005,.006,'#cf968c');
      if(girl) {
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
      } else {
        sweep('helmet-angular-violet-edging-' + side,'accent',[[side*.201,3.13,.221,.018],
          [side*.267,2.854,.217,.026],[side*.139,2.664,.184,.009]],rose);
        ribbon(`pauldron-${side}-engraved-spiral`,'accent',[[side*.52,2.497,.256],[side*.59,2.487,.265],[side*.63,2.414,.269],[side*.576,2.367,.282],[side*.524,2.41,.284]],.014);
        sculptedPlate(`mage-angular-breastplate-${side}`,'body',[[side*-.018,.15],[side*.215,.06],[side*.2,-.27],[side*.035,-.41]],[0,2.306,.262],.048,'#5c4085');
        rod(`mage-breastplate-curved-trim-${side}`,'accent',[side*.052,2.424,.307],[side*.249,2.315,.325],.018,.021);
        sculptedPlate(`pauldron-${side}-high-flared-armored-shell`,'body',[[side*-.19,-.035],[side*-.25,.21],[side*.035,.38],[side*.38,.36],[side*.28,.11],[side*.075,-.12]],[side*.49,2.39,-.012],.12,'#49356f',[0,side*.12,side*-.07]);
        ribbon(`pauldron-${side}-swept-upper-rose-rim`,'accent',[[side*.27,2.6,.087],[side*.49,2.739,.088],[side*.87,2.681,.077]],.02);
        sculptedPlate(`mage-long-rear-split-armor-tail-${side}`,'body',[[0,.17],[side*.2,.09],[side*.35,-1.22],[side*.18,-1.08],[side*-.04,-.23]],[side*.14,1.77,-.28],.055,'#49356f',[0,side*.3,side*-.06]);
        sculptedPlate(`mage-angular-upper-helmet-brow-${side}`,'body',[[side*-.015,.11],[side*.175,.15],[side*.15,.005],[side*-.007,-.055]],[0,3.046,.184],.065,'#49356f');
        rod(`mage-adult-slanted-brow-${side}`,'dark',[side*.046,2.99,.298],[side*.134,3.011,.253],.008,.006,'#54364b');
      }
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
    const deep = '#08412e', edge = '#0b6d4d', ink = '#061914', skin = '#178a5d';
    sphere('slime-toad-body','body',[0,1.067,-.085],[1.112,.951,.792],2,skin);
    sweep('slime-toad-belly-underside','body',[[-1.383,.274,.094,.064],[-.942,.279,.482,.118],
      [-.461,.183,.699,.116],[0,.159,.831,.112],[.467,.183,.707,.117],
      [.937,.285,.471,.118],[1.381,.277,.115,.064]],skin,12);
    sweep('slime-toad-wet-highlight','accent',[[-.691,.35,.746,.007],
      [-.179,.271,.914,.03],[.247,.289,.923,.019],[.576,.365,.814,.005]],'#72c593');
    sphere('slime-toad-throat','accent',[0,.942,.449],[.882,.632,.393],2,'#288559');
    // The black mouth bends back down at the centre and deepens towards
    // both corners. The lower ridge is continuous with the cheeks.
    const mouth = [[-.86,.922,.63,.076],[-.728,1.232,.742,.152],[-.339,1.46,.817,.106],
      [0,1.397,.844,.058],[.339,1.46,.817,.106],[.728,1.232,.742,.152],[.86,.922,.63,.076]];
    sweep('slime-toad-downturned-mouth','dark',mouth,ink,12,36);
    const lip = mouth.map(([x,y,z]) => [x,y-.162,z+.022,.106]);
    sweep('slime-toad-lower-lip','body',lip,skin,12,36);
    sweep('slime-toad-belly-fold','body',[[-1.29,.397,.053,.112],[-.939,.648,.311,.231],
      [-.6,.438,.565,.197],[0,.344,.662,.189],[.656,.426,.589,.183],[1.031,.497,.351,.224],
      [1.27,.322,.011,.09]],edge,14);
    for (const s of [-1,1]) {
      sweep('slime-toad-forehead-furrow-'+s,'body',[[s*.058,1.834,.496,.031],
        [s*.271,1.974,.479,.049],[s*.484,2.131,.394,.032],[s*.709,2.154,.374,.011]],deep);
      sweep('slime-toad-orbital-highlight-'+s,'accent',[[s*.46,2.116,.484,.009],
        [s*.654,2.177,.418,.024],[s*.826,2.083,.376,.008]],'#5eb587');
      sweep('slime-toad-wattle-fold-'+s,'body',[[s*.202,.472,.866,.022],[s*.63,.348,.758,.097],
        [s*1.018,.391,.592,.119],[s*1.323,.567,.276,.124],[s*1.415,.65,.136,.047]],skin,10);
      sweep('slime-toad-nasal-shadow-'+s,'dark',[[s*.061,1.558,.794,.009],
        [s*.092,1.633,.786,.044],[s*.152,1.673,.779,.012]],ink);
      sphere('slime-toad-eye-brow-' + s,'body',[s*.571,1.881,.271],[.401,.341,.341],2,skin);
      sphere('slime-toad-orbit-' + s,'dark',[s*.584,1.881,.503],[.309,.196,.119],1,ink);
      sphere('slime-toad-eye-' + s,'eye',[s*.612,1.893,.581],[.164,.098,.071],1,'#e8d350');
      sweep('slime-toad-eye-slit-' + s,'dark',[[s*.466,1.845,.616,.019],
        [s*.59,1.889,.654,.029],[s*.764,1.949,.61,.011]],ink);
      sweep('slime-toad-raised-lid-' + s,'body',[[s*.179,1.794,.563,.048],[s*.412,2.017,.571,.099],
        [s*.681,2.116,.502,.069],[s*.902,1.949,.439,.039]],edge);
      sweep('slime-toad-lower-lid-' + s,'body',[[s*.218,1.734,.556,.062],[s*.612,1.742,.596,.066],
        [s*.877,1.811,.546,.031]],deep);
      for (let i=0; i<4; i++) {
        const x = s*(.543+.047*i);
        rod('slime-toad-iris-ray-' + s + '-' + i,'dark',[x,1.896,.65],[x+s*.013,1.932+i*.013,.633],.013,.004,'#866429');
      }
      sphere('slime-toad-catchlight-' + s,'eye',[s*.671,1.941,.644],[.029,.021,.018],0,'#fff8b7');
      sweep('slime-toad-nostril-' + s,'dark',[[s*.056,1.532,.688,.006],[s*.089,1.631,.652,.039],
        [s*.139,1.634,.638,.013]],ink);
      sweep('slime-toad-side-fold-' + s,'body',[[s*.842,1.559,.199,.199],[s*1.036,1.049,.256,.207],
        [s*.961,.816,.452,.174],[s*.73,.986,.683,.132],[s*.43,1.198,.803,.061]],skin,12);
      sweep('slime-toad-cheek-crease-' + s,'dark',[[s*.976,.906,.44,.009],[s*.804,.663,.558,.04],
        [s*.387,.632,.801,.009]],deep);
      sphere('slime-toad-foot-' + s,'body',[s*1.098,.225,.118],[.481,.157,.356],2,skin);
      sweep('slime-toad-neck-roll-' + s,'body',[[s*1.104,.635,.094,.137],[s*.858,.487,.501,.139],
        [s*.326,.272,.771,.139],[s*.049,.219,.817,.04]],skin,12);
      for (let i=0; i<3; i++) sphere('slime-toad-skin-spot-' + s + '-' + i,'dark',
        [s*(.417+i*.193),1.591-i*.157,-.677],[.065,.074,.029],0,deep);
    }
    sweep('slime-toad-interorbital-bridge','body',[[-.41,1.869,.359,.095],
      [-.19,1.971,.32,.143],[0,1.948,.307,.168],[.19,1.971,.32,.143],[.41,1.869,.359,.095]],skin,10);
    sweep('slime-toad-throat-rim','dark',[[-.75,.73,.697,.007],[-.39,.535,.779,.024],
      [-.009,.508,.819,.013],[.362,.519,.796,.021],[.733,.699,.711,.006]],deep);
    for(const side of [-1,1]) {
      sweep('slime-toad-nasal-arch-' + side,'body',[[0,1.581,.713,.049],
        [side*.177,1.682,.651,.132],[side*.541,1.597,.59,.179],[side*.877,1.321,.399,.104]],skin,10);
      sweep('slime-toad-cheek-gloss-' + side,'accent',[[side*.347,1.711,.704,.007],
        [side*.54,1.663,.758,.026],[side*.677,1.579,.668,.004]],'#5fbf8c');
      sweep('slime-toad-chin-cleft-' + side,'dark',[[0,1.089,.864,.004],
        [side*.087,1.174,.872,.019],[side*.275,1.163,.863,.007]],deep);
      sweep('slime-toad-mouth-corner-' + side,'dark',[[side*.727,1.249,.891,.009],
        [side*.817,1.076,.835,.03],[side*.924,.793,.623,.016],[side*.831,.678,.563,.005]],ink);
    }
    sphere('slime-toad-forehead-mark','body',[0,1.918,.465],[.076,.102,.039],1,deep);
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
    const gold = '#efb747', pale = '#d9f3ae', deep = '#0a5839';
    const emerald='#08834e', ink='#071911';
    // Mantle of the trapezius rises from the near shoulder towards the
    // neck. The tilted face projects in front of the far pectoral.
    for(const s of [-1,1]) {
      sweep('genie-trapezius-'+s,'body',[[s*.143,2.64,.031,.225],[s*.404,2.599,-.119,.245],
        [s*.795,2.463,-.103,.227]],emerald,14);
      sweep('genie-collarbone-'+s,'body',[[s*.132,2.56,.211,.048],
        [s*.28,2.611,.338,.066],[s*.465,2.559,.377,.016]],emerald);
      sweep('genie-latissimus-'+s,'body',[[s*.538,2.41,-.176,.165],
        [s*.558,2.089,-.148,.152],[s*.371,1.645,-.111,.126],[s*.249,1.508,.026,.036]],emerald,10);
      sweep('genie-pectoral-fold-'+s,'dark',[[s*.038,2.097,.411,.009],
        [s*.263,2.017,.389,.026],[s*.481,2.081,.331,.013],[s*.618,2.224,.323,.008]],deep);
      sweep('genie-rib-edge-'+s,'body',[[s*.383,2.138,.261,.063],
        [s*.426,1.949,.21,.092],[s*.349,1.713,.124,.024]],deep);
      sweep('genie-ear-fold-'+s,'dark',[[s*.302,3.053,.161,.007],
        [s*.336,3.161,.147,.019],[s*.383,3.143,.103,.007]],deep);
      sweep('genie-closed-lid-'+s,'dark',[[s*.037,3.093,.347,.008],[s*.117,3.074,.343,.021],
        [s*.19,3.09,.315,.017],[s*.264,3.141,.245,.005]],ink);
      sweep('genie-cheek-plane-'+s,'body',[[s*.067,3.027,.317,.034],[s*.128,2.991,.331,.058],
        [s*.229,2.973,.206,.039],[s*.269,3.068,.113,.019]],emerald);
      sweep('genie-nostril-'+s,'dark',[[s*.018,2.966,.438,.009],[s*.083,2.983,.416,.018],[s*.109,2.968,.382,.008]],ink);
      sweep('genie-mouth-corner-'+s,'dark',[[0,2.881,.43,.019],[s*.12,2.835,.419,.016],
        [s*.174,2.849,.355,.008]],ink);
      sweep('genie-temple-crease-'+s,'dark',[[s*.061,3.151,.341,.006],[s*.115,3.183,.332,.015],
        [s*.148,3.241,.312,.005]],deep);
    }
    for (const s of [-1,1]) {
      sweep('genie-jaw-masseter-' + s,'body',[[s*.199,3.057,.135,.114],
        [s*.228,2.989,.196,.112],[s*.161,2.857,.232,.088],[s*.035,2.775,.313,.047]],'#11784b',10);
      sweep('genie-jaw-shadow-' + s,'dark',[[s*.274,2.998,.152,.012],
        [s*.217,2.879,.215,.021],[s*.147,2.801,.283,.008]],deep);
      sweep('genie-chin-beard-'+s,'dark',[[s*.064,2.807,.389,.014],
        [s*.033,2.693,.391,.032],[s*.017,2.464,.358,.021],[s*.047,2.217,.409,.003]],ink);
      sweep('genie-ear-rim-'+s,'body',[[s*.31,2.991,.123,.018],
        [s*.377,3.108,.111,.032],[s*.337,3.206,.097,.044],[s*.269,3.167,.149,.014]],'#30965e');
      sweep('genie-cap-curved-trim-'+s,'accent',[[s*.018,3.497,.201,.011],
        [s*.182,3.494,.166,.019],[s*.242,3.49,.069,.021],[s*.236,3.47,-.089,.006]],'#f5dc8b');
      sweep('genie-pectoral-plane-'+s,'body',[[s*.125,2.438,.359,.066],
        [s*.326,2.522,.342,.123],[s*.48,2.437,.276,.096],[s*.55,2.336,.192,.016]],'#208d4e',11);
      sweep('genie-pectoral-seam-'+s,'dark',[[s*.066,2.166,.477,.009],
        [s*.291,2.066,.436,.019],[s*.509,2.136,.389,.023],[s*.624,2.252,.326,.009]],'#06442c');
    }
    sweep('genie-smoke-corkscrew','accent',[[.293,2.876,-.301,.027],
      [.539,3.17,-.223,.056],[.45,3.346,-.178,.091],[.201,3.281,-.147,.086],
      [.266,3.201,-.146,.053],[.386,3.243,-.172,.018]],pale,10,22);
    sweep('genie-rising-vapour-tip','accent',[[.469,3.157,-.161,.062],
      [.415,3.423,-.183,.097],[.7,3.598,-.144,.048],[.646,3.723,-.186,.011]],pale,9);
    for (let i=0; i<3; i++) {
      const y=1.652+i*.18;
      sweep('genie-oblique-'+i,'body',[[.247,y-.144,.188,.021],
        [.394,y-.067,.169,.091],[.487,y,.059,.108],[.566,y+.129,-.112,.047]],emerald,10);
    }
    sweep('genie-smoke-plume','accent',[[.643,2.814,-.342,.041],[.682,3.089,-.307,.056],
      [.528,3.167,-.26,.046],[.586,3.285,-.311,.045],[.782,3.23,-.312,.021],[.665,3.199,-.325,.006]],pale,10,28);
    sweep('genie-spiral-tail-mist','accent',[[.098,.291,.223,.057],[-.14,.394,.279,.053],
      [-.029,.568,.348,.046],[.149,.564,.276,.051],[.259,.453,.346,.031],[.111,.438,.407,.007]],pale,10,23);
    sphere('genie-muscular-trunk', 'body', [0, 2.047, -.053], [.684,.746,.422]);
    for (const side of [-1, 1]) {
      sphere(`genie-pectoral-${side}`, 'body', [side * 0.28, 2.3, 0.25], [0.4, 0.34, 0.24]);
      sphere(`genie-deltoid-${side}`, 'body', [side * 0.69, 2.4, 0.02], [0.38, 0.42, 0.38]);
      const forward = side === -1;
      const elbow = forward ? [-.527,1.824,.199] : [1.067,2.018,-.254];
      const wrist = forward ? [-.824,1.117,.693] : [.938,1.581,-.059];
      const fist = forward ? [-.944,1.013,.974] : [.885,1.369,.113];
      rod('upper-arm-' + side + '-genie','body',[side*.67,2.37,0],elbow,.276,.211);
      const bicep = forward ? [-.59,2.051,.227] : [1.013,2.153,-.164];
      sphere('upper-arm-' + side + '-genie-biceps','body',bicep,[.278,.373,.26],2);
      sweep('gauntlet-' + side + '-genie-forearm','body',[[...elbow,.217],
        [...new THREE.Vector3(...elbow).lerp(new THREE.Vector3(...wrist),.4).toArray(),.264],[...wrist,.17]],profile.body,12);
      const axis = new THREE.Vector3(...elbow).sub(new THREE.Vector3(...wrist));
      const near = new THREE.Vector3(...wrist).addScaledVector(axis,.269).toArray();
      rod('gauntlet-' + side + '-genie-cuff-shell','accent',wrist,near,.206,.234,gold);
      band('gauntlet-' + side + '-genie-gold-cuff','accent',wrist,axis,.213,.032,gold);
      band('gauntlet-' + side + '-genie-gold-cuff-rim','accent',near,axis,.247,.022,'#f0d878');
      sphere('hand-' + side + '-genie-fist','body',fist,[.263,.251,.244],2);
      // Continue the wrist through the gold cuff to the heel of the palm.
      // A sphere alone exposes a sliver of backdrop at oblique views.
      rod('hand-' + side + '-genie-palm-heel','body',wrist,fist,.162,.206,emerald);
      sweep('gauntlet-'+side+'-genie-flexor','body',[[elbow[0],elbow[1],elbow[2]+.148,.061],
        [elbow[0]*.58+wrist[0]*.42,elbow[1]*.58+wrist[1]*.42,elbow[2]*.58+wrist[2]*.42+.173,.105],
        [wrist[0],wrist[1],wrist[2]+.157,.021]],emerald,10);
      const wristEdge=new THREE.Vector3(...wrist).addScaledVector(axis,.473);
      sweep('gauntlet-'+side+'-genie-extensor','body',
        [[elbow[0]+side*.083,elbow[1]+.101,elbow[2]-.097,.094],
          [wristEdge.x+side*.153,wristEdge.y+.103,wristEdge.z-.094,.129],
          [near[0]+side*.118,near[1],near[2]-.075,.057]],'#147240',10);
      const gemCenter=forward?[-.79,1.251,.757]:[.834,1.672,.047];
      sphere('gauntlet-'+side+'-genie-cuff-inlay','dark',gemCenter,[.042,.102,.071],1,'#905225');
      sphere('gauntlet-'+side+'-genie-cuff-stone','accent',
        [gemCenter[0]-.029,gemCenter[1],gemCenter[2]+.024],[.032,.071,.053],1,'#f4d174');
      sweep('upper-arm-'+side+'-genie-muscle-fold','body',[[side*.748,2.331,.289,.014],
        [bicep[0],bicep[1],bicep[2]+.229,.039],[elbow[0],elbow[1]+.032,elbow[2]+.181,.009]],deep);
      const [x,y,z]=fist;
      for(let finger=0;finger<4;finger++) {
        const dx=(finger-1.5)*.104;
        sweep('hand-' + side + '-genie-knuckle-' + finger,'body',[[x+dx,y+.163,z+.148,.072],
          [x+dx,y+.016,z+.233,.061],[x+dx,y-.137,z+.169,.047]],profile.body);
        rod('hand-' + side + '-genie-finger-crease-' + finger,'dark',[x+dx+.046,y+.112,z+.223],
          [x+dx+.046,y-.09,z+.208],.009,.005,deep);
      }
      sweep('hand-' + side + '-genie-folded-thumb','body',[[x-side*.177,y,z+.078,.091],
        [x-side*.162,y+.178,z+.129,.099],[x-side*.032,y+.248,z+.139,.066]],profile.body);
      sweep('genie-shoulder-gold-torque-' + side,'accent',[[side*.454,2.337,-.384,.07],
        [side*.548,2.785,-.104,.074],[side*.618,2.742,.239,.079],
        [side*.603,2.396,.487,.074],[side*.468,2.087,.319,.059],[side*.477,2.012,-.189,.041]],gold,12);
      sphere(`genie-ear-${side}`, 'body', [side * 0.29, 3.09, 0.07], [0.085, 0.17, 0.08], 0);
      compactRing(`genie-ear-gold-hoop-${side}`, 'accent', [side * 0.32, 2.99, 0.14], 0.058, [0, 0, 0], gold);
      ribbon(`genie-narrow-closed-eye-${side}`, 'dark', [[side * 0.05, 3.11, 0.313], [side * 0.14, 3.08, 0.32], [side * 0.23, 3.13, 0.275]], 0.014, '#10291e');
      sweep('genie-downward-moustache-' + side,'dark',[[side*.025,2.904,.414,.041],[side*.131,2.887,.406,.035],
        [side*.216,2.669,.435,.029],[side*.247,2.227,.589,.016],[side*.306,1.943,.603,.004]],'#081a14');
      sweep('genie-profile-brow-' + side,'body',[[side*.038,3.121,.361,.037],[side*.154,3.169,.324,.035],
        [side*.263,3.143,.186,.017]],deep);
    }
    for (let row = 0; row < 3; row += 1) sphere(`genie-abdominal-volume-${row}`, 'body', [0, 1.59 + row * 0.21, 0.29], [0.29 - row * 0.025, 0.18, 0.12]);
    rod('genie-neck', 'body', [0, 2.54, 0], [0, 2.88, 0.05], 0.24, 0.2);
    sphere('genie-bald-head', 'body', [0, 3.12, 0.05], [0.31, 0.4, 0.29],2,emerald);
    sphere('genie-prominent-chin', 'body', [0, 2.82, 0.19], [0.22, 0.183, 0.22],2,emerald);
    part('genie-long-angular-nose',skullLoft([[.248,3.061,.097,.152],[.334,3.047,.067,.13],
      [.421,3.014,.068,.06],[.525,2.979,.025,.017]]),'body',[0,0,0],undefined,undefined,emerald);
    ribbon('genie-narrow-black-goatee', 'dark', [[0, 2.82, 0.396], [0.015, 2.65, 0.37], [0.01, 2.42, 0.32]], 0.026, '#12291f');
    sphere('genie-blue-red-gold-cap', 'dark', [0, 3.48, -0.015], [0.26, 0.13, 0.235], 2, '#193f75');
    compactRing('genie-cap-red-band', 'dark', [0, 3.43, 0], 0.278, undefined, '#ab4027', [1, 1, 0.91]);
    compactRing('genie-cap-gold-rim', 'accent', [0, 3.47, -0.015], 0.26, undefined, gold, [1, 1, 0.82]);
    sphere('genie-cap-gold-button', 'accent', [0, 3.611, 0], [0.043, 0.026, 0.043], 0, gold);
    sweep('genie-tapered-green-mist-tail','body',[[0,1.548,0,.356],[.068,1.284,.127,.289],
      [.326,1.05,.176,.174],[.419,.839,-.056,.131],[.263,.614,.093,.099],[.014,.325,.091,.039],[-.19,.215,.04,.009]],profile.body,14,32);
    sweep('genie-raised-vapour','accent',[[.714,2.582,-.217,.025],[.514,2.83,-.329,.042],
      [.64,3.131,-.368,.04],[.917,3.019,-.368,.041],[.788,2.931,-.351,.009]],pale);
    ribbon('genie-pale-mist-curl', 'accent', [[-0.19, 0.22, 0.07], [-0.44, 0.39, 0.03], [-0.32, 0.58, 0.04], [-0.1, 0.54, 0.05], [-0.15, 0.4, 0.07]], 0.043, pale);
    ribbon('genie-pale-shoulder-mist-curl', 'accent', [[0.18, 2.67, -0.2], [0.38, 2.98, -0.22], [0.22, 3.23, -0.24], [0.02, 3.19, -0.25], [0.03, 3.03, -0.24], [0.16, 3.08, -0.24]], 0.034, pale);
    return true;
  }

  if (profile.anatomy === 'mystical-elf-prayer') {
    const ivory = '#e4e9dc', hair = '#bd8f2b', green = '#477d49', blue = '#46a6dd';
    part('elf-inferred-green-robe', new THREE.CylinderGeometry(0.34, 0.61, 1.66, 12), 'body', [0, 0.93, -0.02], [1, 1, 0.64], undefined, green);
    sphere('elf-green-bodice', 'body', [0, 1.87, 0.02], [0.47, 0.59, 0.27], 1, '#548453');
    for (const side of [-1, 1]) {
      ribbon(`elf-green-gown-fold-${side}`, 'dark', [[side * 0.13, 1.61, 0.29], [side * 0.23, 1.04, 0.33], [side * 0.39, 0.28, 0.3]], 0.018, '#2b5638');
      sphere(`elf-blue-shoulder-${side}`, 'body', [side * 0.41, 2.41, 0.015], [0.22, 0.24, 0.22], 1, blue);
      const elbow = [side * 0.512, 1.656, 0.12], wrist = [side * 0.07, 2.214, 0.43];
      rod(`prayer-upper-arm-${side}`, 'body', [side * 0.43, 2.41, 0], elbow, 0.12, 0.095, blue);
      sweep('prayer-forearm-' + side,'body',[[...elbow,.092],[side*.282,1.484,.149,.107],
        [side*.126,1.554,.256,.113],[...wrist,.082]],blue,10);
      sphere(`prayer-clasped-palm-${side}`, 'body', [side * 0.066, 2.281, 0.48], [0.085, 0.17, 0.078], 1, blue);
      for (let finger = 0; finger < 4; finger += 1) {
        const y = 2.208 + finger * 0.054 + side*.013;
        ribbon(`prayer-interlaced-finger-${side}-${finger}`, 'body', [[side * 0.1, y, 0.51], [-side * 0.005, y + 0.035, 0.56], [-side * 0.065, y + 0.003, 0.515]], 0.025, finger % 2 ? '#80c7e8' : blue);
      }
      ribbon(`prayer-thumb-${side}`, 'body', [[side * 0.14, 2.281, 0.465], [side * 0.07, 2.427, 0.49], [side * 0.015, 2.441, 0.52]], 0.035, blue);
      const shoulder = new THREE.Shape();shoulder.moveTo(side * 0.49, 2.02);shoulder.quadraticCurveTo(side * 0.84, 1.92, side * 0.87, 2.28);shoulder.lineTo(side * 0.79, 2.69);shoulder.quadraticCurveTo(side * 0.71, 2.44, side * 0.57, 2.3);shoulder.closePath();
      part(`elf-ivory-shoulder-crescent-${side}`, new THREE.ExtrudeGeometry(shoulder, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 6 }), 'accent', [0, 0, 0.15], undefined, undefined, ivory);
      const crown = new THREE.Shape();crown.moveTo(0, 3.27);crown.quadraticCurveTo(side * 0.18, 3.39, side * 0.36, 3.47);crown.quadraticCurveTo(side * 0.41, 3.7, side * 0.6, 3.87);crown.quadraticCurveTo(side * 0.56, 3.67, side * 0.55, 3.47);crown.quadraticCurveTo(side * 0.59, 3.27, side * 0.51, 3.02);crown.quadraticCurveTo(side * 0.51, 3.3, side * 0.36, 3.32);crown.quadraticCurveTo(side * 0.17, 3.31, 0, 3.13);crown.closePath();
      part(`elf-white-swept-crown-horn-${side}`, new THREE.ExtrudeGeometry(crown, { depth: 0.065, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 6 }), 'accent', [0, 0, 0.29], undefined, undefined, ivory);
      sweep('elf-white-inner-crown-prong-' + side,'accent',[[0,3.288,.362,.024],
        [side*.126,3.571,.299,.019],[side*.245,3.749,.197,.025],[side*.33,3.631,.114,.006]],ivory);
      sweep('elf-swept-ivory-brow-' + side,'accent',[[0,3.184,.355,.034],
        [side*.19,3.346,.346,.067],[side*.417,3.393,.292,.104],[side*.518,3.268,.252,.04],
        [side*.511,3.032,.218,.008]],'#d0d8d1',12);
      sweep('elf-inner-horn-shading-' + side,'dark',[[0,3.145,.346,.013],
        [side*.217,3.281,.366,.022],[side*.377,3.294,.346,.014],[side*.461,3.186,.261,.006]],'#94aaac',7);
      sweep('elf-lateral-crown-spire-' + side,'body',[[side*.48,3.237,.295,.023],
        [side*.482,3.443,.299,.085],[side*.505,3.662,.284,.051],[side*.608,3.863,.275,.007]],ivory);
      sweep('elf-layered-hair-shade-' + side,'dark',[[side*.199,3.56,.082,.084],
        [side*.337,3.23,.079,.157],[side*.378,2.793,.026,.153],
        [side*.455,2.365,.037,.087]],'#825424',12);
      for(let strand=0;strand<6;strand++) {
        const x=side*(.245+.04*strand);
        sweep('elf-fine-front-strand-' + side + '-' + strand,'body',[[x*.385,3.637,.137,.031],
          [x*.838,3.428,.236,.035],[x*.903,3.166,.229,.026],[x,2.728,.196,.031],
          [x*1.166,2.342,.133,.01]],strand%2?'#bd8725':'#e5af39',7,17);
      }
      sweep('elf-brow-shadow-' + side,'body',[[side*.045,3.138,.329,.004],
        [side*.121,3.179,.321,.008],[side*.216,3.163,.262,.003]],'#2f6485');
      for(let lash=0;lash<3;lash++) {
        const x=.151+lash*.022;
        sweep('elf-outer-lash-' + side + '-' + lash,'dark',[[side*x,3.016+lash*.009,.334-lash*.012,.008],
          [side*(x+.021),3.015+lash*.011,.342-lash*.011,.006],
          [side*(x+.042),3.044+lash*.015,.338-lash*.012,.002]],'#1b334d',6);
      }
      sweep('prayer-forearm-taper-' + side,'body',[[side*.126,1.554,.256,.116],
        [side*.107,1.773,.378,.122],[side*.083,2.092,.439,.089],[side*.068,2.219,.446,.07]],blue,12);
      sweep('elf-collarbone-' + side,'body',[[side*.027,2.424,.215,.005],
        [side*.152,2.459,.205,.011],[side*.408,2.479,.192,.006]],'#87cbec');
      sweep('elf-folded-shoulder-light-' + side,'body',[[side*.493,2.047,.265,.022],
        [side*.705,2.086,.309,.071],[side*.793,2.343,.283,.057],[side*.788,2.669,.212,.009]],'#fafaf0');

      ribbon(`elf-dark-closed-eyelid-${side}`, 'dark', [[side * 0.08, 3.025, 0.326], [side * 0.17, 3.01, 0.317], [side * 0.245, 3.05, 0.27]], 0.009, '#23475e');
      sweep('elf-tapered-closed-lash-' + side,'dark',[[side*.059,3.041,.321,.005],
        [side*.144,3.014,.334,.019],[side*.201,3.032,.309,.014],[side*.248,3.084,.264,.003]],'#1c4353');
      sweep('elf-raised-temple-' + side,'body',[[side*.048,3.145,.309,.012],[side*.129,3.178,.286,.019],
        [side*.219,3.152,.229,.006]],'#479cc6');
      sweep('elf-neck-contour-' + side,'body',[[side*.061,2.792,.105,.02],[side*.115,2.577,.068,.023],
        [side*.364,2.514,.179,.05]],blue);
      for(let i=0;i<5;i++) {
        const x=side*(.217+i*.039);
        sweep('elf-golden-lock-' + side + '-' + i,'dark',[[x*.32,3.519,.119,.063],[x,3.306,.148,.058],
          [x*1.023,2.895,.149,.054],[x*1.085,2.441,.13,.035]],i%2?'#b48522':'#dfac3a',8,13);
        sweep('elf-gown-pleat-' + side + '-' + i,'body',[[x*.49,1.719,.227,.036],
          [x*.86,1.086,.206,.064],[x*1.287,.159,.234,.086]],i%2?'#396c3f':'#64965a');
      }
      sweep('elf-shoulder-edging-' + side,'accent',[[side*.482,2.053,.224,.053],[side*.763,2.073,.239,.066],
        [side*.822,2.342,.227,.06],[side*.795,2.63,.203,.012]],ivory);
      sweep('prayer-wrist-crease-' + side,'body',[[side*.161,2.157,.431,.017],[side*.114,2.107,.498,.018],
        [side*.031,2.111,.511,.012]],'#559bc9');
      // The narrow gold point and two inner returns sit below the ivory brow.
      sweep('elf-gold-return-' + side,'dark',[[0,3.028,.354,.009],
        [side*.064,3.13,.368,.029],[side*.105,3.202,.352,.014]],'#9e6e22',7);
      sweep('elf-fringe-wire-' + side,'body',[[side*.052,3.245,.367,.01],
        [side*.027,3.145,.389,.014],[side*.004,3.027,.357,.002]],'#f9c861',6);
      sweep('elf-inner-diadem-' + side,'accent',[[0,3.153,.393,.009],
        [side*.123,3.263,.407,.023],[side*.275,3.325,.414,.031],[side*.402,3.338,.391,.006]],'#faf7e8',8);
      sweep('elf-diadem-shadow-' + side,'dark',[[0,3.125,.39,.006],
        [side*.131,3.236,.403,.013],[side*.27,3.292,.399,.009],[side*.379,3.318,.387,.003]],'#758992',6);
      for(let i=0;i<3;i++) {
        const u=.041+i*.057;
        sweep('elf-hair-part-' + side + '-' + i,'body',[[side*u*.38,3.731,.04,.007],
          [side*u,3.658,.167,.023],[side*u*1.117,3.483,.242,.021],
          [side*(.037+u),3.245,.307,.006]],i===1?'#926628':'#dda033',7);
      }
      sweep('prayer-thumb-crease-' + side,'body',[[side*.107,2.388,.531,.004],
        [side*.07,2.412,.548,.007],[side*.025,2.43,.544,.003]],'#2a759c',6);
      sweep('elf-shoulder-nacre-' + side,'body',[[side*.524,2.061,.318,.011],
        [side*.686,2.119,.327,.064],[side*.772,2.363,.304,.041],
        [side*.786,2.67,.225,.006]],'#f9f9e9',8);
      const curtain = new THREE.Shape();curtain.moveTo(side * 0.19, 3.47);curtain.quadraticCurveTo(side * 0.48, 3.45, side * 0.43, 2.29);curtain.lineTo(side * 0.27, 2.3);curtain.lineTo(side * 0.21, 3.03);curtain.closePath();
      part(`elf-long-blond-hair-curtain-${side}`, new THREE.ExtrudeGeometry(curtain, { depth: 0.2, bevelEnabled: false, curveSegments: 8 }), 'dark', [0, 0, -0.12], undefined, undefined, hair);
      for (let strand = 0; strand < 4; strand += 1) rod(`elf-blond-hair-strand-${side}-${strand}`, 'dark', [side * (0.27 + strand * 0.045), 3.33, 0.1], [side * (0.3 + strand * 0.029), 2.31, 0.12], 0.012, 0.009, strand % 2 ? '#e0b94e' : '#94712b');
    }
    sphere('elf-bare-blue-upper-chest', 'body', [0, 2.38, 0], [.482,.252,.235], 2, blue);
    rod('elf-long-blue-neck', 'body', [0, 2.46, 0], [0, 2.84, 0.015], 0.115, 0.1, blue);
    sphere('elf-serene-blue-face', 'body', [0, 3.07, 0.06], [.275,.382,.258], 2, profile.body);
    sphere('elf-small-blue-nose', 'body', [0, 2.97, 0.317], [0.035, 0.055, 0.03], 0, '#82c7e3');
    sweep('elf-quiet-mouth','dark',[[-.048,2.871,.276,.004],[0,2.865,.286,.008],
      [.048,2.871,.276,.004]],'#32728f');
    sweep('elf-lower-lip','body',[[-.027,2.846,.273,.005],[0,2.841,.277,.011],
      [.027,2.846,.273,.005]],'#a1d6e8');
    sweep('elf-nasal-bridge','body',[[0,3.066,.304,.019],[0,2.975,.329,.028],
      [0,2.936,.326,.015]],'#86ccee');
    sphere('elf-golden-hair-crown', 'dark', [0,3.386,-.042],[.371,.358,.317],2,hair);
    cone('elf-central-blond-fringe', 'dark', [0, 3.171, 0.344], [0.091, 0.293, 0.041], [Math.PI, 0, 0], '#cba13e');
    ribbon('elf-white-curved-chest-trim', 'accent', [[-0.7, 2.08, 0.21], [-0.4, 2.02, 0.32], [0, 2.01, 0.34], [0.4, 2.02, 0.32], [0.7, 2.08, 0.21]], 0.042, ivory);

    sweep('elf-fitted-ivory-neckline','accent',[[-.664,2.062,.231,.078],[-.336,2.102,.309,.091],
      [0,2.059,.323,.089],[.336,2.102,.309,.091],[.664,2.062,.231,.078]],ivory,12);
    band('elf-hem','body',[0,.119,-.02],new THREE.Vector3(0,1,0),.565,.027,'#345f41');
    return true;
  }

  if (profile.anatomy === 'blue-armored-rodent') {
    const fur = '#9883a5', armor = '#377bb3', rim = '#78b2d1', shield = '#51645d', ivory = '#e5ebda';
    // The helmet has a dark recessed band behind the silver-blue brow,
    // with a swept ridge from the crown to the cheeks.
    for (const s of [-1,1]) {
      sweep('beaver-helmet-brow-liner-'+s,'dark',[[0,3.297,.436,.039],
        [s*.209,3.258,.428,.061],[s*.414,3.191,.319,.038],[s*.512,3.19,.14,.016]],'#1a2548');
      sweep('beaver-helmet-crest-'+s,'accent',[[0,3.473,.381,.012],
        [s*.237,3.435,.352,.038],[s*.383,3.354,.313,.044],[s*.559,3.368,.068,.012]],armor);
      sweep('beaver-frown-'+s,'dark',[[s*.116,2.988,.49,.012],
        [s*.217,3.012,.498,.027],[s*.334,3.06,.456,.022],[s*.443,3.113,.314,.007]],'#241831');
      sweep('beaver-cheek-'+s,'body',[[s*.192,2.754,.558,.1],[s*.317,2.671,.429,.139],
        [s*.417,2.68,.199,.087]],fur);
      sweep('beaver-mouth-line-'+s,'dark',[[0,2.586,.752,.014],
        [s*.181,2.573,.682,.021],[s*.313,2.659,.652,.013],[s*.362,2.666,.53,.005]],'#3a293e');
      sculptedPlate('beaver-ear-inset-'+s,'dark',[[s*.465,3.196],[s*.843,3.531],[s*.637,3.127]],
        [0,0,.124],.03,'#643e68');
      sweep('beaver-boot-seam-'+s,'accent',[[s*.193,.417,.664,.014],
        [s*.514,.437,.721,.021],[s*.737,.337,.514,.013],[s*.806,.247,.497,.006]],rim);
      sweep('beaver-hip-tab-edge-'+s,'accent',[[s*.167,1.451,.348,.012],
        [s*.499,1.487,.342,.031],[s*.542,1.158,.346,.023],[s*.222,.998,.369,.009]],rim);
      for(let i=0;i<3;i++){
        const x=.239+.075*i;
        sweep('beaver-cheek-fur-'+s+'-'+i,'body',[[s*x,2.711,.572-.116*i,.036],
          [s*(x+.043),2.574,.493-.086*i,.073],[s*(x+.107),2.513,.389-.077*i,.007]],'#83618f');
      }
    }
    sphere('beaver-round-purple-body', 'body', [0, 1.61, -0.05], [0.6, 0.71, 0.39], 1, fur);
    sphere('beaver-blue-chest-cuirass', 'accent', [0, 1.928, 0.08], [0.741, 0.636, 0.476], 1, '#1e3c69');
    sphere('beaver-blue-chest-front-plate', 'accent', [0, 2.028, 0.397], [.621,.451,.212], 2, '#3775b2');
    box('beaver-pale-blue-belt', 'accent', [0,1.616,.453],[1.048,.109,.153], undefined, rim);
    box('beaver-black-belt-buckle', 'dark', [0,1.612,.556], [0.21, 0.18, 0.075], undefined, '#182c35');
    box('beaver-buckle-inner-band', 'accent', [0,1.612,.598], [0.13, 0.07, 0.016], undefined, '#5390b5');
    for (const side of [-1, 1]) {
      sphere(`beaver-purple-haunch-${side}`, 'body', [side * .348, 1.027, 0], [.359, .433, .359], 1, fur);
      rod(`beaver-short-fur-shin-${side}`, 'body', [side * 0.34, 0.87, 0.05], [side * 0.39, 0.44, 0.13], 0.21, 0.17, '#879581');
      sphere(`beaver-blue-rounded-boot-${side}`, 'accent', [side * .493, .314, .23], [.49, .245, .548], 2, armor);
      for (let i=0;i<3;i++) {
        const y=2.782-i*.065;
        sweep('beaver-whisker-' + side + '-' + i,'dark',[[side*.217,y,.698,.012],
          [side*.337,y+.018,.653,.01],[side*.435,y-.013,.54,.004]],'#523353',5);
      }
      const tab = new THREE.Shape();tab.moveTo(side * 0.08, 1.45);tab.lineTo(side * 0.56, 1.51);tab.lineTo(side * 0.58, 1.12);tab.lineTo(side * 0.19, 0.97);tab.closePath();
      part(`beaver-blue-hip-tab-${side}`, new THREE.ExtrudeGeometry(tab, { depth: 0.07, bevelEnabled: false }), 'accent', [0, 0, 0.24], undefined, undefined, armor);
      sphere(`beaver-blue-shoulder-${side}`, 'accent', [side * 0.65, 2.37, 0], [0.24, 0.29, 0.27], 1, armor);
      cone(`beaver-blue-shoulder-spike-${side}`, 'accent', [side * 0.68, 2.69, -0.015], [0.09, 0.47, 0.09], [0, 0, -side * 0.14], '#316a98');
      const elbow = [side * 0.86, 1.98, 0.29], wrist = [side * 0.92, 1.78, 0.49];
      rod(side === -1 ? 'beaver-sword-arm-upper' : 'beaver-shield-arm-upper', 'body', [side * 0.67, 2.37, 0], elbow, 0.16, 0.14, fur);
      rod(side === -1 ? 'beaver-sword-arm-forearm' : 'beaver-shield-arm-forearm', 'body', elbow, wrist, 0.15, 0.12, fur);
      sphere(side === -1 ? 'beaver-sword-hand-fist' : 'beaver-shield-hand-fist', 'body', wrist, [0.19, 0.22, 0.18], 1, fur);
      for (let finger = 0; finger < 3; finger += 1) rod(side === -1 ? `beaver-sword-fist-fold-${finger}` : `beaver-shield-fist-fold-${finger}`, 'dark', [side * 0.94 - 0.11, 1.68 + finger * 0.07, 0.62], [side * 0.94 + 0.09, 1.68 + finger * 0.07, 0.62], 0.009, 0.008, '#594666');
      for (let i=0; i<4; i++) {
        const x=.127+.112*i;
        sweep('beaver-fur-fringe-' + side + '-' + i,'body',[[x*side,1.192,.198,.108],[x*side,.933,.264,.106],
          [side*(x+.059),.696+.071*(i%2),.182,.013]],i%2?'#8a6e9c':fur);
        if (side<0) {
          const h=1.697+.092*i;
          sweep('beaver-sword-fist-digit-' + i,'body',[[-1.067,h,.493,.069],[-1.028,h,.642,.067],
            [-.896,h+.009,.673,.061],[-.829,h+.031,.546,.049]],i%2?'#a18caa':fur);
        }
      }
      sweep('beaver-eye-line-' + side,'dark',[[side*.172,2.995,.461,.019],
        [side*.321,3.055,.448,.027],[side*.424,3.087,.386,.006]],'#28213e');
      const ear = new THREE.Shape();ear.moveTo(side * 0.3, 3.12);ear.lineTo(side * 0.9, 3.61);ear.lineTo(side * 0.66, 2.98);ear.closePath();
      part(`beaver-large-pointed-purple-ear-${side}`, new THREE.ExtrudeGeometry(ear, { depth: 0.15, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1 }), 'body', [0, 0, -0.05], undefined, undefined, fur);
      cone(`beaver-dark-ear-inner-${side}`, 'dark', [side * 0.64, 3.28, 0.06], [0.18, 0.34, 0.035], [0, 0, -side * 0.62], '#352944');
      sphere(`beaver-white-eye-sclera-${side}`, 'accent', [side * 0.305, 2.93, 0.415], [0.125, 0.105, 0.045], 0, ivory);
      sphere(`beaver-red-eye-${side}`, 'eye', [side * 0.31, 2.945, 0.451], [0.074, 0.083, 0.022], 1);
      sphere(`beaver-black-eye-pupil-${side}`, 'dark', [side * 0.31, 2.945, 0.472], [0.025, 0.06, 0.008], 0, '#172132');
      sphere(`beaver-eye-white-glint-${side}`, 'eye', [side * 0.29, 2.98, 0.479], [0.018, 0.02, 0.007], 0, '#f2f5ec');
      rod(`beaver-dark-angry-brow-${side}`, 'dark', [side * 0.17, 3.045, 0.43], [side * 0.43, 3.1, 0.39], 0.021, 0.012, '#292737');
      cone(`beaver-helmet-top-spike-${side}`, 'accent', [side * 0.216, 3.61, -0.03], [0.087, 0.551, 0.087], [0, 0, -side * 0.22], '#317aa4');
      box(`beaver-blue-helmet-cheekguard-${side}`, 'accent', [side * 0.48, 2.83, -0.005], [0.14, 0.62, 0.35], [0, 0, -side * 0.12], '#225481');
      sweep('beaver-helmet-side-swoop-' + side,'accent',[[side*.27,3.318,.344,.036],
        [side*.434,3.367,.16,.096],[side*.69,3.469,-.043,.039]],rim);
      sweep('beaver-toe-' + side,'accent',[[side*.356,.314,.241,.224],[side*.641,.256,.473,.17],
        [side*.916,.198,.599,.037]],armor);
      rod(`beaver-pale-cheekguard-rim-${side}`, 'accent', [side * 0.52, 3.14, 0.2], [side * 0.48, 2.54, 0.25], 0.035, 0.029, rim);
    }
    sphere('beaver-rounded-purple-head', 'body', [0, 2.98, 0], [0.5, 0.55, 0.42], 1, fur);
    sphere('beaver-projecting-rodent-muzzle', 'body', [0, 2.729, 0.416], [0.381, 0.245, 0.362], 2, '#bea6cb');
    sphere('beaver-black-rodent-nose', 'dark', [0, 2.84, 0.756], [0.122, 0.094, 0.077], 1, '#15212a');
    ribbon('beaver-dark-muzzle-smile', 'dark', [[-0.26, 2.66, 0.633], [-0.13, 2.6, 0.736], [0, 2.59, 0.761], [0.13, 2.6, 0.736], [0.26, 2.66, 0.633]], 0.012, '#513d5b');
    for (const side of [-1, 1]) box(`beaver-large-incisor-${side}`, 'accent', [side * .044, 2.539, .731], [.077, .126, .055], [0, 0, -side * 0.07], ivory);
    sphere('beaver-deep-blue-helmet-crown', 'accent', [0, 3.4, -0.04], [0.48, 0.25, 0.43], 1, '#203b6c');
    ribbon('beaver-blue-helmet-swept-brow', 'accent', [[-0.47, 3.22, 0.21], [-0.22, 3.31, 0.35], [0, 3.34, 0.39], [0.22, 3.31, 0.35], [0.47, 3.22, 0.21]], 0.065, '#6096bd');
    const tail = [[0, 1.18, -0.41], [0.64, 0.9, -0.78], [1.12, 1.07, -0.82], [1.45, 1.76, -0.71], [1.57, 2.42, -0.57], [1.47, 3.05, -0.42]];
    for (let segment = 1; segment < tail.length; segment += 1) rod(`beaver-long-curved-segmented-tail-${segment}`, 'body', tail[segment - 1], tail[segment], 0.115 - segment * 0.012, 0.115 - (segment + 1) * 0.012, segment % 2 ? '#a3b6a3' : '#6f897c');
    const blade = new THREE.Shape();blade.moveTo(-1.16, 2.27);blade.lineTo(-1.38, 3.64);blade.lineTo(-1.06, 3.89);blade.lineTo(-0.75, 3.26);blade.lineTo(-0.79, 2.28);blade.closePath();
    part('sword-beaver-wide-pentagonal-blade', new THREE.ExtrudeGeometry(blade, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 1 }), 'accent', [0, 0, 0.48], undefined, undefined, '#c2d3ce');
    rod('sword-beaver-dark-center-groove', 'dark', [-0.98, 2.3, 0.63], [-1.08, 3.56, 0.63], 0.012, 0.004, '#44565d');
    rod('sword-beaver-grip', 'dark', [-0.97, 1.54, 0.5], [-0.97, 2.26, 0.5], 0.07, 0.07, '#3f564c');
    rod('sword-beaver-greenish-crossguard', 'accent', [-1.36, 2.25, 0.54], [-0.6, 2.25, 0.54], 0.06, 0.06, '#899f85');
    compactRing('sword-beaver-hilt-gem-rim', 'accent', [-0.98, 2.25, 0.575], 0.13, [0, 0, 0], '#b4c5b1');
    sphere('sword-beaver-emerald-hilt-gem', 'eye', [-0.98, 2.25, 0.62], [0.075, 0.075, 0.05], 1, '#439b45');
    sweep('beaver-back-tail-ridge','body',tail.map(([x,y,z],i)=>
      [x,y,z+.016,.12-.015*i]),'#89a380',10,32);
    for (const side of [-1,1]) {
      sweep('beaver-breastplate-edge-' + side,'dark',[[side*.192,2.449,.418,.011],
        [side*.462,2.313,.45,.04],[side*.619,2.023,.407,.034],[side*.542,1.718,.378,.012]],'#0d1f3b');
      sweep('beaver-helmet-gorget-' + side,'accent',[[side*.524,3.104,.159,.03],
        [side*.538,2.799,.186,.069],[side*.523,2.546,.192,.052],[side*.365,2.473,.221,.009]],'#174683');
      sweep('beaver-helmet-gorget-glint-' + side,'accent',[[side*.544,3.094,.19,.013],
        [side*.561,2.782,.247,.019],[side*.538,2.539,.242,.011],[side*.394,2.485,.241,.005]],'#a3d8ed');
      sweep('beaver-boot-welt-' + side,'dark',[[side*.106,.19,.369,.009],
        [side*.456,.156,.65,.022],[side*.781,.14,.616,.028],[side*.936,.211,.418,.006]],'#061937');
      sweep('beaver-ear-pinna-' + side,'dark',[[side*.553,3.131,.173,.019],
        [side*.659,3.234,.158,.047],[side*.789,3.422,.15,.008]],'#2b123a');
      sweep('beaver-waist-panel-' + side,'accent',[[side*.189,1.593,.518,.041],
        [side*.439,1.614,.509,.055],[side*.649,1.576,.371,.035]],'#83abc9');
    }
    sculptedPlate('beaver-hip-guard-enamel','dark',
      [[-.18,.198],[.175,.198],[.231,-.098],[.021,-.222],[-.261,-.098]],
      [0,1.299,.451],.023,'#12345f');
    sculptedPlate('beaver-hip-guard-panel','accent',
      [[-.132,.172],[.136,.172],[.164,-.064],[.022,-.151],[-.179,-.061]],
      [0,1.303,.478],.019,armor);
    sweep('beaver-cuirass-lip','accent',[[-.478,1.657,.401,.019],[-.288,1.576,.51,.039],
      [0,1.549,.529,.039],[.303,1.579,.514,.042],[.494,1.652,.409,.015]],'#234673');
    sphere('beaver-nose-gloss','accent',[-.048,2.895,.815],[.057,.021,.012],0,'#79728b');
    sphere('sword-beaver-hilt-glint','eye',[-1.003,2.289,.671],[.021,.017,.013],0,'#c3f6bd');
    const shieldShape = new THREE.Shape();shieldShape.moveTo(-0.48, 0.64);shieldShape.quadraticCurveTo(0, 0.88, 0.49, 0.63);shieldShape.lineTo(0.57, 0.05);shieldShape.lineTo(0.35, -0.56);shieldShape.lineTo(0, -0.78);shieldShape.lineTo(-0.4, -0.52);shieldShape.lineTo(-0.57, 0.06);shieldShape.closePath();
    for (const side of [-1, 1]) { const hole = new THREE.Path();hole.moveTo(side * 0.12, 0.33);hole.lineTo(side * 0.39, 0.27);hole.lineTo(side * 0.23, -0.37);hole.lineTo(side * 0.09, -0.18);hole.closePath();shieldShape.holes.push(hole); }
    part('beaver-thick-kite-shield-with-cutouts', new THREE.ExtrudeGeometry(shieldShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 6 }), 'dark', [1.04, 1.94, 0.5], undefined, [0, -0.2, 0], shield);
    ribbon('beaver-shield-pale-rim', 'accent', [[0.55, 2.58, 0.69], [1.05, 2.75, 0.74], [1.54, 2.56, 0.75], [1.6, 1.99, 0.75], [1.39, 1.39, 0.75], [1.03, 1.17, 0.69], [0.65, 1.4, 0.65], [0.49, 1.98, 0.64], [0.55, 2.58, 0.69]], 0.029, '#b7c7b0');
    for (const [index, x, y] of [[0, .78, 2.55], [1, 1.18, 2.6], [2, 1.44, 2.42], [3, 1.05, 1.31]]) sphere(`beaver-shield-raised-stud-${index}`, 'accent', [x, y, 0.73], [0.055, 0.065, 0.04], 0, '#bfcebb');
    rod('beaver-shield-ivory-horn', 'accent', [1.12, 2.68, 0.52], [1.28, 3.17, 0.4], 0.077, 0.006, '#c2d4bd');

    for (const s of [-1,1]) {
      const x=1.009, y=1.948, z=.702;
      const aperture=[[.116,.323],[.38,.27],[.228,-.355],[.102,-.174]];
      const rim=aperture.map(([u,v])=>[x+s*u,y+v,z+s*.202*u,.024]);
      sweep('beaver-shield-window-'+s,'dark',[...rim,rim[0]],'#31473b',8,18);
      for(let i=0;i<3;i++){
        const u=x+s*(.084+.123*i);
        sphere('beaver-shield-stud-seat-'+s+'-'+i,'dark',[u,2.481-i*.018,z+.054+s*.037*i],
          [.041,.071,.027],0,'#253c31');
        sphere('beaver-shield-stud-inset-'+s+'-'+i,'accent',[u,2.488-i*.018,z+.073+s*.037*i],
          [.026,.053,.023],0,'#a6bf9a');
      }
    }
    sculptedPlate('beaver-front-waist-guard','accent',[[-.221,.219],[.221,.219],[.307,-.125],[0,-.298],[-.307,-.125]],
      [0,1.291,.396],.069,armor);
    sweep('beaver-hip-guard-trim','accent',[[-.212,1.522,.457,.025],[-.288,1.182,.452,.022],
      [0,.998,.46,.03],[.288,1.182,.452,.022],[.212,1.522,.457,.025]],rim);
    sweep('beaver-shield-brow','dark',[[.678,2.586,.707,.016],[.998,2.579,.723,.061],
      [1.264,2.552,.761,.042],[1.499,2.511,.809,.012]],'#273733');
    for (const s of [-1,1]) {
      sweep('beaver-shield-etched-line-' + s,'dark',[[1.083+s*.053,2.426,.695,.032],
        [1.083+s*.104,2.369,.702,.022],[1.083+s*.054,2.29,.714,.008]],'#334736');
      sphere('beaver-shield-bridge-' + s,'accent',[1.043,1.722+.173*s,.704],[.081,.079,.051],1,'#6c8172');
    }
    for (let i=0; i<6; i++) {
      const x=(i-2.5)*.053;
      rod('beaver-cuirass-score-' + i,'dark',[x,1.989,.613],[x-.034,2.067,.612],.008,.003,'#24486c');
    }
    return true;
  }
  if (profile.anatomy === 'red-armored-bull') {
    const brown = '#76503a', red = '#d62031', gold = '#c8b337', edge = '#ebe68d';
    sphere('ox-massive-brown-trunk', 'body', [0, 1.99, 0], [0.68, 0.75, 0.43], 1, brown);
    sphere('ox-red-chest-cuirass', 'accent', [0, 2.1, 0.31], [0.58, 0.58, 0.2], 1, red);
    ribbon('ox-gold-chest-border', 'accent', [[-.58, 2.43, .35], [-.43, 1.65, .4], [0, 1.48, .44], [.43, 1.65, .4], [.58, 2.43, .35]], .042, gold);
    sphere('ox-heavy-bovine-head', 'body', [0, 3.04, .02], [.34, .44, .34], 1, brown);
    sphere('ox-long-brown-muzzle','body',[0,2.875,.327],[.185,.265,.251],2,'#543120');
    sphere('ox-blunt-nasal-pad','body',[0,2.785,.51],[.149,.106,.104],2,'#392417');
    sweep('ox-central-nose-fold','dark',[[0,2.877,.584,.006],[0,2.783,.624,.012],
      [0,2.701,.597,.007]],'#312120');
    sphere('ox-lower-jowl','body',[0,2.66,.431],[.173,.095,.134],1,'#75503e');
    sculptedPlate('ox-dark-helmet-base','dark',[[-.307,.11],[-.225,-.139],[0,-.309],[.225,-.139],
      [.307,.11],[0,.377]],[0,3.407,.303],.074,'#351d15');
    sculptedPlate('ox-russet-helmet-face','accent',[[-.271,.081],[-.204,-.107],[0,-.243],[.204,-.107],
      [.271,.081],[0,.368]],[0,3.407,.35],.081,'#a31828');
    for (const side of [-1, 1]) {
      sphere(`ox-black-nostril-${side}`, 'dark', [side*.086,2.811,.601],[.034,.046,.023], 0, '#191913');
      sphere(`ox-narrow-red-eye-${side}`, 'eye', [side*.167,3.112,.424],[.063,.025,.019], 0, '#c7342e');
      const s=side;
      sweep('ox-dark-eye-socket-' + s,'dark',[[s*.064,3.056,.383,.017],
        [s*.167,3.113,.351,.061],[s*.258,3.184,.294,.009]],'#1c1619');
      sphere('ox-glowing-pupil-' + s,'eye',[s*.171,3.116,.447],[.023,.012,.007],0,'#ffb658');
      sweep('ox-sloping-brow-' + s,'body',[[s*.037,3.088,.424,.012],
        [s*.17,3.167,.389,.038],[s*.282,3.269,.321,.008]],'#33251c');
      sweep('ox-bovine-facial-fold-' + s,'body',[[s*.223,3.109,.296,.036],
        [s*.146,2.987,.472,.047],[s*.107,2.887,.558,.009]],'#88604d');
      sweep('ox-jaw-shadow-' + s,'dark',[[s*.157,2.97,.433,.009],[s*.175,2.806,.48,.016],
        [s*.127,2.693,.534,.006]],'#291a19');
      sweep('ox-inset-dark-lid-' + s,'dark',[[s*.073,3.057,.426,.004],
        [s*.159,3.131,.446,.017],[s*.286,3.254,.364,.008]],'#1b1212',7);
      sweep('ox-visor-lining-' + s,'body',[[0,3.076,.465,.017],
        [s*.114,3.196,.452,.035],[s*.211,3.3,.423,.035],
        [s*.286,3.399,.374,.011]],'#ebce55',9);
      sweep('ox-helmet-inset-' + s,'dark',[[0,3.233,.468,.007],
        [s*.117,3.362,.438,.022],[s*.249,3.485,.416,.006]],'#400e15',7);
      sweep('ox-nose-light-' + s,'body',[[s*.135,2.906,.533,.004],
        [s*.101,2.941,.557,.015],[s*.027,2.92,.573,.005]],'#a7744b',7);
      sweep('ox-nostril-arc-' + s,'dark',[[s*.063,2.775,.592,.007],
        [s*.104,2.831,.607,.016],[s*.127,2.807,.582,.006]],'#1d110d',6);
      sweep('ox-flared-gold-trim-' + s,'body',[[s*.454,2.651,.363,.053],
        [s*.538,2.454,.414,.092],[s*.918,2.371,.417,.094],
        [s*1.127,2.193,.233,.03]],'#ddb646',8);
      sweep('ox-gold-trim-ridge-' + s,'accent',[[s*.427,2.735,.381,.014],
        [s*.598,2.403,.495,.017],[s*.938,2.34,.497,.019],
        [s*1.149,2.183,.236,.006]],'#fff1ad',7);
      sweep('ox-helmet-spike-shadow-' + s,'dark',[[s*.005,3.483,.466,.007],
        [s*.104,3.754,.474,.015],[s*.037,4.016,.432,.009]],'#4c3512',7);
      for(let i=0;i<3;i++) {
        const u=.55+i*.176;
        part('ox-pauldron-rivet-seat-' + s + '-' + i,new THREE.SphereGeometry(1,7,4),
          'dark',[s*u,2.465-i*.041,.504],[.051,.047,.02],undefined,'#48311b');
        part('ox-pauldron-rivet-nail-' + s + '-' + i,new THREE.SphereGeometry(1,6,3),
          'accent',[s*u,2.47-i*.041,.517],[.029,.028,.013],undefined,edge);
      }
      sweep('ox-helmet-fluted-edging-' + s,'accent',[[0,3.144,.421,.041],
        [s*.221,3.344,.413,.058],[s*.28,3.499,.339,.062],
        [s*.217,3.702,.281,.039],[0,3.919,.183,.017]],gold);
      sweep('ox-helmet-dark-groove-' + s,'dark',[[0,3.232,.403,.011],
        [s*.148,3.403,.411,.018],[s*.218,3.563,.339,.013]],'#502413');
      for(let i=0;i<5;i++) {
        const f=i*.053;
        sphere('ox-helmet-stud-' + s + '-' + i,'dark',[s*(.263-.034*i),3.493+f,.392-f*.4],
          [.017,.019,.016],0,'#503622');
      }
      sweep('ox-horn-groove-' + s,'dark',[[s*.469,3.519,.114,.008],
        [s*.903,3.622,.077,.014],[s*1.374,3.841,.08,.008]],'#5e4027');
      sweep('ox-horn-reflection-' + s,'accent',[[s*.489,3.594,.098,.005],
        [s*.821,3.636,.068,.018],[s*1.189,3.767,.052,.014],[s*1.606,4.004,.045,.004]],'#f7e692');
      sphere(`ox-red-helmet-cheek-${side}`, 'accent', [side * .31, 3.05, -.02], [.13, .41, .29], 1, red);
      ribbon(`ox-gold-cheek-rim-${side}`, 'accent', [[side * .35, 3.4, .18], [side * .3, 3.17, .32], [side * .26, 2.7, .29], [side * .12, 2.61, .4]], .048, gold);
      sphere(`ox-red-shoulder-pauldron-${side}`, 'accent', [side * .749, 2.495, .008], [.425, .498, .411], 1, red);
      compactRing(`ox-gold-shoulder-rim-${side}`, 'accent', [side * .74, 2.47, .36], .34, [0, 0, side * .12], gold, [1, 1.2, 1]);
      for (let rivet = 0; rivet < 7; rivet += 1) {
        const a = rivet / 7 * Math.PI * 2;
        sphere(`ox-gold-shoulder-rivet-${side}-${rivet}`, 'accent', [side * .74 + Math.sin(a) * .33, 2.47 + Math.cos(a) * .38, .39], [.045, .045, .025], 0, edge);
      }
      sweep('ox-long-swept-gold-horn-' + side,'accent',[[side*.29,3.5,-.02,.151],[side*.6,3.54,-.04,.121],
        [side*1.08,3.7,-.03,.087],[side*1.55,3.93,.03,.047]],gold,12);
      sweep('ox-horn-shadow-' + side,'dark',[[side*.479,3.466,.075,.025],[side*.768,3.523,.067,.019],
        [side*1.456,3.868,.066,.006]],'#754520');
      for (let i=0; i<2; i++) band('ox-horn-ferrule-' + side + '-' + i,'accent',
        [side*(.391+.079*i),3.52,.001],new THREE.Vector3(side,.117,0),.158,.023,edge);
      sweep('ox-gold-cheek-guard-' + side,'accent',[[side*.321,3.481,.283,.055],[side*.317,3.261,.331,.046],
        [side*.252,2.942,.391,.047],[side*.147,2.704,.428,.024]],gold);
      sweep('ox-black-visor-inset-' + side,'dark',[[0,3.18,.419,.026],[side*.176,3.341,.364,.04],
        [side*.326,3.491,.297,.014]],'#31261d');
      sweep('ox-crimson-helmet-stripe-' + side,'accent',[[0,3.328,.317,.033],[side*.208,3.561,.243,.046],
        [side*.23,3.741,.168,.024]],red);
      for(let i=0; i<4; i++) sphere('ox-guard-stud-' + side + '-' + i,'accent',
        [side*(.303-.033*i),3.404-i*.172,.354+i*.029],[.036,.042,.028],0,edge);
      sweep('ox-pauldron-rolled-edge-' + side,'accent',[[side*.462,2.641,.354,.069],
        [side*.632,2.505,.403,.068],[side*.987,2.411,.375,.071],[side*1.132,2.248,.168,.046]],gold);
      sweep('ox-shoulder-seam-' + side,'dark',[[side*.486,2.708,.277,.023],
        [side*.823,2.49,.396,.029],[side*1.129,2.309,.202,.014]],'#6c3421');
      rod(`ox-pointed-horn-tip-${side}`, 'accent', [side * 1.37, 3.83, .01], [side * 1.69, 4.06, .04], .075, .003, edge);
      compactRing(`ox-gold-horn-collar-${side}`, 'accent', [side * .44, 3.53, -.02], .11, [0, 0, Math.PI / 2], gold);
      const elbow = [side * .897, 1.974, .267], wrist = [side * .116, side === 1 ? 2.056 : 1.66, .781];
      rod(`ox-gripping-upper-arm-${side}`, 'body', [side * .67, 2.37, .04], elbow, .235, .2, brown);
      rod(`ox-gripping-forearm-${side}`, 'body', elbow, wrist, .21, .18, brown);
      sphere(`ox-gripping-broad-fist-${side}`, 'body', wrist, [.23, .25, .2], 1, '#93694f');
      for (let finger = 0; finger < 4; finger += 1) {
        box(`ox-gripping-knuckle-${side}-${finger}`, 'body', [wrist[0] - .14 + finger * .085, wrist[1] + .1, .92], [.08, .145, .065], [0, 0, -.13], '#a17a5a');
        rod(`ox-gripping-finger-fold-${side}-${finger}`, 'dark', [wrist[0] - .175 + finger * .085, wrist[1] + .02, .963], [wrist[0] - .175 + finger * .085, wrist[1] + .12, .963], .007, .007, '#4d3528');
      }
      sweep('ox-gripping-upper-muscle-' + side,'body',[[side*.711,2.287,.017,.167],
        [side*.944,2.11,.164,.287],[side*.968,1.941,.219,.164]],'#67412d',12);
      sweep('ox-gripping-forearm-ridge-' + side,'body',[[side*.913,1.979,.308,.112],
        [side*.733,1.924,.476,.207],[side*.383,wrist[1]+.017,.676,.139]],'#825438',12);
      sweep('ox-gripping-dark-arm-crease-' + side,'dark',[[side*.947,2.067,.439,.009],
        [side*.832,2.064,.518,.019],[side*.667,2.024,.634,.007]],'#38221b');
      sweep('ox-pauldron-upper-flare-' + side,'accent',[[side*.391,2.655,.211,.047],
        [side*.669,2.801,.191,.11],[side*.972,2.674,.183,.086],
        [side*1.112,2.399,.156,.016]],'#b30e24',12);
      sweep('ox-pauldron-light-' + side,'accent',[[side*.476,2.679,.323,.012],
        [side*.699,2.742,.306,.044],[side*.899,2.655,.318,.012]],'#fc6043');
      const axis=new THREE.Vector3(...elbow).sub(new THREE.Vector3(...wrist));
      band('ox-gripping-guard-inner-' + side,'accent',
        new THREE.Vector3(...wrist).addScaledVector(axis,.298).toArray(),axis,.224,.034,gold);
      band('ox-gripping-guard-outer-' + side,'accent',
        new THREE.Vector3(...wrist).addScaledVector(axis,.439).toArray(),axis,.251,.037,red);
      const middle=new THREE.Vector3(...wrist).addScaledVector(axis,.326);
      sphere('ox-gripping-forearm-muscle-' + side,'body',middle.toArray(),[.302,.229,.214],2,brown);
      sweep('ox-gripping-folded-thumb-' + side,'body',[[wrist[0]-side*.144,wrist[1]+.053,.867,.077],
        [wrist[0]-side*.079,wrist[1]+.191,.988,.093],[wrist[0]+side*.047,wrist[1]+.139,1.041,.051]],'#8d684e');
      for (let i=0; i<4; i++) {
        const x=wrist[0]+(i-1.5)*.094;
        sweep('ox-gripping-finger-' + side + '-' + i,'body',[[x,wrist[1]+.096,.906,.061],
          [x,wrist[1],.963,.065],[x,wrist[1]-.131,.916,.052]],i%2?'#946b51':'#8a644b');
      }
      compactRing(`ox-gripping-gold-wrist-cuff-${side}`, 'accent', [side * .33, side === 1 ? 2.045 : 1.74, .69], .195, [Math.PI / 2, -.75 * side, 0], gold);
      // The illustration is a cropped bust: these lower limbs continue its
      // brown body/red armor, rather than claiming an unseen full-body design.
      rod(`ox-inferred-brown-thigh-${side}`, 'body', [side * .27, 1.38, 0], [side * .36, .79, .04], .23, .19, brown);
      rod(`ox-inferred-brown-shin-${side}`, 'body', [side * .36, .79, .04], [side * .4, .24, .11], .19, .17, brown);
      sphere(`ox-inferred-red-greave-${side}`, 'accent', [side * .39, .48, .17], [.23, .35, .19], 1, red);
      box(`ox-inferred-dark-hoof-${side}`, 'dark', [side * .4, .17, .21], [.4, .22, .44], undefined, '#2f241c');
      box(`ox-inferred-hoof-cleft-${side}`, 'body', [side * .4, .17, .439], [.022, .15, .008], undefined, '#916c4b');
    }
    sphere('ox-red-high-helmet-crown', 'accent', [0, 3.5, -.05], [.32, .43, .3], 1, red);
    ribbon('ox-gold-v-shaped-visor', 'accent', [[-.34, 3.38, .27], [0, 3.15, .39], [.34, 3.38, .27]], .06, gold);
    ribbon('ox-gold-helmet-crown-rim', 'accent', [[-.3, 3.57, .21], [-.17, 3.79, .17], [0, 3.93, .12], [.17, 3.79, .17], [.3, 3.57, .21]], .047, gold);
    cone('ox-helmet-central-gold-spike', 'accent', [0,3.94,.37],[.09,.62,.11], [0, 0, -.05], edge);
    rod('ox-dark-bovine-mouth', 'dark', [-.1, 2.69, .53], [.1, 2.69, .53], .013, .009, '#241c17');
    box('ox-inferred-red-belt', 'accent', [0, 1.38, .15], [1.0, .18, .54], undefined, red);
    box('ox-inferred-gold-belt-buckle', 'accent', [0, 1.38, .435], [.21, .16, .06], undefined, gold);
    rod('axe-ox-green-handle', 'body', [-.339, 1.186, .79], [.129, 2.497, .79], .075, .066, '#2c6541');
    ribbon('axe-ox-green-handle-ridge', 'accent', [[-.349, 1.19, .841], [-.179, 1.7, .86], [.096, 2.501, .85]], .016, '#579467');
    const blade = new THREE.Shape();blade.moveTo(.1, 2.35);blade.quadraticCurveTo(.52, 3.18, 1.8, 3.64);blade.quadraticCurveTo(1.47, 2.99, .73, 2.65);blade.quadraticCurveTo(1.4, 2.64, 1.88, 2.97);blade.quadraticCurveTo(1.5, 2.21, .14, 2.12);blade.closePath();
    part('axe-ox-double-swept-silver-blade', new THREE.ExtrudeGeometry(blade, { depth: .1, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 1, curveSegments: 8 }), 'accent', [0, 0, .74], undefined, undefined, '#d4e2df');
    ribbon('axe-ox-blue-beveled-upper-edge', 'accent', [[.12, 2.36, .87], [.63, 2.98, .87], [1.76, 3.6, .87]], .026, '#9bc8db');
    const socket = new THREE.Shape();socket.moveTo(-.12, 2.05);socket.lineTo(-.35, 2.34);socket.lineTo(-.21, 2.6);socket.lineTo(.14, 2.54);socket.lineTo(.35, 2.23);socket.closePath();
    part('axe-ox-dark-angular-socket', new THREE.ExtrudeGeometry(socket, { depth: .12, bevelEnabled: false }), 'dark', [0, 0, .75], undefined, undefined, '#20272a');
    sphere('axe-ox-silver-socket-boss','accent',[0,2.3,.912],[.14,.18,.04],1,'#b8c3c1');
    sweep('axe-ox-outer-ink-border','dark',[[.134,2.328,.874,.038],[.448,2.772,.881,.047],
      [1.052,3.274,.877,.033],[1.776,3.624,.862,.008]],'#20222c',10);
    sweep('axe-ox-central-black-flute','dark',[[.067,2.191,.908,.088],[.345,2.461,.901,.091],
      [.734,2.712,.891,.049],[1.269,3.068,.885,.027],[1.689,3.501,.866,.007]],'#101523',10);
    sweep('axe-ox-silver-edge-glint','accent',[[.164,2.25,.913,.018],[.501,2.658,.912,.046],
      [1.13,3.109,.896,.032],[1.776,3.608,.874,.006]],'#eefbff',9);
    sweep('axe-ox-raised-socket-spur','accent',[[.112,2.138,.893,.018],
      [-.095,2.317,.921,.089],[-.263,2.495,.923,.007]],'#e5ebf1');

    sculptedPlate('ox-gold-crown-kite','accent',[[-.114,.14],[0,.302],[.114,.14],[0,-.176]],[0,3.625,.43],.064,gold);
    for (let i=0;i<3;i++) sphere('ox-helmet-central-rivet-' + i,'dark',[0,3.545+.08*i,.477],[.024,.021,.012],0,'#462e15');
    sweep('axe-ox-lower-silver-edge','accent',[[.269,2.202,.851,.019],[1.094,2.373,.853,.033],
      [1.717,2.784,.85,.009]],'#f7fffc');
    sweep('axe-ox-upper-blade-glint','accent',[[.227,2.429,.855,.029],[.834,3.013,.852,.041],
      [1.569,3.501,.859,.014]],'#f4ffff');
    return true;
  }

  if (profile.anatomy === 'asymmetric-jester') {
    const teal = '#17799c', purple = '#755396', white = '#dbe4dc', red = '#dc3b4a', gold = '#e8e66b';
    sphere('clown-blue-costumed-trunk', 'body', [0, 1.95, -.06], [.5, .64, .28], 1, teal);
    part('clown-inferred-continuous-blue-tunic-skirt', new THREE.CylinderGeometry(.27, .58, 1.04, 10), 'body', [0, 1.11, -.03], [1, 1, .65], undefined, teal);
    sphere('clown-asymmetric-long-mask','body',[0,3.02,.01],[.328,.5,.245],2,teal);
    sweep('clown-sloping-chin','body',[[.168,2.969,.09,.137],[-.108,2.784,.086,.173],
      [-.217,2.582,.074,.021]],'#185d76',12);
    sweep('clown-ivory-chin-edge','accent',[[-.242,2.61,.192,.019],[-.285,2.827,.201,.057],
      [-.293,3.135,.19,.041],[-.24,3.427,.189,.012]],white);
    sweep('clown-dark-mask-junction','dark',[[.023,3.483,.202,.019],[.076,3.331,.242,.021],
      [.079,3.094,.262,.011],[.055,2.796,.241,.007]],'#143342');
    sweep('clown-lower-mask-line','dark',[[-.233,2.595,.193,.007],[-.073,2.686,.24,.018],
      [.129,2.819,.19,.009]],'#192f3e');
    sweep('clown-cyan-jaw-ridge','body',[[-.191,2.652,.212,.013],[-.058,2.734,.214,.035],
      [.204,2.935,.191,.019]],'#2a91a6');
    const mask = new THREE.Shape();mask.moveTo(-.24, 3.43);mask.quadraticCurveTo(.12, 3.65, .055, 2.79);mask.lineTo(-.24, 2.6);mask.quadraticCurveTo(-.35, 2.97, -.24, 3.43);mask.closePath();
    part('clown-white-left-face-mask', new THREE.ExtrudeGeometry(mask, { depth: .055, bevelEnabled: false, curveSegments: 8 }), 'accent', [0, 0, .196], undefined, undefined, white);
    sphere('clown-red-round-nose', 'accent', [-.115, 3.075, .35], [.098, .1, .082], 1, '#e33e3b');
    const star = new THREE.Shape();for (let i = 0; i < 10; i += 1) {const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .065 : .16;const x = -.14 + Math.cos(a) * r, y = 3.275 + Math.sin(a) * r;i ? star.lineTo(x, y) : star.moveTo(x, y);}star.closePath();
    part('clown-yellow-star-over-left-eye', new THREE.ExtrudeGeometry(star, { depth: .025, bevelEnabled: false }), 'eye', [0, 0, .257], undefined, undefined, gold);
    part('clown-pink-slanted-right-eyelid',new THREE.SphereGeometry(1,16,10),'accent',
      [.19,3.25,.256],[.168,.052,.031],[0,0,.414],'#f198bf');
    sweep('clown-swept-right-eyelid','dark',[[.055,3.181,.289,.007],[.135,3.275,.285,.017],
      [.274,3.303,.254,.014],[.364,3.349,.229,.004]],'#371f40');
    sweep('clown-nose-shadow','dark',[[-.216,3.071,.352,.009],[-.16,2.983,.367,.014],
      [-.078,2.981,.366,.022],[-.028,3.028,.351,.006]],'#7d1624');
    sphere('clown-nose-glint','eye',[-.145,3.116,.419],[.029,.023,.009],0,'#fdb9ac');
    sphere('clown-right-iris-glint','eye',[.151,3.256,.295],[.009,.008,.004],0,white);
    sphere('clown-yellow-right-iris', 'eye', [.165, 3.245, .275], [.032, .032, .014], 0, gold);
    sphere('clown-black-right-pupil', 'dark', [.166, 3.245, .29], [.012, .023, .006], 0, '#172525');
    ribbon('clown-magenta-wide-smile-border', 'accent', [[-.25, 2.78, .21], [-.08, 2.87, .279], [.14, 2.99, .248], [.27, 3.12, .14]], .05, '#cf6ca1');
    ribbon('clown-wide-white-grinning-teeth', 'accent', [[-.23, 2.8, .244], [-.08, 2.9, .309], [.14, 3.015, .274], [.25, 3.1, .183]], .028, white);
    for (let tooth = 0; tooth < 8; tooth += 1) {const x = -.2 + tooth * .059, y = 2.82 + tooth * .034;rod(`clown-individual-black-tooth-gap-${tooth}`, 'dark', [x, y -.021, .301 - Math.abs(x) * .27], [x + .012, y + .024, .301 - Math.abs(x) * .27], .005, .005, '#263537');}
    ribbon('clown-right-cheek-teal-swirl', 'dark', [[.26, 3.17, .198], [.22, 3.15, .246], [.205, 3.05, .266], [.27, 3.075, .19]], .011, '#0c4b5c');
    rod('clown-striped-neck', 'body', [0, 2.32, .0], [0, 2.63, .04], .12, .12, purple);
    for (let band = 0; band < 3; band += 1) compactRing(`clown-neck-gold-band-${band}`, 'accent', [0, 2.35 + band * .105, .01], .124, undefined, gold);
    for (const side of [-1, 1]) {
      const ear = new THREE.Shape();ear.moveTo(side * .25, 3.23);ear.lineTo(side * .78, 3.16);ear.lineTo(side * .31, 2.95);ear.closePath();
      part(`clown-large-silver-pointed-ear-${side}`, new THREE.ExtrudeGeometry(ear, { depth: .065, bevelEnabled: false }), 'accent', [0, 0, -.04], undefined, undefined, '#bac9c2');
      ribbon(`clown-dark-ear-inner-${side}`, 'dark', [[side * .31, 3.18, .04], [side * .63, 3.15, .04], [side * .36, 3.045, .04]], .021, '#52676a');
      sphere(`clown-blue-puffed-sleeve-${side}`, 'body', [side * .551, 2.149, .008], [.364, .381, .324], 1, teal);
      for (let point = 0; point < 3; point += 1) {
        const x = side * (.375 + point * .159), y = 2.165 + Math.sin(point * .9) * .143;
        cone(`clown-purple-sleeve-zigzag-${side}-${point}`, 'dark', [x, y, .275], [.088, .352, .056], [0, 0, side * .2], purple);
      }
      const raised=side>0;
      const elbow=raised?[.635,1.362,.237]:[-.61,1.382,.179];
      const wrist=raised?[.193,1.838,.812]:[-.198,1.66,.503];
      const palm=raised?[.298,2.097,.928]:[-.378,1.841,.651];
      rod('clown-casting-white-upper-arm-' + side,'accent',[side*.56,2.12,0],elbow,.12,.1,white);
      rod('clown-casting-white-forearm-' + side,'accent',elbow,wrist,.11,.09,white);
      const axis=new THREE.Vector3(...wrist).sub(new THREE.Vector3(...elbow));
      band('clown-casting-gold-elbow-cuff-' + side,'accent',elbow,axis,.126,.026,gold);
      band('clown-casting-purple-wrist-cuff-' + side,'dark',wrist,axis,.145,.036,purple);
      sphere('clown-casting-open-purple-palm-' + side,'dark',palm,[.206,.223,.136],2,purple);
      const [x,y,z]=palm;
      for(let i=0; i<3; i++) {
        const d=side*(i-1)*.148, h=y+.331+.071*i;
        sweep('clown-casting-curled-long-finger-' + side + '-' + i,'dark',[[x+d,y+.132,z,.062],
          [x+d+side*.098,y+.246,z+.02,.072],[x+d+side*.164,h,z-.055,.064],
          [x+d+side*.074,h+.046,z-.136,.036]],i%2?'#9466b8':purple,10,14);
      }
      sweep('clown-casting-inward-thumb-' + side,'dark',[[x-side*.116,y-.023,z,.078],
        [x-side*.211,y+.091,z+.058,.067],[x-side*.211,y+.259,z-.018,.046]],purple);
      for(let i=0;i<3;i++) {
        const d=side*(i-1)*.148;
        sweep('clown-casting-finger-crease-' + side + '-' + i,'dark',
          [[x+d,y+.146,z+.056,.008],[x+d+side*.067,y+.277,z+.072,.013],
            [x+d+side*.148,y+.312+.059*i,z+.023,.004]],'#4e2f6a',7);
        sweep('clown-casting-finger-ridge-' + side + '-' + i,'body',
          [[x+d-side*.051,y+.124,z+.038,.006],[x+d+side*.031,y+.277,z+.075,.014],
            [x+d+side*.111,y+.311+.061*i,z+.018,.006]],'#af7fd1',7);
      }
      sweep('clown-casting-little-finger-' + side,'dark',[[x+side*.158,y+.082,z-.021,.057],
        [x+side*.304,y+.261,z-.071,.062],[x+side*.388,y+.377,z-.125,.055],
        [x+side*.32,y+.442,z-.191,.034]],purple,9);
      sweep('clown-casting-little-highlight-' + side,'body',[[x+side*.175,y+.092,z+.027,.006],
        [x+side*.291,y+.266,z+.003,.017],[x+side*.372,y+.378,z-.065,.012],
        [x+side*.324,y+.439,z-.153,.003]],'#c695cf',7);
      sweep('clown-casting-palm-crease-' + side,'dark',[[x-side*.151,y+.084,z+.087,.007],
        [x-side*.023,y+.052,z+.141,.012],[x+side*.13,y+.076,z+.095,.005]],'#462958',7);
      sweep('clown-casting-palm-thenar-' + side,'body',[[x-side*.098,y-.151,z+.081,.021],
        [x-side*.159,y-.036,z+.126,.058],[x-side*.18,y+.08,z+.096,.013]],'#8453a5',9);
      sweep('clown-casting-palm-reflection-' + side,'body',[[x+side*.094,y-.113,z+.094,.008],
        [x+side*.134,y+.052,z+.106,.023],[x+side*.14,y+.141,z+.076,.007]],'#bf83cf',7);
      for(let i=0;i<3;i++){
        const u=side*(.383+.16*i);
        sculptedPlate('clown-puffed-sleeve-diamond-' + side + '-' + i,'body',
          [[0,.206],[.077,.013],[.013,-.219],[-.077,.041]],[u,2.196,.334],.037,'#107db9',[0,0,-side*.11]);
      }
      sphere('clown-casting-rounded-elbow-' + side,'accent',elbow,[.128,.128,.133],1,white);
      sweep('clown-casting-arm-crease-' + side,'body',[[elbow[0],elbow[1]-.044,elbow[2]+.051,.019],
        [(wrist[0]+elbow[0])*.5,(wrist[1]+elbow[1])*.5-.084,(elbow[2]+wrist[2])*.5+.026,.023],
        [wrist[0],wrist[1]-.073,wrist[2]+.044,.009]],'#a1a5b1',8);
      for(let i=0;i<3;i++) {
        const at=new THREE.Vector3(...wrist).addScaledVector(axis,-.069*i);
        band('clown-casting-wrist-ring-' + side + '-' + i,'accent',at.toArray(),axis,
          .124-.009*i,.022,i===1?gold:'#462958');
      }
      sweep('clown-casting-wrist-flare-' + side,'dark',[[...wrist,.151],[x-side*.066,y-.092,z,.133],
        [x,y,z,.105]],purple);
      sweep('clown-flared-collar-' + side,'accent',[[side*.137,2.51,-.058,.076],[side*.541,2.617,-.131,.119],
        [side*1.042,2.929,-.131,.014]],red);
      sphere('clown-upper-collar-bell-' + side,'eye',[side*1.042,2.929,-.131],[.073,.073,.073],1,gold);
      sculptedPlate('clown-folded-upper-ruff-' + side,'accent',
        [[side*.132,-.115],[side*.157,.073],[side*.512,.074],[side*1.029,.426],
          [side*.742,.059],[side*.445,-.134]], [0,2.491,-.157],.089,'#b92b4b');
      for(let j=0;j<3;j++) {
        const h=2.492-.156*j;
        sweep('clown-collar-pleat-' + side + '-' + j,'dark',[[side*.286,h-.021,-.088,.019],
          [side*.665,h+.047,-.089,.032],[side*(1.042+.034*j),h+.139,-.086,.008]],'#921c38');
      }
      for(let i=0;i<4;i++) {
        const k=i*.107;
        sweep('clown-sleeve-fold-' + side + '-' + i,'body',[[side*(.35+k),2.453,.124,.019],
          [side*(.333+k),2.266,.267,.043],[side*(.41+k*.85),2.062,.236,.029],
          [side*(.475+k*.63),1.914,.13,.012]],i%2?'#2a92b1':'#19557a');
      }
      band('clown-sleeve-braid-' + side,'accent',[side*.58,1.946,.069],
        new THREE.Vector3(side*.1,-.66,.22),.198,.029,gold,16);
      sphere('clown-upper-collar-reflection-' + side,'eye',[side*1.027,2.961,-.069],[.018,.021,.014],0,white);
      // Lower legs are not visible in the archived bust illustration.
      rod(`clown-inferred-purple-leg-${side}`, 'dark', [side * .2, .85, 0], [side * .25, .23, .02], .09, .085, purple);
      sphere(`clown-inferred-blue-shoe-${side}`, 'body', [side * .3, .17, .23], [.22, .16, .4], 1, teal);
      for (let point = 0; point < 3; point += 1) {
        const baseY = 2.48 - point * .16, tipX = side * (1.05 + point * .03), tipY = baseY + .14;
        const collar = new THREE.Shape();collar.moveTo(side * .15, baseY -.08);collar.lineTo(tipX, tipY);collar.lineTo(side * .43, baseY + .23);collar.closePath();
        part(`clown-red-radial-collar-point-${side}-${point}`, new THREE.ExtrudeGeometry(collar, { depth: .055, bevelEnabled: false }), 'accent', [0, 0, -.16], undefined, undefined, red);
        sphere(`clown-gold-collar-bell-${side}-${point}`, 'eye', [tipX, tipY, -.125], [.07, .07, .07], 1, gold);
      }
    }
    const hat = new THREE.Shape();hat.moveTo(-1.02, 3.75);hat.quadraticCurveTo(-.39, 3.55, .57, 3.2);hat.quadraticCurveTo(.95, 3.18, 1.01, 3.65);hat.quadraticCurveTo(.82, 3.4, .56, 3.5);hat.quadraticCurveTo(-.31, 3.87, -1.02, 3.75);hat.closePath();
    part('clown-wide-curved-purple-hat-brim', new THREE.ExtrudeGeometry(hat, { depth: .35, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 1, curveSegments: 8 }), 'dark', [0, 0, -.2], undefined, undefined, '#493468');
    const crown = new THREE.Shape();crown.moveTo(-.31, 3.68);crown.lineTo(-.24, 4.02);crown.lineTo(-.08, 3.85);crown.lineTo(.16, 4.19);crown.lineTo(.16, 3.94);crown.lineTo(.39, 4.12);crown.lineTo(.4, 3.63);crown.closePath();
    part('clown-red-sawtooth-hat-crown', new THREE.ExtrudeGeometry(crown, { depth: .26, bevelEnabled: false }), 'accent', [0, 0, -.22], undefined, undefined, red);
    // The source hat is asymmetric: the left brim sweeps to a bare point;
    // only the separate curled right crown point carries a golden bell.
    sweep('clown-purple-right-curved-crown-horn','dark',[[.16,3.79,-.19,.209],[.504,4.178,-.154,.186],
      [.891,4.243,-.113,.127],[1.164,4.029,-.005,.066],[1.219,3.512,.013,.018]],'#493468',14,24);
    sphere('clown-gold-right-crown-tip-bell', 'eye', [1.219,3.512,.013], [.085, .085, .085], 1, gold);
    ribbon('clown-purple-left-swept-brim-horn', 'dark', [[-.76, 3.72, -.05], [-1.0, 3.82, -.04], [-1.16, 4.09, -.06]], .067, purple);
    rod('clown-purple-left-bare-hat-point', 'dark', [-1.13, 4.04, -.06], [-1.19, 4.29, -.08], .065, .003, purple);

    sweep('clown-lower-brim-shadow','dark',[[-1.028,3.753,.163,.018],[-.572,3.616,.183,.043],
      [.101,3.369,.186,.047],[.621,3.19,.175,.064],[.933,3.265,.164,.025],[1.017,3.612,.117,.008]],
      '#271a43',10,24);
    sweep('clown-hat-upper-piping','accent',[[-1.027,3.78,.16,.017],[-.545,3.795,.158,.025],
      [.18,3.601,.171,.033],[.754,3.482,.155,.023],[1.01,3.629,.119,.009]],'#996fa4');
    sweep('clown-hat-curved-horn-highlight','body',[[.298,3.945,-.018,.025],[.595,4.288,.018,.055],
      [.937,4.268,.004,.046],[1.157,4.03,.07,.012]],'#845c9d');
    sweep('clown-hat-curved-horn-shadow','dark',[[.392,3.842,-.029,.017],[.613,4.043,-.004,.041],
      [.908,4.116,.018,.023],[1.14,3.991,.044,.008]],'#302247');
    sphere('clown-hat-bell-glint','eye',[1.193,3.554,.086],[.023,.024,.012],0,white);
    sweep('clown-hat-highlight','dark',[[-1.049,3.851,.047,.041],[-.622,3.734,.211,.055],
      [.178,3.451,.217,.048],[.739,3.259,.159,.024]],'#976399');
    sweep('clown-pink-lower-lip','accent',[[-.231,2.761,.251,.012],[-.072,2.852,.326,.032],
      [.141,2.964,.306,.027],[.249,3.066,.219,.012]],'#db6d9d');
    for(let i=0; i<8; i++) {
      const x=-.172+i*.052;
      rod('clown-tooth-gap-' + i,'dark',[x,2.911+x*.588,.335-.33*Math.abs(x)],
        [x+.014,2.96+x*.588,.332-.33*Math.abs(x)],.006,.004,'#44314a');
    }
    for(let i=0;i<9;i++) {
      const x=-.219+.052*i,y=2.955+x*.586,z=.336-.219*Math.abs(x);
      const r=.049-.0009*(4-i)**2;
      sculptedPlate('clown-bevelled-incisor-' + i,'accent',
        [[-.012,-r],[.014,-r*.73],[.014,r],[-.012,r*.739]],[x,y,z],.015,white,[0,0,-.143]);
      rod('clown-dark-divider-' + i,'dark',[x-.021,y-r*.76,z+.018],
        [x-.028,y+r*.66,z+.019],.005,.004,'#27213b');
    }
    sweep('clown-mouth-ink','dark',[[-.268,2.76,.261,.007],[-.136,2.828,.324,.013],
      [.115,2.963,.329,.011],[.243,3.031,.23,.006]],'#35214c');
    sweep('clown-curled-corner','accent',[[.129,3.07,.308,.012],
      [.231,3.145,.265,.017],[.293,3.165,.188,.012],[.309,3.226,.144,.004]],'#ee81b5');
    sweep('clown-outer-canthus','dark',[[.054,3.21,.296,.006],[.175,3.202,.301,.012],
      [.281,3.271,.285,.013],[.394,3.361,.231,.003]],'#361e37');
    sweep('clown-eye-white','accent',[[.073,3.213,.285,.007],[.174,3.246,.284,.026],
      [.284,3.293,.27,.014],[.333,3.333,.237,.005]],white);
    sweep('clown-eye-inset','dark',[[.162,3.228,.309,.006],[.171,3.246,.313,.012],
      [.181,3.261,.312,.009]],'#1f1522');
    sweep('clown-nasal-curl','dark',[[-.084,3.046,.321,.004],[-.025,3.097,.283,.014],
      [.038,3.063,.282,.012],[.048,3.018,.269,.003]],'#332639');
    sweep('clown-brim-edge-light','body',[[-1.149,4.126,-.061,.008],
      [-.972,3.874,.074,.038],[-.559,3.763,.208,.065],[.006,3.569,.224,.043],
      [.547,3.282,.236,.023],[.852,3.211,.167,.004]],'#976399',9);
    sphere('clown-star-pupil','dark',[-.136,3.243,.286],[.051,.039,.022],1,'#31162f');
    sphere('clown-star-glint','eye',[-.119,3.254,.31],[.017,.014,.008],0,white);
    sweep('clown-curved-liner','accent',[[.084,3.199,.29,.023],[.234,3.271,.236,.034],[.378,3.346,.217,.007]],'#db6d9d');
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
