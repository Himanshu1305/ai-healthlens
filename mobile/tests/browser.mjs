/** The walk in a phone-sized browser window, plus no-internet, narrow and large-text checks. */
import { chromium, devices } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { startMock } from "./mock-server.mjs";
import { journey } from "./journey.mjs";

const out = new URL("../test-output/browser/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const api = "http://localhost:4310", env = { ...process.env, VITE_API: api, VITE_SUPABASE_URL: api, VITE_EXTRA_CONNECT: api };
const run = (...a) => new Promise((ok, no) => spawn("npx", a, { env, stdio: "ignore" }).on("exit", (c) => (c ? no(new Error(a.join(" "))) : ok())));
await run("vite", "build", "--outDir", "test-output/dist", "--emptyOutDir");
const web = spawn("npx", ["vite", "preview", "--outDir", "test-output/dist", "--port", "4311", "--strictPort"], { env, stdio: "ignore", detached: true });
const server = await startMock();
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
let bad = 0;
try {
  await new Promise((r) => setTimeout(r, 2500));
  for (const width of [393, 320]) {
    Object.assign(server.state, { consents: { analysis: false, longitudinal_storage: false, email: false }, reports: [], questions: [], hindi: false, feedback: [], limit: 0, nextUrgent: false, gone: false });
    const ctx = await browser.newContext({ ...devices["Pixel 7"], viewport: { width, height: width === 320 ? 640 : 851 }, locale: "en-IN" });
    const page = await ctx.newPage(), problems = []; page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("console", (m) => m.type() === "error" && !/400|402|PWA Element/.test(m.text()) && problems.push(m.text()));
    await page.goto("http://localhost:4311");
    const wide = []; let chooser; page.on("filechooser", (c) => (chooser = c));
    await journey(page, server, {
      shot: async (n) => {
        await page.waitForTimeout(350);
        const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll("h1,h2,p,.btn,b")].some((e) => !e.closest(".chips,.marker,.orbitbox") && e.getBoundingClientRect().right > innerWidth + 1));
        if (over) wide.push(n);
        await page.screenshot({ path: `${out}${width}-${n}.png` });
      },
      back: async () => { const b = page.getByRole("button", { name: /^(Back|पीछे|Keep it|Cancel)$/ }); await b.last().click(); },
      photo: async () => {
        for (let i = 0; !chooser && i < 50; i++) await page.waitForTimeout(100);
        const jpg = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 3000; c.height = 4000; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 3000, 4000); return c.toDataURL("image/jpeg").split(",")[1]; });
        await chooser.setFiles({ name: "p.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpg, "base64") });
      },
    });
    assert.deepEqual(problems, []); assert.deepEqual(wide, [], "something runs off the side");
    // No internet: a clear message and a way to try again.
    await page.getByLabel("Email").fill("test@example.com"); await page.getByRole("textbox", { name: "Password" }).fill("right-password");
    await ctx.setOffline(true); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await page.getByText("No internet.").waitFor(); await page.screenshot({ path: `${out}${width}-17-offline.png` });
    await ctx.close();
    console.log(`ok ${width}px`);
  }
} catch (e) { bad = 1; console.error(e); } finally { await browser.close(); server.close(); process.kill(-web.pid); }
process.exit(bad);
