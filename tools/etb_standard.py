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
SEC = {k: v['short'] for k, v in json.loads((ROOT / 'data/catalog.json').read_text())['sections'].items()}
WN = {'sa': 'Shulchan Aruch', 'mb': 'Mishnah Berurah', 'ah': 'Aruch HaShulchan', 'kh': 'Kaf HaChaim', 'harav': 'Shulchan Aruch HaRav', 'heatid': 'Aruch HaShulchan HeAtid'}
_inv = None
def sa_of(book, a, i):
    """The se'ifim of the Shulchan Aruch in this app whose sources (the app's own index of them) name this line of the Gemara."""
    global _inv
    if _inv is None:
        _inv = {}
        for f in (ROOT / 'data/srcs').glob('*.json.gz'):
            sec, si = f.name[:-8].rsplit('-', 1)
            for se, refs in json.load(gzip.open(f)).items():
                for r in refs:
                    m = re.fullmatch(r'(.+) (\d+[ab]):(\d+)(?:-(?:(\d+[ab]):)?(\d+))?', r)
                    if not m: continue
                    pts = [(m[2], k) for k in range(int(m[3]), int(m[5] or m[3]) + 1)] if not m[4] or m[4] == m[2] else [(m[2], int(m[3])), (m[4], int(m[5]))]
                    for am, k in pts: _inv.setdefault((m[1], am, k), []).append((sec, si, se))
    return _inv.get((book, a, i), [])
def anc(w, sec, si, x):
    n = x[1:]
    if w == 'mb': return f"{WN[w]} {si}" + (f", s.k. {n}" if x[0] == 'k' else '')
    if w == 'kh': return f"{WN[w]} {si}" + (f", os {n}" if x[0] == 'o' else f":{n}" if n else '')
    if w == 'heatid': return f"{WN[w]}, {SEC.get(sec, sec)} {si}" + (f":{n}" if n else '')
    return f"{WN[w]} {SEC.get(sec, sec)} {si}" + (f":{n}" if n else '')
def hlink(w, sec, si, x): return [anc(w, sec, si, x), f'#/read/{sec}/{w}/{si}' + (f'/{x}' if x else '')]
def halachah_row(book, a, i):
    out, seen = [], set()
    for sec, si, se in sa_of(book, a, i):
        cand = [('sa', se)]
        cf = ROOT / f'data/conn/{sec}-{si}.json.gz'
        g = json.load(gzip.open(cf)).get('groups', {}).get(se, {}) if cf.exists() else {}
        for w in ('mb', 'ah', 'kh'):
            xs = g.get(w) or []
            x = next((y for y in xs if y[0] in 'ko'), None) if w in ('mb', 'kh') else None
            x = x or (xs[0] if xs else None)
            if x: cand.append((w, x))
        for w, x in cand:
            if (w, sec, si, x) not in seen: seen.add((w, sec, si, x)); out.append(hlink(w, sec, si, x))
    return out
_maf = {}
def library_entry(book, a):
    f = ROOT / f"data/mafteach/bavli/{book.replace(' ', '_')}.json.gz"
    if f not in _maf: _maf[f] = json.load(gzip.open(f)) if f.exists() else {}
    L = _maf[f].get(a) or []
    order = ['sa', 'mb', 'ah', 'kh', 'harav', 'heatid']; links, seen = [], set()
    for w in order:
        for e in sorted([e for e in L if e[0] == w], key=lambda e: e[4]):
            k = (w, e[1], e[2])
            if k in seen or not e[3]: continue
            seen.add(k); links.append(hlink(w, e[1], e[2], e[3]))
    return links[:30]
LIB = 'In the Halachah Library'
def apply(pack, amudim):
    book = TOC.get(pack, ''); yer = pack.startswith('jerusalem'); BX = _load('boxes', pack); BG = _load('background', pack); EX = _load('extras', pack)
    for a, A in amudim.items():
        x = None
        for i, s in enumerate(A['d'], 1):
            # 0. the boxes before and after the interlinear, where the file gave the line none (Kiddushin's layout): Concept Background, Shakla v'Tarya with its step, the text, Elucidation
            bx = BX.get(f'{a}:{i}')
            if bx and not [b for b in s.get('b', []) if b]:
                s['b'] = ([['Concept Background', bx['cb']]] if bx.get('cb') else []) + ([[f"Shakla v'Tarya ({bx['sh'][0]})", bx['sh'][1]]] if bx.get('sh') else []) + [0] + ([['Elucidation & Meforshim Flow', bx['el']]] if bx.get('el') else [])
            elif bx:   # the line has boxes of its own: only what it lacks is added, and a plain Shakla v'Tarya box is given its step
                b = s['b']; labs = [x[0] for x in b if x]
                if bx.get('step'):
                    for x in b:
                        if x and x[0] == "Shakla v'Tarya": x[0] = f"Shakla v'Tarya ({bx['step']})"
                if bx.get('cb') and 'Concept Background' not in labs: b.insert(0, ['Concept Background', bx['cb']])
                if bx.get('sh') and not any(l.startswith('Shakla') for l in labs): b.insert(b.index(0), [f"Shakla v'Tarya ({bx['sh'][0]})", bx['sh'][1]])
                if bx.get('el') and 'Elucidation & Meforshim Flow' not in labs: b.insert(b.index(0) + 1, ['Elucidation & Meforshim Flow', bx['el']])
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
            # 2b. the halachah works in this app that cite this line, each opening at its se'if
            if book and not yer:
                hr = halachah_row(book, a, i)
                if hr:
                    s['m'] = [r for r in (s.get('m') or []) if r[0] != LIB] + [[LIB, hr]]
            # 3. the footnote's sources
            fn = s.get('fn')
            if fn and fn in A['notes'] and '[Sources:' in A['notes'][fn] and 'sefaria.org' not in A['notes'][fn] and book and not yer and not s.get('y'):
                ref = f'{book} {a}:{i}'
                A['notes'][fn] = A['notes'][fn].replace('[Sources: ', f'[Sources: <a class="s" data-r="{ref}" href="https://www.sefaria.org/{book.replace(" ", "_")}.{a}.{i}">{ref} (Sefaria)</a> | ', 1)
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
        # 3b. the amud's connections (the Yerushalmi parallel, where the sugya comes from and goes to) and its rulings in the Kiddushin style, written in tools/etb_extras
        ex = EX.get(a) or {}
        if ex.get('cx'): A['cx'] = ex['cx']
        if ex.get('hl'):
            A['hl'] = [A['hl'][0] if A.get('hl') else f"Daf {a} — Halachah l'Ma'aseh", [list(e) for e in ex['hl']] + [e for e in (A.get('hl') or [None, []])[1] if e[0] == LIB]]
        # 4. the amud's box of halachah: where the works in this app cite the daf, by work
        if book and not yer:
            lk = library_entry(book, a)
            if lk:
                ent = [LIB, '', f'Where the Shulchan Aruch, Mishnah Berurah, Aruch HaShulchan, Kaf HaChaim, Shulchan Aruch HaRav and Aruch HaShulchan HeAtid in this app cite Daf {a}.', lk]
                if not A.get('hl'): A['hl'] = [f"Daf {a} — Halachah l'Ma'aseh", []]
                A['hl'][1] = [e for e in A['hl'][1] if e[0] != LIB] + [ent]
    return amudim
if __name__ == '__main__':
    for pack in sys.argv[1:]:
        d = ROOT / f'data/etb/{pack}'; am = {f.name[:-8]: json.load(gzip.open(f)) for f in sorted(d.glob('*.json.gz'))}
        apply(pack, am)
        for a, A in am.items(): (d / f'{a}.json.gz').write_bytes(gzip.compress(json.dumps(A, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
        print(pack, len(am))
