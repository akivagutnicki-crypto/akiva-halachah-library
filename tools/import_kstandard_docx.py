#!/usr/bin/env python3
"""Bring a "Kiddushin Standard" Word edition of part of a masechta into the Elucidated Talmud Bavli section.

Usage (from the repository's root):
    python3 tools/import_kstandard_docx.py PACK DOCX [--dry] [--report FILE]
    e.g. python3 tools/import_kstandard_docx.py shabbat Maseches_Shabbos_14a_40a_Elucidated_Interlinear.docx

The Word file (plain paragraphs, tables, no footnotes or links), per amud:
    "<Masechta> Daf 14a  —  דַּף ..."             the amud
    "Daf Overview: ..."                          its background
    "[GEMARA] 14a:1 — title" / "[MISHNAH] ..."   a line (Sefaria's numbering), then
        "Concept Background: ..."                (some lines)
        "Shakla v'Tarya (Step): ..."
        the interlinear paragraph (Hebrew — English ...)
        "Elucidation & Meforshim Flow: ..."
        "Commentary & Sources: ... [Sources: ...]"
    "Daf 14a — Background Notes & Key Terms" + table  Term (Sage|Background|Pasuk|Place|Word) | Explanation
    "Daf 14a — Shakla v'Tarya Roadmap" + table         Stage | Summary
    "Daf 14a Bottom-Line Maskana: ..."
    "Daf 14a — Halachah l'Ma'aseh" + one paragraph per ruling: "Title [sources]: text"
    "Yerushalmi: ... | Continues: ..."
    "Perek N: ..." banners between amudim

The amudim must already be in the app (built from the masechta's Word edition): this script checks that every line's
Hebrew and English are the same as the app's (and the Hebrew as Sefaria's) and stops if not, so no text can change unseen.
It then writes, for the amudim of the file:
    tools/etb_boxes/PACK.json        Concept Background, Shakla v'Tarya (step), Elucidation per line
    tools/etb_background/PACK.json   the Key Terms placed at the phrase where each appears (sages, background, places, words, pesukim
                                     with the full verse), never at the end of the amud; a term found nowhere in the lines is reported
    tools/etb_extras/PACK.json       Connections (Continues + Yerushalmi with links) and the titled Halachah l'Ma'aseh with in-app links
and in the amud files: the note of each line (the file's Commentary & Sources, keeping the app's source links), the Maskana and
the roadmap. Then it runs tools/etb_standard.py for the pack. Every source it cannot verify is listed in the report.
"""
import difflib, gzip, json, os, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
PACK, DOCX = ARGS[0], ARGS[1]
DRY = '--dry' in sys.argv
REPORT = sys.argv[sys.argv.index('--report') + 1] if '--report' in sys.argv else None
D = ROOT / 'data'
issues = []
def issue(a, what): issues.append(f'{a}: {what}')

# ---------- read the Word file ----------
import docx
from docx.table import Table
from docx.text.paragraph import Paragraph
doc = docx.Document(DOCX)
def blocks():
    for el in doc.element.body.iterchildren():
        if el.tag.endswith('}p'): yield Paragraph(el, doc)
        elif el.tag.endswith('}tbl'): yield Table(el, doc)
F, cur, line, pend = {}, None, None, None
for b in blocks():
    if isinstance(b, Table):
        rows = [[c.text.strip() for c in r.cells] for r in b.rows]
        if cur and pend in ('terms', 'rm'): F[cur][pend] = [r for r in rows[1:] if any(r)]
        continue
    t = b.text.strip()
    if not t: continue
    m = re.match(r'(?:[A-Z][\w\']+ )+Daf (\d+[ab])\s+—', t)
    if m: cur = m[1]; F[cur] = {'lines': [], 'hl': []}; pend = line = None; continue
    if not cur: continue
    if re.match(r'Perek \d+:', t): pend = None; line = None; continue
    m = re.match(r'\[(GEMARA|MISHNAH)\] (\d+[ab]):(\d+) —\s*(.*)', t)
    if m: line = {'k': m[1], 'n': int(m[3]), 't': m[4].strip(), 'raw': []}; F[cur]['lines'].append(line); pend = None; continue
    if t.startswith('Daf Overview:'): F[cur]['bg'] = t.split(':', 1)[1].strip(); continue
    if re.match(r'Daf \d+[ab] — Background Notes', t): pend = 'terms'; line = None; continue
    if re.match(r"Daf \d+[ab] — Shakla v'Tarya Roadmap", t): pend = 'rm'; continue
    if re.match(r'Daf \d+[ab] Bottom-Line Maskana:', t): F[cur]['mk'] = t.split(':', 1)[1].strip(); continue
    if re.match(r"Daf \d+[ab] — Halachah", t): pend = 'hl'; continue
    if re.match(r"Yerushalmi( Parallel| [A-Z][\w']+ \d+:\d+(?:[–-]\d+)?)\s*(\([^)]*\))?:", t) and not t.startswith('Yerushalmi:'):
        y = 'Yerushalmi: ' + re.sub(r'^Yerushalmi Parallel:\s*', '', t)
        F[cur]['cx'] = (F[cur]['cx'] + ' | ' + y) if F[cur].get('cx') else y; pend = None; continue
    if t.startswith('Yerushalmi:') or t.startswith('Continues:') or re.match(r'Continues (from|on)\b', t, re.I): F[cur]['cx'] = t; pend = None; continue
    if pend == 'hl': F[cur]['hl'].append(t); continue
    if line is None: issue(cur, f'paragraph outside any line: {t[:80]}'); continue
    m = re.match(r"(Concept Background|Shakla v'Tarya \(([^)]*)\)|Elucidation & Meforshim Flow|Commentary & Sources):\s*(.*)", t, re.S)
    if m:
        key = {'Con': 'cb', 'Sha': 'sh', 'Elu': 'el', 'Com': 'cs'}[m[1][:3]]
        line[key] = [m[2].strip(), m[3].strip()] if key == 'sh' else m[3].strip(); continue
    line['raw'].append(t)

# ---------- check against the app and Sefaria ----------
nk = lambda t: re.sub(r'[\u0591-\u05C7]', '', t)
heb = lambda t: re.sub(r'[ויא]', '', re.sub(r'[^\u05D0-\u05EA]', '', re.sub(r'מתניתין', 'מתני', re.sub(r'גמרא', 'גמ', nk(t)))).translate(str.maketrans('ךםןףץ', 'כמנפצ')))
eng = lambda t: re.sub(r'[^a-z ]', '', re.sub(r'[\u0590-\u05FF]+', '', t.lower())).split()
ratio = lambda a, b: difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
amudim = {}
for a, v in F.items():
    f = D / f'etb/{PACK}/{a}.json.gz'
    if not f.exists(): sys.exit(f'{a} is not in the app; build the masechta first')
    A = json.loads(gzip.decompress(f.read_bytes())); S = json.loads(gzip.decompress((D / f'texts/{PACK}/{a}.json.gz').read_bytes()))['s']
    if [x['n'] for x in v['lines']] != list(range(1, len(S) + 1)) or len(A['d']) != len(S): sys.exit(f'{a}: the file has lines {[x["n"] for x in v["lines"]]}, the app {len(A["d"])}, Sefaria {len(S)}')
    for x in v['lines']:
        L = A['d'][x['n'] - 1]; raw = ' '.join(x['raw'])
        if ratio(heb(raw), heb(' '.join(p[0] for p in L['ph']))) < .95: sys.exit(f'{a}:{x["n"]}: the Hebrew differs from the app')
        if ratio(heb(raw), heb(S[x['n'] - 1][0])) < .8: sys.exit(f'{a}:{x["n"]}: the Hebrew differs from Sefaria')
        if ratio(eng(raw), eng(' '.join(p[1] for p in L['ph']))) < .9: sys.exit(f'{a}:{x["n"]}: the English differs from the app')
        for k in ('sh', 'el'):
            if not x.get(k): issue(a, f'line {x["n"]} has no {k}')
    amudim[a] = A

# ---------- placing a term at its phrase ----------
BOOKS = {'Bereishis': 'Genesis', 'Shemos': 'Exodus', 'Vayikra': 'Leviticus', 'Bamidbar': 'Numbers', 'Devarim': 'Deuteronomy', 'Tehillim': 'Psalms',
         'Mishlei': 'Proverbs', 'Koheles': 'Ecclesiastes', 'Yeshayahu': 'Isaiah', 'Yirmeyahu': 'Jeremiah', 'Yechezkel': 'Ezekiel', 'Iyov': 'Job',
         'Yehoshua': 'Joshua', 'Shoftim': 'Judges', 'Rus': 'Ruth', 'Esther': 'Esther', 'Daniel': 'Daniel', 'Ezra': 'Ezra', 'Nechemiah': 'Nehemiah',
         'Nechemyah': 'Nehemiah', 'Shir HaShirim': 'Song of Songs', 'Eichah': 'Lamentations', 'Hoshea': 'Hosea', 'Yoel': 'Joel', 'Amos': 'Amos',
         'Ovadiah': 'Obadiah', 'Yonah': 'Jonah', 'Michah': 'Micah', 'Nachum': 'Nahum', 'Chavakuk': 'Habakkuk', 'Tzefaniah': 'Zephaniah',
         'Chaggai': 'Haggai', 'Zechariah': 'Zechariah', 'Zecharyah': 'Zechariah', 'Malachi': 'Malachi', 'Shmuel I': 'I Samuel', 'Shmuel II': 'II Samuel',
         'Melachim I': 'I Kings', 'Melachim II': 'II Kings', 'Divrei HaYamim I': 'I Chronicles', 'Divrei HaYamim II': 'II Chronicles'}
fold = lambda s: re.sub(r"[^a-z0-9 ]", '', re.sub(r"[’'`\-]", '', s.lower()))
def find_phrase(A, needles, prefer=None):
    """the first phrase (line, phrase) whose English has one of the needles; else the first line whose boxes do (its first phrase)"""
    needles = [fold(n) for n in needles if n and len(fold(n)) >= 3]
    order = list(range(len(A['d'])))
    for n in needles:
        rx = re.compile(r'\b' + re.escape(n) + r'\b')
        for i in order:
            for j, p in enumerate(A['d'][i]['ph']):
                if rx.search(fold(p[1])): return i + 1, j + 1, 'phrase'
    for n in needles:
        rx = re.compile(r'\b' + re.escape(n) + r'\b')
        for i in order:
            bx = prefer.get(i + 1, '') if prefer else ''
            if rx.search(fold(bx)): return i + 1, 1, 'line'
    return None
# a transliterated term (Mei Me'aros Mechunasin) is found in the Hebrew by its consonants: מי מערות מכונסין
HEBC = str.maketrans({'ב': 'B', 'ג': 'G', 'ד': 'D', 'ז': 'Z', 'ח': 'K', 'ט': 'S', 'כ': 'K', 'ך': 'K', 'ל': 'L', 'מ': 'M', 'ם': 'M', 'נ': 'N', 'ן': 'N', 'ס': 'S',
                      'פ': 'P', 'ף': 'P', 'צ': 'C', 'ץ': 'C', 'ק': 'K', 'ר': 'R', 'ש': 'S', 'ת': 'S', 'א': '', 'ה': '', 'ו': '', 'י': '', 'ע': ''})
def hskel(t): return re.sub(r'[^\u05D0-\u05EA]', '', nk(t)).translate(HEBC)
def lskel(t):
    t = re.sub(r"[^a-z]", '', t.lower())
    for a_, b_ in (('sh', 'S'), ('ch', 'K'), ('kh', 'K'), ('tz', 'C'), ('ts', 'C'), ('th', 'S')): t = t.replace(a_, b_)
    t = t.translate(str.maketrans({'b': 'B', 'v': 'B', 'w': 'B', 'g': 'G', 'd': 'D', 'z': 'Z', 't': 'S', 's': 'S', 'k': 'K', 'q': 'K', 'c': 'K', 'l': 'L', 'm': 'M',
                                   'n': 'N', 'p': 'P', 'f': 'P', 'r': 'R', 'x': 'KS', 'j': 'G'}))
    return re.sub(r'[a-z]', '', t)
def find_hebrew(A, names):
    """(line, phrase) where the term's consonants begin in the Hebrew: exactly, or nearly (a term of six or more, 88%)"""
    best = None
    for nm in names:
        k = lskel(re.sub(r'\(.*?\)', '', nm))
        if len(k) < 4: continue
        for i, L in enumerate(A['d']):
            hs = [hskel(p[0]) for p in L['ph']]; text = ''.join(hs); starts = []
            for h in hs: starts.append(sum(len(x) for x in hs[:len(starts)]))
            at = lambda pos: max(j for j, st in enumerate(starts) if st <= pos) + 1
            pos = text.find(k)
            if pos >= 0: return i + 1, at(pos), 'phrase'
            if len(k) >= 6:
                for st in range(0, max(1, len(text) - len(k) + 1)):
                    r = ratio(k, text[st:st + len(k)])
                    if r >= .88 and (not best or r > best[0]): best = (r, i + 1, at(st))
    return (best[1], best[2], 'phrase') if best else None
def best_phrase(A, i, names, text):
    """within line i: the phrase that names the term (English or Hebrew consonants), else the one sharing most words with its explanation"""
    ph = A['d'][i - 1]['ph']
    for j, p in enumerate(ph, 1):
        if any(len(fold(n)) >= 3 and re.search(r'\b' + re.escape(fold(n)) + r'\b', fold(p[1])) for n in names): return j
        if any(len(k := lskel(re.sub(r'\(.*?\)', '', n))) >= 4 and k in hskel(p[0]) for n in names): return j
    w = set(x for x in fold(' '.join(names) + ' ' + text).split() if len(x) > 3)
    sc = [(len(w & set(fold(p[1]).split())), -j, j) for j, p in enumerate(ph, 1)]
    best = max(sc)
    return best[2] if best[0] > 0 else 1
def find_by_meaning(A, text, linebox):
    """last resort: the line whose boxes share the most words with the term's explanation"""
    w = set(x for x in fold(text).split() if len(x) > 4)
    sc = sorted(((len(w & set(fold(linebox.get(i + 1, '')).split())), i + 1) for i in range(len(A['d']))), reverse=True)
    return (sc[0][1], 1, 'meaning') if sc and sc[0][0] >= 2 else None
XL = {}
def tanach_line(a, en_book, c, v):
    """the line that Sefaria's links tie to this verse"""
    if a not in XL:
        f = D / f'x/{PACK}/{a}.json.gz'; XL[a] = json.loads(gzip.decompress(f.read_bytes())).get('l', {}) if f.exists() else {}
    for ln, es in XL[a].items():
        for e in es:
            if e[0] == 'Tanach' and re.fullmatch(rf'{re.escape(en_book)} {c}(?::{v})?', e[1]): return int(ln) + (0 if ln == '0' else 0)
    return None
def verse_text(book_en, c, v):
    f = D / f"texts/{book_en.lower().replace(' ', '-')}/{c}.json.gz"
    if not f.exists(): return None
    s = json.loads(gzip.decompress(f.read_bytes()))['s']
    if v > len(s): return None
    he, en = [re.sub(r'<[^>]+>', '', x).strip() for x in s[v - 1][:2]]
    return re.sub(r'[\u0591-\u05AF\u05BD]', '', he).replace('׀', ''), en

# ---------- halachah sources ----------
RN = {'Shabbos': 'Sabbath', 'Chanukah': 'Scroll of Esther and Hanukkah', 'Keilim': 'Vessels', 'Mikvaos': 'Immersion Pools', "Tum'as Meis": 'Defilement by a Corpse',
      'Tumas Meis': 'Defilement by a Corpse', 'Yom Tov': 'Rest on a Holiday', 'Tzitzis': 'Fringes', "De'os": 'Human Dispositions', 'Shear Avos HaTumos': 'Other Sources of Defilement',
      "She'ar Avos HaTumos": 'Other Sources of Defilement', 'Bikkurim': 'First Fruits and other Gifts to Priests Outside the Sanctuary',
      'Sanhedrin': 'The Sanhedrin and the Penalties within Their Jurisdiction', "Tum'as Ochalin": 'Defilement of Foods', 'Tumas Ochalin': 'Defilement of Foods',
      "Ma'achalos Asuros": 'Forbidden Foods', 'Terumos': 'Heave Offerings', 'Melachim': 'Kings and Wars', 'Tefillah': 'Prayer and the Priestly Blessing',
      "Tum'as Tzara'as": 'Defilement by Leprosy', "Kil'ayim": 'Diverse Species', 'Kilayim': 'Diverse Species', 'Tefillin': 'Tefillin, Mezuzah and the Torah Scroll',
      'Rotzeiach': 'Murderer and the Preservation of Life', 'Berachos': 'Blessings', 'Chametz uMatzah': 'Leavened and Unleavened Bread', 'Shofar': 'Shofar, Sukkah and Lulav',
      'Lulav': 'Shofar, Sukkah and Lulav', 'Sukkah': 'Shofar, Sukkah and Lulav', 'Ishus': 'Marriage', 'Talmud Torah': 'Torah Study', 'Avodah Zarah': 'Foreign Worship and Customs of the Nations',
      'Shechitah': 'Ritual Slaughter', 'Eruvin': 'Eruvin', 'Avel': 'Mourning', 'Teshuvah': 'Repentance', 'Yesodei HaTorah': 'Foundations of the Torah', 'Mezuzah': 'Tefillin, Mezuzah and the Torah Scroll',
      'Sefer Torah': 'Tefillin, Mezuzah and the Torah Scroll', 'Nedarim': 'Vows', 'Shevuos': 'Oaths', 'Issurei Biah': 'Forbidden Intercourse', "Issurei Bi'ah": 'Forbidden Intercourse',
      'Shvisas Asor': 'Rest on the Tenth of Tishrei', 'Taaniyos': 'Fasts', "Ta'aniyos": 'Fasts', 'Mamrim': 'Rebels', 'Edus': 'Testimony', 'Matnos Aniyim': 'Gifts to the Poor', 'Bias HaMikdash': 'Admission into the Sanctuary', "Bi'as HaMikdash": 'Admission into the Sanctuary', 'Beis HaBechirah': 'The Chosen Temple', 'Klei HaMikdash': 'Vessels of the Sanctuary and Those who Serve Therein', 'Shekalim': 'Sheqel Dues', 'Tum\'as Meis': 'Defilement by a Corpse', 'Shofar veSukkah': 'Shofar, Sukkah and Lulav', 'Shofar VeSukkah': 'Shofar, Sukkah and Lulav', 'Shofar, Sukkah veLulav': 'Shofar, Sukkah and Lulav', "Ma'aser Sheni": "Second Tithes and Fourth Year's Fruit", 'Maaser Sheni': "Second Tithes and Fourth Year's Fruit", "Ma'aser": 'Tithes', 'Maaser': 'Tithes', "Ma'asros": 'Tithes'}
RN.update({k: v for k, v in {"Shemittah v'Yovel":'Sabbatical Year and the Jubilee','Shemittah VeYovel':'Sabbatical Year and the Jubilee','Shemitah VeYovel':'Sabbatical Year and the Jubilee','Chametz UMatzah':'Leavened and Unleavened Bread','Taanios':'Fasts',"Ta'anios":'Fasts','Aveil':'Mourning','Avel':'Mourning','Eivel':'Mourning','Gerushin':'Divorce','Geirushin':'Divorce','Kerias Shema':'Reading the Shema','Krias Shema':'Reading the Shema','Maaser Sheini':"Second Tithes and Fourth Year's Fruit","Ma'aser Sheini":"Second Tithes and Fourth Year's Fruit",'Shekalim':'Sheqel Dues','Kilayim':'Diverse Species','Shevisas Yom Tov':'Rest on a Holiday','Tumas Meis':'Defilement by a Corpse','Megillah':'Scroll of Esther and Hanukkah','Matnos Aniyim':'Gifts to the Poor',"Ma'aseh HaKorbanos":'Sacrificial Procedure','Bechoros':'Firstlings',"Me'ilah":'Trespass','Pesulei HaMukdashin':'Sacrifices Rendered Unfit','Korban Pesach':'Paschal Offering','Nezirus':'Nazariteship','Talmud Torah':'Torah Study','Chametz U\'Matzah':'Leavened and Unleavened Bread','Temidin u\'Musafin':'Daily Offerings and Additional Offerings','Temidin uMusafin':'Daily Offerings and Additional Offerings','Temidin U\'Musafin':'Daily Offerings and Additional Offerings','Klei HaMikdash':'Vessels of the Sanctuary and Those who Serve Therein','Beis HaBechirah':'The Chosen Temple',"Bi'as HaMikdash":'Admission into the Sanctuary','Nachalos':'Inheritances','Arachin VeCharamim':'Appraisals and Devoted Property','Arachin VaCharamin':'Appraisals and Devoted Property','Arachin vaCharamim':'Appraisals and Devoted Property','Arachin':'Appraisals and Devoted Property','Temurah':'Substitution','Parah Adumah':'Red Heifer','Sanhedrin':'The Sanhedrin and the Penalties within Their Jurisdiction',"Ma'aser":'Tithes',"Ma'aser Sheni veNeta Revai":"Second Tithes and Fourth Year's Fruit","Ma'aser Sheni":"Second Tithes and Fourth Year's Fruit",'Mikvaos':'Immersion Pools','Shekel':'Sheqel Dues','Issurei Mizbe\'ach':'Things Forbidden on the Altar','Chagigah':'Festival Offering','Avodas Yom HaKippurim':'Service on the Day of Atonement','Kiddush HaChodesh':'Sanctification of the New Month','Shemittah veYovel':'Sabbatical Year and the Jubilee','Gezeilah':'Robbery and Lost Property','Gezeilah va\'Aveidah':'Robbery and Lost Property','Mechusrei Kaparah':'Offerings for Those with Incomplete Atonement','Shegagos':'Offerings for Unintentional Transgressions','Terumos':'Heave Offerings','Bikkurim':'First Fruits and other Gifts to Priests Outside the Sanctuary','Sotah':'Woman Suspected of Infidelity','Shabbos':'Sabbath','Ishus':'Marriage','Avodah Zarah':'Foreign Worship and Customs of the Nations','Tefillah':'Prayer and the Priestly Blessing','Nedarim':'Vows','Shevuos':'Oaths','Malveh veLoveh':'Creditor and Debtor','Mechirah':'Sales','Avadim':'Slaves'}.items() if k not in RN})
RN.update({"Metamei Mishkav u'Moshav": 'Those who Defile Bed or Seat', 'Metamei Mishkav u-Moshav': 'Those who Defile Bed or Seat', 'Metamei Mishkav uMoshav': 'Those who Defile Bed or Seat', "She'ar Avos ha-Tum'os": 'Other Sources of Defilement', "She'ar Avos HaTum'os": 'Other Sources of Defilement', "She'ar Avos HaTumos": 'Other Sources of Defilement', "She'ar Avos haTumos": 'Other Sources of Defilement', "Tum'as Mes": 'Defilement by a Corpse', 'Tumas Mes': 'Defilement by a Corpse', "Tum'as Meis": 'Defilement by a Corpse', 'Kelim': 'Vessels', 'Keilim': 'Vessels', 'Issurei Biah': 'Forbidden Intercourse', "Issurei Bi'ah": 'Forbidden Intercourse', 'Mechusrei Kapparah': 'Offerings for Those with Incomplete Atonement', 'Terumos': 'Heave Offerings', 'Parah Adumah': 'Red Heifer', "Tum'as Tzara'as": 'Defilement by Leprosy', 'Tumas Tzaraas': 'Defilement by Leprosy', 'Gerushin': 'Divorce', "Kerias Shema": 'Reading the Shema', "Avos HaTum'os": 'Other Sources of Defilement'})
ENSHORT = {'bed or seat': 'Those who Defile Bed or Seat', 'other sources': 'Other Sources of Defilement', 'entry into the sanctuary': 'Admission into the Sanctuary', 'offerings': 'Sacrificial Procedure', 'corpse defilement': 'Defilement by a Corpse', 'reciting the shema': 'Reading the Shema', 'forbidden intercourse': 'Forbidden Intercourse', 'heave offerings': 'Heave Offerings', 'rebels': 'Rebels', 'torah study': 'Torah Study', 'tithes': 'Tithes'}
RN.update({'IB': 'Forbidden Intercourse', 'Yibbum': 'Levirate Marriage and Release', 'Yibum': 'Levirate Marriage and Release', "Ma'achalos Assuros": 'Forbidden Foods', 'Maachalos Assuros': 'Forbidden Foods', "Metam'ei Mishkav u'Moshav": 'Those who Defile Bed or Seat', 'Yibum vaChalitzah': 'Levirate Marriage and Release', 'Yibum VaChalitzah': 'Levirate Marriage and Release', 'Yibum veChalitzah': 'Levirate Marriage and Release', 'Yibbum vaChalitzah': 'Levirate Marriage and Release', 'Terumot': 'Heave Offerings', 'Shvitat Asor': 'Rest on the Tenth of Tishrei', 'Shevisas Asor': 'Rest on the Tenth of Tishrei', 'Mechusarei Kaparah': 'Offerings for Those with Incomplete Atonement', 'Deos': 'Human Dispositions', "Issurei Mizbei'ach": 'Things Forbidden on the Altar', 'Issurei Mizbeach': 'Things Forbidden on the Altar', 'Issurei HaMizbeiach': 'Things Forbidden on the Altar', "Issurei HaMizbei'ach": 'Things Forbidden on the Altar', "Rotzeiach u'Shmiras Nefesh": 'Murderer and the Preservation of Life', "Rotzei'ach U'Shemiras Nefesh": 'Murderer and the Preservation of Life', "Rotzei'ach u'Shemiras Nefesh": 'Murderer and the Preservation of Life', "Rotzeach U'Shemiras Nefesh": 'Murderer and the Preservation of Life', "Rotzeach u'Shmiras Nefesh": 'Murderer and the Preservation of Life', "Rotzeach u'Shemiras HaNefesh": 'Murderer and the Preservation of Life'})
RN.update({'Sechirus': 'Hiring', "She'eilah u'Fikadon": 'Borrowing and Deposit', "She'eilah uFikadon": 'Borrowing and Deposit', "Sh'eilah u'Fikadon": 'Borrowing and Deposit'})
RN.update({'Matanos Aniyim': 'Gifts to the Poor', "Matanos Aniyim": 'Gifts to the Poor', "Rotze'ach": 'Murderer and the Preservation of Life', 'Rotzeach': 'Murderer and the Preservation of Life', "Rotze'ach uShmiras HaNefesh": 'Murderer and the Preservation of Life'})
RN.update({"Chametz u'Matzah": 'Leavened and Unleavened Bread', 'Chametz uMatzah': 'Leavened and Unleavened Bread', "Chametz U'Matzah": 'Leavened and Unleavened Bread', 'Chametz Umatzah': 'Leavened and Unleavened Bread', "Tum'as Ochlin": 'Defilement of Foods', "She'ar Avos HaTum'os": 'Other Sources of Defilement', "Bi'as HaMikdash": 'Admission into the Sanctuary', 'Metamei Mishkav uMoshav': 'Those who Defile Bed or Seat', "Metam'ei Mishkav U'Moshav": 'Those who Defile Bed or Seat', 'Parah Adumah': 'Red Heifer', "Issurei Mizbe'ach": 'Things Forbidden on the Altar', 'Maaseh HaKorbanos': 'Sacrificial Procedure', 'Pesulei HaMukdashin': 'Sacrifices Rendered Unfit', 'Temidin uMusafin': 'Daily Offerings and Additional Offerings', 'Korban Pesach': 'Paschal Offering', 'Milah': 'Circumcision', 'Eidus': 'Testimony', 'Avodas Kochavim': 'Foreign Worship and Customs of the Nations', 'Avodah Zarah': 'Foreign Worship and Customs of the Nations', "She'ar Avos HaTumah": 'Other Sources of Defilement', "She'ar Avos HaTum'ah": 'Other Sources of Defilement', "Avos HaTum'os": 'Other Sources of Defilement', 'Avos HaTumos': 'Other Sources of Defilement', 'Issurei Mizbeiach': 'Things Forbidden on the Altar', "Issurei Mizbe'ach": 'Things Forbidden on the Altar', 'Shemitah': 'Sabbatical Year and the Jubilee', 'Shemittah': 'Sabbatical Year and the Jubilee', "Shemittah V'Yovel": 'Sabbatical Year and the Jubilee', "Shemitah V'Yovel": 'Sabbatical Year and the Jubilee', 'Shemittah veYovel': 'Sabbatical Year and the Jubilee', 'Mechusrei Kapparah': 'Offerings for Those with Incomplete Atonement', 'Mechusrei Kaparah': 'Offerings for Those with Incomplete Atonement', "Ma'achalot Asurot": 'Forbidden Foods', "Ma'achalos Asuros": 'Forbidden Foods', 'Maachalos Asuros': 'Forbidden Foods', 'Chametz': 'Leavened and Unleavened Bread', "Malveh v'Loveh": 'Creditor and Debtor', 'Malveh veLoveh': 'Creditor and Debtor', 'Pesulei HaMukdashim': 'Sacrifices Rendered Unfit', 'Avos HaTumah': 'Other Sources of Defilement', "Avos HaTum'ah": 'Other Sources of Defilement', "Bi'as Mikdash": 'Admission into the Sanctuary', 'Bias Mikdash': 'Admission into the Sanctuary', 'Kiddush HaChodesh': 'Sanctification of the New Month', 'Shechitah': 'Ritual Slaughter'})
TANACH = {'Bereishis','Shemos','Vayikra','Bamidbar','Devarim','Yehoshua','Shoftim','Yeshayahu','Yirmeyahu','Yechezkel','Tehillim','Mishlei','Iyov','Melachim','Shmuel','Divrei HaYamim','Koheles','Rus','Esther','Daniel','Ezra','Nechemyah','Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Isaiah','Psalms','Proverbs'}
SEC = {'OC': ('oc', 'Orach Chaim'), 'YD': ('yd', "Yoreh De'ah"), 'EH': ('eh', 'Even HaEzer'), 'CM': ('cm', 'Choshen Mishpat')}
WORKS = {'MB': ('mb', 'Mishnah Berurah'), 'AH': ('ah', 'Aruch HaShulchan'), 'HaRav': ('harav', 'Shulchan Aruch HaRav'), 'KH': ('kh', 'Kaf HaChaim')}
_pages = {}
def anchors(name):
    if name not in _pages:
        f = D / f'pages/{name}.json.gz'
        _pages[name] = (set(re.findall(r'data-a=\\?"([a-z]+\d+)', s := json.dumps(json.loads(gzip.decompress(f.read_bytes())), ensure_ascii=False))), s) if f.exists() else None
    return _pages[name]
def rambam_ok(en, c, h):
    f = D / f"texts/mishneh-torah-{en.lower().replace(',', '').replace(' ', '-')}/{c}.json.gz"
    return None if not f.exists() else int(h) <= len(json.loads(gzip.decompress(f.read_bytes()))['s'])

def _nk(x):
    x = x.lower().replace("'", '').replace('-', '').replace(' ', '').replace('bb', 'b').replace('ss', 's').replace('ei', 'e').replace('ch', 'k')
    x = re.sub(r'(va|ve|u)(?=kalitzah|moshav|fikadon|matzah|loveh|yovel|nitan|shutfin|matanah|mazik)', '', x)
    return x
_RNK = {}
def rnget(name):
    if not _RNK:
        for k, v in RN.items(): _RNK.setdefault(_nk(k), v)
        for v in set(RN.values()): _RNK.setdefault(_nk(v), v)
        for k, v in ENSHORT.items(): _RNK.setdefault(_nk(k), v)
    return RN.get(name) or ENSHORT.get(name.lower()) or _RNK.get(_nk(name))
TITLE = json.loads((D / 'toc.json').read_text())
SEF = next(b for b in TITLE if b['p'] == PACK).get('s') or PACK.replace('-', ' ').title()
def halachah(a, entry, drop):
    m = re.match(r'(.*?)\s*\[([^\]]*)\]:\s*(.*)', entry, re.S)
    if not m: issue(a, f'halachah without [sources]: {entry[:80]}'); return None
    title, src, text = m[1].strip(), m[2].strip(), m[3].strip()
    src = src.replace('’', "'").replace('‘', "'").replace('ʼ', "'")
    src = re.sub(r"\b(?:Ch\.|Chapter|Perek)\s+(\d+)", r"\1", src)
    src = re.sub(r"(\d+):(\d+)\s*[–-]\s*\1:(\d+)", r"\1:\2–\3", src)
    src = re.sub(r"(?<![:\d])(\d+)\s*[–-]\s*\d+(?![:\d])(?=\s*(?:[;,\]]|$))", r"\1", src)
    daf = int(re.match(r'\d+', a)[0]); links, kept = [], []
    ctx = {'work': None, 'sec': None, 'si': None, 'rambam': None, 'hsec': None}
    toks = []
    src = re.sub(r"Shofar, Sukkah v(?:e|')?\s*Lulav", 'Shofar veSukkah', src)
    src = re.sub(r"(^|[;\[]\s*)Kodashim (\d+:\d+)", r"\1Aruch HaShulchan HeAtid; Kodashim \2", src)
    src = re.sub(r"(^|[;\[]\s*)(Temidin u'Musafin|Temidin uMusafin|Ma'aseh HaKorbanos|Klei HaMikdash|Beis HaBechirah) (\d+:\d+)", r"\1Rambam Hilchos \2 \3", src)
    for t in [t.split(' / ')[0].strip() for t in re.split(r'[;,]\s*|\s+·\s+|\s+&\s+', src) if t.strip()]:
        mm = re.match(r'(.*?)\s*\((AH|MB|KH|HaRav|BH)\)$', t)
        if mm and re.search(r'(\d+):(\d+)$', mm[1]) and mm[2] != 'BH':   # "OC 340:15 (AH)": the se'if is the AH's
            n2 = re.search(r'(\d+):(\d+)$', mm[1]); toks += [mm[1][:n2.start()] + n2[1], f'{mm[2]} {n2[1]}:{n2[2]}']
        else:
            toks += [mm[1], mm[2]] if mm else [t]
    _t2 = []
    for t in toks:
        t = re.sub(r"^(?:AH |AHS )?HeAtid\b", 'Aruch HaShulchan HeAtid', t.replace("He'Atid", 'HeAtid'))
        t = re.sub(r"^(?:AHS|AhS|AHs)\b", 'AH', t); t = re.sub(r"^HARav\b", 'HaRav', t); t = re.sub(r"^Rema\s+(?=OC|YD|EH|CM)", 'SA ', t); t = re.sub(r"^Mishneh Torah\s+(?=[A-Z][\w']+.*\d+:\d+)", 'Rambam ', t); t = re.sub(r"^Shach\s+(\d+:\d+)", r'Shach YD \1', t)
        t = re.sub(r"^MT\s+", 'Rambam ', t); t = re.sub(r"\bOH\b", 'OC', t)
        lw = re.match(r"Laws of ([A-Z][\w' ]+?)(?:\s+(\d+:\d+.*))?$", t)
        if lw:
            enm = {'Mourning': 'Avel', 'Avodah Zarah': 'Avodah Zarah', 'Murder': 'Rotzeiach', 'Torah Study': 'Talmud Torah', 'Shabbat': 'Shabbos', 'Prayer': 'Tefillah'}.get(lw[1], lw[1])
            if lw[2]: t = f'Rambam {enm} {lw[2]}'
            else: continue
        if re.match(r"Tur\b", t): continue
        t = re.sub(r"\s*\(Aruch HaShulchan\)$", ' (AH)', t)
        mk = re.match(r"(.+?\d+),?\s+(s\.\s?k\.|os)\s+(\d+)$", t)
        if mk and re.match(r"(Mishnah Berurah|MB|Kaf HaChaim|KH)\b", mk[1]): _t2 += [mk[1], f"{'s.k.' if mk[2].startswith('s') else 'os'} {mk[3]}"]; continue
        mm2 = re.match(r'(.*?)\s*\((AH|MB|KH|HaRav)\)$', t)
        if mm2 and re.search(r'(\d+):(\d+)$', mm2[1]):
            n2 = re.search(r'(\d+):(\d+)$', mm2[1]); _t2 += [mm2[1], f'{mm2[2]} {n2[1]}:{n2[2]}']; continue
        _t2.append(t)
    toks = _t2
    toks = [re.sub(r"\bHarav\b", 'HaRav', re.sub(r"\b(?:Orach Chaim|Orach Chayim)\b", 'OC', re.sub(r"\bYoreh De'?ah\b", 'YD', re.sub(r"\bEven HaEzer\b", 'EH', re.sub(r"\bChoshen Mishpat\b", 'CM', t))))) for t in toks]
    selfref = False
    for tok in toks:
        if re.match(rf"{re.escape(SEF)}\s+\d+[ab]", tok) or re.match(r"[A-Z][A-Za-z' ]+ \d+[ab](?:[:\d–-]+[ab]?)*$", tok) and not re.match(r"(?:OC|YD|EH|CM|SA|MB|AH|KH|Rambam)\b", tok): selfref = True; continue   # a daf of the Gemara (cited in the text already)
        if re.match(r"\d+[ab](?:[–-]\d+[ab])?$", tok) or re.match(r"\d+[ab]:\d+(?:[–-]\d+)?$", tok): continue   # a bare daf (or daf:line)
        if selfref and re.match(r"[\d:–-]+$", tok): continue
        selfref = False
        if tok in drop: issue(a, f'"{title}": dropped "{tok}" (it does not say this)'); continue
        if re.match(r"(Tosafos|Tosfos|Rashi)\b", tok): continue
        if re.match(r"\d+$", tok) and links and links[-1][1].startswith('r:Mishneh Torah') and not re.search(r'\d+:\d+\|', links[-1][1]) and ctx['rambam']:
            q = re.match(r"r:Mishneh Torah, (.+) \d+\|", links[-1][1]); en_ = q[1]
            kept.append(tok); links.append([f"Rambam, Hilchos {ctx['rambam']} {tok}", f"r:Mishneh Torah, {en_} {tok}|https://www.sefaria.org/Mishneh_Torah,_{en_.replace(' ', '_')}.{tok}"]); continue
        _en = re.match(r"([A-Z][\w' \-]+?)\s+\d+(?::\d+)?(?:[–-]\d+)?$", tok)
        if _en and rnget(_en[1]) and _en[1] not in SEC and not re.match(r"(Shulchan Aruch|Aruch HaShulchan|Mishnah|Tosefta|Yerushalmi|Peah|Maasros|Taharos|Oktzin|Oholos|Kelim|Negaim|Parah|Mikvaos|Niddah|Zavim|Tevul Yom|Yadayim|Uktzin|Machshirin|Shabbos|Eruvin|Pesachim|Shekalim|Yoma|Sukkah|Beitzah|Megillah|Chagigah|Yevamos|Kesubos|Nedarim|Nazir|Sotah|Gittin|Kiddushin|Bava|Sanhedrin|Makkos|Shevuos|Eduyos|Avodah Zarah|Avos|Horayos|Zevachim|Menachos|Chullin|Bechoros|Arachin|Temurah|Kerisus|Meilah|Tamid|Middos|Kinnim|Berachos|Demai|Kilayim|Sheviis|Terumos|Challah|Orlah|Bikkurim)\b", _en[1]): ctx.update(work='rambam')
        pk = re.match(r"(Rambam,?\s+|Hilchos\s+|Hil\.\s+)?(?:Hilchos\s+)?([A-Z][\w' \-]+?)\s+(\d+)$", tok)
        if pk and (pk[1] or ctx['work'] == 'rambam'):
            nm = pk[2].strip(); en_ = rnget(nm)
            if en_ and nm not in SEC and not re.match(r"(Shulchan Aruch|Aruch HaShulchan|Mishnah Berurah|Kaf HaChaim|SA|AH|MB|KH)\b", nm):
                ctx.update(work='rambam', rambam=nm); kept.append(tok)
                links.append([f'Rambam, Hilchos {nm} {pk[3]}', f"r:Mishneh Torah, {en_} {pk[3]}|https://www.sefaria.org/Mishneh_Torah,_{en_.replace(' ', '_')}.{pk[3]}"]); continue
        kept.append(tok)
        m = re.match(r"(?:(Shulchan Aruch|SA|Aruch HaShulchan|AH|Mishnah Berurah|MB|Kaf HaChaim|KH|Shulchan Aruch HaRav|HaRav)\s+)?(OC|YD|EH|CM)?\s*(\d+)(?::(\d+)(?:[–-]\d+)?|[–-]\d+)?$", tok)
        if tok in ('Rambam', 'Rambam:', 'Mishneh Torah'): ctx.update(work='rambam', rambam=None); continue
        if tok in ('Shulchan Aruch', 'SA', 'Shulchan Aruch:'): ctx.update(work='sa'); continue
        if tok in ('Aruch HaShulchan', 'AH'): ctx.update(work='ah'); continue
        if tok in ('Mishnah Berurah', 'MB'): ctx.update(work='mb', sec='oc'); continue
        rb = re.match(r"(?:Rambam,?\s+)?(?:Hilchos|Hil\.)\s+([^\d]+?)$", tok)
        if rb and rb[1].strip() in RN: ctx.update(work='rambam', rambam=rb[1].strip()); continue
        if tok in ('Aruch HaShulchan HeAtid', 'Aruch HaShulchan HeAtid:'): ctx.update(work='heatid', hsec=None); continue
        if ctx['work'] == 'heatid':
            hs2 = re.match(r"(Kodashim|Taharos|Zeraim|Taharot|Zera'im|Shonos)\s+(\d+)(?::(\d+))?(?:[–-]\d+)?$", tok)
            if hs2: tok = f"Aruch HaShulchan HeAtid {hs2[1]} {hs2[2]}" + (f":{hs2[3]}" if hs2[3] else '')
        if tok in SEC: ctx.update(sec=SEC[tok][0]); continue
        if re.match(r"Mishnah (?!Berurah)\w", tok): continue   # a Mishnah, cited in the text already
        hx = re.match(r"Aruch HaShulchan HeAtid,?\s+(\d+)(?::(\d+))?$", tok)
        if hx:
            for hs in ('kodashim', 'shonot', 'taharot', 'zeraim'):
                pg = anchors(f'heatid-{hs}-{hx[1]}')
                if pg:
                    se = hx[2] if hx[2] and f's{hx[2]}' in pg[0] else None
                    links.append([f'Aruch HaShulchan HeAtid, {dict(kodashim="Kodashim", shonot="Shonos", taharot="Taharos", zeraim="Zeraim")[hs]} {hx[1]}' + (f':{se}' if se else ''), f'#/read/{hs}/heatid/{hx[1]}' + (f'/s{se}' if se else '')]); break
            continue
        if re.match(r"(?:I+\s+)?(\w[\w' ]*?)\s+\d+:\d+", tok) and re.match(r"(?:I+\s+)?(\w[\w' ]*?)\s+\d+:\d+", tok)[1] in TANACH: continue   # a pasuk
        r = re.match(r"(?:Rambam,?\s+)?((?:Hilchos|Hil\.)\s+.+?)\s+(\d+):(\d+)", tok) or re.match(r"Rambam,?\s+(.+?)\s+(\d+):(\d+)", tok) or (re.match(r"()(\d+):(\d+)(?:[–-]\d+)?$", tok) if ctx['work'] == 'rambam' and ctx['rambam'] else None)
        if not r and re.match(r"(?:Shulchan Aruch HaRav|HaRav) [A-Z][a-z]", tok) and not re.match(r"(?:Shulchan Aruch HaRav|HaRav) (OC|YD|EH|CM)\b", tok): continue   # Shemiras HaGuf etc.: not in the library
        if not r and ctx['work'] == 'rambam':
            r2 = re.match(r"(.+?)\s+(\d+):(\d+)", tok)
            if r2 and rnget(re.sub(r"^(?:Hil\.|Hilchos|Hilchot|Hil)\s+", '', r2[1])): r = r2 or (re.match(r"()(\d+):(\d+)$", tok) if ctx['work'] == 'rambam' else None)
        if not r and ctx['work'] == 'rambam' and ctx['rambam'] and re.match(r"\d+$", tok) and links and 'Mishneh Torah' in links[-1][1]:   # "1:8-9, 11": another halachah of the same perek
            pk = re.search(r' (\d+):\d+\|', links[-1][1]); r = re.match(r"()(\d+):(\d+)$", f"{pk[1]}:{tok}") if pk else None
        if r:
            book = r[1] or ctx['rambam']
            book = re.sub(r"^(?:Hil\.|Hilchos|Hilchot|Hil)\s+", '', book.strip())
            book = {'Shabbat': 'Shabbos', 'Eivel': 'Avel', 'Mikvaot': 'Mikvaos', 'Berachot': 'Berachos', 'Tefillin uMezuzah': 'Tefillin'}.get(book, book)
            ctx.update(work='rambam', rambam=book)
            en = rnget(book)
            if not en: issue(a, f'"{title}": unknown Rambam book "{book}"'); continue
            if rambam_ok(en, r[2], r[3]) is False:
                issue(a, f'"{title}": no such halachah, Rambam {book} {r[2]}:{r[3]}; linked to the perek')
                links.append([f'Rambam, Hilchos {book} {r[2]}', f"r:Mishneh Torah, {en} {r[2]}|https://www.sefaria.org/Mishneh_Torah,_{en.replace(' ', '_')}.{r[2]}"]); continue
            links.append([f'Rambam, Hilchos {book} {r[2]}:{r[3]}', f"r:Mishneh Torah, {en} {r[2]}:{r[3]}|https://www.sefaria.org/Mishneh_Torah,_{en.replace(' ', '_')}.{r[2]}.{r[3]}"]); continue
        h = re.match(r"Aruch HaShulchan HeAtid,?\s+(Kodashim|Taharos|Zeraim|Taharot|Zera'im|Shonos)\s+(\d+)(?::(\d+))?$", tok)
        if not h and ctx['work'] == 'heatid':
            h2 = re.match(r"(\d+)(?::(\d+))?$", tok)
            if h2: h = [None, ctx['hsec'], h2[1], h2[2]]
        if h:
            ctx.update(work='heatid', hsec=h[1], si=None)
            sec = {'Taharos': 'taharot', 'Zera\'im': 'zeraim', 'Shonos': 'shonot'}.get(h[1], h[1].lower()); pg = anchors(f'heatid-{sec}-{h[2]}')
            if pg is None: issue(a, f'"{title}": Aruch HaShulchan HeAtid {h[1]} {h[2]} is not in the library'); continue
            se = h[3] if h[3] and f's{h[3]}' in pg[0] else None
            links.append([f'Aruch HaShulchan HeAtid, {h[1]} {h[2]}' + (f':{se}' if se else ''), f'#/read/{sec}/heatid/{h[2]}' + (f'/s{se}' if se else '')]); continue
        k = re.match(r"s\.?\s?k\.?\s+(\d+)$", tok)   # "MB 346, s.k. 14"
        if k and links and '/mb/' in links[-1][1]:
            q = links[-1][1].split('/'); pg = anchors(f'mb-{q[2]}-{q[4]}')
            if pg and f'k{k[1]}' in pg[0]:
                links[-1] = [links[-1][0].split(':')[0] + f':{k[1]}', '/'.join(q[:5]) + f'/k{k[1]}']; continue
        o = re.match(r"os\s+(\d+)$", tok)   # "KH 607, os 51"
        if o and links and '/kh/' in links[-1][1]:
            q = links[-1][1].split('/'); pg = anchors(f'kh-{q[2]}-{q[4]}')
            if pg and f'o{o[1]}' in pg[0]:
                links[-1] = [links[-1][0].split(':')[0] + f':{o[1]}', '/'.join(q[:5]) + f'/o{o[1]}']; continue
        if tok == 'BH' and ctx['si'] and ctx['sec']:   # Be'er HaGolah on the siman just cited
            if (D / f"bh/{ctx['sec']}-{ctx['si']}.json.gz").exists():
                links.append([f"Be'er HaGolah {SEC[[k for k, v in SEC.items() if v[0] == ctx['sec']][0]][1]} {ctx['si']}", f"#/read/{ctx['sec']}/bh/{ctx['si']}"])
            continue
        if tok in WORKS:   # "MB", "AH" ... on the siman just cited
            code, name = WORKS[tok]
            if not ctx['si'] or (code == 'mb' and ctx['sec'] != 'oc'): continue
            if anchors(f"{code}-{ctx['sec']}-{ctx['si']}") is None: issue(a, f'"{title}": {name} {ctx["si"]} is not in the library'); continue
            lab = '' if code == 'mb' else SEC[[k for k, v in SEC.items() if v[0] == ctx['sec']][0]][1] + ' '
            links.append([f'{name} {lab}{ctx["si"]}', f"#/read/{ctx['sec']}/{code}/{ctx['si']}"]); continue
        if m and (m[1] or m[2] or ctx['work'] in ('sa', 'ah', 'mb', 'kh', 'harav')):
            work = {'Shulchan Aruch': 'sa', 'SA': 'sa', 'Aruch HaShulchan': 'ah', 'AH': 'ah', 'Mishnah Berurah': 'mb', 'MB': 'mb', 'Kaf HaChaim': 'kh', 'KH': 'kh',
                    'Shulchan Aruch HaRav': 'harav', 'HaRav': 'harav'}.get(m[1], ctx['work'] if ctx['work'] in ('sa', 'ah', 'mb', 'kh', 'harav') else 'sa')
            sec = SEC[m[2]][0] if m[2] else (ctx['sec'] or ('oc' if work == 'mb' else None))
            if not sec:
                sec = next((alt for alt in ('oc', 'yd', 'eh', 'cm') if anchors(f'{work}-{alt}-{m[3]}')), None)
            if not sec: issue(a, f'"{title}": cannot tell the section of "{tok}"'); continue
            si, se = m[3], m[4]
            if not (m[1] or m[2]) and se is None and ctx.get('se') and ctx['si'] and not re.search(r'[–-]', tok):   # "308:7, 10, 12": more se'ifim of the same siman
                pg0 = anchors(f"{work}-{sec}-{ctx['si']}")
                if pg0 and f's{si}' in pg0[0]: si, se = ctx['si'], si
            ctx.update(work=work, sec=sec, si=si, se=se)
            pg = anchors(f'{work}-{sec}-{si}')
            if pg is None and not m[2]:
                for alt in ('oc', 'yd', 'eh', 'cm'):
                    if anchors(f'{work}-{alt}-{si}'): sec = alt; ctx['sec'] = alt; pg = anchors(f'{work}-{sec}-{si}'); break
            lab = SEC[[k for k, v in SEC.items() if v[0] == sec][0]][1]
            name = {'sa': 'Shulchan Aruch', 'ah': 'Aruch HaShulchan', 'mb': 'Mishnah Berurah', 'kh': 'Kaf HaChaim', 'harav': 'Shulchan Aruch HaRav'}[work]
            if pg is None: issue(a, f'"{title}": {name} {lab} {si} is not in the library'); continue
            anc = None
            if se:   # MB is cited by se'if katan, Kaf HaChaim by os; the rest by se'if
                for pre in {'mb': 'ks', 'kh': 'os'}.get(work, 's'):
                    if f'{pre}{se}' in pg[0]: anc = f'{pre}{se}'; break
                if not anc: issue(a, f'"{title}": {name} {lab} {si} has no se\'if {se}; linked to the siman'); se = None
            if work == 'sa' and not re.search(rf'Shabbat[ ._]({daf - 1}|{daf}|{daf + 1})[ab.]', pg[1]) and PACK == 'shabbat':
                issue(a, f'"{title}": check — Shulchan Aruch {lab} {si} does not cite this daf (may still be right as a topical ruling)')
            links.append([f'{name} {"" if work == "mb" else lab + " "}{si}' + (f':{se}' if se else ''), f'#/read/{sec}/{work}/{si}' + (f'/{anc}' if se else '')]); continue
        issue(a, f'"{title}": source not understood: "{tok}"')
    seen = set(); links = [l for l in links if not (l[1] in seen or seen.add(l[1]))]
    src_out = '; '.join(kept)
    return [title, f'[{src_out}]', text, links]

# ---------- write ----------
import ast
_src = (ROOT / 'tools/etb_playbook.py').read_text(); _m = re.search(r'^DY = (\{.*?^\})', _src, re.S | re.M)
DYF, DYP = ast.literal_eval(_m[1])[PACK][:2]
BX = ROOT / f'tools/etb_boxes/{PACK}.json'; BG = ROOT / f'tools/etb_background/{PACK}.json'; EX = ROOT / f'tools/etb_extras/{PACK}.json'
load = lambda p: json.loads(p.read_text()) if p.exists() else {PACK: {}}
boxes, back, extras = load(BX), load(BG), load(EX)
DROP = json.loads((ROOT / 'tools/import_kstandard_drop.json').read_text()).get(PACK, {}) if (ROOT / 'tools/import_kstandard_drop.json').exists() else {}
STEPS = {'Shakla': 'Shakla', 'Teirutz': 'Teirutz', 'Kasha': 'Kasha', 'Maskana': 'Maskana', 'Raya': 'Raya', 'Mishnah': 'Mishnah', 'Havah Amina': 'Havah Amina', 'Machlokes': 'Machlokes',
         'Answer': 'Teirutz', 'Question': 'Kasha', 'Proof': 'Raya', 'Conclusion': 'Maskana', 'Dispute': 'Machlokes'}
order = sorted(F, key=lambda a: (int(a[:-1]), a[-1]))
allam = sorted([p.name[:-8] for p in (D / f'etb/{PACK}').glob('*.json.gz')], key=lambda a: (int(a[:-1]), a[-1]))
placed = {'phrase': 0, 'line': 0, 'meaning': 0, 'none': 0}
for a in order:
    v, A = F[a], amudim[a]
    # boxes
    for x in v['lines']:
        st = x['sh'][0] if x.get('sh') else 'Shakla'
        if st not in STEPS: issue(a, f'line {x["n"]}: unknown step "{st}", set to Shakla'); st = 'Shakla'
        e = {'sh': [STEPS[st], x['sh'][1]]} if x.get('sh') else {}
        if x.get('cb'): e['cb'] = x['cb']
        if x.get('el'): e['el'] = x['el']
        boxes[PACK][f'{a}:{x["n"]}'] = e
        for L in A['d'][x['n'] - 1:x['n']]:   # let etb_standard rebuild the boxes from the file's
            L['b'] = [0]
    # key terms, each at its phrase
    linebox = {x['n']: ' '.join(str(x.get(k, '')) for k in ('cb', 'sh', 'el', 'cs')) for x in v['lines']}
    old = back[PACK]
    have = {c[0] for k, cs in old.items() if k.split(':')[0] == a for c in cs}
    for term, expl in [r[:2] for r in v.get('terms', [])]:
        m = re.match(r'(.*?)\s*\((Sage|Background|Pasuk|Place|Word)\)\s*$', term)
        name, kind = (m[1].strip(), m[2]) if m else (term.strip(), 'Background')
        if name in have: continue
        if kind == 'Pasuk':
            refs = re.findall(r'((?:[A-Z][a-z\']+ ?){1,3}?(?: I{1,2})?) (\d+):(\d+)', name)
            book = None; out = []
            nm2 = re.sub(r'\b(I{1,2}) (Shmuel|Melachim|Divrei HaYamim)', r'\2 \1', name)
            for bk, c, vs in re.findall(r"((?:[A-Z][a-zA-Z']+ ?){1,3}?(?: I{1,2})?)?\s*(\d+):(\d+)", nm2):
                book = (bk or '').strip() or book
                if book in BOOKS: out.append((book, int(c), int(vs)))
            if not out: kind = 'Background'
        if kind == 'Pasuk':
            en_book = BOOKS[out[0][0]]
            texts = [verse_text(BOOKS[b], c, vs) for b, c, vs in out]
            if None in texts: issue(a, f'pasuk "{name}": verse not found'); continue
            body = ' '.join(t[0] for t in texts) + ' — ' + ' '.join(t[1] for t in texts) + f' ({expl})'
            needles = [f'{en_book} {c}:{vs}' for _, c, vs in out] + [f'{b} {c}:{vs}' for b, c, vs in out]
            pos = find_phrase(A, needles, None)
            if not pos:
                ln = tanach_line(a, en_book, out[0][1], out[0][2])
                if ln is not None:
                    q = ln if 1 <= ln <= len(A['d']) else None
                    pos = (q, 1, 'line') if q else None
            pos = pos or find_phrase(A, needles, linebox) or find_by_meaning(A, expl, linebox)
            url = f"https://www.sefaria.org/{en_book.replace(' ', '_')}.{out[0][1]}.{out[0][2]}"
            chip = [name, body, url, 'pasuk']
        else:
            alts = [name] + re.findall(r'\(([^)]+)\)', name) + [re.sub(r'\s*\(.*?\)', '', name)] + [p.strip() for p in re.split(r'/| and | & |,', re.sub(r'\s*\(.*?\)', '', name)) if len(p.strip()) > 3]
            if kind == 'Sage': alts += [re.sub(r'^(Rabbi|Rav|Rabban|Mar|Rabbeinu) ', r"R' ", name)]
            pos = (find_phrase(A, alts, None) or find_hebrew(A, alts)) if kind == 'Sage' else (find_hebrew(A, alts) or find_phrase(A, alts, None)); pos = pos or find_phrase(A, alts, linebox) or find_by_meaning(A, name + ' ' + expl, linebox)
            daf = int(re.match(r'\d+', a)[0])
            chip = [name, expl, '', 'sage'] if kind == 'Sage' else [name, expl, f'https://www.dafyomi.co.il/{DYF}/backgrnd/{DYP}-in-{daf:03d}.htm' + ('#amudb' if a.endswith('b') else '')] + ([] if kind == 'Background' else [] )
        if not pos: placed['none'] += 1; issue(a, f'{kind.lower()} "{name}" appears in no line; not placed'); continue
        if pos[2] in ('line', 'meaning'): pos = (pos[0], best_phrase(A, pos[0], alts if kind != 'Pasuk' else needles, expl), pos[2])
        placed[pos[2]] += 1
        if pos[2] == 'meaning': issue(a, f'{kind.lower()} "{name}": not named in the text; placed at line {pos[0]}, which discusses it')
        old.setdefault(f'{a}:{pos[0]}:{pos[1]}', []).append(chip); have.add(name)
    # connections
    if v.get('cx'):
        parts = dict((p.split(':', 1)[0].strip(), p.split(':', 1)[1].strip()) for p in re.split(r'\s+\|\s+', v['cx']) if ':' in p)
        i = allam.index(a); cx = []
        links = ([[f'Daf {allam[i - 1]}', f'#/elucidated/{PACK}/{allam[i - 1]}']] if i else []) + ([[f'Daf {allam[i + 1]}', f'#/elucidated/{PACK}/{allam[i + 1]}']] if i + 1 < len(allam) else [])
        cont = parts.get('Continues') or ' '.join(f'{k}: {v2}' for k, v2 in parts.items() if k.startswith('Continues '))
        if cont: cx.append(['Continues', cont, links])
        if parts.get('Yerushalmi'):
            ym = re.search(r"Yerushalmi (?:[A-Z][\w']+ )?(\d+):(\d+)", parts['Yerushalmi'])
            yl = [[f'Yerushalmi {ym[1]}:{ym[2]}', f'r:Jerusalem Talmud {SEF} {ym[1]}:{ym[2]}|https://www.sefaria.org/Jerusalem_Talmud_{SEF.replace(" ", "_")}.{ym[1]}.{ym[2]}']] if ym else []
            cx.append(['Yerushalmi', parts['Yerushalmi'], yl])
        extras[PACK].setdefault(a, {})['cx'] = cx
    # halachah
    hl = [h for h in (halachah(a, e, DROP.get(a, [])) for e in v['hl'] if not re.match(r'\s*In the Halachah Library\b', e)) if h]
    if hl: extras[PACK].setdefault(a, {})['hl'] = hl
    # notes, maskana, roadmap in the amud itself
    for x in v['lines']:
        L = A['d'][x['n'] - 1]; fn = str(L.get('fn'))
        if x.get('cs') and fn in A['notes']:
            tail = A['notes'][fn][A['notes'][fn].find('[Sources:'):] if '[Sources:' in A['notes'][fn] else ''
            A['notes'][fn] = re.sub(r'\s*\[Sources:[^\]]*\]\s*$', '', x['cs']).strip() + ('  ' + tail if tail else '')
    if v.get('mk') and A.get('mk'):
        mk = A['mk']
        if isinstance(mk, list) and len(mk) > 1 and isinstance(mk[1], list): mk[1][1] = v['mk']
    if v.get('bg') and A.get('bg'): A['bg'][1] = v['bg']
    if v.get('rm'): A['rm'] = [A['rm'][0] if A.get('rm') else f"Daf {a} — Shakla v'Tarya Roadmap", [list(r[:2]) for r in v['rm']]]

print(f'{PACK}: {len(order)} amudim, {sum(len(v["lines"]) for v in F.values())} lines; terms placed at their phrase {placed["phrase"]}, at their line {placed["line"]}, at the line that discusses them {placed["meaning"]}, not found {placed["none"]}; {len(issues)} notes')
if REPORT: Path(REPORT).write_text('\n'.join(issues) + '\n')
else: print('\n'.join(issues))
if DRY: sys.exit(0)
for a, A in amudim.items(): (D / f'etb/{PACK}/{a}.json.gz').write_bytes(gzip.compress(json.dumps(A, ensure_ascii=False, separators=(',', ':')).encode(), 9))
BX.write_text(json.dumps(boxes, ensure_ascii=False, indent=1)); BG.write_text(json.dumps(back, ensure_ascii=False, indent=1)); EX.write_text(json.dumps(extras, ensure_ascii=False, indent=1))
subprocess.run([sys.executable, str(ROOT / 'tools/etb_standard.py'), PACK], check=True)
