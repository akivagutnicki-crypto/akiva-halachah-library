#!/usr/bin/env python3
"""Build the margin data for the Tzuras HaDaf page (daf.html): Ein Mishpat / Ner Mitzvah, Masores HaShas,
Gilyon HaShas and Tosafos Rid, each tied to the line of the Gemara it belongs to, and each line tied to the
Elucidated Talmud phrase it starts on.

  python3 tools/build_daf_margins.py kiddushin

Reads data/texts/<p>/<amud>.json.gz (Gemara lines), data/x/<p>/<amud>.json.gz (links and commentaries),
data/etb/<p>/<amud>.json.gz (phrases) and tools/daf_src/gilyon-hashas-<p>.json (Sefaria, Vilna edition, NLI);
writes data/daf/<p>/<amud>.json.gz."""
import gzip, json, os, re, sys

P = sys.argv[1] if len(sys.argv) > 1 else 'kiddushin'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda *a: os.path.join(ROOT, *a)
NIK = re.compile('[\u0591-\u05C7]')
NONW = re.compile('[^\u05D0-\u05EA ]')


def norm(t):
    t = re.sub('<[^>]+>', ' ', t or '')
    t = NIK.sub('', t)
    t = t.replace('\u05BE', ' ')
    return [w for w in NONW.sub(' ', t).split() if w]


def load(p):
    try:
        with gzip.open(p) as f:
            return json.load(f)
    except FileNotFoundError:
        return None


# Hebrew names of the masechtos (for Masores HaShas)
HE_M = {}
idx = json.load(open(J('data/tos/index.json')))
for e in idx['editions']:
    HE_M[e['p']] = e['he']
for e in json.load(open(J('data/etb/index.json')))['books']:
    HE_M.setdefault(e['p'], e['he'])
GEM = '0 א ב ג ד ה ו ז ח ט'.split()
TEN = '0 י כ ל מ נ ס ע פ צ'.split()
HUN = '0 ק ר ש ת'.split()


def gem(n):
    s = ''
    if n >= 100:
        s += HUN[n // 100]; n %= 100
    if n in (15, 16):
        return s + ('טו' if n == 15 else 'טז')
    if n >= 10:
        s += TEN[n // 10]; n %= 10
    if n:
        s += GEM[n]
    return s


def he_ref(kind, ref):
    m = re.match(r'^([A-Za-z \'\-]+?) (\d+)([ab])', ref)
    if kind in ('Bavli', 'Talmud') and m:
        slug = m.group(1).lower().replace(' ', '-').replace("'", '')
        if slug in HE_M:
            return HE_M[slug] + ' ' + gem(int(m.group(2))) + ('.' if m.group(3) == 'a' else ':')
    return None


def line_map(lines, etb):
    """For each Gemara line (1-based), the index of the ETB phrase (in reading order) it starts on."""
    stream = []
    for li, ln in enumerate(lines, 1):
        for w in norm(ln[0]):
            stream.append((w, li))
    phr = [p for s in etb['d'] for p in (s.get('ph') or [])]
    first = {}
    pos = 0
    for pi, p in enumerate(phr):
        hit = None
        for w in norm(p[0]):
            for k in range(pos, min(pos + 8, len(stream))):
                if stream[k][0] == w:
                    hit = hit if hit is not None else k
                    pos = k + 1
                    break
        if hit is not None:
            # every line whose first word falls within this phrase's span starts here
            for k in range(hit, pos):
                li = stream[k][1]
                first.setdefault(li, pi)
    # lines never matched: attach to the nearest earlier line's phrase
    out, lastp = {}, 0
    for li in range(1, len(lines) + 1):
        if li in first:
            lastp = first[li]
        out[li] = first.get(li, lastp)
    return out


_gp = J('tools/daf_src', f'gilyon-hashas-{P}.json')
gs = json.load(open(_gp))['versions'][0]['text'] if os.path.exists(_gp) else []   # Gilyon HaShas only where its source file is present
os.makedirs(J('data/daf', P), exist_ok=True)
amudim = sorted((f[:-8] for f in os.listdir(J('data/etb', P)) if f.endswith('.json.gz')), key=lambda a: (int(a[:-1]), a[-1]))
stats = dict(em=0, ms=0, rid=0, gh=0)
for a in amudim:
    etb = load(J('data/etb', P, a + '.json.gz'))
    T = load(J('data/texts', P, a + '.json.gz'))
    X = load(J('data/x', P, a + '.json.gz')) or {'c': {}, 'l': {}}
    lines = (T or {}).get('s') or []
    lm = line_map(lines, etb) if lines and etb else {}
    em, ms, rid = [], [], []
    for li in sorted(X.get('l', {}), key=int):
        e = [r for r in X['l'][li] if 'ein mishpat' in (r[2] or '')]
        m = [r for r in X['l'][li] if 'mesorat hashas' in (r[2] or '')]
        if e:
            em.append({'l': int(li), 'p': lm.get(int(li), 0), 'r': [[r[0], r[1]] for r in e]})
        if m:
            ms.append({'l': int(li), 'p': lm.get(int(li), 0), 'r': [[r[0], r[1], he_ref(r[0], r[1])] for r in m]})
    if not em and etb:
        # no Ein Mishpat in the source pack: make one from the edition's own halachah links, segment by segment
        pi = 0
        for seg in etb['d']:
            refs = []
            for kind, ls in seg.get('m', []):
                if kind not in ('Halachah', 'In the Halachah Library'):
                    continue
                for lab, to in ls:
                    if isinstance(to, str) and to.startswith('r:'):
                        r = to[2:].split('|')[0]
                        refs.append(['Rambam' if r.startswith('Mishneh Torah') else 'Halachah', r])
                    elif isinstance(to, str) and to.startswith('#/read/'):
                        refs.append(['Library', to])
            seen = set(); refs = [x for x in refs if not (x[1] in seen or seen.add(x[1]))]
            if refs and seg.get('ph'):
                em.append({'l': 0, 'p': pi, 'r': refs, 'src': 'edition'})
            pi += len(seg.get('ph') or [])
    for li in sorted(X.get('c', {}), key=int):
        for c in X['c'][li]:
            if c[0] == 'Tosafos Rid':
                rid.append({'l': int(li), 'p': lm.get(int(li), 0), 'r': c[1], 't': c[2]})
    n = int(a[:-1]) * 2 - (2 if a.endswith('a') else 1)
    gh = gs[n] if n < len(gs) else []
    stats['em'] += len(em); stats['ms'] += len(ms); stats['rid'] += len(rid); stats['gh'] += len(gh)
    with gzip.open(J('data/daf', P, a + '.json.gz'), 'wt', encoding='utf-8') as f:
        json.dump({'a': a, 'em': em, 'ms': ms, 'rid': rid, 'gh': gh,
                   'src': {'gh': 'Gilyon HaShas, Vilna edition (Sefaria; NLI)'}}, f, ensure_ascii=False, separators=(',', ':'))
print(P, len(amudim), 'amudim', stats)
