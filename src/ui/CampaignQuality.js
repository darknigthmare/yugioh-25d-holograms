import { AdaptiveQuality } from './ArenaBenchmark.js';

// Local preferences only. The render measurements are never persisted.
export const controlsKey='ygo_city_render_v1';
export const toggles=['auto','on','off'];
export function renderControls(values={}){
  const choice=value=>toggles.includes(value)?value:'auto';
  return {target:values?.target===60?60:30,shadows:choice(values?.shadows),reflections:choice(values?.reflections)};
}
export function cityControls(win){
  try{return renderControls(JSON.parse(win.localStorage.getItem(controlsKey)));}
  catch{return renderControls();}
}

// Shadows and mirrors cost an extra scene pass and changing shaders can
// stall the driver. Shed mirrors first. Require a substantially longer
// stable period before reintroducing a pass than before dropping one.
export class CampaignQuality {
  constructor(values){this.configure(values);}

  configure(values){
    const controls=renderControls(values);
    if(!this.buffer||controls.target!==this.controls.target){
      this.buffer=new AdaptiveQuality(controls.target);
      this.pressure=0;
      this.wait=3000;
      this.restored=-Infinity;
    }
    this.controls=controls;
    this.pause();
  }
  pause(){
    this.buffer.pause();
    this.previous=null;
    this.slow=this.severe=this.stable=0;
  }
  get level(){return this.buffer.level;}
  get shadows(){return this.controls.shadows==='auto'?this.pressure<2:this.controls.shadows==='on';}
  get reflections(){return this.controls.reflections==='auto'?this.pressure<1:this.controls.reflections==='on';}

  sample(now,cpuMs){
    this.buffer.sample(now,cpuMs);
    const elapsed=now-this.previous;
    const valid=this.previous!==null&&Number.isFinite(now)&&Number.isFinite(cpuMs)&&cpuMs>=0&&elapsed>0&&elapsed<10000;
    this.previous=now;
    const budget=1000/this.controls.target;
    this.slow=valid&&(elapsed>budget*1.15||cpuMs>budget*.9)?this.slow+1:0;
    this.severe=valid&&elapsed>100?this.severe+1:0;
    this.stable=valid&&elapsed<Math.max(17.8,budget*.83)&&cpuMs<budget*.68?this.stable+elapsed:0;
    const prior=this.pressure;
    if(this.severe>=3)this.pressure=2;
    else if(this.slow>=4)this.pressure=Math.min(2,prior+1);
    else if(this.stable>=this.wait&&this.level===0)this.pressure=Math.max(0,prior-1);
    if(prior===this.pressure)return;
    if(this.pressure<prior)this.restored=now;
    else if(now-this.restored<5000)this.wait=Math.min(24000,2*this.wait);
    else this.wait=3000;
    this.previous=null;
    this.slow=this.severe=this.stable=0;
  }
}
