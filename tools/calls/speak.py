"""VITS Mandarin synthesis for short, single-speaker calls."""
from pathlib import Path

import numpy as np
import onnxruntime as rt

model_dir = Path('vits-zh-aishell3')
options = rt.SessionOptions()
options.intra_op_num_threads = options.inter_op_num_threads = 1
session = rt.InferenceSession(str(model_dir / 'vits-aishell3.onnx'), options,
                              providers=['CPUExecutionProvider'])
token = {t: int(i) for t, i in (l.split() for l in (model_dir / 'tokens.txt').read_text().splitlines())}
lex = {}
for line in (model_dir / 'lexicon.txt').read_text().splitlines():
    v = line.split()
    if len(v) > 1 and v[0] not in token and all(x in token for x in v[1:]):
        lex[v[0]] = [token[x] for x in v[1:]]


def utter(text, sid, spd=1.16):
    # Disambiguate these characters in the context of volleyball.
    readings = {
        '长': lex['常'],
        '空': lex['控'] if any(w in text for w in ('空档', '有空', '空位')) else [token['k'], token['ong1'], 3],
        '得': lex['的'] if '得分' not in text and '得到' not in text else [token['d'], token['e2'], 3],
    }
    phones = [p for t in text for p in (readings[t] if t in readings else lex[t])]
    phones[-1] = 3
    sequence = [0] + phones + [0, 1]
    waveform = session.run(None, {
        'x': np.array([sequence], np.int64),
        'x_length': np.array([len(sequence)], np.int64),
        'noise_scale': np.array([.51], np.float32),
        'noise_scale_w': np.array([.45], np.float32),
        'length_scale': np.array([1 / spd], np.float32),
        'sid': np.array([sid], np.int64),
    })[0]
    return waveform.flatten()
