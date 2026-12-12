"""AI Unfiltered thumbnail 1280x720: python3 thumb.py spec.json out.png
spec: {"day":2,"l1":"AI FORGOT","l2":"YOUR RULES","sub":"Why, and the fix","card_title":"...","card":[lines], "strike":[idx], "hl":[idx]}"""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
HERE=os.path.dirname(os.path.abspath(__file__))
def F(s,b=True): return ImageFont.truetype(os.path.join(HERE,"fonts","SourceSans3-Semibold.ttf" if b else "SourceSans3-Regular.ttf"),s)
NAVY=(11,18,32); AMB=(255,196,61); W=(255,255,255); PAPER=(246,244,238); INK=(30,34,44); RED=(240,98,98); PINK=(255,205,205); GRN=(200,240,215)
sp=json.load(open(sys.argv[1])); im=Image.new("RGB",(1280,720),NAVY); d=ImageDraw.Draw(im)
def fit(t,size,maxw):
    while d.textlength(t,font=F(size))>maxw: size-=4
    return F(size)
f1=fit(sp["l1"],120,580); f2=fit(sp["l2"],120,580)
d.text((60,130),sp["l1"],font=f1,fill=W); d.text((60,130+f1.size+10),sp["l2"],font=f2,fill=AMB)
y=130+f1.size+f2.size+50
fs=min((fit(l,68,580) for l in sp["sub"].split("\n")),key=lambda f:f.size)
for i,l in enumerate(sp["sub"].split("\n")): d.text((60,y+i*(fs.size+8)),l,font=fs,fill=W)
b=f"AI UNFILTERED · DAY {sp['day']}"; bw=d.textlength(b,font=F(44))
d.rounded_rectangle([60,600,60+bw+60,670],35,fill=AMB); d.text((90,606),b,font=F(44),fill=NAVY)
x0,y0,x1=700,130,1220; fc=F(40); lines=[]
for i,l in enumerate(sp["card"]):
    cur=""
    for w in l.split():
        t=(cur+" "+w).strip()
        if d.textlength(t,font=fc)<=x1-x0-60: cur=t
        else: lines.append((i,cur)); cur=w
    lines.append((i,cur))
y1=y0+80+len(lines)*55+20
d.rounded_rectangle([x0,y0,x1,y1],28,fill=PAPER); d.text((x0+30,y0+22),sp["card_title"],font=F(34),fill=(90,98,120))
y=y0+80
for i,l in lines:
    if i in sp.get("strike",[]) or i in sp.get("hl",[]):
        d.rectangle([x0+22,y-2,x0+38+d.textlength(l,font=fc),y+50],fill=PINK if i in sp.get("strike",[]) else GRN)
    d.text((x0+30,y),l,font=fc,fill=INK)
    if i in sp.get("strike",[]): d.line([x0+30,y+28,x0+30+d.textlength(l,font=fc),y+28],fill=RED,width=5)
    y+=55
im.save(sys.argv[2])
