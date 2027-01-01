import { venuePerspective } from './CampaignTable.js';

// No animation loop. Each board pose renders the same frozen instant.
// A failed or evicted context reveals the venue photo already underneath.
// Private state and active Field Spells never enter this renderer.
export function campaignScenery(layer,venue=venuePerspective()){
  if(!venue||venue.signal.aborted)return null;
  const canvas=layer.ownerDocument.createElement('canvas');
  const stop=new AbortController();
  canvas.className='campaign-viewfinder';
  canvas.setAttribute('aria-hidden','true');
  layer.appendChild(canvas);
  let draw,latest=null,previous=null;
  function close(){
    if(stop.signal.aborted)return;
    venue.signal.removeEventListener('abort',close);
    canvas.removeEventListener('webglcontextlost',close);
    draw=latest=previous=null;
    canvas.remove();
    stop.abort();
  }
  function paint(camera,w,h,summary){
    if(stop.signal.aborted||!camera?.isPerspectiveCamera||w<2||h<2)return;
    const lp=summary?[summary.playerLP,summary.opponentLP].map(v=>Number.isSafeInteger(v)&&v>=0?v:null):null;
    latest=[camera,w,h,lp&&{playerLP:lp[0],opponentLP:lp[1]}];
    if(!draw||layer.dataset.baseScene!=='true')return;
    // The card renderer can repaint many times during one prompt. Only
    // the camera, buffer size and public LP need repainting here.
    const {position:p,quaternion:q}=camera;
    const pose=[w,h,camera.fov,camera.aspect,camera.zoom,p.x,p.y,p.z,q.x,q.y,q.z,q.w,...lp||[]];
    if(previous&&previous.length===pose.length&&pose.every((v,i)=>v===previous[i]))return;
    try{
      if(lp)draw(camera,w,h,lp);
      else draw(camera,w,h);
      previous=pose;
      canvas.dataset.ready='true';
    }catch{close();}
  }
  venue.signal.addEventListener('abort',close);
  canvas.addEventListener('webglcontextlost',close);
  async function open(){
    try{
      const render=await venue.open(canvas,true,stop.signal,'table');
      if(!render||stop.signal.aborted)return close();
      draw=render;
      if(latest)paint(...latest);
    }catch{close();}
  }
  void open();
  return {close,paint};
}
