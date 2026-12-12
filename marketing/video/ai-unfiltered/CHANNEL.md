# AI Unfiltered — channel record

Single source of truth for the AI Unfiltered YouTube channel + Instagram. Every chat that works on this channel reads this first and updates it before finishing.

## Identity
- **Name:** AI Unfiltered
- **YouTube handle:** @LearnAIUnfiltered
- **Instagram username:** learnaiunfiltered (fallbacks: learn.ai.unfiltered, learnai.unfiltered)
- **Google account:** usdcreations1305@gmail.com, as a Brand Account (shows only the brand name publicly)
- **Public face:** the brand / "USD Vision AI Team". Never Himanshu's name, face or voice.
- **Channel country:** India. **Language:** English (US) per video.
- **Brand:** navy #0B1220 background, amber #FFC43D accent, white text, Source Sans 3. Logo and banner in `brand\` (made with `brand\make_brand.py`).
- **Site link (with UTM):** https://usdvisionai.com/academy?utm_source=youtube&utm_medium=channel&utm_campaign=ai_unfiltered

## Channel description (paste into YouTube → Customisation → Basic info)
Learn when to trust AI, not just how to use it.

AI Unfiltered is a free daily lesson for people who use AI at work: managers, analysts, founders, teachers and anyone tired of hype. Every video teaches one real concept (how language models work, tokens, hallucinations, bias, prompts, RAG, agents, privacy, costs), gives you one interactive check (spot the mistake, predict, choose), and one small task to try the same day.

Start with the playlist "30 Days to Make AI Useful at Work": one video a day, in order.

Vendor-neutral. No hype. Every claim checked against a trusted source.

Practise judging AI output for free, no account needed: https://usdvisionai.com/academy?utm_source=youtube&utm_medium=channel&utm_campaign=ai_unfiltered

Narration and visuals are AI-generated. Examples are written for each lesson.

## Channel keywords
ai at work, how to use ai, ai for beginners, chatgpt tutorial, prompt engineering, ai hallucinations, generative ai explained, how llms work, ai productivity, ai literacy, ai unfiltered, 30 day ai challenge

## Instagram bio (150 chars max)
Learn when to trust AI — one lesson a day 🧠
30 Days to Make AI Useful at Work ▶️
Free AI judgment lab ↓

(Bio link: https://usdvisionai.com/academy?utm_source=instagram&utm_medium=bio&utm_campaign=ai_unfiltered)

## Setup status
- [x] YouTube Brand Account channel created (11 Dec 2026): name AI Unfiltered, handle @LearnAIUnfiltered, logo, banner, description, link "Free AI Judgment Lab", keywords, country India
- [x] Phone verification done (youtube.com/verify)
- [x] Channel ID: `UCnJTrhuR3eR7lrrCCPQ2eAg` (also in `yt\yt_config.json`)
- [x] Uploader copied to `ai-unfiltered\yt\yt_upload.mjs` (token `~/.aiu_yt_token.json`; auto-saves channel ID; `selftest` creates the season playlist; mock-tested 11 Dec)
- [x] Uploader signed in to AI Unfiltered (`selftest` OK, 11 Dec 2026)
- [x] Playlist "30 Days to Make AI Useful at Work" created (public); ID: `PLU3zxMsxoyF4`
- [x] Free `stats` command added to `yt\yt_upload.mjs` (YouTube Analytics API, read-only; YPP progress counts long-video hours only via `creatorContentType`; impressions/CTR are Studio-only). Mock-tested 11 Dec.
- [x] YouTube Analytics API enabled in readmyreport-uploader; `stats` run for real 11 Dec (0 views; long/Shorts split works)
- [ ] **NEXT STEP:** Himanshu creates the Instagram account `learnaiunfiltered` (phone app or instagram.com, signed out of other IG accounts), then switches it to Professional → Creator.
- [ ] Instagram account created (username learnaiunfiltered), Creator profile, bio + link set
- [ ] Instagram connected to vidIQ (canPublish true) — or cheapest alternative agreed
- [ ] Scheduled task: daily uploader reminder / publish check
- [ ] Scheduled task: Instagram Reels poster
- [ ] Scheduled task: growth review (Wed + Sun)

## Upload tooling notes
- Job fields: `key`, `thumbnail`; a description can contain `{{url:<key>}}` → replaced by that video's youtu.be link (Short → its long video). `thumb ID img` sets a thumbnail later.
- Shorts render with `shorts.py` (AI Unfiltered copy of `..\free\datacard.py`, supports list `bullet`).

## Production pipeline (per batch)
- Write `epNN.json` (scene types: quiz, reveal, title, predict, explain, twocol, prompt, compare, list, checklist, tracker, cta, mcq; `chapter` field → chapters file). `python3 preview.py epNN.json sheet.jpg` checks layout without TTS.
- Render: `python3 longform.py epNN.json epNN.mp4` (fonts/ + models/ next to it; Kokoro files from GitHub release model-files-v1.0). Shorts: `shorts.py`. Thumbnails: `thumb.py thumbNN.json thumbNN.png`.
- Titles/descriptions/sources in `meta.json`; `python3 make_batch.py OUTDIR batch_NN days…` writes `yt/batch_NN.json` + `epNN_publish.md` with real chapter times.

## Files (all in `C:\Users\usdvi\ai-healthlens\marketing\video\ai-unfiltered\`)
- `30_DAY_PLAN.md` — the season plan (approved concept per day)
- `longform.py` — 1920×1080 lesson renderer (quiz, reveal, title, predict, explain, twocol, prompt, compare, checklist/list, tracker, cta)
- `ep01.json`, `ep01.mp4`, `ep01_publish.md`, `thumb01.png` — Day 1 long video
- `short01.json`, `short01.mp4` — Day 1 Short (rendered with `..\free\datacard.py`)
- `brand\` — logo, banner, generator script
- `yt\yt_upload.mjs` — AI Unfiltered uploader; `yt\yt_config.json` — channel + playlist IDs (after selftest)
- `fonts\` — Source Sans 3 (for the renderers)
- `source\book.txt` — text of the book "AI Unfiltered" (local only, git-ignored)
- Shared toolkit: `..\yt\yt_upload.mjs` (uploader), `..\free\datacard.py` (Shorts), `..\NEW_CHANNEL_PROMPT.md` (lessons)

## Production status
| Day | Long video | Short | Uploaded | Scheduled for | IG Reel |
|---|---|---|---|---|---|
| 1 | ep01.mp4 ✅ (6.3 min, "day one" fixed) | short01.mp4 ✅ (34 s) | ✅ uploaded: long ASvouYGxNsQ · Short KhD5X-TyIrk | PUBLIC now (12 Dec, `publish`) · Short Sun 13 Dec 8:30 am | later |
| 2 | ep02.mp4 ✅ (made 11 Dec, approved 12 Dec) | short02.mp4 ✅ | batch_02 | PUBLIC 12 Dec · Short Mon 14 Dec 8:30 am | later |
| 3 | ep03.mp4 ✅ (made 11 Dec, approved 12 Dec) | short03.mp4 ✅ | batch_02 | PUBLIC 12 Dec · Short Tue 15 Dec 8:30 am | later |
| 4 | ep04.mp4 ✅ (made 11 Dec, approved 12 Dec) | short04.mp4 ✅ | batch_02 | Sun 13 Dec 7:30 pm · Short Wed 16 Dec 8:30 am | later |
| 5 | ep05.mp4 ✅ (made 11 Dec, approved 12 Dec) | short05.mp4 ✅ | batch_02 | Mon 14 Dec 7:30 pm · Short Thu 17 Dec 8:30 am | later |
| 6 | ep06.mp4 ✅ (made 11 Dec, approved 12 Dec) | short06.mp4 ✅ | batch_03 | Tue 15 Dec 7:30 pm · Short Fri 18 Dec 8:30 am | later |
| 7 | ep07.mp4 ✅ (made 11 Dec, approved 12 Dec) | short07.mp4 ✅ | batch_03 | Wed 16 Dec 7:30 pm · Short Sat 19 Dec 8:30 am | later |

## Known to-dos
- Commit `CHANNEL.md` + `yt\yt_upload.mjs` + `yt\yt_config.json` to `develop`.
- Instagram: postponed by Himanshu (11 Dec) — do after first uploads.
- Days 2–7 made; review file `review_days2-7.mp4`. After OK: run batch_02 (Days 2–4), next day batch_03 (Days 5–7) — upload limit.
- Next production batch: Days 8–14 (keep 7-day buffer). Lessons run ~5.5–6 min; aim a little longer (≥1,000 words at speed 1.0).

## Log
- 2026-12-11: Day 1 approved by Himanshu ("this is very good"). Brand kit made. YouTube channel @LearnAIUnfiltered created, branded and phone-verified. Uploader copied and mock-tested. Management moved to a new chat (CHANNEL_PROMPT.md).
- 2026-12-11: Uploader signed in (channel UCnJTrhuR3eR7lrrCCPQ2eAg, playlist PLU3zxMsxoyF4). `stats` command added, mock-tested, then run for real (works).
- 2026-12-11: Day 1 fixed ("day one"), re-rendered; uploader gained thumbnail + Short→long link; batch_01 mock-tested and handed over.
- 2026-12-11: Days 2–7 made (lessons 5:32–6:03, Shorts 31–37 s, thumbnails), facts checked against official sources; batch_02/03 mock-tested; review video sent. IG postponed by Himanshu.
- 2026-12-12: batch_01 uploaded (Day 1 long youtu.be/ASvouYGxNsQ, Short youtu.be/KhD5X-TyIrk; scheduled, AI label, thumbnail, playlist). First push rejected (remote ahead) → pull --rebase then push.
- 2026-12-12: Launch burst approved: Day 1 published early, Days 2–3 uploaded public, Days 4–7 daily 7:30 pm (13–16 Dec), one Short daily 8:30 am (13–19 Dec). Uploader: `publish ID…` + Shorts resolve {{url:key}} from other batch files. Mock-tested.
- Production gap: Day 8 needed for Thu 17 Dec 7:30 pm → make Days 8–14 next.
