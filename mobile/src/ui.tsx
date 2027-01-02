import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ApiError } from "./api";
import { useWords, type Words } from "./i18n";

const ICONS: Record<string, string> = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", reports: "M6 3h9l4 4v14H6zM9 12h7M9 16h7", questions: "M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  back: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18", camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  warn: "M12 4l9 16H3zM12 10v4M12 17v.5", ok: "M5 12l5 5 9-10", stop: "M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 7v6M12 16v1", help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.5v.5",
  lock: "M5 10h14v10H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v2.5", noai: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM6.5 6.5l11 11", trash: "M5 7h14M10 4h4M7 7l1 13h8l1-13M10 11v5M14 11v5",
  pause: "M8 5v14M16 5v14", play: "M8 5l11 7-11 7z", plus: "M12 5v14M5 12h14", down: "M6 9l6 6 6-6", right: "M9 5l7 7-7 7", file: "M6 3h9l4 4v14H6z", clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
};
export const Icon = ({ name, size = 24 }: { name: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export const Logo = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true" fill="#116B54" stroke="#116B54" strokeLinecap="round">
    <path d="M50 150L75 90L125 90L115 130M125 90L165 42" fill="none" strokeWidth={12} /><path d="M175 37L152 43L167 58Z" />
    {[[50, 150, 13], [75, 90, 13], [125, 90, 13], [115, 130, 13], [80, 25, 11], [50, 50, 11], [30, 100, 11], [118, 45, 11], [170, 106, 11], [150, 151, 11], [102, 180, 11]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
  </svg>
);

// Pressing a button while typing: the keyboard closes only after the press counts,
// so the button cannot slide away from under the finger.
export const Button = ({ kind = "main", icon, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "main" | "line" | "red" | "redline" | "text"; icon?: string }) => (
  <button type="button" {...p} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { (document.activeElement as HTMLElement | null)?.blur(); p.onClick?.(e); }} className={`btn ${kind} ${p.className ?? ""}`}>{icon && <Icon name={icon} size={22} />}{children}</button>
);

export function Bar({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  const { t } = useWords();
  return <header className="bar"><button className="icon" aria-label={t.back} onClick={onBack}><Icon name="back" /></button><h1>{title}</h1>{right}</header>;
}

export const Spinner = ({ label }: { label: string }) => <div className="center" role="status"><div className="spin" /><p>{label}</p></div>;

export function errorText(e: unknown, t: Words): string {
  if (e instanceof ApiError) {
    if (e.code === "offline") return t.offline;
    if (e.status === 503) return t.busy;
    if (e.status === 429) return t.tooFast;
  }
  return t.broken;
}

export function Problem({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useWords();
  return <div className="center" role="alert"><p>{errorText(error, t)}</p><Button kind="line" onClick={retry}>{t.tryAgain}</Button></div>;
}

/** A sheet from the bottom. Back button and the close action both cancel it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    box.current?.focus();
    const back = (e: Event) => {
      e.preventDefault();
      close.current();
    };
    window.addEventListener("app-back", back);
    return () => window.removeEventListener("app-back", back);
  }, []);
  return (
    <div className="shade" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}><h2>{title}</h2>{children}</div>
    </div>
  );
}
