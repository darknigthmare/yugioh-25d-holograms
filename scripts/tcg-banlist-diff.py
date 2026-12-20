#!/usr/bin/env python3
"""Verify the October list or compare a new Konami Advanced HTML page offline.

Use --html us.html --neuron en.html --neuron fr.html for a three-source
comparison. No runtime files are written. --snapshot writes factual rows
to a new file for manual review. --check validates the committed snapshot.
"""
from pathlib import Path
import collections
import hashlib
import json
import re
import argparse
import runpy
from datetime import datetime

ROOT = Path(__file__).resolve().parents[1]
PIN = ROOT / 'src/core/tcg/TcgAdvanced20261019.json'
BASE = ROOT / 'docs/audits/artifacts/tcg-complete-2026-10-08/resolved-advanced-list.json'
STATUSES = ['Forbidden', 'Limited', 'Semi-Limited', 'Unlimited']
COLUMNS = ['Card Type', 'Card Name', 'Advanced Format', 'Traditional Format', 'Remarks']
TableParser = runpy.run_path(str(ROOT / 'scripts/generate-tcg-complete-format.py'))['TableParser']


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def key(value):
    return ' '.join(value.casefold().split())


def page_rows(path):
    text = path.read_text(encoding='utf-8')
    match = re.search(r'<h3>Effective from ([A-Za-z]+ \d+, \d{4})</h3>', text)
    require(match, 'Missing effective date')
    effective = datetime.strptime(match[1], '%B %d, %Y').date().isoformat()
    # Konami occasionally omits a closing tr immediately before </table>.
    parser = TableParser()
    parser.feed(re.sub('</table>', '</tr></table>', text, flags=re.I))
    parser.close()
    require(COLUMNS in parser.rows, 'Missing Advanced Format heading')
    rows = [r for r in parser.rows if r != COLUMNS]
    require(all(len(r) == 5 and r[2] in STATUSES for r in rows), 'Unexpected Advanced table structure')
    require(len({key(r[1]) for r in rows}) == len(rows), 'Duplicate card name')
    require(set(STATUSES[:3]) <= {r[2] for r in rows}, 'Incomplete Advanced Format table')
    return effective, rows


def neuron(path, effective):
    text = path.read_text(encoding='utf-8')
    require(re.search(r'<option value="(\d{4}-\d\d-\d\d)"', text)[1] == effective,
            'Neuron date mismatch')
    limits = {}
    for value, section in enumerate(('forbidden', 'limited', 'semi_limited')):
        table = text.split('id="list_' + section + '"')[1].split('<div id="list_')[0]
        codes = re.findall(r'&cid=(\d+)', table)
        require(len(codes) == int(re.search(r'class="mai">(\d+)', table)[1]), 'Neuron row count mismatch')
        for cid in map(int, codes):
            require(cid not in limits, f'Duplicate CID {cid}')
            limits[cid] = value
    return limits


def compare(before, after):
    maps = [{key(row['name']): row for row in table} for table in (before, after)]
    changes = []
    for name in sorted(set(maps[0]) | set(maps[1])):
        old, new = [m.get(name, {}).get('copyLimit', 3) for m in maps]
        if old != new:
            row = maps[1].get(name) or maps[0][name]
            changes.append(dict(name=row['name'], codes=row['codes'], before=old, after=new))
    return changes


def resolve_rows(rows, effective):
    data_file = ROOT / 'public/native/card-data.json'
    database = read(data_file)
    registry = read(ROOT / 'src/ui/CardIdentity.json')
    names = collections.defaultdict(set)
    for row in database['rows']:
        card = dict(zip(database['columns'], row))
        names[key(card['name'])].add(str(card['id']))
    entries = []
    for kind, name, status, _, _ in rows:
        codes = sorted(names[key(name)], key=int)
        require(codes, f'Unresolved native name {name}')
        cids = {registry[i][0] for i in codes if i in registry and registry[i][0]}
        require(len(cids) == 1, f'Ambiguous CID for {name}')
        entries.append(dict(name=name, cardType=kind, status=status, copyLimit=STATUSES.index(status),
                            codes=codes, cid=cids.pop(), effectiveDate=effective))
    ids = {e['cid']: e['copyLimit'] for e in entries if e['copyLimit'] < 3}
    require(len({e['cid'] for e in entries}) == len(entries), 'Duplicate CID')
    return entries, ids


def resolve(html, references):
    effective, rows = page_rows(html)
    entries, ids = resolve_rows(rows, effective)
    for path in references:
        require(neuron(path, effective) == ids, f'Neuron disagreement in {path.name}')
    return entries, effective


def verify_snapshot(current):
    meta = current['metadata']
    require(digest(PIN) == '40657d473a4fd8e9708c709fb4f6cc50aa118099c3cda777ef352448675df9aa',
            'Unexpected October 19 snapshot')
    require(digest(ROOT / 'public/native/card-data.json') == meta['databaseSha256'], 'CDB changed')
    records = [(r['cardType'], r['name'], r['status'], '', '') for r in current['entries']]
    entries, ids = resolve_rows(records, meta['effectiveDate'])
    require(len(ids) == meta['officialTableRows'] == 256, 'Incomplete restrictions')
    for candidate, source in zip(entries, current['entries']):
        if candidate['cid'] == 22743:
            candidate['effectiveDate'] = '2026-11-11'
        require(candidate == source, f"Native binding changed for {source['name']}")
    for limit, field in enumerate(('forbidden', 'limited', 'semiLimited', 'newlyUnlimited')):
        require(meta[field] == sum(r['copyLimit'] == limit for r in entries), f'Wrong count for {field}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path)
    parser.add_argument('--neuron', type=Path, action='append', default=[])
    parser.add_argument('--snapshot', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    previous = read(BASE)
    if args.check:
        verify_snapshot(read(PIN))
    if args.html:
        rows, date = resolve(args.html, args.neuron)
        if args.snapshot or args.check:
            require(date == '2026-10-19', 'Only October 19 has reviewed exceptions')
            require(len(args.neuron) == 2, 'Provide both EN and FR Neuron pages in this order')
            require('The change to "Perfectron Hydradrive Dragon" does not take effect until the release of '
                    '<em>Magnificent Maestros</em> on November 11, 2026.' in args.html.read_text(),
                    'Check later effective dates manually')
            target = next(e for e in rows if e['cid'] == 22743)
            target['effectiveDate'] = '2026-11-11'
            meta = {**previous['metadata'], 'id': 'TCG_EU_2026_10_19', 'asOf': '2026-12-20',
                    'effectiveDate': date, 'sourceUrl': 'https://www.yugioh-card.com/en/limited/list_2026-10-19/',
                    'sourceBytes': args.html.stat().st_size, 'sourceSha256': digest(args.html),
                    'officialTableRows': len(rows), 'restrictedNames': sum(e['copyLimit'] < 3 for e in rows),
                    'delayedChanges': [target['name']],
                    'neuron': [{'url':'https://www.db.yugioh-card.com/yugiohdb/forbidden_limited.action?request_locale='+locale,
                                'sha256': digest(path)} for locale, path in zip(('en','fr'), args.neuron)]}
            for limit, field in enumerate(('forbidden','limited','semiLimited','newlyUnlimited')):
                meta[field] = sum(e['copyLimit'] == limit for e in rows)
            snapshot = dict(metadata=meta, entries=rows)
            if args.snapshot:
                with args.snapshot.open('x', encoding='utf-8') as out:
                    json.dump(snapshot, out, ensure_ascii=False, indent=2)
                    out.write('\n')
            if args.check:
                require(read(PIN) == snapshot, 'Fetched pages differ from pinned snapshot')
    else:
        require(not args.neuron and not args.snapshot, '--html required')
        current = read(PIN)
        rows, date = current['entries'], current['metadata']['effectiveDate']
    before = previous['entries'] if date == '2026-10-19' else read(PIN)['entries']
    changes = compare(before, rows)
    print(json.dumps(dict(date=date, rows=len(rows), statuses=collections.Counter(e['status'] for e in rows),
                          changesCount=len(changes), changes=changes), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
