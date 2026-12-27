"""WebGL surface, elemental overlaps, and context loss during a public Chain cue."""
from pathlib import Path
import argparse
import json
import runpy
from playwright.sync_api import sync_playwright

base = runpy.run_path(str(Path(__file__).with_name('audit-arena-lighting.py')))

MEASURE = r"""async () => {
    const { RealDuelScene3D } = await import('/src/ui/RealDuelScene3D.js');
    const { FIELD_ENVIRONMENT_REGISTRY:reg } = await import('/src/ui/FieldEnvironmentRegistry.js');
    const { publicBoardEffect } = await import('/src/ui/PublicBoardEffect.js');
    const { createNativeVisualContext, translateNativeVisualEvents } = await import('/src/core/native/NativeDuelVisualEvents.js');
    const check = (v,reason) => {if (!v) throw Error(reason)};
    // Keep an explicit animation clock, including while the context is lost.
    let now = 0, tick = 0;
    const win = {
        performance:{now:()=>now}, devicePixelRatio,
        requestAnimationFrame:()=>++tick, cancelAnimationFrame:()=>{},
        matchMedia:()=>({matches:false})
    };
    const arena = new RealDuelScene3D({ hostElement:document.querySelector('div'), windowRef:win, pixelRatioLimit:1.5 });
    check(await arena.activate(reg.umi),'WebGL');
    const {renderer, canvas, scene, camera} = arena;
    const gl = renderer.getContext();
    const report = {width:innerWidth, height:innerHeight, physicalDevice:false,
        samples:arena.shaftSamples, changes:{}, bursts:[]};
    function frame() {
        check(arena.render(),'failed draw');
        const buf = new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
        check(gl.getError()===gl.NO_ERROR && !gl.isContextLost(),'WebGL error');
        return buf;
    }
    function diff(a,b) {
        let n=0;
        for(let i=0;i<a.length;i+=4) if (a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3]) ++n;
        return n;
    }
    const m=arena._platformMaterial;
    const original=frame();
    const detail=m.onBeforeCompile;
    const shader={uniforms:{},fragmentShader:''};
    detail(shader);
    const mask=shader.uniforms.arenaDetail.value;
    for (const [i,name] of ['roughness','occlusion','reflection'].entries()) {
        mask[i]=0;
        report.changes[name]=diff(original,frame());
        mask[i]=1;
    }
    const scale=m.normalScale.clone();
    m.normalScale.set(0,0);
    report.changes.normal=diff(original,frame());
    m.normalScale.copy(scale);
    check(diff(original,frame())===0,'surface reset');
    check(Object.values(report.changes).every(n=>n>0),JSON.stringify(report.changes));
    const native=createNativeVisualContext({getCardMetadata:id=>({id})});
    const send = msg => translateNativeVisualEvents(msg,native).events[0];
    send({type:70,chain_size:1,code:17626381,controller:0,location:8,sequence:3,position:1});
    send({type:72,chain_size:1});
    const event=publicBoardEffect(send({type:73,chain_size:1}));
    check(event?.kind==='resolve' && event.linkNumber===1,'public link');
    check(arena.playBoardEffect({kind:event.kind,anchor:[2.25,.62,6.8]}),'resolve');
    const cards=[74677422,15808381,52265835];
    for (const [i,id] of cards.entries()) check(arena.playCombatEffect({
        kind:'attack',card:{id},source:[(i-1)*3,1.8,4],target:[0,1.8,-1]
    }),'public attack');
    const effects=arena._combatEffects;
    check(effects.length===4,'budget');

    // Same physical times at three playback rates. Compare exact matrix
    // and screen state after seeking back to each instant.
    const hashes=new Map();
    for (const speed of [.5,1,2]) {
        for (const progress of [.32,.58,.72]) {
            const elapsed=progress*1000/speed;
            effects.forEach(effect=>effect.update(elapsed*speed/1000,camera));
            const image=frame();
            const calls=renderer.info.render.calls;
            check(!hashes.has(progress)||diff(image,hashes.get(progress))===0,'non-deterministic seek');
            hashes.set(progress,image);
            arena.surface=false;
            const halo=diff(image,frame());
            const extraCalls=calls-renderer.info.render.calls;
            arena.surface=true;
            check(halo>0 && extraCalls>=3,'bloom '+[speed,progress,halo,extraCalls]);
            report.bursts.push({speed,progress,halo,extraCalls,calls});
        }
    }
    const ratio=renderer.getPixelRatio();
    arena.adaptiveResolution=true;
    frame();
    check(arena.shaftSamples===2 && arena._busyBuffer,'adaptive burst');
    report.adaptive=[canvas.width,canvas.height];
    arena.adaptiveResolution=false;
    arena._busyBuffer=false;
    renderer.setPixelRatio(ratio);
    const started=effects.map(fx=>fx.startedAt);
    const reference=frame();
    const oldBloom=arena._bloom;
    async function context(name,action) {
        await new Promise((ok,fail)=>{
            const timeout=setTimeout(()=>fail(Error(name)),15000);
            canvas.addEventListener(name,()=>{clearTimeout(timeout);ok()},{once:true});
            action();
        });
    }
    now=370;
    await context('webglcontextlost',()=>renderer.forceContextLoss());
    check(!arena.running && !arena.render() && !arena._bloom && gl.isContextLost(),'loss');
    now+=2300;
    await context('webglcontextrestored',()=>setTimeout(()=>renderer.forceContextRestore(),60));
    report.changedAfterRestore=diff(reference,frame());
    check(!report.changedAfterRestore && arena.running && arena._bloom!==oldBloom,'restore '+report.changedAfterRestore);
    check(effects.every((fx,i)=>fx.startedAt===started[i]+2300),'effect time drift');
    report.pausedMs=2300;
    arena._onFrame(now+8000);
    check(!arena.running && !arena._combatEffects.length && !diff(original,frame()),'retired '+[arena.running,arena._combatEffects.length,canvas.width,canvas.height]);
    check(renderer.autoClear && renderer.info.autoReset && !renderer.getRenderTarget() && camera.layers.mask===1,'state');

    // Isolate only the additive pass on both sides of the actual consoles.
    // The clipping test compares each brightened pixel to the unobstructed
    // scene, so a disabled effect cannot pass by returning a black texture.
    const THREE=await import('three');
    const group=new THREE.Group();
    group.name='combat-probe';
    const projectile=new THREE.Mesh(new THREE.SphereGeometry(.28,24,16),new THREE.MeshBasicMaterial({
        transparent:true,blending:THREE.AdditiveBlending,opacity:.8,depthWrite:false,toneMapped:false
    }));
    projectile.name='projectile';
    scene.add(group);
    group.add(projectile);
    let leaks=0;
    function glow(mask) {
        arena.surface=false;
        const baseline=frame();
        arena.surface=true;
        const bright=frame();
        check(!projectile.material.depthWrite,'emitter depthWrite leaked');
        leaks=0;
        if (mask) for(let i=0;i<bright.length;i+=4) {
            if (mask[i]===255 && (bright[i]!==baseline[i]||bright[i+1]!==baseline[i+1]||bright[i+2]!==baseline[i+2])) leaks++;
        }
        check(leaks===0,leaks+' pixels lit inside opaque console');
        return diff(baseline,bright);
    }
    report.occlusion=[];
    for (const [consoleName,view,center,extent] of [
        ['player-console','console',[0,1.45,11.2],[0,1.9,9.3]],
        ['opponent-console','player',[0,3.916,-12.05],[0,4.95,-12.05]],
    ]) {
        arena.setCameraPreset(view,{immediate:true});
        const point=new THREE.Vector3(...center);
        const dir=point.clone().sub(camera.position).normalize();
        projectile.position.copy(point).addScaledVector(dir,2);
        const hidden=glow();
        projectile.position.copy(point).addScaledVector(dir,-2);
        const front=glow();
        const rest=scene.children.filter(g=>g.visible && g.name!==consoleName);
        for (const g of rest) g.visible=false;
        scene.overrideMaterial=new THREE.MeshBasicMaterial({fog:false,toneMapped:false});
        const mask=frame();
        scene.overrideMaterial.dispose();
        scene.overrideMaterial=null;
        for (const g of rest) g.visible=true;
        check(mask.some((v,i)=>i%4===0 && v===255),'missing silhouette');
        const edge=new THREE.Vector3(...extent);
        projectile.position.copy(edge).addScaledVector(edge.clone().sub(camera.position).normalize(),2.5);
        projectile.scale.setScalar(2.2);
        const cutoff=glow(mask);
        projectile.scale.setScalar(1);
        check(hidden===0 && front>0 && cutoff>0,consoleName+': '+[hidden,front,cutoff]);
        report.occlusion.push({consoleName,view,hidden,front,cutoff,leaks});
    }
    group.removeFromParent();
    projectile.material.dispose();
    projectile.geometry.dispose();
    arena.dispose();
    return report;
}"""

if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--output', type=Path, required=True)
    args.add_argument('--width', action='append', type=int)
    options = args.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for width in options.width or [320,390,1440]:
            page = browser.new_page(viewport={'width':width, 'height':568 if width==320 else 800},
                                    device_scale_factor=2 if width==390 else 1)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text)
                    if m.type == 'error' or 'WebGL: INVALID_' in m.text else None)
            page.route('**/*', base['serve'])
            page.route('**/src/ui/TokenFrenchNames.json', lambda r: r.fulfill(content_type='application/json', path=base['ROOT']/'src/ui/TokenFrenchNames.json'))
            page.goto(base['ORIGIN'])
            try:
                result = page.evaluate(MEASURE)
            finally:
                assert not errors, errors
            results.append(result)
            print('OK',width,result['occlusion'],flush=True)
            page.close()
        browser.close()
    (options.output/'report.json').write_text(json.dumps(results,indent=2)+'\n')
