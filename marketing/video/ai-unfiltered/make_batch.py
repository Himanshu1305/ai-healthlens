"""Build yt/batch_NN.json + epNN_publish.md from meta.json and rendered chapters. Usage: python3 make_batch.py OUTDIR batch_name day day ..."""
import json, sys, os, datetime
out, name, days = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3:]]
M = json.load(open("meta.json"))
UTM = "https://usdvisionai.com/academy?utm_source=youtube&utm_medium=video&utm_campaign=ai_unfiltered&utm_content="
vids = []
for n in days:
    m = M[str(n)]; key = f"ep{n:02d}"
    chap = open(f"{key}_chapters.txt").read().strip()
    pub = datetime.date(2026, 12, 11) + datetime.timedelta(days=n)  # Day 1 = 12 Dec
    desc = (f"{m['hook']}\n\nDay {n} of \"30 Days to Make AI Useful at Work\" — one lesson a day, in order, in the playlist.\n\nWhat you'll learn:\n"
            + "\n".join("• " + x for x in m["learn"]) + f"\n\nChapters:\n{chap}\n\n{m['next']}\n\nPractise judging AI output (free, no account): {UTM}{key}\n\nSources:\n"
            + "\n".join("• " + s for s in m["sources"])
            + "\n\nExample texts in this video were written for the lesson. Narration and visuals are AI-generated.\n\n#AI #ChatGPT #AIatWork")
    sdesc = (f"{m['short_hook']}\n\nFull Day {n} lesson: {{{{url:{key}}}}}\nFree AI Judgment Lab: {UTM}short{n:02d}\n\n"
             "Example text written for this lesson. Narration and visuals are AI-generated.\n#shorts #AI #ChatGPT")
    for t in (m["title"], m["short_title"]): assert len(t) <= 100, t
    assert len(desc) <= 5000 and "<" not in desc and ">" not in desc
    vids.append({"key": key, "file": f"../{key}.mp4", "thumbnail": f"../thumb{n:02d}.png", "title": m["title"], "description": desc,
                 "tags": m["tags"], "categoryId": "27", "language": "en-US", "privacy": "private",
                 "publishAt": f"{pub.isoformat()}T19:30:00+05:30", "playlistId": "PLU3zxMsxoyF4", "containsSyntheticMedia": True})
    nxt = pub + datetime.timedelta(days=1)
    vids.append({"key": f"short{n:02d}", "file": f"../short{n:02d}.mp4", "title": m["short_title"], "description": sdesc,
                 "tags": ["ai at work", "chatgpt tips", "ai for beginners", "shorts"], "categoryId": "27", "language": "en-US",
                 "privacy": "private", "publishAt": f"{nxt.isoformat()}T08:30:00+05:30", "containsSyntheticMedia": True})
    open(os.path.join(out, f"{key}_publish.md"), "w").write(
        f"# Day {n} — publish kit\n\n**Long:** {m['title']}\n**Short:** {m['short_title']}\n**Schedule:** long {pub:%a %d %b %Y} 7:30 pm IST · Short {nxt:%a %d %b} 8:30 am IST\n**Upload job:** `yt/{name}.json`\n\n## Long description\n{desc}\n\n## Short description\n{sdesc}\n")
json.dump({"videos": vids}, open(os.path.join(out, "yt", f"{name}.json"), "w"), indent=2, ensure_ascii=False)
print(name, len(vids), "videos")
