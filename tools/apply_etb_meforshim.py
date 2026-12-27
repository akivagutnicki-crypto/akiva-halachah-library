#!/usr/bin/env python3
"""Inject categorized English meforshim footnotes (Rishonim, Acharonim, Mussar & Machshavah,
Chassidus, Kabbalah & Meforshei Zohar, Meforshei Pesukim & Midrashim, TorahLM) from
tools/etb_meforshim/<pack>.json into data/etb/<pack>/<amud>.json.gz for the Shas & Halachah
Library reader app (etb.js).

Usage:
  python3 tools/apply_etb_meforshim.py berakhot
  python3 tools/apply_etb_meforshim.py --merge path/to/berakhot_meforshim_2a_11b.json berakhot
"""
import argparse
import gzip
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
START_MARK = "<!--etb-mef-start-->"
END_MARK = "<!--etb-mef-end-->"
BLOCK_RE = re.compile(re.escape(START_MARK) + r".*?" + re.escape(END_MARK), re.S)

CAT_ORDER = [
    "Rishonim",
    "Acharonim",
    "Mussar & Machshavah",
    "Chassidus",
    "Kabbalah & Meforshei Zohar",
    "Meforshei Pesukim & Midrashim",
    "TorahLM",
]


def _link_html(author: str, ref: str, url: str) -> str:
    a_esc = html.escape(author or ref or "Source")
    r_esc = html.escape(ref or author or "")
    u_esc = html.escape(url or "")
    label = f"{a_esc} ({r_esc})" if (ref and ref.lower() != author.lower()) else a_esc
    if "sefaria.org/" in url:
        return f'<a class="s" data-r="{r_esc}" href="{u_esc}">{label}</a>'
    return f'<a class="s-out" href="{u_esc}" target="_blank" rel="noopener">{label} ↗</a>'


def render_meforshim_html(entry: dict) -> str:
    g_ref = html.escape(entry.get("gemara_ref", ""))
    g_url = html.escape(entry.get("gemara_url", ""))
    is_agg = bool(entry.get("is_aggadata"))
    badge = ' <span class="etb-agg-tag">[Aggadata · Zohar &amp; Kabbalah]</span>' if is_agg else ""
    parts = [
        START_MARK,
        '<div class="etb-mef-fn" style="margin-top:0.85em;padding-top:0.65em;border-top:1px solid rgba(128,128,128,0.28);">',
        f'<p style="margin:0 0 0.5em 0;"><b>Meforshim &amp; Commentaries</b>{badge} · '
        f'<a class="s" data-r="{g_ref}" href="{g_url}">{g_ref} (Sefaria)</a></p>',
    ]
    secs = entry.get("sections", [])
    order_idx = {c: idx for idx, c in enumerate(CAT_ORDER)}
    secs_sorted = sorted(secs, key=lambda s: order_idx.get(s.get("cat", ""), 99))
    for sec in secs_sorted:
        entries = sec.get("entries") or []
        if not entries:
            continue
        cat = html.escape(sec.get("cat", "Commentary"))
        parts.append(f'<p style="margin:0.55em 0 0.2em 0;"><b>{cat}</b></p>')
        parts.append('<ul style="margin:0 0 0.35em 1.15em;padding:0;">')
        for item in entries:
            link = _link_html(item.get("author", ""), item.get("ref", ""), item.get("url", ""))
            txt = html.escape(item.get("text", "").strip())
            parts.append(f'<li style="margin:0.2em 0;">{link}: {txt}</li>')
        parts.append("</ul>")
    parts.append("</div>")
    parts.append(END_MARK)
    return "".join(parts)


def merge_into_repo(pack: str, merge_path: Path) -> Path:
    dest_dir = ROOT / "tools" / "etb_meforshim"
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / f"{pack}.json"
    existing = json.loads(dest.read_text(encoding="utf-8")).get(pack, {}) if dest.exists() else {}
    incoming_raw = json.loads(merge_path.read_text(encoding="utf-8"))
    incoming = incoming_raw.get(pack, incoming_raw)
    existing.update(incoming)
    dest.write_text(json.dumps({pack: existing}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Merged {len(incoming)} lines from {merge_path.name} into {dest} (total {len(existing)} lines)")
    return dest


def apply_pack(pack: str) -> None:
    src = ROOT / "tools" / "etb_meforshim" / f"{pack}.json"
    if not src.exists():
        print(f"ERROR: {src} not found", file=sys.stderr)
        sys.exit(1)
    data = json.loads(src.read_text(encoding="utf-8")).get(pack, {})
    by_amud: dict[str, dict[int, dict]] = {}
    for key, val in data.items():
        if ":" not in key:
            continue
        a, ln = key.split(":", 1)
        by_amud.setdefault(a, {})[int(ln)] = val

    etb_dir = ROOT / "data" / "etb" / pack
    updated_amudim = 0
    updated_lines = 0
    for amud, lines_map in sorted(by_amud.items()):
        f = etb_dir / f"{amud}.json.gz"
        if not f.exists():
            print(f"WARN: missing {f}", file=sys.stderr)
            continue
        doc = json.loads(gzip.decompress(f.read_bytes()).decode("utf-8"))
        notes = doc.setdefault("notes", {})
        next_num = max((int(k) for k in notes if str(k).isdigit()), default=0) + 1
        changed = False
        for idx, seg in enumerate(doc.get("d", []), 1):
            entry = lines_map.get(idx)
            if not entry:
                continue
            fn = seg.get("fn")
            if not fn:
                fn = str(next_num)
                next_num += 1
                seg["fn"] = fn
            fn = str(fn)
            base = str(notes.get(fn, "")).strip()
            base = BLOCK_RE.sub("", base).strip()
            block = render_meforshim_html(entry)
            notes[fn] = (base + "\n" + block) if base else block
            updated_lines += 1
            changed = True
        if changed:
            raw = json.dumps(doc, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            f.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
            updated_amudim += 1
    print(f"Applied meforshim footnotes to {pack}: {updated_amudim} amudim, {updated_lines} lines updated.")


def main() -> None:
    ap = argparse.ArgumentParser(description="Apply etb_meforshim footnotes to reader app data/etb.")
    ap.add_argument("--merge", type=Path, help="Optional wave JSON file to merge into tools/etb_meforshim/<pack>.json first.")
    ap.add_argument("packs", nargs="+", help="One or more masechta pack names (e.g. berakhot).")
    args = ap.parse_args()
    for pack in args.packs:
        if args.merge:
            merge_into_repo(pack, args.merge)
        apply_pack(pack)


if __name__ == "__main__":
    main()