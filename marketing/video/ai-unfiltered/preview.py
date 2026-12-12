"""Layout check without TTS: python3 preview.py ep.json sheet.jpg  (each scene drawn fully revealed)."""
import json, sys, os
os.environ.setdefault("VIDEO_FONTS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts"))
import longform as L
from PIL import Image, ImageDraw
ep = json.load(open(sys.argv[1])); base = L.base(); thumbs = []
for sc in ep["scenes"]:
    words = len(sc["say"].split()); sdur = words / 2.6 + sc.get("countdown", 0) + 1.2
    lt = sdur - 0.05 if sc["type"] not in ("quiz", "mcq") else sdur - 1.0
    img = base.copy(); L.draw(img, ep, sc, lt, sdur); d = ImageDraw.Draw(img); L.chrome(d, ep, 10, 20)
    cap = L.caption_chunks(sc.get("caption", sc["say"]), sdur)[0][2]; L.caption(d, cap)
    thumbs.append(img.resize((640, 360)))
cols = 3; rows = (len(thumbs) + cols - 1) // cols
sheet = Image.new("RGB", (640 * cols, 360 * rows), (0, 0, 0))
for i, t in enumerate(thumbs): sheet.paste(t, ((i % cols) * 640, (i // cols) * 360))
sheet.save(sys.argv[2], quality=85); print(len(thumbs), "scenes")
