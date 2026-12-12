#!/usr/bin/env node
// AI Unfiltered YouTube uploader (copy of the ReadMyReport uploader) — free, official YouTube Data API v3.
// No npm installs: needs only Node 18+ (built-in fetch).
//
// Secrets stay OUTSIDE the repo:
//   ~/yt_client.json        OAuth client (Desktop app) downloaded from Google Cloud
//   ~/.aiu_yt_token.json    sign-in token, written by this script
//   yt_config.json          the AI Unfiltered channel ID, saved on first sign-in
//
// Commands (run from Git Bash in this folder):
//   node yt_upload.mjs selftest            sign in (first time), check + save channel, list playlists,
//                                          create the season playlist if missing (no test video)
//   node yt_upload.mjs whoami              show the signed-in channel
//   node yt_upload.mjs playlists           list the channel's playlists with their ids
//   node yt_upload.mjs upload jobs.json    upload every video in a job file (see README.md)
//   node yt_upload.mjs status VIDEO_ID     show a video's privacy and processing status
//   node yt_upload.mjs fix-all [PLAYLIST]  every channel video: set AI label + add to playlist (keeps schedule)
//   node yt_upload.mjs thumb ID img.png    set a video's thumbnail
//   node yt_upload.mjs publish ID [ID…]     make scheduled/private videos public now (AI label kept)
//   job fields: key, thumbnail (path), description may use {{url:<key>}} = link of another video in the job
//   node yt_upload.mjs stats [DAYS]        free analytics (YouTube Analytics API): last DAYS (default 28),
//                                          per-video table, YPP progress; saves yt/stats_result.json

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOME = os.homedir();
const CLIENT_FILE = process.env.RMR_YT_CLIENT || path.join(HOME, "yt_client.json");
const TOKEN_FILE = process.env.RMR_YT_TOKEN || path.join(HOME, ".aiu_yt_token.json");
const CHANNEL_TITLE = "AI Unfiltered";
const SEASON_PLAYLIST = "30 Days to Make AI Useful at Work";
const CONFIG_FILE = process.env.AIU_YT_CONFIG || path.join(path.dirname(fileURLToPath(import.meta.url)), "yt_config.json");
function readConfig() { try { return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch { return {}; } }
let EXPECTED_CHANNEL = process.env.RMR_YT_CHANNEL || readConfig().channelId || "";

// Overridable only for the offline mock test.
const AUTH_URL = process.env.RMR_AUTH_URL || "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = process.env.RMR_TOKEN_URL || "https://oauth2.googleapis.com/token";
const API = process.env.RMR_API_BASE || "https://www.googleapis.com/youtube/v3";
const UPLOAD_API = process.env.RMR_UPLOAD_BASE || "https://www.googleapis.com/upload/youtube/v3";
const ANALYTICS_API = process.env.RMR_ANALYTICS_BASE || "https://youtubeanalytics.googleapis.com/v2";
const ANALYTICS_SCOPE = "https://www.googleapis.com/auth/yt-analytics.readonly";
const SCOPE = "https://www.googleapis.com/auth/youtube " + ANALYTICS_SCOPE;
let NEED_ANALYTICS = false; // set by the stats command: forces one new sign-in if the saved token lacks the analytics scope

const die = (msg) => { console.error("\n✖ " + msg + "\n"); process.exit(1); };

// ---------- OAuth ----------
function loadClient() {
  if (!fs.existsSync(CLIENT_FILE)) die(`OAuth client file not found: ${CLIENT_FILE}\n  Download it from Google Cloud > Google Auth Platform > Clients and save it there.`);
  let j;
  try { j = JSON.parse(fs.readFileSync(CLIENT_FILE, "utf8")); } catch { die(`${CLIENT_FILE} is not valid JSON.`); }
  const c = j.installed || j.web;
  if (!c?.client_id || !c?.client_secret) die(`${CLIENT_FILE} has no client_id/client_secret. Use the "Desktop app" client JSON.`);
  if (!j.installed) die(`${CLIENT_FILE} is not a "Desktop app" client. Create a Desktop app client and download its JSON.`);
  return c;
}

function saveToken(t) {
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(t, null, 2), { mode: 0o600 });
}

function openBrowser(url) {
  try {
    if (process.platform === "win32") spawn("rundll32", ["url.dll,FileProtocolHandler", url], { detached: true, stdio: "ignore" }).unref();
    else if (process.platform === "darwin") spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    else spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).on("error", () => {}).unref();
  } catch { /* the URL is printed anyway */ }
}

async function tokenRequest(params) {
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

async function signIn(client) {
  const verifier = crypto.randomBytes(48).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const state = crypto.randomBytes(16).toString("hex");

  const { code, redirectUri } = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, "http://127.0.0.1");
      if (u.pathname !== "/cb") { res.writeHead(404); res.end(); return; }
      const err = u.searchParams.get("error");
      const ok = !err && u.searchParams.get("state") === state && u.searchParams.get("code");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(ok ? "<h2>Signed in. You can close this tab and go back to Git Bash.</h2>"
                 : `<h2>Sign-in failed: ${err || "bad state"}. Go back to Git Bash.</h2>`);
      server.close();
      if (ok) resolve({ code: u.searchParams.get("code"), redirectUri });
      else reject(new Error(err ? `Google returned: ${err}` : "State mismatch — try again."));
    });
    let redirectUri;
    server.listen(0, "127.0.0.1", () => {
      redirectUri = `http://127.0.0.1:${server.address().port}/cb`;
      const url = `${AUTH_URL}?` + new URLSearchParams({
        client_id: client.client_id, redirect_uri: redirectUri, response_type: "code",
        scope: SCOPE, access_type: "offline", prompt: "consent select_account",
        code_challenge: challenge, code_challenge_method: "S256", state,
      });
      console.log("\nOpening your browser to sign in to Google...");
      console.log("If it doesn't open, paste this link into Chrome:\n\n" + url + "\n");
      console.log("IMPORTANT: when Google asks which account/channel, pick the AI Unfiltered channel.");
      console.log('If you see "Google hasn\'t verified this app": click Advanced > Go to ReadMyReport Uploader.\n');
      if (!process.env.RMR_NO_BROWSER) openBrowser(url);
    });
    setTimeout(() => { server.close(); reject(new Error("Timed out waiting for sign-in (5 min).")); }, 5 * 60 * 1000).unref();
  });

  const r = await tokenRequest({
    code, client_id: client.client_id, client_secret: client.client_secret,
    redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: verifier,
  });
  if (!r.ok || !r.j.access_token) die(`Token exchange failed (${r.status}): ${JSON.stringify(r.j)}`);
  if (!r.j.refresh_token) die("Google didn't return a refresh token. Run: rm ~/.aiu_yt_token.json  and try again.");
  const t = { scope: r.j.scope || SCOPE, refresh_token: r.j.refresh_token, access_token: r.j.access_token, expires_at: Date.now() + (r.j.expires_in - 60) * 1000 };
  saveToken(t);
  console.log("✔ Signed in. Token saved to " + TOKEN_FILE);
  return t;
}

async function accessToken() {
  const client = loadClient();
  let t = null;
  if (fs.existsSync(TOKEN_FILE)) { try { t = JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8")); } catch { t = null; } }
  if (t?.refresh_token && NEED_ANALYTICS && !(t.scope || "").includes("yt-analytics")) {
    console.log("Analytics needs one more Google sign-in (read-only YouTube Analytics). Pick the AI Unfiltered channel again.");
    t = null;
  }
  if (!t?.refresh_token) t = await signIn(client);
  if (t.access_token && t.expires_at > Date.now()) return t.access_token;
  const r = await tokenRequest({
    client_id: client.client_id, client_secret: client.client_secret,
    refresh_token: t.refresh_token, grant_type: "refresh_token",
  });
  if (!r.ok) {
    if (r.j.error === "invalid_grant") {
      fs.rmSync(TOKEN_FILE, { force: true });
      console.log("Saved sign-in expired or was revoked — signing in again.");
      return accessToken();
    }
    die(`Token refresh failed (${r.status}): ${JSON.stringify(r.j)}`);
  }
  t.access_token = r.j.access_token;
  t.expires_at = Date.now() + (r.j.expires_in - 60) * 1000;
  saveToken(t);
  return t.access_token;
}

// ---------- API helpers ----------
async function api(method, url, { body, headers = {} } = {}) {
  const tok = await accessToken();
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${tok}`, ...(body && typeof body === "string" ? { "Content-Type": "application/json" } : {}), ...headers },
    body,
  });
  const text = await r.text();
  let j = null; try { j = text ? JSON.parse(text) : null; } catch { j = { raw: text }; }
  if (!r.ok) {
    const reason = j?.error?.errors?.[0]?.reason || j?.error?.status || "";
    const msg = j?.error?.message || text;
    const e = new Error(`${method} ${url.split("?")[0]} → ${r.status} ${reason}: ${msg}`);
    e.status = r.status; e.reason = reason;
    throw e;
  }
  return { j, headers: r.headers };
}

async function myChannel() {
  const { j } = await api("GET", `${API}/channels?part=snippet&mine=true`);
  const c = j?.items?.[0];
  if (!c) die("This Google sign-in has no YouTube channel. Run: rm ~/.aiu_yt_token.json  then sign in again and pick the AI Unfiltered channel.");
  return { id: c.id, title: c.snippet.title };
}

async function requireExpectedChannel() {
  const c = await myChannel();
  if (!EXPECTED_CHANNEL && c.title === CHANNEL_TITLE) {
    EXPECTED_CHANNEL = c.id;
    fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...readConfig(), channelId: c.id, title: c.title }, null, 2));
    console.log(`  ✔ Saved channel ID ${c.id} to yt_config.json`);
  }
  if (c.id !== EXPECTED_CHANNEL) {
    die(`Signed in to the wrong channel: "${c.title}" (${c.id}).\n  Run: rm ~/.aiu_yt_token.json  then run again and pick the AI Unfiltered channel.`);
  }
  return c;
}

async function listPlaylists() {
  const out = [];
  let pageToken = "";
  do {
    const { j } = await api("GET", `${API}/playlists?part=snippet,status&mine=true&maxResults=50${pageToken ? "&pageToken=" + pageToken : ""}`);
    for (const p of j.items || []) out.push({ id: p.id, title: p.snippet.title, privacy: p.status?.privacyStatus });
    pageToken = j.nextPageToken || "";
  } while (pageToken);
  return out;
}

async function videoStatus(id) {
  const { j } = await api("GET", `${API}/videos?part=status,snippet,processingDetails&id=${encodeURIComponent(id)}`);
  return j?.items?.[0] || null;
}

// ---------- Upload ----------
function validateJob(v, i) {
  const where = `video #${i + 1}${v.title ? ` ("${v.title}")` : ""}`;
  if (!v.file) die(`${where}: "file" is missing.`);
  if (!v.title || v.title.length > 100 || /[<>]/.test(v.title)) die(`${where}: title must be 1–100 characters without < or >.`);
  if ((v.description || "").length > 5000 || /[<>]/.test(v.description || "")) die(`${where}: description must be ≤5000 characters without < or >.`);
  const tagLen = (v.tags || []).reduce((n, t) => n + t.length + (t.includes(" ") ? 2 : 0) + 1, 0);
  if (tagLen > 500) die(`${where}: tags are ${tagLen} characters; YouTube allows 500.`);
  if (v.publishAt) {
    const d = new Date(v.publishAt);
    if (isNaN(d)) die(`${where}: publishAt is not a valid date.`);
    if (d.getTime() < Date.now() + 15 * 60 * 1000) die(`${where}: publishAt must be at least 15 minutes in the future.`);
  }
  if (!["public", "private", "unlisted"].includes(v.privacy || "private")) die(`${where}: privacy must be public, private or unlisted.`);
  if (v.publishAt && (v.privacy || "private") !== "private") die(`${where}: a scheduled video must have privacy "private" (YouTube makes it public at publishAt).`);
}

async function uploadOne(v, baseDir) {
  const file = path.resolve(baseDir, v.file);
  if (!fs.existsSync(file)) die(`File not found: ${file}`);
  const size = fs.statSync(file).size;

  const resource = {
    snippet: {
      title: v.title,
      description: v.description || "",
      tags: v.tags || [],
      categoryId: String(v.categoryId || "27"), // 27 = Education
      ...(v.language ? { defaultLanguage: v.language, defaultAudioLanguage: v.language } : {}),
    },
    status: {
      privacyStatus: v.publishAt ? "private" : (v.privacy || "private"),
      ...(v.publishAt ? { publishAt: new Date(v.publishAt).toISOString() } : {}),
      selfDeclaredMadeForKids: false,
      containsSyntheticMedia: v.containsSyntheticMedia !== false, // AI label ON by default
      embeddable: true,
      license: "youtube",
    },
  };

  console.log(`\n▶ Uploading "${v.title}" (${(size / 1048576).toFixed(1)} MB)...`);
  const start = await api("POST", `${UPLOAD_API}/videos?uploadType=resumable&part=snippet,status`, {
    body: JSON.stringify(resource),
    headers: { "X-Upload-Content-Length": String(size), "X-Upload-Content-Type": "video/mp4" },
  });
  const session = start.headers.get("location");
  if (!session) die("YouTube didn't return an upload session URL.");

  const tok = await accessToken();
  const put = await fetch(session, {
    method: "PUT",
    headers: { Authorization: `Bearer ${tok}`, "Content-Type": "video/mp4" },
    body: fs.readFileSync(file),
  });
  const pj = await put.json().catch(() => ({}));
  if (!put.ok || !pj.id) die(`Upload failed (${put.status}): ${JSON.stringify(pj).slice(0, 500)}`);
  const id = pj.id;
  console.log(`  ✔ Uploaded: https://youtu.be/${id}`);

  if (v.playlistId) {
    try {
      await api("POST", `${API}/playlistItems?part=snippet`, {
        body: JSON.stringify({ snippet: { playlistId: v.playlistId, resourceId: { kind: "youtube#video", videoId: id } } }),
      });
      console.log("  ✔ Added to playlist");
    } catch (e) { console.log("  ⚠ Could not add to playlist: " + e.message); }
  }

  const s = await videoStatus(id);
  const got = { ...(s?.status || {}), containsSyntheticMedia: !!pj?.status?.containsSyntheticMedia };
  const wanted = resource.status.privacyStatus;
  const locked = got.privacyStatus === "private" && wanted !== "private";
  console.log(`  privacy: ${got.privacyStatus}${got.publishAt ? `, goes public ${new Date(got.publishAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST` : ""}, AI label: ${got.containsSyntheticMedia ? "yes" : "no"}`);
  if (locked) console.log("  ⚠ YouTube forced this video to PRIVATE — uploads from this Google project are locked until it passes YouTube's API audit.");
  if (v.thumbnail) {
    const tf = path.resolve(baseDir, v.thumbnail);
    if (!fs.existsSync(tf)) console.log(`  ⚠ Thumbnail not found: ${tf}`);
    else {
      try {
        await api("POST", `${UPLOAD_API}/thumbnails/set?videoId=${id}`, { body: fs.readFileSync(tf), headers: { "Content-Type": tf.endsWith(".png") ? "image/png" : "image/jpeg" } });
        console.log("  ✔ Thumbnail set");
      } catch (e) { console.log("  ⚠ Thumbnail failed (rerun later with: node yt_upload.mjs thumb " + id + " " + v.thumbnail + "): " + e.message); }
    }
  }
  return { id, url: `https://youtu.be/${id}`, privacy: got.privacyStatus, publishAt: got.publishAt || null, ai: !!got.containsSyntheticMedia, locked };
}

// ---------- Fix existing videos: AI label + playlist ----------
async function channelUploads() {
  const { j } = await api("GET", `${API}/channels?part=contentDetails&mine=true`);
  const upl = j?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!upl) die("Could not find the channel's uploads list.");
  return playlistVideoIds(upl);
}

async function playlistVideoIds(playlistId) {
  const ids = [];
  let pageToken = "";
  do {
    const { j } = await api("GET", `${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}${pageToken ? "&pageToken=" + pageToken : ""}`);
    for (const it of j.items || []) ids.push(it.contentDetails.videoId);
    pageToken = j.nextPageToken || "";
  } while (pageToken);
  return ids;
}

async function setAiLabel(v) {
  // videos.update replaces the whole status part — copy every current value so nothing
  // (publishAt, privacy, kids setting) is lost.
  const s = v.status;
  const status = {
    privacyStatus: s.privacyStatus,
    embeddable: s.embeddable,
    license: s.license,
    publicStatsViewable: s.publicStatsViewable,
    selfDeclaredMadeForKids: s.selfDeclaredMadeForKids ?? s.madeForKids ?? false,
    containsSyntheticMedia: true,
    ...(s.publishAt ? { publishAt: s.publishAt } : {}),
  };
  const { j } = await api("PUT", `${API}/videos?part=status`, { body: JSON.stringify({ id: v.id, status }) });
  return !!j?.status?.containsSyntheticMedia; // videos.list never returns this field; only write responses echo it
}

async function cmdFixAll(playlistId) {
  await requireExpectedChannel();
  if (!playlistId) {
    const pls = await listPlaylists();
    if (pls.length !== 1) die(`Found ${pls.length} playlists — pass one: node yt_upload.mjs fix-all PLAYLIST_ID`);
    playlistId = pls[0].id;
  }
  const inPlaylist = new Set(await playlistVideoIds(playlistId));
  const ids = await channelUploads();
  console.log(`Checking ${ids.length} videos...`);
  const rows = [];
  for (const id of ids) {
    const v = await videoStatus(id);
    if (!v) continue;
    const title = v.snippet.title;
    if (/^TEST upload/i.test(title)) { console.log(`• skip test video: ${id}`); continue; }
    const before = { privacy: v.status.privacyStatus, publishAt: v.status.publishAt || null };
    let ai = false;
    try { ai = await setAiLabel(v); } catch (e) { console.log(`  ⚠ ${id} AI label failed: ${e.message}`); }
    let pl = inPlaylist.has(id);
    if (!pl) {
      try {
        await api("POST", `${API}/playlistItems?part=snippet`, { body: JSON.stringify({ snippet: { playlistId, resourceId: { kind: "youtube#video", videoId: id } } }) });
        pl = true;
      } catch (e) { console.log(`  ⚠ ${id} playlist add failed: ${e.message}`); }
    }
    const after = await videoStatus(id);
    const keptSchedule = after.status.privacyStatus === before.privacy && (after.status.publishAt || null) === before.publishAt;
    rows.push({ id, title, ai, playlist: pl, privacy: after.status.privacyStatus, publishAt: after.status.publishAt || null, keptSchedule });
    console.log(`${ai ? "✔" : "✖"} AI  ${pl ? "✔" : "✖"} playlist  ${keptSchedule ? "" : "⚠ SCHEDULE CHANGED  "}${after.status.privacyStatus}  ${title}`);
  }
  fs.writeFileSync(path.join(HERE, "fixall_result.json"), JSON.stringify(rows, null, 2));
  console.log("\nSaved: marketing/video/yt/fixall_result.json\nTell Claude: fix-all done");
}

// ---------- Commands ----------
async function createPlaylist(title, description) {
  const { j } = await api("POST", `${API}/playlists?part=snippet,status`, {
    body: JSON.stringify({ snippet: { title, description, defaultLanguage: "en" }, status: { privacyStatus: "public" } }),
  });
  return { id: j.id, title: j.snippet?.title, privacy: j.status?.privacyStatus };
}

async function cmdSelftest() {
  console.log("1/3 Signing in...");
  await accessToken();
  console.log("2/3 Checking channel...");
  const c = await requireExpectedChannel();
  console.log(`  ✔ Channel: ${c.title} (${c.id})`);
  console.log("3/3 Playlists:");
  let pls = await listPlaylists();
  let season = pls.find(p => p.title === SEASON_PLAYLIST);
  if (!season) {
    season = await createPlaylist(SEASON_PLAYLIST, "One AI lesson a day, in order. Each day: one real concept, one interactive check, one small task. Start at Day 1. Free practice lab: https://usdvisionai.com/academy?utm_source=youtube&utm_medium=playlist&utm_campaign=ai_unfiltered");
    console.log(`  ✔ Created playlist: ${season.title} (${season.id})`);
    pls = [...pls, season];
  }
  for (const p of pls) console.log(`  ${p.id}  ${p.title}  [${p.privacy}]`);
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...readConfig(), seasonPlaylistId: season.id }, null, 2));
  const report = { channel: c, playlists: pls, seasonPlaylistId: season.id, verdict: "OK" };
  fs.writeFileSync(path.join(HERE, "selftest_result.json"), JSON.stringify(report, null, 2));
  console.log("\n================ RESULT ================");
  console.log("✔ Signed in to AI Unfiltered. Channel and playlist saved in yt/yt_config.json");
  console.log("Tell Claude: selftest done");
}

// Videos from the other job files in the same folder (so a Short can link to a long video uploaded in an earlier batch).
function otherBatches(jp) {
  const dir = path.dirname(jp), out = [];
  for (const f of fs.readdirSync(dir)) {
    if (!/^batch_.*\.json$/.test(f) || /_result\.json$/.test(f) || path.join(dir, f) === jp) continue;
    try { const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); out.push(...(Array.isArray(j) ? j : j.videos || [])); } catch {}
  }
  return out;
}

// Make scheduled/private videos public right now (keeps AI label, kids setting, licence).
async function cmdPublish(ids) {
  if (!ids.length) die("Usage: node yt_upload.mjs publish VIDEO_ID [VIDEO_ID ...]");
  await requireExpectedChannel();
  for (const raw of ids) {
    const id = raw.replace(/^https?:\/\/youtu\.be\//, "");
    const { j } = await api("GET", `${API}/videos?part=status,snippet&id=${id}`);
    const v = j.items?.[0];
    if (!v) { console.log(`✖ ${id}: not found on this channel`); continue; }
    const st = v.status;
    const status = { privacyStatus: "public", embeddable: st.embeddable, license: st.license, publicStatsViewable: st.publicStatsViewable,
      selfDeclaredMadeForKids: st.selfDeclaredMadeForKids ?? st.madeForKids ?? false, containsSyntheticMedia: true };
    const { j: u } = await api("PUT", `${API}/videos?part=status`, { body: JSON.stringify({ id, status }) });
    const ok = u?.status?.privacyStatus === "public";
    console.log(`${ok ? "✔ Public now" : "✖ Still " + u?.status?.privacyStatus}: ${v.snippet.title}  https://youtu.be/${id}`);
    if (!ok) console.log("  YouTube kept it private. If it says 'locked', the upload app needs Google's audit; make it public in YouTube Studio instead.");
  }
}

async function cmdUpload(jobPath) {
  if (!jobPath) die("Usage: node yt_upload.mjs upload jobs.json");
  const jp = path.resolve(jobPath);
  if (!fs.existsSync(jp)) die(`Job file not found: ${jp}`);
  const job = JSON.parse(fs.readFileSync(jp, "utf8"));
  const list = Array.isArray(job) ? job : job.videos;
  if (!Array.isArray(list) || !list.length) die("Job file has no videos.");
  list.forEach(validateJob);
  await requireExpectedChannel();
  const results = [];
  for (const v of list) {
    if (v.done) { console.log(`\n• Skipping (already uploaded): ${v.title}`); continue; }
    const missing = [];
    v.description = (v.description || "").replace(/\{\{url:([\w-]+)\}\}/g, (m, k) => {
      const src = list.find(x => x.key === k) || otherBatches(jp).find(x => x.key === k && x.done);
      if (src?.done) return src.done;
      missing.push(k); return m;
    });
    if (missing.length) { console.log(`\n✖ "${v.title}": its description links to ${missing.join(", ")}, which is not uploaded yet. Skipping; rerun after it uploads.`); continue; }
    try {
      const r = await uploadOne(v, path.dirname(jp));
      v.done = r.url; results.push({ title: v.title, ...r });
      fs.writeFileSync(jp, JSON.stringify(job, null, 2)); // mark progress so a rerun never uploads twice
    } catch (e) {
      if (e.reason === "quotaExceeded" || e.reason === "uploadLimitExceeded") {
        console.log(`\n✖ YouTube daily limit reached (${e.reason}). Rerun tomorrow — finished videos are skipped.`);
        break;
      }
      throw e;
    }
  }
  const outFile = jp.replace(/\.json$/, "") + "_result.json";
  fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
  console.log(`\nDone. ${results.length} uploaded. Results: ${outFile}`);
}

// ---------- Free analytics (YouTube Analytics API) ----------
const ymd = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
async function report(params) {
  const q = new URLSearchParams({ ids: "channel==MINE", ...params });
  const { j } = await api("GET", `${ANALYTICS_API}/reports?${q}`);
  const cols = (j.columnHeaders || []).map(h => h.name);
  return (j.rows || []).map(r => Object.fromEntries(r.map((v, i) => [cols[i], v])));
}

async function cmdStats(daysArg) {
  NEED_ANALYTICS = true;
  const days = Math.max(1, parseInt(daysArg || "28", 10) || 28);
  const c = await requireExpectedChannel();
  const end = ymd(new Date()), start = ymd(daysAgo(days)), yearStart = ymd(daysAgo(365));
  const M = "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost";

  const { j: ch } = await api("GET", `${API}/channels?part=statistics&id=${c.id}`);
  const st = ch?.items?.[0]?.statistics || {};
  const subs = Number(st.subscriberCount || 0);

  const period = (await report({ startDate: start, endDate: end, metrics: M }))[0] || {};

  // YPP counts public watch hours of long videos only (Shorts-feed views don't count).
  let longMin = null, shortsViews = null, split = "creatorContentType";
  try {
    const rows = await report({ startDate: yearStart, endDate: end, metrics: "views,estimatedMinutesWatched", dimensions: "creatorContentType" });
    longMin = rows.filter(r => r.creatorContentType !== "SHORTS").reduce((n, r) => n + Number(r.estimatedMinutesWatched || 0), 0);
    shortsViews = rows.filter(r => r.creatorContentType === "SHORTS").reduce((n, r) => n + Number(r.views || 0), 0);
  } catch (e) {
    split = "total (content-type split unavailable: " + e.message.slice(0, 80) + ")";
    const r = (await report({ startDate: yearStart, endDate: end, metrics: "estimatedMinutesWatched" }))[0] || {};
    longMin = Number(r.estimatedMinutesWatched || 0);
  }
  const watchHours = +(longMin / 60).toFixed(1);

  const vids = await report({ startDate: start, endDate: end, metrics: M, dimensions: "video", sort: "-views", maxResults: "50" });
  const titles = {};
  for (let i = 0; i < vids.length; i += 50) {
    const ids = vids.slice(i, i + 50).map(v => v.video).join(",");
    if (!ids) continue;
    const { j } = await api("GET", `${API}/videos?part=snippet,contentDetails&id=${ids}`);
    for (const it of j.items || []) titles[it.id] = { title: it.snippet.title, duration: it.contentDetails?.duration, published: it.snippet.publishedAt };
  }
  const videos = vids.map(v => ({ id: v.video, ...(titles[v.video] || {}), views: v.views, watchMin: v.estimatedMinutesWatched,
    avgViewSec: v.averageViewDuration, avgViewPct: v.averageViewPercentage, subsGained: v.subscribersGained }));

  const deadline = new Date("2027-02-01T00:00:00+05:30");
  const daysLeft = Math.ceil((deadline - Date.now()) / 86400000);
  const ypp = { subscribers: subs, subsTarget: 1000, publicLongWatchHours12m: watchHours, hoursTarget: 4000, watchHoursBasis: split,
    shortsViews12m: shortsViews, deadline: "2027-02-01", daysLeft,
    subsPerDayNeeded: daysLeft > 0 ? +((1000 - subs) / daysLeft).toFixed(1) : null,
    hoursPerDayNeeded: daysLeft > 0 ? +((4000 - watchHours) / daysLeft).toFixed(1) : null };

  const out = { generatedAt: new Date().toISOString(), channel: c, window: { start, end, days },
    totals: { subscribers: subs, totalViews: Number(st.viewCount || 0), videoCount: Number(st.videoCount || 0) },
    period, videos, ypp, note: "Impressions and CTR are not in the YouTube Analytics API; read them in YouTube Studio. Data lags 1–3 days." };
  fs.writeFileSync(path.join(HERE, "stats_result.json"), JSON.stringify(out, null, 2));

  console.log(`\n${c.title} — last ${days} days (${start} → ${end})`);
  console.log(`  views ${period.views ?? 0} · watch ${((period.estimatedMinutesWatched ?? 0) / 60).toFixed(1)} h · avg view ${period.averageViewDuration ?? 0}s (${(+(period.averageViewPercentage ?? 0)).toFixed(0)}%) · subs +${period.subscribersGained ?? 0}/-${period.subscribersLost ?? 0}`);
  console.log(`YPP: ${subs}/1000 subs · ${watchHours}/4000 public long-video hours (12 m) · ${daysLeft} days to 1 Feb 2027`);
  for (const v of videos.slice(0, 10)) console.log(`  ${String(v.views).padStart(6)} views  ${(+v.avgViewPct || 0).toFixed(0).padStart(3)}%  ${v.title || v.id}`);
  console.log("\nSaved: yt/stats_result.json\nTell Claude: stats done");
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  try {
    if (cmd === "selftest") return await cmdSelftest();
    if (cmd === "whoami") { const c = await myChannel(); console.log(`${c.title} (${c.id})${c.id === EXPECTED_CHANNEL ? "  ✔ AI Unfiltered" : "  ✖ NOT the saved AI Unfiltered channel"}`); return; }
    if (cmd === "playlists") { for (const p of await listPlaylists()) console.log(`${p.id}  ${p.title}  [${p.privacy}]`); return; }
    if (cmd === "upload") return await cmdUpload(arg);
    if (cmd === "fix-all") return await cmdFixAll(arg);
    if (cmd === "stats") return await cmdStats(arg);
    if (cmd === "publish") return await cmdPublish(process.argv.slice(3));
    if (cmd === "thumb") { const tf = path.resolve(process.argv[4] || ""); if (!arg || !fs.existsSync(tf)) die("Usage: node yt_upload.mjs thumb VIDEO_ID image.png");
      await api("POST", `${UPLOAD_API}/thumbnails/set?videoId=${arg}`, { body: fs.readFileSync(tf), headers: { "Content-Type": tf.endsWith(".png") ? "image/png" : "image/jpeg" } }); console.log("✔ Thumbnail set"); return; }
    if (cmd === "status") { const s = await videoStatus(arg); console.log(JSON.stringify(s?.status || "not found", null, 2)); return; }
    console.log("Commands: selftest | whoami | playlists | upload jobs.json | status VIDEO_ID | fix-all [PLAYLIST] | stats [DAYS]");
  } catch (e) {
    die(e.message);
  }
}

main();
