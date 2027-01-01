import { club,inClub } from '../content/StarClub.js';
import { displays,allVenues, beaten, nextVenue, unlocked, outposts } from '../content/StarCircuit.js';
import { localStops, districtOf, summit } from '../content/StarTransit.js';
import { onBridge, onArcade, terraceAt, terraces, schools,docks,onPier,nearestDock,inValley } from '../content/StarWalkways.js';
import { valleys,aqueduct,valleyStops,nextLand,cleared,litSeals } from '../content/StarValley.js';
import { cafeTitle,clockBasin,clockCourt,clockGate,clockScreen,clockSquare,inClockCafe,inClockSquare } from '../content/StarClockSquare.js';
import { aquarium,aquariumGate,aquariumCourt,tank,lagoon,inAquarium } from '../content/StarAquarium.js';

const gold='#ffcb73',teal='#73fce6',dim='#73839e';
export function venueTitle(state,v){
  if(v.valley)return !unlocked(state,v)?'Trois épreuves requises':beaten(state,v)?'Pierre sertie':'Défi sans mise';
  if(v.site)return !unlocked(state,v)?'Trouver · '+v.site.souvenir:beaten(state,v)?'Défi remporté':'Défi sans mise';
  if(v.index<6)return state.fragments.includes(v.index)?'Fragment obtenu':'Fragment à gagner';
  return unlocked(state,v)?'Accès ouvert':v.index===6?'10 ★ et 6 fragments requis':'Gagner la demi-finale';
}

export function localGoal(state) {
  if(inAquarium(state.spot))return aquarium;
  if(inClockCafe(state.spot))return clockScreen;
  if(inClockSquare(state.spot))return clockSquare;
  if(inValley(state.spot))return nextLand(state);
  if(onPier(state.spot))return nearestDock(state.spot);
  const d=districtOf(state.spot);
  if(onArcade(state.spot))return schools[+(state.spot.x>0)];
  if(onBridge(state.spot))return terraces[+(state.spot.x>0)];
  if(inClub(state.spot))return displays.find(v=>v.deck===state.deck)||club;
  if(!d.index)return state.champion&&!state.dawn?summit:nextVenue(state);
  const challenge=outposts.find(v=>v.district===d.index&&!beaten(state,v));
  return challenge?(unlocked(state,challenge)?challenge:challenge.site):d.index===1&&state.champion?summit:d.station;
}

export function areaAt(p,near) {
  if(inAquarium(p))return near?.title||aquarium.title;
  if(inClockCafe(p))return cafeTitle;
  if(inClockSquare(p))return clockSquare.title;
  if(inValley(p)){
    if(near)return near.title;
    if(p.z<=-88.9)return aqueduct.title;
    if(p.z> -47)return p.x<0?'Passage des lanternes':'Passage des prismes';
    const basin=valleys.find(v=>Math.abs(p.x-v.x)<=12.5);
    return basin?'Vallée · '+basin.title:'Route des six Terrains';
  }
  if(onPier(p))return nearestDock(p).title;
  if(onArcade(p))return Math.abs(Math.abs(p.x)-33)<=8.7?schools[+(p.x>0)].title:'Galerie du club';
  if(onBridge(p))return terraceAt(p)?.title||(p.x<0?'Passerelle des lanternes':'Passerelle de verre');
  if(near)return near.title;
  if(inClub(p))return club.title;
  const d=districtOf(p);
  if(d.index)return d.index===1&&p.x>d.x+17.6?'Tour du dernier train':p.z>19?d.sites[1].title:d.title;
  return p.x>19?'Salle des horloges':p.x< -19?'Hall du musée':p.z< -19?'Dôme des finales':
    p.z< -8?'Boulevard des finales':'Place centrale';
}

export function radarZone(p) {
  if(inAquarium(p))return aquarium.x;
  if(inClockSquare(p))return clockSquare.x;
  if(inValley(p))return p.z> -47?54*Math.sign(p.x):Math.round(p.x/33)*33;
  if(onPier(p))return nearestDock(p).x;
  return onArcade(p)?33*Math.sign(p.x):inClub(p)?0:onBridge(p)?60*Math.sign(p.x):districtOf(p).x;
}
const glyph=(v,state,x)=>`<circle cx="${v.x-x}" cy="${v.z}" r="2" fill="${unlocked(state,v)?beaten(state,v)?teal:gold:dim}"/>`;
const ore=v=>'#'+v.hue.toString(16).padStart(6,'0');
const marine=`<g data-pin="aquarium" stroke-width=".58" stroke="#88cde4">
  <path d="M${aquariumGate.x-aquariumGate.halfWidth} ${aquariumGate.z}V19.24H${aquariumCourt.left}V${aquariumCourt.bottom}H${aquariumCourt.right}V${aquariumCourt.top}H-81.37V19.24H${aquariumGate.x+aquariumGate.halfWidth}V${aquariumGate.z}" fill="#244558"/>
  ${[tank,lagoon].map(({x,z,rx,rz})=>`<ellipse cx="${x}" cy="${z}" rx="${rx}" ry="${rz}" stroke="#aaddff" fill="#087797"/>`).join('')}
  <path d="M-91 35Q-89 31-86 33L-83 32L-84 34L-83 36L-86 35Q-89 37-91 35" fill="#b9fffa"/>
  <path d="M0 -2.2L2.2 0L0 2.2L-2.2 0Z" fill="${gold}" stroke="#201e36" transform="translate(${aquarium.x} ${aquarium.z})"/>
</g>`;
const dial=`<g data-pin="clock-square" stroke-width=".58" stroke="#90d5db">
  <path d="M${clockGate.x-clockGate.halfWidth} ${clockGate.z}V${clockCourt.top}H${clockCourt.left}V${clockCourt.bottom}H${clockCourt.right}V${clockCourt.top}H${clockGate.x+clockGate.halfWidth}V${clockGate.z}" fill="#244558"/>
  <path d="M75.5 42.6V39.5H69V48.3H75.5V45" fill="#624342"/>
  <path d="M70.4 42.6h2.49v2.21h-2.49Z M72.89 42.8h1v1.61h-1Z M70.1 45.63h3.8" stroke="#ffe0a2" stroke-width=".52" fill="none"/>
  <g transform="translate(${clockBasin.x} ${clockBasin.z})">
    <circle r="${clockBasin.r}" fill="#194358" stroke="#ffe0a2" stroke-width=".85"/>
    <path d="M0 -2.72V0L2.4 1.35" fill="none" stroke="#ffe0a2" stroke-linecap="round" stroke-width=".93"/>
  </g>
  <path d="M0 -2.2L2.2 0L0 2.2L-2.2 0Z" fill="${gold}" stroke="#201e36" transform="translate(${clockSquare.x} ${clockSquare.z})"/>
</g>`;
// All three maps use the same world coordinates. Place the runner after the
// scenery so the changing target route never hides the player's position.
function valleyFloor(state){
  return `<g stroke="#7abcbf" stroke-width=".58" fill="#204554">
    <path d="M-106.5 -93H106.5V-89H-106.5ZM-106.5 -63H106.5V-57H-106.5Z"/>
    ${[-54,54].map(x=>`<path d="M${x-3} -47v51h6v-51" />
      <rect x="${x-2.7}" y="-18" width="5.4" height="6" rx=".7" fill="#ff957e"/>`).join('')}
    ${valleys.map(v=>`<g transform="translate(${v.x} 0)">
      <path d="M-2.3 -89V-76H-12.5V-47H12.5V-76H2.3V-89" fill="#203948" stroke="${ore(v)}"/>
      <path d="M0 -70v23M-12.5 -60h25" stroke="${ore(v)}" opacity=".5"/>
      <path d="M0 -75l4 4-4 4-4-4Z" stroke="${ore(v)}" fill="${cleared(state,v)===3?teal:ore(v)}"/>
      ${v.steps.map((id,k)=>`<circle cx="${(k-1)*4.4}" cy="-51" r="1.42" stroke="none" fill="${state.seals?.includes(id)?teal:'#60738b'}"/>`).join('')}
    </g>`).join('')}
    <circle cy="-91" r="4.25" fill="${litSeals(state).size===6?teal:gold}" stroke="#183444" />
  </g>`;
}
const runner=`<path class="radar-line" stroke="#ffe9ae" stroke-width=".84" stroke-dasharray="1 1.2" fill="none"/>
  <g class="runner"><path d="M0 -6L-2.6 -.8L2.6 -.8Z" fill="#ffffff"/><circle r="2" fill="#fff" stroke="#227592" stroke-width=".72"/></g>`;
function stopsInStreet(visits,x,z,size){
  return visits.map(v=>`<path data-rival="${v.index}" d="M0 -1L1 0L0 1L-1 0Z" fill="#ff96cc" stroke="#35192f" stroke-width=".28"
     transform="translate(${x(v)},${z(v)}) scale(${size})"/>`).join('');
}
export function radar(state,visits=[]){
  const origin=radarZone(state.spot), d=districtOf(state.spot);
  if(inClockSquare(state.spot)||inAquarium(state.spot))return `<svg viewBox="-30 1 60 60" aria-hidden="true">
    <g transform="translate(${-origin})" stroke="#75afb8" stroke-width=".58" fill="#204554">
      <path transform="scale(${Math.sign(origin)} 1)" d="M50 8H70V8.15H102.4V-17.6H137.6V17.6H102.4V13.85H69.3V36.6H50Z"/>
      ${origin>0?dial:marine}
    </g>${stopsInStreet(visits,v=>v.x-origin,v=>v.z,2.25)}${runner}
  </svg>`;
  if(inValley(state.spot)){
    const bottom=state.spot.z> -47;
    return `<svg viewBox="-48 ${bottom?-70:-115} 96 96" aria-hidden="true">
      <g transform="translate(${-origin})">${valleyFloor(state)}
        ${bottom?`<path d="M-106 10H106" stroke="#5c898a" stroke-width="9"/>
          <rect x="${origin<0?-69:51}" y="3" width="18" height="30" fill="#275161" stroke="#78b8b8"/>`:''}
      </g>${runner}</svg>`;
  }
  const span=onBridge(state.spot)||Math.abs(origin)===60;
  const south=inClub(state.spot)||onPier(state.spot), court=onArcade(state.spot);
  const links=schools.map(v=>{
    const sign=Math.sign(v.x);
    return `<g transform="translate(${-origin}) scale(${sign} 1)">
      <path d="M12 28H24V21H42V28H51V32H42V40H24V32H12" fill="#204554" stroke="#7186a8"/>
      <circle cx="33" cy="25" r="2" fill="#f3bd83"/>
    </g>`;
  }).join('');
  const stops=span?[]:localStops(state.spot,state.champion);
  const quarter=`${state.champion&&d.index===1?'<path d="M17 3H19V6H29V-6H19V-3H17" fill="#192942" stroke="#7186a8"/>':''}
    <path d="M-18 17V-17H18V17H4V19H7V29H-7V19H-4V17Z" fill="#192942" stroke="#7186a8"/>
    <path d="M0 -15V24M0 2H${d.sites[0]?.x-d.x||0}" stroke="#8eb5df" stroke-width="1.1"/>`;
  return `<svg viewBox="${court?'-32 -2 64 64':south?'-34 4 68 68':span?'-52 -26 104 104':'-35 -34 70 70'}" aria-hidden="true">
    ${!d.index||span?links:''}
    <g fill="#18384b" stroke="#6b96ac" stroke-width=".58">
      ${court?'':span?'<path d="M-49 8H-10V3H10V8H49V14H10V37H-10V14H-49Z"/><path d="M-47 -16H47" stroke-dasharray="3,2"/><circle cx="0" cy="30" r="3" fill="#ffcd73"/>':
      `<path d="M${d.index?-Math.sign(origin)*17:-34} 11H${d.index?-Math.sign(origin)*34:34}" stroke-width="4"/>${d.index?quarter:`<path d="M-18 17V-17H-4V-29H4V-17H18V-4H29V4H18V17ZM-18 4H-29V-4H-18" fill="#192942"/>
        <path d="M-25 0H25M0 16V-24" stroke="#8eb5df" stroke-opacity=".5" stroke-width="1.1"/>`}`}
    </g>
    ${!d.index&&!span&&!court?`<path d="M-1.6 17V22H-13V47H13V22H1.6V17" fill="#192942" stroke="#7186a8"/>
    ${displays.map(v=>`<circle cx="${v.x}" cy="${v.z}" r="1.72" fill="${gold}"/>`).join('')}`:''}
    ${span||south?`<path d="${span?'M-3 36V49H3V36':'M-9 46V49H-7V46M7 46V49H9V46'}M-10 49H10V54H-10Z" fill="#396876" stroke="#75b7bc"/>
      <path d="M-3 55H3L1 56H-1Z" fill="#ffd4a5"/>`:''}
    ${allVenues.filter(v=>Math.abs(v.x-origin)<30).map(v=>glyph(v,state,origin)).join('')}
    ${stops.map(s=>`<rect x="${s.x-origin-2}" y="${s.z-2}" width="4" height="4" rx=".7" fill="${s.kind==='station'?'#ff8b76':state.discoveries.includes(s.id)?teal:gold}"/>`).join('')}
    ${span?`<path d="M${54*Math.sign(origin)-origin} -29V3" stroke="#7abcbf" stroke-width="4"/>`:''}
    ${origin?`<g transform="translate(${-origin})">${origin>0?dial:marine}</g>`:''}
    ${stopsInStreet(visits,v=>v.x-origin,v=>v.z,2.25)}
    ${runner}
  </svg>`;
}

function traceRoute(route,x,z){
  if(!route)return '';
  const {end,walks,ride,mode}=route;
  const point=p=>x(p)+' '+z(p);
  const steps=walks.map(points=>'M'+points.map(point).join('L')).join(' ');
  let link='';
  if(ride){
    const a=ride.start,b=ride.end;
    const d=mode==='sea'?`M${point(a)} Q${(x(a)+x(b))*.5} 277 ${point(b)}`:`M${point(a)} L${point(b)}`;
    link=`<path d="${d}" stroke="#062638" stroke-width="8"/>
      <path d="${d}" stroke="${mode==='sea'?teal:'#ff9c81'}" stroke-width="4" stroke-dasharray="9 6"/>
      ${[a,b].map(p=>`<circle cx="${x(p)}" cy="${z(p)}" r="5" fill="#17283c" stroke="white" stroke-width="2.5"/>`).join('')}`;
  }
  return `<g data-route="${mode}" fill="none" stroke-linejoin="round" stroke-linecap="round">
    ${link}
    ${steps?`<path d="${steps}" stroke="#001928" stroke-width="8.1"/>
      <path d="${steps}" stroke="#fff4c2" stroke-width="4"/>`:''}
    <path d="M0 -17L17 0 0 17 -17 0Z" transform="translate(${point(end)})"
      stroke="#091628" stroke-width="7"/>
    <path d="M0 -17L17 0 0 17 -17 0Z" transform="translate(${point(end)})"
      stroke="${gold}" stroke-width="4.3"/>
  </g>`;
}

export function atlas(state,route=null,visits=[]){
  const x=v=>360+v.x*2.35,z=v=>115+v.z*2.35;
  const districts=[[-120,'Port',1],[0,'Centre',0],[120,'Jardins',2]];
  const routes=Array.from({length:34},(_,i)=>`M${i*23-41} 238l117 -244`).join(' ');
  return `<div class="city-atlas">
    <svg viewBox="0 -138 720 404" aria-hidden="true">
      <path d="${routes}" fill="none" stroke="#69cdda" opacity=".047" stroke-width="9"/>
      <g transform="translate(360 115) scale(2.35)">${valleyFloor(state)}</g>
      <path d="M54 141H670" stroke="#4e797e" stroke-width="15"/>
      <path d="M54 141H670" stroke="#ffe3a2" stroke-width="1.4" stroke-dasharray="6 4"/>
      ${districts.map(([centre,title,id])=>`<g transform="translate(${x({x:centre})},115)">
        <path d="${id?'M-42 -42H42V42H14V66H-14V42H-42Z':'M-42 -42H-14V-67H14V-42H42V-10H67V10H42V42H5V51H31V111H-31V51H-5V42H-42V10H-67V-10H-42Z'}" fill="#244558" stroke="#7abcbf" stroke-width="1.1"/>
        <path d="M-33 -35H33V35H-33ZM-30 0H30M0 -26V39" stroke="#96d4d7" opacity=".3" fill="none"/>
        <text y="-80" text-anchor="middle" fill="#ffe2a8" font-size="24" font-family="Georgia,serif">${title}</text></g>`).join('')}
      ${schools.map(v=>`<g transform="translate(${x(v)},185)">
        <path d="M-42 0H42" stroke="#559cae" stroke-width="9"/>
        <rect x="-20" y="-19" width="40" height="43" rx="4" fill="#224256" stroke="#7abcbf"/>
        <path d="M0 -15L9 -6L0 3L-9 -6Z" fill="#ffb96a"/>
        <text y="41" text-anchor="middle" fill="#ffddab" font-size="16">${v.x<0?'Origines':'Extra'}</text>
      </g>`).join('')}
      <path d="M76 80H644" stroke="#e49b85" stroke-width="3" stroke-dasharray="5 3"/>
      <path d="M219 248Q289 271 360 248Q430 271 501 248" stroke="#71e9ee" stroke-width="2.5" stroke-dasharray="6 4" fill="none"/>
      ${docks.map(d=>`<g transform="translate(${x(d)},237)">
        <path d="M0 -43V0" stroke="#51858d" stroke-width="7"/>
        <path d="M-23 -6H23V6H-23Z" fill="#28505f" stroke="#70d7cf"/>
        <path d="M-7 -1H7L4 3H-4Z M-4 -4H2V-2H-4Z" fill="#ffe5aa"/>
      </g>`).join('')}
      ${terraces.map(v=>`<g transform="translate(${x(v)},142)"><path d="M-23 -20H23V58H-23Z" fill="#2a4e5e" stroke="#649fa8"/>
        <circle cy="41" r="13" fill="none" stroke="#ffdb91"/><path d="M0 30L7 41L0 52L-7 41Z" fill="#ffdb91"/></g>`).join('')}
      ${state.champion?'<path d="M118 109H123V101H146V129H123V121H118" fill="#2a4e5e" stroke="#649fa8"/><circle cx="136.75" cy="115" r="6" fill="#f3bf80"/>':''}
      <g transform="translate(360 115) scale(2.35)">${dial}${marine}</g>
      <g class="city-journey-trace">${traceRoute(route,x,z)}</g>
      ${allVenues.map(v=>`<circle cx="${x(v)}" cy="${z(v)}" r="10" stroke="#183444" stroke-width="1.6" fill="${!unlocked(state,v)?dim:beaten(state,v)?teal:gold}"/>
        <text class="city-pin-number" x="${x(v)}" y="${z(v)+5.3}" fill="#101e31" text-anchor="middle" font-weight="800" font-size="14">${v.index+1}</text>`).join('')}
      ${stopsInStreet(visits,x,z,6.42)}
      <g transform="translate(${x(state.spot)},${z(state.spot)})">
        <circle r="16" stroke="#fff" stroke-opacity=".66" stroke-width="2" fill="none"/>
        <circle r="5.6" fill="white" stroke="#0566a1" stroke-width="2"/>
      </g>
      <g fill="#ffe2a8" font-size="20" text-anchor="middle" font-family="Georgia,serif">
        <text x="360" y="-116">Aqueduc des six sceaux</text>
        ${valleys.map(v=>`<text x="${x(v)}" y="-21" font-size="${v.title.length>10?13:17}" fill="${ore(v)}">${v.title}</text>`).join('')}
      </g>
      <g fill="#c1dfef" font-size="16" font-weight="600" text-anchor="middle">
        <text x="360" y="221">Club</text><text x="211" y="226">Cadran</text><text x="497" y="221" font-size="13">Observatoire</text>
        <text x="${x(clockSquare)}" y="253" fill="#ffe2a8">Horloge</text>
        <text x="${x(aquarium)-5}" y="253" fill="#b9fffa">Aquarium</text>
      </g>
    </svg>
    ${districts.map(([x,title,id])=>`<button data-city="district-${id}" aria-label="Voir les rencontres · ${title}" style="left:${50+x*2.35/7.2}%"></button>`).join('')}
    ${valleyStops.map(v=>`<button data-city="pin-${v.id}" aria-label="Rejoindre · ${v.title}"
      style="left:${x(v)/7.2}%;top:${v===aqueduct?8:27}%;height:${v===aqueduct?16:22}%;width:${v===aqueduct?30:11}%"></button>`).join('')}
    <button data-city="club" aria-label="Rejoindre le Club de Duel" style="left:50%;top:87%;height:19%;width:10%"></button>
    <button data-city="clock-square" aria-label="Rejoindre · ${clockSquare.title}" style="left:${x(clockSquare)/7.2}%;top:85%;height:23%;width:9%"></button>
    <button data-city="aquarium" aria-label="Rejoindre · ${aquarium.title}" style="left:${x(aquarium)/7.2}%;top:85%;height:23%;width:9%"></button>
    ${schools.map(v=>`<button data-city="school-${v.id}" aria-label="Rejoindre · ${v.title}" style="left:${x(v)/7.2}%;top:82%;height:20%;width:9%"></button>`).join('')}
    ${terraces.map(v=>`<button data-city="vista-${v.id}" aria-label="Rejoindre · ${v.title}" style="left:${x(v)/7.2+Math.sign(v.x)*.24}%;top:78%"></button>`).join('')}
  </div>`;
}
