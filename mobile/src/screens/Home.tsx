import { useEffect, useMemo, useState } from "react";
import topicsData from "../generated/topics.json";
import type { FullReport } from "../api";
import { Art, ART_COLOR, ART_DARK, SYSTEM_ART, type ArtKey } from "../art";
import { fill, showDate, useWords, type Lang } from "../i18n";
import { flagWord } from "../flags";
import { Button, Icon, Logo } from "../ui";
import { PdfButton } from "./Add";

interface Marker { name: string; value: string; unit: string; flag: string; ok: boolean; red?: boolean; why: string; ask?: string }
interface Topic { id: string; art: ArtKey; label: string; headline: string; markers: Marker[] }
type Words3 = Record<string, string[]>;
const CX = 175, CY = 161;

function sampleTopics(lang: Lang, flag: Record<string, string>): Topic[] {
  return topicsData.map((x) => {
    const w = x[lang], m = w.markers as unknown as Words3;
    return { id: x.key, art: x.key as ArtKey, label: w.label, headline: w.headline, markers: x.markers.map((k) => ({ name: m[k.slug]![0]!, value: k.value, unit: k.unit, flag: flag[k.flag]!, ok: k.flag === "Normal", why: m[k.slug]![1]!, ask: m[k.slug]![2] })) };
  });
}

export function Home({ mine, onLang, onPhotos, onPdf, onOpen }: { mine: FullReport | null; onLang: () => void; onPhotos: () => void; onPdf: (f: File) => void; onOpen: (id: string) => void }) {
  const { lang, t } = useWords();
  const topics = useMemo<Topic[]>(() => {
    if (!mine) return sampleTopics(lang, t.sf);
    const groups = new Map<string, Marker[]>();
    for (const r of mine.results) {
      if (r.value === null || r.reason === "word") continue;
      const list = groups.get(r.system) ?? [];
      // Results arrive most important first; seven fit around the picture.
      if (list.length < 7) list.push({ name: r.name, value: r.value, unit: r.unit, flag: flagWord(r, t), ok: r.tone === "good" || r.tone === "muted", red: r.tone === "critical", why: mine.needsLocalizing ? "" : r.meaning || r.about });
      groups.set(r.system, list);
    }
    const out = [...groups].map(([id, markers]) => ({ id, art: SYSTEM_ART[id] ?? ("report" as ArtKey), label: t.sys[id] ?? t.sys.other!, headline: t.yourResults, markers }));
    return out.length ? out : sampleTopics(lang, t.sf);
  }, [mine, lang, t]);
  const personal = !!mine && topics[0]?.headline === t.yourResults;
  const [ti, setTi] = useState(0);
  const [mi, setMi] = useState(0);
  const [stop, setStop] = useState(false);
  useEffect(() => { setTi(0); setMi(0); }, [topics]);
  useEffect(() => {
    if (stop || personal || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => { setTi((x) => (x + 1) % topics.length); setMi(0); }, 6000);
    return () => clearInterval(id);
  }, [stop, personal, topics.length]);

  const topic = topics[Math.min(ti, topics.length - 1)]!;
  const m = topic.markers[Math.min(mi, topic.markers.length - 1)]!;
  const n = topic.markers.length;
  const at = topic.markers.map((_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [CX + 125 * Math.cos(a), CY + 130 * Math.sin(a)] as const; });
  const [before, word, after] = topic.headline.split("*");

  return (
    <main className="page home">
      <div className="top"><span className="brand"><Logo />ReadMyReport</span><Button kind="text" onClick={onLang}>{t.otherLang}</Button></div>
      {personal
        ? <h1 className="big"><span className="green">{fill(t.withinHead1, { n: mine.counts.within, total: mine.counts.total })}</span> {t.withinHead2}</h1>
        : <h1 className="big"><span className="green">{t.tag1}</span> {t.tag2}</h1>}
      {personal && mine.urgent && <button className="urgentline" onClick={() => onOpen(mine.id)}><Icon name="stop" />{t.urgent}</button>}
      <div className="pair wide"><Button icon="camera" onClick={onPhotos}>{t.takePhotos}</Button><PdfButton onFile={onPdf}>{t.choosePdf}</PdfButton></div>
      <div className="chips">
        {topics.map((x, i) => <button key={x.id} aria-pressed={i === ti} style={i === ti ? { background: ART_DARK[x.art], borderColor: ART_DARK[x.art], color: "#fff" } : undefined} onClick={() => { setTi(i); setMi(0); setStop(true); }}><i style={{ background: i === ti ? "#fff" : ART_COLOR[x.art] }} />{x.label}</button>)}
      </div>
      <div className="headline">
        <h2>{before}{word && <em style={{ color: ART_DARK[topic.art] }}>{word}</em>}{after}</h2>
        {!personal && <button className="icon" aria-label={stop ? t.play : t.pause} onClick={() => setStop(!stop)}><Icon name={stop ? "play" : "pause"} size={22} /></button>}
      </div>
      <div className="orbitbox"><div className="orbit">
        <svg width="350" height="322" aria-hidden="true"><ellipse cx={CX} cy={CY} rx="125" ry="130" fill="none" stroke="#e7e0d6" strokeWidth="1.5" strokeDasharray="4 6" />{topic.markers.map((x, i) => <path key={x.name} className="dash" d={`M${CX} ${CY}L${at[i]![0].toFixed(0)} ${at[i]![1].toFixed(0)}`} stroke={x.red ? "#b91c1c" : x.ok ? "#2e7d52" : "#b45309"} strokeOpacity={x.ok ? 0.5 : 1} strokeWidth="2.3" strokeDasharray="4 8" strokeLinecap="round" />)}</svg>
        <div className="core"><Art k={topic.art} /></div>
        {topic.markers.map((x, i) => (
          <button key={x.name} className={`marker ${i === mi ? "on" : ""}`} aria-pressed={i === mi} style={{ left: at[i]![0] - 47, top: at[i]![1] - 30, ...(i === mi ? { borderColor: ART_COLOR[topic.art] } : {}) }} onClick={() => { setMi(i); setStop(true); }}>
            <span className="n">{x.name}</span><b>{x.value} <small>{x.unit}</small></b><span className={`f ${x.red ? "red" : x.ok ? "good" : "warn"}`}>{x.flag}</span>
          </button>
        ))}
      </div></div>
      <section className="card" aria-live="polite">
        <div className="between"><h3>{m.name}</h3><span className="nowrap"><b className="num">{m.value}</b> {m.unit}</span></div>
        <b className={m.red ? "red" : m.ok ? "good" : "warn"}>{m.flag}</b>
        {m.why && <p>{m.why}</p>}
        {m.ask && <p className="wash"><b className="green small block">{t.ask}</b>{m.ask}</p>}
      </section>
      <p className="soft small">{personal ? fill(t.mineNote, { date: showDate(mine.date, lang) }) : t.sampleNote}</p>
      {personal && <Button kind="line" onClick={() => onOpen(mine.id)}>{t.openFull}</Button>}
      <section className="card facts">
        <p><Icon name="lock" /><span><b>{t.deletedFile}</b><span className="soft block">{t.onlyValues}</span></span></p>
        <p><Icon name="noai" /><span><b>{t.noTrain}</b><span className="soft block">{t.noSell}</span></span></p>
      </section>
      <p className="soft small">{t.always}</p>
    </main>
  );
}
