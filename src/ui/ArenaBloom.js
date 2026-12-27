import {
  AdditiveBlending, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial,
  Vector2, WebGLRenderTarget
} from 'three';

const haloLayer = 29;
const cores = new Set(['charge-core','beam-core','projectile']);

// Only public, additive effects emit. Hidden groups, the field image, CSS
// cards and player controls never enter the downsampled colour pass.
export function markEmitters(scene) {
  let active = false;
  for (const group of scene.children) {
    if (!group.visible || !group.name.startsWith('combat-')) continue;
    group.traverseVisible(object => {
      if (object.material?.blending !== AdditiveBlending || object.material.opacity <= .01) return;
      if (!object.userData.bloom && !cores.has(object.name)) return;
      object.layers.enable(haloLayer);
      active = true;
    });
  }
  return active;
}

// Two separable five-tap passes. Bilinear filtering samples both neighbours
// of each off-centre tap. Extract bright pixels in linear light and encode
// only the final additive pass for the transparent drawing buffer.
function blur(composite) {
  return new ShaderMaterial({
    uniforms:{ source:{value:null}, stepSize:{value:new Vector2()} },
    depthWrite:false, depthTest:false, toneMapped:false,
    transparent:composite, blending:AdditiveBlending,
    defines:composite ? { COMPOSITE:1 } : {},
    vertexShader: /* glsl */`
      varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D source;
      uniform vec2 stepSize;
      varying vec2 coord;
      vec3 tap(float offset) {
        vec3 c = texture2D(source,coord+offset*stepSize).rgb;
        #ifndef COMPOSITE
          c *= smoothstep(.08,.52,max(c.r,max(c.g,c.b)));
        #endif
        return c;
      }
      void main() {
        vec3 c = tap(0.)*.227027 + (tap(-1.384615)+tap(1.384615))*.316216
          + (tap(-3.230769)+tap(3.230769))*.070270;
        #ifdef COMPOSITE
          gl_FragColor = vec4(c, .38*smoothstep(.0,.12,max(c.r,max(c.g,c.b))));
          #include <colorspace_fragment>
        #else
          gl_FragColor = vec4(c,1.);
        #endif
      }
    `
  });
}

export function createArenaBloom() {
  const highlights = new WebGLRenderTarget(1,1,{depthBuffer:false});
  const horizontal = new WebGLRenderTarget(1,1,{depthBuffer:false});
  const first = blur(false), second = blur(true);
  first.uniforms.source.value = highlights.texture;
  second.uniforms.source.value = horizontal.texture;
  const quad = new Mesh(new PlaneGeometry(2,2), first);
  quad.frustumCulled = false;
  const ortho = new OrthographicCamera(-1,1,1,-1,0,1);
  const buffer = new Vector2();
  return {
    render(renderer,scene,camera) {
      renderer.getDrawingBufferSize(buffer);
      const ratio = Math.min(.25,480/Math.max(buffer.x,buffer.y));
      const w = Math.max(1,Math.round(buffer.x*ratio)), h = Math.max(1,Math.round(buffer.y*ratio));
      highlights.setSize(w,h);
      horizontal.setSize(w,h);
      first.uniforms.stepSize.value.set(1/w,0);
      second.uniforms.stepSize.value.set(0,1/h);
      const mask = camera.layers.mask, target = renderer.getRenderTarget();
      const { autoClear } = renderer, { autoReset } = renderer.info;
      try {
        renderer.info.autoReset = false;
        renderer.autoClear = true;
        camera.layers.set(haloLayer);
        renderer.setRenderTarget(highlights);
        renderer.render(scene,camera);
        renderer.setRenderTarget(horizontal);
        quad.material = first;
        renderer.render(quad,ortho);
        renderer.setRenderTarget(target);
        renderer.autoClear = false;
        quad.material = second;
        renderer.render(quad,ortho);
      } finally {
        renderer.setRenderTarget(target);
        camera.layers.mask = mask;
        renderer.autoClear = autoClear;
        renderer.info.autoReset = autoReset;
      }
    },
    dispose() {
      for (const value of [first,second,highlights,horizontal,quad.geometry]) value.dispose();
    }
  };
}
