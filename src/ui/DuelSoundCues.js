import { publicGroupResult } from './PublicDuelVisuals.js';
import { publicBoardEffect, publicBoardTransfer, publicDeckSignal, publicMonsterSignal, publicPileArrival } from './PublicBoardEffect.js';

// Pure projection of public announcements. No card, private hand position,
// raw protocol packet, live LP total or effect text is a sound source.
const side = value => value === 'player' || value === 'opponent';
const board = zone => ['main', 'extra', 'field', 'spell', 'pendulum'].includes(zone);
const positive = value => Number.isInteger(value) && value > 0;
const validLink = event => positive(event.linkNumber) && event.linkNumber <= 255;

function movement(event) {
  // The same MOVE can precede destroy, a summon or an activation. Those have
  // their own sounds. Do not infer a success from a card entering the field.
  if (event.nativeDestroyed === true || !event.to) return null;
  if (['banished', 'graveyard', 'extra-deck'].includes(event.to.zoneType)) {
    return publicPileArrival(event)?.kind ?? null;
  }
  return publicBoardTransfer(event)?.kind ?? null;
}

function lifePoints(event) {
  if (event.nativeLPConfirmed !== true || !side(event.target)
    || !Number.isInteger(event.previousLP) || event.previousLP < 0
    || !Number.isInteger(event.lp) || event.lp < 0
    || event.lp === event.previousLP || event.delta !== event.lp - event.previousLP) return null;
  if (event.type === 'lp-loss' && event.cost === true && event.reason === 'cost' && event.delta < 0) return 'cost';
  if (event.type === 'lp-gain' && event.reason === 'recover' && event.delta > 0) return 'recover';
  if (event.type === 'lp-update' && event.reason === 'update') return 'lp-set';
  return null; // Damage alone is already sounded at impact by the board.
}

function cueId(event) {
  switch (event.type) {
    case 'chain-pop': return validLink(event) ? 'link' : null;
    case 'chain-resolve':
      return validLink(event) && event.stage === 'resolved' && event.negated === false ? 'resolve' : null;
    case 'chain-negated':
      if (!validLink(event) || event.stage !== 'negated' || event.negated !== true) return null;
      return event.negation === 'activation' ? 'activation-negated' : event.negation === 'effect' ? 'effect-negated' : null;
    case 'attack-negated': return event.nativeAttackNegated === true && event.nativeAttackId ? 'attack-negated' : null;
    case 'attack-stopped': return event.nativeAttackId && event.reason === 'native-control-returned' ? 'halt' : null;
    case 'attack-replay':
      return event.nativeReplayConfirmed === true && event.nativeAttackId && event.stage === 'offered' ? 'replay' : null;
    case 'lp-gain':
    case 'lp-loss':
    case 'lp-update': return lifePoints(event);
    case 'counter-change':
      return Number.isInteger(event.delta) && event.delta ? (event.delta > 0 ? 'counter-add' : 'counter-remove') : null;
    case 'target': return board(event.to?.zoneType ?? event.zoneType) ? 'target' : null;
    case 'cancel-target': return board(event.to?.zoneType) ? 'release' : null;
    case 'equip': return board(event.to?.zoneType) ? 'equip' : null;
    case 'flip-summon': return event.nativeSummonConfirmed === true ? 'flip' : null;
    case 'field-source-change':
      return event.resolved === true && event.active === true && event.negated === false ? 'field' : null;
    case 'discard': return publicPileArrival(event)?.kind ?? null;
    case 'move': return movement(event);
    case 'swap': return publicBoardTransfer(event)?.kind ?? null;
    case 'shuffle':
    case 'reveal': {
      if (event.zoneType === 'deck' || event.zoneType === 'extra-deck') {
        const signal = publicDeckSignal(event);
        if (!signal) return null;
        return signal.kind + (signal.anchor.zoneType === 'extra-deck' ? '-extra' : '');
      }
      if (event.type === 'shuffle') return side(event.target) && event.zoneType === 'hand' ? 'shuffle' : null;
      return event.publicReveal === true ? 'reveal' : null;
    }
    case 'coin-toss':
    case 'dice-roll': {
      const coin = event.type === 'coin-toss';
      if (event.nativeRollConfirmed !== true || !side(event.target) || !Array.isArray(event.results)
        || !event.results.length || event.results.length > (coin ? 5 : 255)) return null;
      for (const n of event.results) {
        if (coin ? typeof n !== 'boolean' : !Number.isInteger(n) || n < 1 || n > 6) return null;
      }
      return coin ? 'coin' : 'dice';
    }
    case 'hand-result':
      return event.nativeHandConfirmed === true && [1, 2, 3].includes(event.player) && [1, 2, 3].includes(event.opponent)
        ? 'hand-result' : null;
    case 'native-phase':
      if (event.nativePhaseConfirmed !== true) return null;
      if (event.phase === 'battle' && event.battleStep === 'start') return 'battle';
      return event.phase === 'end' ? 'end-phase' : null;
    case 'native-victory':
      if (event.nativeVictoryConfirmed !== true) return null;
      return event.winner === 'player' ? 'win' : event.winner === 'opponent' ? 'loss' : event.winner === 'draw' ? 'tie' : null;
    default: return null;
  }
}

function panFor(event) {
  if (event.type === 'discard') return event.target === 'player' ? .68 : -.68;
  const owner = event.to?.owner ?? event.target;
  if (!side(owner)) return 0;
  const zone = event.to?.zoneType ?? event.zoneType;
  if (event.type === 'move' || event.type === 'shuffle' || event.type === 'reveal') {
    // The Extra Deck is on the opposite side of the playmat to the Graveyard.
    const sign = owner === 'player' ? 1 : -1;
    if (zone === 'extra-deck') return -.68 * sign;
    if (zone === 'graveyard' || zone === 'deck') return .68 * sign;
    if (zone === 'banished') return .53 * sign;
  }
  if (zone === 'main' || zone === 'spell' || zone === 'extra') {
    const index = event.to?.zoneIndex ?? event.zoneIndex;
    if (Number.isInteger(index) && index >= 0) {
      if (zone === 'extra' && index <= 1) return (index - .5) * .72;
      if (zone !== 'extra' && index <= 4) return (index - 2) * (owner === 'player' ? .35 : -.35);
    }
  }
  return owner === 'player' ? .33 : -.33;
}

export function resolveDuelSoundCue(event) {
  if (!event || event.private || event.hidden || event.faceDown || event.isHidden || event.isSetFaceDown || event.type === 'inspect') return null;
  if (event.type === 'toggle-position' || (event.type === 'move' && event.nativeMaterial)) {
    if (event.type === 'toggle-position' && event.publicReveal === true && event.nativePositionChange === true
      && event.hidden === false && event.faceDown === false && side(event.target)
      && ['main','extra'].includes(event.zoneType)) return { id:'reveal',pitch:1,pan:panFor(event) };
    const signal = publicMonsterSignal(event);
    if (!signal) return null;
    return { id:signal.kind, pitch:1, pan:panFor({to:signal.anchor}) };
  }
  if (event.type === 'native-mass-destruction' || event.type === 'native-mass-move' || event.type === 'native-field-return') {
    const result = publicGroupResult(event);
    if (!result) return null;
    // One impact per confirmed destination, centred on the affected side.
    let balance = 0, count = 0;
    for (const slot of result.slots) {
      count += slot.count ?? 1;
      balance += (slot.owner === 'player' ? 1 : -1) * (slot.count ?? 1);
    }
    return { id:'mass-'+result.profile, pitch:1, pan:.33*balance/count };
  }
  if (event.type === 'xyz-transfer' || event.type === 'token-use' || event.type === 'token-departure') {
    const signal = publicBoardEffect(event);
    return signal && { id:signal.kind, pitch:1, pan:panFor({ to:signal.anchor }) };
  }
  const id = cueId(event);
  if (!id) return null;
  // The same short motif rises with each link, then retraces it in reverse.
  const pitch = id === 'link' || id === 'resolve' ? 2 ** (Math.min(event.linkNumber - 1, 7) / 6) : 1;
  return { id, pitch, pan: panFor(event) };
}

// Original, sample-free motifs. Each voice is [onset ms, Hz, duration ms,
// optional final Hz, optional waveform]. The audio clock handles all timing.
const phrases = {
  'mass-soul-release': [[0,244,468,1330,'triangle'],[98,355,490,1890],[234,862,305,2118]],
  'mass-big-burn': [[0,203,286,38,'triangle'],[44,1582,114,52],[108,546,363,65,'triangle']],
  'mass-fiend-comedian': [[0,1460,137,156],[79,179,187,980,'triangle'],[184,1280,316,74]],
  'mass-drowning-mirror': [[0,498,482,64],[122,205,182,1182],[274,875,346,107,'triangle']],
  'mass-escape-device': [[0,153,131,1174,'triangle'],[86,1250,188,198],[218,199,155,48]],
  'mass-mass-production': [[0,195,118,64,'triangle'],[73,385,146,101],[151,313,240,1728]],
  'mass-salvage': [[0,138,248,790],[82,271,173,1644],[239,531,163,1977]],
  'mass-recurring-nightmare': [[0,98,433,295,'triangle'],[96,818,224,174],[251,203,231,639]],
  'mass-recycling-batteries': [[0,637,73,1777],[75,111,113,407,'triangle'],[172,728,205,2065]],
  'mass-forces-darkness': [[0,78,374,182,'triangle'],[25,623,246,66],[210,322,227,861]],
  'mass-backup-soldier': [[0,240,137,123],[64,406,161,188,'triangle'],[136,441,223,1574]],
  'mass-beckoning-light': [[0,358,406,1287],[74,588,396,1983],[149,1246,311,2399]],
  'mass-aquamirror-cycle': [[0,492,113,145],[70,215,304,1371],[162,419,253,1881]],
  'mass-de-synchro': [[0,1882,329,301],[65,2206,281,583],[154,211,172,49,'triangle']],
  'mass-de-fusion': [[0,1045,384,145],[33,262,331,1518],[244,124,187,52,'triangle']],
  'mass-compulsory-evacuation': [[0,137,193,1110,'triangle'],[58,317,251,1817],[203,1105,97,362]],
  'mass-extra-recall': [[0,380,278,1688],[84,739,246,173],[248,173,163,43,'triangle']],
  'mass-burial-return': [[0,1255,226,425],[82,806,253,123],[241,258,198,66,'triangle']],
  'mass-miracle-dig': [[0,355,148,49,'triangle'],[72,579,104,181],[133,1058,307,244]],
  'mass-leanchoilia': [[0,411,177,167],[56,535,268,98],[170,778,272,124,'triangle']],
  'mass-bright-future': [[0,1600,246,812],[81,1903,197,517],[153,788,299,95]],
  'mass-fortunes-future': [[0,716,304,230],[110,2003,332,566],[230,438,261,116]],
  'mass-primal-seed': [[0,125,405,786],[54,404,217,1101],[193,545,261,1560,'triangle']],
  'mass-chaos-seed': [[0,292,290,932,'triangle'],[85,1103,164,361],[168,487,317,1783]],
  'mass-acquisitiveness': [[0,952,241,192],[83,341,175,914,'triangle'],[165,873,310,201]],
  'mass-mixed-return': [[0,154,365,1056],[8,1538,260,321,'triangle'],[221,496,302,1633],[279,857,249,1997,'triangle']],
  'mass-revival-pair': [[0,185,246,720],[97,347,306,1248,'triangle'],[184,677,357,1554]],
  'mass-revival-wave': [[0,157,320,821],[61,388,309,1278],[146,506,410,1421,'triangle'],[245,1054,302,1813]],
  'mass-field-release': [[0,290,285,1630,'triangle'],[95,1414,223,440],[183,976,205,1725]],
  'mass-field-wave': [[0,195,404,1280],[39,244,385,1762,'triangle'],[153,1382,216,510],[286,777,283,1814]],
  'mass-field-reentry': [[0,1661,248,316],[62,511,265,1311,'triangle'],[181,1012,163,804]],
  'mass-release-extra': [[0,1952,210,405],[77,508,258,1313],[191,1373,200,112,'triangle']],
  'mass-pot-avarice': [[0,199,266,802],[122,492,312,158,'triangle'],[323,156,132,54]],
  'mass-jar-avarice': [[0,338,328,1083],[141,766,210,203],[261,217,217,56,'triangle']],
  'mass-transmigration': [[0,1440,284,250],[115,297,321,1615],[276,442,233,165,'triangle']],
  'mass-benevolence': [[0,203,190,542],[113,780,183,376],[264,579,270,1205]],
  'mass-hidden-spellbook': [[0,1106,122,490],[52,904,146,416],[104,811,179,186],[233,309,138,52,'triangle']],
  'mass-trunade': [[0,193,375,817,'triangle'],[83,299,342,983],[213,1550,151,519]],
  'mass-hey-trunade': [[0,277,187,1152],[96,345,213,1471,'triangle'],[290,1244,155,694]],
  'mass-storming-mirror': [[0,1640,190,224],[87,156,460,1340],[165,376,450,1578,'triangle']],
  'mass-retreat': [[0,830,125,625],[115,637,107,512],[213,443,276,987,'triangle']],
  'mass-dark-mirror': [[0,940,470,62],[67,548,379,71,'triangle'],[309,151,321,42]],
  'mass-system-down': [[0,1388,82,312],[95,976,84,219],[189,544,371,66,'triangle']],
  'mass-over-capacity': [[0,127,171,863,'triangle'],[91,1291,120,143],[184,744,216,72]],
  'mass-sword-flash': [[0,390,110,2115],[61,1603,308,140,'triangle'],[218,538,234,86]],
  link: [[0, 392, 91, 494, 'triangle'], [40, 784, 162], [45, 1175, 99]],
  resolve: [[0, 720, 72, 1150, 'triangle'], [39, 1140, 156, 520], [84, 438, 152, 422]],
  'activation-negated': [[0, 932, 101, 233, 'triangle'], [53, 207, 141, 98], [18, 1230, 48, 147, 'square'], [90, 139, 149, 69, 'triangle']],
  'effect-negated': [[0, 659, 88, 442], [74, 660, 87, 427, 'triangle'], [119, 277, 128, 185, 'triangle']],
  'attack-negated': [[0, 98, 85, 740, 'triangle'], [30, 831, 153, 139, 'triangle'], [52, 440, 180, 110]],
  halt: [[0, 330, 97, 165], [85, 247, 140, 123]],
  replay: [[0, 415, 73], [58, 622, 99], [134, 932, 184, 988]],
  cost: [[0, 659, 68, 330, 'triangle'], [66, 440, 92, 220, 'triangle'], [140, 220, 131, 165]],
  recover: [[0, 440, 212], [65, 554, 225], [126, 659, 253], [189, 988, 320]],
  'lp-set': [[0, 330, 150], [55, 494, 134], [135, 330, 132]],
  'counter-add': [[0, 988, 61, 1319], [28, 1568, 103]],
  'counter-remove': [[0, 1047, 65, 784], [29, 523, 87]],
  target: [[0, 932, 52], [46, 1397, 62]],
  release: [[0, 740, 133, 220]],
  equip: [[0, 175, 93, 698, 'triangle'], [49, 698, 136], [62, 1047, 112]],
  flip: [[0, 262, 135, 1047, 'triangle'], [89, 784, 202], [115, 1175, 211]],
  field: [[0, 147, 388, 294, 'triangle'], [58, 370, 356], [128, 554, 341], [180, 880, 398]],
  // A detuned swirl collapses to a low pulse at the closing of the portal.
  banish: [[0, 880, 440, 110], [23, 932, 427, 116], [162, 440, 378, 55, 'triangle'], [490, 146, 174, 55]],
  // A falling bronze toll, distinct from the short flick and tap of a discard.
  graveyard: [[0, 622, 302, 294], [14, 311, 422, 147, 'triangle'], [134, 147, 374, 73], [238, 220, 410, 196]],
  discard: [[0, 1397, 81, 294, 'triangle'], [26, 988, 88, 247, 'triangle'],
    [179, 330, 96, 82, 'triangle'], [201, 196, 206, 98]],
  'extra-return': [[0, 247, 120, 494], [74, 370, 156, 740, 'triangle'], [159, 740, 245, 988], [199, 1109, 265]],
  'xyz-transfer': [[0,1220,170,380,'triangle'],[114,367,243,1250],[269,1440,161,1100]],
  relocate: [[0, 196, 139, 392, 'triangle'], [96, 294, 143, 659], [242, 784, 146, 659]],
  control: [[0, 294, 256, 587, 'triangle'], [72, 330, 210, 659], [219, 587, 216, 880], [308, 1175, 225]],
  swap: [[0, 294, 264, 880, 'triangle'], [6, 880, 267, 294], [231, 440, 187], [264, 659, 228]],
  shuffle: [0, 33, 64, 93, 122].map((t, i) => [t, 629 + i * 88, 39, 175, 'triangle']),
  'shuffle-extra': [0, 37, 71, 137, 171, 208].map((t, i) => [t, 1319 - i * 110, 64, 330, 'triangle']),
  reveal: [[0, 523, 142, 784], [80, 1047, 245], [141, 1319, 206]],
  'reveal-extra': [[0, 659, 145, 988, 'triangle'], [113, 988, 219], [186, 1319, 239], [241, 1976, 213]],
  'stance-attack': [[0, 196, 141, 587, 'triangle'], [62, 294, 188, 880], [174, 880, 221]],
  'stance-defense': [[0, 659, 154, 330], [71, 494, 194, 247, 'triangle'], [184, 165, 216, 110]],
  'mass-raigeki': [[0, 1740, 64, 105, 'triangle'], [50, 1215, 96, 93], [105, 149, 266, 47, 'triangle']],
  'mass-dark-hole': [[0, 433, 483, 41], [30, 881, 403, 66, 'triangle'], [270, 178, 262, 31]],
  'mass-feather-duster': [[0, 373, 225, 1253], [49, 622, 264, 1965], [137, 976, 230, 315]],
  'mass-lightning-storm': [[0, 1705, 61, 110, 'triangle'], [73, 1982, 98, 117, 'triangle'], [158, 238, 323, 39]],
  'mass-heavy-storm': [[0, 124, 311, 708, 'triangle'], [80, 182, 322, 653], [220, 488, 244, 83]],
  'mass-mirror-force': [[0, 874, 129, 1581], [92, 1756, 223, 355], [99, 2317, 298, 383, 'triangle']],
  'mass-torrential-tribute': [[0, 159, 267, 485], [30, 98, 386, 768], [191, 669, 280, 117, 'triangle']],
  'mass-burst-stream': [[0, 370, 245, 1630], [52, 784, 223, 1830], [193, 540, 293, 51, 'triangle']],
  'mass-dark-magic-attack': [[0, 151, 335, 409], [70, 648, 273, 240], [211, 194, 237, 64, 'triangle']],
  'mass-burning-attack': [[0, 492, 143, 1112, 'triangle'], [104, 1512, 232, 97], [162, 312, 262, 51]],
  'mass-burning-magic': [[0, 266, 289, 1143], [0, 1326, 273, 243], [218, 421, 318, 61, 'triangle']],
  'mass-lightning-vortex': [[0, 294, 184, 1141], [115, 1508, 177, 80, 'triangle'], [245, 142, 236, 45]],
  'mass-needle-ceiling': [0,29,53,84].map((t,i) => [t,1913-i*217,87,243,'triangle']),
  'mass-catastrophe': [[0, 87, 320, 49, 'triangle'], [69, 211, 181, 78], [173, 176, 261, 43]],
  'mass-final-destiny': [[0, 1211, 295, 141], [174, 280, 264, 52, 'triangle'], [309, 138, 276, 37]],
  'token-tribute': [[0, 214, 240, 95, 'triangle'], [70, 428, 258, 1070]],
  'token-cost': [[0, 633, 76, 182, 'triangle'], [92, 495, 163, 91, 'triangle']],
  'token-release': [[0, 228, 172, 705], [33, 598, 237, 1104]],
  'token-departure': [[0, 926, 203, 191], [42, 801, 292, 105]],
  'token-link': [[0, 302, 65, 690, 'triangle'], [62, 543, 56, 912], [124, 702, 164, 1253]],
  'token-synchro': [[0, 1024, 278, 736], [0, 415, 278, 736], [182, 1472, 147, 1472]],
  'token-fusion': [[0, 181, 331, 562, 'triangle'], [0, 906, 331, 562, 'triangle']],
  'token-ritual': [[0, 288, 393, 276], [48, 1152, 348, 1104], [124, 1728, 262, 1656]],
  'xyz-attach': [[0, 330, 220, 659, 'triangle'], [62, 988, 206, 659], [170, 1319, 314], [220, 659, 247]],
  'xyz-detach': [[0, 1319, 140, 988], [56, 659, 265, 330, 'triangle'], [157, 494, 378, 123]],
  coin: [[0, 1319, 184, 1568], [26, 1976, 125], [152, 1568, 178], [179, 2349, 145]],
  dice: [0, 40, 91, 148, 216].map((t, i) => [t, 449 - i * 39, 49, 110 + i * 8, 'triangle']),
  'hand-result': [[0, 220, 72, 147, 'triangle'], [91, 220, 72, 147, 'triangle'], [191, 659, 164]],
  battle: [[0, 147, 170, 110, 'triangle'], [91, 220, 128, 165], [139, 294, 184, 330, 'triangle']],
  'end-phase': [[0, 554, 192], [99, 370, 273], [177, 277, 342], [184, 185, 442, 185, 'triangle']],
  win: [[0, 294, 238], [92, 440, 245], [176, 554, 315], [266, 740, 410], [340, 880, 515]],
  loss: [[0, 330, 225], [109, 277, 239], [223, 220, 285], [353, 165, 411, 147, 'triangle']],
  tie: [[0, 330, 203], [106, 494, 210], [219, 370, 220], [327, 330, 342]]
};

export const DUEL_SOUND_IDS = Object.freeze(Object.keys(phrases));

export function synthesizeDuelSound(ctx, output, { id, pitch }, time) {
  const phrase = phrases[id];
  const level = .105 / Math.sqrt(phrase.length);
  for (const [offset, frequency, duration, end = frequency, type = 'sine'] of phrase) {
    const start = time + offset / 1000, finish = start + duration / 1000;
    const source = ctx.createOscillator(), envelope = ctx.createGain();
    source.type = type;
    source.frequency.setValueAtTime(frequency * pitch, start);
    if (frequency !== end) source.frequency.exponentialRampToValueAtTime(end * pitch, finish);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(level, start + .005);
    envelope.gain.exponentialRampToValueAtTime(.0001, finish - .003);
    envelope.gain.linearRampToValueAtTime(0, finish);
    source.connect(envelope);
    envelope.connect(output);
    source.start(start);
    source.stop(finish);
  }
}
