"""What one masechta of the Elucidated Talmud still lacks of the Kiddushin standard (python3 tools/etb_gaps.py berakhot [amud]):
per line, the boxes (Concept Background, Shakla v'Tarya with its step, Elucidation), and per amud, the background chips and the halachah box."""
import gzip, json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
pack = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else None
d = ROOT / f'data/etb/{pack}'
bx = json.loads((ROOT / f'tools/etb_boxes/{pack}.json').read_text()).get(pack, {}) if (ROOT / f'tools/etb_boxes/{pack}.json').exists() else {}
bg = json.loads((ROOT / f'tools/etb_background/{pack}.json').read_text()).get(pack, {}) if (ROOT / f'tools/etb_background/{pack}.json').exists() else {}
tot = {'lines': 0, 'no CB': 0, 'no Shakla': 0, 'Shakla without step': 0, 'no Elucidation': 0, 'amudim': 0, 'amudim without background chips': 0, 'amudim without halachah box': 0}
todo = []
for f in sorted(d.glob('*.json.gz'), key=lambda f: (int(f.name[:-9]), f.name[-9])):
    a = f.name[:-8]
    if only and a != only: continue
    A = json.load(gzip.open(f)); tot['amudim'] += 1; miss = []
    for i, s in enumerate(A['d'], 1):
        tot['lines'] += 1; labs = [x[0] for x in s.get('b', []) if x]
        if 'Concept Background' not in labs: tot['no CB'] += 1
        sh = [l for l in labs if l.startswith('Shakla')]
        if not sh: tot['no Shakla'] += 1; miss.append(i)
        elif '(' not in sh[0]: tot['Shakla without step'] += 1
        if 'Elucidation & Meforshim Flow' not in labs: tot['no Elucidation'] += 1; miss.append(i)
    if not any(k.startswith(a + ':') for k in bg): tot['amudim without background chips'] += 1
    if not A.get('hl') or len([e for e in A['hl'][1] if e[0] != 'In the Halachah Library']) == 0: tot['amudim without halachah box'] += 1
    if miss or not any(k.startswith(a + ':') for k in bg): todo.append(a)
print(json.dumps(tot, indent=1)); print('next amudim to do:', ' '.join(todo[:12]), f'… ({len(todo)} in all)' if len(todo) > 12 else '')
