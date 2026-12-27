#!/usr/bin/env python3
"""Add (or replace) a masechta in the Elucidated Talmud Bavli section from Akiva Publishing's Word edition.

Usage (from the repository's root):  python3 tools/build_elucidated_docx.py MASECHTA_PACK DOCX [--dry]
    e.g. python3 tools/build_elucidated_docx.py kiddushin Talmud_Bavli_Kiddushin_COMPLETE_2a_82b_Elucidated_Interlinear_KDP.docx

The Word file: a title page and contents tables, a banner per perek, then per amud: a heading ("Daf 2a — דַּף ..."), "Daf 2a
Background & Overview", and for every line of the Gemara (Sefaria's lines, the app's own) a heading "[2a:1] MISHNAH: title",
"Concept Background", "Shakla v'Tarya (...)", the text phrase by phrase (a Hebrew run ending in a dash, then a bold English
run, its [Rashi] / [Tosafos] links, and one footnote at the end), "Elucidation & Meforshim Flow" and a line of links
("Rashi: ... | Tosafos: ... | Halachah: ..."); each amud closes with its Bottom-Line Maskana and (if it has one) its Halachah l'Ma'aseh.
A second layout (Kerisos): the amud's heading is a band "MESECHTA KERISOS — DAF 2a (דַּף ...) | Perek 1 — ..." with its links under it, a
heading of a line is "[2a:1] title" ("[2a:1] MISHNAH · title" in a Mishnah) with no link, two spaces stand between the phrases, the links
have a fourth kind, "Sources", and the Maskana and each Halachah l'Ma'aseh are one shaded paragraph each: banded() reads it.
Chullin has that layout with variants: a line without its Concept Background, a Maskana of points alone, a Halachah l'Ma'aseh with no place
beside its title, a mnemonic with no Hebrew, marks given by line and dibbur (1:2, 1.2, 1_2) or as Sefaria's refs, marks with no label under
them (unlabelled()), "[Rashi]" typed at its word inside a phrase (the page puts the phrase's mark there), words set off with asterisks.
The newer Kiddushin and Chullin have the first and second layouts with a "SHAKLA V'TARYA ROADMAP" under each amud's background.
Niddah, a third layout: the same bands, but each amud has a "SHAKLA V'TARYA ROADMAP" (kept as rm) in place of a Shakla v'Tarya and an elucidation
at each line, a line may have its own maskana and a row of halachah links ("Halachah l'Ma'aseh: ..."), notes stand after any phrase, and the amud
closes with a recap line by line and an index of its halachah links: roadmap() reads it. Its marks are the numbers of the app's own dibburim.
Zevachim (the newer file) has Niddah's layout with variants, read by roadmap() too: the links stand in a row under each line, the maskana and
each Halachah l'Ma'aseh ("HALACHAH L'MA'ASEH (EIN MISHPAT) — title", sources, text) close the amud, and the [Rashi] / [Tosafos] links open only
the amud, under labels in Latin letters without vowels: numbered() gives each mark its line's own dibbur, in order.
Berachos has Zevachim's layout with variants, read by roadmap() too: no word tells a line of Mishnah from the Gemara (kinds()), no links stand under
a line, each amud closes with its maskana and one digest of halachah whose links open the works alone (digest() gives each its siman), and the
[Rashi] / [Tosafos] links, right or a line off in their numbers, mostly stand at another phrase than their comment's: at_words() sets each at its words. Shabbos, Eruvin and Pesachim have the same layout; in the last
perek of Pesachim the marks are the Rashbam's, and the digests of Korban Pesach name the Rambam, by which heatid() finds the siman of the Aruch HaShulchan HeAtid. Sukkah too; its lines are
headed "Segment 1" alone, so they have no title. Beitzah, Rosh Hashanah and Taanis too, with titles.
Megillah, a fourth layout: the first one's parts at every line, with a Sefaria link in each line's heading, bare headings in capitals over the amud's background,
roadmap, maskana and halachah, and rows of links by number alone; most marks stand at the end of their line: inline() reads it, at_words() sets each mark at its words.
Moed Katan, Chagigah, Yevamos and (once as_yevamos() has turned their parts into its) Kesubos, Nedarim, Nazir, Sotah and Gittin are set out like it, with "[MISHNAH]  2a:1 — Title" over a line and, under it, a row of words with no links: what Rashi and Tosafos say on the line (boxes of their own after
the elucidation) and its places in the poskim, which places() opens in the library.
Anything that does not fit its layout stops the build, so no line of a file can be dropped unnoticed.

Writes data/etb/index.json and data/etb/<pack>/<amud>.json.gz:
  {p, a, pk: [en, he] (a perek banner above this amud) , he, x: [[text, url]...] (the heading's outside links), bg: [label, html],
   d: [segment...], mk: [heading, [label, html], [bullet html...]], hl: [heading, [[title, sources, html, [link...]]...]],
   end: [he, en], notes: {n: html}}
  segment: {k: 'MISHNAH'|'GEMARA', t: title, b: [[label, html] | 0 ...] in the file's order (0: the text itself),
            ph: [[he ("" if the file has none), en ("**" around the bold words, if it has them), [[kind, amud, dibbur (or the Sefaria ref of one that the app lacks), label]...] (, [n, the notes that stand after this phrase]...)]...], fn: n, m: [[label, [link...]]...]}
  link: [text, target]; target "#/..." a place in the app, "r:<Sefaria ref>|<url>" a source, a web address, "" (no such text) or 0 (words that name no place)

Corrections of the text that Akiva approved are in tools/etb_corrections.json; the exact lines of sources given by their daf, in tools/etb_lines.json.
Links are kept as the file gives them, except where they would not open:
  - a [Rashi] / [Tosafos] link whose dibbur is not on its Gemara line is moved to the dibbur its own label names on that line
    (some amudim number the links by line instead of by amud);
  - a link to a siman the library does not hold opens Sefaria's text of it; one that neither holds keeps its words, unlinked;
  - in the notes, a link to a whole daf goes to its line where the note shows it (the segment's own amud, or a line or a pasuk
    it names), as tools/narrow_links.py does for Rashi.
"""
import collections, difflib, functools, gzip, html, json, re, sys, zipfile
from pathlib import Path

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
PACK, DOCX = ARGS[0], ARGS[1]
DRY = '--dry' in sys.argv
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import narrow_links as NL
for _a, _p in {'Bechorot': 'bekhorot', 'Bechoros': 'bekhorot', 'Arakin': 'arakhin', 'Kesubot': 'ketubot', 'Kerisos': 'keritot', 'Kerisus': 'keritot', "Me'ilah": 'meilah', 'Meilah': 'meilah'}.items(): NL.PACK.setdefault(_a, _p)
TOC = json.loads((ROOT / 'data/toc.json').read_text())
YER = PACK.startswith('jerusalem-talmud-')   # Shekalim: the Yerushalmi, set out by the dafim on which it is printed with the Bavli; its lines are Sefaria's perek:halachah:segment
BOOK = next(b for b in TOC if b['p'] == PACK and b['k'] in ('bavli', 'yerushalmi'))
TITLE = {b['p']: b['t'] for b in TOC if b['k'] == 'bavli'}
CAT = json.loads((ROOT / 'data/catalog.json').read_text())
TOSED = {e['e']: e for e in json.loads((ROOT / 'data/tos/index.json').read_text())['editions']}
APP = re.compile(r'https://akivagutnicki-crypto\.github\.io/akiva-halachah-library/(#/.*)$')
NIK = re.compile('[\u0591-\u05c7]')
HEB, LAT = re.compile('[א-ת]'), re.compile('[A-Za-z]')
E = lambda s: html.escape(s, quote=False)
stats, log = collections.Counter(), []
EM = lambda s: re.sub(r'\*([^\s*][^*]*?)\*', r'<em>\1</em>', re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', E(s)))   # words that the file sets off with asterisks


def readgz(f): return json.loads(gzip.decompress(Path(f).read_bytes()))


# ---------- the Word file: paragraphs as lists of runs ----------
z = zipfile.ZipFile(DOCX)
xml = lambda part: re.sub(r'(<[^<>]*?) +/>', r'\1/>', z.read(part).decode())   # some files are saved with a space before the "/>"


def rels(part):
    out = {}
    if part not in z.namelist(): return out   # notes without a link
    for m in re.findall(r'<Relationship [^>]*>', xml(part)):
        out[re.search(r'\bId="([^"]+)"', m).group(1)] = html.unescape(re.search(r'\bTarget="([^"]+)"', m).group(1))
    return out


def runs(par, rl):
    """[(text, style, url, footnote)]: style 'b', 'i', 'bi' or ''; a line break is '\\n'"""
    out, url = [], None
    for m in re.finditer(r'<w:hyperlink([^>]*)>|(</w:hyperlink>)|<w:r[ >](.*?)</w:r>', par, re.S):
        if m.group(2): url = None; continue
        if m.group(3) is None:
            i = re.search(r'r:id="([^"]+)"', m.group(1)); url = own(rl.get(i.group(1), '')) if i else ''; continue
        g = m.group(3); pr = re.search(r'<w:rPr>(.*?)</w:rPr>', g, re.S); pr = pr.group(1) if pr else ''
        st = ('b' if re.search(r'<w:b(?: w:val="(?:1|true)")?/>', pr) else '') + ('i' if re.search(r'<w:i(?: w:val="(?:1|true)")?/>', pr) else '')
        t = ''
        for q in re.finditer(r'<w:t(?: [^>]*)?>([^<]*)</w:t>|<w:footnoteReference [^>]*w:id="(\d+)"|<w:br/>|<w:tab/>', g):
            if q.group(1) is not None: t += html.unescape(q.group(1))
            elif q.group(2): out.append(('', st, None, q.group(2)))
            else: t += '\n' if 'br' in q.group(0) else ' '
        if t: out.append((t, st, url, None))
    return out


KINDS = ['rashi', 'tosafos', 'rosh', 'rashbam', 'ran']; MARK = {k: 6 if k == 'ran' else i for i, k in enumerate(KINDS)}   # a mark's kind is its number here (4 and 5 are Shekalim's); "ran": on Nedarim, beside the Mefaresh (the "Rashi" of that masechta) and Tosafos; "rosh": Peirush HaRosh, printed beside the Mefaresh on Tamid; "rashbam": on the last perek of Pesachim
EDS = {'rashi': 'rashi', 'tosafos': 'tos', 'rosh': 'rosh', 'rashbam': 'rashbam', 'ran': 'ran'}   # the app's edition of each: rashi-tamid is the Mefaresh there
SECT = {'rashi': 'rashi', 'tosafos': 'tosafos', 'rosh': 'rashi', 'rashbam': 'rashi', 'ran': 'tosafos'}   # and the part of the app that it stands in
dib_url = lambda kind, a, n: f'#/{SECT[kind]}/{EDS[kind]}-{PACK}/{a}/{n}'


def dib_of(url):
    """(kind, amud, number) of an app link to a dibbur, or None"""
    m = re.search(r'#/(?:rashi|tosafos|ran)/(rashi|tos|rosh|rashbam|ran)-[\w-]+/(\d+[ab])/(\d+)$', url)
    return m and (next(k for k, e in EDS.items() if e == m.group(1)), m.group(2), int(m.group(3)))


_mr = ROOT / 'tools/etb_more_rashi.json'
MORE = json.loads(_mr.read_text()).get(PACK, {})   # Sotah: the Rashis of five amudim that the app's edition ends early on (11b, 21b, 31b, 41b, 49b), by Sefaria's refs: [ref, opening words, line]; a mark of one opens Sefaria's text of it
ref_name = lambda kind: f"{'Rashi' if kind == 'rashi' else 'Tosafot'} on {BOOK['t']}"


@functools.lru_cache(None)
def dibburim(kind, amud):
    f = ROOT / f"data/tos/{EDS[kind]}-{PACK}/{amud}.json.gz"
    D = readgz(f)['d'] if f.exists() else []
    M = MORE.get(amud, []) if kind == 'rashi' else []
    if any(not d['r'].endswith(' ' + x[0]) for d, x in zip(D, M)): sys.exit(f'{amud}: tools/etb_more_rashi.json does not go on from the app’s Rashi')
    return D + [{'r': f'{ref_name(kind)} {r}', 'h': h, 'e': '', 'l': l} for r, h, l in M[len(D):]]


NONE = {f'112b/{x}' for x in ('2:1', '2:2', '2:3', '2:4', '3:1', '4:1')} if PACK == 'ketubot' else set()   # the last six Rashis of Kesubos: the app's edition (and Sefaria's) lacks them
RUN = {'8b': {6: 0, 7: 6}, '15a': {3: 0, 4: 3, 5: 4, 6: 5}, '48a': {3: 0}, '62a': {6: 0}} if PACK == 'gittin' else {}   # Gittin: the file counts the Tosafos by Sefaria's refs, where four more stand: "Perek 2", "Perek 5", "Perek 6", each a comment there, and one Tosafos that stands twice (8b) -> the app's number, 0: its mark is left out
SAME = {('tosafos', 'meilah', '16b:6:1'): 5, ('tosafos', 'chullin', '113a:13:1'): 5, ('tosafos', 'chullin', '121b:2:2'): 2}   # a dibbur that the app's edition has under the ref of another line: its number


_mk = ROOT / 'tools/etb_tamid_marks.json'
MARKS = json.loads(_mk.read_text()) if PACK == 'tamid' and not any('sefaria.org/Mefaresh_on' in u for u in rels('word/_rels/document.xml.rels').values()) else None
seen = collections.Counter()


def own(url):
    """An app link as this app writes it: the masechta's name (bechoros), and a dibbur given by its line (1:2 or 47a-1-2) as its number on the amud."""
    m = url and re.search(r'(?:sefaria\.org/(Mefaresh|Commentary_of_the_Rosh)_on_Tamid\.|#/(?:rashi|rosh|tosafos|mefaresh)/(mefaresh|rosh)-tamid/)(\d+[ab])[./]([\d.]+)$', url)
    if m:   # Tamid: the Mefaresh and the Rosh, given as Sefaria's refs or as the app's
        kind, a, q = 'rosh' if 'osh' in (m.group(1) or m.group(2)) else 'rashi', m.group(3), m.group(4).split('.'); D = dibburim(kind, a)
        if MARKS and '#/mefaresh/' in url:   # the newer file (v2.2) wrote Sefaria's "26a.1.2" as "26a/1", the line alone: which comment of the line each link means, in the file's order, from the file before it
            g, n = MARKS[a][seen[a]]; seen[a] += 1
            if [str(g)] != q: sys.exit(f'{url}: not the link that tools/etb_tamid_marks.json has here')
            q = [str(n)]
        if kind == 'rosh': n = int(q[0]) if q[1:] in ([], ['1']) else 0   # Sefaria counts the Rosh through the amud
        elif m.group(1) and len(q) == 2: n = next((i for i, d in enumerate(D, 1) if d['r'].endswith(f' {a}:{q[0]}:{q[1]}')), 0)
        else: n = int(q[0]) if len(q) == 1 else 0
        if not 1 <= n <= len(D): sys.exit(f'no such dibbur: {url}')
        stats[f'{kind} link of Tamid, read as its dibbur'] += 1; return dib_url(kind, a, n)
    m = url and BOOK['t'] == 'Chullin' and re.search(r'sefaria\.org/(Rashi|Tosafot)_on_Chullin[._](\d+[ab])[.:](\d+)[.:](\d+)$', url)
    if m:   # Chullin: some amudim give the Rashi and Tosafos as Sefaria's refs
        kind, a, q = 'rashi' if m.group(1) == 'Rashi' else 'tosafos', m.group(2), f'{m.group(2)}:{m.group(3)}:{m.group(4)}'
        n = next((i for i, d in enumerate(dibburim(kind, a), 1) if d['r'].endswith(' ' + q)), 0) or SAME.get((kind, PACK, q), 0)
        if n: stats['Sefaria ref of a dibbur, read as the app’s'] += 1; return dib_url(kind, a, n)
        stats['Sefaria ref of a dibbur that the app lacks'] += 1; log.append(('not in the app', url)); return url
    m = url and re.search(r'#/(t|rashi|tosafos)/(rashi-|rashbam-|tos-|tosaf[ots]+-)?([\w-]+?)/(\d+[ab])(?:/(.+))?$', url)
    if not m: return url
    k, pre, p, a, n = m.groups(); pre = 'tos-' if (pre or '').startswith('tosaf') else pre; p = NL.PACK.get(p.title(), p); q = n or ''
    if k == 'rashi' and f'{a}/{q}' in NONE: stats['a Rashi that no edition here has: its mark left out'] += 1; log.append(('no such Rashi', url)); return None
    if k == 'tosafos' and q.isdigit() and int(q) in RUN.get(a, {}):
        q = str(RUN[a][int(q)]); stats['a Tosafos counted by Sefaria’s refs: the app’s number'] += 1
        if q == '0': return None
    if k != 't' and re.search('[:._-]', q):
        q = re.sub('[._-]', ':', q); q = q if q.startswith(a) else f'{a}:{q}'
        q = str(next((i for i, d in enumerate(dibburim(k, a), 1) if d['r'].endswith(' ' + q)), 0) or SAME.get((k, p, q)) or sys.exit(f'no such dibbur: {url}')); stats['link by line and dibbur, read as its number'] += 1
    return url[:m.start()] + f"#/{k}/{pre or ''}{p}/{a}" + (f'/{q}' if q else '')


text = lambda rs: ''.join(r[0] for r in rs)
DRELS, FRELS = rels('word/_rels/document.xml.rels'), rels('word/_rels/footnotes.xml.rels')
_doc = xml('word/document.xml')
PARS = [runs(p, DRELS) for p in re.findall(r'<w:p[ >].*?</w:p>', _doc, re.S)]
if PACK == 'pesachim': PARS = [[(r[0], r[1], r[2].replace('#/rashi/rashi-', '#/rashi/rashbam-'), r[3]) if r[0].strip() == '[Rashbam]' else r for r in rs] for rs in PARS]   # the last perek: its marks say Rashbam and count his comments, but their links name the Rashi
FOOT = {i: [runs(p, FRELS) for p in re.findall(r'<w:p[ >].*?</w:p>', b, re.S)]
        for i, b in re.findall(r'<w:footnote [^>]*w:id="(\d+)"[^>]*>(.*?)</w:footnote>', xml('word/footnotes.xml'), re.S)}
if PACK in ('bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'):   # both kinds of apostrophe and quotation mark stand in these files: one kind on the page, as in the other masechtos
    straight = lambda rs: [(r[0].translate({0x2018: "'", 0x2019: "'", 0x201c: '"', 0x201d: '"'}), *r[1:]) for r in rs]
    PARS = [straight(rs) for rs in PARS]; FOOT = {i: [straight(rs) for rs in b] for i, b in FOOT.items()}
if PACK in ('bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'):   # its places in the poskim are links to Sefaria among the words of the row and of the digest: words here, which open their places in the library as in the others, and the simanim of a digest are its buttons
    LINKED = {}; _lab = re.compile(r'(Rashi|Rashbam|Rashi / Rashbam|Rivan|Rashi / Rivan|Rabbeinu Gershom|Tosafos|Halachah|Sources' + ('|Gemara|Context' if PACK == 'horayot' else '') + r'): ?'); _shut = re.compile(r"https://www\.sefaria\.org/(Shulchan_Arukh|Arukh_HaShulchan),_(Orach_Chayim|Yoreh_De'ah|Even_HaEzer|Choshen_Mishpat)\.(\d+)(?:\.(\d+))?$")
    def worded(rs):
        k = rs[0][0].strip() if rs else ''
        if re.match(r'Halachic Sources \(Daf', k):
            lead = re.match(r'(Halachic Sources \(Daf \d+[ab]\):) ?', rs[0][0]); w = ''.join([rs[0][0][lead.end():]] + [r[0] for r in rs[1:]]); btn = {}
            if any(r[3] for r in rs): sys.exit('a note in a digest')
            for r in rs:
                m = r[2] and _shut.match(r[2])
                if m: b, sec, si, f = m.groups(); q = {'O': 'Orach Chaim', 'Y': "Yoreh De'ah", 'E': 'Even HaEzer', 'C': 'Choshen Mishpat'}[sec[0]]; btn.setdefault((b, sec, si), (f"[{'AHS ' if b[0] == 'A' else ''}{q} {si}{':' + f if f else ''}]", '', f"https://akivagutnicki-crypto.github.io/akiva-halachah-library/#/read/{dict(O='oc', Y='yd', E='eh', C='cm')[sec[0]]}/{'ah' if b[0] == 'A' else 'sa'}/{si}" + (f'/s{f}' if f else ''), None))
            return [(lead[1] + ' ', 'b', None, None), (w, '', None, None)] + [x for x in btn.values()]
        if _lab.match(k + ' ') and (PACK in ('sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot') or not k.startswith(('Tosafos', 'Halachah'))):   # Sanhedrin: a row may open with its Tosafos or its Halachah
            out = []
            for r in rs:
                if r[3]: sys.exit('a note in a row')
                m = r[1] == 'b' and _lab.match(r[0]); w = r[0][m.end():] if m else r[0]
                if m: out += [(m[1] + ': ', 'b', None, None), ('', '', None, None)]
                out[-1] = (out[-1][0] + w, *out[-1][1:])
            return out
        return rs
    for rs in PARS:
        for r in rs:
            m = r[2] and re.match(r"(?:Rambam, )?Hilchos (\D+?),? \d", r[0].strip()); u = m and re.match(r'https://www\.sefaria\.org/Mishneh_Torah,_(.+?)\.\d', r[2])
            if u: LINKED.setdefault(m[1], collections.Counter())[u[1].replace('_', ' ')] += 1
    PARS = [worded(rs) for rs in PARS]


# ---------- links ----------
def ref_of(url):
    import urllib.parse
    m = re.match(r'https?://(?:www\.)?sefaria\.org/([^?#]+)', url)
    if not m: return None
    p = re.sub(r'_(\d+[ab]?)(?=\.\d|$)', r'.\1', urllib.parse.unquote(m.group(1))); mm = re.match(r'^(.*?)\.(\d.*)$', p)
    if not mm: return p.replace('_', ' ')
    if mm.group(1) == 'Mishneh_Torah,_Sotah': return 'Mishneh Torah, Woman Suspected of Infidelity ' + mm.group(2).replace('.', ':')
    pk = NL.PACK.get(mm.group(1))   # Kesubos, Menachos ... as the app and Sefaria name them
    return (TITLE[pk] if pk else mm.group(1).replace('_', ' ')) + ' ' + mm.group(2).replace('_', ' ').replace('.', ':')


SEC_AH = {'oc': 'Orach Chaim', 'yd': "Yoreh De'ah", 'eh': 'Even HaEzer', 'cm': 'Choshen Mishpat'}
SEC_HR = {'oc': 'Orach Chayim', 'yd': 'Yoreh Deah'}
NOWHERE = {('ah', 'yd'): set(range(123, 183)), ('harav', 'oc'): {*range(132, 155), 157, 170, 225, 229, 417, 422}}   # simanim that these works do not have (not on Sefaria either)


@functools.lru_cache(None)
def anchors(w, sec, n):
    f = ROOT / f'data/pages/{w}-{sec}-{n}.json.gz'
    return set(re.findall(r'data-a="([^"]+)"', ''.join(readgz(f)['blocks']))) if f.exists() else set()


def target(url, txt=''):
    url = url.replace('Mishneh_Torah,_Entrance_into_the_Sanctuary', 'Mishneh_Torah,_Admission_into_the_Sanctuary').replace('Mishneh_Torah,_Offerings_Rendered_Unfit', 'Mishneh_Torah,_Sacrifices_Rendered_Unfit')   # as Sefaria names them
    m = APP.match(url)
    if not m:
        r = ref_of(url)
        return f'r:{r}|{url}' if r else url
    h = m.group(1); p = h.split('/')[1:]
    if p[0] != 'read': return h
    sec, w, n, a = p[1], p[2], p[3], p[4] if len(p) > 4 else ''
    x = CAT['sections'].get(sec, {}).get('simanim', {}).get(n)
    if x and w in x['w']:
        if a and w != 'bh' and a not in anchors(w, sec, n): stats['se’if not in its siman: opens the siman'] += 1; log.append(('seif', h, txt)); return f'#/read/{sec}/{w}/{n}'
        return h
    base = {'ah': 'Arukh HaShulchan, ' + SEC_AH.get(sec, ''), 'harav': 'Shulchan Arukh HaRav, ' + SEC_HR.get(sec, ''), 'tur': 'Tur, ' + SEC_AH.get(sec, ''),
            'kh': 'Kaf HaChayim on Shulchan Arukh, ' + {'oc': 'Orach Chayim', 'yd': "Yoreh De'ah"}.get(sec, '')}.get(w)
    if not base or not n.isdigit() or int(n) in NOWHERE.get((w, sec), ()): stats['link to a siman that does not exist: words kept'] += 1; log.append(('nowhere', h, txt)); return ''
    r = f'{base} {n}' + (':' + a[1:] if a[:1] == ('o' if w == 'kh' else 's') else '')
    stats['siman not in the library: opens Sefaria'] += 1; log.append(('sefaria', h, txt))
    return f"r:{r}|https://www.sefaria.org/{base.replace(' ', '_')}.{n}" + ('.' + a[1:] if a[:1] == ('o' if w == 'kh' else 's') else '')


def a_html(txt, t):
    if not t: return E(txt)
    if t.startswith('r:'):
        r, u = t[2:].split('|', 1)
        return f'<a class="s" data-r="{html.escape(r)}" href="{html.escape(u)}">{E(txt)}</a>'
    if t.startswith('#'): return f'<a class="s-in" href="{html.escape(t)}">{E(txt)}</a>'
    return f'<a class="s-out" href="{html.escape(t)}" target="_blank" rel="noopener">{E(txt)}</a>'


# ---------- the [Rashi] / [Tosafos] links: each to the dibbur its label names on its Gemara line ----------
_H = dict(zip('בגדזחטכךלמםנןספףצץקרשת', 'bgdzhtkklmmnnsppzzkrst'))
hskel = lambda h: ''.join(_H.get(c, '') for c in NIK.sub('', h)).replace('b', '')


def tskel(t):
    t = t.lower()
    for a, b in (('tz', 'z'), ('ts', 'z'), ('kh', 'k'), ('ch', 'h'), ('sh', 's'), ('th', 't'), ('ph', 'p')): t = t.replace(a, b)
    return ''.join({'f': 'p', 'v': '', 'b': '', 'c': 'k', 'q': 'k', 'j': 'g'}.get(c, c) for c in re.sub('[^a-z]', '', t) if c not in 'aeiouwy')


def fits(label, d):
    m = re.search(r' (\d+[ab]:\d+:\d+)\b', label)
    if m and d['r'].endswith(' ' + m.group(1)): return 1   # the label gives the dibbur's own ref
    m = re.search(r'\(([^()]*(?:\([^()]*\))?[^()]*)\)?\s*$', label)
    t = m.group(1) if m and not re.match(r'^\d+[ab]', m.group(1)) else re.sub(r'^\w+(?: on [A-Z]\w+)?(?: \d+[ab][:\d]*)?\s*[:—–-]?\s*', '', re.sub(r'\s*\(\d+[ab][:\d]*\)\s*$', '', label))
    t = t.rstrip(' .').strip(); r = lambda a, b: difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() if a and b else 0
    e, te = (re.sub('[^a-z]', '', s.lower()) for s in (d['e'], t))
    x, y = tskel(t), hskel(d['h'])
    return max(r(te, e[:len(te)]), r(x, y[:len(x) + 1]) if len(x) > 1 else 0)


def place(kind, amud, line, links):
    """The dibbur (its number on the amud) that each of a line's links means; links: [(amud, number, label)] in the file's order."""
    D = dibburim(kind, amud)
    on = [i + 1 for i, d in enumerate(D) if (OWN_LINE.get((kind, amud, i + 1), d['l']) if PACK == 'nedarim' else d['l']) == line] or [i + 1 for i, d in enumerate(D) if f' {amud}:{line}:' in d['r']]   # else by Sefaria's own line of it
    on += [n for (k, p, q), n in SAME.items() if (k, p) == (kind, PACK) and q.startswith(f'{amud}:{line}:')]
    given = [n if a == amud and n in on else 0 for a, n, _ in links]
    if PACK == 'tamid' and all(a == amud for a, _, _ in links): return [n for _, n, _ in links]   # its links are the dibburim's own refs
    if BANDED:   # a label of the form "Tosafos 88a:7 #2" is that line's second dibbur
        own_ref = [m and next((i for i, d in enumerate(D, 1) if d['r'].endswith(f' {m.group(1)}:{m.group(2)}')), 0) for m in (re.search(r' (\d+[ab]:\d+) #(\d+)$', l[2]) for l in links)]
        if links and all(own_ref): stats[f'{kind} link read by the line and number in its label'] += len(links); return own_ref
    if BANDED and all(given): return given   # that layout numbers the links by the amud: every number that stands on its line is right
    sc = lambda ns: sum(fits(l[2], D[n - 1]) for l, n in zip(links, ns) if n)
    cand = []
    if links and len(links) <= len(on) and all(l[0] == amud for l in links):   # each label to a dibbur of its own, in order
        best = {0: (0.0, [])}   # last dibbur used -> (score, numbers)
        for l in links:
            nx = {}
            for last, (v, ns) in best.items():
                for n in on:
                    if n > last and (n not in nx or v + fits(l[2], D[n - 1]) > nx[n][0]): nx[n] = (v + fits(l[2], D[n - 1]), ns + [n])
            best = nx
        if best: cand.append(max(best.values(), key=lambda x: x[0])[1])
    alone = []   # each label by itself: on the line, else (a line that the Tosafos of the app stands beside) anywhere on the amud
    for a, n, lab in links:
        o = max(on, key=lambda k: (fits(lab, D[k - 1]), -k), default=0)
        if o and fits(lab, D[o - 1]) >= .55: alone.append(o); continue
        every = max(range(1, len(D) + 1), key=lambda k: (fits(lab, D[k - 1]), -k), default=0)
        alone.append(every if every and fits(lab, D[every - 1]) >= .6 else n if 1 <= n <= len(D) else o)
    cand.append(alone)
    pick = cand[0] if len(cand) > 1 and sc(cand[0]) >= sc(alone) - .5 else alone
    if all(given) and sc(pick) < sc(given) + .25: return given
    out = []
    for (a, n, lab), k in zip(links, pick):
        if k != n:
            stats[f'{kind} link moved: ' + ('to its line' if n not in on else 'to the dibbur its label names')] += 1
            log.append(('dibbur', f'{amud}:{line}', kind, lab, n, k, D[k - 1]['h'] if k else '', D[k - 1]['l'] if k else None, round(fits(lab, D[k - 1]), 2) if k else 0))
        elif n not in on: log.append(('off its line', f'{amud}:{line}', kind, lab, n))
        out.append(k)
    return out


def unlabelled(amud, line, ph, q):
    """The marks of a line that no label under it names: [(url, the dibbur meant)...]. A number that stands on the line is right; where the
    amud's numbers run off their lines, the marks are the line's own dibburim in order, and a mark too many opens the nearest."""
    out = []
    if not BANDED: return out
    for kind in KINDS:
        D = dibburim(kind, amud); on = [i for i, d in enumerate(D, 1) if d['l'] == line] or [i for i, d in enumerate(D, 1) if f' {amud}:{line}:' in d['r']]
        ms = [(p[0], l[0], dib_of(l[0])) for p in ph for l in p[2] if (dib_of(l[0]) or ('',))[0] == kind]; free = [m for m in ms if not q.get(m[1])]
        if not free: continue
        if any(m[2][1] != amud for m in free): sys.exit(f'{amud}:{line}: a mark of another amud')
        taken = {n for m in ms for n in q.get(m[1], [])}; rest = [n for n in on if n not in taken]
        if all(m[2][2] in on for m in free): out += [(m[1], m[2][2]) for m in free]; stats[f'{kind} mark with no label, on its line'] += len(free); continue
        rest = rest or on or [max((i for i, d in enumerate(D, 1) if d['l'] <= line), default=1)]; how = 'the line’s own, in order' if len(rest) == len(free) else 'more marks than comments: the nearest'
        got = [rest[min(j, len(rest) - 1)] for j in range(len(free))]; out += [(m[1], n) for m, n in zip(free, got)]
        stats[f'{kind} mark with no label, moved: {how}'] += len(free)
        for m, n in zip(free, got): log.append(('unlabelled', f'{amud}:{line}', kind, m[2][2], n, D[n - 1]['h'], D[n - 1]['l'], m[0][:90], how))
    return out


# Rashis that the app's edition of the masechta ends without, by their number in the file: Sefaria's text of them is opened
BEYOND = {('rashi', 'arakhin', '34a'): dict(zip(range(4, 15), ('2:1', '2:2', '2:3', '3:1', '4:1', '5:1', '6:1', '7:1', '7:2', '8:1', '8:2')))}


def beyond(kind, amud, n):
    x = BEYOND.get((kind, PACK, amud), {}).get(n)
    return x and len(dibburim(kind, amud)) < n and f"{'Rashi' if kind == 'rashi' else 'Tosafot'} on {BOOK['t']} {amud}:{x}"


# ---------- notes ----------
def note_html(pars, amud, line):
    plain = ' '.join(text(p) for p in pars)

    def fix(url, txt):
        t = target(url, txt)
        m = re.match(r'#/t/([\w-]+)/(\d+[ab])(?:/(\d+))?$', t)
        if m: t = f"r:{TITLE[m.group(1)]} {m.group(2)}" + (f':{m.group(3)}' if m.group(3) else '') + f"|https://www.sefaria.org/{TITLE[m.group(1)].replace(' ', '_')}.{m.group(2)}" + (f'.{m.group(3)}' if m.group(3) else '')
        m = re.match(r'r:([^|]+?) (\d+[ab])\|([^?]+)(\?.*)?$', t)
        pk = m and next((p for p, x in TITLE.items() if x == m.group(1)), None)
        if not pk: return t
        stats['whole-daf links in the notes'] += 1
        a, segs, how, ln = m.group(2), NL.gemara(pk, m.group(2)), '', None
        names = '|'.join(re.escape(k.replace('_', ' ')) for k, p in NL.PACK.items() if p == pk)
        given = {int(x) for x in re.findall(rf'(?<!Rashi on )(?<!Tosafos on )(?<!Tosafot on )(?:{names}) {a}:(\d+)', plain)}
        if len(given) == 1 and segs and min(given) <= len(segs): ln, how = min(given), 'the note names the line'
        elif pk == PACK and a == amud: ln, how = line, 'the segment’s own line'
        elif segs and len(segs) == 1: ln, how = 1, 'the amud has one line'
        elif segs: ln, how = NL.by_verse(NL.context(html.escape(plain), a), segs), 'by its pasuk'
        if not ln: stats['  left at the daf'] += 1; return t
        stats['  narrowed: ' + how] += 1
        return f'r:{m.group(1)} {a}:{ln}|{m.group(3)}.{ln}{m.group(4) or ""}'
    return '<br>'.join(''.join(a_html(r[0], fix(r[2], r[0])) if r[2] else EM(r[0]) for r in p).strip() for p in pars if text(p).strip())


# ---------- reading the file ----------
def bad(i, why): sys.exit(f'paragraph {i}: {why}\n  {text(PARS[i])[:300]!r}')


def labelled(i, rs):
    """(label, html) of a box: its first bold run is the label; anything else must be plain or italic text."""
    if not rs[0][1].startswith('b') or any(r[2] or r[3] for r in rs): bad(i, 'not a labelled note')
    body = ''.join(EM(r[0]) if r[1] in ('', 'i') else bad(i, 'bold inside a note') for r in rs[1:])
    return [rs[0][0].strip().rstrip(':'), '<br>'.join(body.strip().split('\n'))]


def links_of(rs): return [[r[0].strip(), target(r[2], r[0].strip())] for r in rs if r[2]]


def phrases(i, rs):
    """[[he, en, [[url, label]]]], footnote. The runs must go: Hebrew with its dash, English, links; a dash; Hebrew ..."""
    ph, fn, part = [], None, ''
    if BANDED:   # the dash after the Hebrew is a run of its own here
        rs = [r for r in rs if r[2] or r[3] or r[0] != '  ']
        rs = [(r[0] + ' — ', *r[1:]) if k + 1 < len(rs) and rs[k + 1][0] == ' — ' and 'b' not in r[1] and not r[2] else r for k, r in enumerate(rs) if r[0] != ' — ']
    for t, st, url, f in rs:
        if ROADMAP and (f or not t.strip()):   # there a note can stand after any phrase
            if f: ph[-1][3:] = [(ph[-1][3:] or [[]])[0] + [f]]
            continue
        if f: fn = f; continue
        if fn: bad(i, 'text after the footnote')
        if url: ph[-1][2].append([url, t.strip().strip('[]') if YER else t.strip().strip('[]').capitalize()]); continue
        if 'b' not in st:
            if BANDED and t == '. — ': ph.append(['', None, []]); stats['line with no Hebrew in the file'] += 1; continue
            if BANDED and t.startswith('...') and LAT.search(t) and t.endswith(' — '): ph.append(['', None, []]); part = t; stats['line with no Hebrew in the file'] += 1; log.append(('English in place of Hebrew', i, t)); continue
            if not HEB.search(t) or not t.endswith(' — '): bad(i, f'not a Hebrew phrase: {t!r}')
            ph.append([t[:-3].strip(), None, []])
        elif t == ' — ': continue
        elif ph and ph[-1][1] is None: ph[-1][1], part = (part + t).strip(), ''
        elif BANDED and not ph and t.startswith('Mnemonic: '): ph.append(['', t.strip(), []]); stats['line with no Hebrew in the file'] += 1
        else: bad(i, f'English without Hebrew: {t!r}')
    if any(p[1] is None for p in ph): bad(i, 'Hebrew without English')
    if ROADMAP and ph[-1][3:]:   # the note at the end of the line is the line's own
        fn = ph[-1][3].pop()
        if not ph[-1][3]: ph[-1].pop()
    return ph, fn


ROW = re.compile(r'(Rashi|Mefaresh|Peirush HaRosh|Tosafos|Halachah|Sources): ')


def row(i, rs):
    """The links under a line: [[label, [[text, url]...]]...]"""
    out = []
    for tx, st, url, _ in rs:
        if url: out[-1][1].append([tx.strip(), url])
        elif ROW.fullmatch(tx) and st == 'b': out.append([tx[:-2], []])
        elif tx.strip(' ·|'): bad(i, f'among the links: {tx!r}')
    return out


def banded():
    """The second layout -> (the paragraphs before the first amud, the amudim)."""
    front, amudim, A, cur, pend, step = [], {}, None, None, None, 0
    HEAD = ['Concept Background', "Shakla v'Tarya", None, 'Elucidation & Meforshim']   # what each line has, in this order; None: its text
    done = lambda i: cur and step < 4 and bad(i, 'the line before it is not whole')
    for i, rs in enumerate(PARS):
        t = text(rs).strip()
        if not t: continue
        if t.startswith('פֶּרֶק ') and '\nPEREK ' in t:
            done(i); cur = None; he, en = t.split('\n'); m = re.fullmatch(r'PEREK (\d+) — (.*?)\s+\((Daf .*)\)', en) or bad(i, 'a perek banner')
            pend = [m.group(1), m.group(2), he, m.group(3)]; names = [text(r).strip() for r in front]   # "Perek 1", its name: the contents table
            nm = names[names.index('Perek ' + pend[0]) + 1]
            if nm.upper() != pend[1]: bad(i, 'the perek’s name in the contents table')
            pend = [f'Perek {pend[0]} — {nm}', he]; continue
        m = re.fullmatch(r"MESECHTA [\w']+ — DAF (\d+[ab])\s+\((דַּף .*?)\)\s+\|\s+(?:Perek|Chapter) \d+(?:–\d+)? ?[:—-] .*", t)
        if m:
            done(i); a = m.group(1)
            if a in amudim or any(r[2] or r[3] for r in rs): bad(i, 'an amud’s heading')
            A = amudim[a] = {'p': PACK, 'a': a, 'he': m.group(2).strip(), 'x': None, 'd': [], 'notes': {}}; cur = None
            if pend: A['pk'], pend = pend, None
            continue
        if A is None: front.append(rs); continue
        a = A['a']
        if A['x'] is None:
            if any(not r[2] and r[0].strip(' ·') for r in rs): bad(i, 'the links of the amud')
            ls = [[r[0].strip().strip('[]'), r[2]] for r in rs if r[2]]
            if [x for x in ls if APP.match(x[1]) and APP.match(x[1]).group(1) != f'#/t/{PACK}/{a}']: bad(i, 'a link to another amud')
            A['x'] = [[re.sub(rf' — Daf {a}$', '', x), u] for x, u in ls if not APP.match(u)]; continue
        if 'bg' not in A:
            A['bg'] = labelled(i, rs)
            if A['bg'][0] != f'DAF {a} BACKGROUND & OVERVIEW': bad(i, 'the background')
            A['bg'][0] = f'Daf {a} Background & Overview'; continue
        if t.startswith("SHAKLA V'TARYA ROADMAP — DAF ") and 'rm' not in A and not A['d']: A['rm'] = road_box(i, a, rs); continue
        m = re.match(r'\[(\d+[ab]):(\d+)\]\s+(?:(MISHNAH)\s+·\s+)?', t)
        if m and rs[0][1] == 'b':
            done(i)
            if m.group(1) != a or int(m.group(2)) != len(A['d']) + 1 or 'mk' in A or any(r[2] or r[3] for r in rs): bad(i, 'segment out of order')
            cur = {'k': m.group(3) or 'GEMARA', 't': t[m.end():], 'b': [], 'ph': [], 'fn': None, 'm': []}; A['d'].append(cur); step = 0
            if pend: cur['pk'], pend = pend, None   # a perek that begins in the middle of the amud
            continue
        if t.startswith(f'DAF {a} — BOTTOM-LINE MASKANA & QUICK SUMMARY\n'):
            done(i); cur = None; k = 2 if len(rs) > 1 and rs[1][0].strip() == 'Maskana:' else 1   # some amudim have the summary's points alone
            if 'mk' in A or [r[1] for r in rs[:k]] != ['b'] * k or any(r[1] or r[2] or r[3] for r in rs[k:]): bad(i, 'the maskana')
            b = [x.strip() for x in text(rs[k:]).strip().split('\n')]; j = next((j for j, x in enumerate(b) if x.startswith('•')), len(b))
            if not all(x.startswith('•') for x in b[j:]) or j > 0 and k == 1: bad(i, 'the maskana’s summary')
            A['mk'] = [f'Daf {a} — Bottom-Line Maskana & Quick Summary', ['Maskana', '<br>'.join(EM(x) for x in b[:j])] if k == 2 else 0, [EM(x[1:].strip()) for x in b[j:]]]; stats['maskana with no line of its own'] += k == 1; continue
        if t.startswith("HALACHAH L'MA'ASEH — "):
            if 'mk' not in A: bad(i, 'a halachah before the maskana')
            k = next((j for j, r in enumerate(rs) if r[0].strip() == 'Sources:'), len(rs)); b = rs[:k]
            if [r[1] for r in b] not in (['b', 'i', ''], ['b', '']) or any(r[2] or r[3] for r in b) or any(r[0].strip(' ·') and not r[2] for r in rs[k + 1:]): bad(i, 'the halachah')
            head, body, q = b[0][0].split(' — ', 1)[1].strip(), b[-1][0].strip(), ''
            if len(b) == 3: q = (re.fullmatch(r'\((.*)\)', b[1][0].strip()) or bad(i, 'the halachah’s place')).group(1)
            else:
                stats['halachah with no place beside its title'] += 1; m = re.match(r'[\w:.,;–& -]*\): ', body)
                if head.count('(') > head.count(')') and m: log.append(('halachah title joined', a, head, body[:60])); head, body = head + ':' + m.group(0)[:-2], body[m.end():]; stats['halachah title parted at a colon: joined'] += 1
            A.setdefault('hl', [f"Daf {a} — Halachah l'Ma'aseh", []])[1].append([EM(head), EM(q), '<br>'.join(EM(body).split('\n')), links_of(rs[k:])]); continue
        if t.startswith('הַדְרָן עֲלָךְ') and '\nHADRAN ALACH' in t and 'mk' in A: A['end'] = t.split('\n'); continue
        if cur is None or pend: bad(i, 'outside every part')
        if step == 4:
            if cur['m'] or not ROW.match(t): bad(i, 'after the line’s notes')
            cur['m'] = row(i, rs); continue
        if HEAD[step] is None: cur['ph'], cur['fn'] = phrases(i, rs); cur['b'].append(0)
        else:
            cur['b'].append(labelled(i, rs))
            if step == 0 and cur['b'][-1][0] == HEAD[1]: step = 1; stats['line with no Concept Background'] += 1; log.append(('no background', f"{a}:{len(A['d'])}"))
            if cur['b'][-1][0] != HEAD[step]: bad(i, f'expected {HEAD[step]}')
        step += 1
    done(len(PARS) - 1)
    return front, amudim


RM_LABS = ['Havah Amina', "Shakla v'Tarya & Kasha", 'Raya', 'Teirutz', 'Maskana']
RM_LABS_H = ['Opening', 'Question', 'Source', 'Discussion', 'Outcome']   # Horayos names the five steps in plain words
def road_box(i, a, rs):   # "SHAKLA V'TARYA ROADMAP — DAF 2a:" and its five steps
    labs = RM_LABS_H if PACK == 'horayot' else RM_LABS
    if PACK == 'menachot' and not any(r[0].strip(' \n:') in RM_LABS for r in rs[1:]):   # a few amudim of Menachos give the roadmap as a paragraph of prose
        return [f"Daf {a} — Shakla v'Tarya Roadmap", [['In brief', EM(''.join(r[0] for r in rs[1:]).strip())]]]
    if rs[0][0].strip(' \n:') != f"SHAKLA V'TARYA ROADMAP — DAF {a}" or [r[1] for r in rs] != ['b'] + ['b', ''] * 5 or [r[0].strip(' \n:') for r in rs[1::2]] != labs or any(r[2] or r[3] for r in rs): bad(i, 'the roadmap')
    return [f"Daf {a} — Shakla v'Tarya Roadmap", [[k, EM(re.sub(r'\s+\|$', '', r[0].strip()))] for k, r in zip(labs, rs[2::2])]]


RAMBAM = {'Korban Pesach': 'Paschal Offering', 'Pesulei HaMukdashin': 'Sacrifices Rendered Unfit', 'Bias HaMikdash': 'Admission into the Sanctuary', "Temidin u'Musafin": 'Daily Offerings and Additional Offerings',
          'Beis HaMikdash': 'The Chosen Temple', 'Beis HaBechirah': 'The Chosen Temple', 'Chagigah': 'Festival Offering', 'Shegagos': 'Offerings for Unintentional Transgressions', 'Meilah': 'Trespass',
          'Metamei Mishkav': 'Those Who Defile Bed or Seat', "Ma'aseh HaKorbanos": 'Sacrificial Procedure', 'Klei HaMikdash': 'Vessels of the Sanctuary and Those Who Serve Therein', 'Tumas Meis': 'Defilement by a Corpse',
          'Parah Adumah': 'Red Heifer', 'Mechusrei Kaparah': 'Offerings for Those with Incomplete Atonement', "Shemittah V'Yovel": 'Sabbatical Year and the Jubilee', 'Matnos Aniyim': 'Gifts to the Poor'}


@functools.lru_cache(None)
def discussed():
    """(hilchos of the Rambam, perek) -> {halachah: (section, siman of the Aruch HaShulchan HeAtid that discusses it)}"""
    out = {}
    for sec in ('kodashim', 'taharot', 'zeraim', 'shonot'):
        for f in sorted((ROOT / 'data/conn').glob(f'{sec}-*.json.gz'), key=lambda f: int(re.search(r'-(\d+)', f.name).group(1))):
            for x in readgz(f).get('mt') or []:
                m = re.fullmatch(r'Mishneh Torah, (.*) (\d+):(\d+)', x)
                if m: out.setdefault((m.group(1), int(m.group(2))), {}).setdefault(int(m.group(3)), (sec, int(re.search(r'-(\d+)', f.name).group(1))))
    return out


def heatid(t):
    """The siman of the Aruch HaShulchan HeAtid on the first halachah of the Rambam that a digest names: the one that discusses that very halachah, or else the nearest one of its perek"""
    refs, book = [], 'Korban Pesach'
    for m in re.finditer(r"(Mishnah Berurah|Shulchan Aruch|Orach Chaim|Yoreh De'?ah|Siman|Aruch HaShulchan)|(" + '|'.join(RAMBAM) + r")|(Rambam)|Hilchos (?!" + '|'.join(RAMBAM) + r")(\w+)|(?<![\d:])(\d+):(\d+)", t):
        if m.group(1) or m.group(4): book = None
        elif m.group(2): book = m.group(2)
        elif m.group(3):
            if not re.search(r'Hilchos [^()]*\($', t[:m.start()]): book = 'Korban Pesach'   # "Hilchos Shegagos (Rambam 2:10" is of the Hilchos it names
        elif book: refs.append((RAMBAM[book], int(m.group(5)), int(m.group(6))))
    D = discussed()
    for b, p, h in refs:
        if h in D.get((b, p), {}): return D[b, p][h]
    for b, p, h in refs:
        if (b, p) in D: return D[b, p][min(D[b, p], key=lambda x: abs(x - h))]


def elsewhere(t):
    """The numbers of a digest that stand under another book than Orach Chaim ("YD 98:2; 109:1") or count something else ("18 hours"), and nowhere under Orach Chaim"""
    on, here, there = None, set(), set()
    for m in re.finditer(r"(Orach Chaim|\bOC\b|Mishnah Berurah)|(Yoreh De'?ah|\bYD\b|Choshen Mishpat|\bCM\b|Even HaEzer|\bEH\b|Kodashim)|(Hilchos|Rambam|Shulchan Aruch)|(?<![\d:–-])(\d{1,3})\b(?! (mil|hours)\b)|\b(\d{1,3}) (?:mil|hours)\b", t):
        if m.group(6): there.add(int(m.group(6)))
        elif m.group(4): (there if on == 'other' else here).add(int(m.group(4)))
        else: on = 'oc' if m.group(1) else 'other' if m.group(2) else None
    return there - here


def digest(i, t, ls):
    """Berachos: the links of an amud's digest of halachah open the library's works and no siman: each is given the first siman of Orach Chaim in the digest that its work has."""
    t = re.sub(r'(\d:\d+(?:[-–]\d+)?)((?:, (?:and )?\d+(?:[-–]\d+)?(?![\d:–-]))+)', r'\1', t)   # "562:1-7, 10-12": what follows are se'ifim, not simanim
    t0 = t; t = re.sub(r"(?<!Orach Chaim )(?<!Orach Chaim, )(?<!OC )(?<!OC, )Hilchos [A-Z][\w']*(?: (?:v'|ha|u')?[A-Z][\w']*| u'Musafin| v'Lulav)* \d+:\d+(?:[-–]\d+)?(?:(?:,| and|, and|;) \d+:\d+(?:[-–]\d+)?)*", '', t)   # "Hilchos Sukkah 4:1, 4:15" is the Rambam's, not a siman
    sims = [int(x) for m in re.finditer(r'(?:(?:Orach Chaim|OC)(?:,? Hilchos (?:Yom Tov|\w+))?(?: \((?:e\.g\., )?| )?(?:Siman )?|Mishnah Berurah |(?<!\w)Siman |(?<=[;,(] ))\s?(\d{1,3}(?::\d+)?)', re.sub(r"(?:Yoreh De'?ah|Even HaEzer|Choshen Mishpat|YD)(?:(?: \(?Siman)? \d+(?::[\d–, -]+)?)?", '', t)) for x in [m.group(1).split(':')[0]]]
    no = elsewhere(t0); sims = [n for n in sims if n not in no]
    out = []
    for r in ls:
        if r[2].endswith('#/aruch-hashulchan-heatid'):
            u = heatid(t0); stats['link of a digest to the Aruch HaShulchan HeAtid: ' + ('given its siman' if u else 'no siman to open')] += 1
            out.append([r[0].strip().strip('[]') + (f' {u[1]}' if u else ''), f'#/read/{u[0]}/heatid/{u[1]}' if u else '']); continue
        w = {'mishnah-berurah': 'mb', 'shulchan-aruch-harav': 'harav', 'aruch-hashulchan': 'ah'}.get(r[2].split('#/')[-1]) or bad(i, 'a link of the digest')
        n = next((n for n in sims if w in CAT['sections']['oc']['simanim'].get(str(n), {'w': []})['w']), None)
        stats['link of a digest of halachah: ' + ('given its siman' if n else 'no siman to open')] += 1
        out.append([r[0].strip().strip('[]').removesuffix(' OC') + (f' {n}' if n else ''), f'#/read/oc/{w}/{n}' if n else ''])
    return out


def roadmap():
    """The third layout (Niddah) -> (the paragraphs before the first amud, the amudim)."""
    front, amudim, A, cur, pend = [], {}, None, None, None
    pts = lambda i, t: [x.strip() for x in t.strip().split('\n')] if t.strip() else bad(i, 'nothing in it')
    for i, rs in enumerate(PARS):
        t = text(rs).strip()
        if not t: continue
        if t.startswith('פֶּרֶק ') and '\n' not in t and len(rs) == 2 and rs[1][0].startswith('PEREK '): t = '\n'.join(r[0] for r in rs)   # Zevachim: its two lines are two runs
        if t.startswith('פֶּרֶק ') and '\nPEREK ' in t:
            cur = None; he, en = t.split('\n'); m = re.fullmatch(r'PEREK (\d+) — (.*?)\s+\((?:Daf )?(.*)\)', en) or bad(i, 'a perek banner'); names = [text(r).strip() for r in front]
            nm = names[names.index('Perek ' + m.group(1)) + 1]
            if nm.upper() != m.group(2): bad(i, 'the perek’s name in the contents table')
            pend = [f'Perek {m.group(1)} — {nm}', he]; continue
        m = re.fullmatch(r"MESECHTA [\w' ]+ — DAF (\d+[ab])\s+\((דַּף .*?)\)\s+\|\s+Perek \d+ ?[:—] .*", t)
        if m:
            a = m.group(1); cur = None
            if a in amudim or any(r[2] or r[3] for r in rs): bad(i, 'an amud’s heading')
            A = amudim[a] = {'p': PACK, 'a': a, 'he': m.group(2).strip(), 'x': None, 'd': [], 'notes': {}}
            if pend: A['pk'], pend = pend, None
            continue
        if A is None: front.append(rs); continue
        a = A['a']
        if A['x'] is None:
            if any(not r[2] and r[0].strip(' ·') for r in rs): bad(i, 'the links of the amud')
            ls = [[r[0].strip().strip('[]'), r[2]] for r in rs if r[2]]
            if [x for x in ls if APP.match(x[1]) and APP.match(x[1]).group(1) != f'#/t/{PACK}/{a}']: bad(i, 'a link to another amud')
            A['x'] = [[re.sub(rf' — (?:Daf|{BOOK["t"]}) \d+[ab]?$', '', x), u] for x, u in ls if not APP.match(u)]; continue
        if 'bg' not in A:
            A['bg'] = labelled(i, [rs[0], (text(rs[1:]), '', None, None)] if not any(r[1] or r[2] or r[3] for r in rs[1:]) else rs)
            if A['bg'][0] != f'DAF {a} BACKGROUND & OVERVIEW': bad(i, 'the background')
            A['bg'][0] = f'Daf {a} Background & Overview'; continue
        if 'rm' not in A:
            A['rm'] = road_box(i, a, rs); continue
        m = re.match(r'\[(\d+[ab]):(\d+)\](?:\s+(MISHNAH|GEMARA)\s+·)?', t)
        if m and rs[0][1] == 'b':
            if cur and not cur['ph'] or m.group(1) != a or int(m.group(2)) != len(A['d']) + 1 or 'mk' in A or any(r[2] or r[3] for r in rs): bad(i, 'segment out of order')
            cur = {'k': m.group(3) or 'GEMARA', 't': re.sub(r'^Segment \d+$', '', t[m.end():].strip()), 'b': [], 'ph': [], 'fn': None, 'm': []}; A['d'].append(cur); stats['line with no title'] += not cur['t']
            if pend: cur['pk'], pend = pend, None
            continue
        if t.startswith(f'BOTTOM-LINE MASKANA & QUICK SUMMARY — DAF {a}:'):
            if [r[1] for r in rs] != ['b', 'b', '', 'b', ''] or [r[0].strip(' \n:') for r in rs[1::2]] != ['Bottom-Line Maskana', 'Quick Summary'] or 'mk' in A: bad(i, 'the maskana')
            A['mk'] = [f'Daf {a} — Bottom-Line Maskana & Quick Summary', ['Bottom-Line Maskana', EM(rs[2][0].strip())], [EM(x.strip()) for x in rs[4][0].split(' · ')]]; cur = None; continue
        if t.startswith(f'BOTTOM-LINE MASKANA — DAF {a}:'):   # Zevachim: the maskana alone
            if [r[1] for r in rs] != ['b', ''] or any(r[2] or r[3] for r in rs) or 'mk' in A: bad(i, 'the maskana')
            A['mk'] = [f'Daf {a} — Bottom-Line Maskana', ['Maskana', EM(rs[1][0].strip())], []]; cur = None; continue
        if t.startswith("HALACHAH L'MA'ASEH (EIN MISHPAT) — "):
            if 'mk' not in A or [r[1] for r in rs] != ['b', 'i', ''] or any(r[2] or r[3] for r in rs) or not rs[1][0].startswith('Sources: '): bad(i, 'the halachah')
            A.setdefault('hl', [f"Daf {a} — Halachah l'Ma'aseh (Ein Mishpat)", []])[1].append([EM(rs[0][0].split(' — ', 1)[1].strip()), EM(rs[1][0][9:].strip()), '<br>'.join(EM(rs[2][0].strip()).split('\n')), []]); continue
        if t.startswith(f'DAF {a} — BOTTOM-LINE MASKANA & QUICK SUMMARY\n'):   # Berachos
            if [r[1] for r in rs] != ['b', 'b', ''] or any(r[2] or r[3] for r in rs) or rs[1][0].strip() != 'Maskana:' or 'mk' in A: bad(i, 'the maskana')
            A['mk'] = [f'Daf {a} — Bottom-Line Maskana & Quick Summary', ['Maskana', EM(rs[2][0].strip())], []]; cur = None; continue
        m = re.match(rf"DAF {a} — HALACHAH L'MA'ASEH \(((?:HILCHOS (?:SHABBOS|ERUVIN|PESACH|SUKKAH & LULAV|YOM TOV|ROSH HASHANAH & SHOFAR) · )?ORACH CHAIM DIGEST|(?:HILCHOS KORBAN PESACH|BEIS HAMIKDASH & SIMCHAS YOM TOV) · RAMBAM & POSKIM DIGEST)\)\n", t)
        if m:
            if 'mk' not in A or 'hl' in A or [r[1] for r in rs[:2]] != ['b', ''] or any(r[0].strip(' ·') and not r[2] or r[3] for r in rs[2:]): bad(i, 'the halachah')
            A['hl'] = [f"Daf {a} — Halachah l'Ma'aseh ({m.group(1).title().replace('Hamikdash', 'HaMikdash')})", [['', '', EM(rs[1][0].strip()), (i, [r for r in rs[2:] if r[2]])]]]; continue   # its links: below, once the text is corrected
        if t.startswith(f'DAF {a} — SUMMARY\n'):   # Yoma: the amud's summary is its maskana
            if rs[0][1] != 'b' or any(r[2] or r[3] for r in rs) or 'mk' in A: bad(i, 'the summary')
            A['mk'] = [f'Daf {a} — Bottom-Line Maskana', ['Maskana', EM(t.split('\n', 1)[1].strip())], []]; cur = None; continue
        if t.startswith(f'DAF {a} — HALACHAH AND SOURCES\n'):   # Yoma: the halachah in a paragraph, its sources linked after it
            if 'mk' not in A or 'hl' in A or any(r[3] for r in rs): bad(i, 'the halachah')
            body = ''.join(r[0] for r in rs if not r[2]).split('\n', 1)[1]
            body = re.sub(r'[\s·]+$', '', body).strip()
            A['hl'] = [f"Daf {a} — Halachah l'Ma'aseh", [['', '', '<br>'.join(EM(x) for x in body.split('\n')), links_of([r for r in rs if r[2]])]]]; continue
        if t.startswith(f'DAF {a} — QUICK SUMMARY RECAP'):
            b = pts(i, text(rs[1:])); ms = [re.match(rf'•\s+\[{a}:(\d+)\] ', x) for x in b]
            if rs[0][1] != 'b' or any(r[1] or r[2] or r[3] for r in rs[1:]) or 'mk' in A or not all(ms) or [int(m.group(1)) for m in ms] != list(range(1, len(A['d']) + 1)): bad(i, 'the recap')
            A['mk'] = [f'Daf {a} — Quick Summary Recap', 0, [f'<a class="s-in" href="#/elucidated/{PACK}/{a}/{m.group(1)}">{a}:{m.group(1)}</a> ' + EM(x[m.end():].strip()) for m, x in zip(ms, b)]]; cur = None; continue
        if t.startswith(f"DAF {a} — HALACHAH L'MA'ASEH INDEX\n"):
            if 'mk' not in A or any(r[0].strip(' ·') and not r[2] or r[3] for r in rs[1:]): bad(i, 'the index of halachah')
            A['hl'] = [f"Daf {a} — Halachah l'Ma'aseh Index", [['', '', '', links_of(rs[1:])]]]; continue
        if t.startswith('הַדְרָן עֲלָךְ') and '\nHADRAN ALACH' in t and 'mk' in A: A['end'] = t.split('\n'); continue
        if cur is None or pend: bad(i, 'outside every part')
        if not rs[0][1] and HEB.search(rs[0][0]):
            if cur['ph']: bad(i, 'a second text paragraph')
            cur['ph'], cur['fn'] = phrases(i, rs); cur['b'].append(0); continue
        if cur['ph'] and not cur['m'] and ROW.match(t): cur['m'] = row(i, rs); continue   # Zevachim: a row of links under each line
        k = rs[0][0].strip()
        if k == 'Concept Background:' and not cur['b'] or k == 'Maskana:' and cur['ph'] and len(cur['b']) < 3 and not cur['m']: cur['b'].append(labelled(i, rs)); continue
        if k == "Halachah l'Ma'aseh:" and cur['ph'] and not cur['m']:
            if any(r[0].strip(' ·') and not r[2] or r[3] for r in rs[1:]): bad(i, 'text among the halachah links')
            cur['m'] = [['Halachah', [[r[0].strip(), r[2]] for r in rs if r[2]]]]; continue
        bad(i, 'an unknown note')
    return front, amudim


HILCHOS = {'Shemittah': 'Sabbatical Year and the Jubilee', "Tum'as Meis": 'Defilement by a Corpse', 'Tumas Tzaraas': 'Defilement by Leprosy', 'Kilayim': 'Diverse Species', 'Yom Tov': 'Rest on a Holiday', 'Shabbos': 'Sabbath',
           'Aveilus': 'Mourning', 'Aveil': 'Mourning', "Bi'as Mikdash": 'Admission into the Sanctuary', "Bi'as HaMikdash": 'Admission into the Sanctuary', 'Mamrim': 'Rebels', 'Shekalim': 'Sheqel Dues', 'Beis HaBechirah': 'The Chosen Temple', 'Tumas Ochlin': 'Defilement of Foods',
           'Sanhedrin': 'The Sanhedrin and the Penalties within Their Jurisdiction', 'Lulav': 'Shofar, Sukkah and Lulav', "Temidin U'Musafin": 'Daily Offerings and Additional Offerings', 'Megillah': 'Scroll of Esther and Hanukkah', "Isurei HaMizbe'ach": 'Things Forbidden on the Altar',
           'Keilim': 'Vessels', 'Korban Pesach': 'Paschal Offering', 'Klei HaMikdash': 'Vessels of the Sanctuary and Those Who Serve Therein', "Ma'aseh HaKorbanos": 'Sacrificial Procedure', 'Nezirus': 'Nazariteship'}
HILCHOS.update({'Chagigah': 'Festival Offering', "She'ar Avos HaTum'os": 'Other Sources of Defilement', 'Yesodei HaTorah': 'Foundations of the Torah', "Metamei Mishkav U'Moshav": 'Those Who Defile Bed or Seat', 'Talmud Torah': 'Torah Study', 'Mikvaos': 'Immersion Pools',
    'Teshuvah': 'Repentance', 'Parah Adumah': 'Red Heifer', "Issurei Bi'ah": 'Forbidden Intercourse', "Isurei Bi'ah": 'Forbidden Intercourse', "Me'ilah": 'Trespass', 'Eidus': 'Testimony', 'Terumos': 'Heave Offerings', 'Shevuos': 'Oaths', 'Avadim': 'Slaves', 'Matnos Aniyim': 'Gifts to the Poor',
    "De'os": 'Human Dispositions', "Dei'os": 'Human Dispositions', 'Pesulei HaMukdashin': 'Sacrifices Rendered Unfit', 'Mechusarei Kapparah': 'Offerings for Those with Incomplete Atonement', 'Mechusarei Kaparah': 'Offerings for Those with Incomplete Atonement', 'Melachim': 'Kings and Wars', 'Ishus': 'Marriage',
    'Nedarim': 'Vows', 'Bikkurim': 'First Fruits and other Gifts to Priests Outside the Sanctuary', "Tum'as Mes": 'Defilement by a Corpse', "Temidin U'Mussafin": 'Daily Offerings and Additional Offerings', 'Rotzeach': 'Murderer and the Preservation of Life', 'Avodas Kochavim': 'Foreign Worship and Customs of the Nations',
    'Tzitzis': 'Fringes', 'Sechirus': 'Hiring', 'Bechoros': 'Firstlings', "Chovel U'Mazik": 'One Who Injures a Person or Property', 'Kiddush HaChodesh': 'Sanctification of the New Month', 'Shvitas Yom Tov': 'Rest on a Holiday', 'Keilei HaMikdash': HILCHOS['Klei HaMikdash'],
    "Ma'aser Sheni": "Second Tithes and Fourth Year's Fruit", "Ma'aser": 'Tithes', 'Berachos': 'Blessings', 'Tzaraas': 'Defilement by Leprosy', "Tumas Tzara'as": 'Defilement by Leprosy', "Tum'as Tzara'as": 'Defilement by Leprosy'})
HILCHOS.update({'Yibum': 'Levirate Marriage and Release', 'Yibbum': 'Levirate Marriage and Release', 'Gerushin': 'Divorce', 'Geirushin': 'Divorce', 'Shegagos': 'Offerings for Unintentional Transgressions', 'Nachalos': 'Inheritances', 'Milah': 'Circumcision', 'Sotah': 'Woman Suspected of Infidelity',   # Yevamos
    "Ma'achalos Asuros": 'Forbidden Foods', "Ma'achalos Assuros": 'Forbidden Foods', 'Avodah Zarah': 'Foreign Worship and Customs of the Nations', 'Avel': 'Mourning', 'Evel': 'Mourning', 'Eivel': 'Mourning', 'Mechirah': 'Sales', 'Mechusrei Kaparah': 'Offerings for Those with Incomplete Atonement', 'Mechusrei Kapparah': 'Offerings for Those with Incomplete Atonement',
    "Na'arah Besulah": 'Virgin Maiden', 'Malveh': 'Creditor and Debtor', 'Issurei Mizbeach': 'Things Forbidden on the Altar', 'Gezeilah': 'Robbery and Lost Property', 'Gezelah': 'Robbery and Lost Property', 'Nezirius': 'Nazariteship', "She'ar Avos HaTumah": 'Other Sources of Defilement', 'Temurah': 'Substitution',
    'Chametz': 'Leavened and Unleavened Bread', 'Edus': 'Testimony', 'Metamei Mishkav': 'Those Who Defile Bed or Seat', 'Shofar': 'Shofar, Sukkah and Lulav', 'Avodas Yom HaKippurim': 'Service on the Day of Atonement', 'Zechiyah': 'Ownerless Property and Gifts', 'Shecheinim': 'Neighbors', 'Shevisas Asor': 'Rest on the Tenth of Tishrei',
    'Taanios': 'Fasts', 'Chovel': 'One Who Injures a Person or Property', "To'en": 'Plaintiff and Defendant', 'Nizkei Mamon': 'Damages to Property', 'Shechitah': 'Ritual Slaughter', 'Arachin': 'Appraisals and Devoted Property', 'Bikurim': HILCHOS['Bikkurim'], 'Pesulei HaMukdashim': 'Sacrifices Rendered Unfit', 'Tefillah': 'Prayer and the Priestly Blessing'})
KES = PACK in ('ketubot', 'nedarim', 'nazir', 'sotah', 'gittin', 'bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot')   # forms of a place that Kesubos brought; the masechtos before it keep theirs as they are on the site
if KES: HILCHOS.update({'Geneivah': 'Theft', 'Sheluchin': 'Agents and Partners', "Choveil U'Mazik": 'One Who Injures a Person or Property', 'Rotzeiach': 'Murderer and the Preservation of Life', "She'eilah U'Pikadon": 'Borrowing and Deposit', "To'ein V'Nitan": 'Plaintiff and Defendant',
    'Shemitah VeYovel': 'Sabbatical Year and the Jubilee', 'Sefer Torah': 'Tefillin, Mezuzah and the Torah Scroll', 'Avos HaTumos': 'Other Sources of Defilement'})
if PACK == 'nedarim': HILCHOS.update({'Krias Shema': 'Reading the Shema', 'Shluchin': 'Agents and Partners', "Tum'as Ochalin": 'Defilement of Foods', 'Eruvin': 'Eruvin'})
if PACK in ('nazir', 'sotah', 'gittin', 'bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'):   # the Hilchos by the spellings of these
    for _n, _w in {'Nezirus': 'Nezirut', 'Ishus': 'Ishut', 'Shevuos': "Sh'vuos", 'Taanios': "Ta'aniyos|Taanis", 'Tefillin': 'Tefillin', 'Bikkurim': 'Bikurim'}.items():
        for _x in _w.split('|'): HILCHOS.setdefault(_x, HILCHOS.get(_n))
    HILCHOS.update({"Sh'ar Avos HaTumos": 'Other Sources of Defilement', "Sha'ar Avos HaTumah": 'Other Sources of Defilement', "Isurei Mizbe'ach": 'Things Forbidden on the Altar', 'Isurei Mizbeiach': 'Things Forbidden on the Altar', 'Issurei HaMizbeiach': 'Things Forbidden on the Altar', 'Isurei HaMizbeiach': 'Things Forbidden on the Altar', 'Erachin': 'Appraisals and Devoted Property',
                    'Krias Shema': 'Reading the Shema', 'Kerias Shema': 'Reading the Shema', 'Netilas Yadayim': '', 'Tefillin': 'Tefillin, Mezuzah and the Torah Scroll', "Tum'as Ochalin": 'Defilement of Foods', 'Kelei HaMikdash': 'Vessels of the Sanctuary and Those Who Serve Therein', 'Shechenim': 'Neighbors', "Sh'cheinim": 'Neighbors',
                    "To'ein": 'Plaintiff and Defendant', "To'ein VeNit'an": 'Plaintiff and Defendant', 'Shemitah': 'Sabbatical Year and the Jubilee', 'Eruvin': 'Eruvin', 'Eiruvin': 'Eruvin', 'Shluchin VeShutfim': 'Agents and Partners', 'Shluchin VeShutafin': 'Agents and Partners'})
    HILCHOS = {k: v for k, v in HILCHOS.items() if v}
if PACK in ('bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'):
    HILCHOS.update({'Issurei Mizbeiach': 'Things Forbidden on the Altar', 'Matanos Aniyim': 'Gifts to the Poor', 'Chanukah': 'Scroll of Esther and Hanukkah', 'Shluchin': 'Agents and Partners', 'Sheluchim': 'Agents and Partners', 'Shutfim': 'Agents and Partners', 'Shvisas Asor': 'Rest on the Tenth of Tishrei',
                    'Genevah': 'Theft', 'Erchin': 'Appraisals and Devoted Property', 'Nizkei Mammon': 'Damages to Property', 'Mezuzah': 'Tefillin, Mezuzah and the Torah Scroll'})
if YER: HILCHOS.update({'Shevisas Yom Tov': 'Rest on a Holiday', "Chametz U'Matzah": 'Leavened and Unleavened Bread', 'Eruvin': 'Eruvin', "She'ar Avos HaTumah": 'Other Sources of Defilement', 'Avodas Yom HaKippurim': 'Service on the Day of Atonement', 'Nachalos': 'Inheritances',
    'Arachin': 'Appraisals and Devoted Property', "Arakhin V'Charamim": 'Appraisals and Devoted Property', "Issurei Mizbe'ach": 'Things Forbidden on the Altar', 'Temurah': 'Substitution', 'Mechusrei Kapparah': 'Offerings for Those with Incomplete Atonement', 'Tefillah': 'Prayer and the Priestly Blessing', "Tum'as Ochalin": 'Defilement of Foods'})
MISH = {'Eduyos': 'Eduyot', 'Terumos': 'Terumot', 'Challah': 'Challah', 'Yevamos': 'Yevamot', 'Shabbos': 'Shabbat', 'Menachos': 'Menachot', 'Sotah': 'Sotah', 'Kelim': 'Kelim', 'Middos': 'Middot', 'Taharos': 'Tahorot', 'Taanis': "Ta'anit", 'Tamid': 'Tamid', 'Machshirin': 'Makhshirin', 'Demai': 'Demai', 'Tohoros': 'Tahorot'}   # Shekalim: a perek and a mishnah of another masechta
def yplace(x, was):   # Shekalim's own forms of a place: "Aruch HaShulchan He'Atid, Hilchos Shonos 82", "1 Samuel 4:7", "Middos 1:4", "Yerushalmi Demai 1:3" -> (url, the book for a "14:18" that follows)
    if PACK == 'nedarim':   # "II Shmuel 8:3", "Cf. I Shmuel 12:4", "Source reference: Yeshayah 30:33"
        m = re.match(r'(?:Cf\. |Source reference: )?(Nechemyah|Yeshayah|(I|II) (Shmuel|Melachim)) (\d+):(\d+)', x); c = re.match(r'(\d+):(\d+)', x) if was and re.match('I+ |Nehemiah|Isaiah', was) else None
        if m or c:
            b = was if not m else f"{m[2]} {dict(Shmuel='Samuel', Melachim='Kings')[m[3]]}" if m[2] else {'N': 'Nehemiah', 'Y': 'Isaiah'}[m[1][0]]; a_, b_ = (m[4], m[5]) if m else c.groups()
            return f"r:{b} {a_}:{b_}|https://www.sefaria.org/{b.replace(' ', '_')}.{a_}.{b_}", b
    m = PACK == 'nazir' and re.match(r"Aruch HaShulchan He'Atid,? \(?Hilchos (?:Shonos|Nezir\w+)(?: \(Nezir\w+\)|, Hilchos Shonos)?\)?,? (?:[Ss]iman )?(\d+)(?::(\d+))?", x)   # Nazir: "He'Atid (Hilchos Shonos) Siman 2:1", "He'Atid, Hilchos Nezirut, Siman 24:3"; Nezirus is there simanim 1 to 33
    c = was and was.startswith('heatid ') and re.match(r'(?:and )?(?:[Ss]iman )?(\d+)(?::(\d+))?(?=[.;, -]|$)', x)   # its next place: "2:12", "and Siman 9:3", "8." (a se'if of the same siman)
    if c: m = c if c[2] else re.match(r'(\S+) (\S+)', f'{was[7:]} {c[1]}')
    if m and int(m[1]) <= 33: return target(f'https://akivagutnicki-crypto.github.io/akiva-halachah-library/#/read/shonot/heatid/{m[1]}' + (f'/s{m[2]}' if m[2] else ''), x), 'heatid ' + m[1]
    if was and was.startswith('heatid '): was = None
    m = re.match(r"Aruch HaShulchan He'Atid, Hilchos Shonos (\d+)(?::(\d+))?", x)
    if m: return target(f'https://akivagutnicki-crypto.github.io/akiva-halachah-library/#/read/shonot/heatid/{m[1]}' + (f'/s{m[2]}' if m[2] else ''), x), None
    m = re.match(r'(?:Compare )?Yerushalmi ([A-Z][\w\' ]*?) (\d+):(\d+)', x); b = m and next((b for b in TOC if b['k'] == 'yerushalmi' and b['n'] == m[1]), None)
    if b and f'{m[2]}-{m[3]}' in b['ch']: return f"#/t/{b['p']}/{m[2]}-{m[3]}", None
    m = re.match(r'(Tosefta [A-Z]\w+) (\d+):(\d+)', x)
    if m: return f"r:{m[1]} {m[2]}:{m[3]}|https://www.sefaria.org/{m[1].replace(' ', '_')}.{m[2]}.{m[3]}", None
    m = re.match('(' + '|'.join(re.escape(b) for b in sorted(set(NL.BOOKS.values()), key=len, reverse=True)) + r') (\d+):(\d+)', x)
    if m: return f"r:{m[1]} {m[2]}:{m[3]}|https://www.sefaria.org/{m[1].replace(' ', '_')}.{m[2]}.{m[3]}", m[1]
    m = re.match(r'(?:Mishnah )?(' + '|'.join(MISH) + r') (\d+):(\d+)', x) or re.match(r'([12] (?:Samuel|Kings|Chronicles)) (\d+):(\d+)', x) or re.match(r'(Melachim Beis|Divrei HaYamim Beis) (\d+):(\d+)', x); c = re.match(r'(\d+):(\d+)', x) if was else None
    if m or c:
        b = was if not m else 'Mishnah ' + MISH[m[1]] if m[1] in MISH else {'M': 'II Kings', 'D': 'II Chronicles'}[m[1][0]] if m[1][0] in 'MD' else {'1': 'I', '2': 'II'}[m[1][0]] + m[1][1:]; p, q = (m[2], m[3]) if m else c.groups()
        return f"r:{b} {p}:{q}|https://www.sefaria.org/{b.replace(' ', '_')}.{p}.{q}", b
    return None, None
if PACK in ('bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'): HILCHOS.update({k: v.most_common(1)[0][0] for k, v in LINKED.items()})   # the Hilchos by the file's own links
_nm = lambda x: re.sub("['\u2019]", '', x).lower(); HIL = {_nm(k): v for k, v in HILCHOS.items()}
def hilchos(x):   # the Rambam's Hilchos by any spelling of its name, whatever words come after it
    w = _nm(x).split(); return next((' '.join(w[:k]) for k in range(len(w), 0, -1) if ' '.join(w[:k]) in HIL), None)
def twice(sec, n, f):
    p = ROOT / f'data/pages/heatid-{sec}-{n}.json.gz'; return p.exists() and len(re.findall(rf'data-a=\\?"s{f}\\?"', gzip.open(p).read().decode())) > 1
def places(t):
    """Moed Katan, Chagigah: the places in the poskim under a line are words with no links: each opens its place in the library, the Rambam's and a pasuk Sefaria's text in the library -> [[words, url]...]"""
    out, book, sec, depth, cut = [], None, None, 0, 0; parts = []; siman = None   # the last place given with its se'if: (book, section, siman, se'if)
    for k, c in enumerate(t):
        depth += (c == '(') - (c == ')')
        if depth: continue
        if c == ';' or KES and c == ',' and re.match(r', \d+[ab]\b', t[k:]) and re.search(r'\d[ab]$', t[cut:k]) or c == ',' and re.match(r', \d+(?::\d|[ ,;.(]|$)', t[k:]) and re.search(r'\d[^A-Za-z]*(?:\([^)]*\))?$', t[cut:k]) and ':' in t[cut:k]: parts.append(t[cut:k + 1]); cut = k + 1
        elif t.startswith(' and ', k) and re.search(r'\d[abc]?$', t[cut:k]) and re.match(r"(?:Rambam|Hilchos|Shulchan Aruch|Yoreh De'?ah|Choshen Mishpat|Pirkei Avos|[A-Z]\w+(?: [A-Z]\w+)? \d+(?:[ab]\b|:\d))", t[k + 5:]): parts.append(t[cut:k]); cut = k + 1
    parts.append(t[cut:])
    SEC = {'Orach Chaim': 'oc', 'OC': 'oc', "Yoreh De'ah": 'yd', 'Yoreh Deah': 'yd', 'YD': 'yd', 'Even HaEzer': 'eh', 'EH': 'eh', 'Choshen Mishpat': 'cm', 'CM': 'cm', **({'Orach Chayim': 'oc'} if PACK in ('nazir', 'sotah', 'gittin', 'bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot') else {})}
    MAS = {'Berachos': 'berakhot', 'Shabbos': 'shabbat', 'Eiruvin': 'eruvin', "Ta'anis": 'taanit', 'Kesubos': 'ketubot', 'Yevamos': 'yevamot', 'Menachos': 'menachot', 'Bava Basra': 'bava-batra', 'Rosh Hashanah': 'rosh-hashanah', 'Shevuos': 'shevuot', 'Kerisos': 'keritot', **({'Taanis': 'taanit'} if YER or PACK == 'nedarim' else {})}
    MAS = {**{b['n']: b['p'] for b in TOC if b['k'] == 'bavli'}, **MAS, **({'Moed Katan': 'moed-katan'} if KES else {})}
    RX = re.compile(r"(Shulchan Aruch|Mishnah Berurah|Aruch HaShulchan)(?! He'Atid)|(" + '|'.join(SEC) + r")\b|Hilchos ((?:[A-Z][\w'\u2019]*)(?: (?:[Uu]')?[A-Z][\w'\u2019]*)*)|((?:" + '|'.join(re.escape(m) for m in sorted(MAS, key=len, reverse=True)) + r") \d+[ab])\b|(?<![\d:])(\d+)(?::(\d+))?(?![ab]\b)|(Siman )|(Turei Zahav (?=\d))"
                    r"|(Aruch HaShulchan He'Atid)|\b(Kodashim|Zeraim|Taharos)\b|\b(?:(?:Pirkei )?(Avos)|(I|II) (Samuel|Kings|Chronicles)|(" + '|'.join(re.escape(b) for b in sorted({v for v in NL.BOOKS.values()} | {k.title() for k in NL.BOOKS} | {'Shir HaShirim'}, key=len, reverse=True)) + r")) (\d+):(\d+)")
    was = vb = mas = None   # vb: the sefer of the last pasuk, for "Leviticus 15:19, 18:16"
    for x in parts:
        x = x.strip(); m = None; new = False   # new: this piece names its book
        if KES and mas and re.match(r'\d+[ab]\b', x) and f'{x.split()[0].rstrip(";,")}' in {c for b in TOC if b['p'] == MAS[mas] for c in b['ch']}: out.append([x, f'#/t/{MAS[mas]}/{x.split()[0].rstrip(";,")}']); stats['place under a line opened'] += 1; continue   # "Yevamos 68b, 74b"
        mas = None
        if YER or KES:
            u, was = yplace(x, was)
            if u: out.append([x, u]); book = siman = None; stats['place under a line opened'] += 1; continue
        v = vb and re.match(r'(\d+):(\d+)', x)
        if v: out.append([x, f"r:{vb} {v[1]}:{v[2]}|https://www.sefaria.org/{vb.replace(' ', '_')}.{v[1]}.{v[2]}"]); stats['place under a line opened'] += 1; continue
        vb = None
        for m in RX.finditer(x):
            if m[1]: book = {'S': 'sa', 'M': 'mb', 'A': 'ah'}[m[1][0]]; sec = 'oc' if book == 'mb' else None; new = True
            elif m[2]: sec = SEC[m[2]]; book = book if book in ('sa', 'mb', 'ah') else 'sa'
            elif m[3]:
                if book == 'heatid' and new:   # "Aruch HaShulchan He'Atid, Hilchos Chagigah 15:1": no siman of it; "He'Atid, Kodashim, Hilchos Chagigah 198:5" is siman 198 of Kodashim
                    if not sec: book = None
                    continue
                h = hilchos(m[3]); sec, new = None, True; book = h and 'Mishneh Torah, ' + HIL[h]
                if not h: log.append(('hilchos not of the Rambam', m[3], x))
            elif m[8]: book = 'Turei Zahav on Shulchan Arukh, ' + {'oc': 'Orach Chayim', 'yd': "Yoreh De'ah"}[sec]   # the library does not have it: Sefaria's
            elif m[9]: book, sec, new = 'heatid', None, True
            elif m[10]: sec = {'K': 'kodashim', 'Z': 'zeraim', 'T': 'taharot'}[m[10][0]] if book == 'heatid' else sec
            elif m[15]:
                b = 'Pirkei Avot' if m[11] else f'{m[12]} {m[13]}' if m[13] else NL.BOOKS.get(m[14].lower(), m[14]); u = f"r:{b} {m[15]}:{m[16]}|https://www.sefaria.org/{b.replace(' ', '_')}.{m[15]}.{m[16]}"; book, siman, vb = None, None, b; break
            elif m[4]: mas, d = m[4].rsplit(' ', 1); u = f'#/t/{MAS[mas]}/{d}'; break
            elif m[5] and book and (sec or len(book) > 6):
                n, f = m[5], m[6]
                if not f and m.start() == 0 and siman and siman[:2] == (book, sec) and (f'{"k" if book == "mb" else "s"}{n}' in anchors(book, sec, siman[2]) if len(book) <= 6 else int(n) > int(siman[3])): n, f = siman[2], n   # "334:1; 14", "9:11, 14-15": another se'if of the same siman
                siman = (book, sec, n, f) if f else None
                if (book, sec, n) == ('sa', 'yd', '297') and f and re.search(r'\(the siman on animals\)|laws of animal kilayim', x): f = str(int(f) + 40)   # two simanim have this number: the library numbers the second one on from 41
                if book == 'heatid' and f and twice(sec, n, f): f = ''   # a number that several hilchos of Taharos share: the siman, since its page has that se'if more than once
                if len(book) > 6: u = f'r:{book} {n}' + (f':{f}' if f else '') + '|https://www.sefaria.org/' + book.replace(' ', '_') + f'.{n}' + (f'.{f}' if f else '')
                else: u = target(f'https://akivagutnicki-crypto.github.io/akiva-halachah-library/#/read/{sec}/{book}/{n}' + (f'/{"k" if book == "mb" else "s"}{f}' if f else ''), x)
                break
        else: u = ''
        stats['place under a line ' + ('opened' if u else 'that is words alone')] += 1
        if not u: log.append(('no link', x))
        if not u and out and not out[-1][1]: out[-1][0] += ' ' + x   # words with no place to open stay one piece
        else: out.append([x, u or 0])
    return [[x.rstrip(';,'), u] for x, u in out]


CORR = json.loads((ROOT / 'tools/etb_corrections.json').read_text()).get(PACK, {})   # see "corrections" below


AS_YEVAMOS = {'ketubot': ('Kesubos', '2a–112b', 13, 222, 'Rashi:'), 'nedarim': ('Nedarim', '2a–91b', 11, 180, 'Mefaresh/Rashi:'),
              'nazir': ('Nazir', '2a–66b', 9, 129, 'Mefaresh/Rashi:'), 'sotah': ('Sotah', '2a–49b', 9, 96, 'Rashi:'), 'gittin': ('Gittin', '2a–90b', 9, 178, 'Rashi:'),
              'bava-kamma': ('Bava Kamma', '2a–119b', 10, 236, 'Rashi:'), 'bava-metzia': ('Bava Metzia', '2a–119a', 10, 235, 'Rashi:'),
              'bava-batra': ('Bava Basra', '2a–176b', 10, 350, ('Rashi:', 'Rashbam:', 'Rashi / Rashbam:')),
              'sanhedrin': ('Sanhedrin', '2a–113b', 11, 224, ('Rashi:', 'Tosafos:', 'Halachah:')),
              'makkot': ('Makkos', '2a–24b', 3, 46, ('Rashi:', 'Rivan:', 'Rashi / Rivan:', 'Rabbeinu Gershom:', 'Tosafos:', 'Halachah:', 'Sources:')),
              'shevuot': ('Shevuos', '2a–49b', 8, 96, ('Rashi:', 'Tosafos:', 'Halachah:')),
              'avodah-zarah': ('Avodah Zarah', '2a–76b', 5, 150, ('Rashi:', 'Tosafos:', 'Halachah:')),
              'horayot': ('Horayos', '2a–14a', 3, 25, ('Rashi:', 'Tosafos:', 'Halachah:', 'Gemara:', 'Context:')),
              'menachot': ('Menachos', '2a–110a', 13, 217, ('Sources:',))}   # the name, the dafim, the perakim, the amudim, and the label that opens a line's row


USED = set()
def fix_runs(key, rs):
    """Menachos: a place Akiva approved, corrected in the words and the link of the runs that hold it (each pair: the old words, the new; the same pair is tried on each link)."""
    out = []
    for r in rs:
        t, u = r[0], r[2]
        for j, (old, new) in enumerate(CORR.get(key, [])):
            if old in t: t = t.replace(old, new); USED.add((key, j)); stats['places corrected'] += 1
            if u and old in u: u = u.replace(old, new); USED.add((key, j))
        out.append((t, r[1], u, r[3]))
    return out


def as_yevamos():
    """Kesubos, Nedarim: the parts of Yevamos's layout in other clothes, turned here into that layout, each part checked: the amud's links stand in a paragraph of their own under its heading, the labels
    are not in capitals, a perek's banner stands under the roadmap or in the middle of the amud, and the row of Rashi, Tosafos and Halachah has empty parts and a button in brackets for a siman that its words name already."""
    name, dafim, perakim, amud_n, first = AS_YEVAMOS[PACK]; out, table = [], []; at = re.compile(r'(Even HaEzer|Yoreh De\'ah|Choshen Mishpat|Orach Chaim) (\d+)(?::\d+)?')
    for i, rs in enumerate(PARS):
        if PACK == 'horayot' and rs and re.fullmatch(r'Summary \(Daf \d+[ab]\): ', rs[0][0]): rs = [('Bottom-Line Maskana & Quick ' + rs[0][0], *rs[0][1:])] + rs[1:]   # Horayos calls the amud's maskana its Summary
        t = text(rs).strip(); k = rs[0][0].strip() if rs else ''
        if not t or t.startswith('Chapters (Perakim) of Mesechta '): continue
        if PACK == 'menachot':   # Menachos: each amud closes with its halachic sources and rulings, a heading and its entries, each a title in bold, its words and its places
            if t.startswith('Mesechta ') and ' — Daf ' in t: inhal = False
            elif t.startswith('Halachic Sources and Rulings  •  Daf '): out.append([('MENACHOS HALACHAH', 'b', None, None)]); inhal = True; continue
            elif locals().get('inhal'): out.append([('MENACHOS HALACHAH ENTRY', 'b', None, None)] + rs); continue
            m = re.match(r'(?:Bottom-Line Maskana & Quick Summary|Related texts|Daf Background & Overview|Shakla v.Tarya Roadmap) ?(?:\(Daf \w+\))?:? +', rs[0][0])
            if m and rs[0][1] == 'b' and rs[0][0][m.end():].strip(): rs = [(m.group(), 'b', None, None), (rs[0][0][m.end():], '', *rs[0][2:])] + rs[1:]; k = rs[0][0].strip()   # a label printed in bold with its text
        lb = PACK in ('bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot') and re.match(r"(Halachic Sources \(Daf \d+[ab]\):|Shakla v'Tarya Roadmap:|Shakla v'Tarya:|Concept Background:|Elucidation & Meforshim Flow:) (?=\S)", rs[0][0])
        if lb:   # a paragraph all in bold: its label bold and its words plain, as in the others
            w = rs[0][0][lb.end():]; k = lb[1]; stats['paragraph all in bold: words made plain'] += 1
            w = [(w, '', None, None)] if PACK == 'menachot' and 'Roadmap' in k and 'Havah Amina: ' not in w else [x for q in w.split('  |  ') for m in [re.match(r"([A-Z][^:.?]{2,40}: )(.*)", q, re.S) or bad(i, q)] for x in ((m[1], 'b', None, None), (m[2], '', None, None), ('  |  ', '', None, None))][:-1] if 'Roadmap' in k else [(w, 'i' if k[0] == 'C' else '', None, None)]
            rs = [(k + ' ', 'b', None, None)] + w + rs[1:]
        fn = [r for r in rs if r[3]]
        if len(fn) == 1 and PACK in ('bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'): rs = [r for r in rs if not r[3]] + fn   # the number of the note stands before the marks
        rs = [r for r in rs if not (re.fullmatch(r'\[(?:Rashi|Tosafos) [\d:]+\]', r[0].strip()) and r[2] is None)]   # a mark of one of the Rashis in NONE
        if t.startswith('Perek ') and ' • ' not in t: table.append(t); continue   # the contents: the same words as the banners
        if t.startswith('Perek '):
            if table.pop(0).replace(' | ', ' • ', 1) != t: bad(i, 'not the perek of the contents')
            out.append([(t.replace(' • ', ' | ', 1), *rs[0][1:])])
        elif t.startswith('Mesechta ') and ' — Daf ' in t: out.append([(re.sub(r'\|\s+מַסֶּכֶת .*? — ', '|  ', t) + '  ', *rs[0][1:])])
        elif k == 'Quick Links:': out[-1] += [r for r in rs[1:] if r[2] or r[0].strip(' •') and bad(i, r[0])]
        elif k in ('Daf Background & Overview:', "Shakla v'Tarya Roadmap:"): out.append([(k.upper(), *rs[0][1:])] + [r for r in rs[1:] if k[0] == 'D' or r[0].strip(' |')])
        elif t.startswith(('[MISHNAH] ', '[GEMARA] ', '[HADRAN] ')): out.append([rs[0], (re.sub(rf'^{name} ', '', rs[1][0]), *rs[1][1:])] + rs[2:])
        elif PACK == 'menachot' and k == 'Related texts':   # Menachos: the places a line is linked to, under it
            out.append([('Sources: ', 'b', None, None)] + [(r[0].strip().strip('[]') + ' ', *r[1:]) for r in rs[1:] if r[2] or r[0].strip(' •') and bad(i, r[0])])
        elif k in (first if isinstance(first, tuple) else (first,)):
            row_, lab, links = [], None, []
            for r in rs:
                if r[1] == 'b': lab = r[0]; continue
                if r[2]: links.append(re.sub(r'^AHS |:\d+$', '', r[0].strip()[1:-1])); continue   # "[Choshen Mishpat 389:1]", "[AHS Orach Chaim 117:4]"
                if r[0].strip(' |'): row_.append((f"{lab}{r[0].strip().rstrip('|').strip()}", 'i', None, None))
            h = row_[-1][0] if row_ and row_[-1][0].startswith('Halachah: ') else ''; named, sec = set(), ''
            for m in re.finditer(r"(Even HaEzer|Yoreh De'?ah|Choshen Mishpat|Orach Chaim)|(\d+)(?::[\d-]+)?", h):
                if m[1]: sec = m[1].replace('Deah', "De'ah")
                else: named.add(f'{sec} {m[2]}')
            if set(links) - named: bad(i, f'a button for a siman that the row does not name: {links}')
            if len({r[0].split(':')[0] for r in row_}) != len(row_): bad(i, 'two of a kind in a row')
            if row_: out.append(row_)
        elif re.fullmatch(r"(Bottom-Line Maskana & Quick Summary|Halachah l'Ma'aseh|Halachic Sources) \(Daf \d+[ab]\):", k):
            lib = [r for r in rs if r[2]]; w = [r for r in rs[1:] if not r[2]]
            if any(not at.fullmatch(re.sub('^AHS ', '', r[0].strip()[1:-1])) for r in lib): bad(i, 'a button')
            to = lambda r: r[2].replace('/#/ahs/', '/#/read/').replace('/#/mb/', '/#/read/oc/mb/') if '/mb/' in r[2] else re.sub(r'/#/ahs/(\w+)/', r'/#/read/\1/sa/', r[2])   # "[Even HaEzer 64]": the Shulchan Aruch that the digest names
            out.append([(re.sub(r' \(Daf .*', ':', k).upper(), *rs[0][1:])] + w + ([('[Akiva Library: ', '', None, None)] + [(re.sub('^AHS ', 'Aruch HaShulchan, ', r[0].strip()[1:-1]), '', to(r), None) for r in lib] if lib else []))
        else: out.append([(re.sub(r'^\[(Rashi|Tosafos) \d+:', r'[\1 ', r[0]), *r[1:]) if r[2] else r for r in rs])   # "[Rashi 9:1]", by the line: at_words() gives each its number on the amud
    if PACK == 'menachot' and text(out[2]).strip() == f'Daf {dafim}  •  Elucidated Interlinear Edition': out[2] = [(f'Daf {dafim}  •  Thirteen Perakim  •  Elucidated Interlinear Edition', *out[2][0][1:])]   # Menachos names no number of perakim
    if len(out[2]) == 1 and out[2][0][0].startswith(f"Daf {dafim}  •  {dict([(3, 'Three'), (5, 'Five'), (13, 'Thirteen'), (8, 'Eight'), (10, 'Ten'), (11, 'Eleven')]).get(perakim)} Perakim  •  Elucidated Interlinear " + ('Edition' if PACK in ('horayot', 'menachot') else 'Study Draft')):   # Bava Kamma, Bava Metzia: the title page in other words, with a paragraph on how the edition is made
        out[:5] = [out[0], out[1], [(f"Elucidated Interlinear {'Edition' if PACK in ('horayot', 'menachot') else 'Study Draft'} • Daf {dafim} · All {perakim} Perakim ({amud_n} Amudim)", *out[2][0][1:])], [(' • '.join(x.strip() for j in (3, 4) for x in text(out[j]).strip().split('\n')), *out[3][0][1:])]]
    else: out[:4] = [out[0], out[1], [(f'Complete {perakim}-Perek Elucidated Interlinear Edition • Daf {dafim} · All {perakim} Perakim ({amud_n} Amudim)', *out[2][0][1:])], [(text(out[3]).strip().replace('\n', ' • '), *out[3][0][1:])]] if re.sub(r' \((?:Double )?10-Agent Vetted\)$', '', text(out[2]).strip()) == f'Daf {dafim} • Complete {perakim}-Perek Elucidated Interlinear KDP Edition' else bad(2, 'the title page')
    if table: sys.exit(f'perakim of the contents with no banner: {table}')
    return out


def inline():
    """The fourth layout (Megillah, Moed Katan, Chagigah, Yevamos, Kesubos): every line has its concept background, its shakla v'tarya, the text, its elucidation and a row of its Rashi and Tosafos, with the headings of the amud in capitals -> (the paragraphs before the first amud, the amudim)."""
    front, amudim, A, cur, pend, step = [], {}, None, None, None, 4
    HEAD = ['Concept Background', "Shakla v'Tarya", None, 'Elucidation & Meforshim Flow']; NUM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI']
    box = lambda i, rs, lab: [lab, '<br>'.join(EM(''.join(r[0] if r[1] in ('', rs[0][1]) and 'b' not in r[1] and not r[2] and not r[3] else bad(i, 'inside a note') for r in rs)).strip().split('\n'))]
    for i, rs in enumerate(PARS):
        t = text(rs).strip()
        if not t: continue
        m = re.fullmatch(r'Perek ([IVX]+) — (.*?)\s+\|\s+(פֶּרֶק .*?)\s+\((Daf .*)\)', re.sub(r'^(פֶּרֶק .*?)\s+•\s+(Perek .*?)\s+(\(Daf .*\))$', r'\2 | \1 \3', t) if YER else t)
        if m: pend = [f'Perek {NUM.index(m.group(1))} — {m.group(2)}', m.group(3)]; front.append([pend[0], pend[1], m.group(4)]); continue
        m = re.match(r'Mesechta [\w\' ]+ — Daf (\d+[ab]) \(Amud \w+\)\s+\|\s+(דַּף [^\[]*?)\s*\[', t)
        if m:
            a = m.group(1); ls = [r for r in rs if r[2]]
            if a in amudim or cur and step < 4 or [APP.match(r[2]).group(1) for r in ls if APP.match(r[2])] != ([] if YER else [f'#/t/{PACK}/{a}']): bad(i, 'an amud’s heading')
            A = amudim[a] = {'p': PACK, 'a': a, 'he': m.group(2), 'x': [[r[0].strip().strip('[]'), r[2]] for r in ls if not APP.match(r[2])], 'd': [], 'notes': {}}; cur, step = None, 4
            if pend: A['pk'], pend = pend, None
            continue
        if A is None: front.append(rs); continue
        a = A['a']; k = rs[0][0].strip().rstrip(':')
        if k == 'DAF BACKGROUND & OVERVIEW' and 'bg' not in A: A['bg'] = box(i, rs[1:], f'Daf {a} Background & Overview'); continue
        if k == "SHAKLA V'TARYA ROADMAP" and 'bg' in A and 'rm' not in A and not A['d']: A['rm'] = road_box(i, a, [(f"SHAKLA V'TARYA ROADMAP — DAF {a}", *rs[0][1:])] + rs[1:]); continue
        y = YER and re.fullmatch(r'\[(?:MISHNAH|GEMARA)\] (\d+[ab]:\d+) \(Yerushalmi (\d+:\d+:\d+)\) — .*?\s*\[Sefaria (\d+:\d+:\d+)\]', t)   # "[GEMARA] 2a:2 (Yerushalmi 1:1:2) — Gemara: Title  [Sefaria 1:1:2]"
        if y and y.group(2) == y.group(3): t = re.sub(r' \(Yerushalmi \S+\) — (?:(?:Mishnah|Gemara): )?', ' — ', re.sub(r'\[Sefaria [^\]]*\]$', f'[Sefaria {y.group(1)}]', t)).replace('] ', ']  ', 1)
        m = re.match(r'\[(\d+[ab]):(\d+)\] (MISHNAH|GEMARA|HADRAN): (.*?)\s*\[Sefaria \d+[ab]:\d+\]$', re.sub(r'^\[(MISHNAH|GEMARA|HADRAN)\]\s+(\d+[ab]:\d+) — ', r'[\2] \1: ', t))   # Moed Katan: "[MISHNAH]  2a:1 — Title"
        if m and rs[0][1] == 'b':
            ls = [r[2] for r in rs if r[2]]
            if m.group(1) != a or int(m.group(2)) != len(A['d']) + 1 or 'mk' in A or 'rm' not in A or step < 4 or len(ls) != 1 or not ls[0].endswith('_Shekalim.' + y.group(2).replace(':', '.') if y else f'.{a}.{m.group(2)}'): bad(i, 'segment out of order')
            cur = {'k': m.group(3), 't': m.group(4), 'b': [], 'ph': [], 'fn': None, 'm': []}; A['d'].append(cur); step = 2 if PACK == 'menachot' else 0   # Menachos: a line is its text alone
            if y: cur['y'] = y.group(2)
            if pend: cur['pk'], pend = pend, None   # a perek that begins in the middle of the amud
            continue
        if k == 'BOTTOM-LINE MASKANA & QUICK SUMMARY' and step == 4 and 'mk' not in A: A['mk'] = [f'Daf {a} — Bottom-Line Maskana & Quick Summary', box(i, rs[1:], 'Maskana'), []]; cur = None; continue
        if k in ("HALACHAH L'MA'ASEH", 'HALACHIC SOURCES') and 'mk' in A and 'hl' not in A:
            j = next((j for j, r in enumerate(rs) if '[Akiva Library:' in r[0]), len(rs))
            if any(r[0].strip(' ]|·') and not r[2] or r[3] for r in rs[j + 1:]): bad(i, 'text among the library links')
            A['hl'] = [f"Daf {a} — " + ('Halachic Sources' if k[-1] == 'S' else "Halachah l'Ma'aseh"), [['', '', box(i, rs[1:j], '')[1], [[re.sub(r'^MB (?=\d)', 'Mishnah Berurah ', r[0].strip()), target(re.sub(r'/#/ahs/(\w+)/', r'/#/read/\1/ah/', r[2].replace('/#/mb/', '/#/read/oc/mb/')), r[0].strip())] for r in rs[j:] if r[2]]]]]; continue
        if k == 'MENACHOS HALACHAH' and 'mk' in A and 'hl' not in A: A['hl'] = [f'Daf {a} — Halachic Sources and Rulings', []]; continue
        if k == 'MENACHOS HALACHAH ENTRY' and 'hl' in A:
            rs = fix_runs(f'{a}:hl', rs)
            tl = rs[1][1] == 'b' and not rs[1][2]   # one entry (Daf 13b) has no title, and the closing prayer of the masechta stands last
            if any(r[3] or r[1] == 'b' and r[0].strip() for r in rs[1 + tl:]): bad(i, 'a halachic source')
            A['hl'][1].append([EM(rs[1][0].strip().rstrip(':')) if tl else '', '', EM(''.join(r[0] for r in rs[1 + tl:] if not r[2]).strip()), [[r[0].strip().strip('[]'), target(r[2], r[0].strip())] for r in rs[1 + tl:] if r[2]]]); continue
        if cur is None or pend: bad(i, 'outside every part')
        if step == 4 and rs[0][1] == 'i':   # Moed Katan: what Rashi and Tosafos say on the line, in the file's own words, and the places in the poskim
            if cur['m'] or any(r[2] or r[3] or r[1] != 'i' and r[0].strip(' |') for r in rs): bad(i, 'after the line’s notes')
            for r in rs:
                if r[0].strip(' |'):
                    k, x = (re.fullmatch(r'(Rashi|Rashbam|Rashi / Rashbam|Rivan|Rashi / Rivan|Rabbeinu Gershom|Mefaresh/Rashi|Ran|Tosafos|Korban HaEdah|Penei Moshe|Halachah|Sources|Gemara|Context): (.*)', r[0].strip()) or bad(i, r[0])).groups()
                    for old, new in CORR.get(f'{a}:{len(A["d"])}r', []) if k in ('Halachah', 'Sources') else []:   # places that Akiva approved: corrected before each is opened
                        if x.count(old) != 1 and new not in x: sys.exit(f'correction {a}:{len(A["d"])}r: the file no longer has "{old}" once ({x!r}); see tools/etb_corrections.json')
                        x = x.replace(old, new) if x.count(old) == 1 else x; stats['places under a line corrected'] += 1
                    if k in ('Halachah', 'Sources'): cur['m'] += [[k, places(x)]] if x.strip() else []   # a place Akiva had taken away (corrected to ""): no row; Makkos: the verses of a line with no halachah, under "Sources"
                    else: cur['b'].append([k, EM(x)])
            continue
        if step == 4:
            if cur['m'] or not ROW.match(t): bad(i, 'after the line’s notes')
            cur['m'] = row(i, fix_runs(f'{a}:{len(A["d"])}r', rs) if PACK == 'menachot' else rs); continue
        if HEAD[step] is None: cur['ph'], cur['fn'] = phrases(i, [r for r in rs if r[0].strip() or r[3]]); cur['b'].append(0)
        else:
            if not k.startswith(HEAD[step]): bad(i, f'expected {HEAD[step]}')
            cur['b'].append(box(i, rs[1:], k))
        step += 1
        if PACK == 'menachot' and step == 3: step = 4
    if step < 4 or pend: bad(len(PARS) - 1, 'the file ends in the middle of a line')
    return front, amudim


if PACK == 'avodah-zarah': PARS = [rs for rs in PARS if not ''.join(r[0] for r in rs).strip().startswith('Chapter note:')]   # a line between the perakim that says what the next Mishnah is about: the banner says it
if PACK in AS_YEVAMOS: PARS = as_yevamos()
INLINE = any(re.match(r'Mesechta .* — Daf \d+[ab] \(Amud ', text(rs)) for rs in PARS)
BANDED = INLINE or any(re.match(r"MESECHTA [\w' ]+ — DAF ", text(rs)) for rs in PARS)
ROADMAP = BANDED and any(text(rs).startswith("SHAKLA V'TARYA ROADMAP — DAF ") for rs in PARS) and not any(text(rs).startswith(('Elucidation', "Shakla v'Tarya:")) for rs in PARS)   # the third layout; the others can have a roadmap at each amud too
# amudim on which the file's numbers run one ahead of the app's from this number on (it counts a Rashi that the app's edition does not have there)
AHEAD = {('niddah', 'rashi', '21a'): 5, ('niddah', 'rashi', '31b'): 25, ('niddah', 'rashi', '48a'): 11, ('niddah', 'rashi', '54b'): 9, ('niddah', 'rashi', '64b'): 6}
front, amudim, A, cur, state, pend = [], {}, None, None, '', None
if BANDED: front, amudim = inline() if INLINE else roadmap() if ROADMAP else banded()
for i, rs in enumerate([] if BANDED else PARS):
    t = text(rs).strip()
    if not t: continue
    m = re.match(r'Perek (\d+) — .*•', t)
    if m and not (rs[0][2] or A is None and not rs[0][1]): pend = [x.strip() for x in t.split('•')]; cur = None; continue
    m = re.match(r'Daf (\d+[ab])\s+—\s+(דַּף .*?)\s*\[', t)
    if m:
        a = m.group(1)
        if a in amudim: bad(i, 'amud twice')
        A = amudim[a] = {'p': PACK, 'a': a, 'he': m.group(2).strip(), 'x': [[r[0].strip().strip('[]'), r[2]] for r in rs if r[2] and not APP.match(r[2])], 'd': [], 'notes': {}}
        if pend: A['pk'] = pend; pend = None
        cur = None; state = ''; continue
    if A is None: front.append(rs); continue
    a = A['a']
    m = re.match(r'\[(\d+[ab]):(\d+)\] (MISHNAH|GEMARA):', t)
    if m:
        if m.group(1) != a or int(m.group(2)) != len(A['d']) + 1: bad(i, 'segment out of order')
        ls = [r for r in rs if r[2]]
        if len(ls) != 1 or not ls[0][2].endswith(f'.{a}.{m.group(2)}'): bad(i, 'the segment’s Sefaria link')
        cur = {'k': m.group(3), 't': ''.join(r[0] for r in rs if not r[2])[m.end():].strip(), 'b': [], 'ph': [], 'fn': None, 'm': []}
        A['d'].append(cur); state = 'seg'; continue
    if re.match(rf'Daf {a} Background & Overview:', t): A['bg'] = labelled(i, rs); continue
    if t.startswith("SHAKLA V'TARYA ROADMAP — DAF ") and 'bg' in A and 'rm' not in A and not A['d']: A['rm'] = road_box(i, a, rs); continue
    if re.match(rf'Daf {a} — Bottom-Line Maskana', t): A['mk'] = [t, None, []]; state = 'mk'; continue
    if re.match(rf"Daf {a} — Halachah l'Ma'aseh", t): A['hl'] = [t, []]; state = 'hl'; continue
    if t.startswith('הַדְרָן עֲלָךְ') and '\n' in t and state == 'hl': A['end'] = t.split('\n'); state = 'end'; continue
    if state == 'mk':
        if t.startswith('•'): A['mk'][2].append(E(t[1:].strip()))
        elif not A['mk'][1]: A['mk'][1] = labelled(i, rs)
        else: bad(i, 'in the maskana')
        continue
    if state == 'hl':
        k = next((j for j, r in enumerate(rs) if 'Open in Library' in r[0]), len(rs))
        body = rs[:k]
        if not (body[0][1] == 'b' and body[1][1] == 'i' and all(r[1] == '' and not r[2] for r in body[2:])): bad(i, 'in the halachah')
        if any(r[0].strip(' ·\n|') and not r[2] for r in rs[k + 1:]): bad(i, 'text among the library links')
        A['hl'][1].append([E(body[0][0].strip()), E(body[1][0].strip().rstrip(':').strip()), '<br>'.join(E(text(body[2:]).strip()).split('\n')), links_of(rs[k:])]); continue
    if state != 'seg': bad(i, 'outside every part')
    if HEB.match(re.sub('[^A-Za-zא-ת]', '', t)[:1]):
        ph, fn = phrases(i, rs)
        if cur['ph']: bad(i, 'a second text paragraph')
        cur['ph'], cur['fn'] = ph, fn; cur['b'].append(0); continue
    if ROW.match(t): cur['m'] += row(i, rs); continue
    if not re.match(r"(Concept Background|Shakla v'Tarya|Elucidation & Meforshim Flow)", t): bad(i, 'an unknown note')
    cur['b'].append(labelled(i, rs))

# corrections of the file's Hebrew that Akiva approved (tools/etb_corrections.json: {pack: {"53a:7": [[as the file has it, corrected (, the same two of its English)]]}}; "|" in both starts a new phrase);
# a line that has neither the one nor the other stops the build; a file that is already corrected passes as it is; "59b:rm", "82b:bg" and "77b:mk" are the roadmap, the background and the maskana of an amud, "8b:hl" its halachah, "74b:1e" the English of a line, "56a:5b" a line's boxes, "13b:8t" its title, "13b:8r" its places in the poskim (Moed Katan), "24a:lk" the buttons under a digest, "138b:4k" its label (Mishnah or Gemara) and "20b:n857" a footnote: [as the file has it, corrected];
# "19a:all" the whole amud: [as the file has it, corrected, how many times]; "13b:pk" a perek's heading: the line where it belongs
def fix_box(b, old, new):   # the same box with the words replaced, wherever in it they stand
    return b.replace(old, new) if isinstance(b, str) else type(b)(fix_box(x, old, new) for x in b) if isinstance(b, (list, tuple)) else b
def everywhere(ref, a, old, new, count):   # "19a:all": the words wherever they stand on the amud (its links aside), as many times as they were counted
    A = amudim[a]; plain = lambda x: [y for v in (x.values() if isinstance(x, dict) else x) for y in plain(v)] if isinstance(x, (dict, list, tuple)) else [x]
    k = sum(y.count(old) for y in plain(A) if isinstance(y, str))
    if not k and any(new in y for y in plain(A) if isinstance(y, str)): stats['correction already in the file'] += 1; return
    if k != count: sys.exit(f'correction {ref}: "{old}" stands {k} times, not {count}; see tools/etb_corrections.json')
    fix = lambda x: {i: fix(v) for i, v in x.items()} if isinstance(x, dict) else [fix(v) for v in x] if isinstance(x, list) else tuple(fix(v) for v in x) if isinstance(x, tuple) else x.replace(old, new) if isinstance(x, str) else x
    for i in A: A[i] = fix(A[i])
    stats['words corrected throughout an amud'] += k
def corrected(ref, at, n, old, new):   # the words stand once in at[n], as they are or with their ' and " written as the page writes them
    t = json.dumps(at[n], ensure_ascii=False); q = lambda x: json.dumps(x, ensure_ascii=False)[1:-1]
    if '&#x27;' in t or '&quot;' in t or '&amp;' in t: old, new = next(((f(old), f(new)) for f in (str, html.escape, lambda x: html.escape(x, False)) if q(f(old)) in t or (new and q(f(new)) in t)), (old, new))
    k = t.count(q(old))
    if not k and new and t.count(q(new)): stats['correction already in the file'] += 1; return
    if k != 1: sys.exit(f'correction {ref}: the file no longer has "{old}" once; see tools/etb_corrections.json')
    at[n] = fix_box(at[n], old, new); stats['roadmap, background, note or English corrected'] += 1
for ref, fixes in CORR.items():
    a, n = ref.split(':')
    if a == 'ed': continue   # the title page: below, where the edition is described
    if n[-1] == 'r': continue   # the places under a line: done where they are read, in inline()
    if n == 'lk':   # the buttons under the digest: "MB OC 547" now "MB OC 548" (or "MB OC 131; MB OC 494", two for one), or "" for one whose siman the digest no longer names
        for old, new in fixes:
            if KES:   # its buttons name the section in full ("Even HaEzer 64") and open the Shulchan Aruch; "" is a new button after the others
                ls = amudim[a]['hl'][1][0][3]; k = len(ls) if not old else next((k for k, l in enumerate(ls) if l[0] == old), None); R = {v: k_ for k_, v in SEC_AH.items()}
                if k is None: sys.exit(f'correction {ref}: no button "{old}"; see tools/etb_corrections.json')
                if PACK in ('bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'):   # "Choshen Mishpat 389:1", at its se'if; Yoreh De'ah 297 is two simanim, and the library numbers the second one (on animals) on from 41
                    def to(x):
                        m = re.fullmatch(r'(Aruch HaShulchan, )?(.*) (\d+)(?::(\d+))?( \(animals\))?', x)
                        return target(f"https://akivagutnicki-crypto.github.io/akiva-halachah-library/#/read/{R[m[2]]}/{'ah' if m[1] else 'sa'}/{m[3]}" + (f'/s{int(m[4]) + 40 * bool(m[5])}' if m[4] else ''))
                    ls[k:k + 1] = [[x, to(x)] for x in new.split('; ') if x]; stats['buttons under a digest corrected'] += 1; continue
                ls[k:k + 1] = [[x, target('https://akivagutnicki-crypto.github.io/akiva-halachah-library/#/read/' + ('oc/mb/' if x.startswith('Orach') else R[x.rsplit(' ', 1)[0]] + '/sa/') + x.rsplit(' ', 1)[1])] for x in new.split('; ') if x]; stats['buttons under a digest corrected'] += 1; continue
            ls = amudim[a]['hl'][1][0][3]; k = next((k for k, l in enumerate(ls) if l[0] == old), None)
            if k is None: sys.exit(f'correction {ref}: no button "{old}"; see tools/etb_corrections.json')
            to = lambda w, sec, si: target(f'https://akivagutnicki-crypto.github.io/akiva-halachah-library/#/read/{sec.lower()}/{dict(MB="mb", AHS="ah")[w]}/{si}')
            ls[k:k + 1] = [[x, to(*x.split())] for x in new.split('; ') if x]; stats['buttons under a digest corrected'] += 1
        continue
    if n[0] == 'n' or n == 'all': continue   # a footnote or the whole amud: below, once the notes are in
    if n == 'pk':   # a perek that begins in the middle of the amud before: its heading goes to the line where it begins
        b, i = fixes.split(':'); s = amudim[b]['d'][int(i) - 1]
        if 'pk' in s and 'pk' not in amudim[a]: stats['correction already in the file'] += 1; continue
        s['pk'] = amudim[a].pop('pk'); stats['perek heading moved'] += 1; continue
    if n in ('bg', 'rm', 'mk', 'hl') or n[-1] in 'ebtk':
        for old, new in fixes: corrected(ref, *((amudim[a], n) if n in amudim[a] else (amudim[a]['d'][int(n[:-1]) - 1], {'e': 'ph', 'b': 'b', 't': 't', 'k': 'k'}[n[-1]])), old, new)
        continue
    ph = amudim[a]['d'][int(n) - 1]['ph']
    if isinstance(fixes, dict):   # a line that was filled in: "was", its Hebrew in the file; "ph", its phrases now: 3 (the file's third as it is), [3, Hebrew or null, English or null] (the third, reworded),
        now = ' | '.join(html.unescape(re.sub('<[^>]+>', '', p[0])) for p in ph)   # or [0, Hebrew, English(, [[3, 1]])] (words the file left out; the second mark of its third phrase stands there)
        if now != fixes['was']:
            want = [x if isinstance(x, list) else [x, None, None] for x in fixes['ph']]
            if len(want) == len(ph) and all(not x[1] or x[1] == p[0] for x, p in zip(want, ph)): stats['correction already in the file'] += 1; continue
            sys.exit(f'correction {ref}: the file no longer reads as it did; see tools/etb_corrections.json')
        was = [[p[0], p[1], list(p[2])] for p in ph]; ph[:] = []; gone = collections.defaultdict(set)
        for x in fixes['ph']:
            for q, i in (x[3] if isinstance(x, list) and len(x) > 3 else []): gone[q].add(i)
        for x in fixes['ph']:
            q, h, e, *t = x if isinstance(x, list) else (x, None, None)
            if q: p = was[q - 1]; ph.append([h or p[0], e or p[1], [m for i, m in enumerate(p[2]) if i not in gone[q]]])
            else: ph.append([h, e, [was[k - 1][2][i] for k, i in (t[0] if t else [])]]); stats['phrases added by corrections'] += 1
        stats['lines filled in'] += 1; continue
    for old, new, *eng in fixes:   # with words added to the Hebrew: the English as the file has it, and with those words
        hit = [p for p in ph if old in p[0]]
        if (not hit or old in new) and any(new in p[0] for p in ph): stats['correction already in the file'] += 1; continue
        if len(hit) != 1 or hit[0][0].count(old) != 1: sys.exit(f'correction {ref}: the file no longer has "{old}" once; see tools/etb_corrections.json')
        if eng:
            if hit[0][1].count(eng[0]) != 1: sys.exit(f'correction {ref}: the file no longer has "{eng[0]}" once; see tools/etb_corrections.json')
            hit[0][1] = hit[0][1].replace(*eng)
        hit[0][0] = hit[0][0].replace(old, new); stats['corrected'] += 1
        if '|' in hit[0][0]:   # words added as phrases of their own: "|" parts them in the Hebrew and in the English; the marks stay with the first
            hs, es = hit[0][0].split('|'), hit[0][1].split('|')
            if len(hs) != len(es) or not all(x.strip() for x in hs + es): sys.exit(f'correction {ref}: the Hebrew and the English part into different phrases')
            k = next(j for j, p in enumerate(ph) if p is hit[0]); hit[0][0], hit[0][1] = hs[0].strip(), es[0].strip()
            ph[k + 1:k + 1] = [[h.strip(), e.strip(), []] for h, e in zip(hs[1:], es[1:])]; stats['phrases added by corrections'] += len(hs) - 1

for A in amudim.values():
    for h in A['hl'][1] if A.get('hl') else []:
        if isinstance(h[3], tuple): h[3] = digest(h[3][0], html.unescape(re.sub('<[^>]+>', '', h[2])), h[3][1])

def numbered(a, ln, s):
    """Zevachim: its [Rashi] and [Tosafos] links open the amud alone, and its labels are the opening words in Latin letters without vowels. The marks of a line are
    the line's dibburim in order; the row under it lists each of them, by its number and its opening words in the app's English."""
    clean = lambda x: re.sub(r"^\w+(?: d\.h\.|:)\s*(?:(?:Matni|mtny|Mtni|Gem|gm|Gm)[.']*\s+)?", 'Rashi: ', x)
    for kind, K in (('rashi', 'Rashi'), ('tosafos', 'Tosafos')):
        here = f'#/{kind}/{PACK}/{a}'; mine = lambda u: APP.match(u) and APP.match(u).group(1).startswith(f'#/{kind}/') and (APP.match(u).group(1) == here or sys.exit(f'{a}:{ln}: a mark of another amud'))
        ms = [l for p in s['ph'] for l in p[2] if mine(l[0])]; rw = next((m for m in s['m'] if m[0] == K), None); ls = [l[0] for l in rw[1] if mine(l[1])] if rw else []
        if not ms and not ls: continue
        D = dibburim(kind, a)
        if not D:   # an amud whose Rashi the app's edition lacks: Sefaria's text of it
            if len(ms) != len(ls) or any(f'{a}:{ln} (#{j})' not in x for j, x in enumerate(ls, 1)): sys.exit(f'{a}:{ln}: marks with no dibburim')
            for j, l in enumerate(ms, 1): l[0] = f'{K} on {BOOK["t"]} {a}:{ln}:{j}'
            rw[1][:] = [[f'{K} {a}:{ln}:{j}', f'r:{l[0]}|https://www.sefaria.org/{l[0].replace(" ", "_").replace(f"_{a}:", f".{a}.").replace(":", ".")}'] for j, l in enumerate(ms, 1)]; stats['a Rashi the app lacks: opens Sefaria'] += len(ms); continue
        by = [i for i, d in enumerate(D, 1) if d['l'] == ln], [i for i, d in enumerate(D, 1) if f' {a}:{ln}:' in d['r']]
        on = next((x for x in (by[0], by[1], sorted({*by[0], *by[1]})) if len(x) == len(ms)), None)
        if on is None: log.append(('marks and comments differ', f'{a}:{ln}', kind, len(ms), ls, by)); stats[f'{kind}: marks and comments differ'] += 1; on = sorted({*by[0], *by[1]}) or [n for x in ls for v, n in [max((fits(clean(x), d), -i) for i, d in enumerate(D, 1))] for n in [-n] if v >= .45] or [min(range(1, len(D) + 1), key=lambda i: (abs(D[i - 1]['l'] - ln), i))]; log[-1] += (on,); on = (on + [on[-1]] * len(ms))[:len(ms)]
        if on == by[1] != by[0]: stats[f'{kind} mark on Sefaria’s own line of the dibbur'] += len(on)
        for j, x in enumerate(ls):   # what the file's labels say, against the dibburim they are taken for
            if '(' in x and re.search(r'\d+[ab]:\d+', x): continue
            v = max((fits(clean(x), D[n - 1]) for n in on), default=0)
            if v < .5: log.append(('label', f'{a}:{ln}', kind, x, [D[n - 1]['h'] for n in on], round(v, 2))); stats[f'{kind} label unlike every comment of its line'] += 1
        for l, n in zip(ms, on): l[0] = dib_url(kind, a, n)
        if not rw: rw = [K, []]; s['m'].insert(0, rw)
        name = lambda n: f"{K} {n}: " + (lambda e: e if len(e) < 90 else e[:85].rsplit(' ', 1)[0] + ' …')(re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', D[n - 1]['e']))).strip())
        rw[1][:] = [[name(n), dib_url(kind, a, n)] for n in dict.fromkeys(on)]; stats[f'{kind} marks given their numbers'] += len(ms)


def kinds():
    """Berachos: nothing in the headings tells a line of Mishnah from the Gemara. The text does: a Mishnah runs from its opening (the masechta's first line, a new perek's, or the word matnisin) to the word gemara."""
    k = 'MISHNAH'
    for a, A in amudim.items():
        T = readgz(ROOT / f'data/texts/{PACK}/{a}.json.gz')['s']   # its own opening tells the Mishnah's "matnisin" from the Gemara's ("matnisin is not like this Tanna")
        for i, s in enumerate(A['d']):
            h = NIK.sub('', s['ph'][0][0]); k = 'MISHNAH' if 'pk' in s or i == 0 and 'pk' in A or h.startswith('מתניתין') and not re.sub('<[^>]+>|[^א-ת״׳ <>]', '', T[i][0]).strip().startswith('מתניתין') else 'GEMARA' if h.startswith(('גמרא', 'הדרן')) else k; s['k'] = k
            stats['line of ' + k.capitalize()] += 1


OWN_LINE = {'berakhot': {('tosafos', '20b', 1): 5, ('tosafos', '50a', 2): 18, ('tosafos', '54a', 5): 1, ('rashi', '62a', 21): 14},
            'shabbat': {('rashi', '62b', 2): 3, ('rashi', '70a', 19): 6, ('rashi', '141a', 9): 5, ('tosafos', '147b', 1): 5},
            'eruvin': {('rashi', '9a', 26): 13, ('rashi', '17a', 7): 5, ('rashi', '17a', 8): 5, ('rashi', '41b', 29): 25, ('rashi', '42b', 12): 4, ('rashi', '45a', 23): 20, ('rashi', '49b', 12): 8, ('rashi', '49b', 17): 12, ('rashi', '52b', 11): 11, ('rashi', '62a', 5): 5, ('rashi', '66b', 18): 13, ('rashi', '67b', 13): 9, ('rashi', '71b', 5): 6, ('rashi', '71b', 8): 8, ('rashi', '76a', 4): 3, ('rashi', '76b', 4): 1, ('rashi', '83a', 29): 16, ('rashi', '85b', 21): 16, ('rashi', '91a', 4): 1, ('rashi', '92a', 9): 4, ('rashi', '93a', 39): 16, ('rashi', '94b', 10): 9, ('rashi', '100b', 29): 23, ('rashi', '103b', 24): 12, ('tosafos', '15b', 3): 5, ('tosafos', '32b', 5): 9, ('tosafos', '47a', 1): 18},
            'pesachim': {('rashi', '14a', 11): 7, ('rashi', '24a', 5): 4, ('rashi', '27a', 16): 9, ('rashi', '32b', 2): 3, ('rashi', '36b', 9): 11, ('rashi', '43a', 14): 14, ('rashi', '51a', 4): 2, ('rashi', '59a', 10): 9, ('rashi', '63b', 14): 10, ('rashi', '66b', 18): 11, ('rashi', '72a', 8): 5, ('rashi', '73a', 10): 6, ('rashi', '76a', 9): 6, ('rashi', '76b', 9): 6, ('rashi', '77b', 10): 8, ('rashi', '82a', 18): 12, ('rashi', '89b', 3): 3, ('rashi', '90b', 13): 15, ('rashi', '92b', 12): 7, ('rashi', '96b', 17): 11, ('tosafos', '41b', 3): 5, ('tosafos', '42a', 1): 2, ('tosafos', '44b', 5): 16, ('tosafos', '78a', 2): 3, ('tosafos', '87a', 1): 3, ('rashbam', '101a', 2): 3, ('rashbam', '110a', 14): 8, ('rashbam', '111b', 12): 3, ('rashbam', '112a', 10): 9, ('rashbam', '117b', 4): 4, ('rashi', '97a', 4): 3, ('rashi', '97a', 10): 6, ('tosafos', '45a', 2): 3, ('tosafos', '45a', 4): 7, ('rashbam', '110b', 7): 3, ('rashbam', '110b', 22): 12},
            'sukkah': {('rashi', '16b', 11): 6, ('rashi', '27a', 9): 9, ('tosafos', '44a', 4): 11},
            'rosh-hashanah': {('rashi', '6a', 1): 2, ('rashi', '12b', 2): 2, ('rashi', '13a', 4): 3, ('rashi', '16a', 24): 10, ('rashi', '20a', 34): 17},
            'taanit': {('rashi', '20b', 13): 14},
            'megillah': {('rashi', '7b', 2): 3}}.get(PACK, {})   # comments that the app's edition has on another line than the words they open with


def stands(h, p):
    """How well a comment's opening words stand in a phrase, 0 to 1 (vavs and yuds aside)"""
    w = lambda x: [re.sub('[וי]', '', y) or y for y in re.sub('[^א-ת ]', ' ', NIK.sub('', html.unescape(re.sub('<[^>]+>', '', x))).replace('־', ' ')).split() if y not in ('וכו', 'וכולי', 'וכוליה', 'כו', 'מתניתין', 'גמרא')]
    h, p = w(h)[:7], w(p); H = ''.join(h); best = 0
    if not h or not p: return 0
    for k in range(len(p)): best = max(best, sum(x == y for x, y in zip(h, p[k:])) / len(h), .95 * difflib.SequenceMatcher(None, H, ''.join(p[k:k + len(h)]), autojunk=False).ratio())
    for n in range(min(len(h), 4), 1, -1):   # a long opening that runs on past the phrase
        if any(p[k:k + n] == h[:n] for k in range(len(p))): best = max(best, .6 + .1 * n if n < len(h) else 1)
    return best


def at_words(a, A):
    """Berachos: every comment that the file marks on the amud gets its mark once, at the phrase its opening words stand in, on its own line. A mark whose
    comment is marked already goes to a comment of its line that has no mark yet; where there is none, it is left out."""
    for kind in ('rashi', 'tosafos', 'rashbam', 'ran'):
        D = dibburim(kind, a); line = lambda n: OWN_LINE.get((kind, a, n), D[n - 1]['l']); used, spare, lab = {}, [], ''
        for ln, s in enumerate(A['d'], 1):
            for j, p in enumerate(s['ph']):
                for l in p[2]:
                    k, am, n = dib_of(l[0]) or sys.exit(f'{a}:{ln}: a mark that is no dibbur: {l}')
                    if k != kind: continue
                    if am != a and PACK == 'yoma' and 1 <= n <= len(dibburim(kind, am)):   # Yoma: a comment of the amud before, marked where its words run on (13b): it keeps its place on its own amud
                        p[2].remove(l); stats[f'{kind} mark of another amud left out'] += 1; log.append(f'{a}:{ln}: {kind} {am}/{n} is marked here; left out (it stands on {am})'); continue
                    if am != a or not 1 <= n <= len(D): sys.exit(f'{a}:{ln}: no such dibbur: {l}')
                    lab = l[1]
                    if n in used: spare.append((ln, j, n))
                    else: used[n] = (ln, j)
        if PACK == 'nedarim':   # the file has a comment on the line of its Sefaria ref, which for the Ran is not always the app's line: the line whose words it opens with, the file's where both have them
            for n, (ln, j) in used.items():
                f = lambda i: max(stands(D[n - 1]['h'], p[0]) for p in A['d'][i - 1]['ph'])
                if ln != D[n - 1]['l'] and f(D[n - 1]['l']) <= f(ln) + .05: OWN_LINE[kind, a, n] = ln; stats[f'{kind} comment on another line than the app has it'] += 1
        for ln, j, n in spare:
            x = next((x for x in range(1, len(D) + 1) if x not in used and line(x) == ln), None)
            if x: used[x] = (ln, j); stats[f'{kind} mark of a comment marked already: opens one of its line that had none'] += 1
            else: stats[f'{kind} mark of a comment marked already: left out'] += 1; log.append(('left out', f'{a}:{ln}', kind, n, D[n - 1]['h']))
        stats[f'{kind} comments with no mark in the file'] += len(D) - len(used)
        for s in A['d']:
            for p in s['ph']: p[2] = [l for l in p[2] if dib_of(l[0])[0] != kind]
        for ln, s in enumerate(A['d'], 1):
            on = [n for n in sorted(used) if line(n) == ln]; best = {0: (0, [])}   # the comments of a line go in the order of its words
            for n in on:
                nx = {}
                for last, (v, at) in best.items():
                    for j in range(last, len(s['ph'])):
                        w = v + stands(D[n - 1]['h'], s['ph'][j][0])
                        if j not in nx or w > nx[j][0] + 1e-9: nx[j] = (w, at + [j])
                best = nx
            at = max(best.values(), key=lambda x: x[0])[1]
            for n, j in zip(on, at):
                was = used[n]; f = stands(D[n - 1]['h'], s['ph'][j][0]); stats[f'{kind} mark ' + ('where the file has it' if was == (ln, j) else 'moved to its words, on its line' if was[0] == ln else 'moved to its words, from another line')] += 1
                if f < .55: log.append(('words not found', f'{a}:{ln}', kind, n, D[n - 1]['h'], s['ph'][j][0], round(f, 2)))
                s['ph'][j][2].append([dib_url(kind, a, n), re.sub(r'\d+$', str(n), lab)])   # "Rashi 13": by its own number


if PACK in ('berakhot', 'shabbat', 'eruvin', 'pesachim', 'sukkah', 'beitzah', 'rosh-hashanah', 'taanit', 'megillah', 'moed-katan', 'chagigah', 'yevamot', 'ketubot', 'nedarim', 'nazir', 'sotah', 'gittin', 'bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot', 'avodah-zarah', 'horayot', 'menachot'):
    if not INLINE: kinds()   # Megillah's headings name each line Mishnah or Gemara
    for a, A in amudim.items(): at_words(a, A)
    if INLINE:   # the row under a line lists the marks as they now stand in it
        for a, A in amudim.items():
            for s in A['d']:
                own = [m for m in s['m'] if m[0] in ('Halachah', 'Sources')]; was = {dib_of(l[1]) for _, ls in s['m'] for l in ls if l[1]} - {None}; marks = [l[0] for p in s['ph'] for l in p[2]]
                s['m'] = [[K, [[f'{K} {a}:{dib_of(u)[2]}', u] for u in sorted({u for u in marks if dib_of(u)[0] == kind}, key=lambda u: dib_of(u)[2])]] for kind, K in ((('rashi', 'Mefaresh'), ('ran', 'Ran')) if PACK == 'nedarim' else (('rashi', 'Rashi'),) * (any('/rashi-' in u for u in marks) or s['b'][-2][0] == 'Rashi') + (('rashbam', 'Rashbam'),) * (any('/rashbam-' in u for u in marks) or s['b'][-2][0] == 'Rashbam') if PACK == 'bava-batra' else (('rashi', 'Mefaresh' if PACK == 'nazir' else 'Rashi'),)) + (('tosafos', 'Tosafos'),) if any(dib_of(u)[0] == kind for u in marks)] + own
                stats['rows of links that changed with the marks'] += was != {dib_of(u) for u in marks}

if ROADMAP and any(APP.match(l[0]) and APP.match(l[0]).group(1) == f'#/rashi/{PACK}/{a}' for a, A in amudim.items() for s in A['d'] for p in s['ph'] for l in p[2]):
    for a, A in amudim.items():
        for ln, s in enumerate(A['d'], 1): numbered(a, ln, s)

# the links of each segment, and its note
if YER:   # its marks are the comments of the Korban HaEdah and the Penei Moshe (KE 3: the third on the line), which open in the library from Sefaria
    MK = ROOT / 'tools/etb_shekalim_marks.json'; MK = json.loads(MK.read_text()) if MK.exists() else {}   # {"1:1:1": {"KE": [the phrase (from 1) of each comment], "PM": [...]}}: the words that each comment is on
    all_y = [f'{h.replace("-", ":")}:{k}' for h in BOOK['ch'] for k in range(1, len(readgz(ROOT / f'data/texts/{PACK}/{h}.json.gz')['s']) + 1)]
    if [s['y'] for A in amudim.values() for s in A['d']] != all_y: sys.exit('the lines are not those of the Yerushalmi, in order')
    at_y = {s['y']: s for A in amudim.values() for s in A['d']}; put = []
    for a, A in amudim.items():
        for ln, s in enumerate(A['d'], 1):
            marks = [l for p in s['ph'] for l in p[2]]; seen_ = collections.Counter()
            for l in marks:
                w, n = re.fullmatch(r'(KE|PM) (\d+)', l[1]).groups(); r = f'{dict(KE="Korban HaEdah", PM="Penei Moshe")[w]} on {BOOK["t"]} {s["y"]}'; seen_[w] += 1
                k = int(l[0].rsplit('.', 1)[1])   # its number on the line: the labels count through the amud
                if ref_of(l[0]) != f'{r}:{k}' or k != seen_[w]: sys.exit(f'{a}:{ln}: a mark that is not its line’s: {l}')
                l[:] = [4 if w == 'KE' else 5, s['y'], f'{r}:{k}', f'{w} {k}']; stats[w + ' marks'] += 1
            to = MK.get(s['y'])
            if to and s['ph']:
                if {w: len(v) for w, v in to.items() if v} != dict(seen_) or any(not 1 <= p <= len(at_y[y]['ph']) for v in to.values() for x in v for y, p in [x if isinstance(x, list) else (s['y'], x)]): sys.exit(f'{a}:{ln}: tools/etb_shekalim_marks.json has other marks: {to} {dict(seen_)}')
                for p in s['ph']: p[2] = []
                for l in marks: x = to[l[3][:2]][int(l[3][3:]) - 1]; put.append((*(x if isinstance(x, list) else (s['y'], x)), l))   # [another line, its phrase]: a comment that Sefaria has under the line beside its own
                stats['marks set at their words'] += len(marks)
            if s['fn']: A['notes'][s['fn']] = note_html(FOOT[s['fn']], a, ln); stats['notes'] += 1
    for y, p, l in put: at_y[y]['ph'][p - 1][2].append(l)
LINES = json.loads((ROOT / 'tools/etb_lines.json').read_text()).get(PACK, {})   # {"2a:4": {"Horayot 8a": 14}}: the line that a link to a whole daf means, read in the Gemara there
for a, A in amudim.items() if not YER else ():
    if [len(A['d'])] != [len(NL.gemara(PACK, a))]: sys.exit(f'{a}: {len(A["d"])} segments, the Gemara has {len(NL.gemara(PACK, a))} lines')
    for ln, s in enumerate(A['d'], 1):
        q = collections.defaultdict(list)   # url -> the places its labels name, in order: the same for the text's own marks
        for lab, ls in s['m']:
            for kind in KINDS:
                mine = [(l, m) for l in ls if l[1] for m in [dib_of(l[1])] if m and m[0] == kind and not (BANDED and m[1] != a and m[2] <= len(dibburim(kind, m[1])))]
                for l, m in mine:
                    far = beyond(kind, m[1], m[2])
                    if far: q[l[1]].append(far); l[1] = f"r:{far}|https://www.sefaria.org/" + far.replace(' ', '_').replace(':', '.').replace(f"_{m[1]}.", f".{m[1]}."); stats['a Rashi the app lacks: opens Sefaria'] += 1
                mine = [(l, m) for l, m in mine if l[1][0] != 'r']
                for (l, m), n in zip(mine, place(kind, a, ln, [(m[1], m[2], l[0]) for l, m in mine]) if mine else []):
                    q[l[1]].append(n)
                    l[1] = dib_url(kind, m[1], n) if n else ''
            for l in ls:
                if not l[1]: continue
                if l[1].startswith('http'): l[1] = target(l[1], l[0])
                m = re.match(r'r:([^|]*\d[ab])\|', l[1]); to = m and LINES.get(f'{a}:{ln}', {}).get(m.group(1))
                if to: l[1] = f'r:{m.group(1)}:{to}|{l[1].split("|", 1)[1]}.{to}'; stats['whole-daf source under a line: opens its line'] += 1
        if ROADMAP:   # its marks are the numbers of the app's own dibburim
            for p in s['ph']:   # Yoma: a comment of the amud before, marked where its words run on, keeps its place on its own amud
                for l in [l for l in p[2] if PACK == 'yoma' and dib_of(l[0]) and dib_of(l[0])[1] != a]:
                    p[2].remove(l); stats['mark of another amud left out'] += 1; log.append(f'{a}:{ln}: {l[1]} is marked here; left out (it stands on its own amud)')
            for l in (l for p in s['ph'] for l in p[2]):
                if l[0].startswith('Rashi on '): l[:] = [0, a, l[0], l[1]]; continue
                k, am, n = dib_of(l[0]) or sys.exit(f'{a}:{ln}: a mark that is no dibbur: {l}'); D = dibburim(k, am)
                if n >= AHEAD.get((PACK, k, am), 10 ** 6): n -= 1; stats[f'{k} mark whose number runs one ahead'] += 1
                if am != a or not 1 <= n <= len(D): sys.exit(f'{a}:{ln}: no such dibbur: {l}')
                stats[f'{k} mark ' + ('on its line' if D[n - 1]['l'] == ln else 'to a dibbur of another line')] += 1
                l[:] = [MARK[k], am, n, l[1]]
            for f in [x for p in s['ph'] for x in (p[3] if p[3:] else [])] + ([s['fn']] if s['fn'] else []):
                A['notes'][f] = note_html(FOOT[f], a, ln); stats['notes'] += 1
            continue
        marks = {l[0] for p in s['ph'] for l in p[2]}
        free = [u for u in q if u not in marks and re.search(r'/(rashi|tosafos)/', u)]; lost = [u for u in marks if not q.get(u)]
        if s['m'] and len(free) == len(lost) == 1:   # one mark and one label whose links differ: they are each other's
            q[lost[0]] = q[free[0]]; stats['mark joined to the label left over on its line'] += 1; log.append(('joined', f'{a}:{ln}', lost[0], free[0], q[lost[0]]))
        for u, n in unlabelled(a, ln, s['ph'], q): q[u].append(n)
        for p in s['ph']:
            for l in p[2]:
                m = dib_of(l[0])
                if m and not q[l[0]] and not s['m'] and 1 <= m[2] <= len(dibburim(m[0], m[1])):   # a line with no row of links: the mark's own number
                    q[l[0]].append(m[2]); stats['mark with no row of links under it: kept'] += 1; log.append(('mark alone', f'{a}:{ln}', l[0]))
                if not m or not q[l[0]]: sys.exit(f'{a}:{ln}: a mark with no label below: {l}')
                n = q[l[0]].pop(0) if len(q[l[0]]) > 1 else q[l[0]][0]
                l[:] = [MARK[m[0]], m[1], n, l[1]]
        if s['fn']:
            if s['fn'] not in FOOT: sys.exit(f'note {s["fn"]} missing')
            A['notes'][s['fn']] = note_html(FOOT[s['fn']], a, ln); stats['notes'] += 1; stats['notes with links'] += '<a ' in A['notes'][s['fn']]

for ref, fixes in CORR.items():
    a, n = ref.split(':')
    if n[0] == 'n':
        for old, new in fixes: corrected(ref, amudim[a]['notes'], n[1:], old, new)
    elif n == 'all':
        for x in fixes: everywhere(ref, a, *x)

# ---------- the title page and the contents tables ----------
if not INLINE and any(len(rs) > 1 and 'TALMUD BAVLI — MESECHTA' in text(rs) for rs in front):   # Zevachim: each run of the title page is a line of it; the file's version tag and notes on how it was made are left off
    front = [[(x, *r[1:])] for rs in front for r in rs for x in (r[0].split(' — ') if r[0].startswith('TALMUD BAVLI — ') else [re.sub(r' \(v[\d_]+[A-Z_]*\)$|Zero-Steinsaltz | \(Zero Robotic Source Labels\)| & Single Em-Dash Delimiters', '', r[0]).replace('Nikkud, Expanded', 'Nikkud & Expanded')])]
if not INLINE and text(front[0]).count('\n') > 5:   # Berachos: the title page is one paragraph, a line to a run; the tags on how the file was made are left off
    front[:1] = [[(x.strip(), *r[1:])] for r in front[0] for x in [re.sub(r'COMPLETE UNIFIED MASTER EDITION · | \(v2\.2 Gold Clean[^)]*\)| \(hebrew-interlinear-v2\)|Zero-Steinsaltz |125/125 |312/312 |207/207 |240/240 |110/110 |78/78 |67/67 |59/59 ', '', r[0])]]
ft = [text(r).strip() for r in front] if not INLINE else []
if not BANDED: edition = {'title': next(t for t in ft if LAT.match(t) and 'Talmud Bavli' in t), 'he': ft[0], 'sub': ft[2], 'about': [x for x in ft[3].split('\n')]}
def rows(head):
    c0 = ft.index(head[0]); w = len(head); out = []
    if ft[c0:c0 + w] != head: sys.exit('contents table: ' + str(ft[c0:c0 + w]))
    for k in range(c0 + w, len(ft) - w + 1, w):
        if not re.match(r'(Perek|Section) ', ft[k]): break
        out.append(ft[k:k + w - 1])
    return out
if INLINE:
    ft = [x for rs in front if isinstance(rs[0], tuple) for x in [text(rs).strip()] if not x.startswith('PERAKIM OF MESECHTA ')]; pk = [x for x in front if isinstance(x[0], str)]
    if len(ft) != 4 or not pk: sys.exit(f'the title page: {ft}')
    edition = {'title': 'Talmud Bavli: ' + ' '.join(w.capitalize() for w in re.sub(r' \(.*', '', ft[1].split(' — ')[1]).split()), 'he': ft[0], 'sub': ft[2].split(' • ', 1)[1], 'about': [ft[2].split(' • ', 1)[0]] + ft[3].split(' • '), 'perakim': pk, 'sections': []}
elif BANDED:
    ft = [x for x in ft if x]; h, e = ft.index('Perek'), next(k for k, x in enumerate(ft) if x.startswith('MESECHTA '))
    edition = {'title': ' '.join(w.capitalize() for w in f'{ft[e - 1]}: {ft[e]}'.split()), 'he': ' — '.join(x for x in ft[:e] if HEB.match(x) and x[0] in 'תמ'), 'sub': next(x for x in ft if x.startswith('Daf ')),
               'about': [ft[e + 1]] + [x[1:].strip() if x[0] == '•' else x for x in ft[:h] if x[0] == '•' or x.startswith(('Note: ', 'Complete Rashi', 'Complete Mefaresh'))]}
    if [x.title() for x in ft[h:h + 4]] not in (['Perek', 'English Title', 'Hebrew Title', 'Daf Range'], ['Perek', 'Perek Name', 'Hebrew Title', 'Daf Range']): sys.exit('contents table: ' + str(ft[h:h + 4]))   # Yoma: 'Perek name'
    edition['perakim'] = [[f'{ft[k]} — {ft[k + 1]}', ft[k + 2], 'Daf ' + ft[k + 3]] for k in range(h + 4, len(ft) - 3, 4) if ft[k].startswith('Perek ')]
    edition['sections'] = [list(m.groups()) for m in (re.fullmatch(r'(Section \w+) — (Daf .*?\)): (.*)', x) for x in ft) if m] \
        or [[f'{m[1]} — {m[2]}', m[3], m[4]] for m in (re.fullmatch(r'(Part \w+) — (.*?) \((Daf [^()]*)\): (.*)', x) for x in ft) if m]   # Tamid is set out in two parts
else:
    edition['perakim'] = rows(['Perek', 'פֶּרֶק', 'Daf Range', 'Amudim / Segs', 'Library'])
    edition['sections'] = rows(['Section', 'Daf Range', 'Perakim Covered', 'Segs / Phrases / Links', 'Start Link'])

if PACK == 'yoma' and edition.get('sub') == 'Daf range':   # Yoma: the contents table's heading was taken for the subtitle
    edition['sub'] = f"Daf {next(iter(amudim))}–{list(amudim)[-1]} · All {len(edition['perakim'])} Perakim ({len(amudim)} Amudim)"
if PACK == 'horayot':   # the file's note on its "Rashi", which stands before the first amud: also at the head of 2a, where the reader begins
    _n = next(x for x in edition['about'] if x.startswith('In this edition, "Rashi"'))
    amudim['2a']['bg'][1] = '<b>Note on this edition:</b> ' + EM(_n) + '<br>' + amudim['2a']['bg'][1]
seg = sum(len(A['d']) for A in amudim.values()); phr = sum(len(s['ph']) for A in amudim.values() for s in A['d'])
if PACK == 'menachot':
    for key in CORR:
        if key.endswith(('hl', 'r')) and ':' in key:
            for j, _ in enumerate(CORR[key]):
                if (key, j) not in USED: sys.exit(f'correction {key} #{j + 1}: not found in the file; see tools/etb_corrections.json')
print(f'{PACK}: {len(amudim)} amudim, {seg} segments, {phr} phrases'); print(json.dumps(stats, ensure_ascii=False, indent=1)); print(sum(len(A['hl'][1]) for A in amudim.values() if A.get('hl')), 'halachah boxes;', json.dumps(edition, ensure_ascii=False)) if DRY else 0
Path(f'/tmp/etb_log_{PACK}.json').write_text(json.dumps(log, ensure_ascii=False, indent=0))
for old, new in CORR.get('ed:he', []):
    if edition['he'].count(old) != 1 and new not in edition['he']: sys.exit(f'correction ed:he: the title page no longer has "{old}" once; see tools/etb_corrections.json')
    edition['he'] = edition['he'].replace(old, new); stats['title page corrected'] += 1
for old, new in CORR.get('ed:pk', []):   # a perek's name, in the contents and at its place
    at_ = [x for x in edition['perakim'] + [x['pk'] for A in amudim.values() for x in (A, *A['d']) if x.get('pk')] if x[0].endswith('— ' + old)]
    if len(at_) != 2 and not any(x[0].endswith('— ' + new) for x in edition['perakim']): sys.exit(f'correction ed:pk: the perek "{old}" stands {len(at_)} times; see tools/etb_corrections.json')
    for x in at_: x[0] = x[0].replace(old, new); stats['name of a perek corrected'] += 1
if YER: edition['title'] = edition['title'].replace('Talmud Bavli', 'Talmud Yerushalmi')
if set(amudim) - set(BOOK['ch']) and not YER: sys.exit('amudim the Gemara does not have')
for a in MORE:   # what the app has no page for opens Sefaria's text
    D = dibburim('rashi', a); n0 = len(readgz(ROOT / f'data/tos/rashi-{PACK}/{a}.json.gz')['d']); url = lambda r: 'https://www.sefaria.org/' + r.replace(' ', '_').replace(f'_{a}:', f'.{a}.').replace(':', '.')
    for s in amudim[a]['d']:
        for p in s['ph']:
            for l in p[2]:
                if l[0] == 0 and isinstance(l[2], int) and l[2] > n0: l[2] = D[l[2] - 1]['r']; stats['a Rashi the app lacks: opens Sefaria'] += 1
        for _, ls in s['m']:
            for l in ls:
                m = re.fullmatch(rf'#/rashi/rashi-{PACK}/{a}/(\d+)', l[1] or '')
                if m and int(m[1]) > n0: r = D[int(m[1]) - 1]['r']; l[1] = f'r:{r}|{url(r)}'
if MORE: print('Rashis that open Sefaria:', stats['a Rashi the app lacks: opens Sefaria'])
if DRY: sys.exit()
import etb_standard; etb_standard.apply(PACK, amudim)   # the Kiddushin standard: rows of commentary buttons named by their dibbur hamaschil, and the sources at the end of each note
out = ROOT / f'data/etb/{PACK}'; out.mkdir(parents=True, exist_ok=True)
for f in out.glob('*.json.gz'): f.unlink()
for a, A in amudim.items():
    (out / f'{a}.json.gz').write_bytes(gzip.compress(json.dumps(A, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
ixf = ROOT / 'data/etb/index.json'
ix = json.loads(ixf.read_text()) if ixf.exists() else {'books': []}
ix['books'] = [b for b in ix['books'] if b['p'] != PACK] + [{'p': PACK, 'n': edition['title'].split('Mesechta ')[-1] + (' (Yerushalmi)' if YER else ''), **({'y': {h: [f'{a}/{i}' for a, A in amudim.items() for i, s in enumerate(A['d'], 1) if s['y'].rsplit(':', 1)[0] == h.replace('-', ':')] for h in BOOK['ch']}} if YER else {}), 'he': BOOK['he'], 'g': BOOK['g'], 'segs': seg, 'phr': phr,
    'amudim': [[a, len(A['d'])] + ([pk[0]] if pk else []) for a, A in amudim.items() for pk in [[x['pk'] for x in (A, *A['d']) if x.get('pk')]]], 'ed': edition, 'src': Path(DOCX).name}]
LN = {}   # the Rosh on Tamid, the Ran on Nedarim: a dibbur which the edition takes up on another line than the app's edition of the Rosh has it on (much of it is printed an amud late): its line here
for a, A in amudim.items():
    for i, s in enumerate(A['d'], 1):
        for m in (m for ph in s['ph'] for m in ph[2] if m[0] == 2 or PACK == 'nedarim'):
            if m[1] != a: sys.exit(f'{a}:{i}: a Rosh of another amud')
            k = next(k for k, v in MARK.items() if v == m[0])
            if dibburim(k, a)[m[2] - 1]['l'] != i: LN.setdefault(f'{EDS[k]}-{PACK}', {}).setdefault(a, {}).setdefault(str(m[2]), i)
if LN: next(b for b in ix['books'] if b['p'] == PACK)['ln'] = LN
order = {b['p']: i for i, b in enumerate(TOC)}; order['jerusalem-talmud-shekalim'] = order['pesachim'] + .5   # where the Shas has it
ix['books'].sort(key=lambda b: order[b['p']])
ixf.write_text(json.dumps(ix, ensure_ascii=False, separators=(',', ':')))
