import { cycleFrame,cycleOptions,readCycle } from './CampaignCycle.js';
import { cityWeather,forecast } from './StarRain.js';
import { timeOfDay } from './StarCamera.js';

export const cityCycleKey='ygo_city_cycle_v1';
const presets=['story','day','sunset','night'];
const roaming=['walk','concourse','station','rail','sea','crossing','vista','valley','skydeck'];

// The clock is independent from actor animation. Pause it on a booked
// route (including its transport leg) so that an opponent cannot leave
// the advertised meeting point while the player is travelling there.
export function cityClimate(state,win){
  let cycle=readCycle(win,cityCycleKey),elapsed=0,hour,conditions,lastLight,lastSky;
  if(cycle.weather==='story')cycle.weather=cityWeather(win);
  function sample(){
    const light=timeOfDay(state,hour),sky=forecast('story',state);
    if(conditions&&lastLight===light&&lastSky===sky)return conditions;
    lastLight=light;
    lastSky=sky;
    conditions=cycleFrame(hour==='visit'?cycle:{...cycle,mode:'story'},elapsed,light,sky);
    return conditions;
  }
  function setCycle(options,seconds=0,override=null){
    cycle=cycleOptions(options);
    elapsed=Number.isFinite(seconds)&&seconds>0?seconds:0;
    hour=presets.includes(override)?override:cycle.mode==='story'?'story':'visit';
    conditions=null;
  }
  setCycle(cycle);
  return {
    get cycle(){return cycle;},
    get hour(){return hour;},
    get elapsed(){return elapsed;},
    get conditions(){return sample();},
    setCycle,
    setTime(key){
      if(presets.includes(key)||key==='visit'&&cycle.mode!=='story'){
        hour=key;
        conditions=null;
      }
    },
    setWeather(weather){setCycle({...cycle,weather},elapsed,hour);},
    step(view,dt,goal){
      if(!roaming.includes(view)||!(dt>0)||!Number.isFinite(dt)||
          goal?.kind==='meeting'||goal?.next?.kind==='meeting'||
          !(cycle.mode==='cycle'&&hour==='visit'||cycle.weather==='cycle'))return false;
      const before=Math.floor(elapsed);
      elapsed+=dt;
      conditions=null;
      return before!==Math.floor(elapsed);
    },
    // The survey, the tournament films and the full Duel keep their
    // authored lighting. Picture controls affect only the current shot.
    shot(view,focus,dry=false){
      sample();
      const photo=view==='photo'||view==='survey';
      const memory=view==='film'&&focus?.memory;
      const scripted=view==='table'||view==='film'||view==='dawn'||view==='morning'||view==='loc-title';
      const light=photo?focus.light:scripted?'story':hour;
      const select=photo&&focus.weather||cycle.weather;
      const weather=dry?'clear':select==='cycle'?
        scripted?forecast('story',memory||state):conditions:forecast(select,memory||state);
      const manual=light==='visit';
      const night=manual?conditions.night:timeOfDay(memory||state,light);
      const minute=manual?conditions.minute:null;
      const dawn=manual?conditions.dawn:0;
      const rain=weather.rain??(weather==='rain'?1:0);
      const sweep=manual&&cycle.mode==='cycle'&&!photo;
      return {night,weather,rain,minute,dawn,sweep,overcast:weather.clouds??rain};
    }
  };
}

// A single arc on both sides of the bay. Day and night cross at the
// horizon. The light stays above street level even during twilight.
export function citySun(sun,night,minute){
  if(minute==null)return sun.set(.48+.22*night,.49-.24*Math.sin(night*Math.PI),-.84).normalize();
  const arc=(minute-720)*Math.PI/720;
  const height=Math.cos(arc);
  return sun.set(.914*Math.sin(arc),.139+.794*height*height,-.721+.215*height).normalize();
}
