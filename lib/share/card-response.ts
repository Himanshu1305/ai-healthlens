/**
 * lib/share/card-response.ts — Dec 2026. CardData + language → the PNG response.
 * Takes CardData only, so nothing private can reach the image.
 */
import { ImageResponse } from "next/og";
import { createElement } from "react";
import { getTranslations } from "next-intl/server";
import type { CardData, CardLabels } from "@/lib/share/card-data";
import { loadCardFonts } from "@/lib/share/card-fonts";
import { CARD_HEIGHT, CARD_WIDTH, renderCardSvg } from "@/lib/share/card-svg";

export async function cardImageResponse(data: CardData, locale: string, origin: string): Promise<ImageResponse> {
  const t = await getTranslations({ locale, namespace: "shareCard" });
  const g = await getTranslations({ locale, namespace: "glance" });
  const labels: CardLabels = {
    title: t("cardTitle"),
    scoreLabel: g("scoreLabel"),
    noScore: g("noScore"),
    systemsHeading: g("systemsHeading"),
    good: g("statusGood"),
    attention: g("statusAttention"),
    more: (count) => t("more", { count }),
    systemName: (slug) => t(`system_${slug}` as "system_other"),
    nextStep: g("nextStep"),
    urgency: g(
      data.urgency === "week" ? "urgencyWeek" : data.urgency === "nextVisit" ? "urgencyNextVisit" : "urgencyRoutine",
    ),
    footer: t("footer"),
  };

  const fonts = await loadCardFonts(locale, origin);
  const { svg } = await renderCardSvg(data, labels, fonts, locale);
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  return new ImageResponse(createElement("img", { src, width: CARD_WIDTH, height: CARD_HEIGHT, alt: "" }), {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
