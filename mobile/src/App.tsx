import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as Phone } from "@capacitor/app";
import { api, ApiError, setApiLang, type Consents, type FullReport, type Me } from "./api";
import { signOut, supabase } from "./auth";
import { LangContext, WORDS, type Lang } from "./i18n";
import { canLock, clearLeftovers, clearShared, isOutside, isPhone, unlock, vault } from "./native";
import { Button, Icon, Problem, Spinner } from "./ui";
import { SignIn } from "./screens/SignIn";
import { Consent } from "./screens/Consent";
import { Home } from "./screens/Home";
import { Add } from "./screens/Add";
import { Report } from "./screens/Report";
import { Questions, Reports } from "./screens/Lists";
import { Medical, Settings } from "./screens/Settings";

type Tab = "home" | "reports" | "questions" | "settings";
type Screen = { s: "add"; pdf: File | null } | { s: "report"; id: string } | { s: "consent"; then: Screen | null } | { s: "medical" };
const LOCK_AFTER = 30_000;

export function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [meError, setMeError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("home");
  const [stack, setStack] = useState<Screen[]>([]);
  const [latest, setLatest] = useState<FullReport | null>(null);
  const [lockOn, setLockOn] = useState(false);
  const [locked, setLocked] = useState(false);
  const t = WORDS[lang];
  const words = useMemo(() => ({ lang, t }), [lang, t]);

  // Start: language, lock and session from the encrypted vault.
  useEffect(() => {
    void (async () => {
      const [savedLang, savedLock] = await Promise.all([vault.getItem("lang").catch(() => null), vault.getItem("lock").catch(() => null)]);
      const l: Lang = savedLang === "hi" || savedLang === "en" ? savedLang : navigator.language.startsWith("hi") ? "hi" : "en";
      setApiLang(l);
      setLang(l);
      setLockOn(savedLock === "on");
      setLocked(savedLock === "on");
      if (isPhone) void Promise.all([clearShared(), clearLeftovers()]);
      const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      setUserId(data.session?.user.id ?? null);
      setReady(true);
    })();
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUserId(s?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const loadLatest = useCallback(async () => {
    try {
      const first = (await api.reports()).reports.find((r) => r.status === "complete" && !r.isDocument);
      const full = first ? await api.report(first.id) : null;
      setLatest(full?.status === "complete" ? full : null);
    } catch { /* the home screen still works with the sample */ }
  }, []);
  const loadMe = useCallback(async () => {
    setMeError(null);
    try { setMe(await api.me()); } catch (e) {
      if (e instanceof ApiError && e.status === 401) { setNotice(WORDS[lang].signedOut); await signOut(); } else setMeError(e);
    }
  }, [lang]);
  useEffect(() => {
    // Nothing from one account may stay for the next.
    setMe(null); setLatest(null); setStack([]); setTab("home");
    if (userId) { setNotice(""); void loadMe(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  useEffect(() => { if (me) void loadLatest(); }, [me, lang, loadLatest]);

  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const push = (x: Screen) => setStack((s) => [...s, x]);
  const swap = (x: Screen) => setStack((s) => [...s.slice(0, -1), x]);

  // The phone's Back button: close a sheet, then go back, then Home, then leave.
  const back = useRef(() => {});
  back.current = () => {
    if (!window.dispatchEvent(new Event("app-back", { cancelable: true }))) return;
    if (stack.length) pop();
    else if (tab !== "home") setTab("home");
    else if (isPhone) void Phone.minimizeApp();
  };
  const lockRef = useRef(lockOn);
  lockRef.current = lockOn;
  useEffect(() => {
    let left = 0;
    const subs = [
      Phone.addListener("backButton", () => back.current()),
      Phone.addListener("appStateChange", ({ isActive }) => {
        if (!isActive) { left = Date.now(); void supabase.auth.stopAutoRefresh(); return; }
        void supabase.auth.startAutoRefresh();
        if (left && lockRef.current && !isOutside() && Date.now() - left > LOCK_AFTER) setLocked(true);
        left = 0;
      }),
    ];
    return () => subs.forEach((s) => void s.then((h) => h.remove()));
  }, []);

  const openLock = useCallback(async () => { if (await unlock(t.locked, t.cancel)) setLocked(false); }, [t]);
  useEffect(() => { if (ready && locked) void openLock(); }, [ready, locked, openLock]);

  const changeLang = () => {
    const l: Lang = lang === "en" ? "hi" : "en";
    setApiLang(l);
    setLang(l);
    void vault.setItem("lang", l).catch(() => {});
  };
  const leave = async (message = "") => {
    await signOut().catch(() => {});
    await vault.removeItem("lock").catch(() => {});
    setLockOn(false);
    setLocked(false);
    setNotice(message);
  };
  const toggleLock = async (): Promise<string> => {
    try {
      if (!lockOn && !(await canLock())) return t.noLock;
      // Turning it on or off both need the phone's owner.
      if (!(await unlock(t.lock, t.cancel))) return "";
      await vault.setItem("lock", lockOn ? "off" : "on");
      setLockOn(!lockOn);
    } catch { return t.broken; }
    return "";
  };

  const body = () => {
    if (!ready) return <div className="center"><div className="spin" /></div>;
    if (!userId) return <SignIn notice={notice} onLang={changeLang} />;
    if (locked) return <div className="center lockscreen"><span className="green"><Icon name="lock" size={72} /></span><h1 className="big">{t.locked}</h1><p className="soft">{t.lockedBody}</p><Button onClick={openLock}>{t.unlock}</Button><Button kind="text" onClick={() => leave()}>{t.signOut}</Button></div>;
    if (meError) return <><Problem error={meError} retry={loadMe} /><Button kind="text" onClick={() => leave()}>{t.signOut}</Button></>;
    if (!me) return <Spinner label={t.loading} />;

    const start = (x: Screen) => push(me.consents.analysis ? x : { s: "consent", then: x });
    const photos = () => start({ s: "add", pdf: null });
    const dropped = (id: string) => { if (latest?.id === id) setLatest(null); void loadLatest(); };
    const top = stack[stack.length - 1];
    if (top?.s === "consent") return <Consent now={me.consents} first={!!top.then} onBack={pop} onSaved={(consents: Consents) => { setMe({ ...me, consents }); if (top.then) swap(top.then); else pop(); }} />;
    if (top?.s === "add") return <Add pdf={top.pdf} onBack={pop} onSent={(id) => swap({ s: "report", id })} />;
    if (top?.s === "report") return <Report key={`${top.id}-${lang}`} id={top.id} onBack={pop} onNew={() => swap({ s: "add", pdf: null })} onLoaded={(r) => { if (!latest || r.id === latest.id || r.date >= latest.date) setLatest(r); }} onRemoved={() => { pop(); setTab("reports"); dropped(top.id); }} />;
    if (top?.s === "medical") return <Medical onBack={pop} />;
    const tabs: Tab[] = ["home", "reports", "questions", "settings"];
    return (
      <>
        <div className="scroll" key={tab}>
          {tab === "home" && <Home mine={latest} onLang={changeLang} onPhotos={photos} onPdf={(pdf) => start({ s: "add", pdf })} onOpen={(id) => push({ s: "report", id })} />}
          {tab === "reports" && <Reports onOpen={(id) => push({ s: "report", id })} onNew={photos} onRemoved={dropped} />}
          {tab === "questions" && <Questions latest={latest} />}
          {tab === "settings" && <Settings email={me.email} locked={lockOn} onLock={toggleLock} onLang={changeLang} onConsent={() => push({ s: "consent", then: null })} onMedical={() => push({ s: "medical" })} onSignOut={() => leave()} onGone={() => leave(t.accGone)} />}
        </div>
        <nav>{tabs.map((x) => <button key={x} aria-current={x === tab ? "page" : undefined} onClick={() => setTab(x)}><Icon name={x} />{t[x]}</button>)}</nav>
      </>
    );
  };
  return <LangContext.Provider value={words}><div className={`app ${lang}`}>{body()}</div></LangContext.Provider>;
}
