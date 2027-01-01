// Small original arpeggios. The live event's procedure is authoritative:
// a monster returning from the GY does not repeat its printed procedure.
const chords = {
  special: ['sine', .084, [262, 392, 523, 784]],
  tribute: ['triangle', .142, [98, 147, 294, 392]],
  fusion: ['triangle', .085, [196, 588, 247, 494, 330, 392]],
  synchro: ['sine', .069, [330, 494, 659, 988, 1318]],
  xyz: ['triangle', .104, [294, 220, 147, 440, 880]],
  link: ['square', .072, [523, 784, 659, 1046]],
  ritual: ['sine', .134, [220, 330, 415, 659, 830]],
  pendulum: ['triangle', .092, [392, 784, 440, 880, 494, 988]],
  revival: ['sine', .109, [196, 294, 392, 587, 784]]
};

export const SUMMON_ARPEGGIOS = Object.freeze(Object.keys(chords));

export function synthesizeSummon(ctx, output, type) {
  if (!Object.hasOwn(chords, type)) return false;
  const [wave, step, notes] = chords[type];
  const now = ctx.currentTime;
  notes.forEach((hz, i) => {
    const start = now + i * step;
    const stop = start + (i === notes.length - 1 ? .37 : .23);
    const osc = ctx.createOscillator(), envelope = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, start);
    const peak = wave === 'square' ? .031 : .083;
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.linearRampToValueAtTime(peak, start + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, stop);
    osc.connect(envelope);
    envelope.connect(output);
    osc.start(start);
    osc.stop(stop + .005);
  });
  return true;
}

// Do not consult card text, hidden identifiers or a later occupant.
export function publicSummonSound(event) {
  if (event?.type !== 'summon' || event.nativeReturnGrouped === true || event.nativeSummonConfirmed !== true || event.negated
      || event.private || event.hidden || event.faceDown || !event.card || event.card.isSetFaceDown) return null;
  const type = event.summonType;
  if (type === 'special' && event.nativeRevivalConfirmed === true
      && event.revivalFrom?.zoneType === 'graveyard') return 'revival';
  return Object.hasOwn(chords, type) && type !== 'revival' ? type : 'normal';
}
