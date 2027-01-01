import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function attachDuelGazer(head,{eco=false}={}){
  if(!head)return null;
  const root=new T.Group();root.name='Duel Gazer';root.userData.duelGazer=true;
  root.position.set(.043,.081,.13);
  head.add(root);
  const bits=[];
  function part(g,color){
    const c=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3){colors[i]=c.r;colors[i+1]=c.g;colors[i+2]=c.b;}
    g.setAttribute('color',new T.BufferAttribute(colors,3));bits.push(g);
  }
  part(new T.TorusGeometry(.041,.009,eco?5:8,eco?16:32),0xd9e6ef);
  part(new T.TorusGeometry(.034,.004,eco?4:6,eco?16:32).translate(0,0,.005),0xd84e37);
  part(new T.BoxGeometry(.045,.018,.014).translate(.044,.014,-.008),0x363557);
  part(new T.BoxGeometry(.054,.012,.014).rotateY(-.74).translate(.076,.014,-.029),0xe0e7e6);
  part(new T.BoxGeometry(.028,.039,.023).translate(.101,.004,-.05),0x393455);
  part(new T.BoxGeometry(.029,.006,.003).translate(.059,.025,.002),0xf1a335);
  const geometry=mergeGeometries(bits);
  for(const g of bits)g.dispose();
  const body=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.36}));
  body.name='Duel Gazer · monture';root.add(body);
  const lens=new T.Mesh(new T.CircleGeometry(.033,eco?16:32),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;void main(){float r=length(p-.5)*2.;float rim=smoothstep(.67,.96,r);float reticle=(1.-smoothstep(.007,.018,min(abs(p.x-.5),abs(p.y-.5))))*.18;gl_FragColor=vec4(mix(vec3(.08,.57,.79),vec3(.44,.94,1.),rim),.18+.48*rim+reticle);}'
  }));
  lens.name='Duel Gazer · lentille AR';lens.position.z=.007;root.add(lens);
  let disposed=false;
  return {root,
    set(enabled){root.visible=enabled;for(const m of root.children)m.visible=enabled;},
    dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const m of root.children){m.geometry.dispose();m.material.dispose();}root.clear();}
  };
}

export function setGazerVisibility(scene,enabled){
  scene?.traverse?.(o=>{
    o.setDuelGazer?.(enabled);
    if(o.userData?.duelGazer){o.visible=enabled;for(const m of o.children)m.visible=enabled;}
  });
}

export function gazerSummary(readout){
  if(!readout?.length)return 'Vision AR · Cartes publiques';
  const lines=[];
  for(const owner of ['player','opponent']){
    const cards=readout.filter(c=>c.owner===owner);
    if(!cards.length)continue;
    const best=cards.reduce((a,b)=>a.value>=b.value?a:b);
    const zone=(best.zoneType==='main'?'M':'E')+(best.zoneIndex+1);
    lines.push((owner==='player'?'Vous':'Adv.')+' · '+zone+' '+best.stat+' '+best.value);
  }
  return lines.join('  /  ');
}

export function syncGazerHUD(layer,enabled,readout){
  if(!enabled){layer?.querySelector?.('.duel-gazer-hud')?.remove();if(layer?.dataset)delete layer.dataset.duelGazer;return;}
  if(!layer?.ownerDocument||!layer.dataset||!layer.querySelector)return;
  layer.dataset.duelGazer='true';
  let hud=layer.querySelector('.duel-gazer-hud');
  const summary=gazerSummary(readout);
  if(hud){
    const value=hud.querySelector?.('small');
    if(value&&value.textContent!==summary)value.textContent=summary;
    return;
  }
  hud=layer.ownerDocument.createElement('div');hud.className='duel-gazer-hud';hud.setAttribute('aria-hidden','true');
  const title=layer.ownerDocument.createElement('span');title.textContent='DUEL GAZER · AR';
  const help=layer.ownerDocument.createElement('small');help.textContent=summary;
  hud.append(title,help);layer.appendChild(hud);
}
