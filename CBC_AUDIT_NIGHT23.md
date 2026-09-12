# CBC parameter audit (NIGHT23 Task 2)

Classified against `content/parameters/data.ts` (164 params) + `lib/parameters/aliases.ts`.
Feeds Task 3 (aliases) and Task 4 (content).

| Indian lab name | Canonical | Classification | Action |
|---|---|---|---|
| Total Leukocyte Count (TLC) | WBC | EXISTS, ALIAS MISSING | Task 3: add TLC→WBC |
| Packed Cell Volume (PCV) | Hematocrit (PCV) | EXISTS, ALIAS MISSING | Task 3: add PCV→Hematocrit (PCV) |
| Differential Leukocyte Count (DLC) | (the differential set) | N/A — not a single parameter; covered by the individual differential counts | none |
| Absolute Neutrophil Count (ANC) | Absolute Neutrophil Count | EXISTS, ALIAS MISSING | Task 3: add ANC→… |
| Absolute Lymphocyte Count (ALC) | Absolute Lymphocyte Count | EXISTS, ALIAS MISSING | Task 3: add ALC→… |
| Absolute Monocyte Count (AMC) | Absolute Monocyte Count | CONTENT MISSING | Task 4: create page + ALIAS |
| Absolute Eosinophil Count (AEC) | Absolute Eosinophil Count | CONTENT MISSING | Task 4: create page + ALIAS |
| Absolute Basophil Count (ABC) | Absolute Basophil Count | CONTENT MISSING | Task 4: create page + ALIAS |
| MCV | MCV | EXISTS (canonical == abbrev; exact match) | none |
| MCH | MCH | EXISTS | none |
| MCHC | MCHC | EXISTS | none |
| RDW | RDW | EXISTS | none |
| PDW | PDW | EXISTS | none |
| MPV | MPV | EXISTS | none |
| ESR | ESR | EXISTS | none |
| Reticulocyte Count | Reticulocyte Count | EXISTS | none |

**Summary:** 5 aliases missing for existing params (TLC, PCV, ANC, ALC + the 3
below once created); 3 content pages missing (AMC, AEC, ABC). ANC/ALC already
exist, so Task 8's "5 absolute counts" is satisfied by the 2 existing + 3 created
here. MCV/MCH/MCHC/RDW/PDW/MPV/ESR/Reticulocyte all exist and match on the exact
canonical, so need no alias.
