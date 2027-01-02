/**
 * On a real Android system (emulator): the real test app starts, reaches the real
 * sign-in service and refuses a wrong password; then the same app pointed at a
 * pretend server goes through the whole walk, camera included.
 */
import { _android as android } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import assert from "node:assert/strict";
import { startMock } from "./mock-server.mjs";
import { journey } from "./journey.mjs";

const PKG = "com.readmyreport.app.test", out = "test-output/";
mkdirSync(out, { recursive: true });
const adb = (...a) => execFileSync("adb", a, { maxBuffer: 64e6 });
const sh = (...a) => adb("shell", ...a).toString();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => writeFileSync(`${out}${n}.png`, adb("exec-out", "screencap", "-p"));
const ui = () => { try { sh("uiautomator", "dump", "/sdcard/u.xml"); return sh("cat", "/sdcard/u.xml"); } catch { return ""; } };
/** Press something in another app (the camera) by its id or words. */
function press(re) {
  for (const node of ui().match(/<node [^>]*>/g) ?? []) {
    if (!re.test(node)) continue;
    const b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(node);
    if (b) { sh("input", "tap", String((+b[1] + +b[3]) >> 1), String((+b[2] + +b[4]) >> 1)); return true; }
  }
  return false;
}
async function open(apk) {
  adb("install", "-r", "-g", apk);
  sh("pm", "clear", PKG);
  sh("am", "start", "-W", "-n", `${PKG}/com.readmyreport.app.MainActivity`);
  // A late "app was replaced" message from the install can close it once; a crash is still caught below.
  await wait(4000);
  let pid = ""; try { pid = sh("pidof", PKG).trim(); } catch { /* not running */ }
  if (!pid) { console.log("started again after install"); sh("am", "start", "-W", "-n", `${PKG}/com.readmyreport.app.MainActivity`); }
  const [device] = await android.devices();
  device.setDefaultTimeout(60000);
  const page = await (await device.webView({ pkg: PKG })).page();
  page.setDefaultTimeout(25000);
  page.on("console", (m) => /^photo:/.test(m.text()) && console.log("PHOTO", m.text()));
  return { device, page };
}

// A stuck phone must fail, not run for hours.
setTimeout(() => { console.error("Error: the phone test got stuck"); try { shot("stuck"); } catch { /* best effort */ } process.exit(1); }, 14 * 60000).unref();

let failed = 0;
const server = await startMock();
try {
  sh("settings", "put", "global", "window_animation_scale", "0");
  sh("locale", "list").slice(0, 1);
} catch { /* not every version has it */ }
// The emulator's own home screen sometimes freezes; its pop-up would swallow our key presses.
try { sh("settings", "put", "global", "hide_error_dialogs", "1"); } catch { /* not every version has it */ }
for (let i = 0; i < 5 && /isn't responding|isn&apos;t responding|keeps stopping/.test(ui()); i++) { press(/text="(Wait|Close app)"/); await wait(3000); }
const engine = +(/Current WebView package.*\([\w.]+, (\d+)\./.exec(sh("dumpsys", "webviewupdate"))?.[1] ?? 999);
console.log("browser engine:", engine);
if (engine < 95) {
  // An outdated phone must say what to do, never show a blank page.
  adb("install", "-r", "-g", "apk/ReadMyReport-test.apk");
  sh("am", "start", "-W", "-n", `${PKG}/com.readmyreport.app.MainActivity`);
  let seen = "";
  for (let i = 0; i < 20 && !/Update your phone/.test(seen); i++) { await wait(3000); seen = ui(); }
  shot("outdated-phone");
  failed = /Update your phone/.test(seen) ? 0 : 1;
  console.log(failed ? "Error: no update message" : "outdated phone ok");
} else try {
  // 1. The app that people install.
  let { device, page } = await open("apk/ReadMyReport-test.apk");
  await page.getByText("Welcome to ReadMyReport").waitFor();
  await page.getByLabel("Email").fill("nobody-app-test@example.com");
  await page.getByRole("textbox", { name: "Password" }).fill("not-a-real-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByText("That email or password is not right.").waitFor();
  await wait(800); shot("real-01-wrong-password");
  const dump = sh("dumpsys", "package", PKG);
  const asked = [...new Set((dump.match(/requested permissions:([\s\S]*?)install permissions:/)?.[1] ?? "").match(/[\w.]+permission[\w.]*/gi) ?? [])];
  console.log("permissions:", asked.join(", "), "| target:", /targetSdk=(\d+)/.exec(dump)?.[1]);
  assert.ok(!asked.some((p) => /CAMERA|STORAGE|LOCATION|CONTACTS|RECORD_AUDIO|READ_MEDIA/.test(p)), "asks for more than it needs");
  assert.ok(!/ALLOW_BACKUP/.test(dump), "backup must be off");
  await device.close();

  // 2. The full walk.
  ({ device, page } = await open("apk/mock.apk"));
  await journey(page, server, {
    shot: async (n) => { await wait(500); shot(n); },
    // Let the keyboard finish closing first: Android gives it the first Back press.
    back: async () => { await wait(900); sh("input", "keyevent", "4"); await wait(700); },
    photo: async () => {
      await wait(4000); shot("camera");
      for (let i = 0; i < 12; i++) {
        if (press(/resource-id="[^"]*(done_button|btn_done)"|content-desc="Done"/i)) break;
        if (!press(/text="(NEXT|Next|OK|Allow|ALLOW|While using the app|Got it|GOT IT|CONFIRM|DENY|Deny)"/)) press(/resource-id="[^"]*shutter_button"|content-desc="(Shutter|Take photo)"/);
        await wait(2500);
      }
      await wait(1500);
    },
  });
  await wait(500);
  // The camera's temporary copy must be gone.
  const left = sh("run-as", PKG, "find", "cache", "files", "-type", "f").split("\n").filter((f) => /\.(jpe?g|png|pdf)$/i.test(f) && !/WebView/i.test(f));
  let outside = "";
  try { outside = sh("find", `/sdcard/Android/data/${PKG}`, "/sdcard/Pictures", "-type", "f"); } catch { /* nothing there */ }
  left.push(...outside.split("\n").filter((f) => /\.(jpe?g|png|pdf)$/i.test(f)));
  assert.deepEqual(left, [], "a photo or PDF was left on the phone");
  const log = adb("logcat", "-d").toString();
  assert.ok(!/ANR in com\.readmyreport/.test(log), "the app froze");
  assert.ok(!/FATAL EXCEPTION[\s\S]{0,300}readmyreport/.test(log), "the app crashed");
  const leak = log.split("\n").filter((l) => /Hemoglobin|what your result means|right-password|test@example\.com/.test(l));
  assert.deepEqual(leak, [], "health data or sign-in details in the phone's log");
  console.log("phone walk ok");
  await device.close();

  // 3. The Play version. It is locked against inspection, so use it like a person would.
  const PLAY = "com.readmyreport.app";
  adb("install", "-r", "apk/release-check.apk");
  sh("am", "start", "-W", "-n", `${PLAY}/${PLAY}.MainActivity`);
  const until = async (re, what) => { for (let i = 0; i < 25; i++) { if (re.test(ui())) return; await wait(1500); } throw new Error(`Play version: no ${what}`); };
  await until(/Welcome to ReadMyReport/, "sign-in screen");
  assert.ok(press(/class="android.widget.EditText"[^>]*password="false"/), "email box"); await wait(1200);
  sh("input", "text", "nobody-app-test@example.com");
  assert.ok(press(/class="android.widget.EditText"[^>]*password="true"/), "password box"); await wait(1200);
  sh("input", "text", "not-a-real-password");
  sh("input", "keyevent", "KEYCODE_ENTER");
  await until(/That email or password is not right/, "answer from the sign-in service");
  shot("play-01-wrong-password");
  const play = sh("dumpsys", "package", PLAY);
  assert.ok(!/DEBUGGABLE/.test(play.match(/flags=\[[^\]]*\]/)?.[0] ?? ""), "the Play version must not be open to inspection");
  console.log("phone walk play version ok", /versionCode=(\d+)/.exec(play)?.[1]);
} catch (e) {
  failed = 1;
  console.error(e);
  try { console.log(adb("logcat", "-d").toString().split("\n").filter((l) => /FATAL|AndroidRuntime|Force stopping|Killing .*readmyreport|IONCAMR|BitmapFactory|ExifInterface|skia|OutOfMemory|FileNotFound|EACCES|am_proc_died|am_kill|lowmemorykiller/i.test(l)).slice(-40).map((l) => "LOG " + l).join("\n")); } catch { /* best effort */ }
  try { shot("failed"); writeFileSync(`${out}failed.xml`, ui()); writeFileSync(`${out}logcat.txt`, adb("logcat", "-d", "-t", "3000")); } catch { /* best effort */ }
}
// Small copies of the (made-up) screens in the build log, so they can be looked at from there.
for (const f of readdirSync(out).filter((x) => x.endsWith(".png")).sort()) {
  try {
    const jpg = (await sharp(out + f).resize(360).jpeg({ quality: 55 }).toBuffer()).toString("base64");
    console.log(`SHOT ${f} ${jpg}`);
  } catch { /* no picture tool */ }
}
server.close();
process.exit(failed);
