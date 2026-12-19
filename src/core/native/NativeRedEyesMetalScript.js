// SPDX-License-Identifier: AGPL-3.0-or-later
// Derived at runtime from Project Ignis official/c88264988.lua (pre-errata).
// The pinned archive has no c88264978.lua for the ordinary card in cards.cdb.
import { nativeSourceSha256 } from './NativeSourceIntegrity.js';

export const RED_EYES_METAL = Object.freeze({
  filename: 'c88264978.lua',
  source: 'c88264988.lua',
  originalSha256: 'af633558a4efc2bed9348a9c0a2b3e7ad7bd60ab5aaae4a4cb9499c16b380a0b',
  effectiveSha256: '371cc26542f51f93611b880aee6dc5cb100aa12b8d052109552d1702413a0079'
});

// Read under the actual card number so GetID(), effect descriptions and
// shared per-name limits all refer to the printed card, never the old variant.
export function nativeRedEyesMetalScript(scripts) {
  const original = scripts.get(RED_EYES_METAL.source) ?? scripts.get('official/' + RED_EYES_METAL.source);
  if (typeof original !== 'string' || nativeSourceSha256(original) !== RED_EYES_METAL.originalSha256) return null;
  const effective = original.replace('pre-errata', 'local erratum for c88264978')
    // The hand procedure counts successful Summons. The ignition effect
    // counts uses, even when negated. Each restriction spans all copies.
    .replace('e1:SetRange(LOCATION_HAND)', 'e1:SetRange(LOCATION_HAND)\n\te1:SetCountLimit(1,id,EFFECT_COUNT_CODE_OATH)')
    .replace('e2:SetCountLimit(1)', 'e2:SetCountLimit(1,{id,1})')
    // Ask the core how many zones are usable after banishing THIS Dragon.
    .replace('s.spfilter(c,ft)', 's.spfilter(c,tp)')
    .replace('(ft>0 or c:GetSequence()<5)', 'Duel.GetMZoneCount(tp,c)>0')
    .replace('\tlocal ft=Duel.GetLocationCount(tp,LOCATION_MZONE)\n', '')
    .replace('0,nil,ft)', '0,nil,tp)')
    .replace('return ft>-1 and #rg>0 and ', 'return ')
    .replace('0,nil,Duel.GetLocationCount(tp,LOCATION_MZONE))', '0,nil,tp)');
  if (nativeSourceSha256(effective) !== RED_EYES_METAL.effectiveSha256) {
    throw new Error('Red-Eyes Darkness Metal Dragon local script SHA-256 mismatch');
  }
  return effective;
}
