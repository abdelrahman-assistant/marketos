import os, re, sys

ROOT = 'src'
SKIP_DIRS = {'node_modules', '.next', 'public', 'dist'}
# Tags whose text content is NOT user-facing UI copy.
SKIP_TAGS = {'code', 'pre', 'style', 'script', 'supabase', 'head', 'title', 'meta', 'link'}

def walk():
    for dirpath, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in files:
            if f.endswith(('.tsx', '.jsx')):
                yield os.path.join(dirpath, f)

# Match JSX text: content between > and < that has letters and no '{' expression
# We'll strip out already-wrapped by scanning whole file for t(...) usage later.
JSX_TEXT_RE = re.compile(r'>([^<>{}]+)<')

results = []
for path in walk():
    try:
        s = open(path, encoding='utf-8').read()
    except Exception:
        continue
    # crude skip if no latin letters at all (fast path)
    if not re.search(r'[A-Za-z]', s):
        continue
    lines = s.split('\n')
    for i, line in enumerate(lines, 1):
        # ignore lines that are imports/comments
        st = line.strip()
        if st.startswith('//') or st.startswith('*') or st.startswith('import ') or st.startswith('export '):
            continue
        # find JSX-ish text in this line
        for m in JSX_TEXT_RE.finditer(line):
            txt = m.group(1).strip()
            if not txt:
                continue
            if not re.search(r'[A-Za-z]', txt):
                continue
            # ignore pure URLs/emails/code
            if re.fullmatch(r'[\w./:#@%\-{}$/ ]*', txt) and '{' in txt:
                continue
            # ignore things that are clearly identifiers/paths
            if txt.startswith('http') or '@' in txt and ' ' not in txt:
                continue
            results.append((path, i, txt))

# dedupe by (path,line)
seen=set(); out=[]
for r in results:
    k=(r[0],r[1])
    if k in seen: continue
    seen.add(k); out.append(r)

for p,i,t in out:
    print(f"{p}:{i}: {t}")
print(f"\nTOTAL: {len(out)}", file=sys.stderr)
