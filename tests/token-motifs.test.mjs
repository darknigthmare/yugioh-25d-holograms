import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { filterTokenAtlasProfiles, tokenAtlasSource } from '../src/ui/TokenModelAtlas.js';
import { disposeTokenAtlasModel } from '../src/ui/TokenModelAtlasPreview.js';
import { TOKEN_MONSTER_PROFILES } from '../src/ui/TokenMonsterProfiles.js';
import { withTokenFinish } from '../src/ui/HologramTokenMotifs.js';
import { tokenCostume } from '../src/ui/HologramTokenRaiment.js';
import { buildTokenFlight } from '../src/ui/HologramTokenFlight.js';

test('Atlas separates direct artwork, creator crops and unavailable illustrations in the duel catalogue', () => {
  const direct = filterTokenAtlasProfiles({kind:'duel',source:'direct'});
  const creators = filterTokenAtlasProfiles({kind:'duel',source:'generator'});
  const absent = filterTokenAtlasProfiles({kind:'duel',source:'none'});
  assert.deepEqual([direct.length, creators.length, absent.length], [143,96,1]);
  assert.equal(new Set([...direct,...creators,...absent].map(t=>t.cardId)).size, TOKEN_MONSTER_PROFILES.length);
  assert.ok(direct.every(t=>['token','printed-token'].includes(t.referenceKind)));
  assert.ok(creators.every(t=>t.generatorCodes.includes(t.referenceSourceCardCode)));
  assert.equal(absent[0].cardId, '69811711');
  for(const path of ['//remote/other.jpg','https://remote/image.jpg','/a/../b.jpg','javascript:alert(0)']) {
    assert.equal(tokenAtlasSource({referenceKind:'token', referenceArtPath:path}), 'none');
  }
});

test('Atlas searches creator names, codes and print references without changing the Token identity', () => {
  for(const query of ['Bellcat Fighter','22953211','fîGHtEr bellcat']) {
    const results=filterTokenAtlasProfiles({kind:'duel',source:'generator',query});
    assert.deepEqual(results.map(t=>t.cardId),['22953212']);
  }
  const printed = TOKEN_MONSTER_PROFILES.find(t=>t.referenceSet);
  assert.ok(filterTokenAtlasProfiles({query:printed.referenceSet,source:'direct'}).includes(printed));
});

test('native concepts yield to a direct reference and never guess a new aircraft identity', () => {
  const illustrated = (variant) => ({tokenCode:'4417408',referenceArt:'/example.jpg',tokenVisual:{variant,visualBasis:'native-definition'}});
  const dragon = illustrated('iceblade');
  assert.equal(withTokenFinish(dragon),dragon);
  assert.equal(tokenCostume(illustrated('tellus-wing')),null);
  assert.equal(buildTokenFlight(illustrated('mecha-phantom-beast'),{}),false);
  assert.equal(buildTokenFlight({tokenCode:'unknown',tokenVisual:{variant:'mecha-phantom-beast',visualBasis:'native-definition'}},{}),false);
});

test('the 97 native models without direct art have independent shape data except the shared Link pair', () => {
  const shapes=new Map();
  for(const profile of TOKEN_MONSTER_PROFILES.filter(t=>tokenAtlasSource(t)!=='direct')) {
    const model=createHologramMonsterModel({id:profile.cardId,type:'Token Monster',isToken:true});
    try {
      assert.equal(model.userData.fidelity,'procedural-interpretation');
      assert.ok(!model.userData.referenceArt);
      const hash=createHash('sha256');
      for(const mesh of model.children) hash.update(mesh.geometry.attributes.position.array);
      const key=hash.digest('hex');
      if(shapes.has(key)) assert.deepEqual([shapes.get(key),profile.cardId].sort(),['48068379','85243785']);
      shapes.set(key,profile.cardId);
      if(profile.tokenAnatomy==='aircraft') {
        for(const side of [-1,1]) assert.ok(model.userData.partNames.includes(`wing-${side}-token-flight-leading-edge`));
      }
    } finally {disposeTokenAtlasModel(model);}
  }
  assert.equal(shapes.size,96);
});
