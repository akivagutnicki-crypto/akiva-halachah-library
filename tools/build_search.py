#!/usr/bin/env python3
"""Build the search shards the Shas & Halachah Library connector (MCP) reads: data/search/.

Run by the Pages workflow before publishing (the shards are not committed):
    python3 tools/build_search.py [out_dir] [--only PREFIX]

Each shard is gzip JSON {"k": kind, "rows": [...]}, at most about 1.5 MB compressed:
  halachah rows  [work, sec, siman, anchor, hebrew (no nikkud), english]   one per se'if / se'if katan / os
  talmud rows    [pack, chunk, segment, hebrew (no nikkud), english]       Bavli, Yerushalmi and the Rambam
  tosafos rows   [edition, amud, index, ref, dibbur (no nikkud), english, steps (English), text (Hebrew, no nikkud)]
data/search/index.json lists the shards: {"version", "shards": [{"f", "k", "w", "sec", "n"}]}.
"""
import gzip, html, json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
args = [a for a in sys.argv[1:] if not a.startswith('--')]
OUT = os.path.abspath(args[0]) if args else os.path.join(DATA, 'search')
ONLY = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else ''
LIMIT = 1_500_000

NIKKUD = re.compile('[\u0591-\u05BD\u05BF-\u05C7]')
TAG = re.compile(r'<[^>]+>')
WS = re.compile(r'\s+')


def plain(s):
    return WS.sub(' ', html.unescape(TAG.sub(' ', s or ''))).strip()


def heb(s):
    return WS.sub(' ', NIKKUD.sub('', plain(s).replace('\u05BE', ' '))).strip()


def load(p):
    with gzip.open(p, 'rt', encoding='utf-8') as f:
        return json.load(f)


SPAN = re.compile(r'<span class="(he|en)">(.*?)</span>(?=<span class="sep">|</p>|$)', re.S)
SUP = re.compile(r'<sup class="n"[^>]*>.*?</sup>', re.S)


def split_lang(block):
    b = SUP.sub('', block)
    he, en = [], []
    spans = SPAN.findall(b)
    if not spans:
        t = plain(b)
        (he if re.search('[\u05D0-\u05EA]', t) and not re.search('[A-Za-z]{3}', t) else en).append(t)
    for k, v in spans:
        (he if k == 'he' else en).append(v)
    return heb(' '.join(he)), plain(' '.join(en))


class Shards:
    def __init__(self):
        self.index = []

    def write(self, kind, work, sec, rows):
        buf, size, part = [], 0, 0
        def flush():
            nonlocal buf, size, part
            if not buf:
                return
            name = f'{kind}-{work}-{sec}-{part}.json.gz'.replace('/', '_')
            with gzip.open(os.path.join(OUT, name), 'wt', encoding='utf-8', compresslevel=9) as f:
                json.dump({'k': kind, 'rows': buf}, f, ensure_ascii=False, separators=(',', ':'))
            self.index.append({'f': name, 'k': kind, 'w': work, 'sec': sec, 'n': len(buf)})
            buf, size, part = [], 0, part + 1
        for r in rows:
            buf.append(r)
            size += sum(len(str(x)) for x in r) // 3          # rough compressed size
            if size > LIMIT:
                flush()
        flush()


def halachah(sh):
    groups = defaultdict(list)
    for name in sorted(os.listdir(os.path.join(DATA, 'pages'))):
        w, sec, siman = name[:-8].split('-', 2)
        if ONLY and not f'halachah-{w}-{sec}'.startswith(ONLY):
            continue
        d = load(os.path.join(DATA, 'pages', name))
        cur, he, en = '', [], []
        rows = groups[(w, sec)]
        def emit():
            if he or en:
                rows.append([w, sec, siman, cur, ' '.join(he).strip(), ' '.join(en).strip()])
        for b in d['blocks']:
            m = re.search(r'data-a="([^"]+)"', b)
            if m and m.group(1) != cur:
                emit()
                cur, he, en = m.group(1), [], []
            if 'class="em"' in b:                  # Ein Mishpat lines: sources, not text
                continue
            h, e = split_lang(b)
            if h:
                he.append(h)
            if e:
                en.append(e)
        emit()
    for (w, sec), rows in groups.items():
        sh.write('halachah', w, sec, rows)


def talmud(sh):
    toc = json.load(open(os.path.join(DATA, 'toc.json'), encoding='utf-8'))
    for b in toc:
        if ONLY and not f"talmud-{b['k']}-{b['p']}".startswith(ONLY):
            continue
        rows = []
        for ch in b['ch']:
            p = os.path.join(DATA, 'texts', b['p'], f'{ch}.json.gz')
            if not os.path.exists(p):
                continue
            for i, seg in enumerate(load(p).get('s', []), 1):
                he, en = (seg + ['', ''])[:2] if isinstance(seg, list) else (seg, '')
                rows.append([b['p'], ch, i, heb(he), plain(en)])
        sh.write('talmud', b['k'], b['p'], rows)


def tosafos(sh):
    idx = json.load(open(os.path.join(DATA, 'tos', 'index.json'), encoding='utf-8'))
    for E in idx['editions']:
        if ONLY and not f"tosafos-{E['e']}".startswith(ONLY):
            continue
        rows = []
        for a, _ in E['amudim']:
            p = os.path.join(DATA, 'tos', E['e'], f'{a}.json.gz')
            if not os.path.exists(p):
                continue
            for i, x in enumerate(load(p)['d']):
                steps = ' '.join(plain(s[1]) + ' ' + ' '.join(plain(ph[1]) for ph in s[2]) for s in x.get('s', []))
                body = heb(' '.join(ph[0] for s in x.get('s', []) for ph in s[2]))
                rows.append([E['e'], a, i, x.get('r', ''), heb(x.get('h', '')), plain(x.get('e', '')), steps, body])
        sh.write('tosafos', E['e'], E['k'], rows)


def main():
    os.makedirs(OUT, exist_ok=True)
    sh = Shards()
    halachah(sh)
    talmud(sh)
    tosafos(sh)
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump({'version': os.environ.get('GITHUB_SHA', 'local')[:12], 'shards': sh.index}, f, ensure_ascii=False)
    total = sum(os.path.getsize(os.path.join(OUT, s['f'])) for s in sh.index)
    print(f'{len(sh.index)} shards, {sum(s["n"] for s in sh.index)} rows, {total / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
