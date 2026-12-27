import * as T from 'three';

const sides=[-1,1], tau=2*Math.PI;
const brass=0xe6ac57,gold=0xffdf8b;
export const stone=0,metal=1,crystal=2,silk=3,frost=4,lamp=5;

// Pack each monument into one indexed mesh. Vertex paint stores the
// surface and an optional animation channel in the fourth byte. The
// three colour channels are already sRGB.
export function workshop(eco) {
  const pos=[],rgb=[],normal=[],indices=[];
  const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
  function face(p,q,r,s,color,material=stone){
    const i=pos.length/3;
    a.fromArray(p);
    b.fromArray(q).sub(a);
    n.fromArray(r).sub(a).cross(b).normalize();
    const nx=Math.round(n.x*127),ny=Math.round(n.y*127),nz=Math.round(n.z*127);
    for(const v of (s?[p,q,r,s]:[p,q,r])){
      pos.push(...v);
      rgb.push(color>>16,(color>>8)&255,color&255,material);
      normal.push(nx,ny,nz);
    }
    indices.push(i,i+1,i+2);
    if(s)indices.push(i,i+2,i+3);
  }
  // Drafting coordinates (u,v,relief). Reuse the same tools for the walls,
  // the small angled sections of the glove and the floor inlays.
  function plane(at=(x,y,z)=>[x,y,z]){
    function panel(x,y,z,w,h,color,material){
      face(at(x-w/2,y-h/2,z),at(x+w/2,y-h/2,z),at(x+w/2,y+h/2,z),at(x-w/2,y+h/2,z),color,material);
    }
    function strip(x,y,u,v,z,w,color=brass,material=metal){
      const k=w*.5/Math.hypot(u-x,v-y),dx=(v-y)*k,dy=(x-u)*k;
      face(at(x+dx,y+dy,z),at(x-dx,y-dy,z),at(u-dx,v-dy,z),at(u+dx,v+dy,z),color,material);
    }
    function frame(x,y,z,w,h,r,color=brass,material=metal){
      for(const d of sides){
        panel(x+d*(w-r)/2,y,z,r,h,color,material);
        panel(x,y+d*(h-r)/2,z,w-r*2,r,color,material);
      }
    }
    function rim(x,y,z,w,h,r,d,color=brass,material=metal){
      const outer=(i,j)=>at(x+i*w*.5,y+j*h*.5,z);
      const inner=(i,j)=>at(x+i*(w*.5-r),y+j*(h*.5-r),z+d);
      for(const s of sides){
        face(outer(s,-1),outer(s,1),inner(s,1),inner(s,-1),color,material);
        face(outer(-1,s),outer(1,s),inner(1,s),inner(-1,s),color,material);
      }
    }
    function plaque(x,y,z,w,h,d,color,material=stone,r=.04){
      rim(x,y,z,w,h,r,d,color,material);
      panel(x,y,z+d,w-2*r,h-2*r,color,material);
    }
    function cut(x,y,z,w,h,d,color,material=crystal){
      const p=at(x,y,z+d);
      for(const i of sides)for(const j of sides)face(at(x+i*w/2,y,z),at(x,y+j*h/2,z),p,null,color,material);
    }
    function star(x,y,z,r,depth,color=gold,material=metal){
      function edge(i){
        const a=i*tau/10,l=i%2?r*.476:r;
        return at(x+l*Math.sin(a),y+l*Math.cos(a),z);
      }
      for(let i=0;i<10;i++)face(edge(i),edge(i+1),at(x,y,z+depth),null,color,material);
    }
    function ring(x,y,z,r,w,color,material=metal,relief=0,count=eco?24:48){
      const edge=(i,k)=>at(x+(r-k*w)*Math.sin(i*tau/count),y+(r-k*w)*Math.cos(i*tau/count),z+k*relief);
      for(let i=0;i<count;i++)face(edge(i,0),edge(i+1,0),edge(i+1,1),w<r?edge(i,1):null,color,material);
    }
    return {eco,face,panel,plaque,rim,strip,frame,cut,star,ring};
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true));
    g.setAttribute('finish',new T.Uint8BufferAttribute(rgb,4));
    g.setIndex(indices);
    g.computeBoundingSphere();
    return g;
  }
  return {plane,geometry,length:()=>indices.length};
}

// Form closed, scalloped bronze and leather profiles in the round. Each
// level can shift horizontally, e.g. for the bend of the thumb.
export function profile(w,levels,n){
  const at=([y,x,z,width,depth],j)=>{
    const a=tau*(j+.5)/n;
    return [x+width*Math.sin(a),y,z+depth*Math.cos(a)];
  };
  for(let l=1;l<levels.length;l++){
    const p=levels[l-1],q=levels[l];
    for(let j=0;j<n;j++){
      const a=at(p,j),b=at(q,j);
      if(!q[3])w.face(a,at(p,j+1),b,null,q[5],q[6]);
      else if(!p[3])w.face(a,at(q,j+1),b,null,q[5],q[6]);
      else w.face(a,at(p,j+1),at(q,j+1),b,q[5],q[6]);
    }
  }
}
