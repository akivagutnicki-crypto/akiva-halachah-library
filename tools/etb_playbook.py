"""Writes tools/ETB_MASECHTOS.md: the masechta-by-masechta playbook for bringing the Elucidated Talmud to the Kiddushin standard.
Each section joins the live audit (tools/etb_audit.py: has ALL / SOME / NONE of the features, and what exactly is missing)
with what a run needs to know about that masechta: its amudim, its Dafyomi Background pages, its commentaries in the app,
where its halachah lives in the app's seforim (and the Rambam), and the pitfalls of its sugyos.
Run: python3 tools/etb_playbook.py   (re-run after work; the numbers come from the data)."""
import gzip, json, os, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import etb_audit as A

# Dafyomi (Kollel Iyun HaDaf) background pages: https://dafyomi.co.il/<dir>/backgrnd/<code>-in-<daf 3 digits>.htm
# "verify" = the data has no Dafyomi link yet; open https://dafyomi.co.il/ and confirm the folder and code before using them.
DY = {
 'berakhot': ('berachos', 'br'), 'shabbat': ('shabbos', 'sh'), 'eruvin': ('eruvin', 'ev'), 'pesachim': ('pesachim', 'ps'),
 'rosh-hashanah': ('rhashanah', 'rh'), 'sukkah': ('sukah', 'su'), 'beitzah': ('beitzah', 'bt'), 'taanit': ('taanis', 'tn'),
 'niddah': ('nidah', 'ni', 'verify'), 'zevachim': ('zevachim', 'zv'), 'menachot': ('menachos', 'mn'), 'chullin': ('chulin', 'ch'),
 'keritot': ('kerisus', 'kr'), 'meilah': ('meilah', 'ml'), 'tamid': ('tamid', 'tm', 'verify: the data now points at ml-in-025, which is Me\'ilah\'s code'),
 'yoma': ('yoma', 'yo'), 'megillah': ('megilah', 'mg'), 'moed-katan': ('mkatan', 'mo'), 'chagigah': ('chagigah', 'cg'),
 'yevamot': ('yevamos', 'ye'), 'ketubot': ('kesuvos', 'ks'), 'nedarim': ('nedarim', 'nd'), 'nazir': ('nazir', 'nz'), 'sotah': ('sotah', 'so'),
 'gittin': ('gitin', 'gi'), 'kiddushin': ('kidushin', 'kd'), 'bava-kamma': ('bkama', 'bk'), 'bava-metzia': ('bmetzia', 'bm'),
 'bava-batra': ('bbasra', 'bb'), 'sanhedrin': ('sanhedrin', 'sn'), 'makkot': ('makos', 'ma'), 'shevuot': ('shevuos', 'sv'),
 'avodah-zarah': ('azarah', 'az'), 'horayot': ('horayos', 'ho'), 'bekhorot': ('bechoros', 'bc', 'verify'), 'arakhin': ('erchin', 'er', 'verify'),
 'temurah': ('temurah', 'tm', 'verify (Tamid may share the code)'), 'jerusalem-talmud-shekalim': ('shekalim', 'sk', 'verify: Dafyomi covers Shekalim by the Vilna daf'),
}
NAME = {'berakhot': 'Berachos', 'shabbat': 'Shabbos', 'eruvin': 'Eruvin', 'pesachim': 'Pesachim', 'rosh-hashanah': 'Rosh Hashanah', 'sukkah': 'Sukkah',
 'beitzah': 'Beitzah', 'taanit': "Ta'anis", 'niddah': 'Niddah', 'zevachim': 'Zevachim', 'menachot': 'Menachos', 'chullin': 'Chullin', 'keritot': 'Kerisus',
 'meilah': "Me'ilah", 'tamid': 'Tamid', 'yoma': 'Yoma', 'megillah': 'Megillah', 'moed-katan': "Mo'ed Katan", 'chagigah': 'Chagigah', 'yevamot': 'Yevamos',
 'ketubot': 'Kesubos', 'nedarim': 'Nedarim', 'nazir': 'Nazir', 'sotah': 'Sotah', 'gittin': 'Gittin', 'kiddushin': 'Kiddushin', 'bava-kamma': 'Bava Kamma',
 'bava-metzia': 'Bava Metzia', 'bava-batra': 'Bava Basra', 'sanhedrin': 'Sanhedrin', 'makkot': 'Makkos', 'shevuot': 'Shevuos', 'avodah-zarah': 'Avodah Zarah',
 'horayot': 'Horayos', 'bekhorot': 'Bechoros', 'arakhin': 'Erchin', 'temurah': 'Temurah', 'jerusalem-talmud-shekalim': 'Shekalim (Yerushalmi)'}

# Where each masechta's halachah lives. SA = Shulchan Aruch section and simanim (in the app: #/read/<sec>/sa/<siman>/s<se'if>,
# with mb (OC only), ah, kh (OC only), harav, heatid alongside); R = Rambam (in-app reference r:Mishneh Torah, <Sefaria name> p:h|url).
# Always confirm with python3 tools/etb_hal.py <pack> <amud>, which lists the se'ifim that cite each line, and read the se'if itself.
HAL = {
 'berakhot': ('OC 1–6, 46–47, 58–72 (Shema), 89–127 (Tefillah), 157–231 (berachos, bentching, zimun 192–201, berachos of sight 218–230), 239',
              'Kerias Shema; Tefillah; Berachos', 'FINISHED. The model for every feature; copy its forms.'),
 'shabbat': ('OC 242–344 (Shabbos), 345–365 (domains, carrying, eruvin basics), 252–259 (Erev Shabbos, hatmanah), 263–275 (candles), 301–303 (what one may wear out), 306–340 (melachos, muktzeh 308–312), 328 (sick)',
             'Shabbos (Sefaria: Sabbath); Eruvin', 'Rulings mostly in OC 242–365. The 39 melachos (73a ff.) map to Rambam Shabbos ch. 7–11 and SA OC 316–340; carrying (2a–9a, 96a–102b) to OC 345–350; Shabbos candles and wicks/oils (20b–34a) to OC 263–265; Chanukah (21a–24a) to OC 670–677 with MB.'),
 'eruvin': ('OC 345–395 (domains, eruvei chatzeiros 366–395), 396–416 (techumin, eruvei techumin 408–416)',
            'Eruvin; Shabbos ch. 27–29 (techumin)', 'Measurements dominate: amos, tefachim, beis sa\'asayim. Give the measure and what it means in the box; for rulings quote the se\'if, never compute your own shiur. Lechi/korah (2a–17a) = OC 363; mechitzos (15a–20a) = OC 362; techum (35b–61b) = OC 396–408.'),
 'pesachim': ('OC 429–494 (Pesach: bedikah 431–437, bi\'ur 443–445, chametz 440–467, matzah 453–462, Seder 472–486), YD for basar b\'chalav and hagalah notes',
              'Chametz u\'Matzah; Korban Pesach', 'Has the Rashbam from 99b on (the buttons pick it up). Korban Pesach sugyos (57a–99a) have no practical SA: rule from the Rambam (Korban Pesach) and say so; give "hl": [] only where nothing applies. The Seder (99b–121b) = OC 472–486 with MB.'),
 'rosh-hashanah': ('OC 581–603 (Rosh Hashanah, shofar 585–596), 427 (Rosh Chodesh), 426 (Kiddush Levanah)',
                   'Kiddush HaChodesh; Shofar, Sukkah v\'Lulav', 'Kiddush HaChodesh (18a–25b) has no SA: Rambam Kiddush HaChodesh. Shofar (26a–34b) = OC 585–596.'),
 'sukkah': ('OC 625–669 (sukkah 625–644, lulav 645–658, Hoshana 660–664, Shemini Atzeres 668–669)',
            'Shofar, Sukkah v\'Lulav', 'Measurements (sukkah height, width, walls) — quote the se\'if; simchas beis hasho\'evah (50a–53b) has no SA beyond OC 669 notes.'),
 'beitzah': ('OC 495–529 (Yom Tov: muktzeh 495–501, hachanah 503, eruv tavshilin 527, ochel nefesh 495, 507–514)',
             'Yom Tov (Sefaria: Rest on a Holiday)', 'Nolad and hachanah (2a–4b): OC 513; eruv tavshilin (15b–17b): OC 527.'),
 'taanit': ('OC 549–580 (fasts, ta\'anis tzibbur 575–580), 117 (she\'elah), 114 (gevuros geshamim)',
            'Ta\'aniyos; Tefillah (for mashiv haru\'ach, she\'elah)', 'Much aggadah (stories of Choni, Nakdimon, Rabbi Chanina ben Dosa): "hl": [] is right there; mention practical customs only with a se\'if.'),
 'niddah': ('YD 183–200 (niddah: harchakos 195, bedikos 196, mikveh 197–201), YD 194 (yoledes), EH 1–6 where relevant',
            'Issurei Bi\'ah ch. 4–11; Mechusrei Kaparah', 'Sensitive material: clinical, brief, respectful wording; no speculation. Many sugyos are tumah/taharah without practical halachah today — say so and rule from the Rambam where it does apply. Dafyomi link missing in data: verify the folder.'),
 'zevachim': ('No SA (kodashim). Rambam Ma\'aseh HaKorbanos, Pesulei HaMukdashin, Beis HaBechirah',
              'Ma\'aseh HaKorbanos; Pesulei HaMukdashin; Temidin u\'Musafin', 'Halachah box from the Rambam only (r: links), titled. Where a sugya touches today (e.g. 116a Bamah), say "no practical halachah today" in the text. Keep Concept Background rich: avodos, kodshei kodashim vs kodashim kalim, pigul, lan, chutz l\'mekomo.'),
 'menachot': ('OC 8–24 (tzitzis, from 38a–44a), OC 25–45 (tefillin, 34a–37b), YD 270–291 (Sefer Torah and mezuzah, 29a–34a, 43b), OC 489 (Omer), otherwise kodashim',
              'Tzitzis; Tefillin u\'Mezuzah v\'Sefer Torah; Ma\'aseh HaKorbanos; Temidin u\'Musafin', 'Rich in practical halachah in 29a–44a (writing, tefillin, mezuzah, tzitzis, techeiles) — use MB/AH/KH there. The rest is menachos: Rambam.'),
 'chullin': ('YD 1–28 (shechitah), 29–60 (tereifos), 61–64, 65–85 (blood, chelev, kashrus signs 79–85), 87–99 (basar b\'chalav), 100–111 (ta\'aruvos), 117, 28 (kisui hadam), 292 (shiluach haken)',
             'Shechitah; Ma\'achalos Asuros', 'The richest YD masechta: nearly every amud has a ruling — link SA YD + Aruch HaShulchan YD (+ HeAtid where the app has it). Tereifos (42a–59a) map siman by siman to YD 29–60.'),
 'keritot': ('No SA except YD on chelev/dam notes; Rambam Shegagos, Mechusrei Kaparah', 'Shegagos; Mechusrei Kaparah',
             'Rulings from the Rambam; the 36 kerisos (2a) list each with its source.'),
 'meilah': ('No SA. Rambam Me\'ilah', 'Me\'ilah', 'Short; Rambam only. Note where it bears on hekdesh today (YD 258–259 on hekdesh and tzedakah) only with a se\'if.'),
 'tamid': ('No SA. Rambam Temidin u\'Musafin, Beis HaBechirah, Klei HaMikdash', 'Temidin u\'Musafin', 'Only 25b–33b. The commentary is the Mefaresh (and Rosh) — buttons are named "Mefaresh". Fix the Dafyomi code (see header).'),
 'yoma': ('OC 604–624 (Erev Yom Kippur, Yom Kippur, the five innuyim 611–618), OC 328/618 (sick on Yom Kippur)',
          'Avodas Yom HaKippurim; Shevisas Asor', 'Built Dec 27 from the v2.2 Word edition (roadmap layout: per-amud roadmap, Summary as Maskana, one Halachah and Sources paragraph). Boxes, steps and chips must be written line by line; the halachah digest needs titles. Practical halachah: Yom Kippur (OC 604–624), Kohen Gadol and avodah: Rambam Avodas Yom HaKippurim.'),
 'megillah': ('OC 686–697 (Purim, megillah), 135–149 (kerias haTorah), 150–156 (beis haknesses), YD 270–284 (writing, kedushah of sefarim)',
              'Megillah v\'Chanukah; Tefillah ch. 12–13; Tefillin u\'Mezuzah v\'Sefer Torah', 'Boxes and steps exist: add background chips, pasuk/sage chips, Connections, and titled halachah (Purim and kerias haTorah are practical — OC with MB).'),
 'moed-katan': ('OC 530–548 (Chol HaMo\'ed), YD 340–403 (aveilus: kri\'ah 340, aninus 341, the seven days 375–403)',
                'Yom Tov ch. 7–8; Avel', 'Aveilus rulings: SA YD + Aruch HaShulchan YD. Boxes exist — name the Shakla step only.'),
 'chagigah': ('OC 529 (simchas Yom Tov), YD 246 (Torah study, teaching ma\'aseh bereishis — care), tumah notes', 'Chagigah; Yesodei HaTorah ch. 2–4',
              'Ma\'aseh bereishis / merkavah (11b–16a): describe what the Gemara says without speculation; "hl": [] where there is no ruling.'),
 'yevamot': ('EH 156–176 (yibum/chalitzah), EH 1–25 (who may marry), EH 17 (agunah, 115a–122b), YD 268 (geirus, 46a–48b)',
             'Yibum v\'Chalitzah; Issurei Bi\'ah; Gerushin', 'Boxes exist — name the step. Geirus (46a–48b) = YD 268–269.'),
 'ketubot': ('EH 66–118 (kesubah, onah, mezonos, nedunyah), EH 61–65 (sheva berachos, 7b–8a), CM on liens', 'Ishus', 'Sheva berachos (7b–8a) = EH 62; Eretz Yisrael aggadah (110b–112b) "hl": [] unless a se\'if applies.'),
 'nedarim': ('YD 203–235 (nedarim, hataras nedarim 228, hafarah 234)', 'Nedarim; Shevuos', 'Commentary is the Ran (and Rosh, Mefaresh): buttons named accordingly by etb_standard. SA YD + Aruch HaShulchan YD.'),
 'nazir': ('No SA. Rambam Nezirus', 'Nezirus', 'Rulings from the Rambam; commentary includes the Rosh and the Mefaresh.'),
 'sotah': ('EH 178 (kinui and setirah), OC 128 (birkas kohanim, 38a–40a), OC 98–101 (tefillah language, 32a–33a), YD 246', 'Sotah; Tefillah ch. 14–15',
           'Birkas Kohanim (38a–40a) = OC 128 with MB — practical. The end of the masechta (49a–b) is aggadah.'),
 'gittin': ('EH 119–155 (gittin; seder haget at the end of EH 154), CM 66 (sale of documents), YD 267 (eved)', 'Gerushin; Avadim',
            'Writing and delivery of a get: link the se\'if precisely; do not paraphrase the seder haget loosely.'),
 'kiddushin': ('EH 26–60 (kiddushin), YD 240–245 (kibbud av va\'em 31a–32b, Torah teaching 29a–30b), YD 267 (avadim), OC 38 (women and time-bound mitzvos 33b–35a)',
               'Ishus; Mamrim ch. 6 (kibbud av); Talmud Torah', 'The model masechta for halachah style. The audit shows steps, bgchips, chips, cx missing and footnote sources on some amudim: run etb_standard first, then name steps and add the rest.'),
 'bava-kamma': ('CM 378–426 (nezikin: damages 378–388, bor/shor/esh 389–418, chovel 420–424), CM 348–377 (gezeilah)', 'Nizkei Mamon; Gezeilah v\'Aveidah; Chovel u\'Mazik',
                'Practical: link CM + Aruch HaShulchan CM. Boxes exist — name the step.'),
 'bava-metzia': ('CM 259–271 (aveidah), 272 (perikah/te\'inah), 291–305 (shomrim), 306–339 (hiring, workers 331–339), YD 159–177 (ribbis), CM 227–231 (ona\'ah)',
                 'Gezeilah v\'Aveidah; She\'eilah u\'Pikadon; Sechirus; Malveh v\'Loveh', 'Ribbis (60b–75b) is YD 159–177. Practical rulings on nearly every amud.'),
 'bava-batra': ('CM 153–175 (neighbors, partnership), 189–226 (acquisitions, sales), 276–289 (inheritance), 39–60 (documents)', 'Shechenim; Mechirah; Nachalos; Malveh v\'Loveh',
                'Has the Rashbam from 29a on (buttons pick it up). Long masechta: keep each amud complete before moving on.'),
 'sanhedrin': ('CM 1–27 (dayanim, beis din, compromise 12, judging fairly 17); capital law has no SA — rule from the Rambam', 'Sanhedrin; Eidus; Melachim',
               'Capital-law sugyos rule from the Rambam; dayanim and court procedure from CM 1–27. Chelek (90a–113b) is largely aggadah.'),
 'makkot': ('CM 28–38 (eidus, eidim zomemin), Rambam Sanhedrin ch. 16–19 (malkus), Rotze\'ach ch. 5–8 (arei miklat)', 'Eidus; Sanhedrin; Rotze\'ach',
            'The 613 mitzvos aggadah at the end (23b–24a): "hl": [] or a Rambam note.'),
 'shevuot': ('YD 236–239 (shevuos), CM 75, 87–96 (oaths in court)', 'Shevuos; To\'en v\'Nit\'an', 'Tumas mikdash (2a–19a) — Rambam Bi\'as HaMikdash; court oaths — CM 87 ff.'),
 'avodah-zarah': ('YD 113–138 (bishul akum 113, pas akum 112, stam yeinam 123–138), YD 139–158 (avodah zarah), YD 155 (refu\'ah)', 'Avodas Kochavim; Ma\'achalos Asuros ch. 11–17',
                  'Practical kashrus rulings on many amudim (yayin nesech, bishul akum): SA YD + Aruch HaShulchan YD.'),
 'horayot': ('No SA; Rambam Shegagos ch. 12–15', 'Shegagos', 'Short; Rambam only; the honor-of-Torah aggadah (13a–14a): YD 242–246 where a se\'if applies.'),
 'bekhorot': ('YD 305–321 (pidyon haben 305, bechor beheimah 306–321)', 'Bechoros; Bikkurim (for pidyon haben)', 'Pidyon haben (49a–51b) = YD 305 — practical.'),
 'arakhin': ('YD 258 (hekdesh) where it applies; otherwise no SA — Rambam', 'Arachin v\'Charamin; Shemittah v\'Yovel', 'Lashon hara aggadah (15a–16b): no SA siman — cite the Rambam, De\'os ch. 7, for the ruling.'),
 'temurah': ('No SA. Rambam Temurah, Pesulei HaMukdashin', 'Temurah', 'Rambam only.'),
 'jerusalem-talmud-shekalim': ('No SA. Rambam Shekalim', 'Shekalim', 'Yerushalmi: refs are by chapter:halachah:segment (Sefaria "Jerusalem Talmud Shekalim 1:1:1"); the Bavli has no parallel tractate. Connections box should point to the Mishnah and to Bavli sugyos that cite the same Mishnah.'),
}

def main():
    o, claimed = A.order()
    out = ['# The Elucidated Talmud, masechta by masechta: what each has and what each still needs',
           '', '_Generated by `python3 tools/etb_playbook.py` from the live data (re-run it after work). The six features, the files and how to apply them are in `tools/ETB_KIDDUSHIN_STANDARD.md`; the audit is `python3 tools/etb_audit.py`._',
           '', '## How a run uses this file',
           '1. `python3 tools/etb_audit.py --next` names the masechta and its next amudim. Find that masechta below.',
           '2. Read its section: the halachah map (which Shulchan Aruch simanim and which Rambam books), the Dafyomi folder, the commentaries, the pitfalls.',
           '3. For each amud do only what the audit lists, using the section\'s guidance. Then `python3 tools/etb_audit.py <pack> <amud>` must show every feature ok.',
           '4. When a masechta reaches **ALL**, re-run this script so the file shows it finished, and say so in the report.',
           '', '## What the statuses mean',
           '- **ALL** — every amud has every feature. Skip it.',
           '- **SOME** — some features exist (often the boxes, an untitled halachah digest, the buttons). Fill only what is missing; never rewrite good existing work; where boxes exist only name the Shakla step.',
           '- **NONE** — none of the written features. Do all six on every amud (the buttons and sources still come from `etb_standard.py`).',
           '- An **old untitled digest** is a halachah box from the first build: entries with no title and often empty links. Rewrite each as a titled ruling with in-app links, keeping what is correct after checking it against the se\'if.',
           '', '## The order of work', '']
    summ = []
    for pack in o:
        rows = A.audit_pack(pack)
        summ.append((pack, A.summarize(pack, rows) if rows else None, rows))
    out.append('| # | Masechta | Amudim | Status | Finished |')
    out.append('|---|---|---|---|---|')
    for i, (pack, s, rows) in enumerate(summ, 1):
        out.append(f"| {i} | {NAME.get(pack, pack)} | {s['amudim'] if s else '—'} | {s['status'] if s else 'not built'} | {s['done'] if s else 0} |")
    total = sum(s['amudim'] for _, s, _ in summ if s); fin = sum(s['done'] for _, s, _ in summ if s)
    out += ['', f'**Overall: {fin} of {total} amudim finished.**', '']
    for i, (pack, s, rows) in enumerate(summ, 1):
        nm = NAME.get(pack, pack); dy = DY.get(pack, ('?', '?')); hal = HAL.get(pack, ('—', '—', ''))
        out.append(f'## {i}. {nm} (`{pack}`)')
        if not s:
            out += ['', '**Not built**: there is no `data/etb/' + pack + '` yet. Skip it and tell Akiva the builder has to produce it first.', '',
                    f'- Halachah when it is built: {hal[0]}', f'- Rambam: {hal[1]}', f'- Notes: {hal[2]}', '']
            continue
        first, last = list(rows)[0], list(rows)[-1]
        comm = sorted(c.split('-')[0] for c in os.listdir(ROOT / 'data/tos') if c.endswith('-' + pack))
        names = {'rashi': 'Rashi', 'tos': 'Tosafos', 'rashbam': 'Rashbam', 'rosh': 'Rosh', 'ran': 'Ran'}
        out += ['',
                f"- **Status: {s['status']}** — {s['done']} of {s['amudim']} amudim finished ({first}–{last}).",
                f"- **Plan:** {s['plan']}.",
                f"- **Features present (amudim):** " + ', '.join(f"{f} {s['have'][f]}/{s['amudim']}" for f in A.FEATS) + '.',
                f"- **Commentaries in the app (buttons):** {', '.join(names.get(c, c) for c in comm) or 'none'}.",
                f"- **Dafyomi Background:** `https://dafyomi.co.il/{dy[0]}/backgrnd/{dy[1]}-in-<daf>.htm` (daf in 3 digits; the b side is on the same page, entries marked for 'b')" + (f" — {dy[2]}" if len(dy) > 2 else '') + '.',
                f"- **Where its halachah lives (Shulchan Aruch):** {hal[0]}.",
                f"- **Rambam:** {hal[1]}.",
                f"- **Notes and pitfalls:** {hal[2]}"]
        cl = set(claimed.get(pack, []))
        nxt = [a for a in s['todo'] if a not in cl]
        if s['status'] == 'ALL':
            out.append('- **Finished.**')
        else:
            out.append(f"- **Next amudim:** " + ', '.join(f"{a} ({', '.join(A.missing(rows[a]))})" for a in nxt[:8]) + (f", … {len(nxt)} to go" if len(nxt) > 8 else ''))
            if cl: out.append(f"- **Claimed by a live session (skip):** {', '.join(sorted(cl, key=A.amud_key))}")
        out.append('')
    (ROOT / 'tools/ETB_MASECHTOS.md').write_text('\n'.join(out) + '\n')
    print(f'wrote tools/ETB_MASECHTOS.md: {len(summ)} masechtos, {fin}/{total} amudim finished')

if __name__ == '__main__':
    main()
