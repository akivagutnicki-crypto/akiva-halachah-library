#!/usr/bin/env python3
"""Rebuild the Vilna layout of Maseches Tamid (data/vilna/tamid.json.gz) in the shape of the printed page.

Tamid has no Tosafos: the Mefaresh ("Rashi") is printed on BOTH sides of the Gemara. The layout we had set the Gemara off to
the right and all of the Mefaresh on the left and below. This keeps every word and line of text of that file and only re-sets
the lines into the printed columns:
  - the Mefaresh opens across the top in two half columns (right, then left), four lines each;
  - the Gemara stands in the middle column, its "Masnisin" heading and opening-word box kept;
  - the Mefaresh runs down beside it, the right column first, then the left;
  - if the Gemara is longer, it widens to the full page below; if the Mefaresh is longer, it continues below in two half
    columns of equal height (right, then left).
Run with the original file in tools/vilna_orig/tamid.json.gz (kept the first time it runs). Lines are broken by letter count,
calibrated on the original file; the app squeezes any line that comes out a little long.
"""
import gzip, json, re, shutil
from pathlib import Path
R = Path(__file__).resolve().parent.parent
SRC = R / 'tools/vilna_orig/tamid.json.gz'; OUT = R / 'data/vilna/tamid.json.gz'
if not SRC.exists(): SRC.parent.mkdir(exist_ok=True); shutil.copy(OUT, SRC)
V = json.loads(gzip.decompress(SRC.read_bytes()))
PL = {'C30': [0.35, 0.65], 'C40': [0.2983, 0.7027], 'L26': [0.0, 0.2633], 'R26': [0.7379, 1.0],
      'L49': [0.0, 0.4864], 'R49': [0.5151, 1.0], 'C100': [0.0, 1.0]}
GP, CP = 0.0282, 0.0249            # line pitch (in page widths): Gemara, Mefaresh
GCH, CCH = 82.5, 101.0             # letters (without nikkud) per full page width: Gemara, Mefaresh
TOP = 4                            # lines of the Mefaresh above the Gemara
W = lambda p: PL[p][1] - PL[p][0]
plain = lambda s: re.sub(r'[\u0591-\u05C7]', '', s)

def take(words, i, cap, n):
    """n lines of at most cap letters from words[i:]: [(line words)], new i"""
    out = []
    while len(out) < n and i < len(words):
        ln, L = [], -1
        while i < len(words) and (not ln or L + 1 + len(plain(words[i])) <= cap):
            L += 1 + len(plain(words[i])); ln.append(words[i]); i += 1
        out.append(ln)
    return out, i

def count(words, i, cap):
    n = 0
    while i < len(words): _, i = take(words, i, cap, 1); n += 1
    return n

def build(a, pg):
    gb = next(b for b in pg['blocks'] if b['role'] == 'gemara'); cb = next((b for b in pg['blocks'] if b['role'] == 'commentary'), None)
    H0 = pg['heightOfWidth']
    head, gw = [], []
    for s in gb['sections']:
        if not gw and s['lineCount'] == 1 and any(l.get('openingBox') or l.get('textAlignment') == 'center' for l in s['lines']):
            head.append(s); continue
        for l in s['lines']: gw += l['text'].split()
    gsrc = gb['sections'][0]['lines'][0]['sourceRanges']
    cw = [w for s in (cb['sections'] if cb else []) for l in s['lines'] for w in l['text'].split()]
    csrc = cb['sections'][0]['lines'][0]['sourceRanges'] if cb else None
    G, C = [], []                                  # (placement, y, pitch, [lines]) in page widths
    i = 0
    t1, i = take(cw, i, W('R49') * CCH, TOP); t2, i = take(cw, i, W('L49') * CCH, TOP)
    if t1: C.append(('R49', 0, CP, t1))
    if t2: C.append(('L49', 0, CP, t2))
    y0 = TOP * CP if cw else 0
    y = y0
    for s in head:                                 # the heading and the opening word, centered over the Gemara
        h = (s['bottom'] - s['top']) * H0
        G.append(('C30' if any(l.get('openingBox') for l in s['lines']) else 'C40', y, h, [l['text'].split() for l in s['lines']], s['lines']))
        y += h
    gs = y
    capG40, capG100, capS = W('C40') * GCH, W('C100') * GCH, W('R26') * CCH
    nG40 = count(gw, 0, capG40)
    rest = len(cw) - i
    side_all = int((gs - y0 + nG40 * GP) / CP + 1e-9)   # side lines beside the whole Gemara
    def fits(n):                                   # does the rest of the Mefaresh fit in two side columns of n lines?
        _, j = take(cw, i, capS, n); _, j = take(cw, j, capS, n); return j >= len(cw)
    if rest <= 0 or fits(side_all):
        n = 0
        while not fits(n): n += 1
        r1, j = take(cw, i, capS, n); r2, j = take(cw, j, capS, n)
        if r1: C.append(('R26', y0, CP, r1))
        if r2: C.append(('L26', y0, CP, r2))
        side_bot = y0 + n * CP
        k = max(0, -(-(side_bot - gs) // GP)) if gw else 0   # Gemara lines in the middle beside the Mefaresh
        g1, gi = take(gw, 0, capG40, int(k))
        if g1: G.append(('C40', gs, GP, g1, None))
        yb = max(gs + len(g1) * GP, side_bot)
        g2, gi = take(gw, gi, capG100, 10 ** 6)
        if g2: G.append(('C100', yb + (0.006 if C else 0), GP, g2, None))
        bottom = max(yb + len(g2) * GP + 0.006, side_bot)
    else:
        g1, _ = take(gw, 0, capG40, 10 ** 6)
        G.append(('C40', gs, GP, g1, None))
        gbot = gs + len(g1) * GP
        r1, j = take(cw, i, capS, side_all); r2, j = take(cw, j, capS, side_all)
        C.append(('R26', y0, CP, r1)); C.append(('L26', y0, CP, r2))
        yb = max(gbot, y0 + side_all * CP) + 0.006
        capH = W('R49') * CCH; n = 0
        while True:
            n += 1; _, k2 = take(cw, j, capH, n); _, k2 = take(cw, k2, capH, n)
            if k2 >= len(cw): break
        b1, k2 = take(cw, j, capH, n); b2, k2 = take(cw, k2, capH, n)
        if b1: C.append(('R49', yb, CP, b1))
        if b2: C.append(('L49', yb, CP, b2))
        bottom = yb + n * CP
    Hw = bottom + 0.01
    def secs(lst, src):
        out = []
        for x in lst:
            p, yy, pitch, lines = x[:4]; orig = x[4] if len(x) > 4 else None
            n = len(lines); h = pitch * n if not orig else pitch
            L = orig if orig else [{'text': ' '.join(l), 'sourceRanges': src} for l in lines]
            out.append({'placement': p, 'top': round(yy / Hw, 6), 'bottom': round((yy + h) / Hw, 6), 'lineCount': len(L), 'lines': L})
        return out
    blocks = [{'role': 'gemara', 'sections': secs(G, gsrc)}]
    if cb: blocks.append({'role': 'commentary', 'sections': secs(C, csrc)})
    # every word kept, in order
    assert [w for s in blocks[0]['sections'] for l in s['lines'] for w in l['text'].split()] == [w for s in gb['sections'] for l in s['lines'] for w in l['text'].split()], a
    if cb: assert [w for s in blocks[1]['sections'] for l in s['lines'] for w in l['text'].split()] == cw, a
    used = sorted({s['placement'] for b in blocks for s in b['sections']})
    return {**pg, 'heightOfWidth': round(Hw, 4), 'placements': {p: PL[p] for p in used}, 'blocks': blocks,
            '_attr': {'local': True, 'credit': 'Vilna Tzuras HaDaf · Shas & Halachah Library'}}

out = {a: build(a, pg) if isinstance(pg, dict) and 'blocks' in pg else pg for a, pg in V.items()}
OUT.write_bytes(gzip.compress(json.dumps(out, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
for a, pg in out.items():
    if isinstance(pg, dict) and 'blocks' in pg: print(a, pg['heightOfWidth'], ' '.join(s['placement'] + str(s['lineCount']) for b in pg['blocks'] for s in b['sections']))
