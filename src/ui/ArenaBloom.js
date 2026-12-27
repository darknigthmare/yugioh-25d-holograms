import {
  AdditiveBlending, BufferGeometry, DepthTexture, Float32BufferAttribute, Mesh,
  MeshBasicMaterial, OrthographicCamera, PlaneGeometry, ShaderMaterial,
  Vector2, Vector3, WebGLRenderTarget
} from 'three';

const haloLayer = 29;
const cores = new Set(['charge-core','beam-core','projectile']);

// Only public, additive effects emit. Hidden groups, the field image, CSS
// cards and player controls never enter the downsampled colour pass.
export function markEmitters(scene, materials) {
  let active = false;
  for (const group of scene.children) {
    if (!group.visible || !group.name.startsWith('combat-')) continue;
    group.traverseVisible(object => {
      if (!object.userData.bloom && !cores.has(object.name)) return;
      if (object.material?.blending !== AdditiveBlending || object.material.opacity <= .01) {
        object.layers.disable(haloLayer);
        return;
      }
      object.layers.enable(haloLayer);
      if (!object.material.depthWrite) materials?.add(object.material);
      active = true;
    });
  }
  return active;
}

// The consoles never move. Batch their indexed opaque faces into a single
// depth-only draw. Their colours and emissive displays must not enter the glow.
function consoleMask(scene) {
  const vertices = [], v = new Vector3();
  for (const name of ['player-console','opponent-console']) {
    scene.getObjectByName(name)?.traverseVisible(part => {
      if (!part.isMesh || part.material.transparent || part.geometry.userData.trim) return;
      const { index, attributes } = part.geometry;
      part.updateWorldMatrix(true,false);
      for (let i=0; i<index.count; i++) {
        v.fromBufferAttribute(attributes.position,index.getX(i)).applyMatrix4(part.matrixWorld);
        vertices.push(v.x,v.y,v.z);
      }
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  return new Mesh(geometry,new MeshBasicMaterial({colorWrite:false}));
}

// Each blur carries the nearest contributing emitter depth to the next pass.
// Test the final halo against the original full-resolution depth buffer, so a
// partly hidden projectile cannot smear light across a foreground silhouette.
function blur(composite, input) {
  return new ShaderMaterial({
    uniforms:{ source:{value:input.texture}, depths:{value:input.depthTexture}, stepSize:{value:new Vector2()} },
    depthWrite:!composite, depthTest:true, toneMapped:false,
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
      uniform sampler2D source, depths;
      const float weights[5] = float[5](.227027,.194595,.121622,.054054,.016216);
      uniform vec2 stepSize;
      varying vec2 coord;
      void main() {
        vec3 c = vec3(0.);
        float nearest = 1.;
        for (int i=-4; i<=4; i++) {
          vec2 uv = coord+float(i)*stepSize;
          vec3 sampleColor = texture2D(source,uv).rgb;
          float amount = max(sampleColor.r,max(sampleColor.g,sampleColor.b));
          #ifndef COMPOSITE
            sampleColor *= smoothstep(.08,.52,amount);
            if (amount <= .08) continue;
          #else
            if (amount <= 0.) continue;
          #endif
          nearest = min(nearest,texture2D(depths,uv).x);
          c += sampleColor * weights[abs(i)];
        }
        gl_FragDepth = nearest;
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
  const target = () => new WebGLRenderTarget(1,1,{depthTexture:new DepthTexture(1,1)});
  const highlights = target(), horizontal = target();
  const first = blur(false,highlights), second = blur(true,horizontal);
  const quad = new Mesh(new PlaneGeometry(2,2), first);
  quad.frustumCulled = false;
  const ortho = new OrthographicCamera(-1,1,1,-1,0,1);
  const buffer = new Vector2();
  let blocker;
  return {
    render(renderer,scene,camera,materials = []) {
      renderer.getDrawingBufferSize(buffer);
      const ratio = Math.min(.25,480/Math.max(buffer.x,buffer.y));
      const w = Math.max(1,Math.round(buffer.x*ratio)), h = Math.max(1,Math.round(buffer.y*ratio));
      highlights.setSize(w,h);
      horizontal.setSize(w,h);
      first.uniforms.stepSize.value.set(1/w,0);
      second.uniforms.stepSize.value.set(0,1/h);
      const mask = camera.layers.mask, current = renderer.getRenderTarget();
      const { autoClear } = renderer, { autoReset } = renderer.info;
      blocker ??= consoleMask(scene);
      try {
        renderer.info.autoReset = false;
        renderer.autoClear = true;
        renderer.setRenderTarget(highlights);
        renderer.render(blocker,camera);
        renderer.autoClear = false;
        camera.layers.set(haloLayer);
        for (const material of materials) material.depthWrite = true;
        renderer.render(scene,camera);
        renderer.autoClear = true;
        renderer.setRenderTarget(horizontal);
        quad.material = first;
        renderer.render(quad,ortho);
        renderer.setRenderTarget(current);
        renderer.autoClear = false;
        quad.material = second;
        renderer.render(quad,ortho);
      } finally {
        for (const material of materials) material.depthWrite = false;
        renderer.setRenderTarget(current);
        camera.layers.mask = mask;
        renderer.autoClear = autoClear;
        renderer.info.autoReset = autoReset;
      }
    },
    dispose() {
      for (const value of [first,second,highlights,horizontal,quad.geometry,blocker?.geometry,blocker?.material]) value?.dispose();
    }
  };
}
