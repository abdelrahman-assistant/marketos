import os, re, sys

ROOT='src'
SKIP={'node_modules','.next','public'}
# containers whose inner text is code/non-UI
SKIP_TAGS={'code','pre','script','style','head','title','meta','link','path','svg'}

def walk():
    for dp,dirs,files in os.walk(ROOT):
        dirs[:]=[d for d in dirs if d not in SKIP]
        for f in files:
            if f.endswith(('.tsx','.ts','.jsx','.js')):
                yield os.path.join(dp,f)

# JSX text between > and < (no braces inside)
JSX=re.compile(r'>([^<>{}\n]+)<')
# attribute string literals that are UI copy
ATTR=re.compile(r'''(placeholder|aria-label|title|alt|label|aria-placeholder|aria-placeholder)=(["'])((?:\\.|(?!\2).)*?)\2''')

cands=[]
for p in walk():
    s=open(p,encoding='utf-8').read()
    if not re.search(r'[A-Za-z]',s): continue
    for i,line in enumerate(s.split('\n'),1):
        st=line.strip()
        if st.startswith('//') or st.startswith('*'): continue
        if 't(' in line:  # already wrapped somewhere on line
            continue
        # skip pure import/export/type lines
        if re.match(r'^(import|export|type|interface|const|let|var|function|return|})',st): continue
        for m in JSX.finditer(line):
            txt=m.group(1).strip()
            if not txt or not re.search(r'[A-Za-z]',txt): continue
            if re.fullmatch(r'[\w./:#@%\-{}$/ ]*',txt): continue
            # exclude tags
            if txt.startswith('<'): continue
            cands.append((p,i,txt))
        for m in ATTR.finditer(line):
            txt=m.group(3).strip()
            if not txt or not re.search(r'[A-Za-z]',txt): continue
            if re.fullmatch(r'[\w./:#@%\-{}$/ ]*',txt) and '{' not in txt: continue
            cands.append((p,i,'ATTR:'+txt))

# dedupe
seen=set(); out=[]
for c in cands:
    if c in seen: continue
    seen.add(c); out.append(c)

for p,i,t in out:
    print(f"{p}:{i}: {t}")
print(f"\nCANDIDATES: {len(out)}",file=sys.stderr)
