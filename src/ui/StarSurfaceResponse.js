// Linear-light fragments shared by the cast, the moving hems and the
// aquarium. N, V (to camera), L (to light) and P must use the same frame.
// All patterns live on the object, before skeletal/instance deformation.
export const fresnel=/* glsl */`
  float surfaceFresnel(float nDotV,float f0){
    float x=1.-clamp(nDotV,0.,1.);
    float x2=x*x;
    return f0+(1.-f0)*x2*x2*x;
  }
`;

// Project the surface's V direction in the deformed tangent plane. The
// derivatives come from the live position, so neither the bones nor the
// waving fins need tangent attributes. Collapsed UVs choose a safe axis.
export const relief=/* glsl */`
  vec3 surfaceAxis(vec3 N,vec3 dx,vec3 dy,vec2 du){
    vec3 T=dy*du.x-dx*du.y;
    T-=N*dot(N,T);
    if(dot(T,T)<1.e-20)T=abs(N.y)<.93?vec3(N.z,0.,-N.x):vec3(0.,-N.z,N.y);
    return normalize(T);
  }
  vec3 surfaceNormal(vec3 N,vec3 T,vec2 slope){
    return normalize(N+cross(N,T)*slope.x+T*slope.y);
  }
  // Fade fine detail before a full sinusoid spans fewer than two pixels.
  float surfaceFilter(vec2 phaseWidth){
    return 1.-smoothstep(.72,3.04,max(phaseWidth.x,phaseWidth.y));
  }
`;

// An inexpensive approximation of light carried through thin skin or
// membranes. The broad diffuse lobe wraps around the terminator. Only
// parts with small effective thickness pick up strong backlighting.
export const transmission=/* glsl */`
  vec3 surfaceScatter(vec3 tint,vec3 N,vec3 V,vec3 L,float thin){
    float incidence=dot(N,L);
    float wrap=max(0.,1.-abs(incidence+.13)*1.58);
    float back=clamp(-dot(L,V),0.,1.);
    float bleed=smoothstep(-.19,.67,-incidence)*(.29+.71*back*back);
    return tint*(.17*wrap*wrap+thin*bleed);
  }
`;

// Channels XY store the slopes across the weft and warp, Z a roughness
// variation. The two thread directions alternate over and under.
export const fibre=/* glsl */`
  vec3 surfaceWeave(vec2 phase,float detail){
    vec2 wave=sin(phase);
    vec2 slope=cos(phase)*wave.yx;
    return vec3(.083*slope,.164*wave.x*wave.y)*detail;
  }
  // Narrow highlight along the reflected fibres, wide across them.
  float surfaceSheen(vec3 N,vec3 T,vec3 H,float roughness){
    float axis=dot(T,H);
    float a=clamp(roughness,.16,.96);
    float n=max(0.,dot(H,N));
    float width=1.+1.78*axis*axis/(a*a);
    return n*n/(width*width);
  }
`;
