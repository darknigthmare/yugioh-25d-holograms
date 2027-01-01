import * as T from 'three';

// Draw in units of panel height. Each wayfinding family keeps its design
// at both texture budgets, even on the short train platform panels.
const stations=['PORT DES LANTERNES','VALLÉE OUEST','CENTRE','VALLÉE EST','JARDINS DE VERRE'];
const routes=['#a53531','#c37318','#166ca3','#077268','#36834a'];
const paper='#fffdf2',navy='#10223c';
const museumTitles=new Set(['MUSÉE','GALERIE ÉGYPTIENNE','STÈLE DES DEUX DUELLISTES',
  'GARDIEN CELTIQUE','SOLDAT DE PIERRE GÉANT','PREMIER GANT','OBÉLISQUE']);
function panel(c,h,title,color,ratio) {
  const accent=new T.Color(color).getStyle();
  const stop=stations.indexOf(title.replace(/^M03\s+/,''));
  c.scale(h*4/ratio,h);
  const edge=ratio/2;
  const rect=(x,y,w,height,ink)=>{
    c.fillStyle=ink;c.fillRect(x,y,w,height);
  };
  const label=(title,size,x,y,ink,width,face='sans-serif')=>{
    c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+Math.round(100*size)+'px '+face;
    c.fillStyle=ink;
    c.save();c.scale(.01,.01);
    c.fillText(title,x*100,y*100,100*width);
    c.restore();
  };
  const fill=ink=>rect(-edge,-.5,ratio,1,ink);
  if(stop>=0||title==='GARE AÉRIENNE'){
    const hue=routes[stop]||'#186aa6';
    fill(paper);
    rect(-edge,-.47,1.02,.94,hue);
    rect(-edge,.359,ratio,.12,hue);
    const x=-edge+.561;
    c.strokeStyle=paper;c.lineWidth=.038;
    c.beginPath();c.arc(x,-.027,.325,0,Math.PI*2);c.stroke();
    label(stop>=0?'M0'+(stop+1):'AIR',.243,x,-.018,paper,.54);
    label(stations[stop]||title,.495,.496,-.024,navy,ratio-1.42);
    return;
  }
  if(museumTitles.has(title)||title==='HORLOGES'||title==='GALERIE DES CARTES'){
    const west=museumTitles.has(title),glaze=west?'#f7e9c9':'#142d4f',ink=west?'#542e21':'#e9d39a';
    fill(glaze);
    for(const s of [-1,1]){
      rect(.21-edge,.35*s,ratio-.42,.019,ink);
      rect(.35-edge,.397*s,ratio-.7,.012,ink);
      c.save();c.translate((edge-.362)*s,0);c.rotate(Math.PI*.25);
      rect(-.099,-.099,.198,.198,ink);rect(-.051,-.051,.102,.102,glaze);c.restore();
    }
    label(title==='MUSÉE'?'M U S É E':title,west?.71:.56,0,.053,ink,ratio-1.31,'serif');
    return;
  }
  if(/ÉTOILES|FRAGMENTS/.test(title)){
    fill('#0a1529');
    for(let i=0;i<11;i++)rect(-edge,i*.089-.443,ratio,.044,'#172846');
    label(title,.6,0,.04,accent,ratio-.32,'monospace');
    for(const side of [-1,1])rect(-edge,.389*side,ratio,.021,accent);
    return;
  }
  if(/ARÈNE |CLUB DE DUEL|DUEL|TOURNOI/.test(title)){
    fill(navy);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);c.transform(1,0,-.335,1,0,0);
      rect(edge-.48,-.5,.84,1,s<0?'#d62035':'#0274bb');
      rect(edge-.531,-.5,.066,1,paper);
      rect(edge-.598,-.5,.021,1,'#86cce5');c.restore();
    }
    label(title,.595,0,.037,paper,Math.max(1,ratio-1.59));
    return;
  }
  const warm=/MARCHÉ|LANTERNES|JETÉE|ATELIER/.test(title);
  const green=/JARDIN|SERRE|LUCIOLES|PRISME/.test(title);
  fill(warm?'#89241e':green?'#064a46':'#192e48');
  if(warm)for(let i=-edge;i<edge;i+=.081)rect(i,-.5,.028,1,'#70231d');
  for(const s of [-1,1]){
    rect(-edge+.15,.39*s,ratio-.3,.019,warm?'#ffd085':accent);
    rect(s*(edge-.267),-.301,.041,.58,warm?'#ffd085':accent);
  }
  label(title,.562,0,.047,warm||green?paper:accent,ratio-.81,warm?'serif':'sans-serif');
}

// One atlas for the entire tournament. Leave a gutter round each cell so
// distant, mipmapped signs never pick up the neighbouring lettering.
export function citySigns(scene,eco,maxTextureSize=4096) {
  const signs=[];
  function addLabel(x,y,z,width,height,text,color,angle=0) {
    signs.push({x,y,z,width,height,text,color,angle});
  }
  function finish() {
    const canvas=globalThis.document?.createElement('canvas');
    const ctx=canvas?.getContext('2d');
    if(!ctx||!signs.length)return;
    const cols=Math.ceil(Math.sqrt(signs.length/4)), rows=Math.ceil(signs.length/cols);
    const h=Math.min(eco?64:128,Math.floor(maxTextureSize/Math.max(4*cols,rows))),w=4*h;
    canvas.width=w*cols;
    canvas.height=h*rows;
    const positions=[],uvs=[],indices=[];
    signs.forEach(({x,y,z,angle,width,height,text,color},i)=>{
      const col=i%cols+.5,row=Math.floor(i/cols)+.5;
      ctx.save();
      ctx.translate(col*w,row*h);
      ctx.beginPath();
      ctx.rect(-w/2,-h/2,w,h);ctx.clip();
      panel(ctx,h,text,color,width/height);
      ctx.restore();
      for(const dy of [-1,1])for(const dx of [-1,1]){
        positions.push(x+Math.cos(angle)*dx*width/2,y+dy*height/2,z-Math.sin(angle)*dx*width/2);
        uvs.push((col+dx*.489)/cols,1-(row-dy*.48)/rows);
      }
      const j=i*4;
      indices.push(j,j+1,j+2,j+2,j+1,j+3);
    });
    signs.length=0;
    const atlas=new T.CanvasTexture(canvas);
    atlas.colorSpace=T.SRGBColorSpace;
    atlas.anisotropy=eco?1:4;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    const panels=new T.Mesh(geometry,new T.MeshBasicMaterial({map:atlas,toneMapped:false}));
    panels.name='Tournament signage';
    scene.add(panels);
    return atlas;
  }
  return {addLabel,finish};
}
