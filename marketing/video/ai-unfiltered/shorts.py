#!/usr/bin/env python3
"""AI Unfiltered copy of ..\\free\\datacard.py (adds list "bullet"; fonts/models next to this file).
Free "data-card" Short renderer: animated number cards + free Kokoro voice + captions.
No paid APIs. Usage: python3 datacard.py spec.json out.mp4

spec = {
  "lang": "en" | "hi", "voice": "af_heart", "speed": 1.05,
  "badge": "Ep 3 · Haemoglobin", "series": "1 Test, 15 Seconds",
  "scenes": [
    {"type": "stat",  "say": "...", "value": 57, "suffix": "%", "label": "of Indian women\nare anaemic", "source": "NFHS-5, 2019–21"},
    {"type": "range", "say": "...", "title": "Haemoglobin", "low_label": "Low", "ok_label": "Normal range",
       "note": "Your report prints the normal\nrange next to your number"},
    {"type": "text",  "say": "...", "big": "...", "small": "..."},
    {"type": "cta",   "say": "...", "big": "Read yours in\nplain language", "url": "readmyreport.com"}
  ]
}
"""
import json, os, subprocess, sys, tempfile, math
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1080, 1920, 30
FONT_DIR = os.environ.get("RMR_FONTS", os.path.join(HERE, "fonts"))

def font(size, lang, bold=True):
    if lang == "hi":
        p = os.path.join(FONT_DIR, "NotoSansDevanagari_700Bold.ttf")
    else:
        p = os.path.join(FONT_DIR, "SourceSans3-Semibold.ttf" if bold else "SourceSans3-Regular.ttf")
    return ImageFont.truetype(p, size, layout_engine=ImageFont.Layout.RAQM)

NAVY, NAVY2 = (12, 27, 51), (20, 52, 92)
WHITE, MUTED, ACCENT, GREEN, RED = (255, 255, 255), (170, 190, 215), (255, 196, 61), (72, 199, 142), (240, 98, 98)

def ease(x):
    x = max(0.0, min(1.0, x)); return 1 - (1 - x) ** 3

def bg(t):
    # slow moving diagonal gradient so the frame is never static
    y = np.linspace(0, 1, H)[:, None]; x = np.linspace(0, 1, W)[None, :]
    s = 0.5 + 0.5 * np.sin(2 * math.pi * (x * 0.6 + y * 0.9) + t * 0.6)
    a = np.array(NAVY)[None, None, :]; b = np.array(NAVY2)[None, None, :]
    img = (a + (b - a) * s[..., None] * 0.8).astype(np.uint8)
    return Image.fromarray(img)

def ctext(d, y, txt, f, fill, spacing=12):
    for i, line in enumerate(txt.split("\n")):
        w = d.textlength(line, font=f)
        d.text(((W - w) / 2, y + i * (f.size + spacing)), line, font=f, fill=fill)

def fit(d, txt, lang, size, maxw=W - 220, bold=True):
    f = font(size, lang, bold)
    while size > 40 and max(d.textlength(l, font=f) for l in txt.split("\n")) > maxw:
        size -= 4; f = font(size, lang, bold)
    return f

def wrap(d, txt, f, maxw):
    words, lines, cur = txt.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return "\n".join(lines)

BROLL_DIR = os.environ.get("RMR_BROLL", os.path.join(HERE, "broll"))
_broll_cache = {}

def broll_frames(name, start, dur, tmp):
    key = (name, start)
    if key in _broll_cache: return _broll_cache[key]
    d = os.path.join(tmp, f"b_{name}_{start}"); os.makedirs(d, exist_ok=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(start), "-t", f"{dur + 1:.2f}",
                    "-i", os.path.join(BROLL_DIR, name + ".mp4"),
                    "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}",
                    os.path.join(d, "%05d.jpg")], check=True)
    files = sorted(os.listdir(d)); _broll_cache[key] = [os.path.join(d, f) for f in files]
    return _broll_cache[key]

def broll_bg(sc, lt, tmp, dur):
    fr = broll_frames(sc["broll"], sc.get("broll_start", 0), dur, tmp)
    im = Image.open(fr[min(len(fr) - 1, max(0, int(lt * FPS)))]).convert("RGB")
    # darken + navy tint so white text stays readable, stronger at top/bottom
    arr = np.asarray(im).astype(np.float32)
    y = np.linspace(0, 1, H)[:, None, None]
    shade = 0.45 + 0.35 * (np.abs(y - 0.5) * 2) ** 1.5
    tint = np.array(NAVY, dtype=np.float32)[None, None, :]
    arr = arr * (1 - shade) + tint * shade
    return Image.fromarray(arr.clip(0, 255).astype(np.uint8))

def panel(img, box, alpha=175):
    ov = Image.new("L", img.size, 0)
    ImageDraw.Draw(ov).rounded_rectangle(box, 40, fill=alpha)
    img.paste(Image.new("RGB", img.size, (8, 18, 36)), (0, 0), ov)

def draw_scene(img, sc, lt, dur, lang):
    d = ImageDraw.Draw(img)
    p = ease(lt / 0.6)               # entry
    yoff = int((1 - p) * 80)
    if sc.get("broll"):
        if sc["type"] == "stat": panel(img, [140, 500 + yoff, W - 140, 1200 + yoff])
        elif sc["type"] in ("range", "bands", "list"): panel(img, [60, 380 + yoff, W - 60, 1300 + yoff])
        else: panel(img, [100, 520 + yoff, W - 100, 1140 + yoff])
        d = ImageDraw.Draw(img)
    if sc["type"] == "stat":
        v = sc["value"] * ease(lt / 1.2)
        num = sc.get("prefix", "") + (f"{v:.0f}{sc.get('suffix','')}" if float(sc["value"]).is_integer() else f"{v:.1f}{sc.get('suffix','')}")
        ctext(d, 520 + yoff, num, font(300, "en"), ACCENT)
        ctext(d, 900 + yoff, sc["label"], font(78, lang), WHITE)
        if sc.get("source"): ctext(d, 1130 + yoff, "Source: " + sc["source"] if lang == "en" else "स्रोत: " + sc["source"], font(40, lang, False), MUTED)
    elif sc["type"] == "range":
        ctext(d, 460 + yoff, sc["title"], fit(d, sc["title"], lang, 96), WHITE)
        x0, x1, y = 140, W - 140, 820
        split = x0 + (x1 - x0) * 0.33
        d.rounded_rectangle([x0, y, split, y + 70], 35, fill=RED)
        d.rounded_rectangle([split - 35, y, x1, y + 70], 35, fill=GREEN)
        d.rectangle([split - 35, y, split, y + 70], fill=RED)
        fl = font(44, lang)
        d.text((x0 + 10, y + 95), sc["low_label"], font=fl, fill=RED)
        tw = d.textlength(sc["ok_label"], font=fl); d.text(((split + x1) / 2 - tw / 2, y + 95), sc["ok_label"], font=fl, fill=GREEN)
        mx = x0 + (x1 - x0) * (0.15 + 0.55 * ease((lt - 0.4) / 2.0))  # marker slides into the green zone
        d.polygon([(mx - 28, y - 60), (mx + 28, y - 60), (mx, y - 8)], fill=ACCENT)
        ctext(d, y - 150, "▼" if False else "", fl, ACCENT)
        if sc.get("note"): ctext(d, 1120 + yoff, sc["note"], font(56, lang, False), MUTED)
    elif sc["type"] == "bands":
        ctext(d, 430 + yoff, sc["title"], fit(d, sc["title"], lang, 84), WHITE)
        bands = sc["bands"]; n = len(bands)
        x0, x1, y, h = 110, W - 110, 760, 76
        bw = (x1 - x0) / n
        cols = {"green": GREEN, "amber": ACCENT, "red": RED}
        for i, b in enumerate(bands):
            bx0, bx1 = x0 + i * bw + (4 if i else 0), x0 + (i + 1) * bw - (4 if i < n - 1 else 0)
            d.rounded_rectangle([bx0, y, bx1, y + h], 18, fill=cols[b["color"]])
            fl = font(38, lang); fr = font(42, "en")
            yy = y + h + 22
            for txt, f, colr in ((b["range"], fr, WHITE), (b["label"], fl, cols[b["color"]])):
                for line in txt.split("\n"):
                    tw = d.textlength(line, font=f); d.text(((bx0 + bx1) / 2 - tw / 2, yy), line, font=f, fill=colr)
                    yy += f.size + 8
                yy += 10
        mi = sc.get("marker")
        if mi is not None:
            tx = x0 + bw * (mi + 0.5)
            mx = x0 + 20 + (tx - x0 - 20) * ease((lt - 0.4) / 1.6)
            d.polygon([(mx - 28, y - 62), (mx + 28, y - 62), (mx, y - 10)], fill=WHITE)
        if sc.get("note"): ctext(d, 1160 + yoff, sc["note"], font(50, lang, False), MUTED)
    elif sc["type"] == "list":
        ctext(d, 450 + yoff, sc["title"], font(72, lang), ACCENT)
        f = font(50, lang); y = 600 + yoff
        for i, item in enumerate(sc["items"]):
            if lt < 0.5 + i * sc.get("step", 1.6): break
            lines = wrap(d, item, f, W - 300).split("\n")
            d.text((150, y), sc.get("bullet", "?"), font=font(56, "en"), fill=ACCENT)
            for j, l in enumerate(lines):
                d.text((210, y + j * (f.size + 10)), l, font=f, fill=WHITE)
            y += len(lines) * (f.size + 10) + 34
    elif sc["type"] == "text":
        ctext(d, 620 + yoff, sc["big"], fit(d, sc["big"], lang, 96), WHITE)
        if sc.get("small"): ctext(d, 1000 + yoff, sc["small"], font(54, lang, False), MUTED)
    elif sc["type"] == "cta":
        ctext(d, 600 + yoff, sc["big"], fit(d, sc["big"], lang, 96), WHITE)
        f = font(70, "en"); w = d.textlength(sc["url"], font=f)
        bx = (W - w) / 2 - 50
        d.rounded_rectangle([bx, 960 + yoff, bx + w + 100, 960 + yoff + 120], 60, fill=ACCENT)
        d.text(((W - w) / 2, 975 + yoff), sc["url"], font=f, fill=NAVY)

def chrome(img, spec, t, total):
    d = ImageDraw.Draw(img); lang = spec["lang"]
    fb = font(46, lang)
    w = d.textlength(spec["badge"], font=fb)
    d.rounded_rectangle([60, 150, 60 + w + 60, 230], 40, fill=(255, 255, 255, 40), outline=ACCENT, width=3)
    d.text((90, 160), spec["badge"], font=fb, fill=ACCENT)
    fs = font(36, "en", False); d.text((60, 250), spec.get("series", ""), font=fs, fill=MUTED)
    d.rectangle([0, H - 12, int(W * min(1, t / total)), H], fill=ACCENT)   # progress bar

def caption(img, txt, lang):
    d = ImageDraw.Draw(img); f = font(58 if lang == "en" else 54, lang)
    txt = wrap(d, txt, f, W - 160)
    lines = txt.split("\n"); lh = f.size + 18
    y0 = 1460
    pad = 28
    wmax = max(d.textlength(l, font=f) for l in lines)
    d.rounded_rectangle([(W - wmax) / 2 - pad, y0 - pad, (W + wmax) / 2 + pad, y0 + lh * len(lines) + pad - 10], 26, fill=(0, 0, 0))
    for i, l in enumerate(lines):
        w = d.textlength(l, font=f); d.text(((W - w) / 2, y0 + i * lh), l, font=f, fill=WHITE)

def tts(spec, tmp):
    from kokoro_onnx import Kokoro
    M = os.environ.get("VIDEO_MODELS", os.path.join(HERE, "models"))
    k = Kokoro(os.path.join(M, "kokoro-v1.0.onnx"), os.path.join(M, "voices-v1.0.bin"))
    lang = "en-us" if spec["lang"] == "en" else "hi"
    clips, sr = [], 24000
    for sc in spec["scenes"]:
        a, sr = k.create(sc["say"], voice=spec.get("voice", "af_heart"), speed=spec.get("speed", 1.05), lang=lang)
        # trim leading/trailing near-silence
        nz = np.where(np.abs(a) > 0.01)[0]
        a = a[max(0, nz[0] - 1200): nz[-1] + 2400] if len(nz) else a
        clips.append(a)
    return clips, sr

def main(spec_path, out):
    spec = json.load(open(spec_path, encoding="utf-8"))
    tmp = tempfile.mkdtemp()
    clips, sr = tts(spec, tmp)
    lead, gap, tail = 0.3, 0.3, 1.0
    starts, t = [], lead
    for a in clips:
        starts.append(t); t += len(a) / sr + gap
    total = t - gap + tail
    audio = np.zeros(int(total * sr) + sr)
    for s, a in zip(starts, clips):
        i = int(s * sr); audio[i:i + len(a)] += a
    audio = audio[: int(total * sr)]
    # loudness-ish normalise (peak) — final LUFS pass is done by ffmpeg loudnorm
    audio = audio / max(1e-6, np.abs(audio).max()) * 0.9
    wav = os.path.join(tmp, "vo.wav"); sf.write(wav, audio, sr)

    n = int(total * FPS)
    ends = starts[1:] + [total]
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out],
                          stdin=subprocess.PIPE)
    for i in range(n):
        tt = i / FPS
        si = max(j for j in range(len(starts)) if tt >= starts[j] - lead) if tt >= 0 else 0
        sc = spec["scenes"][si]
        lt = tt - (starts[si] - (lead if si == 0 else gap / 2))
        sdur = ends[si] - starts[si] + lead + gap
        img = broll_bg(sc, lt, tmp, sdur) if sc.get("broll") else bg(tt)
        draw_scene(img, sc, lt, ends[si] - starts[si], spec["lang"])
        chrome(img, spec, tt, total)
        if starts[si] <= tt <= starts[si] + len(clips[si]) / sr + 0.2:
            caption(img, sc.get("caption", sc["say"]), spec["lang"])
        ff.stdin.write(img.convert("RGB").tobytes())
    ff.stdin.close()
    if ff.wait() != 0: raise SystemExit("ffmpeg failed")
    print(f"{out}  {total:.1f}s")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
