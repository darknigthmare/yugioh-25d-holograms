// Original heraldic artwork for proxy faces. The colour, filigree and motif
// are stable for a numeric passcode and never depend on a duel or draw.
import { spellSigil } from './sigil-spells.mjs';
import { trapSigil } from './sigil-traps.mjs';

const palettes = {
  spell: [
    ['#6affdb','#239de2','#0f485d'], ['#ffdc6d','#ff7740','#5b2230'],
    ['#7de5ff','#8376ff','#222f75'], ['#bbf961','#26ca86','#16422d'],
    ['#efc0ff','#ac6ffd','#522657'], ['#ffffb2','#40cdc7','#094454'],
    ['#7ef1f3','#00ad84','#024a41'], ['#ffb475','#f55288','#512340']
  ],
  trap: [
    ['#ff84d6','#b360ee','#5f194e'], ['#ff957c','#fa286d','#701735'],
    ['#ffcc68','#ec554d','#641e27'], ['#8caeff','#ec6aff','#402661'],
    ['#c680ff','#6a70f3','#3b165a'], ['#ffe09e','#fc70c5','#5b2347'],
    ['#90e3ff','#9266f0','#321e57'], ['#ff83a9','#cd4139','#571234']
  ]
};

function randomStream(id) {
  let n = Number(id) ^ 0x7b259189;
  return () => {
    n = (n + 0x6D2B79F5) | 0;
    let t = Math.imul(n ^ n >>> 15, 1 | n);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const repeat = (n, fn) => Array.from({ length:n }, (_, i) => fn(i)).join('');
const gradient = (id, colors, radial = false) => {
  const tag = radial ? 'radialGradient' : 'linearGradient';
  return '<' + tag + ' id="' + id + '"' + (radial ? '' : ' x2="35%" y2="100%"') + '>'
    + colors.map((c,i) => '<stop offset="' + i/(colors.length-1) + '" stop-color="' + c + '"/>').join('')
    + '</' + tag + '>';
};

export function sigilArt(card) {
  const rng = randomStream(card.id);
  const set = palettes[card.card_type];
  const [a,b,dark] = set[Math.floor(rng()*set.length)];
  const light = '#fffcec', gold = '#ffcc5d', ink = '#0b0c23';
  const context = { ...card, rng, a, b, dark, gold, light, ink };
  const { motif, svg } = (card.card_type === 'spell' ? spellSigil : trapSigil)(context);
  if (!motif || !svg || /(?:NaN|Infinity|undefined|<script|<image|<foreignObject|href=)/i.test(svg))
    throw new Error('Invalid drawing for ' + card.id);
  const defs = gradient('metal', ['#fff4bc','#fabe53','#87451b','#ffe995','#fff8e0','#a2532b'])
    + gradient('gem', [light,a,b,dark]) + gradient('pearl',['#ffffff','#e4f5ff','#7b8ab0','#edf6ff'])
    + gradient('night',[a,dark,ink,'#06091a'],true)
    + gradient('ray',[light,b,dark]) + gradient('edge',[light,a,b,dark]);
  const unit = () => Math.floor(rng()*320);
  const swirl = Math.floor(360*rng()), count = 6 + Math.floor(rng()*8);
  const halo = repeat(count, i => {
    const width = 8+Math.floor(rng()*44), offset = Math.floor(rng()*39);
    return '<path d="M160 160 Q' + (153-offset) + ' 121 ' + (125-width) + ' -62 L'
      + (158+width) + ' -53 Q145 120 160 160Z" transform="rotate('+(360*i/count+swirl)
      +' 160 160)" fill="url(#ray)" opacity="' + (.12+rng()*.28).toFixed(2) + '"/>';
  });
  const stars = repeat(62, i => {
    const x=unit(),y=unit(),r=(.4+1.8*rng()).toFixed(1);
    if (i%9) return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(i%2?a:light)+'"/>';
    return '<path transform="translate('+x+' '+y+') scale(' + r + ')" d="M0 -8 L1 -1 5 0 1 1 0 8 -1 1 -5 0 -1 -1Z" fill="'+light+'"/>';
  });
  const n = 6 + Math.floor(rng()*5);
  const ring = repeat(n, i => '<path transform="rotate('+(i*360/n+swirl)+' 160 160)" d="M160 7L165 19 160 29 155 19Z M150 20L134 26 123 23Z M170 20L186 26 197 23Z"/>');
  const frame = repeat(4,i=>'<g transform="rotate('+90*i+' 160 160)"><path d="M3 77 L3 3 H77 L55 8 H8 V55Z M13 39V13H39L25 18 18 25Z"/><path d="M23 30L32 21 44 19 33 30Z" fill="'+a+'"/></g>');
  const background = '<rect width="320" height="320" fill="url(#night)"/>'+halo
    + '<g fill="none" stroke="'+a+'" opacity=".42"><circle cx="160" cy="160" r="140" stroke-width="1.3"/>'
    + '<circle cx="160" cy="160" r="135" stroke-dasharray="'+(8+n)+' 3 2 3" stroke-width="3"/>'
    + '<circle cx="160" cy="160" r="112" opacity=".4"/></g>'
    + '<g fill="url(#edge)" opacity=".84">'+ring+frame+'</g><g opacity=".78">'+stars+'</g>';
  const root = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><defs>'+defs+'</defs>';
  return { motif, artwork: root+background+'<g stroke-linejoin="round" stroke-linecap="round">'+svg+'</g></svg>' };
}
