import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, type FullReport, type ReportState, type Result, type ReviewValue } from "../api";
import { SITE } from "../config";
import { openPage, sharePdf } from "../native";
import { flagWord, rangeText } from "../flags";
import { fill, showDate, useWords } from "../i18n";
import { Bar, Button, errorText, Icon, Problem, Sheet, Spinner } from "../ui";

const NUMBER = /^[<>]?\s*-?\d+(\.\d+)?$/;
const STEP: Record<string, number> = { queued: 0, ocr: 0, extracting: 1, analyzing: 2 };

export function Report({ id, onBack, onNew, onLoaded, onRemoved }: { id: string; onBack: () => void; onNew: () => void; onLoaded: (r: FullReport) => void; onRemoved: () => void }) {
  const { t } = useWords();
  const [state, setState] = useState<ReportState | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [slow, setSlow] = useState(false);
  const [round, setRound] = useState(0);
  // After "these are right" the server needs a moment to leave the check step.
  const checked = useRef(false);

  useEffect(() => {
    let live = true, timer = 0, misses = 0;
    const began = Date.now();
    const look = async () => {
      try {
        const s = await api.report(id);
        if (!live) return;
        misses = 0;
        setError(null);
        const waiting = s.status === "queued" || s.status === "ocr" || s.status === "extracting" || s.status === "analyzing" || (s.status === "review" && checked.current);
        setState(s.status === "review" && checked.current ? { id, status: "analyzing", failureStage: null } : s);
        if (s.status === "complete") onLoaded(s);
        if (waiting) { setSlow(Date.now() - began > 150_000); timer = window.setTimeout(look, 3000); }
      } catch (e) {
        if (!live) return;
        // A short network gap while waiting is not a failure.
        if (e instanceof ApiError && e.code === "offline" && ++misses < 5) timer = window.setTimeout(look, 4000);
        else setError(e);
      }
    };
    void look();
    return () => { live = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, round]);
  const again = useCallback(() => { setError(null); setRound((x) => x + 1); }, []);

  if (error) return <><Bar title={t.report} onBack={onBack} /><Problem error={error} retry={again} /></>;
  if (!state) return <><Bar title={t.report} onBack={onBack} /><Spinner label={t.loading} /></>;
  if (state.status === "review") return <Check id={id} values={state.values} onBack={onBack} onNew={onNew} onDone={() => { checked.current = true; again(); setState({ id, status: "analyzing", failureStage: null }); }} />;
  if (state.status === "complete") return <Full report={state} onBack={onBack} reload={again} onRemoved={onRemoved} />;
  if (state.status === "document") return <><Bar title={t.report} onBack={onBack} /><div className="center"><p>{t.document}</p><Button kind="line" onClick={() => openPage(`${SITE}/results/${id}`)}>{t.openSite}</Button></div></>;
  if (state.status === "failed")
    return <><Bar title={t.report} onBack={onBack} /><div className="center"><span className="warn"><Icon name="warn" size={44} /></span><h2>{t.failTitle}</h2><p>{state.failureStage === "document_type" ? t.failType : t.failPhoto}</p><Button onClick={onNew}>{t.newReport}</Button></div></>;
  const step = STEP[state.status] ?? 0;
  return (
    <>
      <Bar title={t.reading} onBack={onBack} />
      <main className="page tall" aria-live="polite">
        <div className="spin" />
        <ol className="steps">{[t.s1, t.s2, t.s3].map((s, i) => <li key={s} className={i < step ? "done" : i === step ? "now" : ""}><Icon name={i < step ? "ok" : "clock"} />{s}</li>)}</ol>
        <p className="soft">{slow ? t.slow : t.readingBody}</p>
      </main>
    </>
  );
}

function Check({ id, values, onBack, onNew, onDone }: { id: string; values: ReviewValue[]; onBack: () => void; onNew: () => void; onDone: () => void }) {
  const { t } = useWords();
  const [v, setV] = useState(() => values.map((x) => x.value));
  const [bad, setBad] = useState("");
  const [busy, setBusy] = useState(false);
  const order = [...values].sort((a, b) => Number(b.unsure) - Number(a.unsure));
  const wrong = (x: ReviewValue) => v[x.index] !== x.value && !NUMBER.test((v[x.index] ?? "").trim());
  async function done() {
    if (values.some(wrong)) return setBad(t.mustNumber);
    setBusy(true);
    setBad("");
    try {
      await api.confirm(id, values.filter((x) => v[x.index] !== x.value).map((x) => ({ index: x.index, value: v[x.index]!.trim() })));
      onDone();
    } catch (e) {
      setBad(errorText(e, t));
      setBusy(false);
    }
  }
  return (
    <>
      <Bar title={t.checkTitle} onBack={onBack} />
      <main className="page tall">
        <p>{values.length ? t.checkBody : t.noValues}</p>
        {order.map((x) => {
          const r = rangeText(x.low, x.high);
          return (
            <div key={x.index} className={`card tight ${x.unsure ? "unsure" : ""}`}>
              <div className="between"><label htmlFor={`v${x.index}`}><b>{x.name}</b></label><span className="val"><input id={`v${x.index}`} inputMode="decimal" aria-invalid={wrong(x)} value={v[x.index]} onChange={(e) => { setBad(""); setV(v.map((o, i) => (i === x.index ? e.target.value : o))); }} /><small>{x.unit}</small></span></div>
              <p className="soft small">{r ? fill(t.labRange, { r }) : t.noRange} · {fill(t.onPage, { n: x.page })}</p>
              {x.unsure && <p className="warn small flag"><Icon name="warn" size={17} />{t.unsure}</p>}
            </div>
          );
        })}
        <div className="push stack">
          {bad && <p className="bad" role="alert">{bad}</p>}
          {values.length ? <Button disabled={busy} onClick={done}>{busy ? t.sendingCheck : t.allRight}</Button> : <Button onClick={onNew}>{t.newReport}</Button>}
          <p className="soft small">{t.noGuess}</p>
        </div>
      </main>
    </>
  );
}

function Scale({ r }: { r: Result }) {
  const x = Number(r.value);
  if (r.low === null || r.high === null || r.high <= r.low || !Number.isFinite(x)) return null;
  const w = r.high - r.low, from = r.low - w * 0.5;
  const at = Math.max(2, Math.min(98, ((x - from) / (w * 2)) * 100));
  return <div className="scale" aria-hidden="true"><i /><span className={r.tone} style={{ left: `${at}%` }} /></div>;
}

function ResultCard({ r, open, hold }: { r: Result; open: boolean; hold: boolean }) {
  const { t } = useWords();
  const range = rangeText(r.low, r.high);
  const cls = r.tone === "critical" ? "red" : r.tone === "warn" ? "warn" : r.tone === "good" ? "good" : "soft";
  return (
    <details className={`card result ${r.tone}`} open={open}>
      <summary><span className="grow"><b className="name">{r.name}</b>{r.plainName && !hold && <span className="soft block small">{r.plainName}</span>}<span className={`flag ${cls}`}><Icon name={r.tone === "critical" ? "stop" : r.tone === "warn" ? "warn" : r.tone === "good" ? "ok" : "help"} size={17} />{flagWord(r, t)}</span></span><span className="nowrap right">{r.value !== null && <><b className="num">{r.value}</b> <small>{r.unit}</small></>}</span><Icon name="down" size={20} /></summary>
      <Scale r={r} />
      <p className="soft small">{r.reason === "word" ? (r.expected ? fill(t.f_wordDiff, { w: r.expected }) : "") : range ? fill(t.labRange, { r: `${range} ${r.unit}` }) : t.noRange}{r.page ? ` · ${fill(t.onPage, { n: r.page })}` : ""}</p>
      {!hold && (
        <>
          {r.meaning && <><h4>{t.meaning}</h4><p>{r.meaning}</p></>}
          <h4>{t.about}</h4><p>{r.about || t.noAbout}</p>
          {r.note && <p className="soft">{r.note}</p>}
          {r.limits && <><h4>{t.limits}</h4><p className="soft">{r.limits}</p></>}
        </>
      )}
      {r.labNote && <><h4>{t.labNote}</h4><p className="soft" lang="en">“{r.labNote}”</p></>}
    </details>
  );
}

function Full({ report: r, onBack, reload, onRemoved }: { report: FullReport; onBack: () => void; reload: () => void; onRemoved: () => void }) {
  const { lang, t } = useWords();
  const [hindi, setHindi] = useState<"no" | "writing" | "failed">(r.needsLocalizing ? "writing" : "no");
  const [sheet, setSheet] = useState<"wrong" | "delete" | null>(null);
  const [pdf, setPdf] = useState<"" | "busy" | string>("");
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [qbad, setQbad] = useState("");

  useEffect(() => {
    if (!r.needsLocalizing) { setHindi("no"); return; }
    let live = true, timer = 0, tries = 0;
    setHindi("writing");
    const ask = async () => {
      try {
        const { status } = await api.localize(r.id, lang);
        if (!live) return;
        if (status === "ready") reload();
        else if (status === "pending" && ++tries < 45) timer = window.setTimeout(ask, 5000);
        else setHindi("failed");
      } catch { if (live) setHindi("failed"); }
    };
    void ask();
    return () => { live = false; clearTimeout(timer); };
  }, [r.id, r.needsLocalizing, lang, reload]);

  const hold = hindi === "writing";
  const red = r.results.filter((x) => x.tone === "critical");
  const look = r.results.filter((x) => x.tone === "warn");
  const good = r.results.filter((x) => x.tone === "good");
  const rest = r.results.filter((x) => x.tone === "muted");
  const { total, within, outside, uncomparable } = r.counts;
  const head = outside ? fill(t.headOut, { n: outside, total }) : uncomparable === total ? fill(t.headNone, { total }) : within === total ? fill(t.headAll, { total }) : fill(t.headWithin, { n: within, total });

  async function makePdf() {
    setPdf("busy");
    try {
      await sharePdf(await api.pdf(r.id), "ReadMyReport");
      setPdf("");
    } catch (e) {
      setPdf(e instanceof ApiError ? (e.status === 402 ? t.pdfLocked : e.status === 502 ? t.pdfFail : errorText(e, t)) : t.pdfFail);
    }
  }
  async function add(q: string) {
    setQbad("");
    try { await api.addQuestion(q, r.id); setAdded((s) => new Set(s).add(q)); } catch (e) { setQbad(errorText(e, t)); }
  }
  const group = (title: string, list: Result[], open: boolean) => list.length > 0 && <section className="stack"><h2>{title}</h2>{list.map((x, i) => <ResultCard key={`${x.name}-${i}`} r={x} open={open} hold={hold} />)}</section>;

  return (
    <>
      <Bar title={`${r.labName ?? t.lab}, ${showDate(r.date, lang)}`} onBack={onBack} right={<button className="icon" aria-label={t.more} onClick={() => setSheet("delete")}><Icon name="trash" size={22} /></button>} />
      <main className="page">
        {(r.urgent || red.length > 0) && (
          <section className="card urgent" role="alert">
            <h2 className="red"><Icon name="stop" size={28} />{t.urgent}</h2><p>{t.urgentBody}</p>
            {red.map((x) => <div key={x.name} className="between"><b>{x.name}</b><b className="red num">{x.value} <small>{x.unit}</small></b></div>)}
            <p>{t.urgentSigns}</p><a className="btn red" href="tel:112">{t.call}</a>
          </section>
        )}
        <h1 className="big">{head}</h1>
        <p className="soft">{t.matchPrint}</p>
        {hold && <p className="note" role="status">{t.writingHi}</p>}
        {hindi === "failed" && <p className="note" role="status">{t.hiFailed}</p>}
        {group(t.urgent, red, true)}
        {group(t.needLook, look, true)}
        {group(t.inRange, good, false)}
        {group(t.notCompared, rest, false)}
        {!hold && r.questions.length > 0 && (
          <section className="stack"><h2>{t.qTitle}</h2>
            {r.questions.map((q) => <div key={q} className="card q"><p>{q}</p><Button kind="text" disabled={added.has(q)} onClick={() => add(q)}>{added.has(q) ? t.added : t.addQ}</Button></div>)}
            {qbad && <p className="bad" role="alert">{qbad}</p>}
          </section>
        )}
        <div className="stack">
          <Button disabled={pdf === "busy"} onClick={makePdf}>{pdf === "busy" ? t.making : t.sharePdf}</Button>
          {pdf && pdf !== "busy" && <p className="bad" role="alert">{pdf}</p>}
          <p className="soft small">{t.shareNote}</p>
          <Button kind="text" onClick={() => setSheet("wrong")}>{t.wrongAnswer}</Button>
          <p className="soft small">{t.forInfo} {t.device}</p>
        </div>
      </main>
      {sheet === "wrong" && <Feedback reportId={r.id} onClose={() => setSheet(null)} />}
      {sheet === "delete" && <DeleteReport id={r.id} onClose={() => setSheet(null)} onDone={onRemoved} />}
    </>
  );
}

export function DeleteReport({ id, onClose, onDone }: { id: string; onClose: () => void; onDone: () => void }) {
  const { t } = useWords();
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState("");
  async function go() {
    setBusy(true);
    setBad("");
    try { await api.remove(id); onDone(); } catch (e) { setBad(errorText(e, t)); setBusy(false); }
  }
  return <Sheet title={t.delQ} onClose={() => !busy && onClose()}><p>{t.delBody}</p>{bad && <p className="bad" role="alert">{bad}</p>}<Button kind="red" disabled={busy} onClick={go}>{busy ? t.deleting : t.del}</Button><Button kind="line" disabled={busy} onClick={onClose}>{t.keep}</Button></Sheet>;
}

export function Feedback({ reportId, onClose }: { reportId: string | null; onClose: () => void }) {
  const { t } = useWords();
  const [text, setText] = useState("");
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [bad, setBad] = useState("");
  async function send() {
    setState("busy");
    setBad("");
    try { await api.feedback(text.trim(), reportId, reportId ? "down" : null); setState("sent"); } catch (e) { setBad(errorText(e, t)); setState(""); }
  }
  const title = reportId ? t.wrongTitle : t.problem;
  if (state === "sent") return <Sheet title={title} onClose={onClose}><p role="status">{t.sent}</p><Button onClick={onClose}>{t.close}</Button></Sheet>;
  return <Sheet title={title} onClose={onClose}><label className="field"><span className="soft">{reportId ? t.wrongHint : t.problemHint}</span><textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /></label>{bad && <p className="bad" role="alert">{bad}</p>}<Button disabled={!text.trim() || state === "busy"} onClick={send}>{t.send}</Button><Button kind="text" onClick={onClose}>{t.cancel}</Button></Sheet>;
}
