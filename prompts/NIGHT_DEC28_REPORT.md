# Night of 28–29 Dec — INTERIM report (work still running)

| Part | Branch | PR | State |
|---|---|---|---|
| 0 Ignore marketing | `night/0-ignore-marketing` | #60 | done |
| A Native homepages | `night/A-native-homepage` | #61 | done, all 9 languages reviewed by a fresh reader agent |
| B Report in your language | `night/B-report-language` | #62 | done, not tried with real Gemini |
| C Native test guides | `night/C-native-guides` | #63 | plumbing done; pages being written |

- Migration to apply: `supabase/migrations/0036_analysis_localizations.sql` (on the Part B branch).
- The combined branch `night/dec28-native-all` is not built yet.
- If this run stopped early: see RESUMING in the night prompt. Uncommitted guide files may be in the folder; run `npx tsx scripts/check-native.ts <lang>` and commit what passes.
