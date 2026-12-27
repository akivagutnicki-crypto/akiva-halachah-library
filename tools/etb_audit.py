"""Audit of the Elucidated Talmud against the Kiddushin standard: for each masechta, which of the features it has on every amud,
on some amudim, or on none, and so what a run must do there.

  python3 tools/etb_audit.py              every masechta in tools/etb_progress.json order: one line each, and the plan
  python3 tools/etb_audit.py shabbat      one masechta: every feature, and the next amudim with what each still lacks
  python3 tools/etb_audit.py shabbat 14a  one amud, line by line
  python3 tools/etb_audit.py --next       only the masechta a run should work on now, and its next amudim (what the scheduled run reads)
  add --json for machine output

The features (a finished amud has all that apply to it):
  boxes     every line: "Shakla v'Tarya (<step>)" and "Elucidation & Meforshim Flow" (Concept Background is optional, counted only)
  steps     the Shakla box names its step (Mishnah, Kasha, Teirutz, Raya, Maskana, Machlokes, Havah Amina, Shakla v'Tarya)
  bgchips   background chips (Dafyomi Background, in our words) at their phrases
  chips     pasuk / sage chips
  cx        the Connections box
  hl        Halachah l'Ma'aseh in the Kiddushin style: titled rulings linking to the app's own seforim (#/read/...)
  buttons   Rashi / Tosafos (and Rashbam, Rosh, Ran) buttons with the dibbur hamaschil  -- automatic (etb_standard.py)
  sources   source links at the end of the footnotes                                   -- automatic (etb_standard.py)
An amud with no Halachah (pure aggadah) may have an empty hl list in tools/etb_extras: that counts as done.
"""
import gzip, json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
FEATS = ['boxes', 'steps', 'bgchips', 'chips', 'cx', 'hl', 'buttons', 'sources']
AUTO = {'buttons', 'sources'}
WRITE = [f for f in FEATS if f not in AUTO]

def amud_key(f):
    m = re.fullmatch(r'(\d+)([ab])', f)
    return (int(m[1]), m[2]) if m else (9999, f)

def jload(p):
    try: return json.loads(Path(p).read_text())
    except Exception: return {}

def has_comm(pack):
    return any((ROOT / f'data/tos/{k}-{pack}').exists() for k in ('rashi', 'tos', 'rashbam', 'rosh', 'ran'))

def audit_amud(pack, a, A, extras, detail=False):
    """Returns {feature: (ok, info)} for one amud."""
    lines = A.get('d', [])
    n = len(lines); sh = st = el = cb = 0; bad = []
    bg = ch = 0; btn = 0
    for i, s in enumerate(lines, 1):
        labs = [x[0] for x in s.get('b', []) if isinstance(x, list) and x]
        shs = [l for l in labs if l.startswith('Shakla')]
        if shs: sh += 1
        if shs and '(' in shs[0]: st += 1
        if 'Elucidation & Meforshim Flow' in labs: el += 1
        if 'Concept Background' in labs: cb += 1
        if not shs or 'Elucidation & Meforshim Flow' not in labs or (shs and '(' not in shs[0]): bad.append(i)
        for p in s.get('ph', []):
            for c in (p[4] if len(p) > 4 and isinstance(p[4], list) else []):
                if not isinstance(c, list): continue
                kind = c[3] if len(c) > 3 else ''
                if kind in ('pasuk', 'sage', 'word', 'place'): ch += 1
                else: bg += 1
        if any(isinstance(m, list) and m and m[0] in ('Rashi', 'Tosafos', 'Rashbam', 'Rosh', 'Ran', 'Mefaresh') for m in s.get('m', []) or []): btn += 1
    notes = A.get('notes') or {}
    nv = list(notes.values()) if isinstance(notes, dict) else [x[1] if isinstance(x, list) else x for x in notes]
    src = sum(1 for t in nv if 'sefaria.org' in str(t) or 'class="s"' in str(t))
    ex = extras.get(a, {})
    hl = A.get('hl') or []
    rul = [e for e in (hl[1] if len(hl) > 1 else []) if isinstance(e, list) and e and e[0] != 'In the Halachah Library']
    titled = [e for e in rul if e[0] and any(isinstance(l, list) and len(l) > 1 and str(l[1]).startswith(('#/read/', 'r:Mishneh Torah')) for l in (e[3] if len(e) > 3 else []))]
    hl_ok = bool(rul) and len(titled) == len(rul) or ('hl' in ex and ex['hl'] == [])
    r = {
        'boxes': (n > 0 and sh == n and el == n, f'{min(sh, el)}/{n} lines'),
        'steps': (n > 0 and st == n, f'{st}/{n}'),
        'bgchips': (bg > 0, f'{bg}'),
        'chips': (ch > 0, f'{ch}'),
        'cx': (bool(A.get('cx')), f"{len(A.get('cx') or [])}"),
        'hl': (hl_ok, f'{len(titled)}/{len(rul)} titled' if rul else ('none (aggadah)' if 'hl' in ex else 'none')),
        '_hl_old': bool(rul) and not hl_ok,
        'buttons': (btn > 0 or not has_comm(pack), f'{btn} lines'),
        'sources': (src > 0 or not nv, f'{src}/{len(nv)} notes'),
    }
    if detail: r['_lines'] = bad; r['_cb'] = cb
    return r

def audit_pack(pack):
    d = ROOT / f'data/etb/{pack}'
    if not d.exists(): return None
    extras = jload(ROOT / f'tools/etb_extras/{pack}.json').get(pack, {})
    rows = {}
    for f in sorted(d.glob('*.json.gz'), key=lambda f: amud_key(f.name[:-8])):
        a = f.name[:-8]
        rows[a] = audit_amud(pack, a, json.load(gzip.open(f)), extras)
    return rows

def summarize(pack, rows):
    n = len(rows); have = {f: sum(1 for r in rows.values() if r[f][0]) for f in FEATS}
    full = [f for f in FEATS if have[f] == n]; none = [f for f in FEATS if have[f] == 0]
    some = [f for f in FEATS if 0 < have[f] < n]
    done = [a for a, r in rows.items() if all(r[f][0] for f in FEATS)]
    todo = [a for a in rows if a not in done]
    old_hl = sum(1 for r in rows.values() if r.get('_hl_old'))
    if not todo: status, plan = 'ALL', 'finished — skip this masechta'
    elif not done and not any(have[f] for f in WRITE): status, plan = 'NONE', 'full build: all six steps on every amud'
    else:
        need = [f for f in WRITE if have[f] < n]; auto = [f for f in AUTO if have[f] < n]
        status = 'SOME'
        plan = 'fill only what is missing: ' + ', '.join(need) + (f"; run etb_standard.py for {', '.join(auto)}" if auto else '')
        if have['boxes'] == n and have['steps'] < n: plan += ' (boxes exist: just name the Shakla step)'
    if todo and old_hl: plan += f'; {old_hl} amudim have an old untitled halachah digest: rewrite it as titled rulings with in-app links, keeping what is right'
    return dict(pack=pack, amudim=n, status=status, plan=plan, have=have, full=full, some=some, none=none,
                done=len(done), todo=todo)

def order():
    P = jload(ROOT / 'tools/etb_progress.json')
    o = P.get('order') or sorted(p.name for p in (ROOT / 'data/etb').iterdir() if p.is_dir())
    return o, P.get('claimed', {})

def missing(r): return [f for f in FEATS if not r[f][0]]

def main():
    args = [x for x in sys.argv[1:] if not x.startswith('--')]; js = '--json' in sys.argv
    o, claimed = order()
    if '--next' in sys.argv or not args:
        out = []
        for pack in o:
            rows = audit_pack(pack)
            if rows is None: continue
            s = summarize(pack, rows); out.append(s)
            if '--next' in sys.argv and s['status'] != 'ALL':
                cl = set(claimed.get(pack, []))
                nxt = [a for a in s['todo'] if a not in cl][:6]
                s['next'] = {a: missing(rows[a]) for a in nxt}
                if js: print(json.dumps(s, ensure_ascii=False, indent=1)); return
                print(f"Work on: {pack}  [{s['status']}]  {s['done']}/{s['amudim']} amudim finished")
                print(f"Plan: {s['plan']}")
                for a, m in s['next'].items(): print(f"  {a}: needs {', '.join(m)}")
                return
        if '--next' in sys.argv: print('Every masechta is finished.'); return
        if js: print(json.dumps(out, ensure_ascii=False, indent=1)); return
        print(f"{'masechta':22} {'status':5} {'done':>9}  plan")
        for s in out: print(f"{s['pack']:22} {s['status']:5} {s['done']:>4}/{s['amudim']:<4}  {s['plan']}")
        return
    pack = args[0]
    if len(args) > 1:
        A = json.load(gzip.open(ROOT / f'data/etb/{pack}/{args[1]}.json.gz'))
        r = audit_amud(pack, args[1], A, jload(ROOT / f'tools/etb_extras/{pack}.json').get(pack, {}), detail=True)
        if js: print(json.dumps(r, ensure_ascii=False, indent=1)); return
        for f in FEATS: print(f"{f:8} {'ok ' if r[f][0] else 'MISSING'}  {r[f][1]}" + ('  (automatic)' if f in AUTO else ''))
        print(f"Concept Background on {r['_cb']} lines; lines lacking a box or step: {r['_lines'] or 'none'}")
        return
    rows = audit_pack(pack)
    if rows is None: print('no such masechta'); return
    s = summarize(pack, rows)
    if js: print(json.dumps(s, ensure_ascii=False, indent=1)); return
    print(f"{pack}: {s['status']}  ({s['done']}/{s['amudim']} amudim finished)\nPlan: {s['plan']}")
    for f in FEATS: print(f"  {f:8} {s['have'][f]:>4}/{s['amudim']}" + ('  (automatic)' if f in AUTO else ''))
    cl = set(claimed.get(pack, []))
    for a in [a for a in s['todo'] if a not in cl][:12]: print(f"  {a}: needs {', '.join(missing(rows[a]))}")

if __name__ == '__main__':
    main()
