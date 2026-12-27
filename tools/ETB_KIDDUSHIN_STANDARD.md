# Bringing every masechta of the Elucidated Talmud to the Kiddushin standard

Akiva asked (Dec 27, 2026) that every masechta look like Kiddushin, worked **one masechta at a time**, judging per masechta what it already has.
Berachos 2a is the approved model: `#/elucidated/berakhot/2a`.

## What a finished amud has
1. **Every line**: `Concept Background` (where a reader needs it), `Shakla v'Tarya (<step>)` before the interlinear, `Elucidation & Meforshim Flow` after it.
   Steps: Mishnah, Havah Amina, Kasha, Raya, Teirutz, Maskana (or "Shakla v'Tarya" for a plain move). Masechtos that already have the boxes only need the step named (`"step"`) and anything missing.
2. **Background chips**: each Dafyomi Background (Kollel Iyun HaDaf) entry for the amud placed at the phrase it explains, **in our own words** (never copy their text), 1–3 sentences, with the Dafyomi page as the link.
3. Rashi/Tosafos buttons with the dibbur hamaschil, footnote sources, and halachah links to the app's own seforim — these are automatic (`tools/etb_standard.py`).
4. **More chips at their phrases** (same file as the background chips, with a 4th field for the kind): `pasuk` (why the Gemara brings it; link to Sefaria), `sage` (who the Tanna/Amora is — first mention on the amud only, conservative facts, respectful tone), `word` (root and language of a hard word), `place`. talmud.dev: `/api/pesukim/{t}/{p}`, the `rabbi` mark, `/api/rabbi/{slug}`, `/api/word-info`, the `places` mark — leads only; its sage data has errors (verify generation and identity).
5. **The amud's Connections box** (`cx` in `tools/etb_extras/<pack>.json`): the Yerushalmi parallel (`/api/yerushalmi`), and where the sugya comes from or continues (`/api/bridge`), each with links (`r:Jerusalem Talmud …|sefaria url` opens inside the app; `#/elucidated/<pack>/<amud>`).
6. **Halachah l'Ma'aseh in the Kiddushin style** (`hl` in `tools/etb_extras/<pack>.json`): titled rulings `[title, "[sources]", text, links]`, written from the app's own Shulchan Aruch pages (`data/pages/sa-<sec>-<siman>.json.gz`; `python3 tools/etb_hal.py <pack> <amud>` lists the Shulchan Aruch se'ifim citing each line, with their text) and the Rambam (`/api/halacha-text`). Every link goes to the app's seforim: `#/read/oc/sa/235/s1`, `#/read/oc/mb/235`, `#/read/oc/ah/235`, `#/read/oc/kh/235/s1`, `#/read/<sec>/harav/<siman>`, `#/read/<sec>/heatid/<siman>`, and the Rambam as `r:Mishneh Torah, <Sefaria name> 1:9|<sefaria url>`. The automatic "In the Halachah Library" entry stays last.
Do **all six for each amud** before moving on. Berachos (2a–64a, all finished) and Shabbos 2a–13b are the models.

## Judging a masechta: has all, some, or none (`python3 tools/etb_audit.py`)
The audit checks every amud for eight features: `boxes`, `steps`, `bgchips`, `chips` (pasuk/sage/word/place), `cx`, `hl`, and the automatic `buttons` and `sources`.
- `python3 tools/etb_audit.py` — one line per masechta: **ALL** (skip it), **SOME** (fill only what is missing), **NONE** (full build), with the plan.
- `python3 tools/etb_audit.py <pack>` — how many amudim have each feature, and the next amudim with what each lacks.
- `python3 tools/etb_audit.py <pack> <amud>` — one amud, feature by feature, and which lines lack a box or step.
- `python3 tools/etb_audit.py --next` — the masechta to work on now and its next 6 unclaimed amudim. **A run starts here.**
How to act on it, per amud:
- **ALL** features present: do nothing (but if you see an error, note it in the log for Akiva).
- `boxes` present, `steps` missing: add only `{"step": "Kasha"}` etc. per line in etb_boxes; do not rewrite the existing boxes.
- `boxes` missing (lines show only `[0]`, the interlinear placeholder): write the Shakla and Elucidation boxes (and Concept Background where useful). Existing Concept Background stays.
- `bgchips` / `chips` missing: add them; chips already on the amud are kept (put_extras skips a chip whose title already exists — give a new chip a distinct title).
- `cx` missing: write the Connections box.
- `hl` missing or "old untitled digest": write titled rulings from the app's Shulchan Aruch pages; keep whatever in the old digest is correct and give it a title and working in-app links (the old entries often have empty links). A purely aggadic amud with no ruling gets `"hl": []` in etb_extras — but if an old digest is there, title it instead, so the reader shows no untitled entry.
- `buttons` / `sources` missing: just run `python3 tools/etb_standard.py <pack>`.
An amud counts as done only when the audit shows every feature ok; then add it to `done_amudim`.

## Files (never edit data/etb by hand; the builder and etb_standard rebuild it)
- `tools/etb_boxes/<pack>.json` → `{"<pack>": {"2a:1": {"cb": "...", "sh": ["Mishnah", "..."], "el": "..."}, "3a:4": {"step": "Kasha"}}}`
- `tools/etb_background/<pack>.json` → `{"<pack>": {"2a:1:3": [["Ashmurah", "our explanation", "<dafyomi background url>"]]}}` — key = amud:line:phrase (1-based phrase).
- `tools/etb_extras/<pack>.json` → `{"<pack>": {"2a": {"cx": [["Yerushalmi", "text", [[label, link]]]], "hl": [["title", "[sources]", "text", [[label, link]]]]}}}`
- `tools/etb_progress.json` — order of masechtos, amudim done, a log line per run.
- Apply: `python3 tools/etb_standard.py <pack>` (idempotent). Gaps: `python3 tools/etb_gaps.py <pack>`.

## A run (scheduled, hourly)
1. Clone/attach `akivagutnicki-crypto/akiva-halachah-library` with push access; `git pull`.
2. Run `python3 tools/etb_audit.py --next`, then read that masechta's section in `tools/ETB_MASECHTOS.md` (its halachah map, Dafyomi folder, commentaries and pitfalls; regenerate with `python3 tools/etb_playbook.py`). it names the masechta (first in `order` not ALL), its plan, and the next ~6 amudim (claimed ones skipped) with exactly what each lacks. Do only what is listed.
3. For each amud:
   - `python3 tools/etb_amud.py <pack> <amud>` prints the lines, notes, Rashi and Tosafos. Read the lines (`data/etb/<pack>/<a>.json.gz`: `d[i].ph` = [Hebrew, English, marks, notes]), its Rashi and Tosafos (`data/tos/rashi-<pack>/<a>.json.gz`, `tos-<pack>`), and the amud's roadmap (`rm`).
   - talmud.dev MCP (Talmud_MCP): `GET /api/dafyomi/<SefariaTractate>/<daf>a` → `amudim.a.background.body.glossary` (entries with Hebrew title + line; continuation entries have no marker); `GET /api/marks/<t>/<page>` and the `argument-move` mark for the steps. talmud.dev is AI-made: use it as leads only.
   - Write the boxes from the Gemara, Rashi and Tosafos themselves. Say only what they say; name Rashi/Tosafos when drawing on them; English in Akiva's style (Ashkenazi transliteration: Shabbos, Berachos, Rashi, Tosafos, Kohanim, terumah).
   - Match each background entry to its phrase (Hebrew without nikkud, ignore ו/י); entries marked "2b, line …" belong to the b side. Skip an entry that has no clear phrase.
4. Check: every claim against the Gemara/Rashi/Tosafos text; every pasuk ref against Sefaria; every Shulchan Aruch se'if by reading it in `data/pages` (it must say what the ruling says); every Rambam ref on Sefaria; no copied Dafyomi wording. Then `python3 tools/etb_audit.py <pack> <amud>` must show every feature ok.
5. `python3 tools/etb_standard.py <pack>`; commit (`tools/etb_boxes tools/etb_background tools/etb_progress.json data/etb/<pack>`), `git pull --rebase`, push.
6. Add the amudim to `done_amudim` and a log line (date, pack, amudim). When a masechta is finished, say so in the run's report.
7. Never touch Hebrew text or the existing translation in these runs; if an error is noticed, note it in the log for Akiva instead.


## Dafyomi background chips (rules learned Dec 27)
- Every Dafyomi Background page has an anchor at each entry (`#1`, `#2`, … `#14b`) and `#amudb` where amud b begins. A chip for a term links to its own entry: `.../ma-in-002.htm#1`. Get the entry ids from the page itself (open it in Chrome and read the elements with numeric ids; some pages are windows-1255, decode them as such).
- Never clip a chip's text. A line with no Dafyomi term gets the full Concept Background, linked to its amud (`#amudb` on amud b).
- Verse chips quote the verse itself (Hebrew — English from data/texts/<book>/<chapter>), never the Gemara phrase it is linked to.
- Check the Dafyomi folder and prefix by opening one page before building: Gittin is `gitin/backgrnd/gi-in-NNN.htm`, not gittin/gt.

## A Word edition already at the Kiddushin standard (plain paragraphs and tables, no footnotes)
Use `python3 tools/import_kstandard_docx.py PACK FILE.docx --dry --report report.txt` first, read the report, then run it without --dry.
It refuses a file whose Hebrew or English differs from the app (so text never changes unseen), takes the file's boxes, steps, roadmap,
Maskana, notes, Connections and titled halachah (links built and checked), and places every Key Term at the phrase where it appears
(English, then the Hebrew by its consonants, then Sefaria's verse links, last the line that discusses it) — never at the end of the amud.
Sources found wrong go in tools/import_kstandard_drop.json ({pack: {amud: [source as written]}}) and are reported as dropped.
