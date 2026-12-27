import { islands, bridges, radius, stops, beacon, distance } from '../content/BeaconStory.js';

const tau=Math.PI*2;
const gold='#ffd28b', snow='#fff6d8', ice='#9bf9f5', ink='#0e1e33';
const colors=['#ffd097','#68ecdb','#f2befd'];
const pads=['#673933','#13464a','#393355'];

// North is always up. Manual steps, taps and routes use the same positions
// and collision rules as the 3D world, including both lighthouse supports.
export function chartCamera(width,height,p,focus,zoom=1){
  const half=Math.min(width*.47,height*.38);
  const scale=Math.max(5,half/(19*zoom));
  const centre=focus||p;
  const anchor=focus ? .34:.49;
  return {scale,ox:width*.5-centre.x*scale,oy:height*anchor-centre.z*scale};
}
export function chartHit(point,camera){
  const {ox,oy,scale}=camera;
  const p={x:(point.x-ox)/scale,z:(point.y-oy)/scale};
  const r=Math.max(18/scale,2.1);
  let nearest,dist=r;
  for(const d of stops){
    const l=distance(d,p);
    if(l<dist){dist=l;nearest=d;}
  }
  return nearest;
}

export function createBeaconChart(canvas,wins,found){
  const ctx=canvas.getContext('2d',{alpha:false});
  canvas.setAttribute('aria-label','Archipel · carte interactive. Touchez une balise pour vous y rendre.');
  canvas.classList.add('voyage-chart');
  let camera,previous;
  function circle(x,y,r,fill,stroke,width=1){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function line(points,color,width){
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function text(value,x,y,color,size){
    ctx.fillStyle=color;
    ctx.font=`bold ${size}px Inter, sans-serif`;
    ctx.fillText(value,x,y);
  }
  function port(d,idx){
    const color=colors[idx];
    ctx.save();ctx.translate(d.x,d.z);
    ctx.setLineDash([.44,.32]);
    circle(0,0,radius+2.8,null,color+'77',.065);
    ctx.setLineDash([]);
    circle(0,.41,radius+.18,ink,color,.15);
    circle(0,0,radius,pads[idx],gold,.18);
    for(const n of [4,5,9.7,12.77,14.4])circle(0,0,n,null,color+'90',.09);
    for(let i=0;i<48;i++){
      const mark=i%4===0;
      line([[0,mark?13.14:13.81],[0,14.39]],color,mark?.24:.12);
      if(mark){
        line([[0,5],[0,12.77]],color+'46',.069);
        line([[0,3.8],[.66,.83],[0,0],[-.66,.83],[0,3.8]],color+'76',.064);
      }
      ctx.rotate(tau/48);
    }
    for(const s of [-1,1]){
      circle(3.95*s,0,1.15,ink,gold,.12);
      circle(3.95*s,0,.68,color);
    }
    ctx.restore();
  }
  function draw({spot,focus,view,zoom,waypoints=[],target,questPosts=[],morning}){
    if(!ctx)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const key=[w,h,spot.x,spot.z,view,focus?.id,target?.id,waypoints.length,zoom,found.length,questPosts.join(),morning].join('/');
    if(previous===key)return;
    previous=key;
    const pixel=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*pixel))canvas.width=Math.round(w*pixel);
    if(canvas.height!==Math.round(h*pixel))canvas.height=Math.round(h*pixel);
    camera=chartCamera(w,h,spot,focus,view==='film'?1.29:zoom);
    const {ox,oy,scale:s}=camera;
    ctx.setTransform(pixel,0,0,pixel,0,0);
    ctx.textAlign='center';ctx.textBaseline='middle';
    const sea=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.7);
    sea.addColorStop(0,morning?'#247c8b':'#255d70');sea.addColorStop(1,'#0c1932');
    ctx.fillStyle=sea;ctx.fillRect(0,0,w,h);
    ctx.translate(ox,oy);ctx.scale(s,s);
    for(let i=Math.floor(-ox/s/5);i<(w-ox)/s/5;i++)line([[i*5,-oy/s],[i*5,(h-oy)/s]],'#8be9ef22',.061);
    for(let i=Math.floor(-oy/s/5);i<(h-oy)/s/5;i++)line([[-ox/s,i*5],[(w-ox)/s,i*5]],'#8be9ef22',.061);
    for(const b of bridges){
      ctx.save();ctx.translate(b.x,b.z);ctx.rotate(-b.angle);
      ctx.fillStyle=ink;ctx.fillRect(-2.12,-b.length/2,4.24,b.length);
      for(const x of [-2.12,2.12])line([[x,-b.length/2],[x,b.length/2]],gold,.18);
      ctx.setLineDash([.72,.87]);
      line([[0,-b.length/2],[0,b.length/2]],snow,.15);
      ctx.setLineDash([]);ctx.restore();
    }
    islands.forEach(port);
    if(waypoints.length){
      ctx.setLineDash([.65,.43]);
      line([spot,...waypoints].map(p=>[p.x,p.z]),gold,.24);
      ctx.setLineDash([]);
    }
    for(const d of stops){
      const quest=questPosts.includes(d.index),star=target===d||focus===d;
      const done=d.kind==='duel'?d.index<wins:found.includes(d.id);
      const r=Math.max(14/s,1.41),c=star?gold:done||quest?ice:snow;
      const mark=quest?'★':d===beacon?'✧':d.kind==='pier'?'⇆':d.kind==='duel'?String(d.index+1).padStart(2,'0'):done?'✓':'◇';
      if(star)circle(d.x,d.z,r+.52,ink,c,.13);
      circle(d.x,d.z,r,star?gold:ink,c,.15);
      text(mark,d.x,d.z+.08,star?ink:c,r*(d.kind==='duel'?.97:1.55));
      if(done||quest)circle(d.x+r*.83,d.z-r*.83,.32,c,ink,.11);
    }
    circle(spot.x,spot.z,.91,'#58d8ff64',ink,.095);
    circle(spot.x,spot.z,.55,'white','#245fa6',.18);
    ctx.setTransform(pixel,0,0,pixel,0,0);
    if(view==='walk'&&w>700)text('N ↑',w*.5,46,snow,12);
  }
  return {
    chart:true,draw,
    pick(x,y){
      if(!camera)return;
      const rect=canvas.getBoundingClientRect();
      return chartHit({x:x-rect.left,y:y-rect.top},camera);
    },
    dispose(){canvas.width=canvas.height=1;}
  };
}
