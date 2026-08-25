import os, re, sys, json

ROOT = 'src'
SKIP = {'node_modules', '.next', 'public'}

call_re = re.compile(r'\b(?:t|makeServerT|tStatic)\(\s*(["\'])((?:\\.|(?!\1).)*?)\1')
# also catch t(`...`) template-literal constant keys (no interpolation)
tpl_re = re.compile(r'\b(?:t|makeServerT|tStatic)\(\s*(`)((?:\\.|(?!`}).)*?)`')

keys = {}
for dp, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in SKIP]
    for f in files:
        if not f.endswith(('.tsx', '.ts')):
            continue
        p = os.path.join(dp, f)
        s = open(p, encoding='utf-8').read()
        for m in call_re.finditer(s):
            k = m.group(2)
            keys.setdefault(k, []).append(p)
        for m in tpl_re.finditer(s):
            k = m.group(2)
            if '{' not in k:
                keys.setdefault(k, []).append(p)

# Load existing phrases.ts keys
phrases = {}
pt = os.path.join(ROOT, 'lib/i18n/phrases.ts')
ps = open(pt, encoding='utf-8').read()
# entries like   'Key': 'val' or "Key": "val"
for m in re.finditer(r"""^\s*['"]([^'"]+)['"]\s*:\s*['"](?:\\.|[^'"])*['"],?""", ps, re.M):
    phrases[m.group(1)] = True

missing = {k: v for k, v in keys.items() if k not in phrases}
# Heuristic: keys that look like dictionary dotted keys (nav.features) are fine to skip
def is_dict_key(k):
    return bool(re.fullmatch(r'[a-z][a-z0-9]*(\.[a-z0-9]+)+', k))
dict_like = {k: v for k, v in missing.items() if is_dict_key(k)}
real_missing = {k: v for k, v in missing.items() if not is_dict_key(k)}

print("TOTAL literal t() keys:", len(keys), file=sys.stderr)
print("Already in phrases.ts:", sum(1 for k in keys if k in phrases), file=sys.stderr)
print("Missing (dict-like, skip):", len(dict_like), file=sys.stderr)
print("MISSING REAL:", len(real_missing), file=sys.stderr)

json.dump({'real_missing': real_missing, 'dict_like': dict_like, 'all_keys': list(keys.keys())},
          open('/tmp/tkeys.json', 'w'), ensure_ascii=False)
# print missing list for review
for k in sorted(real_missing):
    print(k)
