import { useState } from "react";
import { SITE } from "../config";
import { signIn, signUp, type AuthProblem } from "../auth";
import { openPage } from "../native";
import { fill, useWords } from "../i18n";
import { Bar, Button, Logo } from "../ui";

export function SignIn({ notice, onLang }: { notice: string; onLang: () => void }) {
  const { t } = useWords();
  const [mode, setMode] = useState<"in" | "up" | "mail">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState("");
  const up = mode === "up";
  const words: Record<AuthProblem, string> = { wrong: t.wrong, unconfirmed: t.unconfirmed, exists: t.exists, weak: t.weak, busy: t.busy, offline: t.offline, unknown: t.broken };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setBad(t.needEmail);
    if (up && password.length < 8) return setBad(t.passwordRule);
    if (!password) return setBad(t.wrong);
    setBad("");
    setBusy(true);
    const problem = up ? await signUp(email, password) : await signIn(email, password);
    setBusy(false);
    if (problem) return setBad(words[problem]);
    if (up) {
      setPassword("");
      setMode("mail");
    }
  }

  if (mode === "mail")
    return (
      <main className="page tall">
        <Logo size={56} />
        <h1 className="big">{t.checkMail}</h1>
        <p>{fill(t.checkMailBody, { email: email.trim() })}</p>
        <Button className="push" onClick={() => setMode("in")}>{t.signIn}</Button>
      </main>
    );
  return (
    <>
      {up && <Bar title={t.createTitle} onBack={() => setMode("in")} />}
      <main className="page tall">
        {!up && <><Logo size={56} /><h1 className="big">{t.welcome}</h1><p className="soft">{t.sameAccount}</p></>}
        {notice && !bad && <p className="note" role="status">{notice}</p>}
        <form onSubmit={send} className="stack" noValidate>
          <label className="field">{t.email}<input type="email" inputMode="email" autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="field">{t.password}
            <span className="withbtn"><input type={show ? "text" : "password"} autoComplete={up ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" onClick={() => setShow(!show)}>{show ? t.hide : t.show}</button></span>
          </label>
          {up && <p className="soft small">{t.passwordRule}</p>}
          {bad && <p className="bad" role="alert">{bad}</p>}
          <Button type="submit" disabled={busy}>{busy ? (up ? t.creating : t.signingIn) : up ? t.create : t.signIn}</Button>
        </form>
        {!up && <Button kind="text" onClick={() => openPage(`${SITE}/reset-password`)}>{t.forgot}</Button>}
        <div className="push stack">
          <Button kind="line" onClick={() => { setBad(""); setMode(up ? "in" : "up"); }}>{up ? t.haveAccount : t.create}</Button>
          <div className="pair"><Button kind="text" onClick={() => openPage(`${SITE}/legal/privacy`)}>{t.privacy}</Button><Button kind="text" onClick={onLang}>{t.otherLang}</Button></div>
          <p className="soft small">{t.device}</p>
        </div>
      </main>
    </>
  );
}
