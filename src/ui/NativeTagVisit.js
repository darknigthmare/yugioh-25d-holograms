import {escapeHtml} from '../security.js';
import {openNativeTagSession,readTagSave,TAG_STORAGE_KEY,tagDecks,tagSeatName} from '../core/native/NativeTagSession.js';
import {nativeBoardReference} from './NativeDuelBoardInteractionModel.js';
import {getCardCroppedImageUrl,getCardImageUrl} from '../cards.js';
import {readLifeDisplay,lifeDisplayFit} from './DuelLifeDisplay.js';

const esc=escapeHtml;
export function nativeTagVisit({show,walk,button:makeButton,layer,window:host=globalThis.window}){
  let session=null,token=0,claimed=null,selected=[],busy=false,note='',savedRaw;
  const decisionControl=id=>/^tag-(action-|choice-|select-|confirm$|cancel$)/.test(id);
  const button=(id,label,style='')=>makeButton(decisionControl(id)&&session?id+':'+token+':'+session.serial:id,label,style);
  const load=()=>{try{return host.localStorage.getItem(TAG_STORAGE_KEY);}catch{return null;}};
  const save=()=>{try{
    if(host.localStorage.getItem(TAG_STORAGE_KEY)!==savedRaw){note='Une autre partie a été enregistrée. Exportez celle-ci avant de recharger.';return false;}
    const raw=session.export();host.localStorage.setItem(TAG_STORAGE_KEY,raw);savedRaw=raw;return true;
  }catch{note='Stockage indisponible. Exportez votre partie pour la conserver.';return false;}};
  const navigation=()=>'<nav>'+button('tag-close','Retour à la ville')+(session?button('tag-save','Exporter la partie'):'')+'</nav>';
  function panel(html,focus=null){
    const previous=layer.querySelector('.tag-panel'),privateSeat=session&&claimed===session.seat&&session.winner===null?claimed:null;
    const keep=privateSeat!==null&&previous?.dataset.tagPrivateSeat===String(privateSeat)&&previous.dataset.tagGeneration===String(token);
    let continuity;
    if(keep){
      const active=layer.ownerDocument.activeElement,inside=layer.contains(active),card=inside?active.closest('.tag-card'):null,details=[...layer.querySelectorAll('details')];
      continuity={top:layer.scrollTop,left:layer.scrollLeft,open:details.map(d=>d.open),samePrompt:previous.dataset.tagSerial===String(session.serial),
        id:inside?active.dataset.city:null,name:inside?active.getAttribute('name'):null,choice:inside&&!!active.closest('.tag-choice'),
        detail:inside?details.indexOf(active.closest('details')):-1,
        card:card?['team','location','sequence'].map(key=>card.dataset['native'+key[0].toUpperCase()+key.slice(1)]):null};
    }
    const data=session?' data-tag-turn="'+session.turn+'" data-tag-seat="'+session.seat+'" data-tag-serial="'+session.serial+'" data-tag-generation="'+token+'"'+(privateSeat!==null?' data-tag-private-seat="'+privateSeat+'"':'')+' data-tag-kind="'+(session.runtime.constants.OcgMessageType[session.prompt?.type]??'END')+'"':'';
    show('tag','<section class="tag-panel" data-duel-display="'+readLifeDisplay(host)+'"'+data+'>'+html+(note?'<p role="status">'+esc(note)+'</p>':'')+navigation()+'</section>',focus);
    if(continuity){
      const details=[...layer.querySelectorAll('details')];
      details.forEach((d,i)=>{d.open=continuity.open[i]||!!d.querySelector('[data-city^="tag-choice-"],[data-city^="tag-select-"]');});
      let scope=continuity.choice?layer.querySelector('.tag-choice'):layer;
      if(continuity.card){
        const [team,location,sequence]=continuity.card;
        scope=[...layer.querySelectorAll('.tag-card')].find(c=>c.dataset.nativeTeam===team&&c.dataset.nativeLocation===location&&c.dataset.nativeSequence===sequence);
      }
      const exact=continuity.samePrompt&&scope?[...scope.querySelectorAll('[data-city]')].find(b=>b.dataset.city===continuity.id):null;
      const named=continuity.samePrompt&&continuity.name?[...layer.querySelectorAll('[name]')].find(el=>el.getAttribute('name')===continuity.name):null;
      const target=exact||named||(continuity.card||continuity.choice?scope:null)||(continuity.detail>=0?details[continuity.detail]?.querySelector('summary'):null);
      if(target){if(!target.matches('button,input,select,textarea,summary,[tabindex]'))target.tabIndex=-1;target.focus({preventScroll:true});}
      layer.scrollTop=continuity.top;layer.scrollLeft=continuity.left;
    }
  }
  function enter(){
    dispose();note='';
    panel('<small>Quatre participants · même appareil</small><h2>Tag · Terrain partagé</h2>'+
      '<p>Deux équipes, quatre Decks, 16 000 LP par équipe. Le moteur gère les rotations et les actions. Passez l’appareil au duelliste indiqué.</p>'+
      '<p>Variante EDOPro sur deux Terrains partagés. Le Tag officiel actuel utilise quatre Terrains individuels et d’autres fenêtres de réponse.</p>'+
      '<div class="tag-seats">'+Array.from({length:4},(_,i)=>'<label>'+tagSeatName(i)+'<select name="tag-deck-'+i+'">'+tagDecks.map(([id,name],n)=>'<option value="'+id+'"'+(n===i?' selected':'')+'>'+name+'</option>').join('')+'</select></label>').join('')+'</div>'+
      '<nav>'+button('tag-start','Commencer à quatre','primary')+(load()!=null?button('tag-resume','Reprendre la partie'):'')+button('tag-import','Importer une partie')+'</nav>');
  }
  function unavailable(message){
    note=message;
    panel('<h2>Partie indisponible</h2><nav>'+button('tag-lobby','Retour à la préparation')+button('tag-import','Importer')+'</nav>');
  }
  async function start(record=null){
    const ids=Array.from({length:4},(_,i)=>layer.querySelector('[name="tag-deck-'+i+'"]')?.value??tagDecks[i][0]);
    savedRaw=load();
    const id=++token;session?.close();session=null;claimed=null;selected=[];busy=true;note='';
    panel('<h2>Préparation du Tag</h2><p role="status">Chargement des quatre Decks dans le moteur…</p>');
    let attempt;
    try{
      attempt=await openNativeTagSession(ids,{record});
      if(id!==token){attempt.close();return;}
      session=attempt;busy=false;save();render();
    }catch(error){attempt?.close();if(id!==token)return;busy=false;unavailable(error.message+' Le fichier précédent est conservé.');}
  }
  const card=(c,team,location=c?.location,sequence=c?.sequence,otherRefs=[])=>{
    const frame=c?' data-code="'+c.code+'"':'';
    const label=c?c.name:'Zone libre';
    const monster=c&&(c.type&1)!==0;
    const cropped=c?.code?getCardCroppedImageUrl(c.code):null;
    const art=c?.art||(cropped&&cropped!=='/custom-card-back.png'?cropped:c?.code?getCardImageUrl(c.code):null);
    const actions=c?session.commands.filter(a=>a.ref?.controller===team&&a.ref.location===c.location&&a.ref.sequence===c.sequence):[];
    const req=session.translated?.request;
    const refs=[{controller:team,location,sequence},...otherRefs].map(ref=>nativeBoardReference(ref,{choosingPlayer:claimed>>1,side:'player',sideForPlayer:t=>t===(claimed>>1)?'player':'opponent'})).filter(Boolean);
    const spatial=(req?.choices??req?.candidates??[]).flatMap((a,i)=>{
      const b=a.boardRef;
      if(!b||b.material||![2,4,8].includes(location)||!refs.some(ref=>b.side===ref.side&&b.zoneType===ref.zoneType&&b.zoneIndex===ref.zoneIndex))return [];
      return [button(req.choices?'tag-choice-'+i:'tag-select-'+a.uid,(selected.includes(a.uid)?'✓ ':'')+a.label)];
    });
    return '<div class="tag-card'+(c?.faceDown?' facedown':'')+'" data-native-team="'+team+'" data-native-location="'+location+'" data-native-sequence="'+sequence+'"'+frame+'>'+(art?'<img src="'+esc(art)+'" alt="" loading="lazy">':'')+'<span>'+esc(label)+'</span>'+
      (monster&&c.attack!=null?'<small>'+c.attack+' / '+((c.type&0x4000000)!==0?'—':c.defense??'—')+(c.overlay?' · '+c.overlay+' Mat.':'')+'</small>':'')+
      actions.map(a=>button('tag-action-'+a.key,a.label)).join('')+spatial.join('')+'</div>';
  };
  function field(frame,team){
    const own=team===(claimed>>1),cards=frame.cards.filter(c=>c.team===team);
    const indices=own?[0,1,2,3,4]:[4,3,2,1,0];
    const row=location=>'<div class="tag-zones" data-tag-location="'+location+'" data-tag-team="'+team+'">'+indices.map(i=>card(cards.find(c=>c.location===location&&c.sequence===i),team,location,i)).join('')+'</div>';
    const monsters=row(4),spells=row(8)+'<details class="tag-field-spell" open><summary>Magie de Terrain</summary>'+card(cards.find(c=>c.location===8&&c.sequence===5),team,8,5)+'</details>';
    const t=frame.teams[team];
    const lp='<span class="lp-display-wrapper" aria-label="'+esc(t.lp)+' points de vie"><strong class="lp-value" style="--lp-fit:'+lifeDisplayFit(t.lp)+'">'+esc(t.lp)+'</strong></span>';
    return '<section class="tag-field"><h3><span>Équipe '+(team+1)+' <small>Deck '+t.deck+' · Main '+t.hand+'</small></span>'+lp+'</h3>'+(own?monsters+spells:spells+monsters)+
      (own?'<h4>Votre main</h4><div class="tag-hand">'+cards.filter(c=>c.location===2).map(c=>card(c,team)).join('')+'</div>':'')+
      '<details><summary>'+(own?'Votre Extra Deck et piles publiques':'Piles publiques adverses')+'</summary><div class="tag-hand">'+cards.filter(c=>[16,32,64].includes(c.location)).map(c=>card(c,team)).join('')+'</div></details></section>';
  }
  function sharedZones(frame,own){
    const foe=1-own;
    return '<section class="tag-shared"><h3>Zones Monstre Extra partagées</h3><div class="tag-shared-zones">'+[0,1].map(i=>{
      const sequence=5+i,opposite=6-i,c=frame.cards.find(c=>c.location===4&&(c.team===own&&c.sequence===sequence||c.team===foe&&c.sequence===opposite));
      return '<div data-tag-shared="'+i+'">'+(c?card(c,c.team,4,c.sequence):card(null,own,4,sequence,[{controller:foe,location:4,sequence:opposite}]))+'</div>';
    }).join('')+'</div></section>';
  }
  function render(){
    if(!session)return;
    const authorized=claimed===session.seat;
    const frame=session.snapshot(authorized?claimed:null);
    if(frame.winner!==null){
      panel('<h2>'+(frame.winner==='draw'?'Égalité':'Victoire · Équipe '+(frame.winner+1))+'</h2><p>Résultat confirmé par le moteur. '+frame.turn+' tours, '+frame.responses+' choix humains. '+(frame.automaticPasses??0)+' fenêtres sans choix passées automatiquement.</p><nav>'+button('tag-lobby','Nouvelle partie')+'</nav>');return;
    }
    if(!authorized){
      panel('<small>Relais confidentiel</small><h2>'+tagSeatName(frame.seat)+'</h2><p>Passez l’appareil à ce participant. Les mains sont masquées.</p><nav>'+button('tag-claim','Je suis '+tagSeatName(frame.seat),'primary')+'</nav>');return;
    }
    const own=claimed>>1;
    const req=frame.request;
    const phase=String(frame.phase??'').replaceAll('_',' ');
    panel('<header><div><small>Tour '+frame.turn+' · '+esc(phase)+'</small><h2>'+tagSeatName(claimed)+'</h2></div>'+button('tag-hide','Masquer les cartes')+'</header>'+
      '<div class="tag-board">'+field(frame,1-own)+sharedZones(frame,own)+field(frame,own)+'</div><section class="tag-choice" aria-live="polite">'+
      (req?'<h3>'+esc(req.title)+'</h3><p>'+esc(req.description)+'</p>'+renderRequest(req):'<nav>'+frame.commands.filter(a=>!a.ref).map(a=>button('tag-action-'+a.key,a.label,'primary')).join('')+'</nav>')+'</section>'+
      '<details><summary>Journal public · '+frame.swaps+' changements d’équipier</summary><p>'+frame.responses+' choix humains · '+(frame.automaticPasses??0)+' fenêtres sans choix passées automatiquement.</p><ol>'+frame.events.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ol></details>'+
      '<p class="tag-hint">Les fichiers exportés contiennent les quatre Decks et la relecture complète. Réservez-les aux participants.</p>',{serial:session.serial});
  }
  function renderRequest(req){
    const choice=req.choices;
    if(choice)return '<div class="tag-options">'+choice.map((c,i)=>button('tag-choice-'+i,c.label)).join('')+'</div>';
    if(req.sequence==='counters')return '<p>Choisissez le nombre à retirer de chaque carte.</p>'+req.counter.sources.map((s,i)=>'<label>'+esc(s.label)+'<input type="number" name="tag-counter-'+i+'" min="0" max="'+s.count+'" value="0"></label>').join('')+button('tag-confirm','Confirmer les compteurs');
    const candidates=req.candidates??[];
    const order=req.sequence==='order';
    const text=order?'Sélectionnez les cartes dans l’ordre souhaité.':req.selectionSummary?.(selected)??'Choisissez les cartes ou zones demandées.';
    return '<p>'+esc(text)+'</p><div class="tag-options">'+candidates.map(c=>button('tag-select-'+c.uid,(selected.includes(c.uid)?'✓ '+(order?(selected.indexOf(c.uid)+1)+' · ':''):'')+c.label)).join('')+'</div><nav>'+button('tag-confirm',req.confirmLabel??'Confirmer','primary')+(!req.required||order?button('tag-cancel',order?'Conserver l’ordre':'Annuler'):'')+'</nav>';
  }
  function after(ok){
    if(!ok){note='Ce choix n’est plus disponible ou la sélection est incomplète.';render();return;}
    note='';selected=[];save();if(claimed!==session.seat)claimed=null;render();
  }
  function download(){
    if(!session)return;
    const a=layer.ownerDocument.createElement('a'),url=URL.createObjectURL(new Blob([session.export()],{type:'application/json'}));
    a.href=url;a.download='yugioh-tag-partie.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function importFile(){
    const generation=token;
    const input=layer.ownerDocument.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;layer.append(input);
    input.addEventListener('change',async()=>{const file=input.files?.[0];input.remove();if(!file)return;
      try{if(file.size>2_000_000)throw new Error('Fichier trop volumineux.');const text=await file.text();if(generation===token)await start(readTagSave(text));}
      catch(error){note=error.message;if(session)render();else panel('<h2>Import refusé</h2><nav>'+button('tag-lobby','Retour à la préparation')+'</nav>');}
    },{once:true});input.click();
  }
  function command(id,view){
    if(id==='tag'){enter();return true;}
    if(view!=='tag'||!id.startsWith('tag-'))return false;
    const [base,generation,stamp]=id.split(':');
    if(decisionControl(base)&&(Number(generation)!==token||Number(stamp)!==session?.serial))return true;
    id=base;
    try{
      if(id==='tag-close'){dispose();walk();}
      else if(id==='tag-lobby')enter();
      else if(id==='tag-import')importFile();
      else if(id==='tag-start')void start();
      else if(id==='tag-resume'){
        const value=load();
        if(value==null)unavailable('La sauvegarde locale n’est plus accessible. Vous pouvez importer une copie.');
        else{
          try{void start(readTagSave(value));}
          catch{unavailable('La sauvegarde locale est illisible ou incompatible. Elle a été conservée sans modification.');}
        }
      }
      else if(id==='tag-save')download();
      else if(!busy&&session){
        if(id==='tag-claim'){claimed=session.seat;selected=[];render();}
        else if(id==='tag-hide'){claimed=null;render();}
        else if(claimed===session.seat){
          const serial=Number(stamp);
          if(id.startsWith('tag-action-'))after(session.play(id.slice(11),serial));
          else if(id.startsWith('tag-choice-'))after(session.choose(session.translated.request.choices[Number(id.slice(11))]?.value,serial));
          else if(id.startsWith('tag-select-')){const key=id.slice(11);if(selected.includes(key))selected=selected.filter(x=>x!==key);else selected.push(key);render();}
          else if(id==='tag-cancel')after(session.choose(null,serial));
          else if(id==='tag-confirm'){
            const req=session.translated.request;
            let value=selected;
            if(req.sequence==='counters')value=req.counter.sources.map((_,i)=>Number(layer.querySelector('[name="tag-counter-'+i+'"]')?.value));
            if(req.sequence==='order'){value=[];selected.forEach((key,rank)=>{value[Number(key)]=rank;});}
            after(session.choose(value,serial));
          }
        }
      }
    }catch(error){note=error.message;render();}
    return true;
  }
  function dispose(){token++;session?.close();session=null;claimed=null;selected=[];busy=false;}
  return {enter,command,dispose,get session(){return session;}};
}
