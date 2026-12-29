"""Ba'er Heitev and Sha'arei Teshuvah on Orach Chaim for the Mishnah Berurah page (mb.html).
   python3 tools/build_mbx.py <folder of the Sefaria "halakhah-with-meforshim" export>/texts
   Writes data/mbx/oc-<siman>.json.gz: {b: [...Ba'er Heitev], t: [...Sha'arei Teshuvah]}, each note
   {n, s (se'if), p (words before its place in the Shulchan Aruch), x (words after), he (text), how ('tag' | 'words' | '')}.
   Places come from the markers in Sefaria's Shulchan Aruch (Maginei Eretz, Lemberg 1893); Sha'arei Teshuvah notes
   without a marker are placed by the words they quote. Texts: Sefaria — Ba'er Heitev (Torat Emet 357), Sha'arei Teshuvah (Maginei Eretz). """
import json, re, sys, os, gzip, glob
T = sys.argv[1]
def L(pat): return json.load(open(glob.glob(os.path.join(T, pat))[0]))
SA = L('shulchan-arukh-orach-chayim-*/Hebrew/merged-*.json')['text']
BH = L('ba-er-hetev-on-shulchan-arukh-orach-chayim-*/Hebrew/merged-*.json')['text']
ST = L('sha-arei-teshuvah-on-shulchan-arukh-orach-chayim-*/Hebrew/merged-*.json')['text']
def en_of(pat):
    try: return L(pat)['text']
    except Exception: return []
BHE = en_of('ba-er-hetev-on-shulchan-arukh-orach-chayim-*/English/merged-*.json')
STE = en_of('sha-arei-teshuvah-on-shulchan-arukh-orach-chayim-*/English/merged-*.json')
NIK = re.compile('[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]')
def words(h): return [w for w in re.sub('[^\u05D0-\u05EA ]', ' ', NIK.sub('', re.sub('<[^>]+>', ' ', h))).split() if w]
TAG = re.compile(r'<i data-commentator="?([^"]+)"[^>]*?data-order="(\d+)"[^>]*></i>')
def places(si):
    """every Ba'er Heitev / Sha'arei Teshuvah marker in the siman: commentator -> order -> (se'if, before, after)"""
    out = {"Ba'er Hetev": {}, "Sha'arei Teshuvah": {}}
    for j, h in enumerate(SA[si] if si < len(SA) else []):
        h = re.sub(r'^<b>[^<]*</b><br>', '', h)   # the siman heading in se'if 1
        pos = 0; toks = []
        for m in re.finditer(r'<i [^>]*></i>|[^<]+|<[^>]+>', h):
            t = m.group(0)
            if t.startswith('<i '):
                mm = TAG.match(t)
                if mm and mm.group(1) in out: toks.append(('T', mm.group(1), int(mm.group(2))))
            elif not t.startswith('<'): toks += [('W', w) for w in words(t)]
        ws = [x[1] for x in toks if x[0] == 'W']; k = 0
        for x in toks:
            if x[0] == 'W': k += 1
            else: out[x[1]].setdefault(x[2], (j + 1, ws[max(0, k - 3):k], ws[k:k + 3]))
    return out
def dib(h):
    m = re.match(r'\s*<b>(.*?)</b>', h or ''); return words(m.group(1)) if m else []
def find_seif(si, q):
    """the se'if whose text holds the quoted words (first two words, ו/י spelling loose)"""
    norm = lambda w: w[0] + re.sub('[וי]', '', w[1:])
    q = [norm(w) for w in q if w not in ('וכו', 'כו', 'וכולי', 'שם', 'בהגה', 'בהג"ה', 'בהגהה')][:2]
    if not q: return None
    for j, h in enumerate(SA[si] if si < len(SA) else []):
        ws = [norm(w) for w in words(h)]
        for k in range(len(ws)):
            if ws[k:k + len(q)] == q: return (j + 1, ws[max(0, k - 3):k], ws[k:k + 3])
    return None
os.makedirs('data/mbx', exist_ok=True)
stats = {'b': [0, 0], 't': [0, 0, 0]}
for si in range(697):
    P = places(si); rec = {'b': [], 't': []}
    for key, src, eng, com in (('b', BH, BHE, "Ba'er Hetev"), ('t', ST, STE, "Sha'arei Teshuvah")):
        items = src[si] if si < len(src) else []
        last = None
        for n, he in enumerate(items, 1):
            if not he or not he.strip(): continue
            en = ''
            try: en = eng[si][n - 1] or ''
            except Exception: pass
            pl, how = P[com].get(n), 'tag'
            if not pl:
                pl, how = find_seif(si, dib(he)), 'words'
            if not pl and last: pl, how = (last[0], [], []), 'follows'
            if pl: last = pl
            rec[key].append({'n': n, 's': pl[0] if pl else 0, 'p': pl[1] if pl else [], 'x': pl[2] if pl else [], 'he': he.strip(), 'en': en, 'how': how if pl else ''})
            st = stats[key]; st[0] += 1
            if how == 'tag' and pl: st[1] += 1
            elif key == 't' and pl: st[2] += 1
    if rec['b'] or rec['t']:
        with gzip.open('data/mbx/oc-%d.json.gz' % (si + 1), 'wt', encoding='utf-8') as f: json.dump(rec, f, ensure_ascii=False, separators=(',', ':'))
print(stats)
