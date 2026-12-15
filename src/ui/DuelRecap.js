import { PublicChain } from './BoardDuelEvents.js';

const sides = ['player','opponent'];
const actor = side => side === 'player' ? 'Vous' : 'Adversaire';
const value = n => n.toLocaleString('fr-FR');
const filters = { all:'Tout', battle:'Combats', chain:'Chaînes', result:'LP et lancers', zone:'Zones' };
const decisionLabels = {
  SELECT_CHAIN:'Répondez à la Chaîne', SELECT_CARD:'Choisissez les cartes', SELECT_SUM:'Choisissez les Matériels',
  SELECT_TRIBUTE:'Choisissez les Sacrifices', SELECT_UNSELECT_CARD:'Ajustez la sélection',
  SELECT_PLACE:'Choisissez la zone', SELECT_DISFIELD:'Choisissez les zones', SELECT_COUNTER:'Répartissez les compteurs',
  SELECT_POSITION:'Choisissez la position', SELECT_EFFECTYN:'Activer cet effet ?', SELECT_YESNO:'Confirmez votre choix',
  SELECT_OPTION:'Choisissez une option', SORT_CARD:'Ordonnez les cartes', SORT_CHAIN:'Ordonnez les effets',
  ANNOUNCE_CARD:'Annoncez une carte', ANNOUNCE_NUMBER:'Annoncez un nombre', ANNOUNCE_ATTRIB:'Choisissez un Attribut',
  ANNOUNCE_RACE:'Choisissez un Type', 'native-pile-actions':'Choisissez une action'
};

// Consult only the current human's offered commands. No inference from the
// number of cards in hand, an opponent prompt or the printed card text.
export function duelGuidance(state, actions = {}) {
  const phase = { draw:'Pioche', standby:'Attente', main1:'Main 1', main2:'Main 2', battle:'Combat', end:'Fin' };
  if (state.engine !== 'ocgcore-wasm' || !state.turnCount || !sides.includes(state.currentTurn)
    || !Object.hasOwn(phase,state.currentPhase) || state.nativeError || state._duelEnded || state.winner) return null;
  const own = state.currentTurn === 'player';
  const label = (own ? 'Votre tour' : 'Adversaire')+' · '+phase[state.currentPhase];
  const guide = (brief, detail) => ({ label, brief, detail });
  if (state.isResolvingAction || !own) return state.isResolvingEffect
    ? guide('Résolution', 'La Chaîne se résout du dernier Maillon au premier.')
    : guide('En cours', 'Attendez la prochaine action ou une demande de réponse.');
  if (actions.attackCardUids?.length) {
    const n = actions.attackCardUids.length;
    return guide(n+' attaquant'+(n>1?'s':''), 'Choisissez un attaquant sur le Terrain, puis une cible proposée.');
  }
  if (actions.nativeActions?.length) return guide('Jouez une carte',
    'Sélectionnez une carte en main, sur le Terrain ou dans une pile éclairée pour voir ses actions.');
  if (actions.canBattlePhase) return guide('Combat disponible','Choisissez BP pour entrer en Battle Phase.');
  if (actions.canMainPhase2) return guide('Main 2 disponible','Choisissez M2 pour passer à la Main Phase 2.');
  if (actions.canEndPhase) return guide('Fin de tour','Choisissez EP pour demander la fin de votre tour.');
  return guide('En cours','Attendez le prochain choix.');
}

function slot(zone,index) {
  if (!['main','extra'].includes(zone) || !Number.isInteger(index) || index<0 || index >= (zone==='main'?5:2)) return '';
  return (zone==='main'?'Monstre ':'Extra ')+(index+1);
}

function battlePath(event,direct) {
  const source = slot(event.atkZoneType,event.atkZoneIndex);
  const destination = direct ? 'Attaque directe' : slot(event.defZoneType,event.defZoneIndex);
  if (!source || !destination || !sides.includes(event.attackerSide) || !sides.includes(event.target)
    || event.attackerSide === event.target) return null;
  return { source, destination, side:event.attackerSide, direct,
    label:actor(event.attackerSide)+' · '+source+' → '+destination };
}

const publicId = id => typeof id === 'string' && /^native-public-attack-[1-9]\d{0,9}$/.test(id);
const formatStat = n => Number.isInteger(n) && n>=0 && n<=0x7fffffff ? value(n) : null;

// The calculation may refer to a different defender from the declaration.
// Never use a card, model, hand, current field occupant or guessed damage.
export class DuelTimeline {
  constructor() { this.reset(); }
  reset() {
    this.rows = [];
    this.chain = new PublicChain();
    this.chainRow = null;
    this.attack = null;
    this.calculation = null;
    this.turn = 0;
  }
  add(kind,title,lines,tone=kind) {
    const row = { kind,title,lines,tone,turn:this.turn };
    this.rows.unshift(row);
    if (this.rows.length > 64) this.rows.pop();
    return row;
  }
  receive(event) {
    if (!event || event.private || event.hidden || event.faceDown || event.isHidden || event.isSetFaceDown
      || event.type === 'inspect') return null;
    if (['chain-pop','chain-negated','chain-resolve','chain-end'].includes(event.type)) {
      if (event.type === 'chain-negated' && (!event.negated || event.stage!=='negated'
        || !['effect','activation'].includes(event.negation))) return null;
      if (!this.chain.receive(event)) return null;
      const rows = this.chain.rows();
      const negated = rows.filter(row => ['activation','effect'].includes(row.status));
      const title = this.chain.finished ? 'Chaîne terminée' : 'Chaîne en cours';
      const lines = rows.map(row=>'M'+row.n+' · '+(row.source ? actor(row.source.side)+' · ' : '')
        +row.name+' · '+(this.chain.finished && !row.complete && row.status==='pending' ? 'Fin de Chaîne' : row.state));
      if (event.type === 'chain-pop' && event.linkNumber === 1) this.chainRow = this.add('chain',title,lines);
      if (!this.chainRow) return null;
      this.chainRow.title = title+(negated.length ? ' · '+negated.map(row=>'M'+row.n+' '+row.state.toLowerCase()).join(', ') : '');
      this.chainRow.lines = lines;
      this.chainRow.tone = negated.length ? 'cancel' : 'chain';
      return this.chainRow;
    }
    if (event.type === 'native-victory' || event.type === 'damage-step' && event.stage==='end'
      || event.type === 'native-phase' && event.nativePhaseConfirmed && event.phase!=='battle') {
      this.calculation = this.attack = null;
      return null;
    }
    if (event.type === 'battle-stats' && this.calculation) {
      const { path,row,received } = this.calculation;
      const attacker = event.participant==='attacker';
      if (!attacker && (event.participant!=='defender' || path.direct) || received.has(event.participant)) return null;
      if (!sides.includes(event.target) || (event.target===path.side)!==attacker
        || slot(event.zoneType,event.zoneIndex)!==(attacker?path.source:path.destination)) return null;
      const defense = event.position==='defense';
      if (!defense && event.position!=='attack') return null;
      const n = formatStat(defense ? event.nativeStats?.defense : event.nativeStats?.attack);
      if (n===null) return null;
      received.add(event.participant);
      row.lines.push(actor(event.target)+' · '+(defense?'DEF ':'ATK ')+n);
      return row;
    }
    const id = event.nativeAttackId;
    if (!publicId(id)) return null;
    if (['attack-monster','attack-direct'].includes(event.type)) {
      const path = battlePath(event,event.type==='attack-direct');
      if (!path) return null;
      const again = event.nativeReplayConfirmed===true;
      if (again && (id!==this.attack?.id || this.attack.path.source!==path.source
        || this.attack.path.side!==path.side || !Number.isSafeInteger(event.replayCount)
        || event.replayCount<=this.attack.count)) return null;
      if (!again && id===this.attack?.id) return null;
      this.calculation = null;
      const row = again ? this.attack.row : this.add('battle','Attaque déclarée',[path.label]);
      if (again) { row.title='Attaque rejouée'; row.lines.push('Replay · '+path.label); }
      this.attack = { id,row,path,count:again?event.replayCount:0 };
      return row;
    }
    if (id!==this.attack?.id) return null;
    const { row,path } = this.attack;
    if (event.type==='attack-replay' && event.nativeReplayConfirmed===true && event.stage==='offered') {
      row.title='Replay proposé';
    } else if (event.type==='attack-stopped' && event.reason==='native-control-returned') {
      row.title=event.nativeReplayOffered ? 'Replay refusé' : 'Attaque interrompue';
      row.lines.push('Pas de calcul des dommages.');
      row.tone='cancel';
      this.attack=null;
    } else if (event.type==='attack-negated' && event.nativeAttackNegated===true) {
      row.title='Attaque annulée';
      row.tone='cancel';
      this.attack=null;
    } else if (event.type==='attack-impact' && event.nativeBattleConfirmed===true && typeof event.direct==='boolean') {
      const final = battlePath(event,event.direct);
      if (!final || path.source!==final.source || path.side!==final.side) return null;
      row.title='Calcul des dommages';
      if (path.label!==final.label) row.lines.push('Cible finale · '+final.label);
      this.calculation={ path:final, row, received:new Set() };
      this.attack=null;
    } else return null;
    return row;
  }
}

export class DuelRecap {
  constructor(doc) {
    const make = this.make = (tag,cls,text) => {
      const element=doc.createElement(tag);
      if (cls) element.className=cls;
      if (text) element.textContent=text;
      return element;
    };
    this.timeline = new DuelTimeline();
    this.trigger = make('button','duel-recap-button');
    this.trigger.type='button';
    this.trigger.id='btn-duel-recap';
    this.trigger.setAttribute('aria-haspopup','dialog');
    this.trigger.setAttribute('aria-controls','duel-recap');
    this.label = make('span','duel-recap-label');
    this.brief = make('strong');
    this.trigger.append(this.label,this.brief,make('span','duel-recap-icon','☰'));
    doc.getElementById('turn-status').before(this.trigger);
    this.dialog = make('dialog','duel-recap');
    if (typeof this.dialog.showModal!=='function') {
      this.trigger.hidden=true;
      return;
    }
    this.dialog.id='duel-recap';
    this.dialog.setAttribute('aria-labelledby','duel-recap-heading');
    this.dialog.setAttribute('aria-modal','true');
    this.dialog.setAttribute('role','dialog');
    const heading=make('h2',null,'Journal du duel');
    heading.id='duel-recap-heading';
    const close=make('button','duel-recap-close','Fermer');
    close.type='button';
    close.autofocus=true;
    const head=make('header');
    head.append(heading,close);
    this.context=make('div','duel-recap-context');
    this.context.setAttribute('role','status');
    this.tabs=make('div','duel-recap-tabs');
    this.tabs.setAttribute('role','group');
    this.tabs.setAttribute('aria-label','Filtrer le journal');
    for (const [key,name] of Object.entries(filters)) {
      const button=make('button',null,name);
      button.type='button';
      button.dataset.filter=key;
      button.addEventListener('click',()=>{this.filter=key;this.render();this.list.scrollTop=0;});
      this.tabs.append(button);
    }
    this.list=make('ol','duel-recap-list');
    this.list.tabIndex=0;
    this.list.setAttribute('aria-label','64 dernières entrées, les plus récentes en premier');
    this.dialog.append(head,this.context,this.tabs,this.list);
    doc.body.append(this.dialog);
    this.trigger.addEventListener('click',event=>{
      event.stopPropagation();
      if (!this.guide || this.dialog.open) return;
      this.render();
      this.dialog.showModal();
      this.list.scrollTop=0;
    });
    this.dialog.addEventListener('click',event=>event.stopPropagation());
    close.addEventListener('click',()=>this.close());
    this.ready=true;
    this.reset();
  }
  reset() {
    this.close();
    this.timeline.reset();
    this.guide=null;
    this.choice=null;
    this.filter='all';
    this.trigger.hidden=true;
    this.list?.replaceChildren();
    this.context?.replaceChildren();
  }
  close() { if (this.dialog.open) this.dialog.close(); }
  update(state,actions,turn) {
    if (!this.ready) return;
    this.timeline.turn=turn;
    this.guide=duelGuidance(state,actions);
    if (!this.guide) this.close();
    this.trigger.hidden=!this.guide;
    this.refresh();
  }
  decision(kind) {
    this.choice=kind==null ? null : Object.hasOwn(decisionLabels,kind) ? decisionLabels[kind] : 'Choix en cours';
    this.refresh();
  }
  refresh() {
    if (!this.guide) return;
    const {label,brief,detail}=this.guide;
    const instruction=this.choice || brief;
    this.label.textContent=label;
    this.brief.textContent=instruction;
    this.trigger.dataset.pending=String(Boolean(this.choice));
    this.trigger.setAttribute('aria-label',label+'. '+instruction+'. Ouvrir le journal du duel');
    this.trigger.title='Journal du duel · '+(this.choice || detail);
    if (this.dialog.open) this.render();
  }
  record(kind,title,lines,tone) {
    this.timeline.add(kind,title,lines,tone);
    if (this.dialog.open) this.render();
  }
  handle(event) {
    if (this.timeline.receive(event) && this.dialog.open) this.render();
  }
  render() {
    const {label,detail}=this.guide;
    this.context.replaceChildren(this.make('strong',null,label),
      this.make('p',null,this.choice ? this.choice+'. Fermez le journal pour répondre.' : detail));
    for (const button of this.tabs.children) button.setAttribute('aria-pressed',String(button.dataset.filter===this.filter));
    const items=[];
    for (const row of this.timeline.rows) {
      if (this.filter!=='all' && row.kind!==this.filter) continue;
      const item=this.make('li');
      item.dataset.tone=row.tone;
      item.append(this.make('small',null,(row.turn?'T'+row.turn+' · ':'')+filters[row.kind]),
        this.make('strong',null,row.title));
      for (const line of row.lines) item.append(this.make('p',null,line));
      items.push(item);
    }
    if (!items.length) items.push(this.make('li','duel-recap-empty', 'Aucune entrée pour le moment.'));
    this.list.replaceChildren(...items);
  }
}
