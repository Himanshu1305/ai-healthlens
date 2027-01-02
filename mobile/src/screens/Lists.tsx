import { useCallback, useEffect, useState } from "react";
import { api, type FullReport, type ReportItem, type SavedQuestion } from "../api";
import { fill, showDate, useWords } from "../i18n";
import { Button, errorText, Icon, Problem, Sheet, Spinner } from "../ui";
import { DeleteReport } from "./Report";

export function Reports({ onOpen, onNew, onRemoved }: { onOpen: (id: string) => void; onNew: () => void; onRemoved: (id: string) => void }) {
  const { lang, t } = useWords();
  const [list, setList] = useState<ReportItem[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [del, setDel] = useState<string | null>(null);
  const load = useCallback(() => { setError(null); api.reports().then((r) => setList(r.reports), setError); }, []);
  useEffect(load, [load]);
  const moving = !!list?.some((r) => !["complete", "failed", "review"].includes(r.status) && Date.now() - Date.parse(r.date) < 2 * 864e5);
  useEffect(() => {
    if (!moving) return;
    const id = setInterval(() => api.reports().then((r) => setList(r.reports), () => {}), 8000);
    return () => clearInterval(id);
  }, [moving]);
  if (error) return <Problem error={error} retry={load} />;
  if (!list) return <Spinner label={t.loading} />;
  return (
    <main className="page">
      <h1 className="big">{t.reports}</h1>
      {!list.length && <div className="center"><Icon name="reports" size={48} /><h2>{t.noReports}</h2><p>{t.noReportsBody}</p></div>}
      {list.map((r) => (
        <div key={r.id} className="card item">
          <button className="open" onClick={() => onOpen(r.id)}>
            <b>{r.isDocument ? t.documentItem : (r.labName ?? t.lab)}</b><span className="soft block small">{showDate(r.date, lang)}</span>
            {r.status === "failed" ? <span className="soft flag"><Icon name="help" size={17} />{t.failed}</span>
              : r.status === "review" ? <span className="warn flag"><Icon name="warn" size={17} />{t.needsCheck}</span>
              : r.status !== "complete" ? <span className="soft flag"><Icon name="clock" size={17} />{t.working}</span>
              : r.counts && !r.isDocument ? <><span className="block">{fill(t.headWithin, { n: r.counts.within, total: r.counts.total })}</span>{r.counts.outside ? <span className="warn flag"><Icon name="warn" size={17} />{fill(t.outCount, { n: r.counts.outside })}</span> : r.counts.within === r.counts.total && <span className="good flag"><Icon name="ok" size={17} />{t.allIn}</span>}</> : null}
          </button>
          <button className="icon" aria-label={t.more} onClick={() => setDel(r.id)}><Icon name="trash" size={22} /></button>
        </div>
      ))}
      <Button icon="plus" onClick={onNew}>{t.takePhotos}</Button>
      {del && <DeleteReport id={del} onClose={() => setDel(null)} onDone={() => { onRemoved(del); setDel(null); load(); }} />}
    </main>
  );
}

export function Questions({ latest }: { latest: FullReport | null }) {
  const { t } = useWords();
  const [list, setList] = useState<SavedQuestion[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [own, setOwn] = useState<string | null>(null);
  const [bad, setBad] = useState("");
  const load = useCallback(() => { setError(null); api.questions().then((r) => setList(r.questions), setError); }, []);
  useEffect(load, [load]);
  const act = async (work: () => Promise<unknown>) => { setBad(""); try { await work(); setList((await api.questions()).questions); return true; } catch (e) { setBad(errorText(e, t)); return false; } };
  if (error) return <Problem error={error} retry={load} />;
  if (!list) return <Spinner label={t.loading} />;
  const have = new Set(list.map((q) => q.question));
  const ideas = latest && !latest.needsLocalizing ? latest.questions.filter((q) => !have.has(q)) : [];
  return (
    <main className="page">
      <h1 className="big">{t.qScreen}</h1>
      {list.length ? <p className="soft">{t.qTick}</p> : <div className="center"><Icon name="questions" size={48} /><h2>{t.qEmpty}</h2><p>{t.qEmptyBody}</p></div>}
      {bad && own === null && <p className="bad" role="alert">{bad}</p>}
      {[...list].sort((a, b) => Number(a.done) - Number(b.done)).map((q) => (
        <div key={q.id} className="card item"><label className="check grow"><input type="checkbox" checked={q.done} onChange={(e) => { const done = e.target.checked; setList(list.map((x) => (x.id === q.id ? { ...x, done } : x))); void act(() => api.tick(q.id, done)).then((ok) => ok || load()); }} /><span className={q.done ? "struck" : ""}>{q.question}</span></label><button className="icon" aria-label={t.qRemove} onClick={() => act(() => api.removeQuestion(q.id))}><Icon name="trash" size={20} /></button></div>
      ))}
      <Button kind="line" icon="plus" onClick={() => { setBad(""); setOwn(""); }}>{t.qOwn}</Button>
      {ideas.length > 0 && <section className="stack"><h2>{t.ofReport}</h2>{ideas.map((q) => <div key={q} className="card q"><p>{q}</p><Button kind="text" onClick={() => act(() => api.addQuestion(q, latest!.id))}>{t.addQ}</Button></div>)}</section>}
      {own !== null && <Sheet title={t.qOwn} onClose={() => setOwn(null)}><textarea rows={3} maxLength={500} aria-label={t.qOwn} value={own} onChange={(e) => setOwn(e.target.value)} />{bad && <p className="bad" role="alert">{bad}</p>}<Button disabled={!own.trim()} onClick={async () => { if (await act(() => api.addQuestion(own.trim(), null))) setOwn(null); }}>{t.save}</Button><Button kind="text" onClick={() => setOwn(null)}>{t.cancel}</Button></Sheet>}
    </main>
  );
}
