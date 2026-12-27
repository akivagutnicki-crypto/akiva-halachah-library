"""The Kiddushin standard for every masechta of the Elucidated Talmud, in what can be built from the data itself:
under each line, a row of buttons for each commentary its phrases mark (Rashi, Tosafos, the Rashbam, the Rosh, the Ran, the Mefaresh), each button named by its
dibbur hamaschil in Latin letters; and at the end of each footnote, the line on Sefaria (and its Mishnah, if Sefaria links one), and the amud's Dafyomi Background.
Run on a built masechta (python3 tools/etb_standard.py berakhot ...), or from the builder before it saves; doing it twice changes nothing."""
import gzip, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from etb_translit import translit
ROOT = Path(__file__).resolve().parent.parent
MK = {0: ('rashi', 'rashi', 'Rashi'), 1: ('tosafos', 'tos', 'Tosafos'), 2: ('rashi', 'rosh', 'Rosh'), 3: ('rashi', 'rashbam', 'Rashbam'), 6: ('tosafos', 'ran', 'Ran')}
NAMES = {'tamid': {0: 'Mefaresh'}, 'nedarim': {0: 'Mefaresh'}, 'nazir': {0: 'Mefaresh'}}
TOC = {b['p']: b['t'] for b in json.loads((ROOT / 'data/toc.json').read_text()) if isinstance(b, dict) and b.get('p')}
_cache = {}
def _load(kind, pack):
    f = ROOT / f'tools/etb_{kind}/{pack}.json'
    return json.loads(f.read_text()).get(pack, {}) if f.exists() else {}
SH_STEP = {'Mishnah': 'Mishnah', 'Kasha': 'Kasha', 'Teirutz': 'Teirutz', 'Raya': 'Raya', 'Maskana': 'Maskana', 'Havah Amina': 'Havah Amina', 'Shakla': "Shakla v'Tarya"}
def comm(route):
    m = re.fullmatch(r'#/(rashi|tosafos)/([\w-]+)/(\w+)/(\d+)', route or '')
    if not m: return None
    f = ROOT / f'data/tos/{m[2]}/{m[3]}.json.gz'
    if f not in _cache: _cache[f] = json.load(gzip.open(f))['d'] if f.exists() else []
    D = _cache[f]; n = int(m[4])
    return D[n - 1] if 0 < n <= len(D) else None
def dh(route):
    d = comm(route)
    if not d or not d.get('h'): return ''
    w = translit(d['h']).split()
    return ' '.join(w[:5]) + ('…' if len(w) > 5 else '')
def apply(pack, amudim):
    book = TOC.get(pack, ''); yer = pack.startswith('jerusalem'); BX = _load('boxes', pack); BG = _load('background', pack)
    for a, A in amudim.items():
        x = None
        for i, s in enumerate(A['d'], 1):
            # 0. the boxes before and after the interlinear, where the file gave the line none (Kiddushin's layout): Concept Background, Shakla v'Tarya with its step, the text, Elucidation
            bx = BX.get(f'{a}:{i}')
            if bx and not [b for b in s.get('b', []) if b]:
                s['b'] = ([['Concept Background', bx['cb']]] if bx.get('cb') else []) + ([[f"Shakla v'Tarya ({bx['sh'][0]})", bx['sh'][1]]] if bx.get('sh') else []) + [0] + ([['Elucidation & Meforshim Flow', bx['el']]] if bx.get('el') else [])
            # 0b. a hard word or idea explained at its own phrase (in our words, with the Dafyomi Background note it is drawn from)
            for j, ph in enumerate(s['ph'], 1):
                g = BG.get(f'{a}:{i}:{j}')
                if g:
                    while len(ph) < 4: ph.append([])
                    ph[3:] = [ph[3], g]
            # 1. the rows of buttons, where the line has none of its own for that commentary
            have = {r[0] for r in s.get('m') or []}; add = {}
            for ph in s['ph']:
                for mk in ph[2]:
                    k = mk[0]
                    if k not in MK: continue
                    kind, pre, name = MK[k]; name = NAMES.get(pack, {}).get(k, name)
                    if name in have: continue
                    route = f'#/{kind}/{pre}-{pack}/{mk[1]}/{mk[2]}'
                    L = add.setdefault(name, [])
                    if route not in [r for _, r in L]: L.append([f'{name} {mk[1]}:{mk[2]}', route])
            if add:
                order = ['Rashi', 'Mefaresh', 'Rashbam', 'Rosh', 'Tosafos', 'Ran']
                s['m'] = [[n, add[n]] for n in order if n in add] + list(s.get('m') or [])
            # 2. each button named by its dibbur hamaschil
            for lab, L in s.get('m') or []:
                if lab not in ('Rashi', 'Tosafos', 'Rashbam', 'Rosh', 'Ran', 'Mefaresh'): continue
                for b in L:
                    if re.fullmatch(rf'{lab} (\w+:)?\d+', b[0]) and (t := dh(b[1])): b[0] = f'{b[0]} ({t})'
            # 3. the footnote's sources
            fn = s.get('fn')
            if fn and fn in A['notes'] and '[Sources:' not in A['notes'][fn] and book and not yer and not s.get('y'):
                ref = f'{book} {a}:{i}'; links = [f'<a class="s" data-r="{ref}" href="https://www.sefaria.org/{book.replace(" ", "_")}.{a}.{i}">{ref} (Sefaria)</a>']
                if x is None:
                    xf = ROOT / f'data/x/{pack}/{a}.json.gz'; x = json.load(gzip.open(xf)) if xf.exists() else {}
                for e in (x.get('l', {}).get(str(i)) or []):
                    if e[1].startswith(f'Mishnah {book} ') and 'mishnah in talmud' in (e[2] if len(e) > 2 else ''):
                        r = e[1]; t, c = r.rsplit(' ', 1); links.append(f'<a class="s" data-r="{r}" href="https://www.sefaria.org/{t.replace(" ", "_")}.{c.replace(":", ".")}">{r} (Sefaria)</a>'); break
                bg = next((u for t, u in A.get('x', []) if t == 'Dafyomi Background'), None)
                if bg: links.append(f'<a class="s-out" href="{bg}" target="_blank" rel="noopener">Dafyomi Background</a>')
                A['notes'][fn] = A['notes'][fn].rstrip() + '  [Sources: ' + ' | '.join(links) + ']'
    return amudim
if __name__ == '__main__':
    for pack in sys.argv[1:]:
        d = ROOT / f'data/etb/{pack}'; am = {f.name[:-8]: json.load(gzip.open(f)) for f in sorted(d.glob('*.json.gz'))}
        apply(pack, am)
        for a, A in am.items(): (d / f'{a}.json.gz').write_bytes(gzip.compress(json.dumps(A, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
        print(pack, len(am))
