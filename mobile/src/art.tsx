/** The homepage's moving pictures, one per health topic. Decorative. */
export type ArtKey = "heart" | "diabetes" | "kidney" | "liver" | "thyroid" | "anaemia" | "bones" | "report";
export const ART_COLOR: Record<ArtKey, string> = { heart: "#c2554a", diabetes: "#d9762f", kidney: "#3878aa", liver: "#9c5530", thyroid: "#8a5cb8", anaemia: "#c0504a", bones: "#a8822b", report: "#1f6b4a" };
/** Darker partners that keep white or paper text readable. */
export const ART_DARK: Record<ArtKey, string> = { heart: "#b0443a", diabetes: "#a8520f", kidney: "#2b648f", liver: "#8a4826", thyroid: "#74469f", anaemia: "#a83d37", bones: "#7d5e14", report: "#1f6b4a" };
export const SYSTEM_ART: Record<string, ArtKey> = { "heart-cholesterol": "heart", "blood-sugar": "diabetes", kidney: "kidney", liver: "liver", thyroid: "thyroid", "blood-haemoglobin": "anaemia", "bone-calcium": "bones", "vitamins-minerals": "bones" };

export function Art({ k }: { k: ArtKey }) {
  const c = ART_COLOR[k];
  const inner = {
    heart: <><g className="beat"><path d="M100 170s-62-38-80-78C6 60 26 26 58 26c20 0 34 12 42 26 8-14 22-26 42-26 32 0 52 34 38 66-18 40-80 78-80 78z" fill={c} /><path d="M58 44c-16 2-26 18-22 34" stroke="#fff" strokeOpacity=".55" strokeWidth="7" fill="none" strokeLinecap="round" /></g><polyline className="ecg" points="10,100 50,100 62,80 74,124 88,58 102,112 114,100 190,100" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="520" /></>,
    diabetes: <><path d="M100 18C78 58 44 92 44 128a56 56 0 0 0 112 0c0-36-34-70-56-110z" fill={c} fillOpacity=".22" /><path d="M46 116a56 56 0 1 0 108 0c-18-12-36 12-54 2s-36-12-54-2z" fill={c} /><g className="bob" fill="#fff"><polygon points="86,150 96,144 106,150 106,162 96,168 86,162" /><polygon points="112,128 120,123 128,128 128,138 120,143 112,138" /></g></>,
    kidney: <><path d="M70 40c-30 0-46 30-44 62 2 34 20 62 48 62 18 0 22-16 14-30-6-10-6-22 2-32 10-12 8-30-2-44-4-12-10-18-18-18z" fill={c} /><path d="M130 40c30 0 46 30 44 62-2 34-20 62-48 62-18 0-22-16-14-30 6-10 6-22-2-32-10-12-8-30 2-44 4-12 10-18 18-18z" fill={c} /><g className="bob" fill="#fff"><circle cx="58" cy="80" r="5" /><circle cx="66" cy="104" r="4" /><circle cx="140" cy="76" r="5" /><circle cx="134" cy="100" r="4" /></g><path d="M86 120C96 150 104 150 114 120" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" /></>,
    liver: <><path className="bob" d="M20 92c0-30 30-48 70-48 30 0 70-8 92 6 14 10 4 30-14 44-26 20-52 46-84 50-36 4-64-22-64-52z" fill={c} /><path d="M92 50c-6 30-4 66 10 92" stroke="#000" strokeOpacity=".25" strokeWidth="4" fill="none" strokeLinecap="round" /></>,
    thyroid: <><g fill={c} className="wing"><ellipse cx="66" cy="104" rx="34" ry="56" /><ellipse cx="134" cy="104" rx="34" ry="56" /></g><rect x="86" y="104" width="28" height="24" rx="10" fill="#000" fillOpacity=".2" /><rect x="94" y="20" width="12" height="70" rx="6" fill={c} fillOpacity=".3" /></>,
    anaemia: <><rect x="8" y="60" width="184" height="88" rx="44" fill={c} fillOpacity=".22" stroke={c} strokeWidth="4" /><g className="bob">{[[50, 96, 19], [98, 118, 17], [140, 92, 20], [96, 82, 12]].map(([x, y, r]) => <g key={x! * y!}><ellipse cx={x} cy={y} rx={r} ry={r! * 0.85} fill={c} /><ellipse cx={x} cy={y} rx={r! * 0.42} ry={r! * 0.3} fill="#000" fillOpacity=".25" /></g>)}</g></>,
    bones: <><g stroke={c} strokeWidth="4" strokeLinecap="round"><circle cx="150" cy="48" r="16" fill={c} /><path d="M150 20v6M150 70v6M122 48h6M172 48h6" /></g><path className="bob" d="M48 150a16 16 0 0 1 4-30 16 16 0 0 1 28-10l52-12a16 16 0 0 1 26 12 16 16 0 0 1-2 30 16 16 0 0 1-28 10l-52 12a16 16 0 0 1-28-12z" fill="#fff" stroke={c} strokeWidth="4" /></>,
    report: <><path d="M52 24h70l28 28v124H52z" fill="#fff" stroke={c} strokeWidth="6" strokeLinejoin="round" /><path className="bob" d="M72 84h58M72 108h58M72 132h36" stroke={c} strokeWidth="7" strokeLinecap="round" /></>,
  }[k];
  return <svg viewBox="0 0 200 200" width="112" height="112" aria-hidden="true">{inner}</svg>;
}
