# Nutrition figure spot-check — CONTENT_NIGHT Task 7

FOODS/BIGBATCH validated the Gemini-sourced ICMR-NIN and USDA figures for **citation
presence**, not **numeric correctness**. This spot-checks 15 figures against the actual
source tables, prioritising Indian foods where the modern ICMR (IFCT 2017) values differ
most from the older Gopalan tables and from Western sources.

Of the 10 Indian foods the brief named, `bajra`, `moong-dal`, `makhana` and `poha` have
no food page yet, so they were substituted with other Indian foods that do
(`jamun`, plus extra rows on the six present: drumstick leaves, ragi, jaggery, amla,
sesame, amaranth leaves). Five high-traffic global foods complete the set.

Each figure was checked against the cited source (USDA FoodData Central Standard
Reference, or ICMR-NIN Indian Food Composition Tables 2017), the latter confirmed
against the primary NIN release and corroborating literature — not the secondary
web pages that routinely reprint the obsolete 1971 Gopalan values under an "IFCT 2017"
label.

## Result: 15 / 15 match — no corrections required

| # | Food | Nutrient | Published | Source figure | Source | Verdict |
|---|------|----------|-----------|---------------|--------|---------|
| 1 | Drumstick leaves | Calcium | 185 mg | 185 mg | USDA FDC, drumstick leaves raw | **match** |
| 2 | Drumstick leaves | Vitamin C | 51.7 mg | 51.7 mg | USDA FDC, drumstick leaves raw | **match** |
| 3 | Ragi (finger millet) | Calcium | 364 mg | 364 mg | IFCT 2017 | **match** |
| 4 | Ragi (finger millet) | Iron | 4.62 mg | 4.62 mg | IFCT 2017 | **match** |
| 5 | Jaggery (cane) | Iron | 2.64 mg | ≈2.6 mg | IFCT 2017 | **match** |
| 6 | Jaggery (cane) | Energy | 353 kcal | 353 kcal | IFCT 2017 | **match** |
| 7 | Amla (aonla) | Vitamin C | 252 mg | 252 mg | IFCT 2017 (HPLC) | **match** |
| 8 | Sesame seeds | Calcium | 975 mg | 975 mg | USDA FDC 12023, whole dried | **match** |
| 9 | Sesame seeds | Iron | 14.6 mg | 14.55 mg | USDA FDC 12023 | **match** (rounded) |
| 10 | Amaranth leaves | Calcium | 215 mg | 215 mg | USDA FDC 11003, raw | **match** |
| 11 | Amaranth leaves | Iron | 2.32 mg | 2.32 mg | USDA FDC 11003, raw | **match** |
| 12 | Jamun | Vitamin C | 18 mg | ≈18 mg | IFCT 2017 | **match** |
| 13 | Spinach | Iron | 2.71 mg | 2.71 mg | USDA FDC 11457, raw | **match** |
| 14 | Banana | Potassium | 358 mg | 358 mg | USDA FDC 09040, raw | **match** |
| 15 | Almonds | Calcium | 269 mg | 269 mg | USDA FDC 12061, raw | **match** |

## The substantive finding — the ICMR figures use the *revised* IFCT 2017 values

The three highest-divergence Indian figures are exactly the ones a naïve pipeline gets
wrong, because the web is saturated with the obsolete Gopalan (1971) numbers relabelled
as "IFCT 2017". The pages here use the **corrected** IFCT 2017 values:

- **Amla vitamin C — 252 mg, not ~600 mg.** The classic ~600 mg titration figure
  over-counts non-ascorbic reducing substances. IFCT 2017's HPLC mean over regional
  samples is 252 mg. The page uses 252. ✔
- **Jaggery iron — 2.64 mg, not 11.4 mg.** The old 11.4 mg is inflated by iron leaching
  from processing vessels; IFCT 2017 re-measured it far lower. Confirmation the page's
  jaggery row is genuinely from IFCT 2017 (not Gopalan/Park's): it carries potassium
  (748 mg), sodium (19.8 mg), magnesium (65 mg) and phosphorus (40 mg) — micronutrients
  that appear only in IFCT 2017 and never in the older tables, which stop at
  calcium/iron/carotene. ✔
- **Ragi calcium — 364 mg, not 344 mg.** IFCT 2017 revised finger-millet calcium upward
  from the older 344 mg; the page uses 364. ✔

The USDA-sourced figures (drumstick leaves, sesame, amaranth leaves, spinach, banana,
almonds) match the Standard Reference values exactly.

## Sources consulted

- USDA FoodData Central — Standard Reference (raw commodity entries per 100 g edible).
- ICMR-NIN, *Indian Food Composition Tables 2017*, National Institute of Nutrition,
  Hyderabad — primary release (`nin.res.in/ebooks/IFCT2017.pdf`) and corroborating
  peer-reviewed reproductions of the amla ascorbic-acid (252 mg, HPLC, regional-sample
  mean) and finger-millet calcium (364 mg) values.

No figure required correction, so no content files changed for Task 7; this report is
the deliverable. The spot-check confirms the ICMR/USDA figures are numerically correct
for the sampled rows, and — more importantly — that the pipeline avoided the
Gopalan-vs-IFCT-2017 trap on the three foods where it matters most.
