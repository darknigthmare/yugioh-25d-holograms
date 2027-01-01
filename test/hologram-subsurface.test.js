import assert from 'node:assert/strict';
import test from 'node:test';
import { Color, ShaderLib } from 'three';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';

function compile(material, fragmentShader = ShaderLib.standard.fragmentShader) {
  const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader };
  material.onBeforeCompile(shader);
  return shader;
}

function checkModel(card, check) {
  const model = createHologramMonsterModel(card);
  try {
    check(model, model.children.find(mesh => mesh.name.endsWith('-body')));
  } finally {
    for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
}

test('soft surfaces reuse linear vertex albedo, standard lighting, shadows and the animated rig', () => {
  for (const card of [{ race: 'Aqua' }, { race: 'Plant' }, { id: 68638985 }, { id: 71645243 }]) {
    checkModel(card, (model, body) => {
      const { uniforms, vertexShader, fragmentShader } = compile(body.material);
      assert.equal(uniforms.uHologramPose, model.userData.poseRig.pose);
      assert.match(vertexShader, /hologramMove\(objectNormal, true\)/);
      assert.match(fragmentShader, /directLight.color \* diffusion \* BRDF_Lambert/);
      assert.match(fragmentShader, /reflectedLight.directSpecular \+= irradiance \* BRDF_GGX/);
      assert.match(fragmentShader, /#include <lights_fragment_begin>/);
      assert.equal(compile(body.material, 'other').fragmentShader, 'other');
      assert.equal(compile(body.customDepthMaterial).fragmentShader, ShaderLib.standard.fragmentShader);
      assert.equal(body.material.map, null);
      assert.equal(body.material.color.getHex(), 0xffffff);
      if (card.id === 68638985) {
        assert.equal(new Color().fromBufferAttribute(body.geometry.attributes.color, 0).getHex(), 0x178a5d);
      }
      for (const mesh of model.children.filter(m => m !== body)) {
        assert.equal(compile(mesh.material).fragmentShader, ShaderLib.standard.fragmentShader);
        assert.notEqual(body.material.customProgramCacheKey(), mesh.material.customProgramCacheKey());
      }
    });
  }
});

test('skin shares a draw call with clothes and uses the matching palette per model', () => {
  for (const id of [31560081, 46986414, 38033121]) {
    checkModel({ id }, (model, body) => {
      const { uniforms, fragmentShader } = compile(body.material);
      const skin = uniforms.uSkinAlbedo.value;
      assert.ok(skin.equals(new Color(model.userData.profile.skin)));
      const colors = body.geometry.attributes.color;
      const sample = new Color();
      let matches = 0;
      for (let i = 0; i < colors.count; i++) {
        if (sample.fromBufferAttribute(colors, i).getHex() === skin.getHex()) matches++;
      }
      assert.ok(matches > 0 && matches < colors.count);
      assert.match(fragmentShader, /vColor.rgb - uSkinAlbedo/);
      assert.match(fragmentShader, /if \( isSkin \) \{ metalnessFactor/);
      assert.ok(model.children.length <= 5);
    });
  }
});

test('machines, metal, stone, Link and unknown token materials keep the standard shader', () => {
  for (const card of [{ race: 'Machine' }, { id: 26905245 }, { id: 904186 }, { race: 'Rock' },
    { type: 'Link Effect Monster', race: 'Aqua' }, { type: 'Token' }]) {
    checkModel(card, model => {
      for (const mesh of model.children) {
        assert.equal(compile(mesh.material).fragmentShader, ShaderLib.standard.fragmentShader);
      }
    });
  }
});

test('mixed organic batches separate skin from hardware, cloth, mist, balloons, eyes and claws', () => {
  // Probe real authored swatches across each batch, including multiple skin tones.
  const cases = [
    [15025844, [0x64b5df, 0x46a6dd], [0x477d49, 0xe4e9dc, 0x548453]],
    [5053103, [0x76503a, 0x93694f], [0xddb646, 0x2c6541, 0xebce55]],
    [88819587, [0xe06b25], [0x343b50, 0x373f54]],
    [97590747, [0x08834e], []],
    [11050416, [0xd288b1], [0x8d2f65, 0x22cc85, 0xf5f0df], true],
    [15341822, [0xf1dd86, 0x788352], [0xf5f0df], true]
  ];
  for (const [id, soft, hard, isToken] of cases) {
    checkModel({ id, isToken }, (model, body) => {
      const { color, hologramSoft: mask } = body.geometry.attributes;
      assert.ok(mask.array instanceof Uint8Array);
      assert.equal(mask.count, color.count);
      const sample = new Color();
      const matched = new Set();
      for (let i = 0; i < color.count; i++) {
        const value = mask.getX(i);
        assert.equal(value, mask.getX(i - i % 3));
        const hex = sample.fromBufferAttribute(color, i).getHex();
        if (!soft.includes(hex) && !hard.includes(hex)) continue;
        matched.add(hex);
        assert.equal(value, Number(soft.includes(hex)), id + ' ' + hex.toString(16));
      }
      assert.equal(matched.size, soft.length + hard.length);
      assert.ok(mask.array.includes(0) && mask.array.includes(1));
      const shader = compile(body.material);
      assert.match(shader.vertexShader, /vHologramSoft = hologramSoft/);
      assert.match(shader.fragmentShader, /if \( vHologramSoft > 0.5 \)/);
      assert.equal(shader.uniforms.uHologramPose, model.userData.poseRig.pose);
      assert.doesNotMatch(compile(body.customDepthMaterial).vertexShader, /hologramSoft/);
      assert.ok(model.children.length <= 5);
    });
  }
});

test('metal needles share a seed builder but keep a standard specular response', () => {
  checkModel({ id: 74440056, isToken: true }, (model, body) => {
    assert.ok(body.material.metalness > .5);
    assert.equal(compile(body.material).fragmentShader, ShaderLib.standard.fragmentShader);
    assert.equal(body.geometry.attributes.hologramSoft, undefined);
  });
});
