import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { forecast,cityWeather,weatherKey,sheltered,cityRain } from '../src/ui/StarRain.js';

test('météo · tournoi, souvenir rejoué et réglages par appareil',()=>{
  const keys=['clear','clear','clear','rain','after','clear','clear'];
  keys.forEach((value,i)=>{
    const state=Object.freeze({fragments:Array(i).fill(0)});
    assert.equal(forecast('story',state),value);
    assert.equal(forecast('story',{fragments:i}),value);
    for(const choice of ['after','rain','clear'])assert.equal(forecast(choice,state),choice);
  });
  assert.equal(forecast('story',{champion:true,fragments:[1,2,3]}),'clear');
  for(const key of [null,'constructor','__proto__','storm','',...new Set(keys)]){
    const win={localStorage:{getItem:k=>k===weatherKey?key:'unknown'}};
    assert.equal(cityWeather(win),keys.includes(key)?key:'story');
  }
  assert.equal(cityWeather(null),'story');
});

test('météo · les toits protègent le Club, les galeries et les salles de Duel',()=>{
  for(const [x,z] of [[0,33],[0,20],[-11,45],[-19.7,30],[48.5,29.3],[27,0],[-24,0],[0,-24],[120,21],[-120,23],[-99,0]]){
    assert.ok(sheltered({x,z}));
    assert.ok(!sheltered({x,z,y:15}));
  }
  for(const [x,z] of [[60,30],[0,10],[-33,31],[0,50.2],[132,13.2],[54,-49],[-3,-88]]){
    assert.equal(sheltered({x,z}),false);
  }
});

test('météo · une passe de pluie, géométrie fixe, réduction progressive',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene();
    const {drops,draw}=cityRain(scene,eco);
    const seed=drops.geometry.attributes.seed;
    assert.equal(scene.children.length,1);
    assert.equal(drops.visible,false);
    draw(true,.8,.42,0);
    assert.equal(drops.visible,true);
    assert.equal(drops.geometry.instanceCount,eco?940:3140);
    assert.equal(seed.count,drops.geometry.instanceCount);
    assert.ok([...seed.array].every(n=>n>=0&&n<=1));
    draw(true,.8,.42,3);
    assert.ok(drops.geometry.instanceCount<seed.count);
    assert.equal(drops.material.uniforms.seconds.value,.8);
    assert.equal(drops.material.uniforms.night.value,.42);
    assert.equal(drops.geometry.attributes.seed,seed);
    draw(false,1,.6,1);
    assert.equal(drops.visible,false);
  }
});
