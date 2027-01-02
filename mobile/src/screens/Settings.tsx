import { useState } from "react";
import { api } from "../api";
import { SITE, SUPPORT_EMAIL } from "../config";
import { openPage } from "../native";
import { fill, useWords } from "../i18n";
import { Bar, Button, errorText, Icon, Sheet } from "../ui";
import { Feedback } from "./Report";
import pkg from "../../package.json";

export function Settings(p: { email: string; locked: boolean; onLock: () => Promise<string>; onLang: () => void; onConsent: () => void; onMedical: () => void; onSignOut: () => void; onGone: () => void }) {
  const { lang, t } = useWords();
  const [sheet, setSheet] = useState<"problem" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState("");
  const [note, setNote] = useState("");
  const row = (label: string, value: string, onClick: () => void, red = false) => <button className={`row ${red ? "red" : ""}`} onClick={onClick}><b>{label}</b><span className="soft">{value}<Icon name="right" size={18} /></span></button>;
  async function gone() {
    setBusy(true);
    setBad("");
    try { await api.deleteAccount(); p.onGone(); } catch (e) { setBad(errorText(e, t)); setBusy(false); }
  }
  return (
    <main className="page">
      <h1 className="big">{t.settings}</h1><p className="soft">{p.email}</p>
      <div>
        {row(t.language, lang === "hi" ? "हिंदी" : "English", p.onLang)}
        {row(t.lock, p.locked ? t.on : t.off, async () => setNote(await p.onLock()))}
        {note && <p className="note" role="status">{note}</p>}
        {row(t.consent, "", p.onConsent)}
        {row(t.privacy, "", () => openPage(`${SITE}/legal/privacy`))}
        {row(t.medical, "", p.onMedical)}
        {row(t.problem, "", () => setSheet("problem"))}
        {row(t.signOut, "", p.onSignOut)}
        {row(t.deleteAcc, "", () => setSheet("delete"), true)}
      </div>
      <p className="soft small">{t.by}<br />{SUPPORT_EMAIL}<br />{fill(t.version, { v: pkg.version })}</p>
      {sheet === "problem" && <Feedback reportId={null} onClose={() => setSheet(null)} />}
      {sheet === "delete" && <Sheet title={t.delAccQ} onClose={() => !busy && setSheet(null)}><p>{t.delAccBody}</p>{bad && <p className="bad" role="alert">{bad}</p>}<Button kind="red" disabled={busy} onClick={gone}>{busy ? t.deleting : t.delAccYes}</Button><Button kind="line" disabled={busy} onClick={() => setSheet(null)}>{t.keep}</Button></Sheet>}
    </main>
  );
}

export function Medical({ onBack }: { onBack: () => void }) {
  const { t } = useWords();
  return <><Bar title={t.medical} onBack={onBack} /><main className="page"><p>{t.aboutBody}</p><p><b>{t.device}</b></p><p>{t.urgentSigns}</p><p className="soft">{t.by}<br />{SUPPORT_EMAIL}</p></main></>;
}
