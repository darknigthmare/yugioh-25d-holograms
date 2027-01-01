import * as T from 'three';

const tau=2*Math.PI;

// Join asymmetric cross sections from the stem upwards. The two end
// points close the shell, so no cap is visible below a crown or branch.
function layers(name,n,profile,bottom,top){
  const vertices=[],colors=[],index=[];
  function point(x,y,z,c){
    colors.push(c,c,c*.995);
    vertices.push(x,y,z);
  }
  point(...bottom);
  for(let row=0;row<profile.length;row++){
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      const [radius,y,value,twist=0,x=0,z=0]=profile[row](a,i);
      point(x+radius*Math.sin(a+twist),y,z+radius*Math.cos(a+twist),value);
      const k=1+row*n+i,next=1+row*n+(i+1)%n;
      if(row===0)index.push(0,next,k);
      else index.push(k-n,next-n,k,next-n,next,k);
      if(row===profile.length-1)index.push(k,next,1+n*profile.length);
    }
  }
  point(...top);
  const geo=new T.BufferGeometry();
  geo.name=name;
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

export function leafyVolume(eco){
  // A low spreading canopy. Overlapping lobes break the outline in
  // profile while the deep centre occludes the underside of the leaves.
  const skirt=a=>[.69+.128*Math.cos(3*a),-.47+.159*Math.sin(2*a),.683+.13*Math.cos(a*3),-.118];
  const edge=a=>[.969+.109*Math.sin(a*4+.9),.088*Math.sin(a*3),.924+.137*Math.sin(a*4),.117];
  const upper=a=>[.723+.134*Math.cos(2*a),.595+.149*Math.cos(a*3),1.124+.177*Math.cos(a*4),.226,.022,.104];
  return layers('Foliage · crown',eco?6:9,eco?[skirt,upper]:[skirt,edge,upper],
    [.019,-.832,-.105,.451],[.193,.906,.027,1.327]);
}

export function evergreen(eco){
  // A pine grows in whorls. Downturned branch ends extend below the
  // rim, with a second layer of lighter needles catching the sun.
  return layers('Foliage · whorl',eco?6:10,[
    (a,i)=>[i%2?.72:.98,-.34+(i%2?.085:-.069)+.057*Math.sin(3*a),i%2?.61:.894],
    (a,i)=>[.392+.085*Math.cos(a*3),.046+.091*Math.sin(2*a),i%2?1.13:.846,.152,.025]
  ],[0,-.483,0,.472],[.061,.507,-.028,1.223]);
}

export function bough(eco){
  // Small bows in successive whorls, with a thicker root at the base.
  // Endpoints stay on the local Y axis when joining two forks.
  const knot=a=>Math.sin(3*a)*.109+.116*Math.cos(4*a);
  const foot=a=>[1.009+knot(a),-.497,.68+.124*Math.cos(3*a)];
  const bend=a=>[.745+.37*knot(a),.07,.938+.204*Math.cos(3*a),.146,-.235,.163];
  const end=a=>[.537+.17*knot(a),.497,.717+.104*Math.sin(2*a)];
  return layers('Foliage · limb',eco?4:6,[foot,bend,end],
    [0,-.5,0,.5],[0,.5,0,.7]);
}

// Five curved blades share a ten-triangle instance. Each supports one
// tuft of needles, a flowering twig or a short branch from the atlas.
// Each leaflet rises at a different angle. Keep the two triangles of
// each sheet together when the camera orbits through grazing angles.
export function leafSpray(){
  const p=[],tints=[],uv=[],normals=[];
  for(let i=0;i<5;i++){
    const a=2.4*i,r=.314+.164*Math.sin(i*1.35),b=.306+.046*Math.cos(i*.79);
    const sin=Math.sin(a),cos=Math.cos(a);
    const y=-.37+.117*i;
    const rise=.647+.119*Math.sin(i);
    for(const [x,t] of [[-1,0],[1,0],[-1,1],[-1,1],[1,0],[1,1]]){
      const offset=x*b*(.93+.26*t),d=.054+t*(r+.054*x);
      p.push(sin*d+cos*offset,y+t*(rise+.071*x),cos*d-sin*offset);
      uv.push(x*.5+.5,t);
      const tint=t?1.23-.077*x:.655+.043*x;
      tints.push(tint,tint,tint*.98);
      const normal=new T.Vector3(sin*rise,-r,cos*rise).normalize();
      normals.push(...normal);
    }
  }
  const geo=new T.BufferGeometry();
  geo.name='Foliage · shoots';
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return geo;
}
