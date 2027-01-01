export const millenniumItems=Object.freeze([
 ['puzzle','Puzzle Millénium','Réunir les sceaux','Réunit les six épreuves dans la chambre finale.'],
 ['ring','Anneau Millénium','Détecter une présence','Ses cinq pointes indiquent le sceau qui résonne.'],
 ['key','Clé Millénium','Ouvrir une porte de l’âme','Ouvre le passage intérieur et révèle le souvenir derrière la porte.'],
 ['scale','Balance Millénium','Peser le cœur','Compare les aveux aux traces publiques inscrites dans la salle.'],
 ['necklace','Collier Millénium','Voir le futur','Montre les trois signes à franchir dans l’ordre.'],
 ['eye','Œil Millénium','Lire un souvenir','Révèle les souvenirs du gardien de cette chambre.'],
 ['rod','Baguette Millénium','Commander le gardien','Dirige le gardien vers le levier puis libère le passage.']
].map(([id,label,power,description])=>Object.freeze({id,label,power,description,reference:'https://yugipedia.com/wiki/Millennium_'+({puzzle:'Puzzle',ring:'Ring',key:'Key',scale:'Scale',necklace:'Necklace',eye:'Eye',rod:'Rod'}[id])})));
const itemIds=millenniumItems.map(v=>v.id);
export const shadowHeight=128;
export const shadowSaveKey='ygo_shadow_trials_v1';
export const shadowSpawn=Object.freeze({x:0,z:13,yaw:0});
const definitions=[
 ['ring',-19,10,'La salle des cinq pointes',['Chandelle verte','Chandelle bleue','Chandelle rouge'],[1,2,0],
  ['Les pointes vibrent vers la chandelle bleue.','La trace se déplace vers la chandelle rouge.','Le dernier écho vient de la chandelle verte.']],
 ['key',19,10,'La porte de l’âme',['Œil','Chacal','Aile'],[2,1],
  ['Derrière la porte, le souvenir montre une aile.','Dans le second souvenir, un chacal protège la sortie.']],
 ['scale',-19,-10,'Le poids du cœur',['Accuser sans preuve','Reconnaître sa faute','Cacher la trace'],[1,1],
  ['Le gardien a brisé la lampe. Seul l’aveu correspond à la trace visible.','La seconde lampe porte la même marque. Le cœur s’allège en reconnaissant son geste.']],
 ['necklace',19,-10,'Les portes du futur',['Soleil','Lune','Étoile'],[2,0,1],
  ['La vision montre Étoile, puis Soleil, puis Lune.','La vision se poursuit par le Soleil.','La dernière porte porte la Lune.']],
 ['eye',-19,-30,'Le souvenir du gardien',['Sable bleu','Sable rouge','Sable blanc'],[0,2],
  ['Le souvenir public montre le gardien passer dans le sable bleu.','Le souvenir suivant le montre revenir dans le sable blanc.']],
 ['rod',19,-30,'La grille et le gardien',['Revenir au seuil','Tenir le levier','Ouvrir la grille'],[1,2,0],
  ['Commande au gardien de tenir le levier.','Le levier maintenu permet maintenant d’ouvrir la grille.','Le passage est ouvert. Fais revenir le gardien au seuil.']],
 ['puzzle',0,-54,'La chambre du Puzzle',['Briser les sceaux','Réunir les six sceaux','Abandonner la lumière'],[1],
  ['Les six lueurs convergent. Le Puzzle peut réunir les sceaux.']]
];
export const shadowTrials=Object.freeze(definitions.map(([id,x,z,title,choices,order,hints],index)=>{
 const altar={x:id==='puzzle'?x:x-Math.sign(x)*4.4,z:id==='puzzle'?z+3:z};
 return Object.freeze({id,index,x,z,title,choices:Object.freeze(choices),order:Object.freeze(order),hints:Object.freeze(hints),altar:Object.freeze(altar),
  nodes:Object.freeze((id==='puzzle'?[[-4,-2],[0,-3],[4,-2]]:[[-3,-3],[0,3],[3,-3]]).map(([dx,dz],choice)=>Object.freeze({x:x+dx,z:z+dz,choice,id:'node-'+id+'-'+choice}))),
  bounds:Object.freeze({x0:x-(id==='puzzle'?8:7),x1:x+(id==='puzzle'?8:7),z0:z-7,z1:z+7})});
}));
export const shadowSurfaces=Object.freeze([
 {x0:-7,x1:7,z0:4,z1:16}, {x0:-2,x1:2,z0:-50,z1:6},
 ...shadowTrials.map(t=>t.bounds),
 ...shadowTrials.filter(t=>t.id!=='puzzle').map(t=>({x0:Math.min(0,t.x),x1:Math.max(0,t.x),z0:t.z-2,z1:t.z+2}))
]);
const within=(p,b)=>p.x>=b.x0&&p.x<=b.x1&&p.z>=b.z0&&p.z<=b.z1;
export const shadowFloor=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&shadowSurfaces.some(b=>within({x,z},b));
export function shadowWalkable(x,z,progress,radius=.27){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!shadowFloor(x+radius*Math.cos(a),z+radius*Math.sin(a)))return false;}
 // The Key opens a real barrier inside its room. Its pedestal stays on
 // the entrance side, so the power can never lock the player outside.
 if(!progress?.unlocks?.key&&!progress?.solved?.includes('key')&&!progress?.hints?.key&&Math.abs(x-16.5)<radius+.12&&z>3&&z<17)return false;
 if(!progress?.unlocks?.rod&&!progress?.solved?.includes('rod')&&(progress?.steps?.rod||0)<2&&Math.abs(x-22.5)<radius+.1&&z>-37&&z<-23)return false;
 for(const trial of shadowTrials){
  if(Math.abs(x-trial.altar.x)<.64+radius&&Math.abs(z-trial.altar.z)<.64+radius)return false;
  for(const node of trial.nodes)if(Math.abs(x-node.x)<.36+radius&&Math.abs(z-node.z)<.36+radius)return false;
 }
 return true;
}
export function shadowRoom(p){return shadowTrials.find(t=>within(p,t.bounds))||null;}
export function freshShadow(){return {acquired:['puzzle'],equipped:'puzzle',solved:[],steps:{},hints:{},focus:3,failures:0,unlocks:{key:false,rod:false},won:false,last:'Le Puzzle éclaire le vestibule. Six chambres donnent accès à la dernière épreuve.'};}
export function shadowAction(state,command){
 if(!state||!command)return null;
 const {type,id,index}=command,item=millenniumItems.find(v=>v.id===id),trial=shadowTrials.find(v=>v.id===id);
 if(!item)return null;
 const next={...state,acquired:[...state.acquired],solved:[...state.solved],steps:{...state.steps},hints:{...state.hints},unlocks:{...state.unlocks}};
 if(type==='claim'){
  if(next.acquired.includes(id))return null;
  next.acquired.push(id);next.equipped=id;next.last=item.label+' rejoint ton équipement.';return next;
 }
 if(type==='equip'){
  if(!next.acquired.includes(id))return null;
  next.equipped=id;next.last=item.label+' équipé.';return next;
 }
 if(next.equipped!==id||!next.acquired.includes(id)||next.solved.includes(id))return null;
 if(id==='puzzle'&&next.solved.length<6)return null;
 if(type==='power'){
  next.hints[id]=true;if(id==='key')next.unlocks.key=true;next.last=trial.hints[next.steps[id]||0];return next;
 }
 if(type!=='choose'||!Number.isInteger(index)||index<0||index>=trial.choices.length||!next.hints[id])return null;
 const phase=next.steps[id]||0;
 if(trial.order[phase]===index){
  next.steps[id]=phase+1;if(id==='rod'&&next.steps[id]>=2)next.unlocks.rod=true;
  if(next.steps[id]===trial.order.length){
   next.solved.push(id);next.focus=3;next.last='Le sceau s’illumine. Cette épreuve est conservée.';
   if(id==='puzzle'){next.won=true;next.last='Les sept lueurs se rejoignent. Le passage vers la ville est ouvert.';}
  }else next.last='Cette trace est juste. Active encore le pouvoir pour lire la suite.';
  next.hints[id]=false;
 }else{
  next.focus--;next.steps[id]=0;next.hints[id]=false;
  next.last='Les Ombres brouillent la piste. L’épreuve reprend, les autres sceaux restent acquis.';
  if(next.focus===0){next.focus=3;next.failures++;next.last='Les Ombres te renvoient au vestibule. Les sceaux déjà obtenus sont conservés.';}
 }
 return next;
}
export function parseShadow(value){
 try{
  const data=typeof value==='string'?JSON.parse(value):value;
  if(data?.format!=='ygo-shadow-trials'||data.version!==1)return null;
  const s=data.progress;
  if(!s||!Array.isArray(s.acquired)||!Array.isArray(s.solved)||s.acquired.length>7||s.solved.length>7)return null;
  if(new Set(s.acquired).size!==s.acquired.length||new Set(s.solved).size!==s.solved.length)return null;
  if(!s.acquired.includes('puzzle')||s.acquired.some(id=>!itemIds.includes(id))||s.solved.some(id=>!s.acquired.includes(id)))return null;
  if(!s.acquired.includes(s.equipped)||s.solved.includes('puzzle')&&s.solved.length!==7)return null;
  if(!Number.isInteger(s.focus)||s.focus<1||s.focus>3||!Number.isSafeInteger(s.failures)||s.failures<0)return null;
  const result={...freshShadow(),acquired:[...s.acquired],equipped:s.equipped,solved:[...s.solved],focus:s.focus,failures:s.failures};
  for(const trial of shadowTrials){
   const step=s.steps?.[trial.id]??0,seen=s.hints?.[trial.id]??false;
   if(!Number.isInteger(step)||step<0||step>trial.order.length||typeof seen!=='boolean')return null;
   if((step||seen)&&!s.acquired.includes(trial.id))return null;
   if(s.solved.includes(trial.id)!==(step===trial.order.length))return null;
   result.steps[trial.id]=step;result.hints[trial.id]=seen;
  }
  for(const id of ['key','rod']){const open=s.unlocks?.[id]??(id==='key'?!!result.hints.key||result.solved.includes('key'):(result.steps.rod||0)>=2);if(typeof open!=='boolean'||open&&!result.acquired.includes(id))return null;result.unlocks[id]=open;}
  result.won=result.solved.length===7;
  result.last=result.won?'Les sept sceaux sont réunis.':'Le labyrinthe retrouve les sceaux de ta dernière visite.';
  const q=data.position;
  const p=q&&shadowWalkable(q.x,q.z,result)&&Number.isFinite(q.yaw)?{x:q.x,z:q.z,yaw:q.yaw%(Math.PI*2)}:{...shadowSpawn};
  return {progress:result,p:{...p,pitch:0,first:false,aim:null}};
 }catch{return null;}
}
export function loadShadow(win=globalThis.window){
 try{return parseShadow(win?.localStorage?.getItem(shadowSaveKey))||{progress:freshShadow(),p:{...shadowSpawn,pitch:0,first:false,aim:null}};}
 catch{return {progress:freshShadow(),p:{...shadowSpawn,pitch:0,first:false,aim:null}};}
}
export function saveShadow(progress,p,win=globalThis.window){
 try{
  win?.localStorage?.setItem(shadowSaveKey,JSON.stringify({format:'ygo-shadow-trials',version:1,progress:{acquired:progress.acquired,equipped:progress.equipped,solved:progress.solved,steps:progress.steps,hints:progress.hints,focus:progress.focus,failures:progress.failures,unlocks:progress.unlocks},position:{x:p.x,z:p.z,yaw:Number.isFinite(p.yaw)?p.yaw:0}}));
  return !!win?.localStorage;
 }catch{return false;}
}
export function shadowPath(from,to,progress){
 if(!shadowWalkable(from.x,from.z,progress)||!shadowWalkable(to.x,to.z,progress))return null;
 const size=1,points=new Map(),key=(x,z)=>x+','+z;
 const gridNear=p=>{
  const options=[];
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const x=Math.round(p.x)+dx,z=Math.round(p.z)+dz;if(!shadowWalkable(x,z,progress))continue;
   const length=Math.hypot(x-p.x,z-p.z),n=Math.max(1,Math.ceil(length/.1));let clear=true;
   for(let j=1;j<=n;j++)if(!shadowWalkable(p.x+(x-p.x)*j/n,p.z+(z-p.z)*j/n,progress)){clear=false;break;}
   if(clear)options.push({x,z,length});
  }
  return options.sort((a,b)=>a.length-b.length)[0];
 };
 const start=gridNear(from),end=gridNear(to);if(!start||!end)return null;
 if(!shadowWalkable(start.x,start.z,progress)||!shadowWalkable(end.x,end.z,progress))return null;
 const queue=[start];points.set(key(start.x,start.z),null);
 for(let n=0;n<queue.length;n++){
  const p=queue[n],k=key(p.x,p.z);
  if(p.x===end.x&&p.z===end.z){
   const path=[{x:to.x,z:to.z}];let q=p;
   while(q){path.push(q);q=points.get(key(q.x,q.z));}
   path.reverse();return path;
  }
  for(const [dx,dz] of [[size,0],[-size,0],[0,size],[0,-size]]){
   const x=p.x+dx,z=p.z+dz,c=key(x,z);
   if(points.has(c)||!shadowWalkable(x,z,progress))continue;
   // The midpoint prevents the one-cell search from hopping over a gate.
   if(!shadowWalkable(p.x+dx*.5,p.z+dz*.5,progress))continue;
   points.set(c,p);queue.push({x,z});
  }
 }
 return null;
}
export function moveShadow(p,dt,keys=new Set(),stick=null,progress){
 dt=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
 const down=k=>keys.has(k),axis=stick?.z||0;
 let x=(down('d')||down('arrowright')?1:0)-(down('a')||down('q')||down('arrowleft')?1:0)+(stick?.x||0);
 let z=(down('s')||down('arrowdown')?1:0)-(down('w')||down('z')||down('arrowup')?1:0)+axis;
 if(x||z)p.aim=null;
 if(p.aim?.length){
  const target=p.aim[0],distance=Math.hypot(target.x-p.x,target.z-p.z);
  if(distance<.08){p.aim.shift();if(!p.aim.length)p.aim=null;}
  else{x=(target.x-p.x)/distance;z=(target.z-p.z)/distance;}
 }
 if(!p.aim&&p.first){const a=p.yaw||0,c=Math.cos(a),s=Math.sin(a),oldX=x;x=c*x+s*z;z=-s*oldX+c*z;}
 const length=Math.hypot(x,z);if(!length)return false;
 const speed=keys.has('shift')?4.6:3.2;
 x=x/Math.max(1,length)*dt*speed;z=z/Math.max(1,length)*dt*speed;
 const steps=Math.max(1,Math.ceil(Math.hypot(x,z)/.1));let moved=false;
 for(let i=0;i<steps;i++){
  if(shadowWalkable(p.x+x/steps,p.z,progress)){p.x+=x/steps;moved=true;}
  if(shadowWalkable(p.x,p.z+z/steps,progress)){p.z+=z/steps;moved=true;}
 }
 if(moved)p.bearing=Math.atan2(x,z);return moved;
}

export const readShadowProgress=board=>loadShadow(board?.ownerDocument?.defaultView||board||globalThis.window).progress;

export function shadowApproach(from,target,progress){
 if(Math.hypot(from.x-target.x,from.z-target.z)<1.9&&shadowWalkable(from.x,from.z,progress))return {x:from.x,z:from.z};
 const points=[];
 for(let k=0;k<16;k++){
  const a=k*Math.PI/8,x=target.x+1.4*Math.cos(a),z=target.z+1.4*Math.sin(a);
  if(shadowWalkable(x,z,progress))points.push({x,z});
 }
 return points.sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z))[0]||null;
}
