import json, sys, os
import shorts as S
from PIL import Image
out=[]
for fn in sys.argv[2:]:
    sp=json.load(open(fn))
    for sc in sp["scenes"]:
        img=S.bg(1.0); S.draw_scene(img, sc, 8.0, 9.0, "en"); S.chrome(img, sp, 5, 10); S.caption(img, sc.get("caption", sc["say"]), "en")
        out.append(img.convert("RGB").resize((270,480)))
cols=10; rows=(len(out)+cols-1)//cols
sheet=Image.new("RGB",(270*cols,480*rows))
for i,t in enumerate(out): sheet.paste(t,((i%cols)*270,(i//cols)*480))
sheet.save(sys.argv[1]); print(len(out))
