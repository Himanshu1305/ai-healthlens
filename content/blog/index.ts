/**
 * content/blog/index.ts — the single registry of published blog articles.
 * Add a new article here and it reaches the /blog index, sitemap, llms.txt
 * and the link-resolution tests automatically.
 */
import type { BlogArticle } from "./mcv";
import { MCV_ARTICLE } from "./mcv";
import { MCH_ARTICLE } from "./mch";
import { TSH_ARTICLE } from "./tsh";
import { HEMOGLOBIN_ARTICLE } from "./hemoglobin";
import { WBC_ARTICLE } from "./wbc";
import { PLATELETS_ARTICLE } from "./platelets";
import { CREATININE_ARTICLE } from "./creatinine";
import { HBA1C_ARTICLE } from "./hba1c";
import { VITAMIN_D_ARTICLE } from "./vitamin-d";
import { CRP_ARTICLE } from "./crp";
import { LIPID_PROFILE_ARTICLE } from "./lipid-profile";
import { LFT_ARTICLE } from "./liver-function-test";
import { THYROID_PROFILE_ARTICLE } from "./thyroid-profile";
import { NITRITES_ARTICLE } from "./nitrites-in-urine";
import { MICROALBUMIN_ARTICLE } from "./microalbumin";
import { PUS_CELLS_ARTICLE } from "./pus-cells-in-urine";

export const BLOG_ARTICLES: BlogArticle[] = [
  MCV_ARTICLE,
  MCH_ARTICLE,
  TSH_ARTICLE,
  HEMOGLOBIN_ARTICLE,
  WBC_ARTICLE,
  PLATELETS_ARTICLE,
  CREATININE_ARTICLE,
  HBA1C_ARTICLE,
  VITAMIN_D_ARTICLE,
  CRP_ARTICLE,
  LIPID_PROFILE_ARTICLE,
  LFT_ARTICLE,
  THYROID_PROFILE_ARTICLE,
  NITRITES_ARTICLE,
  MICROALBUMIN_ARTICLE,
  PUS_CELLS_ARTICLE,
];
