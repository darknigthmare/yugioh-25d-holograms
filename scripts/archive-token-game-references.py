"""Archive optional video-game references without replacing native Token faces."""
import argparse
import hashlib
import json
import re
import shutil
import struct
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OLD = ROOT / 'docs/audits/artifacts/multireference-tokens-2026-10-13/missing-direct-art-downloads.json'
DEST = ROOT / 'public/tokens/game-references'


def dimensions(data):
    assert data[:8] == b'\x89PNG\r\n\x1a\n', 'Expected unchanged source PNG'
    return list(struct.unpack('>II', data[16:24]))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--identities', type=Path, default=ROOT / 'docs/audits/artifacts/token-missing-identities-v49.json')
    parser.add_argument('--probes', type=Path, default=ROOT / 'docs/audits/artifacts/token-new-source-probes-v49.json')
    args = parser.parse_args()
    missing = {row['code']: row for row in json.loads(args.identities.read_text())}
    entries = []
    DEST.mkdir(parents=True, exist_ok=True)
    for row in json.loads(OLD.read_text()):
        codes = [code for code in row['nativeCodes'] if code in missing]
        if not codes or row['candidateKind'] not in ('master-duel-art', 'duel-links-card'):
            continue
        data = (ROOT / row['path']).read_bytes()
        assert hashlib.sha256(data).hexdigest() == row['sha256']
        assert len(data) == row['bytes'] and dimensions(data) == row['dimensions']
        assert row['status'] == 200 and all(missing[code]['name'] == row['name'] for code in codes)
        target = DEST / row['fileName']
        shutil.copyfile(ROOT / row['path'], target)
        entries.append(dict(name=row['name'], nativeCodes=codes,
                            game='Master Duel' if row['candidateKind'] == 'master-duel-art' else 'Duel Links',
                            sourcePage=row['sourcePage'], sourceUrl=row['url'], sourceArchive=row['path'],
                            assetPath='/tokens/game-references/' + target.name,
                            bytes=len(data), sha256=row['sha256'], dimensions=dimensions(data)))
    for probe in json.loads(args.probes.read_text()):
        filename = probe['filePage'].split('File:')[-1]
        if '-MADU-' not in filename and '-DULI-' not in filename:
            continue
        identities = [row for row in missing.values() if row['name'].replace(' ', '_') == probe['name']]
        assert len(identities) == 1, 'Ambiguous native identity'
        code = identities[0]['code']
        assert not any(code in entry['nativeCodes'] for entry in entries)
        url = re.sub(r'/thumb/([^/]+/[^/]+/[^/]+)/[^/]+$', r'/\1', probe['mainImage']['src'])
        request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(request, timeout=30) as response:
            data = response.read()
        size = dimensions(data)
        assert min(size) >= 300
        (DEST / filename).write_bytes(data)
        entries.append(dict(name=identities[0]['name'], nativeCodes=[code],
                            game='Master Duel' if '-MADU-' in filename else 'Duel Links',
                            sourcePage=probe['page'], sourcePageSha256=probe['pageSHA256'], sourceUrl=url,
                            sourceArchive=None, assetPath='/tokens/game-references/' + filename,
                            bytes=len(data), sha256=hashlib.sha256(data).hexdigest(), dimensions=size))
    codes = [code for row in entries for code in row['nativeCodes']]
    assert len(set(codes)) == len(codes)
    report = dict(format='token-game-references-v1', entries=entries,
                  nativeIdentities=len(codes), sourceFiles=len(entries),
                  uniqueSourceContents=len({row['sha256'] for row in entries}),
                  nativeCardsChanged=False, usedAsNativeTokenFace=False, sourceBytesEdited=False,
                  scope='Optional video-game references catalogued by Yugipedia. They can reuse creator art or game-specific representations; they do not prove a distinct printed Token illustration or a canonical 3D anatomy.')
    (ROOT / 'docs/audits/artifacts/token-game-references-v49.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({key: report[key] for key in ['nativeIdentities', 'sourceFiles', 'uniqueSourceContents', 'usedAsNativeTokenFace']}))


if __name__ == '__main__':
    main()
