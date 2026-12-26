"""Generate the coaches and arena announcer from the original script sources.

Example: python3 -B tools/calls/desk.py --root . --voices /path/to/voices
The voices folder contains the vits-zh-aishell3 model.
"""
import argparse
import ast
from collections import Counter
from array import array
import json
import os
from pathlib import Path
import re
import sys
import wave

os.environ['OPENBLAS_NUM_THREADS'] = '1'
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
SPEAKERS = {'coach': 49, 'coachb': 51, 'pa': 40}


def script(root):
    audio = root / 'tools' / 'audio'
    ix = json.loads((root / 'assets/snd/index8.json').read_text(encoding='utf8'))
    expected = {key for group in ('voice', 'bench') for key in ix[group]
                if key.startswith('pa_') or '_coach' in key}
    entries = {}
    def add(key, who, text):
        if key in entries:
            raise ValueError(f'duplicate {key}')
        entries[key] = (who, text)

    # Read just the declarations. Running pa3.py would load its legacy
    # synthesis backend and create an unrelated output directory.
    for source in ('cast3', 'cast4', 'cast5', 'pa3'):
        tree = ast.parse((audio / (source + '.py')).read_text(encoding='utf8'))
        for stmt in tree.body:
            if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
                call = stmt.value
                if not isinstance(call.func, ast.Name) or call.func.id != 'add':
                    continue
                if not isinstance(call.args[1], ast.Constant) or call.args[1].value not in ('coach','coachb'):
                    continue
                event, who, *rows = [ast.literal_eval(arg) for arg in call.args]
                first = rows.pop(0) if isinstance(rows[0], int) else 0
                for n,text in enumerate(rows, first):
                    add(f'{event}_{who}_{n}', who, text)
            elif isinstance(stmt, ast.Assign) and isinstance(stmt.targets[0], ast.Name):
                label = stmt.targets[0].id
                if label == 'PA':
                    for phrase in stmt.value.keywords:
                        add('pa_' + phrase.arg, 'pa', ast.literal_eval(phrase.value))
                elif source == 'pa3' and label == 'N':
                    numbers = ast.literal_eval(stmt.value)
            elif source == 'pa3' and isinstance(stmt, ast.For) and isinstance(stmt.target, ast.Name) and stmt.target.id == 'q':
                for item in ast.literal_eval(stmt.iter.func.value).split():
                    key, rest = item.split(':')
                    number, name = re.fullmatch(r'(\d+)(.+)', rest).groups()
                    add('pa_nm_' + key, 'pa', numbers[int(number)] + '號，' + name + '！')
    if expected != entries.keys():
        raise ValueError(f'missing {expected-entries.keys()} unexpected {entries.keys()-expected}')
    # The legacy PA table omitted the three visiting liberos.
    for key, text in [('i_libero','一號，游晴！'), ('b_libero','五號，曾小鹿！'), ('c_libero','三號，宮一諾！')]:
        add('pa_nm_' + key, 'pa', text)
    return entries


def check(target, entries):
    texts = json.loads((target/'txt.json').read_text(encoding='utf8'))
    if texts != {k:v[1] for k, v in entries.items()}:
        raise ValueError('transcript differs from source')
    names = {path.stem for path in target.glob('*.wav')}
    if names != entries.keys():
        raise ValueError(f'missing {entries.keys()-names} unexpected {names-entries.keys()}')
    samples = 0
    for key in entries:
        with wave.open(str(target/(key+'.wav')), 'rb') as f:
            if (f.getnchannels(),f.getframerate(),f.getsampwidth()) != (1,8000,2):
                raise ValueError(f'{key} must be 8kHz mono PCM16')
            count = f.getnframes()
            data = array('h',f.readframes(count))
            if len(data)!=count or count<800 or max(data)-min(data)<100:
                raise ValueError(f'{key} incomplete or silent')
            samples += count
    print('Verified',len(entries),'WAVs and source texts,',round(samples/8000,2),'s')


def main():
    default = next((p for p in HERE.parents if (p/'assets/snd/index8.json').exists()), Path.cwd())
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=default)
    parser.add_argument('--voices', type=Path, default=HERE)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--force', action='store_true')
    parser.add_argument('--check', action='store_true', help='verify all files without loading the model')
    args = parser.parse_args()
    entries = script(args.root.resolve())
    voices = args.voices.resolve()
    target = args.out.resolve() if args.out else voices / 'desk'
    if args.check:
        check(target, entries)
        return
    target.mkdir(parents=True, exist_ok=True)
    (target / 'txt.json').write_text(json.dumps({k:v[1] for k,v in entries.items()},
        ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    os.chdir(voices)
    from opencc import OpenCC
    import speak
    import soundfile as sf
    import numpy as np
    to_s = OpenCC('t2s')
    lex = speak.lex
    token = speak.token
    # Character-based inference. Keep names, measure words and verbs apart.
    lex['漂'] = lex['漂亮'][:3]
    lex['冠'] = lex['冠军'][:3]
    lex['重'] = [token['ch'], token['ong2'], token['#0']]
    lex['著'] = lex['着']
    base = {k:lex[k] for k in '一不子'}
    print(len(entries), Counter(who for who,_ in entries.values()), flush=True)
    for n, (key,(who,zh)) in enumerate(entries.items(),1):
        path = target/(key+'.wav')
        if path.exists() and not args.force:
            continue
        text = re.sub('[^一-鿿]', '', to_s.convert(zh))
        lex.update(base)
        if '曾小鹿' in text:
            text = text.replace('曾小鹿', '增小鹿')
        for word, char, final in [('一球','一','i4'), ('一点','一','i4'), ('一下','一','i2'),
                                  ('不要','不','u2'), ('莫子安','子','ii3')]:
            if word in text:
                lex[char] = [base[char][0],token[final],base[char][-1]]
        speed = (1.09 if key.startswith('pa_nm_') else 1.12) if who=='pa' else (
            1.23 if key.startswith(('coachgo_', 'coachgood_', 'prac_')) else 1.15)
        audio = speak.utter(text, SPEAKERS[who], speed)
        if audio.ndim!=1 or len(audio)<800 or not np.isfinite(audio).all() or np.max(np.abs(audio))<.003:
            raise ValueError(f'bad output for {key}')
        temp = path.with_suffix('.tmp')
        sf.write(str(temp), audio, 8000, format='WAV', subtype='PCM_16')
        temp.replace(path)
        print(n,key,text,round(len(audio)/8000,3),flush=True)
    check(target, entries)


if __name__ == '__main__':
    main()
