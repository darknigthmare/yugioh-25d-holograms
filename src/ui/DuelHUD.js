import { publicGroupResult } from './PublicDuelVisuals.js';
import { nativeBoardTargetSelector } from './NativeDuelBoardInteractionModel.js';
import { publicBoardEffect, boardEffectKey } from './PublicBoardEffect.js';
import { DuelRecap, battleStepLabel } from './DuelRecap.js';

const sides = ['player', 'opponent'];
const phases = { draw: 'Pioche', standby: 'Attente', main1: 'Main 1', battle: 'Combat', main2: 'Main 2', end: 'Fin' };
const hands = ['', 'Ciseaux', 'Pierre', 'Feuille'];
const changes = { damage: 'Dégâts', cost: 'Coût', recover: 'Soin', update: 'Ajustement' };
const groupSymbols = { monster:'↑',hand:'↶',deck:'↻','extra-deck':'⤴',banished:'◈',destruction:'✷' };
const effects = {
  'token-tribute':'↑', 'token-cost':'−', 'token-release':'⇡', 'token-departure':'✧',
  'token-link':'↗', 'token-synchro':'◎', 'token-fusion':'∞', 'token-ritual':'△',
  resolve: '✓', target: '⌖', 'cancel-target': '⊘', 'counter-add': '+', 'counter-remove': '−',
  banish: '◇', equip: '∞', 'negate-activation': '×', 'negate-effect': '∅',
  graveyard: '✦', discard: '↓', 'extra-return': '↑',
  'xyz-transfer': '➜', relocate: '➜', swap: '⇄', control: '♛', shuffle: '↻', reveal: '●',
  'stance-attack': '▲', 'stance-defense': '⬟', 'xyz-attach': '+', 'xyz-detach': '−'
};
export const DUEL_BOARD_EFFECTS = Object.freeze(Object.keys(effects));
const captions = {
  'token-tribute':'Jeton sacrifié pour une Invocation', 'token-cost':'Jeton sacrifié pour un coût',
  'token-release':'Jeton sacrifié', 'token-departure':'Jeton retiré par un effet',
  'token-link':'Jeton · Matériel Lien', 'token-synchro':'Jeton · Matériel Synchro',
  'token-fusion':'Jeton · Matériel Fusion', 'token-ritual':'Jeton · Matériel Rituel',
  resolve:'Résolution', target:'Cible désignée', 'cancel-target':'Fin du ciblage', equip:'Équipement',
  'negate-activation':'Activation annulée', 'negate-effect':'Effet annulé',
  graveyard:'Envoi au Cimetière', discard:'Défausse', 'extra-return':'Retour face visible',
  banish:'Bannissement', control:'Changement de contrôle', swap:'Échange', 'xyz-transfer':'Transfert de Matériel Xyz', relocate:'Déplacement',
  shuffle:'Mélange', reveal:'Révélation publique', 'stance-attack':'Position d’Attaque',
  'stance-defense':'Position de Défense', 'xyz-attach':'Matériel Xyz attaché', 'xyz-detach':'Matériel Xyz détaché'
};
const zoneNames = { main:'Monstre', extra:'Monstre Extra', spell:'Magie ou Piège',
  field:'Terrain', deck:'Deck', 'extra-deck':'Extra Deck', banished:'Cartes bannies', graveyard:'Cimetière' };
function zoneCaption({ owner:side, zoneType, zoneIndex }) {
  const number = ['main','extra','spell'].includes(zoneType) ? ' '+(zoneIndex+1) : '';
  return owner(side)+' · '+zoneNames[zoneType]+number;
}

// Only public, validated addresses reach this formatter. Never append a
// card name, an internal identifier, a pile index or an overlay ordinal.
function effectCaption(fx) {
  const count = fx.amount;
  const title = count
    ? fmt(count)+(count === 1 ? ' compteur ' : ' compteurs ')+(fx.kind === 'counter-add' ? 'ajouté' : 'retiré')+(count === 1 ? '' : 's')
    : captions[fx.kind];
  const source = fx.source ? zoneCaption(fx.source)+(fx.kind === 'swap' ? ' et ' : ' vers ') : '';
  return [title+(fx.linkNumber ? ' · Maillon '+fx.linkNumber : ''), source+zoneCaption(fx.anchor)];
}
function xyzHost(loc) {
  return sides.includes(loc?.owner) && !loc.private && !loc.hidden && !loc.faceDown && !loc.isHidden && !loc.isSetFaceDown
    && ['main','extra'].includes(loc.zoneType) && Number.isInteger(loc.zoneIndex)
    && loc.zoneIndex >= 0 && loc.zoneIndex < (loc.zoneType === 'main' ? 5 : 2);
}

function validHistory(links, minimum) {
  return Array.isArray(links) && links.length >= minimum && links.length <= 255
    && Array.from(links).every((n,i) => Number.isInteger(n) && n >= 2 && n <= 255 && (!i || n < links[i-1]));
}

function costReturnCaption(event) {
  const links=event.costLinks, n=event.linkNumber;
  if (!event.summoned || (event.sourceZone==='graveyard' && !event.graveyardCount)
    || !Number.isInteger(n) || n<1 || n>255 || !Array.isArray(links) || !links.length
    || links.length>event.slots.length-(event.graveyardCount??0)
    || !Array.from(links).every((v,i)=>Number.isInteger(v) && v>=1 && v<=255 && (!i || v>links[i-1]))) return '';
  return ' · Maillon '+n+' · Coût '+(links.length===1?'du Maillon ':'des Maillons ')+links.join(' et ');
}

function transferHistory({extraDeckLinks,controlLinks,exchangeLinks,temporaryLinks,returnLinks,type,linkNumber}) {
  const swaps = validHistory(exchangeLinks, 1);
  const extra = type === 'xyz-transfer-interrupted' && validHistory(extraDeckLinks, 1)
    && extraDeckLinks.at(-1) > linkNumber;
  const temporary = type === 'xyz-transfer-interrupted' && validHistory(temporaryLinks, 1)
    && temporaryLinks.at(-1) > linkNumber;
  const returned = temporary && validHistory(returnLinks, 1) && returnLinks.at(-1) > linkNumber
    && returnLinks[0] <= temporaryLinks[0];
  const controls = validHistory(controlLinks, swaps || temporary || extra ? 1 : 2);
  if (extra || temporary || (controls && swaps)) {
    // Interleaving matters. Grouping by effect would tell the wrong story.
    const steps = [...new Set([...(controls ? controlLinks : []), ...(swaps ? exchangeLinks : []),
      ...(extra ? extraDeckLinks : []), ...(temporary ? temporaryLinks : []), ...(returned ? returnLinks : [])])].sort((a,b) => b-a);
    return steps.map(n => ' · Maillon ' + n + ' ' + [
      swaps && exchangeLinks.includes(n) && 'zones échangées',
      controls && controlLinks.includes(n) && 'contrôle modifié',
      extra && extraDeckLinks.includes(n) && 'retour à l’Extra Deck',
      temporary && temporaryLinks.includes(n) && 'bannissement temporaire',
      returned && returnLinks.includes(n) && 'retour sans rétablir la cible'
    ].filter(Boolean).join(' et ')).join('');
  }
  if (swaps) return ' · Zones échangées ' + (exchangeLinks.length === 1 ? 'au Maillon ' : 'aux Maillons ') + exchangeLinks.join(' puis ');
  return controls ? ' · Contrôle modifié aux Maillons ' + controlLinks.join(' puis ') : '';
}
function effectZone(doc, { owner:side, zoneType, zoneIndex }) {
  const selector = nativeBoardTargetSelector({ side, zoneIndex,
    zoneType: zoneType === 'main' ? 'monster' : zoneType === 'extra' ? 'extra-monster'
      : zoneType === 'extra-deck' ? 'extra' : zoneType });
  return selector && doc.querySelector(selector);
}
const toLP = n => Number.isInteger(n) && n >= 0 && n <= 0x7fffffff;
const owner = side => side === 'player' ? 'Vous' : 'Adversaire';
const fmt = n => n.toLocaleString('fr-FR');

// Never save the event itself. A single message batch can also contain
// concealed draws, confirmations, or an unresolved decision from the core.
export function publicDuelResult(event) {
  if (!event || event.private || event.hidden || event.faceDown) return null;
  if (event.type === 'hand-result' && event.nativeHandConfirmed === true) {
    const { player, opponent } = event;
    if (![player, opponent].every(v => Number.isInteger(v) && v >= 1 && v <= 3)) return null;
    return { kind: 'hand', title: 'Pierre · Feuille · Ciseaux',
      values: ['Vous · ' + hands[player], 'Adversaire · ' + hands[opponent]] };
  }
  if (!sides.includes(event.target)) return null;
  const { target, type } = event;
  if (['dice-roll', 'coin-toss'].includes(type) && event.nativeRollConfirmed === true) {
    const dice = type === 'dice-roll';
    const { results, nativeRollId } = event;
    if (!Number.isSafeInteger(nativeRollId) || nativeRollId < 1 || !Array.isArray(results)
      || !results.length || results.length > (dice ? 255 : 5)) return null;
    const values = [];
    for (const value of results) {
      if (dice ? !Number.isInteger(value) || value < 1 || value > 6 : typeof value !== 'boolean') return null;
      values.push(dice ? String(value) : value ? 'Face' : 'Pile');
    }
    return { kind: dice ? 'dice' : 'coin', rollId: nativeRollId,
      title: owner(target) + ' · ' + (dice ? 'Lancer de dé' : 'Pile ou face'), values };
  }
  if (event.nativeLPConfirmed !== true) return null;
  const { reason, lp, previousLP, delta, amount } = event;
  if (typeof reason !== 'string' || !Object.hasOwn(changes, reason) || ![lp, previousLP, amount].every(toLP) || !delta || lp - previousLP !== delta) return null;
  const expected = reason === 'recover' ? 'lp-gain' : reason === 'update' ? 'lp-update' : 'lp-loss';
  if (type !== expected || (reason === 'cost') !== event.cost
    || (reason === 'cost' && amount > previousLP) || (reason === 'update' && amount !== 0)) return null;
  if (type !== 'lp-update' && delta !== (type === 'lp-gain' ? amount : -Math.min(amount, previousLP))) return null;
  const signed = (delta > 0 ? '+' : '−') + fmt(Math.abs(delta));
  const title = owner(target) + ' · ' + changes[reason];
  return { kind: 'life', target, reason, title, delta, signed,
    values: [fmt(previousLP) + ' → ' + fmt(lp) + ' LP', signed,
      ...(reason === 'damage' && amount > previousLP ? [fmt(amount) + ' dégâts'] : [])] };
}

export function connectDuelMix(doc, { saved, save, getAudioMix, setAudioMix }) {
  const keys = ['music', 'sfx'];
  const note = doc.getElementById('mix-note');
  let muted = false, stored = true;
  function updateNote() {
    note.textContent = [
      muted ? 'Son général coupé.' : '',
      stored ? 'Réglages enregistrés automatiquement.' : 'Stockage indisponible. Réglages actifs pour cette page.'
    ].filter(Boolean).join(' ');
  }
  for (const key of keys) {
    const input = doc.getElementById('mix-' + key);
    const output = input.nextElementSibling;
    const value = saved?.[key];
    if (Number.isFinite(value) && value >= 0 && value <= 1) setAudioMix({ [key]: value });
    const reflect = () => {
      const percent = Math.round(getAudioMix()[key] * 100);
      input.value = String(percent);
      input.setAttribute('aria-valuetext', percent + ' %');
      output.textContent = percent + ' %';
    };
    input.addEventListener('input', () => {
      setAudioMix({ [key]: Number(input.value) / 100 });
      reflect();
      stored = save(getAudioMix());
      updateNote();
    });
    reflect();
  }
  return { setMuted(value) { muted = value; updateNote(); } };
}

export class DuelHUD {
  constructor(doc, replay = false) {
    this.doc = doc;
    this.win = doc.defaultView;
    this.recap = new DuelRecap(replay ? null : doc);
    if (replay) {
      this.replaying = true;
      this.resetJournal();
      this.history = doc.createElement('ol');
      this.zoneHistory = doc.createElement('ol');
      return;
    }
    this.record = doc.getElementById('duel-record');
    this.history = this.record.querySelector('ol');
    this.announcer = doc.getElementById('board-fx-announcer');
    this.zoneRecord = doc.createElement('details');
    this.zoneRecord.className = 'duel-record duel-zone-record';
    this.zoneSummary = doc.createElement('summary');
    this.zoneHistory = doc.createElement('ol');
    this.zoneHistory.setAttribute('aria-label', 'Derniers effets de zone, du plus récent au plus ancien');
    this.zoneRecord.append(this.zoneSummary, this.zoneHistory);
    this.record.before(this.zoneRecord);
    this.notice = doc.getElementById('duel-roll-notice');
    this.timers = new Map();
    this.reset();
  }

  stopEffects() {
    for (const [node, timer] of this.timers) {
      this.win.clearTimeout(timer);
      this.retire(node);
    }
    this.timers.clear();
  }

  reset() {
    this.recap.reset();
    this.stopEffects();
    this.history.replaceChildren();
    this.zoneHistory.replaceChildren();
    this.zoneRecord.hidden = true;
    this.zoneRecord.open = false;
    this.pendingCaption = null;
    this.announcer.textContent = '';
    this.record.hidden = true;
    this.record.open = false;
    this.notice.replaceChildren();
    this.resetJournal();
    this.doc.getElementById('duel-turn').removeAttribute('data-side');
    this.doc.getElementById('duel-turn').removeAttribute('data-phase');
    this.doc.getElementById('duel-turn').removeAttribute('aria-label');
    this.doc.getElementById('duel-turn').removeAttribute('role');
    this.doc.getElementById('duel-turn-number').textContent = 'VS';
    this.doc.getElementById('duel-turn-phase').textContent = '';
    for (const side of sides) {
      this.doc.getElementById(side + '-hand-total').textContent = '';
      const fill = this.doc.getElementById(side + '-life-fill');
      fill.style.removeProperty('width');
      fill.removeAttribute('data-level');
      const wrapper = fill.parentNode.parentNode;
      for (const attr of ['data-size', 'role', 'aria-label', 'title']) wrapper.removeAttribute(attr);
    }
  }

  resetJournal() {
    this.seen = new WeakSet();
    this.keys = new Set();
    this.rollId = this.turn = this.sequence = 0;
  }

  // Buffer detached, bounded lists using the same public receipts as live play.
  // Never attach them until the engine has verified the entire response trace.
  replayJournal(filters) {
    const draft = new DuelHUD(this.doc, true);
    return {
      observe(turn, messages) {
        draft.recap.timeline.turn = draft.turn = Number.isSafeInteger(turn) && turn > 0 ? turn : 0;
        draft.pendingCaption = new Set();
        for (const {events} of messages) for (const event of events) draft.handle(event, true);
      },
      publish: () => {
        this.recap.timeline = draft.recap.timeline;
        this.recap.restoreFilters(filters);
        this.keys = draft.keys;
        this.sequence = draft.sequence;
        this.rollId = draft.rollId;
        this.history.replaceChildren(...draft.history.children);
        this.zoneHistory.replaceChildren(...draft.zoneHistory.children);
        this.refreshHistory();
        this.refreshZoneHistory();
      }
    };
  }

  closeRecap() { this.recap.close(); }
  decision(kind) { this.recap.decision(kind); }

  update(state, actions) {
    const turn = this.doc.getElementById('duel-turn');
    const side = state.currentTurn;
    this.turn = Number.isInteger(state.turnCount) && state.turnCount > 0 ? state.turnCount : 0;
    this.recap.update(state,actions,this.turn);
    turn.dataset.side = this.turn && sides.includes(side) ? side : '';
    const phase = phases[state.currentPhase] ?? '';
    const battle = battleStepLabel(state);
    const compact = { 'Début du combat':'Début BP', 'Fin du combat':'Fin BP', 'Calcul des dommages':'Calcul', 'Damage Step':'Dégâts' };
    if (battle) {
      turn.setAttribute('role','group');
      turn.setAttribute('aria-label','Tour '+this.turn+' · '+owner(side)+' · '+battle);
    } else {
      turn.removeAttribute('aria-label');
      turn.removeAttribute('role');
    }
    // Styling follows the confirmed state. A request to end a turn can
    // still be interrupted by a response or rejected by the core.
    turn.dataset.phase = this.turn && state.currentPhase === 'end' ? 'end' : '';
    this.doc.getElementById('duel-turn-number').textContent = this.turn ? 'Tour ' + this.turn : 'VS';
    this.doc.getElementById('duel-turn-phase').textContent = this.turn ? compact[battle] ?? phase : '';
    for (const s of sides) {
      const hand = this.doc.getElementById(s + '-hand-total');
      const count = state[s + 'Hand']?.length;
      hand.textContent = Number.isInteger(count) ? 'Main · ' + count : '';
      const life = state[s + 'LP'];
      if (!toLP(life)) continue;
      const fill = this.doc.getElementById(s + '-life-fill');
      // Reference bar only. Gains above the TCG starting total remain uncapped.
      fill.style.width = Math.min(100, life / 80) + '%';
      fill.dataset.level = life <= 2000 ? 'low' : life > 8000 ? 'bonus' : 'normal';
      const wrapper = fill.parentNode.parentNode;
      wrapper.dataset.size = life > 999999 ? 'long' : life > 9999 ? 'wide' : 'regular';
      wrapper.title = owner(s) + ' · ' + fmt(life) + ' LP';
      wrapper.setAttribute('aria-label', wrapper.title);
      wrapper.setAttribute('role', 'img');
    }
  }

  retire(node) {
    if (node.classList.contains('duel-fx')) node.remove();
    else node.hidden = true;
  }

  expire(node, lifetime) {
    if (this.timers.has(node)) this.win.clearTimeout(this.timers.get(node));
    this.timers.set(node, this.win.setTimeout(() => {
      this.timers.delete(node);
      this.retire(node);
    }, lifetime));
  }

  refreshHistory() {
    this.record.querySelector('summary').textContent = 'LP et lancers · ' + this.history.children.length;
    this.record.hidden = !this.history.children.length;
  }

  present(result, target = result.target) {
    const { title, values, kind } = result;
    this.recap.timeline.recordLife(result);
    this.recap.record('result',title,[values.join(' · ')],result.reason || kind,kind === 'hand' ? sides : [target]);
    const line = this.doc.createElement('li');
    line.dataset.outcome = result.reason || kind;
    const heading = this.doc.createElement('b');
    heading.textContent = (this.turn ? 'T' + this.turn + ' · ' : '') + title;
    line.append(heading, ' ' + values.join(' · '));
    this.history.prepend(line);
    if (this.history.children.length > 24) this.history.lastElementChild.remove();
    if (this.replaying) return;
    this.refreshHistory();
    if (kind === 'life') {
      const badge = this.doc.getElementById(result.target + '-life-change');
      badge.dataset.outcome = result.reason;
      badge.textContent = changes[result.reason] + ' ' + result.signed;
      badge.hidden = false;
      this.expire(badge, 1900);
      return;
    }
    const box = this.notice;
    box.replaceChildren();
    box.dataset.roll = kind;
    const caption = this.doc.createElement('span');
    caption.textContent = title;
    box.append(caption);
    for (const value of values.slice(0, 8)) {
      const chip = this.doc.createElement('strong');
      chip.textContent = value;
      box.append(chip);
    }
    if (values.length > 8) box.append('+' + (values.length - 8));
    box.hidden = false;
    this.expire(box, 2900);
  }

  handle(event, rendered3D) {
    if (!event || typeof event !== 'object' || event.private || event.type === 'inspect' || this.seen.has(event)) return;
    this.seen.add(event);
    this.recap.handle(event);
    if (event.type === 'chain-end') {
      this.keys.clear();
      this.sequence++;
    }
    if (event.type === 'xyz-transfer-interrupted') {
      const {linkNumber:n,from} = event;
      if (event.nativeTransfer !== true || event.resolved !== true || event.hidden !== false || event.faceDown !== false
        || event.isHidden || event.isSetFaceDown || !Number.isInteger(n) || n < 1 || n > 255 || !xyzHost(from)) return;
      const second = event.secondFrom;
      if (second && !xyzHost(second)) return;
      const key = 'xyz-interrupted:'+n;
      if (this.keys.has(key)) return;
      this.keys.add(key);
      const title = 'Transfert Xyz sans effet · Maillon '+n;
      const position = (second ? 'Les deux cibles ont quitté leur Zone Monstre · '+zoneCaption(from)+' et '+zoneCaption(second)
        : 'Une cible a quitté sa Zone Monstre · '+zoneCaption(from)) + transferHistory(event);
      const occupied = [event.reoccupied === true && from, event.secondReoccupied === true && second].filter(Boolean);
      const note = occupied.length === 2 ? 'Zones réoccupées · Les nouveaux monstres ne sont pas ciblés'
        : occupied.length ? 'Zone réoccupée · '+zoneCaption(occupied[0])+' · Le nouveau monstre n’est pas ciblé' : '';
      const covered = [event.faceDownOccupant === true && event.reoccupied !== true && from,
        event.secondFaceDownOccupant === true && event.secondReoccupied !== true && second].filter(Boolean);
      const lines = [position];
      if (note) lines.push((event.exchangeLinks || event.temporaryLinks) && occupied.length === 1
        ? 'Zone réoccupée · '+zoneCaption(occupied[0])+' · La cible initiale a quitté le Terrain' : note);
      for (const slot of covered) lines.push('Zone réoccupée face cachée · '+zoneCaption(slot));
      this.writeCaption(event.type,title,lines.join(' · '));
      this.recap.record('zone',title,lines,'zone',[from.owner,second?.owner]);
      return;
    }
    const result = publicDuelResult(event);
    if (result && (!result.rollId || result.rollId > this.rollId)) {
      if (result.rollId) this.rollId = result.rollId;
      this.present(result, event.target);
    }
    if (event.type === 'native-mass-destruction' || event.type === 'native-mass-move' || event.type === 'native-field-return') {
      const result = publicGroupResult(event);
      const returned = event.type === 'native-field-return';
      const key = returned ? 'return:'+event.group : 'group:'+event.linkNumber+':'+(result?.destination ?? 'destruction');
      if (!result || this.keys.has(key)) return;
      this.keys.add(key);
      const { slots } = result;
      const kind = result.destination || 'destruction';
      const count = slots.reduce((n,slot) => n + (slot.count ?? 1),0);
      const many = count > 1;
      const label = kind === 'hand' ? (many ? 'retours en main' : 'retour en main')
        : kind === 'graveyard' ? (many ? 'retours au Cimetière' : 'retour au Cimetière')
        : kind === 'extra-deck' ? (many ? 'retours à l’Extra Deck' : 'retour à l’Extra Deck')
        : kind === 'deck' ? (many ? 'retours au Deck' : 'retour au Deck')
        : kind === 'banished' ? (many ? 'bannissements' : 'bannissement') : (many ? 'destructions' : 'destruction');
      const title = (result.graveyardCount ? count+' Invocations Spéciales simultanées'
        : returned ? (event.summoned
        ? count+(many ? ' Invocations Spéciales' : ' Invocation Spéciale')+(result.sourceZone === 'graveyard' ? ' depuis le Cimetière' : ' depuis le bannissement')
        : 'Retour sur le Terrain sans Invocation') : count+' '+label+' · Maillon '+event.linkNumber)
        + (returned ? costReturnCaption(event) : '');
      const positions = slots.map(slot => zoneCaption(slot) + (slot.count ? ' × ' + slot.count : ''));
      if (result.graveyardCount) {
        const banned = positions.splice(result.graveyardCount);
        const pile = zoneType => zoneCaption({owner:event.sourceSide,zoneType}) + ' → ';
        positions.splice(0,positions.length,pile('graveyard')+positions.join(', '),pile('banished')+banned.join(', '));
      } else if (returned) positions.unshift(zoneCaption({owner:event.sourceSide,zoneType:result.sourceZone})+' →');
      this.recap.record('zone',title,positions,'zone',slots.map(slot => slot.owner));
      this.writeCaption(kind,title,positions.join(' / '));
      if (rendered3D || this.doc.hidden || this.win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      for (const slot of slots) {
        const zone = effectZone(this.doc,slot);
        if (zone) this.markZone(zone,{kind});
      }
      return;
    }
    const fx = publicBoardEffect(event);
    if (!fx || !Object.hasOwn(effects, fx.kind)) return;
    const key = boardEffectKey(fx, this.sequence);
    if (key && this.keys.has(key)) return;
    if (key) this.keys.add(key);
    this.describeEffect(fx,event);
    if (rendered3D || this.doc.hidden || this.win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const zone = effectZone(this.doc, fx.anchor);
    if (!zone) return;
    if (['relocate', 'swap', 'control', 'xyz-transfer'].includes(fx.kind)) {
      const source = effectZone(this.doc, fx.source);
      if (!source) return;
      if (source !== zone) {
        const a = source.getBoundingClientRect(), b = zone.getBoundingClientRect();
        const angle = Math.atan2(b.top+b.bottom-a.top-a.bottom, b.left+b.right-a.left-a.right);
        this.markZone(source, fx, true, angle);
        this.markZone(zone, fx, false, angle);
        return;
      }
    }
    this.markZone(zone, fx);
  }

  describeEffect(fx,event) {
    const [title, address] = effectCaption(fx);
    const position = fx.kind === 'xyz-transfer' ? address + transferHistory(event) : address;
    if (!this.writeCaption(fx.kind,title,position)) return;
    // The Token journal already holds this receipt with the public name.
    if (!fx.kind.startsWith('token-')) this.recap.recordZone(title,position,fx,event);
  }

  writeCaption(kind,title,position) {
    const label = title+' · '+position;
    // One polite announcement per synchronous batch. Multiple confirmations
    // from a pile remain a single signal. The bounded log retains each action.
    if (!this.pendingCaption) {
      const batch = this.pendingCaption = new Set();
      queueMicrotask(() => {
        if (batch !== this.pendingCaption) return;
        this.pendingCaption = null;
        if (this.doc.hidden) return;
        const labels = [...batch];
        const group = labels.slice(0,3).join('. ');
        this.announcer.textContent = group+(labels.length>3 ? '. Suite dans les effets de zone.' : '');
      });
    }
    if (this.pendingCaption.has(label) && ['shuffle','reveal'].includes(kind)) return false;
    this.pendingCaption.add(label);
    const row = this.doc.createElement('li');
    const heading = this.doc.createElement('b');
    heading.textContent = (this.turn ? 'T'+this.turn+' · ' : '')+title;
    row.append(heading, position);
    this.zoneHistory.prepend(row);
    if (this.zoneHistory.children.length > 24) this.zoneHistory.lastElementChild.remove();
    if (!this.replaying) this.refreshZoneHistory();
    return true;
  }

  refreshZoneHistory() {
    this.zoneSummary.textContent = 'Effets de zone · '+this.zoneHistory.children.length;
    this.zoneRecord.hidden = !this.zoneHistory.children.length;
  }

  markZone(zone, fx, leaving = false, angle = 0) {
    // Keep the effect on the projected plane without intercepting a click.
    const old = zone.querySelector('.duel-fx');
    if (old) {
      this.win.clearTimeout(this.timers.get(old));
      this.timers.delete(old);
      old.remove();
    }
    const layer = this.doc.createElement('span');
    layer.className = 'duel-fx';
    layer.dataset.fx = fx.kind;
    if (leaving) layer.dataset.departure = 'true';
    layer.setAttribute('aria-hidden', 'true');
    const symbol = this.doc.createElement('b');
    const arrow = fx.kind === 'xyz-transfer' || fx.kind === 'relocate' || (fx.kind === 'control' && leaving);
    symbol.textContent = (arrow ? '➜' : groupSymbols[fx.kind] || effects[fx.kind]) + (fx.amount || '');
    if (angle && (arrow || fx.kind === 'swap')) symbol.style.transform = 'rotate(' + angle + 'rad)';
    if (fx.linkNumber && (fx.kind === 'resolve' || fx.kind.startsWith('negate-'))) {
      symbol.dataset.link = 'M' + fx.linkNumber;
    }
    layer.append(symbol);
    zone.append(layer);
    this.expire(layer, 950);
  }
}

export function renderDuelCoverage(container, data) {
  const doc = container.ownerDocument;
  const nodes = [];
  const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 2 });
  for (const [key, label, count, total] of data.metrics) {
    const row = doc.createElement('div');
    row.dataset.measure = key;
    const name = doc.createElement('span');
    name.textContent = label;
    const stat = doc.createElement('strong');
    stat.textContent = fmt(count) + ' / ' + fmt(total) + ' · ' + percent.format(count / total);
    const meter = doc.createElement('meter');
    meter.max = total;
    meter.value = count;
    meter.setAttribute('aria-hidden', 'true');
    row.append(name, stat, meter);
    nodes.push(row);
  }
  container.replaceChildren(...nodes);
}
