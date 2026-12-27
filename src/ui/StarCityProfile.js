import { frameSummary,gpuTimer } from './ArenaBenchmark.js';

// Size of the typed arrays owned by the scene. The driver may allocate,
// compress and cache different amounts on each device.
export function sceneBytes(scene){
  const buffers=new Set();
  const add=attribute=>{
    const data=attribute?.array ?? attribute?.data?.array;
    if(data?.buffer)buffers.add(data.buffer);
  };
  scene.traverse(object=>{
    const g=object.geometry;
    if(!g)return;
    for(const a of Object.values(g.attributes))add(a);
    add(g.index);
    add(object.instanceMatrix);
    add(object.instanceColor);
  });
  return [...buffers].reduce((n,b)=>n+b.byteLength,0);
}

export function cityProfile(stage){
  const timer=gpuTimer(stage.context()), intervals=[];
  const max={calls:0,triangles:0,geometries:0,textures:0};
  let last, duration=0;
  return {
    begin(){timer?.begin();},
    end(now){
      timer?.end();
      const sample=stage.metrics();
      for(const field of Object.keys(max))max[field]=Math.max(max[field],sample[field]);
      if(last!==undefined&&now>last){
        intervals.push(now-last);
        duration+=now-last;
      }
      last=now;
      if(duration<6000 || intervals.length<3)return null;
      return {format:'star-city-render',version:1,mode:sample.mode,width:sample.width,height:sample.height,
        frame:frameSummary(intervals),gpu:timer?.summary()??null,max,
        geometryBufferBytes:stage.geometryBytes(),jsHeapBytes:globalThis.performance?.memory?.usedJSHeapSize??null};
    },
    dispose(){timer?.dispose();}
  };
}
