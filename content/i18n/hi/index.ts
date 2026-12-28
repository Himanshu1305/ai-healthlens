/**
 * New hi guide pages, 10 per file (part-01.ts, part-02.ts, …). Add the import
 * and the spread here. See prompts/data/native-writer-guide.md.
 */
import type { HindiParameterPage } from "@/content/hi/types";
import { PART_01 } from "./part-01";
import { PART_02 } from "./part-02";

export const NEW_PAGES: HindiParameterPage[] = [...PART_01, ...PART_02];
