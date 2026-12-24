#!/usr/bin/env python3
"""Peirush HaRosh on Tamid: the comments whose own words stand on another line of the amud than the one the build gave them.

Approved by Akiva, Dec 24, 2026; each was checked by its words in the Gemara and by what the Rosh says and the comments around it.
Run it after rebuilding data/tos/rosh-tamid (it changes nothing the second time), then rebuild Tamid's elucidated edition, whose index
lists the comments that it takes up on another line than the app ("ln").
Left as they are: 26b #8, 29a #2 and 29a #16 (in doubt), and the comments printed an amud after their Gemara (27b #2-8 and #10, 28a #12-23, 33b #1-14).
"""
import gzip, json, sys
from pathlib import Path
LINES = {   # amud: {comment: (the line it had, its line)}
    '26b': {14: (7, 9)}, '27a': {9: (3, 4)}, '28a': {26: (3, 4), 27: (3, 5), 28: (3, 5), 29: (3, 5), 33: (7, 10)},
    '28b': {4: (2, 3), 5: (2, 4), 11: (8, 9), 12: (8, 9), 13: (8, 9)}, '29a': {10: (4, 5), 11: (4, 5), 17: (2, 13)}, '29b': {8: (3, 4), 14: (7, 10)},
    '30b': {6: (14, 15)}, '31b': {19: (7, 8), 22: (9, 10), 23: (9, 11)}, '32a': {8: (7, 8), 13: (9, 10)}, '32b': {1: (1, 2), 5: (2, 3), 9: (3, 4), 19: (8, 9)},
    '33a': {13: (5, 6)}, '33b': {37: (9, 10), 40: (10, 11), 41: (10, 11)}}
moved = 0
for a, t in LINES.items():
    f = Path(__file__).resolve().parent.parent / f'data/tos/rosh-tamid/{a}.json.gz'; F = json.loads(gzip.decompress(f.read_bytes()))
    for n, (was, now) in t.items():
        d = F['d'][n - 1]
        if d['l'] not in (was, now): sys.exit(f"{a} #{n}: on line {d['l']}, not {was}")
        moved += d['l'] != now; d['l'] = now
    f.write_bytes(gzip.compress(json.dumps(F, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
print(moved, 'comments moved')
