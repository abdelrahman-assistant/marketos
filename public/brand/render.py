import subprocess,re,os,sys
def render(svgf,out,w,h,bg='00000000'):
    s=open(svgf).read()
    s=re.sub(r'width="[\d.]+" height="[\d.]+"',f'width="{w}" height="{h}"',s,1)
    open('/tmp/r.html','w').write(f'<html><body style="margin:0;background:transparent">{s}</body></html>')
    subprocess.run(['google-chrome','--headless','--no-sandbox','--disable-gpu','--hide-scrollbars',f'--default-background-color={bg}',f'--window-size={w},{h}',f'--screenshot={out}','file:///tmp/r.html'],capture_output=True)
def dims(f):
    m=re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"',open(f).read()); return float(m[1]),float(m[2])
jobs=[]
for n in ['marketos-mark-dark','marketos-mark-light']:
    for s in (512,1024): jobs.append((n+'.svg',f'png/{n}-{s}.png',s,s))
for n in ['en-dark','en-light','ar-dark','ar-light']:
    f=f'marketos-lockup-{n}.svg'; W,H=dims(f)
    for w in (600,1200,2400): jobs.append((f,f'png/marketos-lockup-{n}-{w}w.png',w,round(w*H/W)))
for s in (1024,512,180): jobs.append(('marketos-app-icon.svg',f'png/marketos-app-icon-{s}.png',s,s))
for s in (1024,): jobs.append(('marketos-app-icon-blue.svg',f'png/marketos-app-icon-blue-{s}.png',s,s))
for s in (512,192,180,64,48,32,16): jobs.append(('favicon.svg',f'png/favicon-{s}.png',s,s))
for j in jobs: render(*j)
