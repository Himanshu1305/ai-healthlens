import { test, expect, type Page } from "@playwright/test";

/**
 * Content V2 — Phase 1: the balance direction chip renders its new,
 * self-explanatory label ("Best within range, not higher or lower") on a real
 * parameter page, at both the phone and desktop viewport, with no console
 * errors and no horizontal scroll at 390px.
 */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
}

for (const width of [390, 1280]) {
  test(`vitamin-a shows the new balance label at ${width}px, no console errors`, async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/parameters/vitamin-a");

    const chip = page.getByTestId("direction-chip");
    await expect(chip).toBeVisible();
    await expect(chip).toHaveAttribute("data-direction", "balance");
    await expect(chip).toContainText(/best within range, not higher or lower/i);
    await expect(chip).not.toContainText(/kept in balance/i);

    // Never red.
    const cls = (await chip.getAttribute("class")) ?? "";
    expect(cls).not.toMatch(/red|status-critical/);

    if (width === 390) expect(await noHorizontalScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("the longer balance label does not overflow its chip at 390px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/parameters/vitamin-a");
  const chip = page.getByTestId("direction-chip");
  await expect(chip).toBeVisible();
  const box = await chip.boundingBox();
  expect(box).not.toBeNull();
  // The chip must fit inside the 390px viewport (no clipping / off-screen text).
  expect((box!.x + box!.width)).toBeLessThanOrEqual(390);
});
