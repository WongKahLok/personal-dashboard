/* ui.jsx — shared primitives + line icons (exported to window) */
const { useState, useEffect, useRef, useCallback } = React;

/* ---- tiny line-icon set (stroke glyphs, 1.6px) ---- */
function Icon({ d, size = 16, fill, vb = "0 0 24 24", style }) {
  return (
    <svg width={size} height={size} viewBox={vb} fill={fill || "none"}
         stroke={fill ? "none" : "currentColor"} strokeWidth="1.7"
         strokeLinecap="round" strokeLinejoin="round" style={style}>
      {d}
    </svg>
  );
}
const Icons = {
  calendar: (p) => <Icon {...p} d={<>
    <rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 2.5v4M16 2.5v4"/></>} />,
  check:   (p) => <Icon {...p} d={<><path d="M4 12.5l5 5 11-12"/></>} />,
  flag:    (p) => <Icon {...p} d={<><path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/></>} />,
  target:  (p) => <Icon {...p} d={<><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/></>} />,
  link:    (p) => <Icon {...p} d={<><path d="M9.5 14.5l5-5M8 11l-2.5 2.5a3.5 3.5 0 005 5L13 16M16 13l2.5-2.5a3.5 3.5 0 00-5-5L11 8"/></>} />,
  news:    (p) => <Icon {...p} d={<><path d="M4 5h12v14H5a1.5 1.5 0 01-1.5-1.5V5z"/><path d="M16 8h3.5V18a1.5 1.5 0 01-3 0V5M7 9h6M7 12.5h6M7 16h4"/></>} />,
  note:    (p) => <Icon {...p} d={<><path d="M5 3.5h9l5 5V20a1.5 1.5 0 01-1.5 1.5h-12A1.5 1.5 0 014 20V5a1.5 1.5 0 011.5-1.5z"/><path d="M14 3.5V8.5h5M8 13h8M8 16.5h5"/></>} />,
  mail:    (p) => <Icon {...p} d={<><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/></>} />,
  plus:    (p) => <Icon {...p} d={<><path d="M12 5v14M5 12h14"/></>} />,
  x:       (p) => <Icon {...p} d={<><path d="M6 6l12 12M18 6L6 18"/></>} />,
  pencil:  (p) => <Icon {...p} d={<><path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/><path d="M14 5l3 3"/></>} />,
  trash:   (p) => <Icon {...p} d={<><path d="M4 7h16M9 7V4.5h6V7M6 7l1 12.5A1.5 1.5 0 008.5 21h7a1.5 1.5 0 001.5-1.5L18 7M10 11v6M14 11v6"/></>} />,
  chevL:   (p) => <Icon {...p} d={<><path d="M15 5l-7 7 7 7"/></>} />,
  chevR:   (p) => <Icon {...p} d={<><path d="M9 5l7 7-7 7"/></>} />,
  clock:   (p) => <Icon {...p} d={<><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></>} />,
  up:      (p) => <Icon {...p} d={<><path d="M12 19V6M6 11l6-6 6 6"/></>} />,
  down:    (p) => <Icon {...p} d={<><path d="M12 5v13M6 13l6 6 6-6"/></>} />,
  ext:     (p) => <Icon {...p} d={<><path d="M14 4h6v6M20 4l-9 9M18 13v5.5A1.5 1.5 0 0116.5 20h-11A1.5 1.5 0 014 18.5v-11A1.5 1.5 0 015.5 6H11"/></>} />,
  drag:    (p) => <Icon {...p} d={<><circle cx="9" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.3" fill="currentColor" stroke="none"/></>} />,
  palette: (p) => <Icon {...p} d={<><path d="M12 3.5a8.5 8.5 0 100 17c1.2 0 1.8-.9 1.8-1.8 0-.6-.3-1-.7-1.4-.4-.4-.6-.8-.6-1.3 0-1 .8-1.8 1.8-1.8H16a4.5 4.5 0 004.5-4.5C20.5 6.4 16.7 3.5 12 3.5z"/><circle cx="7.5" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="11" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" stroke="none"/></>} />,
  image:   (p) => <Icon {...p} d={<><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M3.5 16.5l5-4 4 3 3-2.5 5 4"/></>} />,
};

/* ---- Card shell ---- */
function Card({ title, icon, count, action, children, scroll, className = "" }) {
  const I = icon ? Icons[icon] : null;
  return (
    <section className={"card " + className}>
      <div className="card-head">
        <h2>{I && <span className="ic"><I size={16} /></span>}{title}</h2>
        {count != null && <span className="count">{count}</span>}
        <span className="head-spacer" />
        {action}
      </div>
      <div className={"card-body" + (scroll ? " scroll" : "")}>{children}</div>
    </section>
  );
}

/* ---- Modal ---- */
function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <span style={{ flex: 1 }} />
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icons.x size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---- helpers ---- */
const uid = () => Math.random().toString(36).slice(2, 9);
const COLORS = ["#6f8fef", "#5bbf8a", "#e0b36b", "#d98a8a", "#b88ae0", "#6fcfe0"];

function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function daysUntil(iso) {
  if (!iso) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const d = new Date(iso + "T00:00:00");
  return Math.round((d - today) / 86400000);
}
function todayISO() {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0,10);
}

/* ---- DatePicker ---- */
function DatePicker({ value, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const trigRef = useRef(null);
  const popRef = useRef(null);
  const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DOW = ["Su","Mo","Tu","We","Th","Fr","Sa"];
  const today = todayISO();
  const dateObj = value ? new Date(value + "T00:00:00") : null;
  const [viewY, setViewY] = useState(() => dateObj ? dateObj.getFullYear() : new Date().getFullYear());
  const [viewM, setViewM] = useState(() => dateObj ? dateObj.getMonth() : new Date().getMonth());

  useEffect(() => {
    if (value) { const d = new Date(value + "T00:00:00"); setViewY(d.getFullYear()); setViewM(d.getMonth()); }
  }, [value]);

  const openPick = () => {
    if (!open && trigRef.current) {
      const r = trigRef.current.getBoundingClientRect();
      const popW = 234;
      let left = r.left;
      if (left + popW > window.innerWidth - 8) left = Math.max(8, window.innerWidth - popW - 8);
      let top = r.bottom + 5;
      if (top + 280 > window.innerHeight - 8) top = r.top - 280 - 5;
      setPos({ top, left });
    }
    setOpen(o => !o);
  };

  useEffect(() => {
    if (!open) return;
    const h = e => { if (!trigRef.current?.contains(e.target) && !popRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const prevM = () => { if (viewM === 0) { setViewY(y=>y-1); setViewM(11); } else setViewM(m=>m-1); };
  const nextM = () => { if (viewM === 11) { setViewY(y=>y+1); setViewM(0); } else setViewM(m=>m+1); };
  const days = new Date(viewY, viewM + 1, 0).getDate();
  const firstDow = new Date(viewY, viewM, 1).getDay();

  const pick = d => {
    onChange(`${viewY}-${String(viewM+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`);
    setOpen(false);
  };

  const label = value
    ? new Date(value + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : (placeholder || "Pick a date");

  return (
    <div className="dp-wrap">
      <button type="button" className={"dp-trig" + (open ? " open" : "") + (!value ? " empty" : "")} ref={trigRef} onClick={openPick}>
        <Icons.calendar size={13} /><span>{label}</span>
      </button>
      {open && ReactDOM.createPortal(
        <div className="dp-pop" ref={popRef} style={{ top: pos.top, left: pos.left }}>
          <div className="dp-nav">
            <button className="icon-btn" onClick={prevM}><Icons.chevL size={13}/></button>
            <span className="dp-navtitle">{MONTH_NAMES[viewM]} {viewY}</span>
            <button className="icon-btn" onClick={nextM}><Icons.chevR size={13}/></button>
          </div>
          <div className="dp-dow">{DOW.map(d => <span key={d}>{d}</span>)}</div>
          <div className="dp-grid">
            {Array.from({length: firstDow}).map((_,i) => <span key={"e"+i} />)}
            {Array.from({length: days}).map((_,i) => {
              const day = i + 1;
              const iso = `${viewY}-${String(viewM+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
              return (
                <button key={day} type="button"
                  className={"dp-day" + (iso === today ? " dp-today" : "") + (iso === value ? " dp-sel" : "")}
                  onClick={() => pick(day)}>{day}</button>
              );
            })}
          </div>
          {value && <button type="button" className="dp-clear" onClick={() => { onChange(""); setOpen(false); }}>Clear date</button>}
        </div>,
        document.body
      )}
    </div>
  );
}

/* ---- TimePicker ---- */
function TimePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const trigRef = useRef(null);
  const popRef = useRef(null);
  const hourRef = useRef(null);
  const minRef = useRef(null);
  const ITEM_H = 36;
  const MINS = [0,5,10,15,20,25,30,35,40,45,50,55];

  const parse = v => { if (!v) return { h: 9, m: 0 }; const [hh,mm] = v.split(":").map(Number); return { h: isNaN(hh)?9:hh, m: isNaN(mm)?0:mm }; };
  const { h: initH, m: initM } = parse(value);
  const [selH, setSelH] = useState(initH);
  const [selM, setSelM] = useState(initM);
  const selHRef = useRef(selH); selHRef.current = selH;
  const selMRef = useRef(selM); selMRef.current = selM;

  useEffect(() => { const { h, m } = parse(value); setSelH(h); setSelM(m); }, [value]);

  const openPick = () => {
    if (!open && trigRef.current) {
      const r = trigRef.current.getBoundingClientRect();
      const popW = 150;
      let left = r.left;
      if (left + popW > window.innerWidth - 8) left = Math.max(8, window.innerWidth - popW - 8);
      let top = r.bottom + 5;
      if (top + 240 > window.innerHeight - 8) top = r.top - 240 - 5;
      setPos({ top, left });
    }
    setOpen(o => !o);
  };

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      if (hourRef.current) hourRef.current.scrollTop = selHRef.current * ITEM_H;
      if (minRef.current) { const mi = MINS.indexOf(selMRef.current); if (mi >= 0) minRef.current.scrollTop = mi * ITEM_H; }
    }, 20);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = e => { if (!trigRef.current?.contains(e.target) && !popRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const hTimer = useRef(null);
  const mTimer = useRef(null);

  const onHourScroll = e => {
    const top = e.target.scrollTop;
    clearTimeout(hTimer.current);
    hTimer.current = setTimeout(() => {
      const h = Math.max(0, Math.min(23, Math.round(top / ITEM_H)));
      setSelH(h); selHRef.current = h;
      onChange(`${String(h).padStart(2,"0")}:${String(selMRef.current).padStart(2,"0")}`);
    }, 80);
  };

  const onMinScroll = e => {
    const top = e.target.scrollTop;
    clearTimeout(mTimer.current);
    mTimer.current = setTimeout(() => {
      const idx = Math.max(0, Math.min(MINS.length-1, Math.round(top / ITEM_H)));
      const m = MINS[idx];
      setSelM(m); selMRef.current = m;
      onChange(`${String(selHRef.current).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
    }, 80);
  };

  const display = value ? `${String(selH).padStart(2,"0")}:${String(selM).padStart(2,"0")}` : "Set time";

  return (
    <div className="tp-wrap">
      <button type="button" className={"dp-trig" + (open ? " open" : "") + (!value ? " empty" : "")} ref={trigRef} onClick={openPick}>
        <Icons.clock size={13}/><span>{display}</span>
      </button>
      {open && ReactDOM.createPortal(
        <div className="tp-pop" ref={popRef} style={{ top: pos.top, left: pos.left }}>
          <div className="tp-drums">
            <div className="tp-col">
              <div className="tp-scroll" ref={hourRef} onScroll={onHourScroll}>
                <div className="tp-pad" />
                {Array.from({length:24}).map((_,i) => (
                  <div key={i} className={"tp-item" + (i===selH ? " sel" : "")}
                    onClick={() => { setSelH(i); selHRef.current=i; hourRef.current?.scrollTo({top:i*ITEM_H,behavior:"smooth"}); onChange(`${String(i).padStart(2,"0")}:${String(selMRef.current).padStart(2,"0")}`); }}>
                    {String(i).padStart(2,"0")}
                  </div>
                ))}
                <div className="tp-pad" />
              </div>
            </div>
            <div className="tp-colon">:</div>
            <div className="tp-col">
              <div className="tp-scroll" ref={minRef} onScroll={onMinScroll}>
                <div className="tp-pad" />
                {MINS.map((mv,i) => (
                  <div key={mv} className={"tp-item" + (mv===selM ? " sel" : "")}
                    onClick={() => { setSelM(mv); selMRef.current=mv; minRef.current?.scrollTo({top:i*ITEM_H,behavior:"smooth"}); onChange(`${String(selHRef.current).padStart(2,"0")}:${String(mv).padStart(2,"0")}`); }}>
                    {String(mv).padStart(2,"0")}
                  </div>
                ))}
                <div className="tp-pad" />
              </div>
            </div>
          </div>
          <div className="tp-highlight" />
          {value && <button type="button" className="tp-clear" onClick={() => { onChange(""); setOpen(false); }}>Clear</button>}
        </div>,
        document.body
      )}
    </div>
  );
}

Object.assign(window, { Icon, Icons, Card, Modal, uid, COLORS, fmtDate, daysUntil, todayISO,
  useState, useEffect, useRef, useCallback, DatePicker, TimePicker });
