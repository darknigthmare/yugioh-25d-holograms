import { keepNativeHandTrap } from './NativeDisruptionStrategy.js';

// Public Field Zone coordinates per link. The native query exposes the chain
// but not its targets. Record neither card identities nor face-down contents.
export function createFieldTargetTracker() {
  const links = new Map();
  let collecting = null;
  return {
    observe(message, { OcgMessageType:M, OcgLocation:L }) {
      const link = message.chain_size;
      switch (message.type) {
        case M.CHAINING:
          if (link === 1) links.clear();
          collecting = Number.isInteger(link) && link > 0 ? link : null;
          if (collecting) links.set(collecting, 0);
          break;
        case M.BECOME_TARGET:
          if (!collecting) break;
          for (const ref of message.cards ?? []) {
            if (ref.location === L.SZONE && ref.sequence === 5 && ref.overlay_sequence == null
              && (ref.controller === 0 || ref.controller === 1)) {
              links.set(collecting, links.get(collecting) | (1 << ref.controller));
            }
          }
          break;
        case M.CHAINED:
        case M.CHAIN_SOLVING:
          collecting = null;
          break;
        case M.CHAIN_DISABLED:
        case M.CHAIN_NEGATED:
        case M.CHAIN_SOLVED:
          links.delete(link);
          if (link === collecting) collecting = null;
          break;
        case M.CHAIN_END:
        case M.NEW_TURN:
        case M.WIN:
          links.clear();
          collecting = null;
          break;
      }
    },
    targets(link) { return links.get(link) ?? 0; }
  };
}

const REASON_EFFECT = 0x40;
const REASON_REPLACE = 0x1000000;
const BLOCKOUT_CURTAIN = 53167658;
const CURTAIN_GY_EFFECT = (BigInt(BLOCKOUT_CURTAIN) << 20n) + 1n;

// The core sets STATUS_DESTROY_CONFIRMED before it offers destruction
// replacements. Only the AI's own Field is inspected. A different card
// may now occupy a targeted slot, or the effect may have no targets at all.
export function fieldProtectionState(ownField, confirmedFlag, targets) {
  const status = ownField?.nativeQuery?.status;
  const reason = ownField?.nativeQuery?.reason;
  // A prior replacement restores the saved reason immediately, but the
  // confirmed bit survives until all competing replacements have run.
  const byEffect = !Number.isInteger(reason) || (reason & (REASON_EFFECT | REASON_REPLACE)) === REASON_EFFECT;
  const threatened = confirmedFlag && Number.isInteger(status)
    ? Boolean(status & confirmedFlag) && byEffect : undefined;
  return { occupied:Boolean(ownField), threatened, targets };
}

// Multi-Universe and Autumn can save either player's Field. The core has
// already checked GY eligibility. Older queries without a status flag can
// still use the public targets recorded for the current link.
export function fieldProtectionChoice(prompt, field) {
  if (!field || prompt.controller !== prompt.player || prompt.location !== 16
    || prompt.overlay_sequence != null) return undefined;
  // Blockout Curtain's GY effect can only save the rival's cards. Its
  // on-field replacement for our own cards is a separate effect.
  if (prompt.code === BLOCKOUT_CURTAIN && (prompt.description === CURTAIN_GY_EFFECT
    || prompt.description === Number(CURTAIN_GY_EFFECT))) return false;
  if ((prompt.code !== 885016 && prompt.code !== 101403071)
    || (prompt.description !== 96n && prompt.description !== 96)) return undefined;
  if (!field.occupied) return false;
  if (typeof field.threatened === 'boolean') return field.threatened;
  return !field.targets || Boolean(field.targets & (1 << prompt.player));
}

const SANCTUARY = 65305978;
const ULCANIX = 44455560, PONIX = 90681088, BARONG = 69000994;

// The destruction-replacement hint (521) is shared by many unrelated Lua
// scripts. Retain only the controller of this exact accepted offer.
export function sanctuaryReplacementPlayer(prompt, response, constants) {
  if (prompt?.type !== constants.OcgMessageType?.SELECT_EFFECTYN ||
      response?.type !== constants.OcgResponseType?.SELECT_EFFECTYN || response.yes !== true ||
      prompt.location !== 8 || prompt.controller !== prompt.player || prompt.overlay_sequence != null ||
      prompt.code !== SANCTUARY || ![96,96n].includes(prompt.description)) return null;
  return prompt.player;
}

const NO_FIRE_SUMMON = new Set([
  42009836, 47084486, // Fossil Dyna and Vanity’s Fiend
  10963799, 19740112, 46145256, 73356503, 84478195 // non-FIRE Barrier Statues
]);

// Estimate only the follow-up, never replacement eligibility. The core
// already provided the list of FIRE cards and still enforces all effects.
export function sanctuaryRestrictions(runtime, field, player) {
  const Q = runtime?.constants?.OcgQueryFlags;
  const own = field?.players?.[player];
  let forbidden = !!runtime.turnEffects?.lancea?.();
  const result = {
    banish: !forbidden && !!runtime.turnEffects?.shifter?.(), noSearch: own?.deck_size === 0,
    noSummon: own?.deck_size === 0 || !!runtime.turnEffects?.usedUlcanix(player),
    full: own?.monsters?.slice(0, 5).filter(Boolean).length === 5
  };
  if (!Q?.STATUS || !Q.CODE || !Q.POSITION || typeof runtime.queryCard !== 'function') return result;
  for (const controller of [0, 1]) {
    const zones = field?.players?.[controller];
    for (const [location, slots] of [[4, zones?.monsters], [8, zones?.spells]]) {
      for (const [sequence, slot] of (slots ?? []).entries()) {
        if (![1, 4, 5].includes(slot?.position)) continue;
        const card = runtime.queryCard({ controller, location, sequence,
          flags: Q.CODE | Q.POSITION | Q.STATUS | (Q.ALIAS ?? 0) });
        if (!card?.isPublic || ![1, 4, 5].includes(card.position) || !(card.status & 0x400)
          || (card.status & 0x4000001)) continue; // disabled or forbidden
        if (location === 4) {
          const code = runtime.turnEffects?.activeCode(card, controller, sequence) ?? card.code;
          if (NO_FIRE_SUMMON.has(code) || (code === 72634965 && controller !== player)) result.noSummon = true;
          if (code === 61528025 || code === 94853057) result.banish = true;
          if (code === 71564252) result.noSearch = true;
        } else {
          if (card.code === 1149109) result.noSearch = result.noSummon = true; // Deck Lockdown
          if (card.code === 59305593) result.noSearch = true;
          if (card.code === 30459350) forbidden = true; // Imperial Iron Wall
          if (card.code === 30241314 || card.code === 81674782) result.banish = true;
        }
      }
    }
  }
  // A prohibition beats every redirect, independent of zone order.
  if (forbidden) result.banish = false;
  return result;
}

// Eligibility (including any changed attributes) belongs to the core.
// Prefer a useful destruction trigger to losing an attacker, then preserve
// hand responses. Resolve ties by printed combat power and offered order.
export function sanctuaryReplacementTarget(prompt, { selectionHint, sanctuaryPlayer, cardReader, sanctuaryRestrictions: locks = {} }) {
  if (sanctuaryPlayer !== prompt.player || ![521,521n].includes(selectionHint) ||
      prompt.min !== 1 || prompt.max !== 1 || prompt.can_cancel || typeof cardReader !== 'function' ||
      !Array.isArray(prompt.selects) || prompt.selects.length < 2) return null;
  if (!prompt.selects.every(ref => ref.controller === prompt.player && ref.overlay_sequence == null &&
      (ref.location === 2 || (ref.location === 4 && [1,4,5].includes(ref.position))) &&
      Number.isInteger(ref.code) && ref.code > 0)) return null;
  const ranked = prompt.selects.map((ref,index) => {
    const data = cardReader(ref.code);
    // Ulcanix may immediately summon Garunix. Ponix returns and Barong
    // searches next Standby Phase. No Deck contents are inspected.
    const freesZone = ref.location === 4 && ref.sequence < 5;
    const priority = !locks.banish && ref.code === ULCANIX && !locks.noSummon && (!locks.full || freesZone) ? 0
      : !locks.banish && ref.code === PONIX ? 1
      : !locks.banish && ref.code === BARONG && !locks.noSearch ? 2
      : keepNativeHandTrap(ref,cardReader) ? 4 : 3;
    const power = Math.max(0,data?.attack ?? 0,data?.defense ?? 0);
    return { index,priority,power };
  });
  ranked.sort((a,b) => a.priority - b.priority || a.power - b.power || a.index - b.index);
  return [ranked[0].index];
}
