import test from 'node:test';
import assert from 'node:assert/strict';
import { streetControls,watchInvitation,invitationLabel,pinLayout } from '../src/ui/StarStreetControls.js';
import { freshCircuit,venues,encodeCircuit } from '../src/content/StarCircuit.js';
import { meetings } from '../src/content/StarMeetings.js';
import { wonCircuit } from '../scripts/audit-star-meetings.mjs';

test('a contact never covers the header, joystick, radar or the speaker it points to',()=>{
  let side=0;
  for(const [width,height] of [[320,620],[390,820],[568,320],[742,390],[860,522],[1280,790]]){
    const small=width<=680||height<=500;
    const w=small?146:184,h=small?43:48;
    let visible=0;
    for(let x=0;x<width;x+=11)for(let y=0;y<height;y+=9){
      const pin=pinLayout({width,height,x,y});
      if(!pin)continue;
      visible++;
      assert.ok(pin.left>=6&&pin.left+w<=width-6);
      if(pin.side==='top')assert.ok(pin.top+h<y);
      else {
        assert.ok(pin.side==='left'?pin.left+w<x:pin.left>x);
        side++;
      }
      assert.ok(pin.top>=(small?57:82));
      assert.ok(pin.top+h<height-90);
    }
    assert.ok(visible>50);
  }
  assert.ok(side>50);
  assert.equal(pinLayout({width:568,height:320,x:294,y:148}).side,'left');
  assert.equal(pinLayout({width:390,height:820,x:184,y:380}).side,'top');
});

test('street invitations follow progression, range and the actual available action',()=>{
  const state=freshCircuit(),saved=encodeCircuit(state);
  assert.equal(invitationLabel(state,venues[0],false).action,'Rejoindre');
  assert.equal(invitationLabel(state,venues[0],true).action,'Préparer le Duel');
  for(const v of venues.slice(6))assert.equal(invitationLabel(state,v,true).tone,'locked');
  assert.deepEqual(encodeCircuit(state),saved);
  const won=wonCircuit();
  for(const v of venues)assert.equal(invitationLabel(won,v,true).action,'Revanche');
  for(const v of meetings(won,'night')){
    assert.equal(invitationLabel(won,v,true).action,'Jouer une attaque');
    (won.sparring??=[]).push(v.index);
    assert.equal(invitationLabel(won,v,true).action,'Rejouer l’attaque');
  }
  assert.match(streetControls('<button>Vue</button>'),/aria-label="Plan".*aria-label="Carnet".*Vue.*aria-label="Quitter"/s);
});

test('moving an invitation or hiding the plate does not leave a stale keyboard action',()=>{
  const title={},label={};
  const button={style:{},hidden:true,dataset:{},querySelector:k=>k==='span'?title:label};
  const control=watchInvitation({querySelector:()=>button},freshCircuit());
  const point={width:568,height:320,post:venues[0],x:294,y:148,gap:3.15};
  control.update(point);
  assert.equal(button.hidden,false);
  assert.equal(button.dataset.side,'left');
  assert.equal(label.textContent,'Rejoindre');
  control.update({...point,gap:3.14,x:200});
  assert.equal(button.dataset.side,'right');
  assert.equal(label.textContent,'Préparer le Duel');
  control.update({...point,gap:1,post:venues[6]});
  assert.equal(button.dataset.tone,'locked');
  assert.equal(control.current,venues[6]);
  control.update({...point,y:5});
  assert.ok(button.hidden);
  assert.equal(control.current,null);
  control.update(point);
  control.hide();
  assert.equal(control.current,null);
});
