/**
 * New hi guide pages, 10 per file (part-01.ts, part-02.ts, …). Add the import
 * and the spread here. See prompts/data/native-writer-guide.md.
 */
import type { HindiParameterPage } from "@/content/hi/types";
import { PART_01 } from "./part-01";
import { PART_02 } from "./part-02";
import { PART_03 } from "./part-03";
import { PART_04 } from "./part-04";

export const NEW_PAGES: HindiParameterPage[] = [...PART_01, ...PART_02, ...PART_03, ...PART_04];
