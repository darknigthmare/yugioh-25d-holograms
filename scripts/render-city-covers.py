"""Render menu covers and campaign scores from the game's cameras and actors."""
import argparse
import base64
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def faces(page):
    return page.evaluate("""async ()=>{
      const source=await (await fetch('/src/ui/BeaconTraveller.js')).text();
      const T=await import(source.match(/from ["']([^"']*three.js[^"']*)/)[1]);
      const {traveller,createTravellerParts}=await import('/src/ui/BeaconTraveller.js');
      const {crowdBatches}=await import('/src/ui/StarCityCrowd.js');
      const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
      const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d');
      const size=192;
      atlas.width=13*size;atlas.height=3*size;
      renderer.setSize(size*2,size*2);
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.27;
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.08,128);
      scene.add(new T.HemisphereLight(0xffedeb,0x848dcc,1.72));
      const key=new T.DirectionalLight(0xffdcc2,3.54);
      key.position.set(.56,.73,.96);
      const rim=new T.DirectionalLight(0x82e0ff,4.19);
      rim.position.set(-.84,.36,-.57);
      scene.add(key,key.target,rim,rim.target);
      const parts=createTravellerParts();
      const dyes=[0xffc15e,0xff808e,0x65eeff,0xffd285,0xaf99ff,0x68f7c0,0x9bd5ff,0xffc15e,0xff9261,0xecc769,0x75edbd,0xb081ff,0x33518c];
      const group=dyes.map((tint,id)=>{
        const actor=traveller(id===12,tint,parts,id%4,id);
        scene.add(actor.root);
        actor.root.visible=false;
        return {actor,tint:new T.Color(tint)};
      });
      const draw=crowdBatches(scene,parts,group,undefined,false);
      const aim=new T.Vector3();
      for(const [id,{actor}] of group.entries()){
        actor.root.visible=true;
        actor.root.rotation.y=id===12?-.39:.39;
        for(let pose=0;pose<3;pose++){
          actor.update(id===10?1.67:.512);
          actor.duelPose(.87,{lp:null,order:pose===1?.93:0,hit:pose===2?.86:0});
          actor.root.getObjectByName('head').getWorldPosition(aim);
          aim.y+=.078;
          camera.position.copy(aim).add(new T.Vector3(0,.026,1.027));
          camera.lookAt(aim);
          draw(camera);
          renderer.render(scene,camera);
          if(renderer.getContext().getError())throw Error('WebGL · portrait '+id);
          ctx.drawImage(renderer.domElement,id*size,pose*size,size,size);
          const pixels=ctx.getImageData(id*size,pose*size,size,size).data;
          if(pixels.filter((v,k)=>k%4===3&&v>127).length<size*size*.14)throw Error('Portrait vide '+id);
        }
        actor.root.visible=false;
      }
      renderer.dispose();
      return atlas.toDataURL('image/webp',.94).split(',')[1];
    }""")


def capture(browser, url, output, name, width, height):
    page=browser.new_page(viewport=dict(width=width,height=height),locale='fr-FR')
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text[:500]) if e.type=='error' else None)
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    def local(route):
        if route.request.url==url+'covers':
            route.fulfill(status=200,content_type='text/html',body='<body style="margin:0;overflow:hidden;"></body>')
        elif route.request.url.startswith(url):
            route.continue_()
        else:
            route.abort()
    page.route('**/*',local)
    page.goto(url+'covers')
    try:
        data=faces(page) if name=='faces' else page.evaluate("""async name=>{
          const canvas=document.createElement('canvas');
          canvas.style.cssText='width:100%;height:100%;display:block;';
          document.body.append(canvas);
          let stage,draw;
          if(name==='harbour'){
            const {createBeaconStage}=await import('/src/ui/BeaconStage.js');
            stage=createBeaconStage(canvas,0,[],false,'ultra');
            draw=dt=>stage.draw({spot:{x:1.55,z:9.75},view:'walk',focus:null,
              yaw:-.058,pitch:-.174,zoom:1,elapsed:1.27,dt,first:true});
          }else{
            const {createCityStage}=await import('/src/ui/StarCityStage.js');
            const {freshCircuit}=await import('/src/content/StarCircuit.js');
            const state=freshCircuit();
            state.intro=true;
            stage=createCityStage(canvas,state,false,'ultra');
            const square=name==='arena';
            const focus={shot:square?'square':'clock',light:square?'sunset':'day',
              weather:square?'after':'clear',yaw:square?.007:.018,pitch:square?.057:.018,
              focal:square?1.043:.94,avatar:false,optic:'cinema',frozen:false};
            stage.setWeather(focus.weather);
            stage.setTime(focus.light);
            draw=dt=>stage.draw('photo',focus,0,1,1.9,dt,0);
          }
          try{
            await stage.ready();
            draw(.12);
            await stage.ready();
            await document.fonts.ready;
            draw(.25);
            if(stage.context().getError())throw Error('WebGL · '+name);
            return canvas.toDataURL('image/webp',.94).split(',')[1];
          }finally{stage.dispose();}
        }""",name)
        assert not errors,errors[:5]
        raw=base64.b64decode(data)
        assert raw[:4]==b'RIFF' and raw[8:12]==b'WEBP'
        (output/(name+'.webp')).write_bytes(raw)
        print(name,len(raw),flush=True)
    finally:
        page.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:5173/')
    args.add_argument('--output',type=Path,required=True)
    args.add_argument('--width',type=int,default=1280)
    args.add_argument('--height',type=int,default=870)
    args.add_argument('--only',choices=['arena','clock','harbour','faces'],action='append')
    options=args.parse_args()
    url=options.url.rstrip('/')+'/'
    assert urlsplit(url).hostname in ['localhost','127.0.0.1']
    options.output.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
           args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for name in options.only or ['clock','arena','harbour','faces']:
            capture(browser,url,options.output,name,options.width,options.height)
        browser.close()
