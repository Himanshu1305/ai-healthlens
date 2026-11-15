# SEO Sprint 2 — Backlink Assets & Community Copywriting
# Estimated runtime: 1.5–2 hours
# Goal: create link-building and distribution assets — human review REQUIRED before posting

---

## ⚠️ IMPORTANT — DO NOT AUTO-POST

Every piece of content in this sprint is a DRAFT for human review.

- Write the files. Do NOT post anywhere.
- Do NOT commit files to git after writing (they need editorial review first).
- After writing, create a summary file `SEO_BACKLINK_ASSETS/REVIEW_CHECKLIST.md` listing every file created and what needs checking.
- The human will review, edit, and post manually.

This sprint has no `npm run verify:content` requirement — these are plain text/markdown files, not Next.js content.

---

## RULES

1. Read `PROJECT_CONTEXT.md` before writing anything — understand the product, the value proposition, and the tone.
2. Never fabricate metrics, user numbers, or revenue figures. Use only what is in `PROJECT_CONTEXT.md` or publicly known facts.
3. Never claim to be a user unless explicitly writing a "user perspective" template — and even then, label it clearly as a template.
4. All content must be honest, non-spammy, and genuinely useful to the community it's posted in.
5. Never `git add -A`. If you stage files, stage individually.
6. The `SEO_BACKLINK_ASSETS/` directory is the output location for all files in this sprint.

---

## PHASE 1 — Hacker News: Show HN post

**File:** `SEO_BACKLINK_ASSETS/show-hn-draft.md`

Write a Show HN post for `ReadMyReport.com`.

Show HN rules and norms to follow:
- Title MUST start with "Show HN:"
- Title should be descriptive of what you built, not a marketing tagline
- Opening comment (body) should explain: what it is, why you built it, what the technical interesting part is
- HN readers are technical — they want to know HOW you built it, what was hard, what you learned
- Do NOT write marketing copy. Write like a founder talking to engineers.
- Length: 200–400 words for the opening comment
- Mention: Next.js App Router, Cloudflare Workers, the PDF parsing challenge, the plain-language guardrail system
- Mention: the problem being solved (blood test results are confusing, doctors don't have time to explain them)
- Mention: the free tier (2 reports, no account required) — HN readers hate paywalls
- End with: "Happy to answer any questions about the tech or the product."

Write THREE alternative title options at the top of the file. The human will choose one.

Also write 2–3 follow-up comment templates for common HN objections:
- "Why not just use ChatGPT?" — focus on: accuracy guardrails, medical safety, citation to lab reference ranges, not hallucinating a diagnosis
- "Is this regulated?" — honest answer about what it does and doesn't do (explains results, doesn't diagnose)
- "Privacy?" — honest answer about the scrub/delete pipeline

---

## PHASE 2 — Product Hunt listing

**File:** `SEO_BACKLINK_ASSETS/product-hunt-listing.md`

Write a complete Product Hunt launch kit.

**Tagline** (60 characters max): write 3 options. The human chooses.

**Description** (260 characters max): write 2 options.

**First comment** (the maker's comment — shown prominently): 300–500 words. Cover:
- The personal story behind why you built it (blood tests are confusing, you or someone you know got results they couldn't understand)
- What it does in plain language
- Who it's for (Indians specifically — ICMR reference ranges, Hindi/Telugu support, common panels like CBC, LFT, KFT)
- The free tier
- One specific example: "If your CBC shows MCV of 72 fL, most people Google it and find terrifying answers. ReadMyReport explains it as: 'Your red blood cells are smaller than average. This often means low iron. Worth discussing with your doctor.' That's it."
- End with: invite PH users to try it and give feedback

**Gallery image copy** (text for 5 gallery images — the human will design these):
1. Hero: tagline + "Free for your first 2 reports"
2. Before/After: "What your lab report says" vs "What it actually means"
3. Feature: Meera AI — "Ask follow-up questions in plain language"
4. Feature: Doctor PDF — "Share a summary with your doctor"
5. Trust: "Plain language. Accurate ranges. No diagnosis."

**Topics to tag**: Health, Productivity, India, AI, Medical

---

## PHASE 3 — Reddit templates

**File:** `SEO_BACKLINK_ASSETS/reddit-templates.md`

Write 5 Reddit post/comment templates. Each one must:
- Be genuinely helpful, not an ad
- Fit naturally in the subreddit it's written for
- Mention ReadMyReport only where it's genuinely relevant (not as a plug in every sentence)
- Include the subreddit name and type (post vs comment)

Write for these situations:

**Template 1 — r/india — post**
Situation: someone sharing that they got confusing blood test results and didn't understand them. 
Write a post from the perspective of someone who went through this — discovered that MCV was flagged low, Googled it and got scared, then figured out it just meant low iron. End with: found a tool that explained it in plain English and would share if people are interested.
Label clearly: "Human perspective — verify before posting"

**Template 2 — r/bangalore or r/mumbai — post**
Situation: a "has anyone else found..." post about blood test confusion in India specifically.
Focus on: labs don't explain results, doctors have 5 minutes per patient, what do people do when they get a confusing report?
Mention ReadMyReport naturally at the end as something that helped.
Label clearly: "Human perspective — verify before posting"

**Template 3 — r/diabetes_india or r/PCOS_India — comment**
Situation: someone asking "I got my HbA1c back and it says 6.2 — what does this mean?"
Write a genuinely helpful comment: explain what HbA1c means, what 6.2 means (pre-diabetic range), what to do next (see a doctor, lifestyle changes). 
Mention ReadMyReport briefly as a tool that explains these results — do NOT make it the focus of the comment.
Label clearly: "Expert-style comment — requires genuine medical accuracy check"

**Template 4 — r/AskIndia — comment**
Situation: a thread asking "which apps/websites do you use for health?"
Write a comment listing 3–4 genuinely useful health tools and including ReadMyReport as one of them. Describe it accurately in 1–2 sentences.
This one is not a "human perspective" — it's a straightforward recommendation.

**Template 5 — r/personalfinance_india — comment**
Situation: a thread about "preventive health checkup packages — worth it?"
Write a helpful comment about the value of annual blood tests, what to get tested for, and briefly mention that understanding results is part of getting value from tests. Mention ReadMyReport in that context.

---

## PHASE 4 — Quora answers

**File:** `SEO_BACKLINK_ASSETS/quora-templates.md`

Write 3 Quora answer templates for high-traffic questions.

**Answer 1**
Question: "What does it mean if my MCV is low in a blood test?"
Write a 300–400 word answer. Genuinely explain MCV, what low MCV means (microcytic — usually iron deficiency, sometimes thalassemia trait), what to do (see a doctor, check serum ferritin). 
Mention ReadMyReport in the last paragraph as a tool for understanding results, with a natural link to the MCV parameter page at `readmyreport.com/parameters/mcv` (or similar — check the actual slug).
Tone: knowledgeable, calm, not alarmist.

**Answer 2**
Question: "How do I understand my blood test report in India?"
Write a 400–500 word answer. Cover: what a CBC is, how to read reference ranges, why the same test has different normal ranges in different labs, common confusion points (units: g/dL vs g/L). 
Mention ReadMyReport as a tool purpose-built for this. Link to the homepage.
Include a note about getting any concerning result checked by a doctor.

**Answer 3**
Question: "Is there an app to explain blood test results in India?"
This is a direct recommendation question. Write a 200–300 word answer.
List 3 options:
1. ReadMyReport — most detailed, parameter-by-parameter, Hindi/Telugu support, free for 2 reports
2. A generic "ask your doctor" approach — honest limitation
3. Mention that some lab apps (Lal Path Labs app etc.) show trends but don't explain results

Be balanced. ReadMyReport should be the first and most detailed recommendation but the answer should feel genuine, not like an ad.

---

## PHASE 5 — Citation targets research

**File:** `SEO_BACKLINK_ASSETS/citation-targets.md`

Do NOT write outreach emails. Instead, research and list potential citation and backlink targets.

For each target, write:
- Target name and URL
- Why they might link to ReadMyReport (what content on the site is relevant)
- What specific page on ReadMyReport to pitch (e.g., the eGFR calculator, a specific blog article)
- Suggested approach (guest post, tool listing, resource page)

Find and list at least 10 targets in these categories:

**Category A — Indian health publications**
Search for Indian health websites, patient education portals, or doctor blogs that:
- Cover blood tests or lab reports
- Have a "tools" or "resources" page
- Publish articles about understanding health reports

**Category B — Medical education sites**
Any site that:
- Lists free health tools
- Has a "CBC guide" or "how to read a blood test" article
- Could link to the eGFR calculator (kidney disease communities)

**Category C — Expat/Indian diaspora communities**
Sites or communities for:
- Indian expats in US/UK/Canada/Australia who may send health data to relatives in India
- NRI healthcare or health tourism sites

**Category D — Developer/indie hacker communities** (for Show HN, Indie Hackers)
- Indie Hackers — write a brief product description that could be used for the IH profile
- BetaList — brief product description for the listing

For each target, rate likelihood of success: High / Medium / Low.

---

## PHASE 6 — Review checklist

**File:** `SEO_BACKLINK_ASSETS/REVIEW_CHECKLIST.md`

Create this file LAST. It should list:

1. Every file created in this sprint with a one-line description
2. For each file: what the human needs to verify before using it
3. Any facts that need checking (e.g., "verify that the slug for MCV parameter page is correct before using in Quora answer")
4. Posting order recommendation (what to post first for maximum impact)
5. A note: "None of these files have been committed to git. Stage and commit them after review."

---

## EXECUTION ORDER SUMMARY

| Phase | File | Time | Human action needed |
|-------|------|------|---------------------|
| 1 | Show HN draft | 20 min | Pick title, review, post |
| 2 | Product Hunt kit | 25 min | Design gallery images, pick tagline, post |
| 3 | Reddit templates | 25 min | Verify accuracy, post from real account |
| 4 | Quora answers | 20 min | Verify medical accuracy, post |
| 5 | Citation targets | 20 min | Research and reach out manually |
| 6 | Review checklist | 5 min | Review before any action |

**Total: ~1.5–2 hours writing. Human review: 1–2 hours.**

---

## ⚠️ FINAL REMINDER

Do NOT `git add` or `git commit` any files from this sprint.
Do NOT post anything anywhere.
Write the files, write the review checklist, stop.
The human will review and decide what to use.
