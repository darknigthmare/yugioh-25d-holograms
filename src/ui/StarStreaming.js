import { Frustum,Group,Matrix4,Sphere,Vector3 } from 'three';
import { districtBytes,releaseDistrict } from './CampaignResources.js';

// A resident area always has its exact geometry before the first draw.
// The limit is for warm, hidden rooms only. Never evict a visible mesh,
// a view being photographed or a card behind a paused projection.
export function cityStreaming(scene,eco,{clock=()=>performance.now(),invalidate,
  budget=(eco?7:24)*1024*1024,timeout=eco?8000:24500}={}){
  const areas=[],pending=new Set();
  const frustum=new Frustum(),projection=new Matrix4();
  let active=true,disabled=false,framed=false,scale=1,timer,deadline=Infinity;
  let queued=false,builds=0,evictions=0;

  function evict(area){
    for(const task of area.jobs)pending.delete(task);
    area.jobs.clear();
    releaseDistrict(scene,area.root);
    area.root.clear();
    area.root=area.value=null;
    area.bytes=0;
    evictions++;
  }

  function trim(){
    if(!active)return;
    const now=clock();
    let bytes=0,next=Infinity;
    for(const a of areas){
      if(!a.root||a.root.visible)continue;
      if(a.expires<=now){evict(a);continue;}
      bytes+=a.bytes;
      next=Math.min(next,a.expires);
    }
    while(bytes>budget){
      let oldest;
      for(const a of areas)if(a.root&&!a.root.visible&&(!oldest||a.since<oldest.since))oldest=a;
      bytes-=oldest.bytes;
      evict(oldest);
    }
    queued=false;
    // One wake-up also covers reduced motion and a static pause screen.
    if(deadline===next)return;
    clearTimeout(timer);
    deadline=next;
    if(next<Infinity){
      timer=setTimeout(()=>{deadline=Infinity;trim();},Math.max(1,next-now));
      timer.unref?.();
    }
  }

  function area(parent,id,build,{center,radius=0,range=Infinity,margin=eco?9:17}={}){
    const bounds=center?new Sphere(new Vector3(...center),radius):null;
    const a={id,root:null,value:null,jobs:new Set(),bytes:0,since:0,expires:0,loads:0};
    areas.push(a);
    function load(){
      const root=a.root=new Group();
      root.name='Zone · '+id;
      parent.add(root);
      // Jobs belong to this particular mount. A late image from a
      // previous visit must never invalidate a newer visit or stall ready().
      const exhibits={push(task){
        if(!active||a.root!==root)return;
        a.jobs.add(task);
        pending.add(task);
        function settle(){
          if(!active||a.root!==root)return;
          pending.delete(task);
          a.jobs.delete(task);
          if(!root.visible){
            a.bytes=districtBytes(root);
            trim();
          }else invalidate?.();
        }
        task.then(settle,settle);
      }};
      try{
        a.value=build(root,exhibits);
        a.loads++;
        builds++;
      }catch(error){
        evict(a);
        throw error;
      }
    }
    // With no center, the caller controls activation directly (interior).
    // For outdoor zones, measure from the current viewpoint, not the avatar.
    function use(enabled=true,eye=null,preload=false){
      if(!active)return;
      const distance=bounds&&eye?bounds.center.distanceTo(eye):0;
      const cut=scale*range;
      if(enabled&&(preload||!bounds||!disabled&&distance<cut&&(!framed||frustum.intersectsSphere(bounds)))){
        if(!a.root)load();
        a.root.visible=true;
        return a.value;
      }
      if(!a.root)return;
      if(a.root.visible){
        a.root.visible=false;
        a.bytes=districtBytes(a.root);
        a.since=clock();
        a.expires=a.since+timeout;
        queued=true;
      }
      if(distance>cut+margin&&a.expires){
        a.expires=0;
        queued=true;
      }
    }
    return use;
  }

  return {
    area,
    view(camera,hidden,level=0,reflected=false){
      disabled=hidden;
      framed=!hidden&&!reflected;
      scale=1-.075*level;
      if(framed){
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      }
    },
    finish(){if(queued)trim();},
    jobs:()=>[...pending],
    report(){
      const regions=areas.map(a=>({id:a.id,loads:a.loads,bytes:a.root?districtBytes(a.root):0,
        state:!a.root?'cold':a.root.visible?'active':'warm',pending:a.jobs.size}));
      const bytes=kind=>regions.reduce((n,r)=>n+(r.state===kind?r.bytes:0),0);
      return {budget,timeout,builds,evictions,pending:pending.size,active:bytes('active'),warm:bytes('warm'),regions};
    },
    dispose(){
      active=false;
      clearTimeout(timer);
      pending.clear();
      // Called after the stage's global context teardown, which visits
      // the rooms in one pass, including resources shared by them.
      for(const a of areas){
        a.jobs.clear();
        a.root?.removeFromParent();
        a.root?.clear();
        a.root=a.value=null;
      }
      areas.length=0;
    }
  };
}
