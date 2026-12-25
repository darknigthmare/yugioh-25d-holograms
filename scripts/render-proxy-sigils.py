"""Render the original spell and trap emblems locally with Chromium and Playwright."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'src/ui/ProxySigils.json'
DEST = ROOT / 'public/sigils'
COLS = 8
SIZE = 208

SOURCE = """
import { loadNativeAuditInputs } from './scripts/native-field-audit-inputs.mjs';
import { createNativeCardTemplate } from './src/core/native/NativeCardCatalogue.js';
import { getCardImageUrl } from './src/cards.js';
import { sigilArt } from './scripts/sigil-art.mjs';
import { existsSync } from 'node:fs';
const { resources } = await loadNativeAuditInputs();
const seen = new Set();
const cards = [];
for (const id of resources.cards.keys()) {
  const c = createNativeCardTemplate(resources,id);
  if (!c || !['spell','trap'].includes(c.card_type) || seen.has(c.id)) continue;
  seen.add(c.id);
  const url = getCardImageUrl(c.id);
  if (url !== '/custom-card-back.png' && url.startsWith('/') && existsSync('public' + url)) continue;
  cards.push(c);
}
cards.sort((a,b) => a.card_type.localeCompare(b.card_type) || a.id - b.id);
for (const c of cards) {
  const {motif, artwork} = sigilArt(c);
  console.log(JSON.stringify({id:Number(c.id),type:c.card_type,motif,artwork}));
}
"""

RENDER = """
async ({cols, size, drawings}) => {
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = cols * size;
  const sheet = atlas.getContext('2d', {willReadFrequently:true});
  const hashes = [], visible = [];
  const images = await Promise.all(drawings.map(async svg => {
    const image = new Image();
    image.src = URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try { await image.decode(); } finally { URL.revokeObjectURL(image.src); }
    return image;
  }));
  for (let i = 0; i < images.length; i++) {
    const x = i % cols * size, y = Math.floor(i / cols) * size;
    sheet.drawImage(images[i], x, y, size, size);
  }
  const bytes = atlas.toDataURL('image/webp', .9);
  const compressed = new Image();
  compressed.src = bytes;
  await compressed.decode();
  sheet.clearRect(0,0,atlas.width,atlas.height);
  sheet.drawImage(compressed,0,0);
  for (let i = 0; i < images.length; i++) {
    const x = i % cols * size, y = Math.floor(i / cols) * size;
    const rgba = sheet.getImageData(x,y,size,size).data;
    let count = 0;
    for (let j = 0; j < rgba.length; j+=4) {
      if (rgba[j+3] < 252) throw new Error('Unexpected transparency in tile ' + i);
      if (Math.max(rgba[j],rgba[j+1],rgba[j+2]) > 156) count++;
    }
    visible.push(count);
    hashes.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))).map(n=>n.toString(16).padStart(2,'0')).join(''));
  }
  return {hashes, visible, bytes};
}
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report', type=Path)
    parser.add_argument('--verify', action='store_true', help='Compare renders against the checked-in index')
    args = parser.parse_args()
    if not args.verify:
        DEST.mkdir(exist_ok=True)
    sheets, renders, seen, motifs = [], [], set(), []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page()
        page.route('**/*', lambda route: route.fulfill(body='<!doctype html>', content_type='text/html')
                   if route.request.url == 'https://local.test/' else route.abort())
        page.goto('https://local.test/')

        def save(group):
            result = page.evaluate(RENDER, dict(cols=COLS, size=SIZE, drawings=[g['artwork'] for g in group]))
            data = base64.b64decode(result['bytes'].split(',')[1])
            assert data[8:12] == b'WEBP'
            file = hashlib.sha256(data).hexdigest()[:16] + '.webp'
            refs = []
            for g, digest, lit in zip(group, result['hashes'], result['visible'], strict=True):
                assert digest not in seen and lit > SIZE * SIZE // 40, (g['id'], digest, lit)
                seen.add(digest)
                renders.append(dict(id=g['id'], motif=g['motif'], type=g['type'], hash=digest, lit=lit))
                if g['motif'] not in motifs:
                    motifs.append(g['motif'])
                refs.append(motifs.index(g['motif']))
            sheets.append(dict(file=file, type=group[0]['type'], ids=[g['id'] for g in group], motifs=refs))
            if args.verify:
                assert (DEST / file).read_bytes() == data
            else:
                (DEST / file).write_bytes(data)
            print(file, len(renders), flush=True)

        with subprocess.Popen(['node','--input-type=module','-e',SOURCE], cwd=ROOT, stdout=subprocess.PIPE) as proc:
            group = []
            for line in proc.stdout:
                card = json.loads(line)
                if group and (len(group) == COLS**2 or group[0]['type'] != card['type']):
                    save(group)
                    group = []
                group.append(card)
            if proc.wait() or not group:
                raise RuntimeError('Failed to generate emblems')
            save(group)
        browser.close()
    assert len(renders) == len({r['id'] for r in renders})
    manifest = dict(cols=COLS, size=SIZE, motifs=motifs, sheets=sheets)
    if args.verify:
        assert manifest == json.loads(INDEX.read_text())
    else:
        INDEX.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    if args.report:
        report = dict(unique=len(seen), minLitPixels=min(r['lit'] for r in renders),
                      sheets=len(sheets), motifs=motifs, renders=renders)
        args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
