/** A pretend sign-in service and report service with made-up reports, for tests only. */
import { createServer } from "node:http";

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = { id: "11111111-1111-4111-8111-111111111111", email: "test@example.com", aud: "authenticated", role: "authenticated", identities: [{}], app_metadata: {}, user_metadata: {} };
const session = () => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return { access_token: `${b64({ alg: "HS256" })}.${b64({ sub: USER.id, exp, role: "authenticated" })}.c2ln`, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user: USER };
};
const r = (name, value, unit, low, high, flag, system, extra = {}) => ({
  name, plainName: null, value, unit, low, high, flag, system,
  tone: flag.startsWith("critical") ? "critical" : flag === "normal" ? "good" : flag === "unparsed" ? "muted" : "warn",
  reason: flag === "unparsed" ? "no_range" : null, expected: null, page: 1, about: `${name}: what it is.`, meaning: flag === "normal" ? "" : `${name}: what your result means.`, limits: "", note: "", labNote: "", ...extra,
});
const RESULTS = [
  r("Hemoglobin", "11.2", "g/dL", 12, 15, "low", "blood-haemoglobin"), r("Vitamin D (25-OH)", "18", "ng/mL", 30, 100, "low", "vitamins-minerals"),
  r("LDL Cholesterol", "132", "mg/dL", null, 130, "borderline_high", "heart-cholesterol"), r("MCV", "84", "fL", 80, 100, "normal", "blood-haemoglobin"),
  r("TSH", "2.4", "mIU/L", 0.4, 4, "normal", "thyroid"), r("Creatinine", "0.8", "mg/dL", 0.6, 1.1, "normal", "kidney"),
  r("Platelet Count", "250", "10^3/µL", 150, 410, "normal", "blood-haemoglobin", { labNote: "Kindly correlate clinically." }),
  r("Estimated Average Glucose", "117", "mg/dL", null, null, "unparsed", "blood-sugar"),
];
const HI = (x) => ({ ...x, about: "यह क्या है, हिंदी में।", meaning: x.meaning && "आपके रिज़ल्ट का मतलब, हिंदी में।" });

export function startMock(port = 4310) {
  const s = { consents: { analysis: false, longitudinal_storage: false, email: false }, reports: [], questions: [], hindi: false, feedback: [], corrections: null, n: 0, limit: 0 };
  const full = (rep, lang) => {
    const results = rep.urgent ? [r("Potassium", "6.8", "mmol/L", 3.5, 5.1, "critical_high", "kidney"), ...RESULTS] : RESULTS;
    const out = results.filter((x) => x.tone === "warn" || x.tone === "critical").length, hi = lang === "hi" && s.hindi;
    return { id: rep.id, status: "complete", labName: rep.labName, date: rep.date, urgent: !!rep.urgent, counts: { total: results.length, within: results.filter((x) => x.tone === "good").length, outside: out, uncomparable: 1 }, results: hi ? results.map(HI) : results, questions: hi ? ["मेरा हीमोग्लोबिन 11.2 क्यों है?"] : ["My hemoglobin is 11.2. What could be the reason?", "When should I repeat these tests?"], language: hi ? "hi" : "en", needsLocalizing: lang === "hi" && !s.hindi };
  };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks), url = new URL(req.url, "http://x"), p = url.pathname, m = req.method;
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*, authorization, apikey, content-type, x-client-info, x-app-lang, x-supabase-api-version");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    const send = (o, code = 200) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    if (m === "OPTIONS") return res.writeHead(204).end();
    const body = () => JSON.parse(raw.toString() || "{}");
    if (p === "/auth/v1/token") return url.searchParams.get("grant_type") === "password" && body().password !== "right-password" ? send({ code: "invalid_credentials", message: "Invalid login credentials" }, 400) : send(session());
    if (p === "/auth/v1/signup") return send({ ...USER });
    if (p === "/auth/v1/user") return send(USER);
    if (p === "/auth/v1/logout") return res.writeHead(204).end();
    if (!p.startsWith("/api/app/")) return send({ error: "not_found" }, 404);
    if (!/^Bearer \S+\.\S+\.\S+$/.test(req.headers.authorization ?? "")) return send({ error: "unauthenticated" }, 401);
    const lang = req.headers["x-app-lang"], path = p.slice(8), id = path.split("/")[2], rep = s.reports.find((x) => x.id === id);
    if (path === "/me") return send({ email: USER.email, consents: s.consents });
    if (path === "/consent") { const { analysis, longitudinal_storage, email } = body(); s.consents = { analysis, longitudinal_storage, email }; return send({ consents: s.consents }); }
    if (path === "/reports" && m === "POST") {
      if (!s.consents.analysis) return send({ error: "consent_required" }, 403);
      if (s.limit) return send({ error: "report_limit_reached" }, 402);
      const text = raw.toString("latin1"), images = (text.match(/Content-Type: image\/jpeg/gi) ?? []).length, pdf = /%PDF-/.test(text);
      s.upload = { images, pdf, exif: /Exif\0\0/.test(text), bytes: raw.length };
      if (!images && !pdf) return send({ error: "Invalid upload: type" }, 415);
      const made = { id: `22222222-2222-4222-8222-${String(++s.n).padStart(12, "0")}`, labName: "Sample Lab", date: `2026-12-${20 + s.n}`, image: images > 0, polls: 0, confirmed: false, urgent: s.nextUrgent };
      s.reports.unshift(made);
      return send({ reportId: made.id }, 201);
    }
    if (path === "/reports") return send({ reports: s.reports.map((x) => ({ id: x.id, status: x.status ?? "complete", failureStage: null, labName: x.labName, date: x.date, isDocument: false, counts: { total: 8, within: 4, outside: 3 } })) });
    if (path.startsWith("/reports/")) {
      if (!rep) return send({ error: "not_found" }, 404);
      const act = path.split("/")[3];
      if (act === "confirm") { s.corrections = body().corrections; rep.confirmed = true; rep.polls = 0; return send({ status: "analyzing" }, 202); }
      if (act === "localize") { s.hindi = true; return send({ status: "ready" }); }
      if (act === "pdf") { res.writeHead(200, { "content-type": "application/pdf" }); return res.end("%PDF-1.4\n%%EOF"); }
      if (m === "DELETE") { s.reports = s.reports.filter((x) => x !== rep); return send({ deleted: true }); }
      const n = rep.polls++;
      if (n === 0) return send({ id, status: rep.confirmed ? "analyzing" : "queued", failureStage: null });
      if (rep.image && !rep.confirmed) return send({ id, status: "review", values: [{ index: 0, name: "Hemoglobin", value: "11.2", unit: "g/dL", low: 12, high: 15, page: 1, unsure: false }, { index: 1, name: "Vitamin D (25-OH)", value: "78", unit: "ng/mL", low: 30, high: 100, page: 1, unsure: true }] });
      return send(full(rep, lang));
    }
    if (path === "/questions" && m === "GET") return send({ questions: s.questions });
    if (path === "/questions") { if (!s.questions.some((q) => q.question === body().question)) s.questions.unshift({ id: `33333333-3333-4333-8333-${String(++s.n).padStart(12, "0")}`, question: body().question, done: false, reportId: body().reportId ?? null }); return send({ ok: true }, 201); }
    if (path.startsWith("/questions/")) { if (m === "DELETE") s.questions = s.questions.filter((q) => q.id !== id); else s.questions.find((q) => q.id === id).done = body().done; return send({ ok: true }); }
    if (path === "/feedback") { s.feedback.push(body()); return send({ ok: true }); }
    if (path === "/account") { if (body().confirm !== "DELETE") return send({ error: "confirm" }, 400); s.reports = []; s.questions = []; s.gone = true; return send({ deleted: true }); }
    return send({ error: "not_found" }, 404);
  });
  return new Promise((ok) => server.listen(port, "0.0.0.0", () => ok({ state: s, close: () => server.close() })));
}
