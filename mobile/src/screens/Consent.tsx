import { useState } from "react";
import { api, type Consents } from "../api";
import { SITE } from "../config";
import { openPage } from "../native";
import { useWords } from "../i18n";
import { Bar, Button, errorText } from "../ui";

export function Consent({ now, first, onBack, onSaved }: { now: Consents; first: boolean; onBack: () => void; onSaved: (c: Consents) => void }) {
  const { t } = useWords();
  const [c, setC] = useState(now);
  const [bad, setBad] = useState("");
  const [busy, setBusy] = useState(false);
  const row = (k: keyof Consents, title: string, text: string, must = false) => (
    <label className="card check"><input type="checkbox" checked={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.checked })} /><span><b>{title}</b>{must && <b className="warn small block">{t.required}</b>}<span className="soft block">{text}</span></span></label>
  );
  async function save() {
    if (first && !c.analysis) return setBad(t.needC1);
    setBusy(true);
    setBad("");
    try {
      onSaved((await api.consent(c, !first)).consents);
    } catch (e) {
      setBad(errorText(e, t));
    }
    setBusy(false);
  }
  return (
    <>
      <Bar title={first ? t.before : t.consent} onBack={onBack} />
      <main className="page tall">
        <p className="soft">{t.youChoose}</p>
        {row("analysis", t.c1, t.c1b, true)}
        {!first && !c.analysis && <p className="soft small">{t.withdrawNote}</p>}
        {row("longitudinal_storage", t.c2, t.c2b)}
        {row("email", t.c3, t.c3b)}
        <p className="small">{t.device}</p>
        <div className="push stack">
          <Button kind="text" onClick={() => openPage(`${SITE}/legal/privacy`)}>{t.readPrivacy}</Button>
          {bad && <p className="bad" role="alert">{bad}</p>}
          <Button disabled={busy} onClick={save}>{first ? t.next : t.save}</Button>
        </div>
      </main>
    </>
  );
}
