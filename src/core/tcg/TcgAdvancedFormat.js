import { getDeckCopyIdentity } from '../CardNameRules.js';
import {
  CURRENT_TCG_BANLIST_ID, TCG_ADVANCED_BANLIST_ENTRIES,
  TCG_ADVANCED_BANLIST_METADATA, TCG_DECK_COPY_ALIASES
} from './TcgAdvancedBanlistData.js';

import {
  CURRENT_TCG_BANLIST_ID as SEPTEMBER_TCG_BANLIST_ID,
  TCG_ADVANCED_BANLIST_METADATA as septemberMetadata,
  TCG_ADVANCED_BANLIST_ENTRIES as septemberEntries
} from './TcgSeptember2026.js';

export { CURRENT_TCG_BANLIST_ID, SEPTEMBER_TCG_BANLIST_ID, TCG_ADVANCED_BANLIST_METADATA };
export const TCG_FORMAT_SNAPSHOT_DATE = TCG_ADVANCED_BANLIST_METADATA.asOf;
export const TCG_SWISS_POLICY = Object.freeze({
  id: 'TCG_EU_SWISS', timeLimitMinutes: 50,
  sourceUrl: 'https://img.yugioh-card.com/eu/wp-content/uploads/2025/09/Official-KDE-E-Yu-Gi-Oh-TRADING-CARD-GAME-Tournament-Policy-Version-2.5.pdf',
  sourceSha256: '01b419dde56ac142c5f290758e5a48a443c50e309ba1486cb6ce34aeb95a175c',
  page: 44, unfinishedMatchResult: 'double_loss'
});

/** Printed passcodes and genuine permanent names share one copy identity.
 * This lookup is generated from trusted CDB rows. Object alias/name properties
 * never influence restrictions or allow an alternate illustration to bypass them. */
export function getTcgSnapshotCopyIdentity(cardOrId) {
  const rawId = typeof cardOrId === 'object' ? cardOrId?.id : cardOrId;
  let id = getDeckCopyIdentity(String(rawId ?? '').trim());
  const seen = new Set();
  while (TCG_DECK_COPY_ALIASES[id] && !seen.has(id)) {
    seen.add(id);
    id = TCG_DECK_COPY_ALIASES[id];
  }
  return id;
}

function indexRestrictions(entries) {
  const limits = new Map();
  for (const entry of entries) {
    for (const code of entry.codes) limits.set(getTcgSnapshotCopyIdentity(code), entry);
  }
  return limits;
}
const current = indexRestrictions(TCG_ADVANCED_BANLIST_ENTRIES);
const september = indexRestrictions(septemberEntries);

export function getTcgAdvancedRestriction(cardOrId, options = {}) {
  const identity = getTcgSnapshotCopyIdentity(cardOrId);
  const asOf = options.asOf ?? TCG_FORMAT_SNAPSHOT_DATE;
  const previous = asOf < TCG_ADVANCED_BANLIST_METADATA.effectiveDate;
  const metadata = previous ? septemberMetadata : TCG_ADVANCED_BANLIST_METADATA;
  const pending = (previous ? september : current).get(identity);
  // A list change delayed until publication does not confer regional eligibility.
  const entry = !previous && pending?.effectiveDate > asOf ? september.get(identity) : pending;
  if (entry?.effectiveDate > asOf && entry.status === 'Unlimited') {
    return { identity, copyLimit: 0, status: 'Forbidden', effectiveDate: entry.effectiveDate,
      source: metadata.sourceUrl };
  }
  return { identity, copyLimit: entry?.copyLimit ?? 3, status: entry?.status ?? 'Unlimited',
    effectiveDate: entry?.effectiveDate ?? metadata.effectiveDate,
    source: metadata.sourceUrl };
}

export function createCurrentTcgBanlist() {
  return createBanlist(TCG_ADVANCED_BANLIST_ENTRIES, TCG_ADVANCED_BANLIST_METADATA);
}

export function createSeptemberTcgBanlist() {
  return createBanlist(septemberEntries, septemberMetadata);
}

function createBanlist(entries, metadata) {
  const result = { forbidden: [], limited: [], semi_limited: [],
    metadata: { ...metadata } };
  const statusKey = { Forbidden: 'forbidden', Limited: 'limited', 'Semi-Limited': 'semi_limited' };
  for (const entry of entries) {
    const key = statusKey[entry.status];
    if (!key) continue;
    const identity = getTcgSnapshotCopyIdentity(entry.codes[0]);
    if (!result[key].includes(identity)) result[key].push(identity);
  }
  return result;
}
