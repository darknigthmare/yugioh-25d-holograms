// Compact sound scores for the public projectile motifs. Frequencies are
// in Hz. Each sound has a moving fundamental and a shorter delayed accent.
// Separate from confirmed damage, recovery and chain feedback.
const scores = {
  // wave, starting Hz, ending Hz, duration, accent wave, accent Hz, end Hz, delay
  impact: ['triangle', 295, 44, .29, 'square', 163, 62, .025],
  blade: ['sawtooth', 1540, 198, .18, 'sine', 2430, 1830, .057],
  pincer: ['square', 423, 133, .115, 'triangle', 630, 110, .115],
  'dragon-burst': ['sawtooth', 115, 448, .44, 'triangle', 784, 124, .084],
  'dragon-flame': ['sawtooth', 268, 52, .48, 'sawtooth', 449, 76, .067],
  'cyber-beam': ['sawtooth', 1320, 127, .37, 'sine', 2010, 258, .052],
  'dark-magic': ['triangle', 129, 543, .48, 'sine', 408, 155, .095],
  'time-magic': ['triangle', 749, 749, .12, 'sine', 1123, 1123, .164],
  lightning: ['square', 972, 106, .134, 'sawtooth', 1910, 120, .121],
  'spark-bolt': ['square', 1560, 320, .091, 'sine', 720, 1862, .084],
  'lightning-storm': ['sawtooth', 1810, 78, .234, 'square', 360, 60, .166],
  raigeki: ['square', 834, 62, .203, 'sawtooth', 1440, 131, .13],
  'dark-hole': ['sine', 447, 49, .469, 'triangle', 174, 45, .114],
  'heavy-storm': ['sawtooth', 127, 307, .481, 'triangle', 359, 80, .067],
  'feather-duster': ['sine', 574, 1232, .371, 'triangle', 1014, 521, .118],
  typhoon: ['triangle', 312, 768, .376, 'sine', 1150, 215, .111],
  water: ['sine', 167, 601, .18, 'sine', 320, 1040, .126],
  'torrential-tribute': ['triangle', 90, 385, .45, 'sine', 549, 144, .17],
  stardust: ['sine', 782, 1564, .45, 'sine', 1173, 2346, .131],
  'faith-light': ['sine', 660, 880, .433, 'triangle', 990, 1320, .142],
  search: ['sine', 554, 554, .183, 'sine', 832, 1109, .143],
  'mirror-force': ['triangle', 970, 485, .311, 'sine', 485, 970, .142],
  shield: ['triangle', 493, 740, .26, 'sine', 986, 740, .041],
  'sanctuary-protection': ['sine', 523, 523, .51, 'sine', 784, 784, .112],
  'ancient-forest-destruction': ['square', 212, 81, .166, 'triangle', 372, 71, .129],
  'temple-minds-eye': ['sine', 349, 698, .449, 'triangle', 523, 698, .161],
  revival: ['sine', 261, 783, .45, 'triangle', 392, 1046, .157],
  'spell-rune': ['triangle', 391, 784, .331, 'sine', 587, 1046, .089],
  'trap-rune': ['triangle', 621, 261, .27, 'square', 466, 155, .12],
  moon: ['sine', 659, 329, .477, 'sine', 988, 494, .073],
  shatter: ['square', 1478, 413, .167, 'triangle', 2220, 535, .049]
};

export const ATTACK_SOUND_IDS = Object.freeze(Object.keys(scores));

export function synthesizeAttack(ctx, output, id) {
  if (!Object.hasOwn(scores, id)) return false;
  const [wave, start, end, seconds, overtone, high, low, delay] = scores[id];
  const now = ctx.currentTime;
  const voice = (type, from, to, at, duration, peak) => {
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
    const volume = type === 'square' || type === 'sawtooth' ? peak * .48 : peak;
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.linearRampToValueAtTime(volume, at + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    oscillator.start(at);
    oscillator.stop(at + duration + .005);
  };
  voice(wave, start, end, now, seconds, .129);
  voice(overtone, high, low, now + delay, Math.min(.31, seconds * .87), .068);
  return true;
}
