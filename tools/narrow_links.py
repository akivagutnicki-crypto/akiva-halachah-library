"""Narrow the footnotes' whole-daf Sefaria links (Ketubot.5a) to the line of the daf they mean (Ketubot.5a.3).

    python3 tools/narrow_links.py rashi-ketubot rashi-yevamot ...     (no editions: every Rashi edition)

A link is narrowed only where the line can be found from the words themselves, and is left at the daf otherwise:
  0. a line the note itself names beside the daf ("Kesubos 35a:4");
  1. the Rashi's own amud: the line its dibbur hamaschil stands on (found when the masechta was built);
  2. a pasuk the note names beside the citation that the Gemara quotes on exactly one line of that daf;
Matching the note's English to the Gemara's English was tried and left out: it lands on the wrong line about 3 times in 10.
Only the link's address and its ref change (data-r "Ketubot 5a" -> "Ketubot 5a:3"); its words, and the note, stay as they are.
Running it again changes nothing: a link with a line is left alone.
"""
import gzip, json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOC = [x for x in json.load(open(ROOT / 'data/toc.json')) if x['k'] == 'bavli']
PACK = {}
for x in TOC:
    for nm in {x['t'], x.get('n', x['t'])}: PACK[nm.replace(' ', '_')] = x['p']
for a, p in {'Kesubos': 'ketubot', 'Kesuvos': 'ketubot', 'Ketubos': 'ketubot', 'Berachos': 'berakhot', 'Shabbos': 'shabbat', 'Eiruvin': 'eruvin',
             'Eruvin': 'eruvin', 'Yevamos': 'yevamot', 'Bava_Basra': 'bava-batra', 'Menachos': 'menachot', 'Bechoros': 'bekhorot', 'Bekhoros': 'bekhorot',
             'Makkos': 'makkot', 'Shevuos': 'shevuot', 'Horayos': 'horayot', 'Taanis': 'taanit', 'Ta&#x27;anit': 'taanit', 'Kerisos': 'keritot', 'Kerisus': 'keritot',
             'Kereisos': 'keritot', 'Hullin': 'chullin', 'Chulin': 'chullin', 'Rosh_HaShanah': 'rosh-hashanah', 'Sukkah': 'sukkah', 'Succah': 'sukkah',
             'Avodah_Zarah': 'avodah-zarah', 'Moed_Katan': 'moed-katan', "Me'ilah": 'meilah', 'Meilah': 'meilah', 'Temurah': 'temurah', 'Nedarim': 'nedarim',
             'Nazir': 'nazir', 'Sotah': 'sotah', 'Gittin': 'gittin', 'Kiddushin': 'kiddushin', 'Bava_Kamma': 'bava-kamma', 'Bava_Metzia': 'bava-metzia',
             'Sanhedrin': 'sanhedrin', 'Zevachim': 'zevachim', 'Arachin': 'arakhin', 'Niddah': 'niddah', 'Beitzah': 'beitzah', 'Pesachim': 'pesachim',
             'Megillah': 'megillah', 'Chagigah': 'chagigah', 'Tamid': 'tamid', 'Yoma': 'yoma'}.items():
    if (ROOT / f'data/texts/{p}').exists(): PACK.setdefault(a, p)

BOOKS = {'bereishis': 'Genesis', 'bereshit': 'Genesis', 'genesis': 'Genesis', 'shemos': 'Exodus', 'shemot': 'Exodus', 'exodus': 'Exodus',
         'vayikra': 'Leviticus', 'leviticus': 'Leviticus', 'bamidbar': 'Numbers', 'numbers': 'Numbers', 'devarim': 'Deuteronomy', 'deuteronomy': 'Deuteronomy',
         'yehoshua': 'Joshua', 'joshua': 'Joshua', 'shoftim': 'Judges', 'judges': 'Judges', 'yeshayahu': 'Isaiah', 'isaiah': 'Isaiah', 'yirmiyahu': 'Jeremiah',
         'jeremiah': 'Jeremiah', 'yechezkel': 'Ezekiel', 'ezekiel': 'Ezekiel', 'hoshea': 'Hosea', 'hosea': 'Hosea', 'yoel': 'Joel', 'amos': 'Amos', 'ovadiah': 'Obadiah',
         'yonah': 'Jonah', 'michah': 'Micah', 'micah': 'Micah', 'nachum': 'Nahum', 'chavakuk': 'Habakkuk', 'tzefaniah': 'Zephaniah', 'chaggai': 'Haggai',
         'zechariah': 'Zechariah', 'malachi': 'Malachi', 'tehillim': 'Psalms', 'psalms': 'Psalms', 'mishlei': 'Proverbs', 'proverbs': 'Proverbs', 'iyov': 'Job',
         'job': 'Job', 'shir hashirim': 'Song of Songs', 'rus': 'Ruth', 'ruth': 'Ruth', 'eichah': 'Lamentations', 'koheles': 'Ecclesiastes', 'kohelet': 'Ecclesiastes',
         'ecclesiastes': 'Ecclesiastes', 'esther': 'Esther', 'daniel': 'Daniel', 'ezra': 'Ezra', 'nechemiah': 'Nehemiah', 'nehemiah': 'Nehemiah'}
VERSE = re.compile(r'\b(' + '|'.join(sorted(map(re.escape, BOOKS), key=len, reverse=True)) + r')\s+(\d+):(\d+)', re.I)
STOP = set(('that this with from have which there their they them then than were when what where will would should could about into upon also even only some '
            'such other these those because since while after before being been does said says your must shall here more most very well rather like just each '
            'both many much made make takes take given give gives come comes came first second rule case cases gemara gemora rashi tosafos tosafot see note notes '
            'notes discuss discusses discussed explain explains explained explanation regarding cited cites citing similar similarly further below above later '
            'earlier also elsewhere compare daf amud perek mishnah mishna baraisa braisa sugya sugyos ramban rashba ritva meiri maharsha shitah mekubetzes '
            'aruch shulchan rambam hilchos halachah halacha codifies codified source sources whether thus therefore however where appears appear verse pasuk '
            'pesukim analyzes analysis elaborates point points derivation derived derives indeed according opinion view views states stated statement').split())
import os
MIN_W, MIN_S, MARGIN = int(os.environ.get("NW_W", 3)), float(os.environ.get("NW_S", 7)), float(os.environ.get("NW_M", 1.6))
LINK = re.compile(r'<a class="s" data-r="([^"]+)" href="https://www\.sefaria\.org/([^"#?]+)">')


def words(t):
    t = re.sub(r'<[^>]+>', ' ', t).lower().replace('&#x27;', "'").replace('’', "'")
    out = []
    for w in re.findall(r"[a-z][a-z']{3,}", t):
        w = re.sub(r"'s$", '', w).strip("'")
        if len(w) > 4 and w.endswith('s') and not w.endswith('ss'): w = w[:-1]
        if len(w) >= 4 and w not in STOP: out.append(w)
    return out


_gem = {}
def gemara(pack, amud):
    k = (pack, amud)
    if k not in _gem:
        f = ROOT / f'data/texts/{pack}/{amud}.json.gz'
        _gem[k] = json.loads(gzip.decompress(f.read_bytes()))['s'] if f.exists() else None
    return _gem[k]


def context(body, amud):
    """The sentences of the note that name this amud."""
    txt = re.sub(r'<[^>]+>', ' ', body).replace('&#x27;', "'")
    sents = re.split(r'(?<=[.;])\s+(?=[A-Z(])', txt)
    return ' '.join(s for s in sents if re.search(rf'(?<![\d.]){re.escape(amud)}\b', s))


def by_verse(ctx, segs):
    hits = set()
    for b, c, v in VERSE.findall(ctx):
        en = BOOKS[b.lower()]
        rx = re.compile(rf'\({re.escape(en)} {c}:{v}(?![\d])')
        lines = [i + 1 for i, s in enumerate(segs) if rx.search(s[1] or '')]
        if len(lines) == 1: hits.add(lines[0])
    return hits.pop() if len(hits) == 1 else None


def by_words(ctx, segs, drop):
    cw = set(words(ctx)) - drop
    if len(cw) < 3: return None
    sw = [set(words(s[1] or '')) for s in segs]
    df = {}
    for s in sw:
        for w in s: df[w] = df.get(w, 0) + 1
    sc = []
    for i, s in enumerate(sw):
        sh = s & cw
        sc.append((sum(math.log(1 + len(segs) / df[w]) for w in sh), len(sh), i + 1))
    sc.sort(reverse=True)
    best = sc[0]
    second = sc[1][0] if len(sc) > 1 else 0
    if best[1] >= MIN_W and best[0] >= MIN_S and best[0] >= MARGIN * second: return best[2]
    return None


def narrow(ed, stats):
    E = next(e for e in json.loads((ROOT / 'data/tos/index.json').read_text())['editions'] if e['e'] == ed)
    own_pack = E['p']
    for a, _ in E['amudim']:
        f = ROOT / f'data/tos/{ed}/{a}.json.gz'
        D = json.loads(gzip.decompress(f.read_bytes()))
        owner = {}
        for r in D['d']:
            for i in r['fn'] + [i for s in r['s'] for p in s[2] for i in p[2]] + re.findall(r'data-n="(\d+)"', ''.join(s[1] for s in r['s'])):
                owner.setdefault(i, r)
        changed = False
        for k, v in D['notes'].items():
            body = v.split('[Sources')[0]
            def fix(m):
                nonlocal changed
                ref, path = m.group(1), m.group(2)
                mm = re.match(r'^(.+?)\.(\d+[ab])$', path)
                if not mm: return m.group(0)
                book, amud = mm.group(1), mm.group(2)
                pack = PACK.get(book)
                if not pack: stats['other'] += 1; return m.group(0)
                stats['daf'] += 1
                r, line, how = owner.get(k), None, None
                segs = gemara(pack, amud)
                ex = {int(n) for n in re.findall(rf'(?<![\d.]){re.escape(amud)}:(\d+)', re.sub(r'<[^>]+>', ' ', body))}
                if segs and len(ex) == 1 and 1 <= min(ex) <= len(segs): line, how = ex.pop(), 'given'   # the note itself names the line (Kesubos 35a:4)
                elif pack == own_pack and amud == a and r and r.get('l') and (re.search(r':\d+:\d+$', r['r']) or r.get('w') is not None): line, how = r['l'], 'dh'   # the row's line from its ref, or found by its opening words; not a line only guessed for a Rosh whose ref has none
                elif segs and len(segs) > 1:
                    ctx = context(body, amud)
                    line, how = by_verse(ctx, segs), 'verse'   # matching the note's English to the Gemara's English lands on the wrong line too often (about 3 in 10): not used
                elif segs and len(segs) == 1: line, how = 1, 'one'
                if not line: stats['left'] += 1; return m.group(0)
                stats[how] += 1; changed = True
                if stats.get('_samples') is not None and how in ('given', 'verse') and len(stats['_samples']) < 4000:
                    stats['_samples'].append((ed, a, k, ref, line, context(body, amud)[:300], re.sub(r'<[^>]+>', '', segs[line - 1][1])[:300]))
                return f'<a class="s" data-r="{ref}:{line}" href="https://www.sefaria.org/{book}.{amud}.{line}">'
            nv = LINK.sub(fix, v)
            if nv != v: D['notes'][k] = nv
        if changed and not stats.get('_dry'):
            f.write_bytes(gzip.compress(json.dumps(D, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))


if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    eds = args or [e['e'] for e in json.loads((ROOT / 'data/tos/index.json').read_text())['editions'] if e['k'] in ('rashi', 'rashbam', 'rosh')]
    stats = {'daf': 0, 'given': 0, 'dh': 0, 'verse': 0, 'one': 0, 'left': 0, 'other': 0}
    if '--dry' in sys.argv: stats['_dry'] = True; stats['_samples'] = []
    for ed in eds: narrow(ed, stats)
    samples = stats.pop('_samples', None); stats.pop('_dry', None)
    print(json.dumps(stats))
    if samples is not None: Path('/tmp/narrow_samples.json').write_text(json.dumps(samples, ensure_ascii=False, indent=0))
