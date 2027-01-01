#!/usr/bin/env python3
"""Check archived previews in Chromium. No public Atlas changes or image files.

python3 -B scripts/audit-model-crops.py > ../model-crops.json
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost/'
HTML = """<!doctype html><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js",
"three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<body style="margin:0"><div></div>"""


def serve(route):
    url = route.request.url
    if url == ORIGIN:
        return route.fulfill(content_type='text/html', body=HTML)
    path = (ROOT / url.removeprefix(ORIGIN)).resolve()
    if (url.startswith(ORIGIN) and path.suffix == '.js' and path.is_file()
            and any(path.is_relative_to(ROOT / folder) for folder in ('src', 'node_modules/three'))):
        return route.fulfill(content_type='application/javascript', path=path)
    return route.abort()


MEASURE = """async () => {
    const {createTokenModelAtlasPreview, prepareTokenAtlasPresentation} =
        await import('/src/ui/TokenModelAtlasPreview.js');
    const {DuelistAvatarPreview3D} = await import('/src/ui/DuelistAvatarPreview3D.js');
    const {DUELIST_GESTURE_DURATIONS} = await import('/src/ui/DuelistAvatarGestures.js');
    const host = document.querySelector('div');
    const check = (ok, message) => { if (!ok) throw Error(message); };
    const resize = n => { host.style.width = host.style.height = n + 'px'; };
    const rows = [];

    function compare(view, key) {
        const renderer = view.renderer;
        const gl = renderer.getContext();
        function draw(size) {
            resize(size);
            view.render();
            const rgba = new Uint8Array(4 * size * size);
            gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
            check(!gl.getError() && gl.drawingBufferHeight === size, key + ' drawing buffer');
            const {triangles, calls} = renderer.info.render;
            check(triangles && calls && rgba.some((v,i) => v !== rgba[i % 4]), key + ' blank frame');
            return {rgba, triangles, calls};
        }
        const full = draw(512);
        const low = draw(224);
        // Hold the view fixed while comparing both topologies at 224 px.
        view.lod.update(view.camera, 1024);
        const lod = view.lod;
        view.lod = null;
        const ref = draw(224);
        view.lod = lod;
        check(ref.triangles === full.triangles && ref.calls === low.calls, key + ' extra passes');
        let error = 0, largeErrors = 0;
        for (let i=0; i<low.rgba.length; i+=4) {
            let peak = 0;
            for (let c=0; c<3; c++) {
                const diff = Math.abs(low.rgba[i+c] - ref.rgba[i+c]);
                error += diff;
                peak = Math.max(peak, diff);
            }
            if (peak > 48) largeErrors++;
        }
        const meanError = error / (224 * 224 * 3);
        check(meanError < 4 && largeErrors < .05 * 224 * 224, key + ' coarse silhouette');
        const restoredLow = draw(224);
        check(restoredLow.rgba.every((v,i) => v === low.rgba[i]), key + ' reduced round trip');
        const restored = draw(512);
        check(restored.rgba.every((v,i) => v === full.rgba[i]), key + ' full round trip');
        check(full.triangles >= low.triangles, key + ' detail');
        rows.push({key, full: full.triangles, small: low.triangles, meanError, largeErrors});
        return full.rgba;
    }
    const ids = ['commemorative:YGLD-ENTKN', 'commemorative:LDK2-ENT01', 'commemorative:LDK2-ENT02',
        'commemorative:LDK2-ENT03', 'duel:43664495', 'duel:58371672'];
    resize(512);
    const atlas = await createTokenModelAtlasPreview(host, ids[0]);
    for (const id of ids) {
        await prepareTokenAtlasPresentation(id);
        atlas.setAvatar(id);
        compare(atlas, id);
    }
    const canvas = atlas.renderer.domElement;
    const event = name => new Promise((resolve,reject) => {
        const timer = setTimeout(() => reject(Error(name)), 10000);
        canvas.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once:true });
    });
    atlas.setAvatar(ids[1]);
    resize(224);
    atlas.render();
    const previous = atlas.renderer.info.render.triangles;
    const lost = event('webglcontextlost');
    atlas.renderer.forceContextLoss();
    await lost;
    check(atlas.contextLost, 'Atlas did not pause');
    const restored = event('webglcontextrestored');
    setTimeout(() => atlas.renderer.forceContextRestore(), 100);
    await restored;
    check(!atlas.contextLost && atlas.renderer.info.render.triangles === previous, 'Atlas did not resume');
    atlas.dispose();

    resize(512);
    const actor = new DuelistAvatarPreview3D(host, 'yugi');
    let elapsed = 0;
    const poses = [];
    actor.model.update(elapsed);
    for (const [kind, duration] of Object.entries(DUELIST_GESTURE_DURATIONS)) {
        check(actor.model.playGesture(kind), kind);
        actor.model.update(elapsed + duration * .38);
        const state = actor.model.getGestureState();
        check(state?.kind === kind && Math.abs(state.progress - .38) < 1e-6, 'Inactive ' + kind);
        const frame = compare(actor, kind);
        check(poses.every(previous => previous.some((v,i) => v !== frame[i])), 'Repeated ' + kind);
        poses.push(frame);
        elapsed += duration + .01;
        actor.model.update(elapsed);
    }
    actor.dispose();
    check(!host.children.length, 'Leaked preview');
    return {rows, restoredContext:true};
}"""


def main():
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
            '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page(reduced_motion='no-preference')
        page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.route('**/*', serve)
        page.goto(ORIGIN)
        result = page.evaluate(MEASURE)
        browser.close()
    assert not errors, errors[:3]
    assert len(result['rows']) == 13
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
