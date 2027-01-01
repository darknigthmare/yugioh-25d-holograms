"""Exercise the combat shaders, their CPU reference and the thirteen public jets locally.

Run after npm ci with Python Playwright and Chromium installed.
python3 -B scripts/audit-combat-particles.py --output ../combat --capture
"""
import argparse
import base64
import json
import os
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright


base = runpy.run_path(str(Path(__file__).with_name('audit-arena-lighting.py')))
origin, root = base['ORIGIN'], base['ROOT']
html = base['HTML'].replace('"three":', '"three/addons/":"/node_modules/three/examples/jsm/","three":')


def serve(route, before=None):
    url = route.request.url
    if url == origin:
        return route.fulfill(content_type='text/html', body=html)
    if before and url.startswith(origin+'src/'):
        path = (before / url[len(origin):]).resolve()
        if path.suffix == '.js' and path.is_relative_to(before/'src') and path.is_file():
            return route.fulfill(content_type='application/javascript', path=path)
        return route.abort()
    if url in (origin+'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
               origin+'node_modules/three/examples/jsm/modifiers/TessellateModifier.js'):
        return route.fulfill(content_type='application/javascript', path=root/url[len(origin):])
    if url == origin+'src/ui/TokenFrenchNames.json':
        return route.fulfill(content_type='application/json', path=root/'src/ui/TokenFrenchNames.json')
    return base['serve'](route)


measure = r"""async ({capture,previous}) => {
    const T = await import('three');
    const {createCombatVisualEffect} = await import('/src/ui/CombatVisualEffects.js');
    const {createArenaBloom,markEmitters} = await import('/src/ui/ArenaBloom.js');
    const width=540, height=324;
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(width,height);
    renderer.setClearColor(0x050c17);
    const canvas=renderer.domElement, gl=renderer.getContext();
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,width/height,.05,110);
    const shots={}, reference=[], swarms=[], bursts=[], battles=[];
    function check(ok,reason) { if (!ok) throw Error(reason); }
    function photo(name) {
        if (capture) shots[name]=canvas.toDataURL('image/jpeg',.94).split(',')[1];
    }
    function frame() {
        renderer.render(scene,camera);
        return pixels();
    }
    function pixels() {
        const data=new Uint8Array(width*height*4);
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        check(gl.getError()===gl.NO_ERROR && !gl.isContextLost(),'WebGL error');
        return data;
    }
    function diff(a,b,threshold=0) {
        let n=0;
        for(let i=0;i<a.length;i+=4) {
            const delta=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
            if(delta>threshold)n++;
        }
        return n;
    }
    const source=[-2.8,.65,.1], target=[1.6,.65,0];
    const slots=Array.from({length:24},(_,i)=>[-6.3+2.49*(i%6),.54,-4.2+Math.floor(i/6)*2.8]);
    const attack=(id)=>({kind:'attack',attackStage:'impact',card:{id},source,target});
    const cases=[
        ['embers',attack(15808381)], ['plume',attack(74677422)], ['ice',attack(1295442)],
        ['lightning',attack(52265835)], ['skull',attack(70781052)], ['water',attack(23771716)],
        ['field',{kind:'activate',card:{id:'22702055'},source:target}],
        ...['burning-magic','torrential-tribute','raigeki'].map(profile=>
            [profile,{profile,source,destructionSlots:slots}])
    ];
    const groups=[
        ['shatter',{kind:'destroy',card:{id:89631139},source:target}],
        ['mixed-return',{profile:'mixed-return',source,destructionSlots:slots,
            graveyardCount:7,banishedSource:[2,.52,3]}],
        ...['revival-pair','revival-wave','field-release','field-wave','field-reentry',
            'burial-return','primal-seed','acquisitiveness','release-extra',
            'mass-production','salvage','soul-release','big-burn','dark-mirror','system-down',
            'needle-ceiling','final-destiny','catastrophe','lightning-vortex','burning-attack',
            'burning-magic','heavy-storm','mirror-force'].map(profile=>
            [profile,{profile,source,destructionSlots:slots}]),
        ...['revival-pair','revival-wave'].map(profile=>
            [profile+'-rays',{profile,source,destructionSlots:slots}])
    ];
    // Use the identical instance buffers and draw state, changing only
    // the trajectory calculation. Compare all four elements and 24 slots.
    const lots=previous?[]:[...cases,...groups.map(([id,value])=>[id,value,true])];
    for(const [name,opts,swarm] of lots){
        const gpu=createCombatVisualEffect(opts), cpu=createCombatVisualEffect(opts);
        const particles=/^(fire-embers|ice-shards|lightning-arcs|water-spray)$/;
        const batch=gpu.group.children.find(o=>swarm
            ? o.geometry?.attributes.swarmSite&&(o.name==='revival-rays')===name.endsWith('-rays')
            : particles.test(o.name));
        check(batch,name);
        const sample=cpu.group.getObjectByName(batch.name);
        sample.material.customProgramCacheKey=()=>'reference-basic';
        sample.material.onBeforeCompile=()=>{};
        for(const fx of [gpu,cpu])for(const mesh of fx.group.children)
            if(mesh.name!==batch.name)mesh.layers.disable(0);
        if(opts.destructionSlots){
            camera.position.set(1.7,13,9.5); camera.lookAt(0,1.3,0);
        }else{
            camera.position.set(-.6,3.8,7.8); camera.lookAt(0,1.4,0);
        }
        const draw=(fx,t)=>{
            fx.update(t);
            scene.add(fx.group);
            const data=frame();
            scene.remove(fx.group);
            check(renderer.info.render.calls===1,'instance budget '+name);
            return data;
        };
        const empty=frame();
        const times=swarm?[.34,.54,.73,.50]:[.68,.75,.86,.78];
        const warm=draw(gpu,times.at(-1));
        photo((swarm?'zones-':'board-')+name);
        const versions=()=>[batch.instanceMatrix,batch.instanceColor,...Object.values(batch.geometry.attributes)]
            .map(a=>a?.version??0).join('/');
        const initial=versions();
        let different=0,active=0;
        for(const t of times){
            const data=draw(gpu,t), ref=draw(cpu,t);
            if(t===times.at(-1))check(!diff(data,warm),'seek '+name);
            active+=diff(empty,ref,1);
            // Allow subpixel rasterization differences on thin edges.
            different+=diff(data,ref,18);
        }
        check(initial===versions(),'buffer upload '+name);
        check(active>0&&different<.04*active,'trajectory '+name+': '+different+'/'+active);
        const avoidedBytes=batch.instanceMatrix.array.byteLength+(swarm?0:batch.instanceColor?.array.byteLength??0);
        const staticBytes=swarm?batch.geometry.attributes.swarmSite.array.byteLength:batch.count*32;
        (swarm?swarms:reference).push({name,batch:batch.name,count:batch.count,different,active,avoidedBytes,staticBytes});
        gpu.dispose();
        cpu.dispose();
    }
    // Measure the halo separately from the contact burst. Include real
    // grouped zones, preparation at the source, and destruction fragments.
    const bloom=createArenaBloom();
    const signatures=[89631139,74677422,91152256,70781052,46986414,38033121,32452818,97590747];
    const generic=[23995346,15025844,41392891,5053103,15808381,23771716,1295442,52265835,
                   13039848,71625222,31560081,67922702];
    const attacks=new Set();
    for (const opts of [...signatures.map(attack), ...generic.map(attack),
        {...attack(89631139),attackStage:'charge'},
        {kind:'destroy',card:{id:89631139},source:target},
        {profile:'feather-duster',source,destructionSlots:slots}]) {
        const fx=createCombatVisualEffect(opts);
        const {shape}=fx.profile;
        const index=bursts.length, id=opts.card?.id??null;
        const impactTime=previous?previous[index].impactTime:fx.impactTime??null;
        if(previous)check(previous[index].id===id&&previous[index].shape===shape,'mismatched baseline '+index);
        if(impactTime)attacks.add(fx.profile.id);
        if(opts.destructionSlots){
            camera.position.set(1.7,13,9.5); camera.lookAt(0,1.3,0);
        }else{
            camera.position.set(-.6,3.8,7.8); camera.lookAt(0,1.4,0);
        }
        scene.add(fx.group);
        const materials=new Set();
        const spray=fx.group.getObjectByName('energy-sparks')||
            fx.group.children.find(o=>/^(fire-embers|ice-shards|lightning-arcs|water-spray)$/.test(o.name));
        check(previous||spray,'missing spray '+shape);
        const attrs=Object.values(spray?.geometry.attributes??{});
        const versions=()=>attrs.map(a=>a.version).join('/');
        if(!previous&&impactTime){
            fx.update(impactTime-.001);
            check(!spray.visible&&!fx.group.getObjectByName('impact-wave').visible,
                'premature contact '+shape);
        }
        const t=previous?previous[index].sample:shape==='charge'?.39:(impactTime??.53)*.63+.37;
        fx.update(t);
        const initial=frame(), uploaded=versions();
        const {calls,triangles,points}=renderer.info.render;
        let visible;
        if(!previous){
            spray.visible=false;
            visible=diff(initial,frame(),3);
            check(visible>0,'empty spray '+shape);
            spray.visible=true;
        }
        const selective=markEmitters(scene,materials);
        let halo=0, extraCalls=0, extraTriangles=0;
        if(selective){
            frame();
            bloom.render(renderer,scene,camera,materials);
            extraCalls=renderer.info.render.calls-calls;
            extraTriangles=renderer.info.render.triangles-triangles;
            halo=diff(initial,pixels(),3);
            check([...materials].every(m=>!m.depthWrite),'depth restore '+shape);
            check(halo>0,'invisible glow '+shape);
        }
        if(!previous){
            if(fx.profile.impactTime||shape==='charge')check(selective,'missing emitter '+shape);
            check(calls<=9&&calls+extraCalls<=14&&points<=336,'draw budget '+shape);
        }
        photo('burst-'+shape+(generic.includes(id)?'-'+id:''));
        if(!previous){
            fx.update(.94);
            frame();
            fx.update(t);
            check(diff(initial,frame())===0,'burst seek '+shape);
            check(uploaded===versions(),'burst upload '+shape);
        }
        bursts.push({shape,id,style:fx.profile.id,sample:t,impactTime,visible,halo,calls,extraCalls,triangles,extraTriangles,points});
        fx.dispose();
    }
    bloom.dispose();
    if(previous){
        const memory={...renderer.info.memory};
        check(!memory.geometries&&!memory.textures,'live GPU resources before');
        renderer.dispose();
        return {reference,swarms,bursts,battles,shots,memory,physicalDevice:false};
    }
    const {createBattle} = await import('/src/ui/StarStreetBattle.js');
    const {techniques} = await import('/src/ui/StarSparring.js');
    const {resolveHologramMonsterProfile:profile} = await import('/src/ui/CombatVisualProfiles.js');
    check(techniques.every(t=>attacks.has(t)),'unseen technique on board '+[...attacks]);
    // Real public profiles in one scene. Observe the actual recipient
    // first, then isolate the particle draw and local light contribution.
    camera.position.set(0,1.49,3.88);
    camera.lookAt(0,.84,0);
    scene.add(new T.HemisphereLight(0xfffaff,0x405987,1.54));
    const key=new T.DirectionalLight(0xffedcc,2.1);
    key.position.set(1,3,4);
    scene.add(key);
    const ids=[13039848,91152256,70781052,89631139,46986414,74677422,67922702,
               41392891,68638985,20721928,44508094,71625222,31560081,23995346];
    for(const eco of [true,false]){
        const styles=new Set();
        for(const id of ids){
            const attacker={id};
            const style=profile(attacker).attack;
            styles.add(style);
            const match={attacker,defenders:[{id:5053103}]};
            const battle=createBattle(scene,match,eco,false,()=>{});
            await battle.ready;
            const {figures,traces}=battle;
            check(figures.every(f=>f.root.getObjectByProperty('name','hologram-'+profile(f===figures[0]?attacker:match.defenders[0]).id)),
                'missing illustrated model '+id);
            const [caster]=figures;
            const [beam,particles]=traces.root.children;
            function draw(t,returning=false) {
                for(const [i,figure] of figures.entries()){
                    const action=i?(t-1.08)/.51:(t-.3)/.87;
                    figure.update({t,x:i?1.18:-1.18,z:0,size:1.55,active:1,hit:0,lost:0,
                        action:T.MathUtils.clamp(action,0,1),turn:i?-.86:.89,lift:1});
                }
                traces.update(t,-1.18,1.18,1.55,220,{attackerDestroyed:returning},caster.emitters());
                return frame();
            }
            const baseline=draw(.82);
            const calls=renderer.info.render.calls;
            const count=renderer.info.render.points;
            check(count===(eco?54:132),'point budget '+id);
            if(!eco)photo('flight-'+style+'-'+id);
            particles.visible=false;
            const trail=diff(baseline,frame(),5);
            check(trail>0,'missing trail '+id);
            particles.visible=true;
            const impact=draw(1.28);
            let reflected=0;
            if(!eco){
                photo('impact-'+style+'-'+id);
                const energy=traces.illumination.energy;
                traces.illumination.energy=0;
                reflected=diff(impact,frame(),5);
                traces.illumination.energy=energy;
                check(reflected>0,'missing surface response '+id);
            }
            check(diff(impact,draw(1.28,true),5)>0,'counter '+id);
            check(!diff(baseline,draw(.82)),'seek '+id);
            check(!particles.geometry.attributes.position.version,'seed upload '+id);
            draw(2.42);
            check(!particles.visible&&!beam.visible,'retired '+id);
            battles.push({id,style,eco,calls,count,trail,reflected});
            battle.close();
        }
        check(techniques.every(t=>styles.has(t)),'unseen technique');
    }
    const memory={...renderer.info.memory};
    check(!memory.geometries&&!memory.textures,'live GPU resources');
    renderer.dispose();
    return {reference,swarms,bursts,battles,shots,memory,physicalDevice:false};
}"""


def render(browser, output, capture, before=None, previous=None):
    output.mkdir(parents=True, exist_ok=True)
    page = browser.new_page()
    errors = []
    try:
        page.route('**/*', lambda route: serve(route, before))
        page.on('requestfailed', lambda req: errors.append(req.url))
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(origin)
        result = page.evaluate(measure, {'capture': capture, 'previous': previous})
    finally:
        page.close()
        assert not errors, errors[:2]
    for name, image in result.pop('shots').items():
        (output/(name+'.jpg')).write_bytes(base64.b64decode(image))
    result['browser'] = browser.browser_type.name
    result['version'] = browser.version
    (output/'report.json').write_text(json.dumps(result, indent=2)+'\n')
    print(result['browser'], result['version'], output, len(result['reference']), 'instance batches,',
          len(result['swarms']), 'fragment batches,',
          len(result['bursts']), 'contact effects,', len(result['battles']), 'battle renders', flush=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--capture', action='store_true')
    parser.add_argument('--webkit', metavar='EXECUTABLE', help='Use WebKit WPE')
    parser.add_argument('--before', type=Path, help='Local V42 checkout for the same 23 board samples')
    options = parser.parse_args()
    if options.before and not (options.before/'src/ui/CombatVisualEffects.js').is_file():
        parser.error('--before needs a checkout containing src/ui/CombatVisualEffects.js')
    with sync_playwright() as pw:
        if options.webkit:
            browser = pw.webkit.launch(executable_path=options.webkit,
                                       env={**os.environ,'LIBGL_ALWAYS_SOFTWARE':'1'})
        else:
            browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
                '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        result = render(browser, options.output, options.capture)
        if options.before:
            render(browser, options.output/'before', options.capture, options.before.resolve(), result['bursts'])
        browser.close()


if __name__ == '__main__':
    main()
