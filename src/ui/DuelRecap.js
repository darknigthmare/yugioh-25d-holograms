import { PublicChain } from './BoardDuelEvents.js';
import { tokenDisplayName } from './TokenNames.js';
import { recordCombat,replayCombat } from './CampaignCombat.js';

const sides = ['player','opponent'];
const actor = side => side === 'player' ? 'Vous' : 'Adversaire';
const value = n => n.toLocaleString('fr-FR');
const filters = { all:'Tout', battle:'Combats', chain:'Chaînes', result:'LP et lancers', zone:'Zones', token:'Jetons' };
const tokenUses = new Map([['tribute','Jeton sacrifié'], ['link','Jeton utilisé comme Matériel Lien'],
  ['cost','Jeton sacrifié pour payer un coût'], ['release','Jeton sacrifié'],
  ['fusion','Jeton utilisé comme Matériel Fusion'], ['ritual','Jeton sacrifié comme Matériel Rituel'],
  ['synchro','Jeton utilisé comme Matériel Synchro']]);
const battleSteps = { start:'Début du combat', battle:'Combat', damage:'Damage Step',
  'damage-calculation':'Calcul des dommages', end:'Fin du combat' };
export function battleStepLabel(state) {
  if (state.engine === 'ocgcore-wasm' && state.currentPhase === 'battle' && typeof state.nativeBattleStep==='string'
    && Object.hasOwn(battleSteps,state.nativeBattleStep)) {
    return battleSteps[state.nativeBattleStep];
  }
  return '';
}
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
  const label = (own ? 'Votre tour' : 'Adversaire')+' · '+(battleStepLabel(state) || phase[state.currentPhase]);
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

// Only a confirmed public event can describe a Token. Its former slot may
// already be occupied by another card by the time the journal is opened.
function publicTokenName(card, side) {
  if (!card || card.private || card.hidden || card.isHidden || card.faceDown
    || card.isSetFaceDown !== false || card.isToken !== true || card.controllerId !== side) return '';
  const name = tokenDisplayName(card);
  return typeof name === 'string' ? name.trim().slice(0, 120) : '';
}

// Enrich the single zone entry after publicBoardEffect validates its addresses.
// SWAP supplies the pre-exchange cards, whereas MOVE names the arriving card.
function tokenMovementLines(fx, event) {
  if (!event || event.hidden !== false || event.faceDown || event.private || event.isHidden || event.isSetFaceDown) return [];
  const place = loc => {
    if (!sides.includes(loc?.owner) || !['main','extra'].includes(loc.zoneType)) return '';
    const position = slot(loc.zoneType,loc.zoneIndex);
    return position && actor(loc.owner)+' · '+position;
  };
  const destination = place(fx?.anchor);
  if (!destination) return [];
  if (event.type === 'toggle-position' && event.nativeStanceChange === true
    && ['stance-attack','stance-defense'].includes(fx.kind)) {
    const name = publicTokenName(event.card,fx.anchor.owner);
    return name ? [destination+' · '+name] : [];
  }
  const source = place(fx.source);
  if (!source) return [];
  if (event.type === 'move' && ['control','relocate'].includes(fx.kind)) {
    const name = publicTokenName(event.card,fx.anchor.owner);
    return name ? [source+' → '+destination+' · '+name] : [];
  }
  if (event.type !== 'swap' || fx.kind !== 'swap') return [];
  const first = publicTokenName(event.card,fx.source.owner);
  const second = publicTokenName(event.targetCard,fx.anchor.owner);
  return [first && source+' → '+destination+' · '+first,
    second && destination+' → '+source+' · '+second].filter(Boolean);
}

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
    this.step = null;
    this.turn = 0;
  }
  add(kind,title,lines,tone=kind,participants=[]) {
    // Index public participants, never the active player or words in a card name.
    const row = { kind,title,lines,tone,turn:this.turn,sides:sides.filter(side=>participants.includes(side)) };
    this.rows.unshift(row);
    if (this.rows.length > 64) this.rows.pop();
    return row;
  }
  recordZone(title, position, fx, event) {
    const tokens = tokenMovementLines(fx,event);
    const participants = [fx?.source?.owner,fx?.anchor?.owner];
    if (!tokens.length) return this.add('zone',title,[position],'zone',participants);
    return this.addToken(title,tokens,participants);
  }
  addToken(title,lines,participants) {
    const row = this.add('zone',title,lines,'zone',participants);
    row.token = true;
    return row;
  }
  entries(filter,{side,turn}={}) {
    return this.rows.filter(row => {
      if (turn != null && row.turn !== turn) return false;
      if (filter === 'token' ? !row.token : filter !== 'all' && row.kind !== filter) return false;
      const participants = filter === 'token' && row.tokenSides ? row.tokenSides : row.sides;
      return side == null || participants.includes(side);
    });
  }
  // These are receipts already validated by publicDuelResult. The native
  // DAMAGE message does not say whether battle or an effect was the cause.
  recordLife(result) {
    if (!this.step || result?.kind!=='life') return;
    const { title, signed, reason, values } = result;
    const phase = this.calculation ? 'Après le calcul' : 'Avant le calcul';
    this.step.changes.push({ reason, title, detail:phase+' · '+values[0]+(values[2]?' · '+values[2]:''),
      amount:signed+' LP' });
  }
  receive(event) {
    if (!event || event.private || event.hidden || event.faceDown || event.isHidden || event.isSetFaceDown
      || event.type === 'inspect') return null;
    if (event.type === 'summon' || event.type === 'token-use' || event.type === 'token-departure'
      || (event.type === 'destroy' && !event.nativeBattleDestruction)) {
      if (event.hidden !== false || event.faceDown !== false || !sides.includes(event.target)
        || !['main','extra'].includes(event.zoneType)) return null;
      let title;
      if (event.type === 'token-use') title = tokenUses.get(event.nativeTokenUse);
      if (event.type === 'token-departure' && event.nativeTokenEffect === true) title = 'Jeton retiré du Terrain par un effet';
      if (event.type === 'destroy') title = 'Jeton détruit';
      if (event.type === 'summon' && event.nativeSummonConfirmed === true && event.summonType === 'special') title = 'Jeton invoqué';
      if (!title) return null;
      const position = slot(event.zoneType, event.zoneIndex);
      if (!position) return null;
      const name = publicTokenName(event.card,event.target);
      return name ? this.addToken(title, [actor(event.target)+' · '+position+' · '+name], [event.target]) : null;
    }
    if (['chain-pop','chain-negated','chain-resolve','chain-end','target'].includes(event.type)) {
      if (event.type==='target' && (!Number.isInteger(event.linkNumber)
        || !['main','extra','spell','field','graveyard','banished'].includes(event.zoneType))) return null;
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
      this.chainRow.targets = rows.map(row=>row.targets.map(loc=>actor(loc.side)+' · '+loc.name));
      this.chainRow.sides = sides.filter(side=>rows.some(row=>row.source?.side===side
        || row.targets.some(target=>target.side===side)));
      this.chainRow.tone = negated.length ? 'cancel' : 'chain';
      return this.chainRow;
    }
    if (event.type==='damage-step' && event.stage==='start' && this.attack && !this.step) {
      const { row } = this.attack;
      row.title='Damage Step';
      this.step = row.step = { changes:[], destroyed:[], finished:false };
      return row;
    }
    if (event.type === 'native-victory' || event.type === 'damage-step' && event.stage==='end'
      || event.type==='native-battle-step' && event.nativeBattleStepConfirmed && event.nativeEvidence==='SELECT_BATTLECMD' && this.step
      || event.type === 'native-phase' && event.nativePhaseConfirmed && event.phase!=='battle') {
      const row=this.calculation?.row ?? this.attack?.row;
      if (this.step && event.type==='damage-step') this.step.finished=true;
      this.calculation = this.attack = this.step = null;
      return row;
    }
    if (event.type==='destroy' && this.step && this.calculation && event.nativeBattleDestruction===true
      && event.nativeAttackId===this.calculation.id && event.hidden===false && event.faceDown===false) {
      const { path,row } = this.calculation;
      const position = slot(event.zoneType,event.zoneIndex);
      if (!position || !sides.includes(event.target) || position!==(path.side===event.target ? path.source:path.destination)) return null;
      const name = publicTokenName(event.card,event.target);
      if (name) {
        row.token = true;
        // A battle involves both players, but only one may have lost a Token.
        row.tokenSides ??= [];
        if (!row.tokenSides.includes(event.target)) row.tokenSides.push(event.target);
      }
      const label=actor(event.target)+' · '+position+(name ? ' · '+name : '');
      if (!this.step.destroyed.includes(label)) this.step.destroyed.push(label);
      return row;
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
      // An attacker in Defense Position can use either value by effect.
      // The wire position alone does not tell us which one was applied.
      const attack = defense && attacker ? formatStat(event.nativeStats?.attack) : null;
      row.lines.push(actor(event.target)+' · '+(attack===null?'':'ATK '+attack+' · ')+(defense?'DEF ':'ATK ')+n);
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
      this.calculation = this.step = null;
      const row = again ? this.attack.row : this.add('battle','Attaque déclarée',[path.label],'battle',sides);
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
      this.attack=this.step=null;
    } else if (event.type==='attack-negated' && event.nativeAttackNegated===true) {
      row.title='Attaque annulée';
      row.tone='cancel';
      this.attack=this.step=null;
    } else if (event.type==='attack-impact' && event.nativeBattleConfirmed===true && typeof event.direct==='boolean') {
      const final = battlePath(event,event.direct);
      if (!final || path.source!==final.source || path.side!==final.side) return null;
      row.title='Calcul des dommages';
      if (path.label!==final.label) row.lines.push('Cible finale · '+final.label);
      this.calculation={ id, path:final, row, received:new Set() };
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
    if (!doc) return;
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
      button.addEventListener('click',()=>{this.filter=key;this.applyFilters();});
      this.tabs.append(button);
    }
    this.tabs.addEventListener('keydown',event=>{
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const buttons = [...this.tabs.children];
      const index = buttons.indexOf(event.target);
      const destination = { Home:0, End:buttons.length-1, ArrowLeft:(index+buttons.length-1)%buttons.length,
        ArrowRight:(index+1)%buttons.length };
      if (index<0 || !Object.hasOwn(destination,event.key)) return;
      event.preventDefault();
      const button = buttons[destination[event.key]];
      button.focus();
      button.click();
    });
    const controls=make('div','duel-recap-filters');
    const select=(name,label,all)=>{
      const box=make('select','duel-recap-'+name);
      box.setAttribute('aria-label',label);
      box.append(this.option('',all));
      box.addEventListener('change',()=>this.applyFilters());
      controls.append(box);
      return box;
    };
    this.side=select('side','Joueur concerné','Tous les joueurs');
    for (const side of sides) this.side.append(this.option(side,actor(side)));
    this.turn=select('turn','Tour du duel','Tous les tours');
    this.count=make('span','duel-recap-count');
    this.count.setAttribute('role','status');
    this.clear=make('button','duel-recap-clear','Réinitialiser');
    this.clear.type='button';
    this.clear.setAttribute('aria-label','Réinitialiser les filtres');
    this.clear.addEventListener('click',()=>{
      this.filter='all';
      this.side.value=this.turn.value='';
      this.applyFilters();
      this.tabs.firstElementChild.focus();
    });
    controls.append(this.count,this.clear);
    this.list=make('ol','duel-recap-list');
    this.list.tabIndex=0;
    this.list.setAttribute('aria-label','64 dernières entrées, les plus récentes en premier');
    this.dialog.append(head,this.context,this.tabs,controls,this.list);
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
    if (this.ready) {
      this.side.value='';
      this.turn.replaceChildren(this.turn.firstElementChild);
      this.count.textContent='';
    }
    this.trigger.hidden=true;
    this.displayed=[];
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
    this.requestRender();
  }
  record(kind,title,lines,tone,participants) {
    this.timeline.add(kind,title,lines,tone,participants);
    this.requestRender();
  }
  recordZone(title,position,fx,event) {
    this.timeline.recordZone(title,position,fx,event);
    this.requestRender();
  }
  handle(event) {
    const row=this.timeline.receive(event);
    if (!row) return;
    recordCombat(row,event);
    this.requestRender();
  }
  requestRender() {
    // A native batch may add several receipts and update the same Chain.
    if (!this.dialog?.open || this.renderPending) return;
    this.renderPending=true;
    queueMicrotask(()=>{
      this.renderPending=false;
      if (this.dialog.open && this.guide) this.render();
    });
  }
  option(value,label) {
    const option=this.make('option',null,label);
    option.value=String(value);
    return option;
  }
  currentFilters() {
    if (!this.ready) return null;
    return { kind:this.filter, side:this.side.value, turn:this.turn.value === '' ? null : Number(this.turn.value) };
  }
  restoreFilters(saved) {
    if (!this.ready || !saved) return;
    this.filter = typeof saved.kind === 'string' && Object.hasOwn(filters,saved.kind) ? saved.kind : 'all';
    this.side.value = sides.includes(saved.side) ? saved.side : '';
    const turn = Number.isSafeInteger(saved.turn) && saved.turn >= 0 && saved.turn <= this.timeline.turn ? saved.turn : null;
    this.updateTurns(turn);
    this.turn.value = turn == null ? '' : String(turn);
  }
  applyFilters() {
    this.list.scrollTop=0;
    this.render();
    this.onFilterChange?.(this.currentFilters());
  }
  updateTurns(turn) {
    const turns=new Set(this.timeline.rows.map(row=>row.turn));
    if (this.timeline.turn) turns.add(this.timeline.turn);
    // Keep an expired selection explicit and empty until the user clears it.
    if (turn!=null) turns.add(turn);
    const ordered=[...turns].sort((a,b)=>b-a);
    const options=this.turn.options;
    if (options.length===ordered.length+1 && ordered.every((n,i)=>String(n)===options[i+1].value)) return;
    this.turn.replaceChildren(options[0],...ordered.map(n=>this.option(n,n?'Tour '+n:'Avant le duel')));
    this.turn.value=turn==null?'':String(turn);
  }
  render() {
    // When reading older entries, anchor to the first visible receipt. Stay
    // at the top if already following live play or changing the filters.
    let anchor, offset;
    if (this.list.scrollTop>0) {
      const top=this.list.getBoundingClientRect().top;
      const index=[...this.list.children].findIndex(item=>item.getBoundingClientRect().bottom>top);
      anchor=this.displayed[index];
      if (anchor) offset=this.list.children[index].getBoundingClientRect().top;
    }
    const {label,detail}=this.guide;
    const hint=this.choice ? this.choice+'. Fermez le journal pour répondre.' : detail;
    if (this.context.textContent!==label+hint) {
      this.context.replaceChildren(this.make('strong',null,label),this.make('p',null,hint));
    }
    const scope={ side:this.side.value || null, turn:this.turn.value==='' ? null : Number(this.turn.value) };
    this.updateTurns(scope.turn);
    const rows=this.timeline.entries(this.filter,scope);
    const count=rows.length+(rows.length===1?' entrée':' entrées');
    if (this.count.textContent!==count) this.count.textContent=count;
    this.clear.disabled=this.filter==='all' && !scope.side && scope.turn==null;
    for (const button of this.tabs.children) {
      button.setAttribute('aria-pressed',String(button.dataset.filter===this.filter));
      if (button.dataset.filter==='token') button.textContent='Jetons · '+this.timeline.entries('token',scope).length;
    }
    const items=[];
    for (const row of rows) {
      const item=this.make('li');
      item.dataset.tone=row.tone;
      item.append(this.make('small',null,(row.turn?'T'+row.turn+' · ':'')+filters[row.kind]),
        this.make('strong',null,row.title));
      row.lines.forEach((line,i)=>{
        item.append(this.make('p',null,line));
        const targets = row.targets?.[i];
        if (targets?.length) item.append(this.make('p','duel-recap-target',
          (targets.length===1?'Cible · ':'Cibles · ')+targets.join(' / ')));
      });
      if (row.step) {
        const group=this.make('section','duel-recap-step');
        group.append(this.make('b',null,row.step.finished?'Damage Step terminée':'Damage Step'));
        for (const { title, reason, amount, detail } of row.step.changes) {
          const change=this.make('div','duel-recap-receipt');
          change.dataset.reason=reason;
          change.append(this.make('span',null,title),this.make('b',null,amount),this.make('span',null,detail));
          group.append(change);
        }
        if (row.step.finished && !row.step.changes.length) group.append(this.make('p',null,'Aucune variation de LP.'));
        for (const location of row.step.destroyed) group.append(this.make('p','duel-recap-destroyed','Détruit au combat · '+location));
        item.append(group);
      }
      if(this.openCombat&&this.available?.()&&replayCombat(row)){
        const play=this.make('button','duel-recap-play','Revoir l’impact');
        play.type='button';
        play.addEventListener('click',()=>{
          if(!this.dialog.open||!this.timeline.rows.includes(row))return;
          this.openCombat(replayCombat(row));
        });
        item.append(play);
      }
      items.push(item);
    }
    if (!items.length) items.push(this.make('li','duel-recap-empty',this.clear.disabled
      ? 'Aucune entrée pour le moment.' : 'Aucun résultat pour ces filtres dans les 64 dernières entrées.'));
    this.list.replaceChildren(...items);
    this.displayed=rows;
    const index=anchor ? rows.indexOf(anchor) : -1;
    if (index!==-1) this.list.scrollTop+=items[index].getBoundingClientRect().top-offset;
  }
}
