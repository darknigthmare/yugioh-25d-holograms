import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { duelSites,allLoadouts,playableDecks,playableMission } from '../src/content/StarCircuit.js';
import { posts } from '../src/content/BeaconStory.js';
import { encounterCards,encounterCaption,encounterPose,encounterLens,encounterStage } from '../src/ui/CampaignEncounter.js';

const matches=[...posts.map(p=>p.id),...duelSites.flatMap(p=>allLoadouts.map(([deck])=>'city-'+p.index+'-'+deck))];

test('the 120 campaign presentations only project cards that belong to the announced Deck',()=>{
  assert.equal(matches.length,120);
  assert.equal(encounterCards('invalid'),undefined);
  for(const id of matches){
    const cards=encounterCards(id),lists=playableDecks(id),mission=playableMission(id),caption=encounterCaption(id);
    assert.equal(cards.title,mission.opponentName);
    assert.ok(caption.includes(cards.title));
    assert.equal(cards.first,mission.firstPlayerId);
    assert.ok(caption.includes(cards.first==='player'?'Vous commencez.':'Votre adversaire commence.'));
    for(const side of ['opponent','player']){
      const {id:code,name,src}=cards[side];
      assert.ok([...lists[side].extraDeck||[],...lists[side].mainDeck].some(c=>c.id===code&&c.name===name),id);
      assert.ok(caption.includes(name));
      assert.match(src,/^\/cards\/small\/\d+\.jpg$/);
      assert.equal(readFileSync('public'+src).readUInt16BE(),0xffd8);
    }
    assert.ok(caption.indexOf(cards.opponent.name)<=caption.lastIndexOf(cards.player.name));
    assert.deepEqual(encounterCards(id),cards);
  }
});

test('both projections fit the lens at all 30 sites and remain on the same side as their duelist',()=>{
  const all=[...duelSites,...posts];
  assert.equal(all.length,30);
  for(const aspect of [320/900,390/844,1,1.3,1.6,2.1])for(const site of all){
    const island=posts.includes(site);
    const cam=new T.PerspectiveCamera(encounterLens(aspect),aspect,.08,355);
    for(const t of [1.96,2.8,3.31]){
      const {eye,aim,point}=encounterPose(site,t,aspect,island);
      cam.position.copy(eye);
      cam.lookAt(aim);
      cam.updateMatrixWorld();
      assert.ok(eye.distanceTo(aim)<5.3);
      for(const side of [-1,1]){
        const feet=point(0,.1,side*1.56).project(cam);
        assert.ok(feet.x*side>0&&feet.y>-.74);
        const card=point(0,2.8+(island?.162:.112)+.051,side*1.46);
        const m=new T.Matrix4().lookAt(eye,card,new T.Vector3(0,1,0));
        for(const x of [-.407,.407])for(const y of [-.584,.584]){
          const v=new T.Vector3(x,y,.007).applyMatrix4(m).add(card).project(cam);
          assert.ok(v.x*side>0&&v.x*side<.99&&v.y<1&&v.y>-.5,JSON.stringify({site:site.id,aspect,t,v}));
        }
      }
    }
  }
});

test('leaving the scene and late image loads cannot put a previous projection back on stage',()=>{
  const orig=globalThis.Image;
  const images=[];
  globalThis.Image=class{constructor(){images.push(this);}};
  try{
    const scene=new T.Scene(),stage=encounterStage(scene);
    const roles=[0,1].map(()=>({root:new T.Group(),update(){}}));
    const draw=(site,id)=>stage.draw(site,id,2.4,1.5,...roles,new T.Vector3(),new T.Vector3());
    draw(duelSites[0],matches[12]);
    draw(duelSites[1],matches[19]);
    assert.equal(images.length,4);
    images[0].onload();
    images[1].onload();
    const maps=[];
    scene.traverse(o=>{if(o.material?.map)maps.push(o.material.map);});
    assert.equal(maps.length,2);
    assert.deepEqual(maps.map(m=>m.image),[null,null]);
    images[2].onload();
    draw(duelSites[1],matches[19]);
    assert.equal(images.length,4);
    assert.equal(maps[0].image,images[2]);
    draw(false,null);
    assert.equal(scene.children[0].visible,false);
    stage.dispose();
    images[3].onload();
    assert.equal(maps[1].image,null);
  }finally{if(orig)globalThis.Image=orig;else delete globalThis.Image;}
});
