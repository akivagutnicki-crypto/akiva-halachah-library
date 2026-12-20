#!/usr/bin/env python3
"""Replace one masechta's Tosafos in the app with a newer Word edition (the "Yeshivish v3" layout).

Usage: python3 tools/build_tosafos_docx.py EDITION_ID DOCX   e.g. tos-kiddushin Tosafot_Kiddushin_Yeshivish_v3_Hyperlinked_Master.docx

The Word file, per amud ("Mesechta Kiddushin — Daf 2a — ..."): each dibbur is a Hebrew — English line, then
"Summary of the Tosafos: ...", then steps ("Kasha — title: text", "Teirutz #1 — ...", "Bottom-Line Halacha (Tosafos): ...")
each followed by the interlinear (Hebrew — English — Hebrew — English ...). Its footnotes (sources and meforshim)
keep their Sefaria links, which open in the app. Each dibbur keeps the Sefaria ref of the same dibbur in the earlier
edition (matched by its opening words), and is placed on its Gemara line by its dibbur hamaschil.
Writes data/tos/<edition>/<amud>.json.gz with "html": 1 (notes and English are HTML) and updates data/tos/index.json.
"""
import gzip, html, json, re, sys, zipfile
from pathlib import Path

sys.argv, (ED, DOCX) = sys.argv[:1] + ['-', '-'], sys.argv[1:3]
exec(Path('tools/build_tosafos.py').read_text().replace('\nmain()\n', '\n'))   # ref_of, place, words, letters, FIN, NIK

HEB = re.compile(r'[\u05d0-\u05ea]')
LAT = re.compile(r'[A-Za-z]')
d = zipfile.ZipFile(DOCX)
frels = dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"', d.read('word/_rels/footnotes.xml.rels').decode()))


def runs_html(body, rels):
    """Text of a run sequence as HTML: links to Sefaria as in-app source links, footnote marks as \x00id\x00."""
    out = ''
    for m in re.finditer(r'<w:hyperlink[^>]*r:id="([^"]+)"[^>]*>(.*?)</w:hyperlink>|<w:footnoteReference [^>]*w:id="(\d+)"[^>]*/>|<w:t[^>]*>([^<]*)</w:t>|<w:tab/>', body, re.S):
        if m.group(1):
            t = html.unescape(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', m.group(2))))
            url = html.unescape(rels.get(m.group(1), ''))
            r = ref_of(url)
            out += f'<a class="s" data-r="{html.escape(r)}" href="{html.escape(url)}">{html.escape(t)}</a>' if r else html.escape(t)
        elif m.group(3): out += f'\x00{m.group(3)}\x00'
        elif m.group(4) is not None: out += html.escape(html.unescape(m.group(4)))
        else: out += ' '
    return out


FOOT = {i: runs_html(b, frels).replace('\x00', '').strip() for i, b in re.findall(r'<w:footnote [^>]*w:id="(\d+)"[^>]*>(.*?)</w:footnote>', d.read('word/footnotes.xml').decode(), re.S)}
drels = dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"', d.read('word/_rels/document.xml.rels').decode()))
P = []
for p in re.findall(r'<w:p[ >].*?</w:p>', d.read('word/document.xml').decode(), re.S):
    h = runs_html(p, drels).strip()
    plain = html.unescape(re.sub(r'<[^>]+>|\x00\d+\x00', '', h)).strip()
    if plain or '\x00' in h: P.append((plain, h))

fn_ids = lambda h: re.findall(r'\x00(\d+)\x00', h)
strip_fn = lambda h: re.sub(r'\x00\d+\x00', '', h).strip()

amudim, cur_a, cur = {}, None, None
for k, (plain, h) in enumerate(P):
    m = re.match(r'^(?:(?:Ran on |Tosafos on )?Mesechta .+? — )?Daf (\d+[ab]) — ', plain)
    if m: cur_a = m.group(1); amudim.setdefault(cur_a, []); cur = None; continue
    if not cur_a: continue
    nxt = P[k + 1][0] if k + 1 < len(P) else ''
    if HEB.match(plain) and nxt.startswith(('Summary of the', 'Summary:', 'Gemara Intro', 'Gemara Context')) and ' — ' in plain:
        he, _, en = h.partition(' — ')
        he = re.sub(r'^(<[^>]+>)*ד[״"]ה\s+', lambda m: m.group(0)[:m.group(0).find('ד')], he)   # drop a leading ד״ה
        gl = re.search(r'data-r="[^"]* (\d+[ab]):(\d+)', he)
        cur = {'gl': (gl.group(1), int(gl.group(2))) if gl else None, 'h': re.sub(r'<[^>]+>', '', strip_fn(he)), 'e': html.unescape(re.sub(r'<[^>]+>', '', strip_fn(en))), 'fn': fn_ids(h), 's': []}
        amudim[cur_a].append(cur); continue
    if cur is None or re.match(r'^(פֶּרֶק|Perek )', plain): continue
    if LAT.match(plain):
        m = re.match(r'^(.{2,70}?)(?: — |: )(.*)$', h, re.S)
        typ, note = (m.group(1), m.group(2)) if m else ('', h)
        note = re.sub(r'\x00(\d+)\x00', r'<sup class="n tn" data-n="\1">\1</sup>', note)
        cur['s'].append([html.unescape(re.sub(r'<[^>]+>', '', typ)), note, []]); continue
    # interlinear: Hebrew — English — Hebrew — English ...
    chunks = [c for c in re.split(r'\s+—\s+', h)]
    if not cur['s']: cur['s'].append(['', '', []])
    ph, pend = cur['s'][-1][2], None
    for c in chunks:
        t = re.sub(r'<[^>]+>|\x00\d+\x00', '', c)
        isheb = len(HEB.findall(t)) > len(LAT.findall(t))
        if isheb:
            if pend is not None: ph.append([pend[0], '', pend[1]])
            pend = [strip_fn(c), fn_ids(c)]
        else:
            if pend is None: pend = ['', []]
            ph.append([pend[0], re.sub(r'\s*—\s*$', '', strip_fn(c)), pend[1] + fn_ids(c)]); pend = None
    if pend is not None: ph.append([pend[0], '', pend[1]])

# refs from the earlier edition, matched by opening words, in order through each amud
old = {}
for f in Path(f'data/tos/{ED}').glob('*.json.gz'):
    o = json.loads(gzip.decompress(f.read_bytes())); old[o['a']] = o
idx = json.loads(Path('data/tos/index.json').read_text())
E = next(e for e in idx['editions'] if e['e'] == ED)
title = ('Ran on ' if E['k'] == 'ran' else 'Tosafot on ') + next(b['t'] for b in json.load(open('data/toc.json')) if b['p'] == E['p'] and b['k'] == 'bavli')
key3 = lambda s: [w.replace('ו', '').replace('י', '') for w in (letters(NIK.sub('', x).translate(FIN)) for x in html.unescape(re.sub(r'<[^>]+>', '', s)).split()) if w][:3]
stats = {'dibburim': 0, 'ref_matched': 0, 'placed': 0, 'marked': 0, 'notes': 0, 'linked': 0}
total = sum(len(v) for v in amudim.values())
if total < 0.8 * E['dhs']: sys.exit(f'only {total} dibburim found (the earlier edition has {E["dhs"]}); nothing changed')
for f in Path(f'data/tos/{ED}').glob('*.json.gz'): f.unlink()
out_amudim = []
for a in sorted(amudim, key=lambda x: (int(x[:-1]), x[-1])):
    D = amudim[a]
    if not D: continue
    olds = old.get(a, {}).get('d', [])
    used, j = set(), 0
    try: gem = json.loads(gzip.decompress(Path(f"data/texts/{E['p']}/{a}.json.gz").read_bytes()))['s']
    except FileNotFoundError: gem = None
    places = place([{'h': x['h']} for x in D], gem) if gem else [(None, None)] * len(D)
    notes = {}
    rows = []
    for n, (x, (line, w)) in enumerate(zip(D, places)):
        if x['gl'] and x['gl'][0] == a and gem and x['gl'][1] <= len(gem):   # the edition's own link to the Gemara line
            f = find_dh(words(gem[x['gl'][1] - 1][0]), dh_words(x['h']))
            if f or not w: line, w = x['gl'][1], (f[0] if f else None)   # else the dibbur hamaschil is on the line place() found
        ref = None
        k = key3(x['h'])
        for t, o in enumerate(olds):
            if t not in used and key3(o['h'])[:2] == k[:2]: ref = o['r']; used.add(t); break
        if not ref: ref = f'{title} {a}:{n + 1}'
        else: stats['ref_matched'] += 1
        stats['dibburim'] += 1; stats['placed'] += bool(line); stats['marked'] += bool(w)
        for f in x['fn'] + [i for s in x['s'] for p in s[2] for i in p[2]] + re.findall(r'data-n="(\d+)"', ''.join(s[1] for s in x['s'])):
            if f not in notes:
                notes[f] = FOOT.get(f, ''); stats['notes'] += 1; stats['linked'] += '<a ' in notes[f]
        allfn = x['fn'] + [i for s in x['s'] for p in s[2] for i in p[2]] + re.findall(r'data-n="(\d+)"', ''.join(s[1] for s in x['s']))
        mef = [f for f in dict.fromkeys(allfn) if re.match(r'<a class="s" data-r="[^"]+ on [^"]+"', notes.get(f, ''))]
        rows.append({'r': ref, 'h': x['h'], 'e': x['e'], 'l': line, 'w': w, 's': x['s'], 'm': mef})
    data = {'e': ED, 'k': E['k'], 'p': E['p'], 'a': a, 'html': 1, 'd': rows, 'notes': notes}
    Path(f'data/tos/{ED}/{a}.json.gz').write_bytes(gzip.compress(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
    out_amudim.append([a, len(rows)])
E['amudim'] = out_amudim; E['dhs'] = sum(c for _, c in out_amudim); E['src'] = Path(DOCX).name
Path('data/tos/index.json').write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':')))
print(json.dumps(stats), len(out_amudim), 'amudim')
