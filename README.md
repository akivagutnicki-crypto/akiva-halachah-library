# The Shas and Halachah Library — Akiva Publishing

An installable web app (PWA) for Akiva Publishing's vocalized phrase-by-phrase interlinear editions:

- **Shulchan Aruch** with the se'if-by-se'if digest (Orach Chaim, Yoreh De'ah, Even HaEzer, Choshen Mishpat)
- **Mishnah Berurah** with Biur Halachah and Sha'ar HaTziyun
- **Aruch HaShulchan**
- **Shulchan Aruch HaRav**
- **Kaf HaChaim** with Kol Yaakov
- **Aruch HaShulchan HeAtid**, side by side with the **Mishneh Torah**
- **Elucidated Talmud Bavli** (Berachos, Shabbos, Eruvin, Pesachim, Shekalim (Yerushalmi), Sukkah, Beitzah, Rosh Hashanah, Taanis, Megillah, Moed Katan, Chagigah, Yevamos, Kesubos, Nedarim, Nazir, Sotah, Gittin, Kiddushin, Bava Kamma, Bava Metzia, Bava Basra, Sanhedrin, Makkos, Zevachim, Chullin, Bechoros, Arachin, Temurah, Kerisos, Me'ilah, Tamid, Niddah): every line of the Gemara with its background, shakla v'tarya, interlinear text, elucidation, notes, maskana and halachah

Every source note is linked; a tapped source opens beside the text (the library's own editions first, then the Gemara,
Yerushalmi, Rambam, Mishnah and Tanach from the bundled Sefaria-export packs, then Sefaria's public API). Each se'if shows
the same se'if in the other works, its **Ein Mishpat** (Bavli and Yerushalmi) and its **Be'er HaGolah**. The **Mafteach**
lists every pasuk, Mishnah, daf, Yerushalmi, Rambam, Shulchan Aruch and meforash cited, with each place it is discussed.

## Layout
- `index.html`, `style.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icons/` — the app (no build step)
- `data/catalog.json` — sections, simanim, works per siman
- `data/pages/<work>-<section>-<siman>.json.gz` — text (HTML) and notes
- `data/conn/<section>-<siman>.json.gz` — connections between the works
- `data/mafteach/` — the source index
- `data/bh/` — Be'er HaGolah per siman (Sefaria edition and links)
- `etb.js`, `data/etb/` — the Elucidated Talmud Bavli; add a masechta with `python3 tools/build_elucidated_docx.py <pack> <docx>`
- `data/texts/` — source packs (Sefaria export; each file names its versions and licenses)

Published with GitHub Pages (`.github/workflows/pages.yml`).

Translations and notes © Akiva Publishing. Source texts keep their own licenses, shown with each source.
