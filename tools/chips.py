# sage chips (first mention per amud) and verse chips (Sefaria's verse links, the verse itself in Hebrew and English) for a pack
import json,gzip,glob,os,re,sys
PACK=sys.argv[1]; R='/home/claude/akiva-halachah-library/data'
exec(open('/home/claude/kid/sages.py').read()); S.pop('Rabbeinu Tam',None); S.pop('Levi',None)
names=sorted(S,key=len,reverse=True)
EN2={'Genesis':'Bereishis','Exodus':'Shemos','Leviticus':'Vayikra','Numbers':'Bamidbar','Deuteronomy':'Devarim','Psalms':'Tehillim','Proverbs':'Mishlei','Isaiah':'Yeshayahu','Jeremiah':'Yirmeyahu','Ezekiel':'Yechezkel','Job':'Iyov','Joshua':'Yehoshua','Judges':'Shoftim','Ruth':'Rus','Esther':'Esther','Daniel':'Daniel','Ezra':'Ezra','Nehemiah':'Nechemyah','Malachi':'Malachi','Hosea':'Hoshea','Amos':'Amos','Micah':'Michah','Zechariah':'Zecharyah','Ecclesiastes':'Koheles','Song of Songs':'Shir HaShirim','Lamentations':'Eichah','I Samuel':'Shmuel I','II Samuel':'Shmuel II','I Kings':'Melachim I','II Kings':'Melachim II','I Chronicles':'Divrei HaYamim I','II Chronicles':'Divrei HaYamim II','Habakkuk':'Chavakuk','Joel':'Yoel','Jonah':'Yonah','Haggai':'Chaggai','Zephaniah':'Tzefanyah','Nahum':'Nachum','Obadiah':'Ovadyah'}
INTRO=re.compile(r'(דכתיב|שנאמר|כתיב|דכתב|ואומר|אמר קרא|תלמוד לומר)')
nk=lambda t: re.sub(r'[\u0591-\u05C7]','',t)
def verse(book,c,v):
    f=f"{R}/texts/{book.lower().replace(' ','-')}/{c}.json.gz"
    if not os.path.exists(f): return None
    s=json.load(gzip.open(f))['s']
    if v>len(s): return None
    he,en=[re.sub(r'<[^>]+>','',x).strip() for x in s[v-1][:2]]
    return re.sub(r'[\u0591-\u05AF\u05BD]','',he).replace('׀','')+' — '+en
P=f'/home/claude/akiva-halachah-library/tools/etb_background/{PACK}.json'
G=json.load(open(P)) if os.path.exists(P) else {PACK:{}}; B=G[PACK]; st={'sage':0,'pasuk':0}
for f in glob.glob(f'{R}/etb/{PACK}/*.json.gz'):
    a=os.path.basename(f)[:-8]
    if os.environ.get('ONLY') and a not in os.environ['ONLY'].split(','): continue
    A=json.load(gzip.open(f))
    have={c[0] for k,v in B.items() if k.split(':')[0]==a for c in v}; seen=set(x for x in have)
    for i,L in enumerate(A['d'],1):
        for j,p in enumerate(L['ph'],1):
            eng=re.sub(r"\bR' ","Rabbi ",p[1])
            for nm in names:
                if nm in seen: continue
                if re.search(r"(?<!Beis )\b"+re.escape(nm)+r"\b(?!\s+(?:bar|ben|the son|HaNasi))",eng):
                    if any(nm in x and nm!=x for x in seen): continue
                    seen.add(nm); B.setdefault(f'{a}:{i}:{j}',[]).append([nm,S[nm],'','sage']); st['sage']+=1; eng=eng.replace(nm,'')
    xf=f'{R}/x/{PACK}/{a}.json.gz'
    if not os.path.exists(xf): continue
    X=json.load(gzip.open(xf)).get('l',{}); cnt=0
    for ln in sorted(X,key=int):
        i=int(ln)
        if not 1<=i<=len(A['d']) or cnt>=3: continue
        for e in X[ln]:
            if e[0]!='Tanach' or cnt>=3: continue
            m=re.fullmatch(r'(.+) (\d+):(\d+)',e[1])
            if not m or m[1] not in EN2: continue
            t=f'{EN2[m[1]]} {m[2]}:{m[3]}'
            if t in seen: continue
            txt=verse(m[1],int(m[2]),int(m[3]))
            if not txt: continue
            ph=A['d'][i-1]['ph']; j=1
            for jj,p in enumerate(ph,1):
                if INTRO.search(nk(p[0])): j=min(jj+1,len(ph)) if jj<len(ph) and len(nk(p[0]).split(INTRO.search(nk(p[0]))[0])[-1].split())<2 else jj; break
            B.setdefault(f'{a}:{i}:{j}',[]).append([t,txt,f"https://www.sefaria.org/{m[1].replace(' ','_')}.{m[2]}.{m[3]}",'pasuk']); seen.add(t); cnt+=1; st['pasuk']+=1
json.dump(G,open(P,'w'),ensure_ascii=False,indent=1); print(PACK,st)
