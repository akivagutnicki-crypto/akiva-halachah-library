#!/usr/bin/env python3
"""Akiva Publishing's bilingual Tosafos on Shas and Ran on Nedarim, for the app.

Usage: python3 tools/build_tosafos.py EDITION_DIR ZIP
  EDITION_DIR: one <slug>.json.gz per edition ({tractate, title, rows}) and editions.json
  ZIP: the 4-format edition ZIP; its Word files carry the Sefaria links of every footnote and meforesh note.
Writes data/tos/index.json and data/tos/<edition>/<amud>.json.gz:
  {e, k ('tos'|'ran'), p (Bavli pack), a (amud), d: [dibbur...], notes: {n: html}}
  dibbur: {r: Sefaria ref, h: Hebrew, e: English, l: Gemara line, w: [first, last] word of the dibbur hamaschil in that line
           (as the app counts words) or null, s: [[type, note, [[he, en, [note numbers]]...]]...], m: [note numbers]}
"""
import gzip, html, io, json, re, sys, unicodedata, urllib.parse, zipfile
from pathlib import Path

SRC, ZIP = Path(sys.argv[1]), sys.argv[2]
OUT = Path('data/tos')
NIK = re.compile(r'[\u0591-\u05C7]')
FIN = str.maketrans('ךםןףץ', 'כמנפצ')


def key(s):
    s = unicodedata.normalize('NFKD', html.unescape(s or '')).lower()
    return re.sub(r'[^0-9a-z\u05d0-\u05ea]+', '', NIK.sub('', s))


def ref_of(url):
    u = html.unescape(url)
    m = re.match(r'https?://(?:www\.)?sefaria\.org/([^?#]+)', u)
    if not m: return None
    path = urllib.parse.unquote(m.group(1)).replace('_', ' ')
    mm = re.match(r'^(.*?)\.(\d.*)$', path)
    if not mm: return path
    return mm.group(1) + ' ' + mm.group(2).replace('.', ':')


def docx_notes(data):
    """Every footnote of a Word file: normalized text -> HTML with its links as in-app source links."""
    d = zipfile.ZipFile(io.BytesIO(data))
    rels = dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"', d.read('word/_rels/footnotes.xml.rels').decode()))
    x = d.read('word/footnotes.xml').decode()
    out = {}
    for body in re.findall(r'<w:footnote [^>]*>(.*?)</w:footnote>', x, re.S):
        plain, h = '', ''
        for m in re.finditer(r'<w:hyperlink[^>]*r:id="([^"]+)"[^>]*>(.*?)</w:hyperlink>|<w:t[^>]*>([^<]*)</w:t>', body, re.S):
            if m.group(1):
                t = html.unescape(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', m.group(2))))
                r = ref_of(rels.get(m.group(1), ''))
                plain += t
                h += f'<a class="s" data-r="{html.escape(r)}" href="{html.escape(html.unescape(rels[m.group(1)]))}">{html.escape(t)}</a>' if r else html.escape(t)
            else:
                t = html.unescape(m.group(3)); plain += t; h += html.escape(t)
        k = key(plain)
        if k and (k not in out or '<a ' in h): out[k] = h.strip()
    return out


TANACH = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel',
  'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi', 'Psalms', 'Proverbs', 'Job',
  'Song of Songs', 'Ruth', 'Lamentations', 'Ecclesiastes', 'Esther', 'Daniel', 'Ezra', 'Nehemiah', 'I Chronicles', 'II Chronicles']
BAVLI = [b['t'] for b in json.load(open('data/toc.json')) if b['k'] == 'bavli']
_alt = '|'.join(re.escape(x) for x in sorted(BAVLI + TANACH, key=len, reverse=True))
RX = re.compile(r'(?<![\w>])((?:Mishnah |Jerusalem Talmud )?(?:' + _alt + r') (?:\d+[ab](?::\d+(?:[-–]\d+)?)?|\d+:\d+(?:[-–]\d+)?))(?![\w<])')
LEAD = re.compile(r'^([A-Z][^:<>]{2,80}? (?:\d+[ab]?)(?::\d+)*)(\s*\([^)<>]*\))?:(?=\s)')


def sef_url(ref):
    m = re.match(r'^(.*?) (\d.*)$', ref)
    path = (m.group(1).replace(' ', '_') + '.' + m.group(2).replace(':', '.')) if m else ref.replace(' ', '_')
    return 'https://www.sefaria.org/' + urllib.parse.quote(path, safe=',._-') + '?lang=bi&amp;with=all'


def autolink(h):
    """Link the refs written in a note: its leading meforesh ref ("Maharsha on Shabbat 2a:3: ..."), dafim, pesukim, Mishnayos."""
    def a(ref, text): return f'<a class="s" data-r="{html.escape(ref)}" href="{sef_url(ref)}">{text}</a>'
    m = LEAD.match(h)
    head = ''
    if m and not RX.fullmatch(m.group(1)):
        head = a(html.unescape(m.group(1)), m.group(1)) + (m.group(2) or '') + ':'
        h = h[m.end():]
    parts = re.split(r'(<[^>]+>)', h)
    out = ''
    for part in parts:
        out += part if part.startswith('<') else RX.sub(lambda x: a(html.unescape(x.group(1)), x.group(1)), part)
    return head + out


def words(he_html):
    t = html.unescape(re.sub(r'<[^>]+>', '', he_html))
    return [NIK.sub('', w).translate(FIN) for w in t.split()]


def letters(w): return re.sub(r'[^\u05d0-\u05ea]', '', w)


SKIP = {w.translate(FIN) for w in {'וכו', 'וכולי', 'וכולה', 'וגו', 'כו', 'מתני', 'מתניתין', 'גמ', 'גמרא', 'ה"ג', 'הג', 'בא"ד', 'באד'}}


def dh_words(dh):
    D = [letters(NIK.sub('', w).translate(FIN)) for w in html.unescape(dh).split()]
    return [w for w in D if w and w not in SKIP][:7]


def find_dh(line_words, D):
    """[first, last] word index of the dibbur hamaschil in a Gemara line and the number of words matched, or None."""
    if not D: return None
    K = [(i, letters(w)) for i, w in enumerate(line_words)]
    K = [(i, w) for i, w in K if w]          # skip marks such as "—" that are words to the app but have no letters
    L = [w for _, w in K]
    loose = lambda w: w.replace('ו', '').replace('י', '').replace('א', '')
    for n in range(len(D), 0, -1):
        if n == 1 and len(D) > 1 and len(D[0]) < 4: break
        for i in range(len(L) - n + 1):
            if all(loose(L[i + j]) == loose(D[j]) for j in range(n)):
                return [K[i][0], K[i + n - 1][0]], n
    return None


def place(rows, gem):
    """Each dibbur's Gemara line, by its dibbur hamaschil, in order through the amud."""
    W = [words(s[0]) for s in gem]
    out, prev = [], 1
    for r in rows:
        D = dh_words(r['h'])
        best = None
        for l in range(1, len(W) + 1):
            f = find_dh(W[l - 1], D)
            if not f: continue
            (w, n) = f
            score = n * 10 - (0 if l >= prev else 25) - abs(l - prev) * 0.05
            if not best or score > best[0]: best = (score, l, w, n)
        if best and (best[3] >= 2 or len(D) == 1):
            out.append((best[1], best[2])); prev = best[1]
        else:
            out.append((prev if gem else None, None))
    return out


def main():
    meta = json.loads((SRC / 'editions.json').read_text())
    z = zipfile.ZipFile(ZIP)
    docs = {Path(n).name: n for n in z.namelist() if n.endswith('.docx')}
    toc = {b['t']: b for b in json.load(open('data/toc.json')) if b['k'] == 'bavli'}
    index = []
    stats = {'notes': 0, 'linked': 0, 'dibburim': 0, 'placed': 0, 'marked': 0}
    for e in meta['editions']:
        b = toc[e['tractate']]
        ran = e['commentary'] == 'Ran'
        ed = ('ran-' if ran else 'tos-') + b['p']
        rows = json.loads(gzip.decompress((SRC / f"{e['slug']}.json.gz").read_bytes()))['rows']
        links = docx_notes(z.read(docs[e['docx']]))
        by_amud = {}
        for r in rows: by_amud.setdefault(r['a'], []).append(r)
        (OUT / ed).mkdir(parents=True, exist_ok=True)
        amudim = {}
        for a, rs in by_amud.items():
            notes, n = {}, 0
            def note(t):
                nonlocal n
                t = t if isinstance(t, str) else f"{t.get('ref', '')}: {t.get('text', '')}"
                n += 1; stats['notes'] += 1
                h = links.get(key(t))
                if h and '<a ' in h: stats['linked'] += 1
                notes[str(n)] = h if (h and '<a ' in h) else autolink(h or html.escape(t))
                if '<a ' in notes[str(n)] and not (h and '<a ' in h): stats['auto'] = stats.get('auto', 0) + 1
                return n
            gem = None
            try: gem = json.loads(gzip.decompress(Path(f"data/texts/{b['p']}/{a}.json.gz").read_bytes()))['s']
            except FileNotFoundError: pass
            D = []
            places = place(rs, gem) if gem else [(None, None)] * len(rs)
            for r, (line, w) in zip(rs, places):
                stats['dibburim'] += 1; stats['placed'] += bool(line); stats['marked'] += bool(w)
                S = [[s.get('type', ''), s.get('note', ''), [[p.get('he', ''), p.get('en', ''), [note(f) for f in p.get('footnotes') or []]] for p in s.get('phrases') or []]] for s in r.get('s') or []]
                D.append({'r': r['r'], 'h': r['h'], 'e': r.get('e', ''), 'l': line, 'w': w, 's': S, 'm': [note(x) for x in r.get('m') or []]})
            amudim[a] = len(D)
            data = {'e': ed, 'k': 'ran' if ran else 'tos', 'p': b['p'], 'a': a, 'd': D, 'notes': notes}
            (OUT / ed / f'{a}.json.gz').write_bytes(gzip.compress(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
        index.append({'e': ed, 'k': 'ran' if ran else 'tos', 'p': b['p'], 'n': b['n'], 'he': b['he'], 'g': b['g'], 'dhs': len(rows),
                      'amudim': [[a, amudim[a]] for a in sorted(amudim, key=lambda x: (int(x[:-1]), x[-1]))]})
        print(ed, len(rows), 'dibburim', flush=True)
    order = [b['p'] for b in json.load(open('data/toc.json')) if b['k'] == 'bavli']
    index.sort(key=lambda x: (order.index(x['p']), x['k'] == 'ran'))
    (OUT / 'index.json').write_text(json.dumps({'version': meta.get('version', ''), 'editions': index}, ensure_ascii=False, separators=(',', ':')))
    print(json.dumps(stats))


main()
