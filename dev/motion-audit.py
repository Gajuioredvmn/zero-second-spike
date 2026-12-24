"""Run from the repository root. Pass an old motion.json to compare clocks."""
import hashlib
import json
from pathlib import Path
import sys

data = json.loads(Path('assets/motion.json').read_text())
tasks = {row[0]: row[1:] for row in (line.split('\t') for line in Path('meshy/tasks_swift.txt').read_text().splitlines())}
manifest = json.loads(Path('meshy/league.json').read_text())
assert len(manifest) == len({r['task_id'] for r in manifest}) == len({r['file'] for r in manifest}) == 27
for row in manifest:
    path = Path('meshy/swift', row['file'])
    assert path.stem.removeprefix('league_') in data['clips']
    assert row['mode'] == 'swift' and row['credits'] == 3
    assert tasks[path.stem][1] == row['task_id']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == row['sha256'], path
if len(sys.argv) > 1:
    old = json.loads(Path(sys.argv[1]).read_text())
    assert data['bones'] == old['bones']
    assert data['clips'].keys() == old['clips'].keys()
    for k, h in data['clips'].items():
        for key in ('n', 'fps', 'loop', 'm'):
            assert h[key] == old['clips'][k][key], (k, key)
print(len(manifest), 'verified Swift files,', len(data['clips']), 'clips')
