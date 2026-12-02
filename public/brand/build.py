import math, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F='/tmp/f/'
sg=instancer.instantiateVariableFont(TTFont(F+'SpaceGrotesk%5Bwght%5D.ttf'),{'wght':700}); sg.save('/tmp/f/sg700.ttf')
def shape(path,text,size,rtl=False,feat=None):
    blob=hb.Blob.from_file_path(path); face=hb.Face(blob); font=hb.Font(face)
    buf=hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); 
    hb.shape(font,buf,feat or {})
    tt=TTFont(path); gs=tt.getGlyphSet(); order=tt.getGlyphOrder(); upm=tt['head'].unitsPerEm
    s=size/upm; x=0; segs=[]
    for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
        segs.append((order[info.codepoint],x+pos.x_offset,pos.y_offset)); x+=pos.x_advance
    return tt,gs,segs,s,x*s
def outline(path,text,size,ox,oy,color_split=None):
    """returns list of (d,glyph_index_cluster) ; baseline at oy, left at ox"""
    tt,gs,segs,s,w=shape(path,text,size)
    out=[]
    for (g,gx,gy),info in zip(segs,range(len(segs))):
        pen=SVGPathPen(gs,ntos=lambda v:('%.2f'%v).rstrip('0').rstrip('.'))
        tp=TransformPen(pen,(s,0,0,-s,ox+gx*s,oy-gy*s)); gs[g].draw(tp); out.append(pen.getCommands())
    return out,w,tt
B_DARK='#2997ff'; B_LIGHT='#0a84ff'
def mark(ring,blue):
    a1,a2=math.radians(6),math.radians(-90); r=62
    p=lambda a:(100+r*math.cos(a),100+r*math.sin(a))
    (x1,y1),(x2,y2)=p(a1),p(a2)
    return (f'<path d="M{x1:.2f} {y1:.2f}A{r} {r} 0 1 1 {x2:.2f} {y2:.2f}" fill="none" stroke="{ring}" stroke-width="20" stroke-linecap="round"/>'
            f'<path d="M98 102L160 40M132 40H160V68" fill="none" stroke="{blue}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>')
MARK_BOX=(24,22,156,156) # x,y,w,h of mark bbox approx (ring 26..174, arrow to 178)
def svg(w,h,body,bg=None):
    r=f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" width="{w:g}" height="{h:g}">{r}{body}</svg>'
def mark_only(ring,blue,bg=None):
    return svg(156,156,f'<g transform="translate(-22,-22)">{mark(ring,blue)}</g>',bg)
def lockup(lang,fg,blue,bg=None):
    pad=30; mk=f'<g transform="translate({pad-22},{pad-22})">{mark(fg,blue)}</g>'
    cy=pad+78; gap=44; x0=pad+156+gap
    if lang=='en':
        size=128; tt=TTFont('/tmp/f/sg700.ttf'); cap=tt['OS/2'].sCapHeight/tt['head'].unitsPerEm*size
        base=cy+cap/2
        ds,w,_=outline('/tmp/f/sg700.ttf','MarketOS',size,x0,base)
        # split: first 6 glyphs fg, last 2 blue (no ligatures in this font for these)
        body=mk+f'<path d="{"".join(ds[:6])}" fill="{fg}"/><path d="{"".join(ds[6:])}" fill="{blue}"/>'
        W=x0+w+pad
    else:
        size=150; ds,w,tt=outline(F+'Tajawal-ExtraBold.ttf','ماركت أوس',size,x0,0)
        # vertical centre via bbox
        from fontTools.pens.boundsPen import BoundsPen
        # recompute bbox with transform: use hb again
        t,gs,segs,s,_=shape(F+'Tajawal-ExtraBold.ttf','ماركت أوس',size)
        ys=[]
        for g,gx,gy in segs:
            bp=BoundsPen(gs); gs[g].draw(bp)
            if bp.bounds: ys+= [bp.bounds[1]*s,bp.bounds[3]*s]
        mid=(min(ys)+max(ys))/2; base=cy+mid
        ds,w,_=outline(F+'Tajawal-ExtraBold.ttf','ماركت أوس',size,x0,base)
        # cluster split: shape order is visual (left->right); "اوس" word is leftmost? RTL: first logical word on right. Last word أوس is leftmost.
        # find split by x: word gap = glyph with space; use segs order: glyph names
        names=[g for g,_,_ in segs]
        sp=[i for i,n in enumerate(names) if 'space' in n.lower()]
        k=sp[0] if sp else 3
        body=mk+f'<path d="{"".join(ds[k+1:])}" fill="{fg}"/><path d="{"".join(ds[:k+1])}" fill="{blue}"/>'
        W=x0+w+pad
    return svg(W,156+2*pad,body,bg)
def appicon(size=1024,variant='dark'):
    bg='#0e0e10' if variant=='dark' else B_DARK
    ring='#f5f5f7' if variant=='dark' else '#ffffff'; blue=B_DARK if variant=='dark' else '#0e0e10'
    if variant!='dark': blue='#0e0e10'
    sc=size*0.62/156; tx=(size-156*sc)/2-(22*sc); ty=(size-156*sc)/2-(22*sc)
    body=f'<g transform="translate({tx:.2f},{ty:.2f}) scale({sc:.4f})">{mark(ring,blue)}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}"><rect width="{size}" height="{size}" rx="{size*0.2237:.1f}" fill="{bg}"/>{body}</svg>'
def favicon():
    # simplified heavier mark on dark rounded square, for 16-48px
    ring='#f5f5f7'; r=60
    a1,a2=math.radians(-14),math.radians(-76); p=lambda a:(50+r*0.33*math.cos(a)*1,50)
    return None
def write(n,s): open(n,'w').write(s)
write('marketos-mark-dark.svg',mark_only('#f5f5f7',B_DARK))
write('marketos-mark-light.svg',mark_only('#18181b',B_LIGHT))
write('marketos-lockup-en-dark.svg',lockup('en','#f5f5f7',B_DARK))
write('marketos-lockup-en-light.svg',lockup('en','#18181b',B_LIGHT))
write('marketos-lockup-ar-dark.svg',lockup('ar','#f5f5f7',B_DARK))
write('marketos-lockup-ar-light.svg',lockup('ar','#18181b',B_LIGHT))
write('marketos-app-icon.svg',appicon(1024,'dark'))
write('marketos-app-icon-blue.svg',appicon(1024,'blue'))
# favicon: mark scaled bigger (0.74) on dark rounded square
def fav():
    size=64; sc=size*0.74/156; tx=(size-156*sc)/2-22*sc; ty=(size-156*sc)/2-22*sc
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#0e0e10"/><g transform="translate({tx:.2f},{ty:.2f}) scale({sc:.4f})">{mark("#f5f5f7",B_DARK)}</g></svg>'
write('favicon.svg',fav())
