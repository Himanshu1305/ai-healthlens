/**
 * content/home/i18n — the homepage dictionaries. Import from server code only
 * (pages pass ONE dictionary down to the client islands, so a visitor never
 * downloads the other nine).
 */
import { en } from "@/content/home/i18n/en";
import { hi } from "@/content/home/i18n/hi";
import { bn } from "@/content/home/i18n/bn";
import { te } from "@/content/home/i18n/te";
import { ta } from "@/content/home/i18n/ta";
import { kn } from "@/content/home/i18n/kn";
import { ml } from "@/content/home/i18n/ml";
import { es } from "@/content/home/i18n/es";
import { pt } from "@/content/home/i18n/pt";
import { ar } from "@/content/home/i18n/ar";
import type { HomeDict } from "@/content/home/i18n/types";
import type { HomeLang } from "@/lib/i18n/home-lang";

export type { HomeDict };

export const HOME_DICTS: Record<"en" | HomeLang, HomeDict> = { en, hi, bn, te, ta, kn, ml, es, pt, ar };
