// Original silhouettes for public monster types, without individual artwork.
// Joint prefixes match HologramPoseAnimation, so fins and appendages can
// articulate as part of the existing five merged material batches.
// Use nonnegative detail indices after a signed limb. A trailing '--1'
// also identifies a left joint in the rig, including on a right-hand claw.
const sides = [-1, 1];
const ink = '#172239', ivory = '#fff1d4', amber = '#ffc659', cyan = '#6ff7ff';

function stormRam(accent, { sculpt, sphere, eye, rod, plume }) {
  const violet = '#544888', fleece = '#b2caee';
  sphere('storm-mask', 'body', [0, 2.14, .24], [.59, .73, .53], 2, violet);
  sphere('storm-muzzle', 'body', [0, 1.96, .68], [.34, .29, .31], 1, ink);
  // An asymmetric discharge joins the floating storm cloud to the ground.
  const bolt = [[0, 1.77, .02], [-.35, .91, .15], [.21, 1.03, .11], [-.12, .17, .27]];
  for (let i = 0; i < 3; i++) {
    rod('arc-' + i, 'eye', bolt[i], bolt[i + 1], .092, i === 2 ? .005 : .083, amber);
    rod('arc-bloom-' + i, 'glow', bolt[i], bolt[i + 1], .17, i === 2 ? .018 : .167, accent);
  }
  for (const s of sides) {
    eye(s, .317, 2.27, .67, .138, amber);
    sphere('storm-nostril-' + s, 'eye', [s * .102, 1.97, .967], [.054, .028, .017], 0, accent);
    for (let i = 0; i < 5; i++) {
      const a = i * .71;
      sphere('thundercloud-' + s + '-' + i, 'body',
        [s * (.24 + .53 * Math.sin(a)), 2.19 + .675 * Math.cos(a), .13 - .15 * Math.sin(i)],
        [.38, .36, .43], 1, i < 3 ? fleece : '#6f80b7');
    }
    const coil = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, a = t * 5.9 - 2.72, r = .59 - t * .36;
      return [s * (.978 + Math.cos(a) * r), 2.57 - Math.sin(a) * r, .175 + t * .505,
        .18 - .171 * t];
    });
    sculpt('wing-' + s + '-conductor-horn', coil, amber, { radial: 12, steps: 34, tip: ivory }, 'accent');
    for (let i = 2; i < 12; i += 2) {
      const [x, y, z, r] = coil[i];
      sphere('wing-' + s + '-coil-' + i, 'accent', [x, y, z], [r * 1.13, r * 1.13, r * 1.13], 0, '#bc7234');
    }
    plume('storm-ear-' + s, [s * .41, 2.07, .22], [s * .81, 1.86, .47],
      [s * 1.13, 1.94, .6], .167, violet, accent);
  }
  for (let i = -1; i <= 1; i++) plume('storm-crown-' + i, [0, 2.61, .51],
    [i * .22, 2.88, .38], [i * .42, 3.49 - Math.abs(i) * .23, .05], .123, amber, ivory);
}

function emberCore(accent, { sphere, sculpt, plume }) {
  const basalt = '#4b2532', heat = '#ff7022', magma = '#ac322b';
  function flame(name, x, y, z, h, lean, radius) {
    sculpt(name, [[x, y, z, radius * .36], [x - lean * .38, y + h * .23, z, radius],
      [x + lean * .55, y + h * .5, z - .08, radius * .67],
      [x + lean, y + h * .78, z, radius * .28], [x + lean * .48, y + h, z - .09, .012]],
    amber, { steps: 10, radial: 8, tip: magma });
    plume(name + '-heart', [x, y, z + radius * .36], [x - lean * .38, y + h * .25, z + radius],
      [x + lean * .75, y + h * .66, z + radius * .58], radius * .47, ivory, heat, 'eye');
  }
  sculpt('ember-vortex', [[0, .19, 0, .1], [-.21, .61, .06, .231], [.13, 1.12, 0, .34],
    [0, 1.85, .07, .65], [0, 2.38, .07, .42]], magma, { radial: 15, steps: 17, tip: amber });
  for (let i = -3; i <= 3; i++) flame('crown-flame-' + i, i * .187, 1.83, .04 - Math.abs(i) * .054,
    1.78 - Math.abs(i) * .226, i * .135 + .14, .31);
  for (const s of sides) {
    const key = 'pincer-cinder-' + s;
    sculpt(key + '-arm', [[s * .37, 1.87, .05, .24], [s * .84, 1.59, .06, .153],
      [s * 1.09, 1.92, .34, .27]], basalt, { tip: heat });
    sphere(key + '-coal', 'body', [s * 1.077, 1.94, .33], [.35, .34, .32], 1, basalt);
    for (let i = -1; i <= 1; i++) {
      flame(key + '-fire-' + (i + 1), s * (1.09 + i * .146), 2.104, .35, .95 - Math.abs(i) * .22, .21 * s, .166);
      sphere(key + '-joint-' + (i + 1), 'accent', [s * (1.07 + i * .177), 2, .603], [.11, .132, .09], 0, magma);
      plume('ember-lamella-' + s + '-' + i, [s * .035, 1.23 + i * .257, .45],
        [s * .312, 1.32 + i * .25, .39], [s * (.54 + i * .11), 1.69 + i * .192, .16], .144, basalt, heat);
    }
    plume('charred-brow-' + s, [0, 2.02, .627], [s * .355, 2.31, .551], [s * .649, 2.644, .36], .183, basalt, magma);
    plume('flame-eye-' + s, [s * .046, 1.929, .688], [s * .249, 2.011, .677],
      [s * .442, 2.179, .582], .064, ivory, accent, 'eye');
  }
  sphere('obsidian-visor', 'dark', [0, 2.051, .419], [.56, .345, .274], 2, basalt);
}

function orbitSage(accent, { sphere, sculpt, ring, eye, plume }) {
  const iris = '#724fb7', rose = '#f785ba', ice = '#b1e2e5';
  sculpt('sage-mantle', [[0, .69, 0, .13], [0, 1.11, 0, .54, .36], [0, 1.69, 0, .39],
    [0, 2.13, 0, .46], [0, 2.45, .03, .24]], ink, { steps: 14, radial: 14, tip: iris });
  sphere('sage-head', 'body', [0, 2.48, .116], [.622, .587, .59], 2, ice);
  sphere('third-eye', 'eye', [0, 2.751, .636], [.082, .13, .06], 1, rose);
  ring('thought-crown', 'accent', [0, 2.955, -.082], .773, [.94, .23, 0], .042, amber);
  ring('thought-axis', 'glow', [0, 2.516, -.197], .948, [.2, -.17, 0], .026, accent);
  for (const s of sides) {
    eye(s, .253, 2.42, .625, .186, iris);
    sculpt('folded-leg-' + s, [[s * .25, 1.23, .01, .185], [s * .683, 1.005, .193, .21],
      [s * .44, .889, .433, .16], [-s * .173, 1.032 + s * .087, .507, .101]], iris, { steps: 11, radial: 10, tip: ice });
    const key = 'pincer-levitation-' + s;
    sculpt(key + '-arm', [[s * .329, 1.991, .03, .151], [s * .713, 1.639, .05, .094],
      [s * 1.037, 1.797, .279, .122]], iris, { steps: 8, tip: ice });
    sphere(key + '-palm', 'body', [s * 1.062, 1.799, .293], [.217, .092, .165], 1, ice);
    sphere(key + '-thought', 'accent', [s * 1.085, 2.256, .252], [.191, .191, .191], 1, rose);
    ring(key + '-orbit', 'eye', [s * 1.085, 2.256, .252], .315, [1.03, 0, s * .41], .016, accent);
    for (let i = 0; i < 4; i++) {
      const t = (i - 1.5) / 1.5;
      sculpt(key + '-finger-' + i, [[s * (1.05 + t * .118), 1.78, .32, .046],
        [s * (1.13 + t * .149), 1.824, .466, .037], [s * (1.145 + t * .166), 1.937, .48, .012]], ice);
      plume('sage-ruff-' + s + '-' + i, [0, 1.466 + i * .121, .471],
        [s * .378, 1.59 + i * .128, .359], [s * .522, 1.87 + i * .13, .02], .121, iris, rose);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (.29 + i * .12);
      sculpt('wing-' + s + '-mind-tendril-' + i, [[s * .265, 2.762, -.046, .141],
        [x * 1.61, 2.771 - i * .136, -.18, .126], [x * 1.93, 2.134 - .16 * i, -.33, .102],
        [x * 1.516, 1.71 - i * .25, -.472, .065], [x * 2.48, 1.53 - i * .313, -.43, .012]],
      iris, { radial: 8, steps: 14, tip: rose });
    }
  }
}

function ocellusFan(accent, { sphere, sculpt, ring, plume }) {
  const grape = '#643280', teal = '#1a929a', gold = '#f6b74f';
  sphere('oracle-eye', 'body', [0, 1.973, .216], [.691, .496, .536], 2, ivory);
  sphere('oracle-iris', 'eye', [0, 1.958, .668], [.326, .331, .126], 2, teal);
  sphere('oracle-pupil', 'dark', [0, 1.95, .769], [.099, .263, .066], 1, ink);
  sphere('oracle-glint', 'eye', [-.109, 2.1, .793], [.061, .061, .034], 0, '#ffffff');
  ring('oracle-aureole', 'accent', [0, 1.988, -.17], .846, [0, 0, 0], .052, gold);
  for (let i = -4; i <= 4; i++) {
    const a = i * .411, key = i === 0 ? 'crest' : 'wing-' + Math.sign(i) + '-ocellus-' + Math.abs(i);
    const point = (r, z) => [Math.sin(a) * r, 2.007 + Math.cos(a) * r, z];
    const length = 1.44 + .112 * Math.cos(i * 1.5);
    plume(key, point(.376, -.2), point(length - .353, -.338), point(length, -.421),
      .289, grape, i % 2 ? teal : accent);
    for (const [j, r, color] of [[0, .156, gold], [1, .118, ink], [2, .06, accent]]) {
      sphere(key + '-mark-' + j, j === 2 ? 'eye' : 'accent', point(length - .369, -.283 + j * .031), [r, r, .058], 0, color);
    }
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = s * (.176 + i * .274);
      sculpt('pincer-veil-' + s + '-' + i, [[s * .322, 1.946, -.128, .11], [x, 1.48, -.019, .168, .064],
        [x * .721, 1.068, .229, .109, .062], [x * 1.14, .551 + i * .082, .13, .097, .051],
        [x * 1.43, .316 + i * .263, .424, .01]], grape, { tip: i % 2 ? gold : teal, radial: 8, steps: 16 });
    }
    sculpt('oracle-brow-' + s, [[0, 2.303, .658, .047], [s * .414, 2.209, .596, .102],
      [s * .675, 2.093, .244, .097], [s * .96, 2.39, .179, .012]], ink, { steps: 10, tip: gold });
  }
}

function relayFox(accent, { sculpt, sphere, box, plume, ring }) {
  const shell = '#4466ae', aqua = '#54ecdb', coral = '#ed6278';
  // Flat facets, paired aerials and pixel trails distinguish the network
  // familiar from the heavy mechanical walker.
  sculpt('relay-chassis', [[0, .929, -.239, .057], [0, 1.367, -.119, .376, .351],
    [0, 1.841, .029, .511], [0, 2.174, .058, .271]], ink, { radial: 6, steps: 6, tip: shell }, 'dark');
  sculpt('relay-head', [[0, 1.956, .239, .194], [0, 2.112, .181, .489, .448],
    [0, 2.511, .071, .731, .557], [0, 2.762, .085, .42, .38], [0, 2.866, .077, .148]],
  shell, { radial: 8, steps: 6, tip: ivory });
  sphere('relay-display', 'dark', [0, 2.353, .456], [.591, .332, .261], 1, ink);
  box('relay-nose', 'accent', [0, 2.152, .687], [.118, .118, .049], [0, 0, Math.PI / 4], coral);
  ring('relay-hub', 'eye', [0, 1.674, .478], .224, [0, 0, 0], .031, aqua);
  box('relay-port', 'eye', [0, 1.674, .487], [.161, .161, .074], [0, 0, Math.PI / 4], accent);
  for (const s of sides) {
    const ear = [s * .78, 3.439, -.093];
    sculpt('relay-aerial-' + s, [[s * .366, 2.521, .047, .301, .208],
      [s * .61, 2.949, .025, .221, .162], [...ear, .022]], ink, { radial: 4, tip: coral }, 'accent');
    plume('relay-ear-light-' + s, [s * .388, 2.667, .266], [s * .597, 2.899, .181],
      [s * .757, 3.357, -.012], .09, aqua, accent, 'eye');
    plume('relay-eye-' + s, [s * .109, 2.336, .717], [s * .277, 2.378, .691],
      [s * .466, 2.485, .626], .062, ivory, aqua, 'eye');
    const arm = 'pincer-packet-' + s;
    sculpt(arm, [[s * .351, 1.89, .071, .141], [s * .651, 1.466, .192, .204],
      [s * .818, 1.263, .468, .166]], shell, { radial: 6, tip: aqua });
    for (let i = -1; i <= 1; i++) box(arm + '-bit-' + (i + 1), 'eye', [s * (.825 + .098 * i), 1.21, .559],
      [.063, .145, .16], [.18, 0, s * .357], aqua);
    for (let i = 0; i < 3; i++) {
      const y = .65 + .72 * i, key = 'wing-' + s + '-stream-' + i;
      sculpt(key, [[s * .151, 1.406, -.233, .097], [s * .581, 1.056 + i * .343, -.544, .121],
        [s * 1.094, y + .34, -.492, .216, .096], [s * 1.331, y + .612, -.276, .028]],
      shell, { radial: 4, steps: 7, axis: [0, 1, 0], tip: aqua });
      for (let j = 0; j < 3; j++) box(key + '-pixel-' + j, j === 2 ? 'eye' : 'accent',
        [s * (1.314 + .071 * j), y + .651 + j * .122, -.241 + .101 * j],
        [.105 - .018 * j, .105 - .018 * j, .105 - .018 * j], [0, .62, .42], j ? accent : coral);
    }
    for (let i = 0; i < 2; i++) plume('relay-cheek-' + s + '-' + i, [s * .312, 2.222, .482],
      [s * .596, 2.113 + i * .176, .351], [s * (.871 + .053 * i), 2.247 + i * .243, .014], .101, shell, ivory);
  }
  for (let i = 0; i < 4; i++) box('relay-signal-' + i, 'glow', [0, .402 + i * .161, -.143],
    [.093 + .097 * i, .039, .103 + .113 * i], [0, Math.PI / 4, 0], aqua);
}

function surveyWalker(accent, { sphere, box, ring, rod, sculpt }) {
  const paint = '#ed9045', alloy = '#87acbf', rubber = '#152536';
  sculpt('walker-cab', [[0, 1.129, .019, .512, .471], [0, 1.337, .025, .791, .58],
    [0, 1.938, .025, .84, .614], [0, 2.263, .016, .575, .45], [0, 2.301, .024, .413, .297]],
  paint, { steps: 5, radial: 10, tip: amber });
  ring('walker-bearing', 'dark', [0, 2.294, .046], .344, undefined, .076, rubber);
  sphere('walker-lens-cover', 'body', [0, 2.578, .043], [.53, .408, .487], 1, alloy);
  ring('walker-aperture', 'accent', [0, 2.564, .485], .262, [0, 0, 0], .076, rubber);
  sphere('walker-objective', 'eye', [0, 2.57, .509], [.196, .196, .124], 2, cyan);
  sphere('walker-reflection', 'eye', [-.083, 2.633, .613], [.049, .051, .021], 0, ivory);
  box('walker-grille', 'dark', [0, 1.644, .613], [.661, .564, .053], [0, 0, 0], rubber);
  for (let i = 0; i < 5; i++) box('walker-vent-' + i, 'accent', [0, 1.432 + .106 * i, .655],
    [.553, .047, .122], [.18, 0, 0], alloy);
  for (const s of sides) {
    const key = 'pincer-sensor-' + s;
    rod(key + '-stem', 'dark', [s * .48, 1.958, .118], [s * 1.026, 2.156, .236], .084, .103, rubber);
    box(key + '-module', 'accent', [s * .996, 2.096, .293], [.365, .552, .515], [0, 0, -.116 * s], paint);
    for (let i = -1; i <= 1; i++) box(key + '-led-' + (i + 1), 'eye', [s * (.994 + i * .012), 2.088 + i * .128, .556],
      [.267, .058, .023], [0, 0, -.116 * s], i ? accent : cyan);
    rod('walker-aerial-' + s, 'accent', [s * .316, 2.725, .016], [s * .573, 3.249 + .171 * s, -.081], .045, .023, alloy);
    sphere('walker-beacon-' + s, 'eye', [s * .573, 3.249 + .171 * s, -.081], [.064, .064, .064], 0, accent);
    for (const z of sides) {
      const key = 'strut-' + s + '-' + z;
      const axis = [s * .471, 1.448, z * .289], elbow = [s * 1.079, 1.153, z * .523];
      const foot = [s * .994, .281, z * .81];
      rod(key + '-upper', 'accent', axis, elbow, .182, .219, alloy);
      rod(key + '-piston', 'body', elbow, foot, .165, .092, paint);
      rod(key + '-brace', 'dark', [s * .895, 1.182, z * .47], foot, .063, .073, rubber);
      sphere(key + '-pivot', 'dark', elbow, [.261, .274, .255], 1, rubber);
      ring(key + '-joint', 'accent', [s * 1.28, 1.153, z * .523], .153, [0, Math.PI / 2, 0], .037, paint);
      box(key + '-pad', 'dark', foot, [.527, .225, .534], [0, .107 * s * z, 0], rubber);
      box(key + '-toe', 'body', [s * .994, .323, z * .988], [.482, .176, .272], [-.222 * z, 0, 0], paint);
    }
  }
}

function shroudWraith(accent, { sculpt, sphere, plume }) {
  const cloth = '#54396e', verdigris = '#379d98', mist = '#afffd3';
  sculpt('wraith-cloak', [[.61, .202, -.07, .026], [0, .737, -.398, .353],
    [-.222, 1.659, -.211, .497], [0, 2.249, -.066, .731, .483], [0, 2.719, .063, .364]],
  ink, { tip: cloth, steps: 18, radial: 12 });
  sculpt('wraith-cowl', [[0, 2.179, .074, .415, .381], [0, 2.613, .1, .588, .564],
    [-.072, 3.102, .031, .486], [-.294, 3.314, -.189, .247], [-.664, 3.148, -.251, .023]],
  cloth, { radial: 14, steps: 13, tip: verdigris });
  sphere('wraith-mask', 'dark', [0, 2.711, .465], [.426, .481, .275], 2, '#110e24');
  sphere('shroud-amulet', 'accent', [0, 2.138, .464], [.124, .168, .088], 1, amber);
  sphere('shroud-gem', 'eye', [0, 2.135, .532], [.071, .102, .045], 1, mist);
  for (const s of sides) {
    sculpt('shroud-trim-' + s, [[0, 2.105, .413, .066], [s * .397, 2.349, .531, .055],
      [s * .463, 2.78, .478, .042], [s * .234, 3.104, .496, .024], [0, 3.162, .479, .016]],
    verdigris, { radial: 8, steps: 16, tip: mist }, 'accent');
    plume('wraith-eye-' + s, [s * .042, 2.608, .745], [s * .184, 2.678, .72],
      [s * .348, 2.807, .624], .074, mist, accent, 'eye');
    const key = 'pincer-spectral-' + s;
    sculpt(key + '-sleeve', [[s * .433, 2.114, .032, .238], [s * .836, 1.662 + .124 * s, .244, .228],
      [s * .923, 1.78 + .124 * s, .61, .313]], cloth, { tip: verdigris, steps: 8, radial: 12 });
    sphere(key + '-palm', 'body', [s * .939, 1.889 + .124 * s, .783], [.174, .122, .202], 1, ivory);
    for (let i = -1; i <= 2; i++) {
      const x = s * (.888 + i * .084), y = 1.953 + .124 * s;
      sculpt(key + '-digit-' + (i + 1), [[x, y, .836, .053], [x + s * .022 * i, y + .132, 1.057, .048],
        [x + s * .034 * i, y + .26 - .046 * Math.abs(i), 1.054, .024], [x, y + .343 - .062 * Math.abs(i), .979, .011]],
      ivory, { radial: 6, tip: mist });
      sculpt('shroud-rag-' + s + '-' + i, [[s * .328, 2.05, -.282, .143],
        [s * (.771 + .265 * i), 1.496, -.221, .208, .052], [s * (.722 + .178 * i), .856, -.061, .185, .062],
        [s * (.943 + .224 * i), .388 + .111 * i, .117, .017]],
      cloth, { steps: 12, tip: verdigris });
      const height = 1.648 + i * .146;
      sculpt('ribs-' + s + '-' + i, [[0, height, .414, .037], [s * .206, height, .392, .062],
        [s * .347, height + .023, .237, .061], [s * .563, height + .116, -.025, .024]],
      ivory, { tip: verdigris, steps: 8 });
    }
    for (let i = 0; i < 3; i++) {
      plume('wing-' + s + '-ghost-light-' + i, [s * .412, 2.156, -.271],
        [s * (.971 + i * .117), 2.374 + i * .137, -.417],
        [s * (1.442 - .263 * i), 2.617 + i * .341, -.221], .124, verdigris, mist, 'glow');
    }
  }
}

function maneGuard(accent, { sculpt, sphere, plume, eye, ring }) {
  const hide = '#ca773a', mane = '#743d41', bronze = '#d49c4c', plate = '#406680';
  sculpt('guard-breastplate', [[0, 1.119, 0, .397, .318], [0, 1.621, .011, .428, .372],
    [0, 2.106, .062, .672, .483], [0, 2.405, .021, .47], [0, 2.512, 0, .292]], ink,
  { tip: plate, radial: 12, steps: 8 });
  ring('guard-belt', 'accent', [0, 1.373, .029], .437, undefined, .055, bronze);
  sphere('guard-buckle', 'accent', [0, 1.377, .511], [.142, .144, .046], 1, accent);
  sphere('guard-lion-head', 'body', [0, 2.755, .273], [.499, .474, .469], 2, hide);
  sphere('guard-insignia', 'accent', [0, 1.961, .593], [.133, .167, .061], 1, bronze);
  sphere('guard-jewel', 'eye', [0, 1.961, .632], [.082, .105, .045], 0, cyan);
  sphere('guard-nose', 'dark', [0, 2.713, .812], [.121, .077, .091], 1, ink);
  for (const s of sides) {
    eye(s, .223, 2.839, .652, .087);
    plume('guard-brow-' + s, [s * .096, 2.886, .72], [s * .246, 2.957, .658],
      [s * .392, 2.971, .509], .038, mane, hide);
    sculpt('guard-collar-' + s, [[0, 1.961, .546, .065], [s * .308, 2.033, .505, .076],
      [s * .482, 2.217, .405, .063], [s * .45, 2.381, .229, .052]],
    bronze, { tip: amber }, 'accent');
    sphere('guard-muzzle-' + s, 'body', [s * .129, 2.614, .698], [.166, .129, .148], 1, ivory);
    sphere('guard-ear-' + s, 'body', [s * .423, 3.064, .259], [.154, .171, .091], 1, hide);
    for (let i = 0; i < 8; i++) {
      const a = .105 + i * .386;
      const tuft = (r, z) => [s * Math.sin(a) * r, 2.793 + Math.cos(a) * r, z];
      plume('guard-mane-' + s + '-' + i, tuft(.18, .337), tuft(.574, .219), tuft(.841 + .06 * (i % 2), .018),
        .214, mane, i % 2 ? hide : '#c84d2b');
    }
    const key = 'pincer-gauntlet-' + s;
    sculpt(key + '-arm', [[s * .441, 2.084, .037, .172], [s * .791, 1.787, .091, .231],
      [s * .958, 1.815 + .126 * s, .492, .228], [s * .835, 1.931 + .118 * s, .757, .143]],
    hide, { steps: 9, radial: 10, tip: bronze });
    sphere(key + '-fist', 'body', [s * .823, 1.921 + .118 * s, .771], [.262, .265, .258], 1, plate);
    sphere(key + '-pauldron', 'accent', [s * .742, 2.077, .116], [.349, .244, .383], 1, bronze);
    for (let i = -1; i <= 1; i++) {
      const x = s * (.824 + .123 * i);
      sculpt(key + '-claw-' + (i + 1), [[x, 2.043 + .118 * s, .946, .058],
        [x, 1.956 + .118 * s, 1.067, .049], [x, 1.827 + .118 * s, 1.092, .008]], ivory);
      plume('guard-mail-' + s + '-' + i, [0, 1.642 + i * .187, .512],
        [s * .383, 1.781 + i * .173, .402], [s * .614, 1.907 + i * .153, .163], .086, plate, accent, 'accent');
    }
    const z = .171 * s;
    sculpt('guard-hock-' + s, [[s * .236, 1.279, .016, .212], [s * .426, .879, z + .159, .243],
      [s * .531, .569, z - .079, .122], [s * .53, .229, z + .09, .169]], hide, { steps: 9, tip: ivory });
    sphere('guard-greave-' + s, 'accent', [s * .457, .813, z + .284], [.236, .286, .136], 1, bronze);
    sphere('guard-paw-' + s, 'body', [s * .54, .221, z + .207], [.259, .136, .301], 1, ivory);
  }
  sculpt('guard-tail', [[0, 1.366, -.242, .102], [.766, .919, -.63, .071],
    [1.161, .632, -.447, .044], [1.367, 1.263, -.344, .041], [1.218, 1.419, -.217, .017]],
  hide, { steps: 18, tip: mane });
  plume('guard-tail-tuft', [1.367, 1.189, -.346], [1.301, 1.411, -.248], [1.144, 1.516, -.203], .096, mane, hide);
}

function ridgeRaptor(accent, { sculpt, sphere, eye, plume }) {
  const hide = '#51805f', ridge = '#d47343', belly = '#f8d997';
  sculpt('raptor-spine', [[1.288, 1.518, -.823, .014], [.855, 1.137, -1.103, .139],
    [.046, 1.329, -.646, .37], [0, 1.486, -.034, .526, .571], [0, 1.971, .284, .483, .42],
    [0, 2.593, .287, .312], [0, 3.039, .481, .404]], hide,
  { steps: 29, radial: 16, axis: [0, 0, -1], ventralAxis: [0, 0, 1], ventral: belly, tip: '#71a065' });
  sculpt('raptor-jugal', [[0, 3.044, .016, .326, .253], [0, 3.14, .471, .489, .362],
    [0, 3.057, .899, .359, .199], [0, 3.018, 1.228, .343, .161],
    [0, 3.031, 1.372, .219, .105]], hide, { steps: 12, radial: 14, tip: '#8eac5c' });
  sculpt('jaw-raptor', [[0, 2.892, .459, .367, .171], [0, 2.727, .826, .303, .131],
    [0, 2.763, 1.252, .256, .084], [0, 2.788, 1.34, .137, .027]],
  belly, { radial: 12, steps: 9 });
  sphere('jaw-tongue', 'body', [0, 2.82, .955], [.244, .041, .331], 1, '#b7554d');
  for (let i = 0; i < 6; i++) {
    const y = 1.616 + .296 * i, z = i < 3 ? -.723 + i * .241 : -.083;
    plume('raptor-ridge-' + i, [0, y, z + .26], [0, y + .14, z - .107],
      [.058, y + .34, z - .392], .122, ridge, amber);
  }
  for (const s of sides) {
    eye(s, .351, 3.187, .761, .123, amber);
    sphere('raptor-nostril-' + s, 'dark', [s * .188, 3.121, 1.282], [.044, .031, .041], 0, ink);
    plume('raptor-brow-' + s, [s * .21, 3.197, .872], [s * .39, 3.359, .607],
      [s * .474, 3.451, .141], .105, hide, accent);
    for (let i = 0; i < 5; i++) {
      const z = .799 + i * .117, x = s * (.312 - i * .019);
      sculpt('raptor-tooth-' + s + '-' + i, [[x, 2.962, z, .057], [x, 2.879, z, .041],
        [x * .973, 2.836 - .049 * (i % 2), z - .038, .006]], ivory, { radial: 6 });
    }
    const key = 'pincer-raptor-' + s;
    sculpt(key + '-arm', [[s * .372, 2.026, .207, .145], [s * .57, 1.732, .461, .12],
      [s * .541, 1.883, .857, .073]], hide);
    const z = .225 * s;
    sculpt('raptor-haunch-' + s, [[s * .28, 1.606, -.145, .262], [s * .529, 1.221, z + .176, .309],
      [s * .686, .734, z - .143, .147], [s * .699, .272, z + .106, .113]],
    hide, { radial: 12, steps: 12, tip: '#aa9349' });
    sphere('raptor-foot-' + s, 'body', [s * .699, .237, z + .21], [.225, .124, .298], 1, hide);
    for (let i = -1; i <= 1; i++) {
      const x = s * (.699 + i * .138);
      sculpt('raptor-toe-' + s + '-' + i, [[x, .24, z + .288, .092], [x, .187, z + .511, .074],
        [x + .041 * i, .114, z + .69 - .072 * Math.abs(i), .012]], hide, { tip: ink });
      sculpt(key + '-claw-' + (i + 1), [[s * (.54 + i * .058), 1.89, .828, .039],
        [s * (.54 + i * .081), 1.896, .967, .033], [s * (.54 + i * .098), 1.776, 1.04, .012]], ink);
    }
  }
}

function jadeWyrm(accent, { sculpt, sphere, eye, plume, ring }) {
  const jade = '#289486', deep = '#1c4c61', gold = '#dfa035';
  const spine = [[.131, .214, .067, .021], [-.686, .461, -.156, .103],
    [-1.157, .724, -.052, .146], [-.635, 1.145, .422, .212],
    [.39, 1.074, .438, .291], [.896, 1.576, .023, .342],
    [.588, 2.037, -.329, .291], [-.398, 2.167, -.249, .292],
    [-.749, 2.456, .012, .263], [-.404, 2.825, .254, .314], [0, 2.973, .339, .367]];
  sculpt('wyrm-double-coil', spine, deep,
    { radial: 16, steps: 55, axis: [0, 0, 1], ventral: ivory, tip: jade });
  // Paired scales follow the same centerline as the coil.
  for (let i = 1; i < spine.length - 2; i++) {
    const [x, y, z, r] = spine[i];
    const dx = spine[i + 1][0] - spine[i - 1][0], dy = spine[i + 1][1] - spine[i - 1][1];
    const len = Math.hypot(dx, dy);
    const at = (u, v, h) => [x + (u * dx - v * dy) * r / len, y + (u * dy + v * dx) * r / len, z + h * r];
    for (const s of sides) plume('wyrm-scale-' + i + '-' + s, at(0, s * .1, 1.05), at(.13, s * .62, .858),
      at(.491, s * .952, .404), r * .224, gold, accent, 'accent');
  }
  ring('wyrm-solar-disc', 'glow', [0, 1.89, -.749], 1.391, [0, 0, 0], .033, gold);
  sphere('wyrm-brow', 'body', [0, 2.997, .355], [.497, .35, .434], 2, jade);
  sculpt('wyrm-muzzle', [[0, 3.048, .467, .338, .18], [0, 2.981, .87, .224, .104],
    [0, 3.021, 1.186, .236, .132], [0, 3.086, 1.308, .112, .089]], jade, { tip: gold });
  sphere('jaw-wyrm', 'body', [0, 2.808, .842], [.245, .097, .389], 1, ivory);
  for (const s of sides) {
    eye(s, .307, 3.051, .686, .112, amber);
    sculpt('wyrm-antler-' + s, [[s * .28, 3.171, .248, .104], [s * .497, 3.387, .074, .061],
      [s * .601, 3.427, -.219, .046], [s * .829, 3.638, -.342, .008]], gold, { tip: ivory });
    sculpt('wyrm-antler-tine-' + s, [[s * .435, 3.324, .156, .057], [s * .716, 3.419, .092, .027],
      [s * .798, 3.528, .011, .008]], gold, { tip: ivory });
    sculpt('wyrm-whisker-' + s, [[s * .14, 3.048, 1.146, .032], [s * .584, 2.821, 1.19, .025],
      [s * 1.093, 2.914, .968, .019], [s * 1.289, 3.147, .685, .007]], ivory, { steps: 19, radial: 6 });
    for (let i = 0; i < 7; i++) {
      plume('wing-' + s + '-mane-' + i, [s * .159, 2.679 + i * .082, .257],
        [s * .565, 2.533 + i * .131, .095], [s * (.825 + .192 * Math.sin(i * .7)), 2.194 + i * .202, -.259],
        .138, deep, i % 2 ? accent : gold);
    }
    for (let i = 0; i < 3; i++) {
      plume('jaw-tassel-' + s + '-' + i, [s * .091, 2.808, .872],
        [s * (.171 + i * .081), 2.522, .941], [s * (.233 + i * .093), 2.23 + i * .107, 1.005],
        .082, jade, ivory);
      plume('wyrm-tail-' + s + '-' + i, [-.944, .675, -.176], [-1.204 + i * .034, .936, s * .167],
        [-1.479 + .156 * i, 1.139 + .154 * i, s * .276], .115, deep, accent);
    }
  }
}

function starStag(accent, { sculpt, sphere, plume, eye, ring }) {
  const blue = '#424a91', night = '#282852', brass = '#bd7734', snow = '#d9f3ff';
  sculpt('stag-back', [[0, 1.329, -.981, .147], [0, 1.322, -.662, .397, .454],
    [0, 1.378, -.066, .336, .402], [0, 1.514, .396, .416, .505],
    [0, 2.078, .515, .252], [0, 2.532, .434, .18]], night, { steps: 18, radial: 14, tip: blue });
  sculpt('stag-face', [[0, 2.735, .309, .171], [0, 2.693, .547, .319, .33],
    [0, 2.517, .886, .183], [0, 2.475, 1.026, .14, .115]], blue, { steps: 10, radial: 14, tip: snow });
  sphere('stag-nose', 'dark', [0, 2.493, 1.055], [.139, .07, .062], 1, ink);
  ring('stag-eclipse', 'accent', [0, 3.257, .175], .227, [0, 0, 0], .029, brass);
  sphere('stag-star', 'eye', [0, 3.257, .175], [.109, .11, .105], 1, accent);
  for (const s of sides) {
    eye(s, .228, 2.705, .744, .078, cyan);
    plume('stag-ear-' + s, [s * .199, 2.809, .493], [s * .484, 2.832, .521],
      [s * .729, 3.016, .42], .127, blue, snow);
    sculpt('stag-antler-' + s, [[s * .199, 2.817, .389, .092], [s * .406, 3.066, .176, .071],
      [s * .912, 3.26, .04, .056], [s * 1.174, 3.474, -.022, .039], [s * 1.223, 3.741, .015, .009]],
    brass, { radial: 10, steps: 16, tip: accent }, 'accent');
    for (let i = 0; i < 3; i++) {
      const x = s * (.437 + i * .222), y = 3.078 + i * .085, z = .165 - i * .055;
      sculpt('stag-tine-' + s + '-' + i, [[x, y, z, .053], [x + s * .031, y + .222, z + .065, .031],
        [x - s * .119, y + .455, z + .098, .008]], brass, { tip: ivory }, 'accent');
      sphere('stag-spark-' + s + '-' + i, 'eye', [x - s * .14, y + .504, z + .098], [.038, .038, .038], 0, accent);
    }
    for (const front of [false, true]) {
      const key = 'stag-leg-' + s + '-' + (front ? 'fore' : 'hind');
      const z = front ? .387 : -.584, x = s * .311;
      const step = s * (front ? .228 : -.155);
      sculpt(key, [[x * .71, 1.384, z, .188], [x, 1.045, z + (front ? -.118 : .157), .141],
        [x * 1.131, .632, z + (front ? .038 : -.117) + step * .43, .071],
        [x * 1.205, .203, z + step, .048]], blue, { radial: 9, steps: 13, tip: snow });
      sphere(key + '-hoof', 'accent', [x * 1.205, .181, z + step + .035], [.079, .087, .129], 0, brass);
    }
    for (let i = 0; i < 6; i++) {
      const h = i * .123;
      plume('wing-' + s + '-veil-' + i, [s * .125, 2.12 + i * .046, .347],
        [s * (.557 + .018 * i), 1.765 + h, .057], [s * (.724 + .143 * i), 1.07 + h * 1.969, -.469],
        .153, blue, i % 2 ? cyan : accent);
      plume('stag-bib-' + s + '-' + i, [0, 1.274 + h, .841], [s * .173, 1.505 + h, .758],
        [s * .296, 1.742 + h, .563], .109, snow, cyan);
    }
  }
  plume('stag-tail', [0, 1.374, -.793], [.145, 1.657, -1.064], [.211, 2.053, -1.244], .203, blue, snow);
}

function celestialLoom(accent, { sculpt, sphere, ring, plume, rod }) {
  const twilight = '#4c3981', dawn = '#f58371', brass = '#cc8b4a';
  // Interlaced meridians around a suspended, faceted seed. The arcs and
  // orbiting satellites move in pairs, independently of the fixed base.
  sculpt('loom-seed', [[0, 1.083, .155, .022], [0, 1.612, .155, .405],
    [0, 2.136, .155, .502], [0, 2.814, .155, .012]], twilight, { radial: 6, steps: 3, tip: cyan });
  sphere('loom-star', 'eye', [0, 1.975, .613], [.177, .182, .066], 1, accent);
  ring('loom-axis', 'accent', [0, 1.943, -.057], 1.297, [0, 0, 0], .045, brass);
  ring('loom-inner', 'glow', [0, 1.943, -.056], 1.177, [0, 0, 0], .011, cyan);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const p = r => [Math.cos(a) * r, 1.943 + Math.sin(a) * r, -.056];
    const major = i % 3 === 0;
    rod('loom-spoke-' + i, 'accent', p(1.257), p(major ? 1.496 : 1.407), .067, .008, brass);
    sphere('loom-glint-' + i, 'eye', p(1.176), [.044, .044, .044], 0, major ? ivory : dawn);
  }
  for (const s of sides) {
    const key = 'pincer-meridian-' + s;
    ring(key, 'accent', [0, 1.943, 0], .871, [.766, .522 * s, 0], .038, s < 0 ? dawn : cyan);
    sphere(key + '-satellite', 'body', [s * .75, 2.242, -.31], [.157, .157, .157], 1, twilight);
    ring(key + '-moon', 'eye', [s * .75, 2.242, -.31], .231, [1.121, .358 * s, 0], .017, accent);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const thread = Array.from({ length: 12 }, (_, j) => {
        const t = j / 11, r = .054 + .914 * Math.sin(t * Math.PI);
        const a = angle + t * Math.PI * .76;
        return [s * r * Math.cos(a), 1.906 + s * (.405 + t * 1.366), r * .561 * Math.sin(a), .019];
      });
      sculpt('wing-' + s + '-thread-' + i, thread, s < 0 ? twilight : dawn,
        { steps: 17, radial: 6, tip: accent }, 'accent');
      plume('loom-petal-' + s + '-' + i, [0, 1.905 + s * .367, .146],
        [Math.cos(angle) * .315, 1.905 + s * 1.002, .146 + Math.sin(angle) * .33],
        [Math.cos(angle) * .461, 1.905 + s * 1.527, .146 + Math.sin(angle) * .472],
        .137, twilight, s < 0 ? dawn : accent);
    }
  }
}

const variants = Object.freeze({
  'star-stag': starStag, 'celestial-loom': celestialLoom,
  'storm-ram': stormRam, 'ember-core': emberCore, 'orbit-sage': orbitSage, 'ocellus-fan': ocellusFan,
  'relay-fox': relayFox, 'survey-walker': surveyWalker, 'shroud-wraith': shroudWraith,
  'mane-guard': maneGuard, 'ridge-raptor': ridgeRaptor, 'jade-wyrm': jadeWyrm
});

export function buildCreatureVariant(profile, tools) {
  if (!Object.hasOwn(variants, profile.anatomy)) return false;
  variants[profile.anatomy](profile.accent, tools);
  return true;
}
