import re,unicodedata
SH,HP,HS,HQ,TZ,SG,PT,QM,HL,QB,DG='\u05b0\u05b1\u05b2\u05b3\u05b5\u05b6\u05b7\u05b8\u05b9\u05bb\u05bc'
HI='\u05b4'; SHIN,SIN='\u05c1','\u05c2'; HLW='\u05ba'
CONS={'א':'','ב':'v','ג':'g','ד':'d','ה':'h','ו':'v','ז':'z','ח':'ch','ט':'t','י':'y','כ':'ch','ך':'ch','ל':'l','מ':'m','ם':'m','נ':'n','ן':'n','ס':'s','ע':'','פ':'f','ף':'f','צ':'tz','ץ':'tz','ק':'k','ר':'r','ש':'sh','ת':'s'}
DGC={'ב':'b','כ':'k','ך':'k','פ':'p','ת':'t'}
VOW={'\u05c7':'o',PT:'a',QM:'a',SG:'e',TZ:'e',HI:'i',HL:'o',HLW:'o',QB:'u',HP:'e',HS:'a',HQ:'o'}
def letters(w):
    out=[];cur=None
    for ch in unicodedata.normalize('NFC',w):
        if '\u05d0'<=ch<='\u05ea': cur=[ch,set()]; out.append(cur)
        elif cur and '\u0591'<=ch<='\u05c7': cur[1].add(ch)
    return out
def word(w):
    L=letters(w); s=''; n=len(L)
    prev_vowel=False
    for i,(c,m) in enumerate(L):
        nxt=L[i+1] if i+1<n else None
        # vav as vowel
        if c=='ו' and (HL in m or HLW in m) and not any(v in m for v in (PT,QM,SG,TZ,HI,QB,SH)) and i>0: s+='o'; prev_vowel=True; continue
        if c=='ו' and DG in m and not any(v in m for v in VOW) and SH not in m and (i>0 or True) and not (i>0 and not prev_vowel and False):
            if i==0 or not prev_vowel: s+='u'; prev_vowel=True; continue
        if c=='י' and not m and nxt and nxt[0]=='ו' and (DG in nxt[1] or HL in nxt[1]): s+='y'; continue
        if c=='י' and not m and i>0 and s and s[-1]=='e' and L[i-1][1]&{TZ}: s+='i'; continue
        if c=='י' and not m and i>0 and s and s[-1] in 'ie' : continue  # chirik/tzere yod
        if c=='י' and not m and i>0 and s and s[-1] in 'ao': s+='i'; continue
        if c=='י' and not m and i==n-1: continue
        if c=='ש': cs='s' if SIN in m else 'sh'
        elif DG in m and c in DGC: cs=DGC[c]
        else: cs=CONS[c]
        if c=='ה' and i==n-1 and DG not in m: cs='h' if s.endswith(('a','e')) else ''
        if c in 'ח' and i==n-1 and PT in m: s+='a'+cs; continue
        v=''
        for k,val in VOW.items():
            if k in m: v=val; break
        if SH in m:
            vocal = (i==0) or (i>0 and SH in L[i-1][1] and i-1>0) or (DG in m and i>0 and c not in 'בגדכפת' and prev_vowel)
            if i==n-1: vocal=False
            v='e' if vocal and i==0 else ''
        if c=='י' and v=='' and i>0 and not m: continue
        if v=='e' and TZ in m and (i==n-1 or (i==n-2 and L[-1][0] in 'אה' and not L[-1][1])): v='ei'
        s+=cs+v; prev_vowel=bool(v)
    s=s.replace("''","")
    return s
PRE={'ו','ה','ב','כ','ל','ד','מ','ש'}
def tw(w):
    L=letters(w)
    if len(L)>=3 and L[0][0] in PRE:
        c,m=L[0]
        isp = (c=='ו' and (SH in m or (DG in m and not any(v in m for v in VOW)) or PT in m or QM in m or HI in m)) or \
              (c=='ה' and (PT in m or QM in m or SG in m) and (DG in L[1][1] or L[1][0] in 'אהחער')) or \
              (c in 'בכל' and (SH in m or ((PT in m or QM in m or HI in m) and (DG in L[1][1] or SH in L[1][1])) )) or \
              (c=='ד' and SH in m and len(L)>=4) or (c=='מ' and HI in m and DG in L[1][1] and False)
        if isp:
            k=[j for j,ch in enumerate(w) if '\u05d0'<=ch<='\u05ea'][1]
            base={'ו':'v','ה':'h','ב':'b' if DG in m else 'v','כ':'k' if DG in m else 'ch','ל':'l','ד':'d','מ':'m','ש':'sh'}[c]
            if c=='ו' and (DG in m and not any(v in m for v in VOW)): p='U'
            else:
                v='e' if SH in m else ('i' if HI in m else ('e' if SG in m else 'a'))
                p=(base+v)
            r=word(w[k:]); p=p[:1].upper()+p[1:]
            return p+(r[:1].upper()+r[1:])
    r=word(w); return r[:1].upper()+r[1:]
FIX={'Kal':'Kol','Chal':'Chol','Rabi':'Rabbi','Mitzos':'Mitzvos','Mitzas':'Mitzvas','Papa':'Pappa'}
def translit(h):
    h=re.sub(r'[^\u05d0-\u05ea\u0591-\u05c7 ]','',h)
    return ' '.join(FIX.get(t,t) for t in (tw(w) for w in h.split() if letters(w)))
