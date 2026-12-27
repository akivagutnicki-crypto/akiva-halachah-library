import json,gzip,re,sys,html
import os; from pathlib import Path; os.chdir(Path(__file__).resolve().parent.parent)
p,a=sys.argv[1],sys.argv[2]
A=json.load(gzip.open(f'data/etb/{p}/{a}.json.gz'))
st=lambda s:html.unescape(re.sub(r'<[^>]+>','',s))
def nk(s): return re.sub(r'[\u0591-\u05C7]','',s)
for i,l in enumerate(A['d'],1):
    print(f'[{i}] {l["k"]} {l["t"]}  boxes={[b[0] for b in l["b"] if b]}')
    for j,ph in enumerate(l['ph'],1): print(f'  ({j}) {nk(st(ph[0]))} = {st(ph[1])} {[m[3]+str(m[2]) for m in ph[2]]}')
    print('  NOTE:',st(A['notes'].get(l.get('fn',''),'')).split('  [Sources')[0][:300])
for kind in ('rashi','tos'):
    try: D=json.load(gzip.open(f'data/tos/{kind}-{p}/{a}.json.gz'))['d']
    except Exception: continue
    print('\n'+kind.upper())
    for k,d in enumerate(D,1):
        el=' '.join(x[1] for x in d.get('s',[]) if x and x[0] in ('Elucidation','Summary of the Tosafos'))
        print(k,'L',d.get('l'),nk(d['h']),'—',st(d.get('e',''))[:90],'||',st(el)[:500])
