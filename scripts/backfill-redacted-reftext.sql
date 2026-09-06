-- EXTRACTION2 hotfix backfill. The narrative scrubber corrupted decimal reference
-- ranges (e.g. "8.8-10.6" -> "[redacted].6") on structured extraction. Those rows
-- already have ref_low/ref_high NULL. Clear the corrupted ref_text so the card
-- shows "no range printed" instead of a garbled string. We do NOT re-analyse
-- (that costs API credits and would change what the user already read).
UPDATE report_parameters SET ref_text = NULL WHERE ref_text LIKE '%[redacted]%';
