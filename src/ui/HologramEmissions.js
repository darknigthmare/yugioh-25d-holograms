import { Color, Vector3 } from 'three';

const patterns = { orb: 0, stream: 1, fire: 2, coil: 3, bolt: 4, cut: 5, blade: 6, star: 7, fist: 8, smoke: 9, cuff: 10, alloy: 11, page: 12 };

// One untextured programme for the travelling beams, flowing edges and
// impact motifs. The ordinary material owns opacity, disposal, colour
// conversion, clipping and selective bloom. No screen-sized render pass.
const varyings = /* glsl */`
  varying vec2 weave;
  varying vec3 local;
  varying float sampleId, facing;
`;

const vertex = /* glsl */`
  sampleId = .0;
  #ifdef USE_INSTANCING
    sampleId = float(gl_InstanceID);
  #endif
  // Mirror the second thumb without a second batch or negative scale
  // on the InstancedMesh. Its front winding is reversed in this draw.
  bool reflected = pattern.x == 8. && sampleId > .5;
  if (reflected) transformed.x = -transformed.x;
  #include <project_vertex>
  weave = uv;
  local = position;
  vec3 n = normal;
  if (reflected) n.x = -n.x;
  #ifdef USE_INSTANCING
    mat3 m = mat3(instanceMatrix);
    n = m * (n / max(vec3(.00001), vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  #endif
  vec3 axis = normalMatrix*n;
  float denominator = max(.00001,length(axis)*length(mvPosition.xyz));
  facing = min(1.,abs(dot(axis,mvPosition.xyz))/denominator);
  if (pattern.x == 4.) {
    // The lightning strip has two indexed vertices per segment.
    weave = vec2(float(gl_VertexID%2),float(gl_VertexID/2)/12.);
    // A ribbon viewed edge-on should still have a narrow luminous core.
    // Preserve the outer vertices in profile and open it towards the
    // viewer only as it becomes foreshortened.
    vec3 width = mat3(modelViewMatrix)*arcSide;
    vec2 dir = (mat3(modelViewMatrix)*arcAlong).xy;
    vec2 across = vec2(-dir.y,dir.x)/max(.001,length(dir));
    if (dot(across,width.xy)<0.) across=-across;
    float narrow = 1.-smoothstep(.0,.93,abs(dot(width.xy,across)));
    mvPosition.xy += across*(.5-weave.x)*.064*narrow;
    gl_Position = projectionMatrix*mvPosition;
  }
`;

const fragment = /* glsl */`
  float kind = pattern.x;
  float seed = sampleId * 2.399963;
  float rim = 1.-facing;
  float spin = angleTime*5.-seed;
  float light = .0;
  float alpha = pattern.y;
  // Closed shapes keep a readable rim without adding their back twice.
  bool inside = !gl_FrontFacing;
  if (kind == 8. && sampleId > .5) inside = !inside;
  if (inside && kind != 4. && kind != 5. && kind != 6. && kind != 7.) alpha *= .18;
  if (kind == 1. || kind == 2.) {
    // Twisted plasma and individual tongues. Taper both ends of a
    // cone so the base never appears as a hard rectangle in profile.
    float s = weave.y, a = weave.x*6.283185;
    float wave = sin(17.*s + 2.*a - 3.*spin + .82*sin(3.*a+spin));
    float flow = .5+.5*sin(5.*a+9.*s+1.55*wave-2.*spin);
    float strand = flow*flow*flow;
    if (kind == 2.) {
      float edge = s+.12*wave+.07*flow;
      alpha *= smoothstep(.0,.49,edge)*(1.-smoothstep(.7,1.08,s))*(.48+.65*strand)*(.28+.72*facing);
      light = s*.34+.58*strand;
    } else {
      float knot = pow(.5+.5*cos(s*22.-spin*5.+.41*wave),5.);
      light = clamp(.15+.54*strand+.24*knot+.2*rim,0.,1.);
      alpha *= (.3+.34*facing+.36*light)*smoothstep(.0,.11,s);
    }
  } else if (kind == 3.) {
    float wave = .5+.5*cos(25.13274*weave.x-spin*2.+seed);
    light = .14+.54*wave*wave+.25*rim;
    alpha *= .54+.41*wave;
  } else if (kind == 4.) {
    float edge = 2.*abs(weave.x-.5);
    float arc = .5+.5*cos(weave.y*25.-spin*4.);
    light = (.45+.34*arc)*(1.-edge*edge);
    alpha *= (1.-.73*edge)*(.7+.24*arc);
  } else if (kind == 5.) {
    // A fan of parallel cuts on an open sector. The short high-value
    // glint rotates with the wrist, independently of camera position.
    float r = length(local.xy);
    float a = atan(local.y,local.x);
    float glint = pow(.5+.5*cos(a-1.6*spin),8.);
    float edge = smoothstep(.6,1.,r*pattern.z);
    float cut = .5+.5*cos(82.*r+1.4*spin+2.*a);
    light = edge*(.34+.3*cut+.35*glint);
    alpha *= (.12+.53*edge+.41*glint)*(.5+.53*cut);
  } else if (kind == 6.) {
    float flash = pow(.5+.5*cos(8.*local.y-spin*3.),6.);
    light = .28+.3*step(.0,local.x)+.39*flash;
    alpha *= .68+.32*flash;
  } else if (kind == 7.) {
    light = 1.-smoothstep(.0,.19,length(local.xy));
    alpha *= .76+.23*sin(seed+spin*2.);
  } else if (kind == 8.) {
    float ridge = .5+.5*cos((local.x-.051)*59.28);
    float knuckle = smoothstep(-.05,.23,local.y);
    float fold = smoothstep(-.02,.16,-local.z)*smoothstep(-.13,.025,local.y);
    light = .07+.18*knuckle+.33*facing+.33*ridge*fold+.15*pow(facing,6.);
    alpha *= .95;
  } else if (kind == 9.) {
    float puff = sin(27.*local.y-spin+seed)+cos(32.*local.x+3.*local.z);
    float billow = sin(14.*local.x+1.3*puff)+cos(19.*local.z-spin+.63*puff);
    light = .25+.16*puff+.12*billow;
    alpha *= clamp(facing*.68+.125*puff+.12*billow,0.,1.)*facing;
  } else if (kind == 10.) {
    float lip = smoothstep(.053,.072,abs(local.y));
    float stud = length(vec2((fract(weave.x*6.)-.5)*.198,local.y*.62));
    float inlay = 1.-smoothstep(.013,.029,stud);
    light = .07+.18*facing+.68*lip+.72*inlay;
    alpha *= .83+.21*lip;
  } else if (kind == 11.) {
    float glint = pow(.5+.5*cos(5.*local.y-6.*local.x+spin),7.);
    light = .13+.22*local.y+.23*facing+.32*rim*rim+.37*glint;
  } else if (kind == 12.) {
    // Broad cover, inset rule and a crescent with the moving glint.
    vec2 p = local.xy / vec2(.185,.245);
    float edge = max(abs(p.x),abs(p.y));
    vec2 moon = local.xy - vec2(.0,.069);
    moon.x *= -pattern.z;
    float arc = smoothstep(.057,.071,length(moon-vec2(.029,.019))) *
      (1.-smoothstep(.064,.075,length(moon)));
    float line = smoothstep(.18,.23,-p.y)*(1.-smoothstep(.51,.68,max(abs(p.x),-p.y)));
    float ink = arc + line*smoothstep(.04,.77,cos(34.*p.y));
    float leaf = .55+.32*facing+.22*cos(4.*p.x-spin);
    float bind = .06+.88*pow(max(.0,1.-8.*abs(.84-edge)),2.);
    light = mix(leaf*(1.-ink),bind,smoothstep(.73,.79,edge));
  } else {
    light = .16+.72*facing*facing+.09*cos(spin+seed);
    alpha *= .44+.53*facing;
  }
  diffuseColor.rgb = mix(signatureCold,signatureHot,clamp(light,.0,1.));
  #ifdef USE_COLOR
    diffuseColor.rgb *= vColor.rgb*1.6;
  #endif
  diffuseColor.a *= alpha;
  if (diffuseColor.a < .003) discard;
`;

export function signatureLight(animated, travel) {
  const direction = travel.lengthSq() < .0001 ? new Vector3(0, 1, 0) : travel.clone().normalize();
  const right = new Vector3().crossVectors(direction,
    Math.abs(direction.y) < .9 ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1)).normalize();
  const phase = { value: 0 };
  const fades = [];
  animated.push(t => {
    phase.value = t;
    for (const [material, source, end] of fades) {
      material.opacity = source.opacity * Math.max(0, Math.min(1, (end - t) / .078));
    }
  });
  function illuminate(object, kind, cold, hot, gain = 1, outer = 1, end = .87) {
    const source = object.material;
    const material = object.material = source.clone();
    fades.push([material, source, end]);
    const uniforms = {
      signatureCold: { value: new Color(cold) }, signatureHot: { value: new Color(hot) },
      angleTime: phase, pattern: { value: new Vector3(patterns[kind], gain, 1 / outer) },
      arcSide: { value: right }, arcAlong: { value: direction }
    };
    material.onBeforeCompile = shader => {
      if (!shader.vertexShader?.includes('#include <project_vertex>')
        || !shader.fragmentShader?.includes('#include <color_fragment>')) return;
      Object.assign(shader.uniforms, uniforms);
      const header = 'uniform vec3 pattern;\n' + varyings;
      shader.vertexShader = header + 'uniform vec3 arcSide, arcAlong;\n'
        + shader.vertexShader.replace('#include <project_vertex>', vertex);
      shader.fragmentShader = header + 'uniform vec3 signatureCold, signatureHot;\nuniform float angleTime;\n'
        + shader.fragmentShader.replace('#include <color_fragment>', fragment);
    };
    material.customProgramCacheKey = () => 'signature-light-v1';
  }
  return { illuminate, right, direction };
}
