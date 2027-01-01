const tau=Math.PI*2;

// The stage supplies distance actually walked after collisions. One step
// spans half a cycle. The time between two contacts stays near 0.31 s at
// street speed and 0.24 s at a sprint, irrespective of the frame rate.
function pace(speed){
  return speed<2?.68+.153*speed:speed<5.7?.986+.22*(speed-2):1.8+.103*Math.min(4.3,speed-5.7);
}

export function support(step){
  // Half-angle of the loaded part of a stride. At speed the two legs
  // spend a short time in the air between contacts.
  return Math.PI*Math.min(.5,.444/step);
}

export function advanceGait(walk,distance,dt,reduced=false,carried=false){
  if(!(dt>0)||!(distance>=0))return false;
  const moving=!carried&&distance>.0001&&distance<=5;
  const speed=moving?Math.min(10,distance/dt):0;
  const stride=walk.step??1;
  const goal=moving?pace(speed):stride;
  const step=walk.step&&walk.weight?stride+(goal-stride)*(1-Math.exp(-dt*12)):goal;
  const phase=reduced?walk.soundPhase??walk.phase:walk.phase;
  const next=phase+(moving?Math.PI*distance/step:0);
  const turn=walk.step?support(stride):support(step);
  const landed=moving&&Math.floor((phase+turn)/Math.PI)<Math.floor((next+support(step))/Math.PI);
  walk.step=step;
  walk.soundPhase=next%tau;
  if(!reduced)walk.phase=walk.soundPhase;
  const target=moving?1:0;
  walk.weight=reduced||distance>5?0:target+(walk.weight-target)*Math.exp(-dt*(moving?19:14));
  if(walk.weight<.0001)walk.weight=0;
  return landed;
}
