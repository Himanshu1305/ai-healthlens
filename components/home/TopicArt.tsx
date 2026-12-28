import type { OrbitTopic } from "@/content/home/orbit";

/**
 * TopicArt — the animated centre illustration for each homepage health topic.
 * Pure SVG + CSS keyframes (defined in globals.css under the `home-` prefix, all
 * switched off by prefers-reduced-motion). Colours come from the topic data, so
 * this component carries no hard-coded off-palette hex. Decorative: the topic
 * name is announced by the surrounding tab + heading, so the art is aria-hidden.
 */
export function TopicArt({ topic, uid = "home" }: { topic: OrbitTopic; uid?: string }) {
  const c = topic.color;
  switch (topic.key) {
    case "heart":
      return (
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <g className="home-beat" style={{ transformOrigin: "100px 96px" }}>
            <path d="M100 170s-62-38-80-78C6 60 26 26 58 26c20 0 34 12 42 26 8-14 22-26 42-26 32 0 52 34 38 66-18 40-80 78-80 78z" fill={c} />
            <path d="M58 44c-16 2-26 18-22 34" stroke="white" strokeOpacity=".55" strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>
          <polyline className="home-ecg" points="10,100 50,100 62,80 74,124 88,58 102,112 114,100 190,100" fill="none" stroke="white" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="520" />
        </svg>
      );
    case "diabetes":
      return (
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <defs>
            <clipPath id={`${uid}-drop`}>
              <path d="M100 18C78 58 44 92 44 128a56 56 0 0 0 112 0c0-36-34-70-56-110z" />
            </clipPath>
          </defs>
          <path d="M100 18C78 58 44 92 44 128a56 56 0 0 0 112 0c0-36-34-70-56-110z" fill={c} fillOpacity=".18" />
          <g clipPath={`url(#${uid}-drop)`}>
            <path className="home-wave" d="M20 120 Q 50 104 80 120 T 140 120 T 200 120 T 260 120 V 220 H 20 Z" fill={c} />
          </g>
          <g fill="white" stroke={c} strokeWidth="3">
            <polygon className="home-bob" points="86,150 96,144 106,150 106,162 96,168 86,162" />
            <polygon className="home-bob home-d2" points="112,128 120,123 128,128 128,138 120,143 112,138" />
            <polygon className="home-bob home-d3" points="72,124 78,120 84,124 84,131 78,135 72,131" />
          </g>
          <path d="M100 18C78 58 44 92 44 128a56 56 0 0 0 112 0c0-36-34-70-56-110z" fill="none" stroke={c} strokeWidth="4" />
        </svg>
      );
    case "kidney":
      return (
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <path d="M70 40c-30 0-46 30-44 62 2 34 20 62 48 62 18 0 22-16 14-30-6-10-6-22 2-32 10-12 8-30-2-44-4-12-10-18-18-18z" fill={c} />
          <path d="M130 40c30 0 46 30 44 62-2 34-20 62-48 62-18 0-22-16-14-30 6-10 6-22-2-32-10-12-8-30 2-44 4-12 10-18 18-18z" fill={c} />
          <g fill="white">
            <circle className="home-fall" cx="58" cy="70" r="5" />
            <circle className="home-fall home-d3" cx="66" cy="60" r="4" />
            <circle className="home-fall home-d2" cx="140" cy="66" r="5" />
            <circle className="home-fall home-d4" cx="134" cy="58" r="4" />
          </g>
          <path d="M86 120 C 96 150, 104 150, 114 120" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case "liver":
      return (
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <path className="home-bob" d="M20 92c0-30 30-48 70-48 30 0 70-8 92 6 14 10 4 30-14 44-26 20-52 46-84 50-36 4-64-22-64-52z" fill={c} />
          <path d="M92 50c-6 30-4 66 10 92" stroke="black" strokeOpacity=".25" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle className="home-glow" cx="60" cy="90" r="8" fill="white" fillOpacity=".6" />
          <circle className="home-glow home-d3" cx="130" cy="82" r="6" fill="white" fillOpacity=".6" />
        </svg>
      );
    case "thyroid":
      return (
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <g fill={c}>
            <ellipse className="home-wing" cx="66" cy="104" rx="34" ry="56" style={{ transformOrigin: "100px 104px" }} />
            <ellipse className="home-wing" cx="134" cy="104" rx="34" ry="56" style={{ transformOrigin: "100px 104px" }} />
          </g>
          <rect x="86" y="104" width="28" height="24" rx="10" fill="black" fillOpacity=".2" />
          <rect x="94" y="20" width="12" height="70" rx="6" fill={c} fillOpacity=".3" />
        </svg>
      );
    case "anaemia":
      return (
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <defs>
            <clipPath id={`${uid}-vessel`}>
              <rect x="8" y="60" width="184" height="88" rx="44" />
            </clipPath>
          </defs>
          <circle cx="100" cy="104" r="92" fill={c} fillOpacity=".08" />
          <rect x="8" y="60" width="184" height="88" rx="44" fill={c} fillOpacity=".22" />
          <g clipPath={`url(#${uid}-vessel)`}>
            {[
              [92, 17, "", 1],
              [118, 15, "home-d2", 0.85],
              [100, 18, "home-d3", 1],
              [128, 12, "home-d4", 0.7],
              [80, 13, "home-d5", 0.9],
              [108, 11, "home-d6", 0.8],
            ].map(([y, r, d, o], i) => (
              <g key={i} className={`home-flow ${d}`}>
                <g transform={`translate(0 ${y})`}>
                  <ellipse rx={r as number} ry={Math.round((r as number) * 0.85)} fill={c} fillOpacity={o as number} />
                  <ellipse rx={Math.round((r as number) * 0.42)} ry={Math.round((r as number) * 0.3)} fill="black" fillOpacity=".25" />
                </g>
              </g>
            ))}
          </g>
          <rect x="8" y="60" width="184" height="88" rx="44" fill="none" stroke={c} strokeWidth="4" />
        </svg>
      );
    case "bones":
      return (
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <g className="home-spin" style={{ transformOrigin: "150px 48px" }}>
            <circle cx="150" cy="48" r="16" fill={c} />
            <g stroke={c} strokeWidth="4" strokeLinecap="round">
              <line x1="150" y1="20" x2="150" y2="26" />
              <line x1="150" y1="70" x2="150" y2="76" />
              <line x1="122" y1="48" x2="128" y2="48" />
              <line x1="172" y1="48" x2="178" y2="48" />
            </g>
          </g>
          <g className="home-bob">
            <path d="M48 150a16 16 0 0 1 4-30 16 16 0 0 1 28-10l52-12a16 16 0 0 1 26 12 16 16 0 0 1-2 30 16 16 0 0 1-28 10l-52 12a16 16 0 0 1-28-12z" fill="white" stroke={c} strokeWidth="4" />
          </g>
        </svg>
      );
  }
}
