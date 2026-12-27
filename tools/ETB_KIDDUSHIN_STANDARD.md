# Bringing every masechta of the Elucidated Talmud to the Kiddushin standard

Akiva asked (Dec 27, 2026) that every masechta look like Kiddushin, worked **one masechta at a time**, judging per masechta what it already has.
Berachos 2a is the approved model: `#/elucidated/berakhot/2a`.

## What a finished amud has
1. **Every line**: `Concept Background` (where a reader needs it), `Shakla v'Tarya (<step>)` before the interlinear, `Elucidation & Meforshim Flow` after it.
   Steps: Mishnah, Havah Amina, Kasha, Raya, Teirutz, Maskana (or "Shakla v'Tarya" for a plain move). Masechtos that already have the boxes only need the step named (`"step"`) and anything missing.
2. **Background chips**: each Dafyomi Background (Kollel Iyun HaDaf) entry for the amud placed at the phrase it explains, **in our own words** (never copy their text), 1–3 sentences, with the Dafyomi page as the link.
3. Rashi/Tosafos buttons with the dibbur hamaschil, footnote sources, and halachah links to the app's own seforim — these are automatic (`tools/etb_standard.py`).

## Files (never edit data/etb by hand; the builder and etb_standard rebuild it)
- `tools/etb_boxes/<pack>.json` → `{"<pack>": {"2a:1": {"cb": "...", "sh": ["Mishnah", "..."], "el": "..."}, "3a:4": {"step": "Kasha"}}}`
- `tools/etb_background/<pack>.json` → `{"<pack>": {"2a:1:3": [["Ashmurah", "our explanation", "<dafyomi background url>"]]}}` — key = amud:line:phrase (1-based phrase).
- `tools/etb_progress.json` — order of masechtos, amudim done, a log line per run.
- Apply: `python3 tools/etb_standard.py <pack>` (idempotent). Gaps: `python3 tools/etb_gaps.py <pack>`.

## A run (scheduled, hourly)
1. Clone/attach `akivagutnicki-crypto/akiva-halachah-library` with push access; `git pull`.
2. Read `tools/etb_progress.json`; take the first masechta in `order` that `etb_gaps.py` shows unfinished; take its next ~6 amudim, skipping any listed under `claimed` (those are being done in a live session; if a claimed amud is done, it is no longer missing).
3. For each amud:
   - Read the lines (`data/etb/<pack>/<a>.json.gz`: `d[i].ph` = [Hebrew, English, marks, notes]), its Rashi and Tosafos (`data/tos/rashi-<pack>/<a>.json.gz`, `tos-<pack>`), and the amud's roadmap (`rm`).
   - talmud.dev MCP (Talmud_MCP): `GET /api/dafyomi/<SefariaTractate>/<daf>a` → `amudim.a.background.body.glossary` (entries with Hebrew title + line; continuation entries have no marker); `GET /api/marks/<t>/<page>` and the `argument-move` mark for the steps. talmud.dev is AI-made: use it as leads only.
   - Write the boxes from the Gemara, Rashi and Tosafos themselves. Say only what they say; name Rashi/Tosafos when drawing on them; English in Akiva's style (Ashkenazi transliteration: Shabbos, Berachos, Rashi, Tosafos, Kohanim, terumah).
   - Match each background entry to its phrase (Hebrew without nikkud, ignore ו/י); entries marked "2b, line …" belong to the b side. Skip an entry that has no clear phrase.
4. Check: every claim against the Gemara/Rashi/Tosafos text; every pasuk ref against Sefaria; no copied Dafyomi wording.
5. `python3 tools/etb_standard.py <pack>`; commit (`tools/etb_boxes tools/etb_background tools/etb_progress.json data/etb/<pack>`), `git pull --rebase`, push.
6. Add the amudim to `done_amudim` and a log line (date, pack, amudim). When a masechta is finished, say so in the run's report.
7. Never touch Hebrew text or the existing translation in these runs; if an error is noticed, note it in the log for Akiva instead.
