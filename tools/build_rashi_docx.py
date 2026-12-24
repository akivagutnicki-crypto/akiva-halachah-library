#!/usr/bin/env python3
"""Add (or replace) a masechta's Rashi in the app from Akiva Publishing's Rashi Word edition ("Yeshivish KDP" layout).

Usage: python3 tools/build_rashi_docx.py MASECHTA_PACK DOCX     e.g. berakhot Rashi_Berachos_Complete_..._Yeshivish_KDP.docx

The Word file, per amud ("Mesechta Berachos — Daf 2a — ..."): each Rashi is a Hebrew — English line (its dibbur hamaschil)
linked to Sefaria's "Rashi on Berakhot 2a:1:1" and to its Gemara line; then "Gemara Background: ...", sometimes
"Elucidation: ...", then Rashi's words phrase by phrase (Hebrew — English — Hebrew — English ...). Footnotes keep their
Sefaria links, which open in the app. Each Rashi takes its ref and its Gemara line from its own Sefaria link.
The edition is stored beside the Tosafos (data/tos/rashi-<pack>/<amud>.json.gz, kind "rashi"), so the same reader,
Bavli marks and side columns serve it; the app shows it in its own Rashi section.
"""
import gzip, html, json, re, sys, zipfile
from pathlib import Path

sys.argv, (PACK, DOCX) = sys.argv[:1] + ['-', '-'], sys.argv[1:3]
exec(Path('tools/build_tosafos.py').read_text().replace('\nmain()\n', '\n'))   # ref_of, find_dh, words, dh_words, letters

HEB = re.compile(r'[\u05d0-\u05ea]')
LAT = re.compile(r'[A-Za-z]')
KIND = 'rashbam' if 'rashbam' in Path(DOCX).name.lower() else 'rosh' if 'harosh' in Path(DOCX).name.lower() else 'rashi'   # Peirush HaRosh (Nedarim): its own kind beside Rashi   # the Rashbam (Pesachim, Bava Basra) takes the same layout
MIX = 'rashi' in Path(DOCX).name.lower() and 'rashbam' in Path(DOCX).name.lower()   # Bava Basra: Rashi to 29a, then the Rashbam; each entry goes to its own edition by its ref
ED = f'{KIND}-{PACK}'
d = zipfile.ZipFile(DOCX)
_toc = [x for x in json.load(open('data/toc.json')) if x['k'] == 'bavli']
BAVLI = {x['p']: x['t'] for x in _toc}
NEW = bool(re.search(rb'<w:t[^>]*>\[(?:Rashi|Rashbam|Mefaresh|Peirush HaRosh|Rosh) (?:on [^<\]]+ )?\d+[ab]:\d', d.read('word/document.xml')) or re.search(rb'<w:t[^>]*>(?:Rashi|Rashbam) \d+[ab]:\d+:\d+</w:t>', d.read('word/document.xml')))   # Gittin, Avodah Zarah: the same runs, tagged [Gemara 2a:1 | Rashi 2a:1:1]   # the Chagigah layout: Hebrew and English runs side by side with no dash between them
frels = dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"', d.read('word/_rels/footnotes.xml.rels').decode()))


def runs_html(body, rels):
    out = ''
    for m in re.finditer(r'<w:hyperlink[^>]*r:id="([^"]+)"[^>]*>(.*?)</w:hyperlink>|<w:footnoteReference [^>]*w:id="(\d+)"[^>]*/>|<w:t[^>]*>([^<]*)</w:t>|<w:tab/>|(<w:br\s*/>)', body, re.S):
        if m.group(1):
            t = html.unescape(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', m.group(2))))
            url = html.unescape(rels.get(m.group(1), ''))
            url = re.sub(r'(sefaria\.org/[^.?#]*?)_(\d+[ab])(?=\.\d)', r'\1.\2', url)
            am = re.match(r'https://akivagutnicki-crypto\.github\.io/akiva-halachah-library/#/t/([a-z-]+)/(\d+[ab])(?:/(\d+))?$', url)   # a link to the app's own Gemara page (Nazir notes): as its Sefaria ref
            if am and am.group(1) in BAVLI: url = f"https://www.sefaria.org/{BAVLI[am.group(1)].replace(' ', '_')}.{am.group(2)}" + (f'.{am.group(3)}' if am.group(3) else '')   # Rashi_on_Yoma_40a.1.1 → Rashi_on_Yoma.40a.1.1 (Yoma 39b–46b)
            r = ref_of(url)
            out += f'<a class="s" data-r="{html.escape(r)}" href="{html.escape(url)}">{html.escape(t)}</a>' if r else html.escape(t)
            out += ''.join(f'\x00{i}\x00' for i in re.findall(r'<w:footnoteReference [^>]*w:id="(\d+)"', m.group(2)))
        elif m.group(3): out += f'\x00{m.group(3)}\x00'
        elif m.group(4) is not None:
            t = html.unescape(m.group(4))
            out += ('\x04' if NEW and (HEB.search(t) or LAT.search(t)) else '') + html.escape(t)   # \x04: a run with letters begins (NEW layout)
        elif m.group(5): out += '\x01'   # line break: may start a new labelled note (Sukkah: Gemara Background ⏎ Elucidation)
        else: out += ' '
    return out


FOOT = {i: runs_html(b, frels).replace('\x00', '').replace('\x04', '').replace('\x01', ' ').strip() for i, b in re.findall(r'<w:footnote [^>]*w:id="(\d+)"[^>]*>(.*?)</w:footnote>', d.read('word/footnotes.xml').decode(), re.S)}
drels = dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"', d.read('word/_rels/document.xml.rels').decode()))
fn_ids = lambda h: re.findall(r'\x00(\d+)\x00', h)
strip_fn = lambda h: re.sub(r'\x00\d+\x00', '', h).strip()
untag = lambda h: html.unescape(re.sub(r'<[^>]+>|\x00\d+\x00|\x04', '', h)).strip()


def pairs(h):
    """Hebrew — English — Hebrew — English ... as [[he, en, [footnotes]], ...]"""
    ph, pend = [], None
    h = re.sub(r'<a [^>]*>.*?</a>', lambda m: re.sub(r'\s+—\s+', '\x02', m.group(0)), h)   # a dash inside a link is part of it (Beitzah 13a:4:1)
    if '\x04' in h:   # NEW layout: a piece runs until a run in the other script begins
        cs = []
        for c in h.split('\x04'):
            m0 = re.search(r'[A-Za-z\u05d0-\u05ea]', untag(c))
            if cs and (not m0 or bool(HEB.match(m0.group())) == cs[-1][0]): cs[-1][1] += c
            else: cs.append([bool(m0 and HEB.match(m0.group())), c])
        cs = [re.sub(r'^\s*—\s*|\s*—\s*$', '', c.replace('\x02', ' — ').strip()) for _, c in cs]
    else: cs = [c.replace('\x02', ' — ') for c in re.split(r'\s+—\s+', h)]
    for c in cs:
        t = untag(c)
        if not t and '\x00' not in c: continue
        m0 = re.search(r'[A-Za-z\u05d0-\u05ea]', t)
        if m0 and HEB.match(m0.group()):   # a piece is Hebrew when it starts in Hebrew: an English gloss before a long Hebrew quote stays English
            if pend is not None: ph.append([pend[0], '', pend[1]])
            pend = [re.sub(r'^\s*—\s*|\s*—\s*$', '', strip_fn(re.sub(r'<a [^>]*>|</a>', '', c))), fn_ids(c)]
        else:
            if pend is None: pend = ['', []]
            ph.append([pend[0], re.sub(r'^\s*—\s*|\s*—\s*$', '', strip_fn(c)), pend[1] + fn_ids(c)]); pend = None   # a doubled separator dash in the file (Nazir) is not shown twice
    if pend is not None: ph.append([pend[0], '', pend[1]])
    return ph if NEW else glued(ph)


def glued(ph):
    """The dash layout puts no dash between an English gloss and the next Hebrew phrase, so that Hebrew rides on the end of
    the English ("sometimes on this date וּפְעָמִים בָּזֶה" then "" — "and sometimes on that date"): give it back to the next phrase."""
    for i in range(len(ph) - 1):
        h = tail_at(ph[i][1])
        if h is None: continue
        t, ph[i][1] = ph[i][1][h:].strip(), ph[i][1][:h].rstrip()
        ph[i + 1][0] = (t + ' ' + ph[i + 1][0].strip()).strip()
    return ph


def tail_at(en):
    """Where a Hebrew phrase begins after the last English letter of a gloss, or None (tags and entities are not letters)."""
    m = re.sub(r'<[^>]*>|&#?\w+;', lambda x: '\x05' * len(x.group()), en)
    lat = [i for i, c in enumerate(m) if LAT.match(c)]
    if not lat: return None
    h = next((i for i in range(lat[-1] + 1, len(m)) if HEB.match(m[i])), None)
    if h is None: return None
    while h > 0 and m[h - 1] in '("\'[\u201c\u2018\u05f3': h -= 1   # an opening bracket or quote that starts the Hebrew
    return h


amudim, cur_a, cur = {}, None, None
LABEL = re.compile(r'^[A-Z][A-Za-z\' ]{1,38}:\s')


def chunks(h):
    """A paragraph's text, split at a line break only where a labelled note ("Elucidation: ...") starts after it."""
    out = []
    for seg in h.split('\x01'):
        if out and LABEL.match(untag(seg) + ' '): out.append(seg)
        elif out: out[-1] += ' ' + seg
        else: out.append(seg)
    return out


for hm in (c.strip() for p in re.findall(r'<w:p[ >].*?</w:p>', d.read('word/document.xml').decode(), re.S) for c in chunks(runs_html(p, drels).replace('Lomdus Elucidation: ', '\x01Lomdus Elucidation: '))):
    h0 = hm.replace('\x04', '')   # before the tag is taken off: in Gittin only the [Gemara | Rashi] tag carries the Rashi's ref
    if re.search(r'>\[Rosh \d', hm): hm = re.sub(r'^\s*\[\d+\]\s*(\x04?)\s*דִּיבּוּר הַמַּתְחִיל:\s*', r'\1', hm)   # Tamid's Rosh: "[1] דִּיבּוּר הַמַּתְחִיל: ..." — the number and the label are not the Rosh's words
    hm = re.sub(r'\s*<a [^>]*>\[(?:Rashi|Rashbam|Mefaresh|Peirush HaRosh|Rosh|Gemara)\b[^<]*\]</a>', '', hm)
    hm = re.sub(r'\s*\[\s*<a [^>]*>Gemara [^<]*</a>\s*\|\s*<a [^>]*>(?:Rashi|Rashbam|Mefaresh|Rosh|Peirush HaRosh)\b[^<]*</a>\s*\]', '', hm)   # Nazir: [Gemara 2a:1 | Mefaresh 2a:1:1]   # NEW layout: the heading's [Rashi 2a:1:1] [Gemara] links
    h = hm.replace('\x04', '')
    plain = untag(h)
    if not plain and '\x00' not in h: continue
    m = re.match(r'^(?:(?:Rashi|Rashbam) on )?Mesechta .+? — Daf (\d+[ab])(?: — | \(Amud)|^Daf (\d+[ab])\s+(?:[•|—]|\(Amud)', plain)   # Kesubos: Daf 2a (Amud Aleph) — דף ב עמוד א; Tamid's Rosh: Daf 25b  —  דַּף כ״ה עַמּוּד ב׳
    if m: cur_a = m.group(1) or m.group(2); amudim.setdefault(cur_a, []); cur = None; continue
    if not cur_a: continue
    rr = re.search(r'data-r="((?:Rashi|Rashbam|Mefaresh|Commentary of the Rosh) on [^"]+ (\d+[ab]):(\d+)(?::(\d+))?)"', h) or re.search(r'data-r="((?:Rashi|Rashbam|Mefaresh|Commentary of the Rosh) on [^"]+ (\d+[ab]):(\d+)(?::(\d+))?)"', h0)   # the Rosh's refs are amud:comment, with no Gemara line
    if rr and HEB.match(plain.lstrip('([ \'"\u05f3\u05f4\u2018\u201c')):   # also a geresh or quote mark: ׳מִן׳ פְּרָט (Rosh on Nazir 35a)   # or a quoted word ('אַיְידֵי דְּתָנָא רֵישָׁא', Bava Basra 168a); opening words may start with a bracketed word, e.g. (שֶׁנִּסֵּךְ) יַיִן (Yoma 71a)
        ph = pairs(hm)
        while len(ph) > 1 and not ph[1][0] and ph[0][1]: ph[0][1] += ' — ' + ph[1][1]; ph[0][2] += ph[1][2]; del ph[1]   # an English heading with a dash of its own (Nazir 3b:13:1)
        dh = ph[0] if ph else [plain, '', []]
        cur = {'r': rr.group(1), 'a': rr.group(2), 'gl': int(rr.group(3)) if rr.group(4) else None, 'h': untag(dh[0]), 'e': untag(dh[1]), 'fn': fn_ids(h), 's': []}
        if len(ph) > 1: cur['s'].append(['', '', ph[1:]])
        amudim[cur_a].append(cur); continue
    if cur is not None and re.match(r'^—\s.+\s—$', plain):   # Bava Basra 29a: "— Here Rashi's Commentary Concludes; From Here Onward: Commentary of Rashbam ... —"
        cur['s'].append([plain.strip('— '), '', []]); continue
    if cur is None or re.match(r'^(Perek |Hadran )', plain) or (re.match(r'^פֶּרֶק', plain) and '•' in plain): continue   # perek headings, not Rashi's words that begin פרק
    if LAT.match(plain):
        m = re.match(r'^(.{2,40}?)(?::\s| — )(.*)$', h, re.S)
        typ, note = (untag(m.group(1)), m.group(2)) if m else ('', h)
        note = re.sub(r'\x00(\d+)\x00', r'<sup class="n tn" data-n="\1">\1</sup>', note)
        cur['s'].append([typ, note, []]); continue
    if not cur['s'] or cur['s'][-1][0] or cur['s'][-1][1]: cur['s'].append(['', '', []])   # Rashi's words: their own block
    cur['s'][-1][2].extend(pairs(hm))

total = sum(len(v) for v in amudim.values())
if total < 100: sys.exit(f'only {total} Rashis found; nothing changed')
idx = json.loads(Path('data/tos/index.json').read_text())
def write(KIND, amudim):
    ED = f'{KIND}-{PACK}'
    b = next(x for x in json.load(open('data/toc.json')) if x['p'] == PACK and x['k'] == 'bavli')
    tos = next((e for e in idx['editions'] if e['p'] == PACK and e['k'] == 'tos'), {})
    E = next((e for e in idx['editions'] if e['e'] == ED), None)
    if not E:
        E = {'e': ED, 'k': KIND, 'p': PACK, 'n': tos.get('n', b['n']), 'he': tos.get('he', b['he']), 'g': tos.get('g', b.get('g', ''))}
        idx['editions'].append(E)
    out = Path(f'data/tos/{ED}'); out.mkdir(parents=True, exist_ok=True)
    for f in out.glob('*.json.gz'): f.unlink()
    stats = {'rashis': 0, 'on_their_line': 0, 'marked': 0, 'notes': 0, 'linked_notes': 0, 'other_amud': 0}
    out_amudim = []
    for a in sorted(amudim, key=lambda x: (int(x[:-1]), x[-1])):
        D = amudim[a]
        if not D: continue
        try: gem = json.loads(gzip.decompress(Path(f'data/texts/{PACK}/{a}.json.gz').read_bytes()))['s']
        except FileNotFoundError: gem = None
        notes, rows = {}, []
        for x in D:   # a number past the amud's last line counts the comment, not the Gemara line (Rosh on Nazir 14b:11:1): find it by its opening words
            if gem and x['gl'] and x['gl'] > len(gem): x['gl'] = None
        P = iter(place([x for x in D if x['gl'] is None], gem) if gem else [])   # no line in its ref: found by its opening words, in order through the amud
        for x in D:
            line, w = None, None
            if x['gl'] is None:
                line, w = next(P, (None, None))
                if x['a'] != a: stats['other_amud'] += 1
            elif x['a'] != a: stats['other_amud'] += 1
            elif gem and x['gl'] <= len(gem):
                line = x['gl']
                f = find_dh(words(gem[line - 1][0]), dh_words(x['h']))
                w = f[0] if f else None
            stats['rashis'] += 1; stats['on_their_line'] += bool(line); stats['marked'] += bool(w)
            allfn = x['fn'] + [i for s in x['s'] for p in s[2] for i in p[2]] + re.findall(r'data-n="(\d+)"', ''.join(s[1] for s in x['s']))
            for f in allfn:
                if f not in notes:
                    notes[f] = FOOT.get(f, ''); stats['notes'] += 1; stats['linked_notes'] += '<a ' in notes[f]
            x['s'] = [[t, n, [[he, en, fn] for he, en, fn in ph]] for t, n, ph in x['s']]
            rows.append({'r': x['r'], 'h': x['h'], 'e': x['e'], 'l': line, 'w': w, 's': x['s'], 'm': [], 'fn': x['fn']})
        data = {'e': ED, 'k': KIND, 'p': PACK, 'a': a, 'html': 1, 'd': rows, 'notes': notes}
        (out / f'{a}.json.gz').write_bytes(gzip.compress(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
        out_amudim.append([a, len(rows)])
    if re.search('mefaresh|meforesh', Path(DOCX).name.lower()): E['kn'], E['khe'] = 'Mefaresh', 'הַמְּפָרֵשׁ'
    if KIND == 'rosh': E['kn'], E['khe'] = 'Peirush HaRosh', 'פֵּירוּשׁ הָרֹא״שׁ'   # the commentary printed as Rashi on Nedarim: Sefaria's ref stays Rashi, the app shows the edition's own name
    E['amudim'] = out_amudim; E['dhs'] = sum(c for _, c in out_amudim); E['src'] = Path(DOCX).name
    return ED, stats, out_amudim

if MIX:
    kof = lambda x: 'rashbam' if x['r'].startswith('Rashbam on ') else 'rashi'
    done = [write(k, {a: [x for x in v if kof(x) == k] for a, v in amudim.items()}) for k in ('rashi', 'rashbam')]
else: done = [write(KIND, amudim)]
Path('data/tos/index.json').write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':')))
import subprocess
for ED, stats, out_amudim in done:
    subprocess.run([sys.executable, str(Path(__file__).with_name('narrow_links.py')), ED], check=True)   # whole-daf Sefaria links in the notes: to their line where the words show it
    print(ED, json.dumps(stats), len(out_amudim), 'amudim')
