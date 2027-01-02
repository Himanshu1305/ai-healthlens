import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, ApiError } from "../api";
import { MAX_PAGES } from "../config";
import { expectPicker, pickPhotos, takePhoto } from "../native";
import { fill, useWords } from "../i18n";
import { Bar, Button, errorText, Icon, Spinner } from "../ui";

export function PdfButton({ onFile, children }: { onFile: (f: File) => void; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button kind="line" onClick={() => { expectPicker(); input.current?.click(); }}>{children}</Button>
      <input ref={input} type="file" accept="application/pdf" hidden data-testid="pdf" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} />
    </>
  );
}

interface Page { file: File; url: string }

export function Add({ pdf, onBack, onSent }: { pdf: File | null; onBack: () => void; onSent: (id: string) => void }) {
  const { t } = useWords();
  const [pages, setPages] = useState<Page[]>([]);
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState(false);
  const [bad, setBad] = useState(() => (!pdf ? "" : pdf.type && pdf.type !== "application/pdf" ? t.badFile : pdf.size > 15 * 1024 * 1024 ? t.tooBig : ""));
  const all = useRef<Page[]>([]);
  all.current = pages;
  const started = useRef(false);

  const add = (files: File[]) => setPages((p) => [...p, ...files.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, MAX_PAGES));
  async function get(how: "camera" | "gallery") {
    if (working) return;
    setBad("");
    setWorking(true);
    try {
      const n = all.current.length;
      const got = how === "camera" ? await takePhoto(n + 1) : await pickPhotos(n);
      add(Array.isArray(got) ? got : got ? [got] : []);
    } catch {
      setBad(t.photoFail);
    }
    setWorking(false);
  }
  useEffect(() => {
    if (!pdf && !started.current) { started.current = true; void get("camera"); }
    return () => all.current.forEach((p) => URL.revokeObjectURL(p.url));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send() {
    setBusy(true);
    setBad("");
    try {
      const files = pdf ? [new File([pdf], "report.pdf", { type: "application/pdf" })] : pages.map((p) => p.file);
      onSent((await api.upload(files)).reportId);
    } catch (e) {
      const s = e instanceof ApiError ? e.status : -1;
      setBad(s === 402 ? t.limit : s === 413 ? t.tooBig : s === 415 || s === 400 ? t.badFile : errorText(e, t));
      setBusy(false);
    }
  }
  if (busy) return <><Bar title={t.addPhotos} onBack={() => {}} /><Spinner label={t.uploading} /></>;
  const ready = pdf ? pdf.size <= 15 * 1024 * 1024 && bad !== t.badFile : pages.length > 0;
  return (
    <>
      <Bar title={pdf ? t.pdfChosen : t.addPhotos} onBack={onBack} />
      <main className="page tall">
        {pdf ? <div className="card pdf"><Icon name="file" size={34} /><b>{pdf.name}</b></div> : (
          <>
            <p className="soft">{t.photoTip}</p>
            {working && <Spinner label={t.loading} />}
            {!pages.length && !working && <p className="empty">{t.noPages}</p>}
            <ol className="thumbs">{pages.map((p, i) => <li key={p.url}><img src={p.url} alt={fill(t.page, { n: i + 1 })} /><span>{i + 1}</span><button aria-label={fill(t.removePage, { n: i + 1 })} onClick={() => { URL.revokeObjectURL(p.url); setPages(pages.filter((x) => x !== p)); }}><Icon name="close" size={20} /></button></li>)}</ol>
            {pages.length < MAX_PAGES
              ? <div className="pair"><Button kind="line" icon="camera" disabled={working} onClick={() => get("camera")}>{pages.length ? t.addPage : t.takePhotos}</Button><Button kind="line" disabled={working} onClick={() => get("gallery")}>{t.gallery}</Button></div>
              : <p className="soft">{t.maxPages}</p>}
          </>
        )}
        <div className="push stack">
          {bad && <p className="bad" role="alert">{bad}</p>}
          <Button disabled={!ready || working} onClick={send}>{t.upload}</Button>
          <p className="soft small">{t.deletedFile}. {t.onlyValues}.</p>
        </div>
      </main>
    </>
  );
}
