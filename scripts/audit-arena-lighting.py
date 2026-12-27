#!/usr/bin/env python3
"""Exercise the arena's real Three.js passes in Chromium/SwiftShader with no card assets.

Run after npm ci with Python Playwright and Chromium installed:
python3 -B scripts/audit-arena-lighting.py --output ../v37-light
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost/'
HTML = """<!doctype html><meta name="viewport" content="width=device-width">
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>
<body style="margin:0;background:#203349"><div style="position:absolute;inset:0"></div>"""


def serve(route):
    # The fixture and ES modules are local. Never fall through to the network.
    url = route.request.url
    if url == ORIGIN:
        return route.fulfill(content_type='text/html', body=HTML)
    path = (ROOT / url.removeprefix(ORIGIN)).resolve()
    if (url.startswith(ORIGIN) and path.suffix == '.js'
            and any(path.is_relative_to(ROOT / folder) for folder in ('src', 'node_modules/three/build'))):
        return route.fulfill(content_type='application/javascript', path=path)
    return route.abort()


MEASURE = r"""async (atmosphere) => {
    const THREE = await import('three');
    const { RealDuelScene3D } = await import('/src/ui/RealDuelScene3D.js');
    const arena = new RealDuelScene3D({ hostElement: document.querySelector('div'), atmosphere });
    const check = (ok, message) => { if (!ok) throw Error(message); };
    const tint = '#926a4b';
    check(await arena.activate({ id: 'generic', arenaMaterial: 'kaibacorp-steel',
        surfacePalette: { platform: tint }, environmentTint: tint }), 'WebGL unavailable');
    arena.updateFieldHolograms(Array.from({ length: 12 }, (_,i) => ({
        card: {}, owner: i < 5 || i === 10 ? 'player' : 'opponent', faceUp: true,
        zoneType: i < 10 ? 'main' : 'extra', zoneIndex: i < 10 ? i % 5 : i - 10,
        position: i % 2 ? 'defense' : 'attack'
    })));
    const { renderer, canvas, scene } = arena;
    const gl = renderer.getContext();
    const surface = scene.getObjectByName('arena-platform-surface');
    const m = surface.material;
    const light = scene.children.find(obj => obj.isDirectionalLight);
    const shadow = light.shadow;
    const batches = ['arena-rails','arena-seams'].map(name => scene.getObjectByName(name));
    const width = innerWidth, height = innerHeight;
    const result = { width, height, atmosphere, dpr: devicePixelRatio,
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], three: THREE.REVISION,
        exposure: renderer.toneMappingExposure, albedoSRGB: '#' + m.color.getHexString(),
        albedoLinear: m.color.toArray(), metalness: m.metalness, roughness: m.roughness };
    check(renderer.toneMapping === THREE.ACESFilmicToneMapping &&
        renderer.outputColorSpace === THREE.SRGBColorSpace && result.exposure > 0, 'ACES or sRGB');
    check(m.isMeshStandardMaterial && result.albedoSRGB === tint &&
        [146,106,75].every((v,i) =>
            Math.abs(result.albedoLinear[i] - ((v/255 + .055)/1.055)**2.4) < 1e-5), 'albedo in linear space');
    check(batches.every((b,i) => b.isInstancedMesh && b.count === [4,7][i]), 'rail/seam counts');

    function shadowSize(w) {
        const size = w <= 600 ? 512 : 1024;
        check(light.castShadow && surface.receiveShadow && renderer.shadowMap.enabled &&
            renderer.shadowMap.type === THREE.PCFSoftShadowMap && !shadow.autoUpdate &&
            !shadow.needsUpdate && shadow.map.width === size && shadow.map.height === size,
            'PCF shadow map size or cache');
        return size;
    }
    const rings = scene.getObjectsByProperty('name', 'public-zone-pulse');
    // Keep the four reference tests free of shafts. Compare the same
    // palette and light, changing only the family to enable the shaft pass.
    const beams = scene.getObjectByName('arena-light-shafts');
    check(atmosphere ? beams?.visible === false : !beams, 'environment switch');
    const originalMap = shadow.map;
    result.shadowSize = shadowSize(width);
    let shadowPasses = 0;
    surface.onBeforeShadow = () => { ++shadowPasses; };
    // Count actual indexed draws in the colour pass, not just scene objects.
    const draw = gl.drawElementsInstanced;
    const instances = [];
    gl.drawElementsInstanced = function(...args) {
        instances.push(args[4]);
        return draw.apply(this, args);
    };
    function frame() {
        arena.render();
        const [w,h] = result.buffer;
        const pixels = new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        const error = gl.getError();
        check(error === gl.NO_ERROR && !gl.isContextLost(), 'WebGL readback ' + error);
        return pixels;
    }
    const reference = frame();
    result.triangles = renderer.info.render.triangles;
    result.instancedDraws = instances.splice(0);
    // Require a delta above two byte values for visual evidence. Resets require exact RGBA.
    function changedPixels(threshold = 2) {
        const other = frame();
        let pixels = 0;
        for (let i=0; i<other.length; i+=4) {
            for (let k=i; k<i+4; ++k) {
                if (Math.abs(other[k] - reference[k]) > threshold) { ++pixels; break; }
            }
        }
        return pixels;
    }
    // Vary one input at a time, keeping geometry, light and camera fixed.
    batches.forEach(b => b.visible = false);
    const changed = result.changedPixels = { instances: changedPixels() };
    result.instancedTriangles = result.triangles - renderer.info.render.triangles;
    const expected = batches.reduce((n,b) => n + b.count*b.geometry.index.count/3, 0);
    check(instances.length === 2 && instances[0] + instances[1] === 12, 'zone pulse batches');
    check(result.instancedDraws.length === 4 && result.instancedDraws.includes(4) &&
        result.instancedDraws.includes(7) && result.instancedDraws.reduce((n,x) => n+x, 0) === 23
        && result.instancedTriangles === expected, 'instanced draw counts or geometry');
    gl.drawElementsInstanced = draw;
    batches.forEach(b => b.visible = true);
    const intensity = shadow.intensity;
    shadow.intensity = 0;
    changed.shadow = changedPixels();
    shadow.intensity = intensity;
    renderer.toneMapping = THREE.NoToneMapping;
    changed.aces = changedPixels();
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    m.color.set('#2675b1');
    changed.albedo = changedPixels();
    m.color.set(tint);
    check(Object.values(changed).every(n => n > 0), 'inactive pass ' + JSON.stringify(changed));
    check(changedPixels(0) === 0 && !shadowPasses && shadow.map === originalMap, 'static cache or reset');

    if (atmosphere) {
        const env = { ...arena.environment };
        const before = renderer.info.render.calls;
        arena.updateEnvironment({ ...env, id: 'forest' });
        result.beamPixels = changedPixels();
        check(result.beamPixels > 0 && renderer.info.render.calls === before + 1 &&
            beams.count === 3 && beams.material.uniforms.depthMap.value === shadow.map.texture,
            'shafts or depth texture');
        arena.updateEnvironment(env);
        check(changedPixels(0) === 0, 'unlit environment retains shafts');
    }
    const presets = ['diagonal-left','diagonal-right','overview','console','player'];
    result.poses = [];
    for (const preset of presets) {
        arena.setCameraPreset(preset, { immediate:true });
        const pixels = frame();
        const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x => x.toString(16).padStart(2,'0')).join('');
        result.poses.push({preset, rgba:await hash(pixels),
            alpha:await hash(pixels.filter((_,i) => i % 4 === 3))});
    }
    check(changedPixels(0) === 0 && !shadowPasses, 'camera reset');
    function contextEvent(name, action) {
        return new Promise((resolve,reject) => {
            const timeout = setTimeout(() => reject(Error(name)), 10000);
            canvas.addEventListener(name, () => { clearTimeout(timeout); resolve(); }, {once:true});
            action();
        });
    }
    await contextEvent('webglcontextlost', () => renderer.forceContextLoss());
    check(gl.isContextLost() && gl.getError() === gl.CONTEXT_LOST_WEBGL, 'loss of WebGL context');
    // Restoration is only allowed once dispatch of the loss event completes.
    await contextEvent('webglcontextrestored', () => setTimeout(() => renderer.forceContextRestore(), 50));
    result.restoredRings = rings.filter(ring => ring.userData.poseRig?.disposed === false).length;
    check(result.restoredRings === 12, 'zone pulse rigs lost');
    result.afterRestore = changedPixels(0);
    check(result.afterRestore === 0 && shadow.map !== originalMap && shadowPasses === 1 &&
        shadowSize(width) === result.shadowSize, 'context restoration');
    const nextWidth = width <= 600 ? 800 : 390;
    arena.resize(nextWidth, height);
    result.resizedShadowSize = shadowSize(nextWidth);
    arena.resize(width, height);
    result.afterResize = changedPixels(0);
    check(shadowSize(width) === result.shadowSize && shadowPasses === 3 &&
        result.afterResize === 0, 'resize round trip');
    if (atmosphere) {
        arena.updateEnvironment({ ...arena.environment, id:'forest' });
        check(changedPixels() === result.beamPixels &&
            beams.material.uniforms.depthMap.value === shadow.map.texture, 'stale shadow reference');
    }
    result.shadowRebuilds = shadowPasses;
    arena.dispose();
    return result;
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--width', action='append', type=int)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for width in args.width or [320, 390, 1440]:
            page = browser.new_page(viewport={'width': width, 'height': 568 if width == 320 else 800},
                                    device_scale_factor=2 if width == 390 else 1, reduced_motion='reduce')
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text)
                    if m.type == 'error' or 'WebGL: INVALID_' in m.text else None)
            page.route('**/*', serve)
            page.goto(ORIGIN)
            reference = page.evaluate(MEASURE, False)
            result = page.evaluate(MEASURE, True)
            assert result['instancedDraws'] == reference['instancedDraws']
            assert result['triangles'] == reference['triangles']
            for prev, now in zip(reference['poses'], result['poses'], strict=True):
                assert prev['preset'] == now['preset'] and prev['alpha'] == now['alpha']
                assert prev['rgba'] != now['rgba'], now['preset']
            if errors:
                raise RuntimeError(errors)
            results.extend([reference, result])
            print('OK', width, result['changedPixels'], result['beamPixels'], flush=True)
            page.close()
        browser.close()
    (args.output / 'report.json').write_text(json.dumps(results, indent=2) + '\n')


if __name__ == '__main__':
    main()
