import json,gzip,re,sys,os,html
from pathlib import Path; R=Path(__file__).resolve().parent.parent; sys.path.insert(0,str(R/'tools')); os.chdir(R)
import etb_standard as S
p,a=sys.argv[1],sys.argv[2]; book=S.TOC[p]
A=json.load(gzip.open(f'data/etb/{p}/{a}.json.gz'))
seen=[]
for i in range(1,len(A['d'])+1):
    for x in S.sa_of(book,a,i):
        if x not in seen: seen.append(x+(i,))
def seif(sec,si,se):
    f=f'data/pages/sa-{sec}-{si}.json.gz'
    if not os.path.exists(f): return ''
    B=json.load(gzip.open(f))['blocks']; out=[];on=False
    for b in B:
        m=re.search(r'data-a="(s\d+)"',b)
        if m: on=(m[1]==se); continue
        if on and 'class="he"' in b:
            out+= [html.unescape(re.sub(r'<[^>]+>','',h)) for h in re.findall(r'<span class="he">(.*?)</span>',b)]
            if len(' '.join(out))>600: break
    return re.sub(r'[\u0591-\u05C7]','',' '.join(out))[:600]
for sec,si,se,i in seen: print(f'line {i}: SA {sec} {si}:{se[1:]} — {seif(sec,si,se)}')
print('AMUD (mafteach):',[f'{e[0]} {e[1]} {e[2]}:{e[3]}' for e in json.load(gzip.open(f"data/mafteach/bavli/{book.replace(' ','_')}.json.gz")).get(a,[]) if e[4]==0][:20])
print('HL now:',json.dumps(A.get('hl'),ensure_ascii=False)[:700])
