#!/usr/bin/env python3
"""Archive unchanged provider JPEGs for an explicitly verified campaign pool."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('pegasus_archive', ROOT / 'scripts/archive-pegasus-card-art.py')
validator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(validator)


def archive(identities, source_path, audit_path, module_path, export_name, scope, native_ids=None):
    SOURCE, AUDIT, MODULE = (ROOT / p for p in (source_path, audit_path, module_path))
    source = SOURCE.read_bytes()
    cards = json.loads(source)['data']
    if {str(c['id']) for c in cards} != set(identities):
        raise ValueError('API snapshot differs from the real printed Riding pool')
    entries, files_added, next_request, failure = [], 0, 0, None
    previous = json.loads(AUDIT.read_text()) if AUDIT.exists() else {}
    previous = {r['cardId']: r for r in previous.get('entries', [])}
    try:
        for card in sorted(cards, key=lambda c: c['id']):
            image_id = str(card['id'])
            code = (native_ids or {}).get(image_id, image_id)
            if card['name'] != identities[image_id]:
                raise ValueError('Printed identity mismatch: ' + code)
            image = next(i for i in card['card_images'] if i['id'] == card['id'])
            row = {'cardId': code, 'name': card['name']}
            if code != image_id:
                row['printedPasscode'] = image_id.zfill(8)
            for kind, (folder, remote, field) in validator.VARIANTS.items():
                url = f'https://images.ygoprodeck.com/images/{remote}/{image_id}.jpg'
                if image[field] != url:
                    raise ValueError('Unexpected provider URL: ' + code)
                target = ROOT / f'public/cards/{folder}/{code}.jpg'
                target.parent.mkdir(parents=True, exist_ok=True)
                added = not target.exists()
                if added:
                    time.sleep(max(0, next_request - time.monotonic()))
                    next_request = time.monotonic() + .6
                    request = urllib.request.Request(url, headers={'User-Agent': 'yugioh-local-resource-audit/1.0'})
                    with urllib.request.urlopen(request, timeout=35) as response:
                        if response.status != 200 or response.url != url or response.headers.get_content_type() != 'image/jpeg':
                            raise ValueError('Unexpected JPEG response: ' + code)
                        raw = response.read(2_000_001)
                    if len(raw) > 2_000_000:
                        raise ValueError('Oversized provider JPEG: ' + code)
                else:
                    raw = target.read_bytes()
                width, height = validator.validate(raw, kind)
                digest = hashlib.sha256(raw).hexdigest()
                if code in previous and digest != previous[code][kind]['sha256']:
                    raise ValueError('Archived source bytes changed: ' + code)
                if added:
                    with tempfile.NamedTemporaryFile(dir=target.parent, prefix='.' + code, suffix='.tmp', delete=False) as handle:
                        handle.write(raw)
                        temporary = Path(handle.name)
                    try:
                        os.replace(temporary, target)
                    finally:
                        temporary.unlink(missing_ok=True)
                    files_added += 1
                row[kind] = {'assetPath': f'/cards/{folder}/{code}.jpg', 'sourceUrl': url,
                    'width': width, 'height': height, 'bytes': len(raw), 'sha256': digest}
            entries.append(row)
            print(f'Validated {len(entries)}/{len(cards)}: {code} {card["name"]}', flush=True)
    except Exception as error:
        failure = str(error)
    audit = {'retrievedOn': '2027-01-01', 'scope': scope,
        'apiSnapshot': str(SOURCE.relative_to(ROOT)), 'apiSha256': hashlib.sha256(source).hexdigest(),
        'imagePolicy': 'https://ygoprodeck.com/api-guide/#card-images', 'policyConsultedOn': '2027-01-01',
        'tlsVerification': True, 'requestIntervalSeconds': .6, 'maxConcurrency': 1,
        'imageEditing': 'None; full, thumbnail and crop retain the provider JPEG bytes',
        'entries': entries, 'validatedCards': len(entries), 'filesAddedThisRun': files_added,
        'totalBytes': sum(r[k]['bytes'] for r in entries for k in validator.VARIANTS), 'failure': failure}
    AUDIT.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n')
    if failure:
        raise RuntimeError('Acquisition stopped without retry or alternate source: ' + failure)
    MODULE.write_text('// Exact source JPEGs recorded in ' + str(AUDIT.relative_to(ROOT)) + '.\n'
        'export const ' + export_name + ' = ' + json.dumps({r['cardId']: r for r in entries}, ensure_ascii=False, indent=2) + ';\n')
    print(json.dumps({'cards': len(entries), 'filesAdded': files_added, 'bytes': audit['totalBytes']}), flush=True)


