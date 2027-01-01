// Time belongs to the visit. Preferences never modify a tournament save,
// consult the wall clock or advance the story in a suspended tab.
const modes={story:'Tournoi',fixed:'Heure fixe',cycle:'Cycle accéléré'};
const skies={story:'Tournoi',clear:'Sec',rain:'Averse',after:'Après la pluie',cycle:'Variable'};
const periods=[120,300,900];

export function cycleOptions(value){
  return {
    mode:typeof value?.mode==='string'&&Object.hasOwn(modes,value.mode)?value.mode:'story',
    minute:Number.isInteger(value?.minute)&&value.minute>=0&&value.minute<1440?value.minute:610,
    period:periods.includes(value?.period)?value.period:300,
    weather:typeof value?.weather==='string'&&Object.hasOwn(skies,value.weather)?value.weather:'story'
  };
}

export function readCycle(win,key){
  try{return cycleOptions(JSON.parse(win.localStorage.getItem(key)));}
  catch{return cycleOptions();}
}

export function saveCycle(win,key,options){
  try{
    win.localStorage.setItem(key,JSON.stringify(cycleOptions(options)));
    return true;
  }catch{return false;}
}

const smooth=(time,from,to)=>{
  const t=Math.max(0,Math.min(1,(time-from)/(to-from)));
  return t*t*(3-2*t);
};
const windowAt=(t,a,b,c,d)=>smooth(t,a,b)-smooth(t,c,d);

// One simulated day, forecast independent from the light selector.
// Overcast precedes each front. The pavement keeps drying after the last
// drops and midnight has identical values at both ends of the interval.
export function cycleFrame(options,elapsed,storyNight,storyWeather='clear'){
  const {mode,minute:start,period}=options;
  const moving=(start+(Number.isFinite(elapsed)&&elapsed>0?elapsed%period:0)*1440/period)%1440;
  let minute=mode==='cycle'?moving:start;
  const night=mode==='story'?storyNight:1-windowAt(minute,280,460,1009,1189);
  const phase=night>=.74?'night':night>=.378?'sunset':'day';
  if(mode==='story')minute=phase==='night'?0:phase==='sunset'?1099:610;
  const dawn=mode==='story'?0:windowAt(minute,255,360,382,509);
  let weather=options.weather==='story'?storyWeather:options.weather;
  let rain=weather==='rain'?1:0,wet=weather==='after'?.86:rain,clouds=rain;
  if(weather==='cycle'){
    rain=windowAt(moving,254,307,365,393)*.56+windowAt(moving,809,865,937,984);
    wet=windowAt(moving,254,325,398,576)*.88+windowAt(moving,809,863,990,1246);
    clouds=windowAt(moving,174,278,395,507)*.74+windowAt(moving,706,843,948,1096);
    weather=rain>.01?'rain':wet>.01?'after':'clear';
  }
  return {minute,night,dawn,phase,weather,rain,wet,clouds};
}

export function cycleTime(minute){
  const n=Math.floor(minute)%1440;
  return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}

// A separate weather row can retain a campaign's existing controls.
export function cyclePanel(options,{weather=true}={}){
  const values=cycleOptions(options);
  const select=(key,label,choices)=>`<label>${label}<select data-cycle="${key}">${
    Object.entries(choices).map(([v,name])=>`<option value="${v}"${String(values[key])===v?' selected':''}>${name}</option>`).join('')
  }</select></label>`;
  return `<section class="campaign-cycle" aria-label="Heure et lumière">
    <h3>Heure et lumière</h3>
    <div>
      ${select('mode','Éclairage',modes)}
      <label>Heure de départ<input type="time" data-cycle="minute" value="${cycleTime(values.minute)}" required></label>
      ${select('period','Durée d’une journée',Object.fromEntries(periods.map(n=>[n,n/60+' min'])))}
      ${weather?select('weather','Météo',skies):''}
    </div>
    <p>Tournoi suit l’histoire. Choisissez une heure pour la fixer ou lancez le cycle accéléré. La météo variable suit la même durée, même à heure fixe.</p>
  </section>`;
}

export function cycleChange(target,options){
  const key=target?.dataset?.cycle;
  if(!['mode','minute','period','weather'].includes(key))return null;
  let value=target.value;
  if(key==='minute'){
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)){
      target.value=cycleTime(options.minute);
      return null;
    }
    const [hour,minute]=value.split(':').map(Number);
    value=hour*60+minute;
  }
  if(key==='period')value=Number(value);
  const next=cycleOptions({...options,[key]:value});
  if(next[key]!==value)return null;
  if(key==='minute'&&options.mode==='story'){
    next.mode='fixed';
    const mode=target.closest?.('.campaign-cycle')?.querySelector('[data-cycle="mode"]');
    if(mode)mode.value=next.mode;
  }
  return next;
}
