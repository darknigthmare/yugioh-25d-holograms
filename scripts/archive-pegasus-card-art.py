#!/usr/bin/env python3
"""Archive canonical Pegasus card JPEGs once; retain the published bytes."""
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
import urllib.request

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/audits/artifacts/pegasus-card-art-v47-api.json'
AUDIT = ROOT / 'docs/audits/artifacts/pegasus-card-art-v47.json'
MODULE = ROOT / 'src/core/native/PegasusCardReferenceArt.js'
VARIANTS = {'full': ('reference', 'cards', 'image_url'),
            'small': ('small', 'cards_small', 'image_url_small'),
            'cropped': ('cropped', 'cards_cropped', 'image_url_cropped')}


def validate(raw, kind):
    if not raw.startswith(b'\xff\xd8\xff') or not raw.endswith(b'\xff\xd9'):
        raise ValueError('Not a complete JPEG')
    image = Image.open(io.BytesIO(raw))
    image.verify()
    image = Image.open(io.BytesIO(raw))
    image.load()
    if image.format != 'JPEG' or min(image.size) < 150 or max(image.size) > 4000:
        raise ValueError(f'Unexpected image format or dimensions: {image.format} {image.size}')
    if kind != 'cropped' and image.width >= image.height:
        raise ValueError(f'Expected a portrait card frame, got {image.size}')
    return image.size


def main():
    identities = json.loads(subprocess.check_output([
        'node', '--input-type=module', '-e',
        "import {pegasusToonCards as c} from './src/content/PegasusToonCards.js';"
        "console.log(JSON.stringify(Object.fromEntries(Object.values(c).map(r=>[r.id,r.name_en]))));"
    ], cwd=ROOT))
    # Polymerization already has its original three local files; never replace it.
    expected = set(identities) - {'24094653'}
    source_bytes = SOURCE.read_bytes()
    cards = json.loads(source_bytes)['data']
    if {str(card['id']) for card in cards} != expected:
        raise ValueError('API snapshot does not match the missing canonical Pegasus IDs')
    previous = json.loads(AUDIT.read_text()) if AUDIT.exists() else {}
    prior = {row['cardId']: row for row in previous.get('entries', [])}
    entries, failure, next_request = [], None, 0
    try:
        for card in sorted(cards, key=lambda row: row['id']):
            code = str(card['id'])
            if card['name'] != identities[code]:
                raise ValueError(f'Card name mismatch for {code}')
            canonical = next(image for image in card['card_images'] if image['id'] == card['id'])
            row = {'cardId': code, 'name': card['name']}
            for kind, (folder, remote_folder, field) in VARIANTS.items():
                url = f'https://images.ygoprodeck.com/images/{remote_folder}/{code}.jpg'
                if canonical[field] != url:
                    raise ValueError(f'Unexpected image URL for {code}: {canonical[field]}')
                target = ROOT / f'public/cards/{folder}/{code}.jpg'
                target.parent.mkdir(parents=True, exist_ok=True)
                downloaded = not target.exists()
                if downloaded:
                    time.sleep(max(0, next_request - time.monotonic()))
                    next_request = time.monotonic() + .6
                    request = urllib.request.Request(url, headers={'User-Agent': 'yugioh-local-resource-audit/1.0'})
                    with urllib.request.urlopen(request, timeout=35) as response:
                        if response.status != 200 or response.url != url or response.headers.get_content_type() != 'image/jpeg':
                            raise ValueError(f'Unexpected response for {code} {kind}')
                        raw = response.read(2_000_001)
                    if len(raw) > 2_000_000:
                        raise ValueError(f'Oversized image for {code} {kind}')
                else:
                    raw = target.read_bytes()
                width, height = validate(raw, kind)
                sha = hashlib.sha256(raw).hexdigest()
                if downloaded:
                    with tempfile.NamedTemporaryFile(dir=target.parent, prefix=f'.{code}.', suffix='.tmp', delete=False) as handle:
                        handle.write(raw)
                        temporary = Path(handle.name)
                    try:
                        os.replace(temporary, target)
                    finally:
                        temporary.unlink(missing_ok=True)
                elif code in prior and sha != prior[code][kind]['sha256']:
                    raise ValueError(f'Existing source bytes changed for {code} {kind}')
                row[kind] = {'assetPath': f'/cards/{folder}/{code}.jpg', 'sourceUrl': url,
                             'width': width, 'height': height, 'bytes': len(raw), 'sha256': sha}
            entries.append(row)
            print(f'Validated {len(entries)}/{len(cards)}: {code} {card["name"]}', flush=True)
    except Exception as error:
        failure = str(error)
    audit = {'retrievedOn': '2027-01-01', 'scope': '21 canonical Pegasus TCG cards; original full, small and cropped JPEGs',
             'sourceApi': 'https://db.ygoprodeck.com/api/v7/cardinfo.php?id=' + ','.join(sorted(expected, key=int)),
             'apiSnapshot': str(SOURCE.relative_to(ROOT)), 'apiSha256': hashlib.sha256(source_bytes).hexdigest(),
             'imagePolicy': 'https://ygoprodeck.com/api-guide/#card-images',
             'policyConsultedOn': '2027-01-01', 'tlsVerification': True,
             'requestIntervalSeconds': .6, 'maxConcurrency': 1,
             'imageEditing': 'None; original published JPEG bytes retained, including the provider crop and thumbnail.',
             'existingPolymerization': '24094653 retained unchanged; not requested again',
             'entries': entries, 'validatedCards': len(entries),
             'totalBytes': sum(row[kind]['bytes'] for row in entries for kind in VARIANTS), 'failure': failure}
    AUDIT.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n')
    if failure:
        raise RuntimeError(f'Acquisition stopped without retry or alternate source: {failure}')
    references = {row['cardId']: row for row in entries}
    MODULE.write_text('// Exact source JPEGs recorded in docs/audits/artifacts/pegasus-card-art-v47.json.\n'
                      'export const PEGASUS_CARD_REFERENCE_ART = ' + json.dumps(references, ensure_ascii=False, indent=2) + ';\n')
    print(json.dumps({'cards': len(entries), 'files': len(entries) * len(VARIANTS), 'bytes': audit['totalBytes']}), flush=True)


if __name__ == '__main__':
    main()
