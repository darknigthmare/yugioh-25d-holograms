"""Offline WebGL photos of the game's own individual meshes. Requires Chromium and Playwright."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'src/ui/ProxyPortraits.json'
DEST = ROOT / 'public/portraits'
COLS = 8
SHELL = """<!doctype html><html><head><link rel="icon" href="data:,">
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js",
"three/addons/":"/node_modules/three/examples/jsm/"}}</script></head><body></body></html>"""
CARDS = """
import { loadNativeAuditInputs } from './scripts/native-field-audit-inputs.mjs';
import { createNativeCardTemplate } from './src/core/native/NativeCardCatalogue.js';
import { getCardImageUrl } from './src/cards.js';
import { resolveHologramMonsterProfile as profile } from './src/ui/CombatVisualProfiles.js';
const { resources } = await loadNativeAuditInputs();
const unique = new Map();
for (const id of resources.cards.keys()) {
  const card = createNativeCardTemplate(resources, id);
  if (card?.card_type !== 'monster' || unique.has(card.id)
     || getCardImageUrl(card.id) !== '/custom-card-back.png'
     || profile(card).id.startsWith('generic-')) continue;
  unique.set(card.id, card);
}
console.log(JSON.stringify([...unique.values()].sort((a,b) => a.id - b.id), (_, v) => typeof v === 'bigint' ? String(v) : v));
"""


def serve(route):
    prefix = 'https://local.test/'
    url = route.request.url
    if url == prefix:
        return route.fulfill(status=200, content_type='text/html;charset=utf-8', body=SHELL)
    if not url.startswith(prefix):
        return route.abort()
    path = (ROOT / url[len(prefix):]).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        return route.abort()
    return route.fulfill(status=200, path=path, content_type='application/javascript')


TOKENS = """
import { TOKEN_MONSTER_PROFILES } from './src/ui/TokenMonsterProfiles.js';
const cards = TOKEN_MONSTER_PROFILES.filter(p => !['token', 'printed-token'].includes(p.referenceKind))
  .map(({ cardId, name, race, attribute }) => ({ id: cardId, name, race, attribute, isToken: true, type: 'Token Monster' }));
console.log(JSON.stringify(cards.sort((a, b) => a.id - b.id)));
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--append', action='store_true',
                       help='Keep existing portraits when only adding new models')
    modes.add_argument('--tokens', action='store_true',
                       help='Rebuild the separate portraits of duel Tokens without a direct illustration')
    modes.add_argument('--refresh', type=int, nargs='+', metavar='ID',
                       help='Render only sheets containing these existing monsters, retaining all cell positions')
    args = parser.parse_args()
    index = ROOT / 'src/ui/TokenPortraits.json' if args.tokens else INDEX
    destination = ROOT / 'public/tokens/portraits' if args.tokens else DEST
    cards = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', TOKENS if args.tokens else CARDS], cwd=ROOT))
    destination.mkdir(exist_ok=True)
    sheets, errors, rendered, seen = [], [], [], set()
    if args.append or args.refresh:
        previous = json.loads(INDEX.read_text())
        sheets = previous['sheets']
        old = [i for s in sheets for i in s['ids']]
        retained = set(old)
        if previous['cols'] != COLS or len(old) != len(retained) or not retained <= {int(c['id']) for c in cards}:
            raise ValueError('Existing index requires a full render')
        for sheet in sheets:
            data = (DEST / sheet['file']).read_bytes()
            if hashlib.sha256(data).hexdigest()[:16] + '.webp' != sheet['file']:
                raise ValueError('Invalid portrait sheet ' + sheet['file'])
        if args.append:
            cards = [c for c in cards if int(c['id']) not in retained]
            if not cards:
                print('All portraits already indexed')
                return
    if args.refresh:
        selected = set(args.refresh)
        if not selected <= retained:
            parser.error('No indexed portrait for ' + str(sorted(selected - retained)))
        # Some appended sheets are incomplete. Reusing the original rows
        # avoids reflowing neighbouring portraits across sheet boundaries.
        by_id = {int(card['id']): card for card in cards}
        targets = [sheet for sheet in sheets if selected.intersection(sheet['ids'])]
        groups = [[by_id[i] for i in sheet['ids']] for sheet in targets]
    else:
        groups = [cards[start:start+COLS**2] for start in range(0, len(cards), COLS**2)]
    count = sum(map(len, groups))
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.route('**/*', serve)
        page.goto('https://local.test/')
        page.evaluate((ROOT / 'scripts/render-proxy-portraits.js').read_text(), COLS)
        for position, group in enumerate(groups):
            result = page.evaluate('cards => window.portraits(cards)', group)
            data = base64.b64decode(result['image'].split(',')[1])
            filename = hashlib.sha256(data).hexdigest()[:16] + '.webp'
            assert data[8:12] == b'WEBP' and not errors, errors
            for card, stats in zip(group, result['stats'], strict=True):
                assert stats['pixels'] > 200 and stats['hash'] not in seen, (card['id'], stats)
                seen.add(stats['hash'])
                rendered.append({'id': card['id'], **stats})
            (destination / filename).write_bytes(data)
            if args.refresh:
                targets[position]['file'] = filename
            else:
                sheets.append({'file': filename, 'ids': [int(c['id']) for c in group]})
            print(filename, len(data), len(rendered), '/', count, flush=True)
        browser.close()
    if not rendered or errors:
        raise RuntimeError(errors)
    index.write_text(json.dumps({'cols': COLS, 'sheets': sheets}, indent=2) + '\n')
    print('Minimum visible pixels', min(s['pixels'] for s in rendered))


if __name__ == '__main__':
    main()
