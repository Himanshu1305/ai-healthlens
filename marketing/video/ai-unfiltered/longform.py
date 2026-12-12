#!/usr/bin/env python3
"""AI Unfiltered long-form renderer (16:9, 1920x1080): free Kokoro voice + animated cards + captions.
Usage: python3 longform.py episode.json out.mp4"""
import json, os, sys, subprocess, tempfile, math
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1920, 1080, 30
FONTS = os.environ.get("VIDEO_FONTS", os.path.join(HERE, "fonts"))
MODELS = os.environ.get("VIDEO_MODELS", os.path.join(HERE, "models"))

BG, PANEL, PAPER, INK = (11, 18, 32), (22, 33, 56), (246, 244, 238), (30, 34, 44)
WHITE, MUTED, ACCENT, GREEN, RED, YELLOW = (255, 255, 255), (160, 176, 200), (255, 196, 61), (72, 199, 142), (240, 98, 98), (255, 232, 120)
_fc = {}
def F(size, bold=True, mono=False):
    key = (size, bold, mono)
    if key not in _fc:
        name = "DejaVuSansMono.ttf" if mono else ("SourceSans3-Semibold.ttf" if bold else "SourceSans3-Regular.ttf")
        path = os.path.join(FONTS, name) if not mono else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
        _fc[key] = ImageFont.truetype(path, size)
    return _fc[key]

def ease(x): x = max(0.0, min(1.0, x)); return 1 - (1 - x) ** 3

def text_c(d, y, txt, f, fill, x0=0, x1=W, sp=10):
    for i, line in enumerate(txt.split("\n")):
        w = d.textlength(line, font=f); d.text(((x0 + x1 - w) / 2, y + i * (f.size + sp)), line, font=f, fill=fill)

def wrap(d, txt, f, maxw):
    out = []
    for para in txt.split("\n"):
        cur = ""
        for w in para.split(" "):
            t = (cur + " " + w).strip() if cur else w
            if d.textlength(t, font=f) <= maxw: cur = t
            else: out.append(cur); cur = w
        out.append(cur)
    return out

def fit(d, txt, size, maxw, bold=True):
    while size > 30 and max(d.textlength(l, font=F(size, bold)) for l in txt.split("\n")) > maxw: size -= 4
    return F(size, bold)

def base():
    img = Image.new("RGB", (W, H), BG)
    arr = np.asarray(img).astype(np.float32)
    y = np.linspace(-1, 1, H)[:, None]; x = np.linspace(-1, 1, W)[None, :]
    glow = np.clip(1 - (x ** 2 * 0.6 + (y + 0.4) ** 2), 0, 1)[..., None]
    arr = arr + glow * np.array([14, 26, 48])[None, None, :]
    return Image.fromarray(arr.clip(0, 255).astype(np.uint8))
BASE = None

def chrome(d, ep, t, total):
    d.text((60, 36), "AI UNFILTERED", font=F(34), fill=ACCENT)
    d.text((60 + d.textlength("AI UNFILTERED", font=F(34)) + 20, 42), ep["episode"] + " · " + ep["series"].split("·")[-1].strip(), font=F(26, False), fill=MUTED)
    d.rectangle([0, H - 8, int(W * min(1, t / total)), H], fill=ACCENT)

def caption(d, txt):
    f = F(40)
    lines = wrap(d, txt, f, W - 360)
    if len(lines) > 2:  # show the part being spoken: two lines max
        lines = lines[:2]
    lh = f.size + 12; y0 = H - 60 - lh * len(lines)
    wmax = max(d.textlength(l, font=f) for l in lines)
    d.rounded_rectangle([(W - wmax) / 2 - 26, y0 - 18, (W + wmax) / 2 + 26, y0 + lh * len(lines) + 6], 18, fill=(0, 0, 0))
    for i, l in enumerate(lines):
        d.text(((W - d.textlength(l, font=f)) / 2, y0 + i * lh), l, font=f, fill=WHITE)

def caption_chunks(say, dur):
    """Split narration into ~2-line chunks timed by word count."""
    words = say.split(); chunks = []; cur = []
    dummy = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    for w in words:
        cur.append(w)
        if len(wrap(dummy, " ".join(cur), F(40), W - 360)) > 2:
            cur.pop(); chunks.append(" ".join(cur)); cur = [w]
    if cur: chunks.append(" ".join(cur))
    total = sum(len(c.split()) for c in chunks); out = []; t = 0
    for c in chunks:
        d = dur * len(c.split()) / total; out.append((t, t + d, c)); t += d
    return out

def card(d, box, title, lines, f, fill=PAPER, ink=INK, hl=None, hl_col=YELLOW, title_col=None, strike=None):
    x0, y0, x1, y1 = box
    d.rounded_rectangle(box, 22, fill=fill)
    d.text((x0 + 30, y0 + 22), title, font=F(30), fill=title_col or (90, 98, 120))
    y = y0 + 78
    for i, line in enumerate(lines):
        for j, wl in enumerate(wrap(d, line, f, x1 - x0 - 60)):
            if hl is not None and i in (hl if isinstance(hl, (list, tuple)) else [hl]):
                d.rectangle([x0 + 22, y - 4, x0 + 38 + d.textlength(wl, font=f), y + f.size + 6], fill=hl_col)
            d.text((x0 + 30, y), wl, font=f, fill=ink)
            if strike is not None and i in (strike if isinstance(strike, (list, tuple)) else [strike]):
                d.line([x0 + 30, y + f.size * 0.55, x0 + 30 + d.textlength(wl, font=f), y + f.size * 0.55], fill=RED, width=4)
            y += f.size + 10
        y += 6

def draw(img, ep, sc, lt, sdur):
    d = ImageDraw.Draw(img); p = ease(lt / 0.5); dy = int((1 - p) * 40)
    t = sc["type"]
    if t in ("quiz", "reveal"):
        q = sc if t == "quiz" else ep["scenes"][sc["ref"]]
        fn = F(30, False)
        two = "right" not in q
        nb = (60, 140 + dy, 640, 870 + dy)
        card(d, nb, q.get("notes_title", "Meeting notes"), q["notes"], fn, hl=sc.get("highlight_note"), hl_col=YELLOW)
        aidx = None
        if t == "reveal" and sc.get("highlight_email") is not None:
            hs = sc["highlight_email"]; hs = hs if isinstance(hs, list) else [hs]
            aidx = [q["left"].index(h) for h in hs]
        lb = (680, 140 + dy, 1860 if two else 1270, 870 + dy)
        card(d, lb, q["left_title"], q["left"], F(34, False) if two else fn, hl=aidx, hl_col=(255, 205, 205), strike=aidx if (aidx and lt > 2.5) else None)
        if not two:
            card(d, (1310, 140 + dy, 1860, 870 + dy), q["right_title"], q["right"], fn, hl=sc.get("highlight_right") if t == "reveal" else None, hl_col=(200, 240, 215))
        d.text((62, 98), q.get("disclaimer", "Example text written for this lesson."), font=F(24, False), fill=MUTED)
        bar = (680, 82, 1860, 130)
        if t == "quiz":
            d.rounded_rectangle(bar, 14, fill=PANEL)
            text_c(d, bar[1] + 6, q["question"], F(32), ACCENT, bar[0], bar[2])
            if lt > sdur - sc.get("countdown", 0) - 0.2:
                n = max(1, math.ceil(sdur - lt - 0.2))
                cx, cy = 1810, 106
                d.ellipse([cx - 40, cy - 40, cx + 40, cy + 40], fill=ACCENT)
                text_c(d, cy - 30, str(n), F(50), BG, cx - 40, cx + 40)
        elif lt > 1.0:
            d.rounded_rectangle(bar, 14, fill=RED)
            text_c(d, bar[1] + 6, sc["verdict"], F(32), WHITE, bar[0], bar[2])
    elif t == "predict":
        text_c(d, 140 + dy, sc["title"], F(60), ACCENT)
        fm = F(54, mono=True)
        pw = d.textlength(sc["prompt"], font=fm)
        d.rounded_rectangle([(W - pw) / 2 - 40, 250, (W + pw) / 2 + 40, 350], 20, fill=PANEL)
        d.text(((W - pw) / 2, 268), sc["prompt"], font=fm, fill=WHITE)
        y = 420; maxw = 900
        for i, (word, pct) in enumerate(sc["options"]):
            g = ease((lt - 1.0 - i * 0.6) / 1.2)
            if g <= 0: break
            d.text((360, y + 8), word, font=F(48), fill=WHITE)
            bw = max(6, int(maxw * pct / 100 * g))
            d.rounded_rectangle([600, y + 10, 600 + bw, y + 60], 12, fill=GREEN if i == 0 else MUTED)
            d.text((620 + bw, y + 10), f"{pct:g}%", font=F(44, False), fill=WHITE)
            y += 100
        if sc.get("note"): text_c(d, 760, sc["note"], F(30, False), MUTED)
    elif t == "twocol":
        CM = {"green": GREEN, "amber": ACCENT, "red": RED}
        for c, (title, items, col) in enumerate(((sc["left_title"], sc["left"], CM[sc.get("left_color", "green")]), (sc["right_title"], sc["right"], CM[sc.get("right_color", "amber")]))):
            x0 = 120 + c * 860; x1 = x0 + 820
            d.rounded_rectangle([x0, 150 + dy, x1, 820 + dy], 26, fill=PANEL)
            d.text((x0 + 40, 180 + dy), title, font=F(52), fill=col)
            y = 290 + dy
            for i, it in enumerate(items):
                if lt < 0.8 + (c * len(sc["left"]) + i) * (sdur * 0.75 / (len(sc["left"]) + len(sc["right"]))): break
                for j, wl in enumerate(wrap(d, "• " + it, F(40, False), 740)):
                    d.text((x0 + 40, y), wl, font=F(40, False), fill=WHITE); y += 50
                y += 24
    elif t == "title":
        text_c(d, 300 + dy, sc["big"], F(96), WHITE, sp=18)
        text_c(d, 560 + dy, sc["small"], F(44, False), ACCENT)
    elif t == "explain":
        f = fit(d, sc["big"], 76, W - 240)
        text_c(d, 170 + dy, sc["big"], f, WHITE, sp=14)
        y = 470
        for i, pt in enumerate(sc["points"]):
            if lt < 1.0 + i * 2.2: break
            d.rounded_rectangle([300, y, W - 300, y + 90], 20, fill=PANEL)
            d.text((340, y + 22), f"{i + 1}", font=F(42), fill=ACCENT)
            d.text((400, y + 24), pt, font=F(40, False), fill=WHITE)
            y += 115
    elif t == "prompt":
        d.text((160, 170 + dy), sc["label"], font=F(48), fill=WHITE)
        tag_col = RED if sc["tag"] == "Vague" else GREEN
        tw = d.textlength(sc["tag"], font=F(34))
        d.rounded_rectangle([W - 200 - tw, 172 + dy, W - 160, 230 + dy], 28, fill=tag_col)
        d.text((W - 180 - tw, 180 + dy), sc["tag"], font=F(34), fill=WHITE)
        box = (160, 270 + dy, W - 160, 820 + dy)
        d.rounded_rectangle(box, 24, fill=PANEL, outline=(60, 80, 120), width=3)
        n = int(len(sc["text"]) * min(1, max(0, (lt - 0.6) / 2.5)))
        txt = sc["text"][:n]
        fm = F(36, mono=True); y = 310 + dy
        for line in txt.split("\n"):
            for wl in wrap(d, line, fm, W - 420):
                d.text((200, y), wl, font=fm, fill=WHITE); y += fm.size + 14
        if n < len(sc["text"]) and int(lt * 2) % 2 == 0:
            d.rectangle([200, y, 222, y + fm.size], fill=ACCENT)
    elif t == "compare":
        cols = [520, 1180, 1840]; x0 = 80
        d.text((x0, 150), "", font=F(10))
        hdr = [""] + sc.get("headers", ["Prompt 1 (vague)", "Prompt 2 (specific)"])
        y = 160
        for c, h in enumerate(hdr):
            if h: d.text(((cols[c - 1] if c else x0) + 30, y), h, font=F(42), fill=RED if c == 1 else GREEN)
        y = 250
        for i, row in enumerate(sc["rows"]):
            if lt < 0.6 + i * 2.6: break
            d.rounded_rectangle([x0, y, W - 80, y + 120], 20, fill=PANEL)
            d.text((x0 + 30, y + 38), row[0], font=F(40), fill=ACCENT)
            for c in (1, 2):
                xs = cols[c - 1] + 30
                for j, wl in enumerate(wrap(d, row[c], F(36, False), 600)[:2]):
                    d.text((xs, y + 22 + j * 44 + (20 if len(wrap(d, row[c], F(36, False), 600)) == 1 else 0)), wl, font=F(36, False), fill=WHITE)
            y += 140
    elif t in ("checklist", "list"):
        text_c(d, 150 + dy, sc["title"], F(64), ACCENT)
        y = 300
        for i, it in enumerate(sc["items"]):
            if lt < 0.8 + i * (sdur * 0.7 / max(1, len(sc["items"]))): break
            d.rounded_rectangle([360, y, W - 360, y + 104], 22, fill=PANEL)
            mark = "✓" if t == "checklist" else str(i + 1)
            fmk = F(48, mono=(mark == "✓"))
            d.text((400, y + 22), mark, font=fmk, fill=GREEN if t == "checklist" else ACCENT)
            d.text((480, y + 26), it, font=F(44, False), fill=WHITE)
            y += 128
    elif t == "tracker":
        text_c(d, 140 + dy, "Your 30-day tracker", F(64), ACCENT)
        y = 270
        for i, (k, v) in enumerate(sc["fields"]):
            if lt < 0.8 + i * (sdur * 0.65 / len(sc["fields"])): break
            d.rounded_rectangle([340, y, W - 340, y + 96], 18, fill=PANEL)
            d.text((380, y + 24), k, font=F(42), fill=WHITE)
            vw = d.textlength(v, font=F(42, False))
            d.text((W - 380 - vw, y + 24), v, font=F(42, False), fill=ACCENT if v == "?" else MUTED)
            y += 112
    elif t == "mcq":
        d.text((120, 120), sc.get("label", "Quiz"), font=F(34), fill=MUTED)
        qw = W - 240 - (160 if sc.get("countdown") else 0)
        f = F(56)
        lines = wrap(d, sc["question"], f, qw)
        for i, l in enumerate(lines): d.text((120, 175 + dy + i * (f.size + 10)), l, font=f, fill=WHITE)
        y = 210 + len(lines) * (f.size + 10) + 30
        show = sc.get("show_answer", False) and lt > 0.8
        for i, opt in enumerate(sc["options"]):
            ok = show and i == sc["answer"]
            dim = show and i != sc["answer"]
            d.rounded_rectangle([120, y, W - 120, y + 96], 20, fill=GREEN if ok else PANEL)
            d.text((160, y + 22), "ABCD"[i], font=F(46), fill=BG if ok else ACCENT)
            d.text((240, y + 24), opt, font=F(42, False), fill=BG if ok else (MUTED if dim else WHITE))
            y += 116
        if show and sc.get("why"):
            text_c(d, y + 10, sc["why"], F(36, False), ACCENT)
        if not sc.get("show_answer") and lt > sdur - sc.get("countdown", 0) - 0.2:
            n = max(1, math.ceil(sdur - lt - 0.2)); cx, cy = W - 170, 150
            d.ellipse([cx - 50, cy - 50, cx + 50, cy + 50], fill=ACCENT)
            text_c(d, cy - 36, str(n), F(60), BG, cx - 50, cx + 50)
    elif t == "cta":
        text_c(d, 220 + dy, sc["big"], F(84), WHITE)
        f = F(64); w = d.textlength(sc["url"], font=f)
        d.rounded_rectangle([(W - w) / 2 - 50, 380 + dy, (W + w) / 2 + 50, 490 + dy], 55, fill=ACCENT)
        d.text(((W - w) / 2, 396 + dy), sc["url"], font=f, fill=BG)
        text_c(d, 560 + dy, sc["small"], F(44, False), MUTED, sp=16)

def tts(ep):
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(MODELS, "kokoro-v1.0.onnx"), os.path.join(MODELS, "voices-v1.0.bin"))
    clips = []
    for sc in ep["scenes"]:
        a, sr = k.create(sc["say"], voice=ep.get("voice", "af_heart"), speed=ep.get("speed", 1.05), lang="en-us")
        nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 1200): nz[-1] + 2400]
        clips.append(a)
    return clips, sr

def main(spec, out):
    ep = json.load(open(spec))
    clips, sr = tts(ep)
    lead, gap = 0.4, 0.7
    starts, durs, t = [], [], lead
    for sc, a in zip(ep["scenes"], clips):
        d = len(a) / sr + sc.get("countdown", 0) + (1.2 if sc["type"] in ("compare", "tracker", "checklist", "list") else 0)
        starts.append(t); durs.append(d); t += d + gap
    total = t + 1.0
    chap = [f"{int(st // 60)}:{int(st % 60):02d} {sc['chapter']}" for sc, st in zip(ep["scenes"], starts) if sc.get("chapter")]
    if chap:
        chap[0] = "0:00 " + chap[0].split(" ", 1)[1]
        open(os.path.splitext(out)[0] + "_chapters.txt", "w").write("\n".join(chap) + "\n")
    audio = np.zeros(int(total * sr) + sr)
    for s, a in zip(starts, clips): i = int(s * sr); audio[i:i + len(a)] += a
    audio = audio[: int(total * sr)]; audio = audio / max(1e-6, np.abs(audio).max()) * 0.9
    tmp = tempfile.mkdtemp(); wav = os.path.join(tmp, "vo.wav"); sf.write(wav, audio, sr)
    caps = [caption_chunks(sc.get("caption", sc["say"]), len(a) / sr) for sc, a in zip(ep["scenes"], clips)]
    base_img = base()
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-tune", "stillimage",
                           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    last_key, last_bytes = None, None
    for i in range(int(total * FPS)):
        tt = i / FPS
        si = max([j for j in range(len(starts)) if tt >= starts[j] - (lead if j == 0 else gap / 2)] or [0])
        sc = ep["scenes"][si]; lt = tt - starts[si]
        cap = next((c for a, b, c in caps[si] if a <= lt < b), None)
        anim = lt < 0.6 or sc["type"] in ("prompt", "quiz", "reveal", "explain", "compare", "checklist", "list", "tracker", "mcq", "twocol")
        key = (si, round(lt * 10) if anim else -1, cap, round(tt / total * 200))
        if key != last_key:
            img = base_img.copy(); d = ImageDraw.Draw(img)
            draw(img, ep, sc, lt, durs[si])
            chrome(d, ep, tt, total)
            if cap: caption(d, cap)
            last_bytes = img.tobytes(); last_key = key
        ff.stdin.write(last_bytes)
    ff.stdin.close()
    if ff.wait(): raise SystemExit("ffmpeg failed")
    print(f"{out} {total/60:.1f} min")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
