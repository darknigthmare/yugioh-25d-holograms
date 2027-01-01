import { venuePerspective } from './CampaignTable.js';

// Play, aim and review share one full-screen lens. It is opened on
// demand. Leaving a board, a prompt or a target cancels outstanding
// WebGL imports, pointer actions and requests to draw the next frame.
export function arenaView(doc,sound){
  let current;
  const reduced=()=>!!doc.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const duration=2.48;
  const root=doc.createElement('dialog');
  const available=()=>!!venuePerspective()&&typeof root.showModal==='function';
  root.className='ring-view';
  root.setAttribute('role','dialog');
  root.setAttribute('aria-modal','true');
  root.setAttribute('aria-labelledby','ring-title');
  root.innerHTML=`
    <header>
      <div><small></small><h2 id="ring-title"></h2></div>
      <button type="button" data-ring="close" autofocus></button>
    </header>
    <div class="ring-window">
      <div class="ring-print"><div></div><i>VS</i><div></div></div>
      <small aria-live="polite"></small>
    </div>
    <footer>
      <div class="ring-feed" role="status" aria-atomic="true">
        <strong></strong><span></span><strong></strong>
      </div>
      <div class="ring-bar">
        <button type="button" data-ring="prev" aria-label="Cible précédente">‹</button>
        <span class="ring-count"></span>
        <button type="button" data-ring="next" aria-label="Cible suivante">›</button>
        <button type="button" data-ring="declare">Déclarer l’attaque</button>
        <button type="button" data-ring="play">Lecture</button>
        <button type="button" data-ring="scale" aria-pressed="false">Grande projection</button>
        <input aria-label="Instant du combat" type="range" min="0" max="2480" value="0" step="10">
        <output></output>
      </div>
    </footer>`;
  const get=sel=>root.querySelector(sel);
  const control=name=>get('[data-ring='+name+']');
  const print=get('.ring-print'),screen=get('.ring-window'),notice=get('.ring-window small');
  const [a,d]=get('.ring-feed').querySelectorAll('strong');
  const slide=get('input'),readout=get('output'),play=control('play');
  const back=control('close');
  function close(){
    const scene=current;
    if(!scene)return;
    current=null;
    scene.controller.abort();
    cancelAnimationFrame(scene.frame);
    scene.observer?.disconnect();
    scene.canvas.remove();
    root.close();
    print.firstElementChild.replaceChildren();
    print.lastElementChild.replaceChildren();
    a.textContent=d.textContent=notice.textContent=get('.ring-feed span').textContent='';
    if(doc.activeElement===doc.body&&scene.focus?.isConnected)scene.focus.focus({preventScroll:true});
  }
  function card(place,figure){
    place.replaceChildren();
    place.className=figure?.back?'ring-back':figure?'':'ring-lp';
    if(figure?.src){
      const image=doc.createElement('img');
      image.alt='';
      image.src=figure.src;
      place.appendChild(image);
    }else place.textContent=figure?figure.name:'LP';
  }
  function focus(scene,index){
    const shot=scene.choose?scene.choose.lens(index):scene.take;
    if(!shot||current!==scene){if(scene===current)close();return;}
    scene.take=shot;
    scene.index=index;
    a.textContent=shot.attacker.name;
    d.textContent=shot.defender?shot.defender.name:'Attaque directe';
    a.title=a.textContent;
    d.title=d.textContent;
    get('.ring-feed span').textContent=shot.caption;
    card(print.firstElementChild,shot.attacker);
    card(print.lastElementChild,shot.defender);
    if(scene.choose){
      get('.ring-count').textContent=`Cible ${index+1} / ${scene.choose.count}`;
      control('declare').setAttribute('aria-label','Déclarer l’attaque · '+d.textContent+' · '+shot.caption);
    }
    request(scene);
  }
  function request(scene){
    if(scene!==current||scene.frame||!scene.draw)return;
    scene.frame=requestAnimationFrame(ms=>paint(scene,ms));
  }
  function fail(scene){
    if(current!==scene)return;
    scene.canvas.hidden=true;
    print.hidden=false;
    scene.draw=null;
    notice.textContent='Vue des cartes · 3D indisponible';
    play.hidden=slide.hidden=readout.hidden=true;
    control('scale').hidden=true;
  }
  function timing(scene){
    slide.value=String(Math.round(scene.t*1000));
    readout.textContent=scene.t.toFixed(2).replace('.',',')+' s';
    play.textContent=scene.playing?'Pause':scene.t>=duration?'Rejouer':'Lecture';
  }
  function paint(scene,ms){
    if(scene!==current||!scene.draw)return;
    scene.frame=0;
    const delta=scene.stamp?Math.max(0,Math.min(.091,(ms-scene.stamp)/1000)):0;
    const {take}=scene;
    scene.stamp=ms;
    if(scene.playing){
      const last=scene.t;
      scene.t+=delta;
      if(take.replay){
        if(last<.45&&scene.t>=.45)sound(take.attacker);
        if(scene.t>=duration){scene.t=duration;scene.playing=false;}
        timing(scene);
      }
    }
    try{
      scene.draw(scene.immersive?(scene.largeTake??={...take,immersive:true}):take,scene.t,scene.playing?delta:0);
    }catch{fail(scene);return;}
    notice.textContent='';
    print.hidden=true;
    if(scene.playing)request(scene);
  }
  async function show(choose,take){
    if(current||!available()||choose?.signal.aborted||(!choose&&!take))return;
    const site=venuePerspective(),still=reduced();
    const canvas=doc.createElement('canvas'),controller=new AbortController();
    const scene=current={choose,take,canvas,controller,focus:doc.activeElement,immersive:false,label:site.label,
      t:still&&take?1.08:0,stamp:0,playing:!still,frame:0};
    const {signal}=controller;
    site.signal.addEventListener('abort',close,{signal});
    choose?.signal.addEventListener('abort',close,{signal});
    if(!root.isConnected)doc.body.append(root);
    for(const key of ['prev','next'])control(key).hidden=!choose||choose.count===1;
    control('declare').hidden=get('.ring-count').hidden=!choose;
    control('scale').hidden=!!choose;
    control('scale').setAttribute('aria-pressed','false');
    play.hidden=slide.hidden=readout.hidden=!!choose;
    root.dataset.mode=choose?'target':'replay';
    print.hidden=false;
    screen.prepend(canvas);
    back.textContent=choose?'Plateau':'Journal';
    get('header small').textContent=choose?'Combat · Choisir une cible':
      'Impact confirmé'+(take.turn?' · Tour '+take.turn:'');
    get('h2').textContent=site.label;
    notice.textContent='Ouverture de l’arène…';
    focus(scene,choose?.index??0);
    if(current!==scene)return;
    timing(scene);
    root.showModal();
    back.focus({preventScroll:true});
    canvas.addEventListener('bench-ready',()=>request(scene),{signal});
    canvas.addEventListener('webglcontextlost',()=>fail(scene),{signal});
    if(typeof ResizeObserver==='function'){
      scene.observer=new ResizeObserver(()=>request(scene));
      scene.observer.observe(screen);
    }
    scene.draw=await site.open(canvas,still,signal);
    if(current!==scene)return;
    if(!scene.draw){fail(scene);return;}
    request(scene);
  }
  function step(delta){
    const n=current?.choose?.count;
    if(n>1)focus(current,(current.index+delta+n)%n);
  }
  function toggle(){
    if(!current?.take.replay||!current.draw)return;
    if(current.t>=duration)current.t=0;
    current.playing=!current.playing;
    current.stamp=0;
    timing(current);
    request(current);
  }
  function seek(t){
    if(!current?.take.replay)return;
    current.t=Math.min(duration,Math.max(0,t));
    current.playing=false;
    timing(current);
    request(current);
  }
  slide.addEventListener('input',()=>seek(Number(slide.value)/1000));
  root.addEventListener('cancel',e=>{e.preventDefault();close();});
  root.addEventListener('click',e=>{
    e.stopPropagation();
    if(!current)return;
    const {choose,index}=current;
    const key=e.target.dataset.ring;
    if(key==='close')close();
    if(key==='next')step(1);
    if(key==='prev')step(-1);
    if(key==='play')toggle();
    if(key==='scale'&&!choose){current.immersive=!current.immersive;control('scale').setAttribute('aria-pressed',String(current.immersive));get('h2').textContent=current.immersive?'Arène holographique · Grandes projections':current.label;request(current);}
    if(key==='declare'&&choose){
      close();
      if(!choose.signal.aborted)choose.declare(index);
    }
  });
  root.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(!current||e.altKey||e.ctrlKey||e.metaKey||e.target===slide)return;
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();
      const direction=e.key==='ArrowRight'?1:-1;
      if(current.choose)step(direction);
      else seek(current.t+.05*direction);
    }
    if(e.key==='Escape'){e.preventDefault();close();}
  });
  return {available,active:()=>!!current,choose:args=>show(args),review:shot=>show(null,shot),close};
}
