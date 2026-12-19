// Public activation cues. These do not predict success, damage or negation.
// Notes are semitones above C4, relative times are seconds.
const effects = {
  normal:   ['#57f5dc', 8,  68, [0,7,12,16]],
  quick:    ['#96edff', 5, -32, [12,19,24]],
  field:    ['#b2fa77', 12, 21, [-5,0,7,14]],
  equip:    ['#ffd578', 4, 135, [7,2,14,19]],
  ritual:   ['#adbaff', 6, -80, [-12,-5,3,10,15]],
  sustain:  ['#67ffd9', 10, 90, [4,11,16,11]],
  snare:    ['#ff599e', 9, -65, [15,8,3,-4]],
  bind:     ['#ef8fff', 12, -108, [13,6,13,0]],
  counter:  ['#ffad67', 4, -176, [19,7,18,6]]
};
export const activationKinds = Object.freeze(Object.keys(effects));

export function activationKind(card) {
  if (!card || card.hidden || card.private || card.isHidden || card.isSetFaceDown) return null;
  if (card.card_type === 'trap') {
    return card.race === 'Counter' ? 'counter' : card.race === 'Continuous' ? 'bind' : 'snare';
  }
  if (card.card_type !== 'spell') return null;
  switch (card.race) {
    case 'Field': return 'field';
    case 'Quick-Play': return 'quick';
    case 'Equip': return 'equip';
    case 'Ritual': return 'ritual';
    case 'Continuous': return 'sustain';
    default: return 'normal';
  }
}

export function publicActivation(event) {
  if (!event || event.private || event.hidden || event.faceDown || event.type !== 'activate'
    || event.nativeChain !== true || !['player','opponent'].includes(event.target)
    || !['spell','field'].includes(event.zoneType) || !Number.isInteger(event.zoneIndex)
    || event.zoneIndex < 0 || event.zoneIndex > (event.zoneType === 'field' ? 0 : 4)
    || !Number.isInteger(event.linkNumber) || event.linkNumber < 1 || event.linkNumber > 255) return null;
  return activationKind(event.card);
}

export function playActivationNotes(ctx, output, kind) {
  if (!activationKinds.includes(kind)) return;
  const notes = effects[kind][3];
  const trap = ['bind','snare','counter'].includes(kind);
  const beat = kind === 'quick' || kind === 'counter' ? .032 : kind === 'ritual' ? .089 : .063;
  const now = ctx.currentTime;
  for (let i = 0; i < notes.length; i++) {
    const tone = ctx.createOscillator(), env = ctx.createGain();
    const t = now + beat * i, end = t + (trap ? .23 : .32);
    const hz = 261.63 * 2 ** (notes[i]/12);
    tone.type = trap ? 'triangle' : 'sine';
    tone.frequency.setValueAtTime(hz, t);
    tone.frequency.exponentialRampToValueAtTime(hz * (trap ? .84 : 1.025), end);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(.048,t+.006);
    env.gain.exponentialRampToValueAtTime(.0001,end-.005);
    env.gain.linearRampToValueAtTime(0,end);
    tone.connect(env);
    env.connect(output);
    tone.start(t);
    tone.stop(end);
  }
}

const running = new WeakMap();

export function showActivation(host, kind, motion = true) {
  if (!host || !activationKinds.includes(kind)) return;
  running.get(host)?.();
  const doc = host.ownerDocument;
  const [color, points, degrees] = effects[kind];
  const burst = doc.createElement('span');
  burst.setAttribute('aria-hidden','true');
  burst.className = 'st-burst';
  burst.dataset.effect = kind;
  burst.style.setProperty('--st-light', color);
  host.appendChild(burst);
  const remove = () => {
    if (running.get(host) === remove) running.delete(host);
    burst.remove();
  };
  running.set(host,remove);
  const reduced = !motion || doc.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !burst.animate) {
    doc.defaultView.setTimeout(remove, 380);
    return;
  }
  const duration = kind === 'quick' ? 440 : kind === 'ritual' ? 1060 : 740;
  const ring = doc.createElement('span');
  burst.appendChild(ring);
  for (let j = 0; j < points; j++) {
    const ray = doc.createElement('i');
    ray.style.transform = 'rotate(' + 360*j/points + 'deg)';
    ring.appendChild(ray);
  }
  const inward = ['counter','bind','snare'].includes(kind);
  const transform = (scale, t) => 'rotate('+degrees*t+'deg) scale('+scale+')';
  ring.animate([
    { transform:transform(inward ? 1.38 : .2, 0) },
    { transform:transform(.9, .55), offset:.56 },
    { transform:transform(inward ? .4 : 1.45, 1) }
  ], { duration, easing:'cubic-bezier(.14,.61,.37,1)', fill:'both' });
  const fade = burst.animate([{opacity:0},{opacity:1,offset:.16},{opacity:.85,offset:.56},{opacity:0}], duration);
  fade.onfinish = fade.oncancel = remove;
}

export function animateBoardActivation(board, event, motion) {
  const kind = publicActivation(event);
  if (!kind || !board || !event.card.id) return;
  const zone = board.querySelector(event.zoneType === 'field' ? '#' + event.target + '-field-zone'
    : '.' + event.target + '-s-zone[data-index="' + event.zoneIndex + '"]');
  const face = zone?.querySelector('.card-entity[data-card-visible="true"]');
  if (!face || face.dataset.id !== String(event.card.id) || face.dataset.cardType !== event.card.card_type
    || face.querySelector('.card-inner.face-down')) return;
  showActivation(face.querySelector('.card-front'),kind,motion);
}
