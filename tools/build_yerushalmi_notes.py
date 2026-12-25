#!/usr/bin/env python3
"""The plain Yerushalmi pages' English and the translator's footnotes (Heinrich W. Guggenheimer, CC-BY, from Sefaria).

  python3 tools/build_yerushalmi_notes.py SRC_DIR [--write]

SRC_DIR holds one JSON per masechta with "book" and "text" (perek > halachah > line) as Sefaria's v3 API gives the
English, footnotes included. The running English of data/texts/jerusalem-talmud-*/P-H.json.gz is that text with every
footnote taken out whole; the footnotes go to data/yn/<masechta>/P-H.json.gz:
  {line: [[offset in the line's English (UTF-16), number, note html, [[number, note html], ...notes inside the note]], ...]}
Hebrew and credit lines are left as they are."""
import collections, glob, gzip, html, json, re, sys
from html.parser import HTMLParser
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
MK = re.compile(r'(?:<sup(?: class="footnote-marker")?>([^<]{1,12})</sup>)?<i class="footnote">')
IT = re.compile(r'<(/?)i(?:\s[^>]*)?>')
stats = collections.Counter(); log = []


class Clean(HTMLParser):
    """balanced html with only the tags the reader uses; Sefaria's refs become the reader's source links"""
    KEEP = {'i', 'b', 'strong', 'small', 'sub', 'sup', 'u'}

    def __init__(self, links):
        super().__init__(convert_charrefs=True); self.o = []; self.st = []; self.links = links

    def handle_starttag(self, t, a):
        a = dict(a)
        if t == 'br': self.o.append('<br>')
        elif t == 'img' and re.match(r'data:image/(png|jpeg|gif);base64,[A-Za-z0-9+/=\s]+$', a.get('src', '')): self.o.append(f'<img alt="" src="{a["src"]}">')
        elif t == 'sup' and a.get('data-k') is not None: self.o.append(f'<sup class="n yn-s" data-k="{int(a["data-k"])}" role="button" tabindex="0">'); self.st.append('sup')
        elif t in self.KEEP: self.o.append(f'<{t}>'); self.st.append(t)
        elif t == 'a' and self.links and a.get('data-ref'): self.o.append(f'<a class="s" data-r="{html.escape(a["data-ref"])}" href="#">'); self.st.append('a')

    def handle_startendtag(self, t, a): self.handle_starttag(t, a)

    def handle_endtag(self, t):
        if t not in self.st: return
        again = []
        while True:
            x = self.st.pop(); self.o.append(f'</{x}>')
            if x == t: break
            again.append(x)
        for x in reversed(again):
            if x != 'a': self.o.append(f'<{x}>'); self.st.append(x)

    def handle_data(self, d): self.o.append(html.escape(d, quote=False))


def clean(s, links):
    p = Clean(links); p.feed(s); p.close()
    while p.st: p.o.append(f'</{p.st.pop()}>')
    r = ''.join(p.o)
    while True:
        n = re.sub(r'<(i|b|strong|small|sub|sup|u)></\1>', '', r)
        if n == r: return r
        r = n


def split(s):
    """the pieces of a line: ('t', html) and ('n', number or None, note html)"""
    out = []; pos = last = 0
    while True:
        m = MK.search(s, pos)
        if not m: break
        depth = 1; q = m.end()
        while depth:
            t = IT.search(s, q)
            if not t: raise ValueError('a footnote that never closes: ' + s[m.start():m.start() + 120])
            depth += -1 if t.group(1) else 1; q = t.end(); e = t.start()
        between = s[last:m.start()]
        # a footnote with no number right after another one is that footnote's second half
        if m.group(1) is None and out and out[-1][0] == 'n' and not re.sub(r'</?[^>]+>', '', between).strip():
            out[-1] = ('n', out[-1][1], out[-1][2] + s[m.end():e]); stats['joined'] += 1
            if between: out.append(('t', between))
        else: out += [('t', between), ('n', m.group(1), s[m.end():e])]
        last = pos = q
    return out + [('t', s[last:])]


def label(m, at):
    if m is None: log.append(('no number', at)); return '*'
    return m.strip().rstrip(',.') or '*'


def note(h, at):
    sub = []; o = ''
    for x in split(h):
        if x[0] == 't': o += x[1]
        else:
            stats['notes'] += 1; stats['inner'] += 1; k = label(x[1], at)
            o += f'<sup data-k="{len(sub)}">{k}</sup>'; sub.append([k, note(x[2], at)[0]])
    return clean(o, True), sub


def sups(t, at):
    """what stands raised in the translation itself: 30th, 1/24 and the half vowels of a transliteration stay; a number whose note is not there goes"""
    def f(m):
        x = m.group(1).strip(); k = re.fullmatch(r'(th|st|nd|rd|e|a)(\d*)', x)
        if k: return f'<sup>{k.group(1)}</sup>'
        if x == '1' and t[m.end():].startswith('/'): return ' 1' if t[:m.start()][-1:].isalpha() else '1'
        if x in '.ˋ': return x
        if x.endswith('”'): return '”'
        log.append(('number without a note', at, x, re.sub('<[^>]+>', '', t[max(0, m.start() - 40):m.start()]))); return ''
    return re.sub(r'<sup[^>]*>(.*?)</sup>', f, t, flags=re.S)


SRC_FIX = [('Psalms<sup class="footnote-marker">74</a></sup>', 'Psalms</a><sup class="footnote-marker">74</sup>'),   # Sukkah 5:4:1
           (' sup&gt;118<i class="footnote">', ' <sup class="footnote-marker">118</sup><i class="footnote">'),         # Terumot 7:3:1
           ('for him1<sup>00</sup>',  'for him<sup>100</sup>'),
           ('gold basins</i>30,', 'gold basins</i> 30,')]                                                         # Shekalim 7:3:8

# numbers of notes that the source has as plain digits in the running English, each checked against the numbers beside it
STRAY = {'peah 1:1:40': '157', 'peah 1:1:41': '159', 'peah 7:3:12': '79', 'pesachim 5:2:8': '68', 'pesachim 7:13:5': '339', 'shekalim 2:4:5': '100',
         'shekalim 3:1:1': '4', 'shekalim 3:2:2': '38', 'shekalim 7:2:4': '31', 'sukkah 4:1:2': '13', 'terumot 5:1:14': '60', 'terumot 7:3:1': '120'}


def line(s, at):
    for a, b in SRC_FIX: s = s.replace(a, b)
    d = STRAY.get(at.replace('jerusalem-talmud-', ''))
    # the running text is cleaned as one piece, with the notes' places held by private characters
    t = ''; ns = []
    for x in split(s):
        if x[0] == 't': t += x[1]
        else: stats['notes'] += 1; t += '\ue000'; ns.append([label(x[1], at), *note(x[2], at)])
    t = clean(sups(t, at), False)
    if d:
        t, k = re.subn(r'(?<=[a-z>])' + d + r'(?![\d:])', '', t); assert k == 1, (at, d, k); log.append(('stray number out', at, d))
    t = re.sub(r'</?(?:sub|u)>', '', t)
    out = []; en = ''
    for i, p in enumerate(t.split('\ue000')):
        if i: out.append([len(en.encode('utf-16-le')) // 2, ns[i - 1][0], ns[i - 1][1]] + ([ns[i - 1][2]] if ns[i - 1][2] else []))
        en += p
    assert len(out) == len(ns)
    return en, out


def gz(p, d):
    p.parent.mkdir(parents=True, exist_ok=True)
    b = json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode(); p.write_bytes(gzip.compress(b, 9, mtime=0))


def main():
    write = '--write' in sys.argv; per = {}
    for f in sorted(glob.glob(sys.argv[1] + '/*.json')):
        d = json.load(open(f)); pack = d['book'].lower().replace(' ', '-'); n0 = stats['notes']; src = 0
        for a, pk in enumerate(d['text'], 1):
            for b, h in enumerate(pk, 1):
                if not h: continue
                p = ROOT / f'data/texts/{pack}/{a}-{b}.json.gz'; o = json.loads(gzip.decompress(p.read_bytes())); N = {}; ch = False
                for c, s in enumerate(h, 1):
                    src += (s or '').count('<i class="footnote">')
                    en, ns = line(s or '', f'{pack} {a}:{b}:{c}')
                    if ns: N[str(c)] = ns
                    if en != (o['s'][c - 1][1] or ''): o['s'][c - 1][1] = en; ch = True; stats['lines'] += 1
                if write:
                    if ch: gz(p, o)
                    if N: gz(ROOT / f'data/yn/{pack}/{a}-{b}.json.gz', N)
        per[pack] = (src, stats['notes'] - n0)
    return per


if __name__ == '__main__':
    per = main(); print(dict(stats)); print({k: v for k, v in per.items() if v[0] != v[1]}); print(sum(v[0] for v in per.values()))
    for x in log: print(*x)
