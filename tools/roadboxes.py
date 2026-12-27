# Boxes for a roadmap-layout masechta (no boxes at its lines): Shakla v'Tarya = the line's own note (what the move in the argument is), with a step;
# Elucidation & Meforshim Flow = what the app's Rashi and Tosafos editions say on that line (their Elucidation / Summary), complete, never clipped.
import json,gzip,glob,os,re,sys,html
PACK=sys.argv[1]; R='/home/claude/akiva-halachah-library/data'
exec(open('/home/claude/kid/steps.py').read().split("P=f'")[0].split("PACK=sys.argv[1]")[0]+open('/home/claude/kid/steps.py').read().split("PACK=sys.argv[1]; R=f'/home/claude/akiva-halachah-library/data/etb/{PACK}/'")[1].split("P=f'")[0])
clean=lambda s: re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',s or ''))).strip()
def ed(kind,a):
    f=f'{R}/tos/{kind}-{PACK}/{a}.json.gz'
    return json.load(gzip.open(f))['d'] if os.path.exists(f) else []
sec=lambda d,names: next((clean(s[1]) for s in d.get('s',[]) if s[0] in names and s[1]),'')
P=f'/home/claude/akiva-halachah-library/tools/etb_boxes/{PACK}.json'
D=json.load(open(P)) if os.path.exists(P) else {PACK:{}}
from collections import Counter; c=Counter(); src=Counter()
for f in glob.glob(f'{R}/etb/{PACK}/*.json.gz'):
    a=os.path.basename(f)[:-8]; A=json.load(gzip.open(f)); RA=ed('rashi',a); TO=ed('tos',a)
    for i,L in enumerate(A['d'],1):
        note=clean(A['notes'].get(str(L.get('fn')),'')); note=re.sub(r'\s*\[Sources:.*$','',note).strip()
        if not note: note=L['t']
        rs=[d for d in RA if d.get('l')==i]; ts=[d for d in TO if d.get('l')==i]
        parts=[]
        for d in rs[:2]:
            e=sec(d,('Elucidation',))
            if e: parts.append(f"Rashi on “{clean(d['e'])}”: {e}")
        for d in ts[:1]:
            e=sec(d,('Summary of the Tosafos','Elucidation'))
            if e: parts.append(f"Tosafos on “{clean(d['e'])}”: {e}")
        if parts: src['own line']+=1
        else:
            near=[d for d in RA if d.get('l') and d['l']<i] or RA
            d=near[-1] if near else None
            g=sec(d,('Gemara Background',)) if d else ''
            if g: parts.append(f"In the flow of the sugya (the edition's background to Rashi on “{clean(d['e'])}”): {g}"); src['nearest Rashi']+=1
            else: parts.append(note); src['note only']+=1
        st=cls(L.get('k',''),note,L.get('t',''))
        D[PACK][f'{a}:{i}']={'sh':[st,note],'el':' '.join(parts)}; c[st]+=1
json.dump(D,open(P,'w'),ensure_ascii=False,indent=1); print(PACK,sum(c.values()),c,src)
