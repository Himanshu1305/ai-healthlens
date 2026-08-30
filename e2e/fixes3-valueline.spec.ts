/**
 * e2e/fixes3-valueline.spec.ts — finding 8. The band must be clearly VISIBLE and
 * the marker's position must match the flag: a below value sits left of the band,
 * an above value sits right, an in-range value inside. Asserted at both viewports
 * on the static /dev/value-line harness (no DB), with zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";

async function markerCenter(page: Page, block: string): Promise<number> {
  const box = await page.getByTestId(block).getByTestId("value-line-marker").boundingBox();
  return box!.x + box!.width / 2;
}
async function bandBox(page: Page, block: string) {
  return page.getByTestId(block).getByTestId("value-line-band").boundingBox();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test(`${vp.name}: the band is visible and the marker matches the flag`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/dev/value-line");

    // The band is a VISIBLE range (not a hairline) with real width, in every
    // ranged state.
    for (const key of ["in-range", "below", "above"]) {
      const band = page.getByTestId(`vl-${key}`).getByTestId("value-line-band");
      await expect(band).toBeVisible();
      const b = await band.boundingBox();
      expect(b!.width).toBeGreaterThan(20);
    }

    // Marker vs band position matches the flag, deliberately.
    const belowMarker = await markerCenter(page, "vl-below");
    const belowBand = await bandBox(page, "vl-below");
    expect(belowMarker).toBeLessThan(belowBand!.x); // left of the band

    const aboveMarker = await markerCenter(page, "vl-above");
    const aboveBand = await bandBox(page, "vl-above");
    expect(aboveMarker).toBeGreaterThan(aboveBand!.x + aboveBand!.width); // right of the band

    const inMarker = await markerCenter(page, "vl-in-range");
    const inBand = await bandBox(page, "vl-in-range");
    expect(inMarker).toBeGreaterThan(inBand!.x);
    expect(inMarker).toBeLessThan(inBand!.x + inBand!.width); // inside the band

    // The data-beyond attribute reflects the same, for the founder's own shapes.
    await expect(
      page.getByTestId("vl-below").getByTestId("value-line-marker"),
    ).toHaveAttribute("data-beyond", "left");
    await expect(
      page.getByTestId("vl-above").getByTestId("value-line-marker"),
    ).toHaveAttribute("data-beyond", "right");
    await expect(
      page.getByTestId("vl-in-range").getByTestId("value-line-marker"),
    ).toHaveAttribute("data-beyond", "in");

    if (vp.width === 390) {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      ).toBe(true);
    }
    expect(errors, errors.join("\n")).toEqual([]);
  });
}
