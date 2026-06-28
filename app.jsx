/* app.jsx — state, persistence, shell, tweaks */

const STORE_KEY = "kahlok-dashboard-v1";

/* ============================================================
   PASTE YOUR GOOGLE CALENDAR HERE to bake it in permanently.
   Put your <iframe ...> embed code, a public calendar URL, or
   your calendar address (e.g. you@gmail.com) between the quotes.
   Leave it "" to connect from the dashboard UI instead.
   ============================================================ */
const MY_CALENDAR = '<iframe src="https://calendar.google.com/calendar/embed?src=wong87321%40gmail.com&ctz=Asia%2FKuala_Lumpur" style="border: 0" width="800" height="600" frameborder="0" scrolling="no"></iframe>';

const SEED = {
  profile: { name: "Kah Lok", photo: null },
  events: (() => {
    const t = new Date();const iso = (off) => {const d = new Date(t);d.setDate(d.getDate() + off);return d.toISOString().slice(0, 10);};
    return [
    { id: uid(), title: "Team standup", date: iso(0), time: "09:30", color: "#6f8fef" },
    { id: uid(), title: "Gym", date: iso(0), time: "18:00", color: "#5bbf8a" },
    { id: uid(), title: "Project review", date: iso(1), time: "14:00", color: "#b88ae0" },
    { id: uid(), title: "Dinner w/ Sam", date: iso(2), time: "19:30", color: "#e0b36b" },
    { id: uid(), title: "Dentist", date: iso(5), time: "11:00", color: "#6fcfe0" }];

  })(),
  tasks: (() => {
    const t = new Date();const iso = (off) => {const d = new Date(t);d.setDate(d.getDate() + off);return d.toISOString().slice(0, 10);};
    return [
    { id: uid(), text: "Reply to landlord email", done: false, prio: "high", due: iso(0) },
    { id: uid(), text: "Submit expense report", done: false, prio: "med", due: iso(2) },
    { id: uid(), text: "Renew gym membership", done: false, prio: "low", due: "" },
    { id: uid(), text: "Book flights for trip", done: false, prio: "med", due: iso(6) },
    { id: uid(), text: "Water the plants", done: true, prio: "low", due: "" }];

  })(),
  deadlines: (() => {
    const t = new Date();const iso = (off) => {const d = new Date(t);d.setDate(d.getDate() + off);return d.toISOString().slice(0, 10);};
    return [
    { id: uid(), category: "Work", task: "Q3 strategy deck", deadline: iso(4), progress: 60, color: "#6f8fef" },
    { id: uid(), category: "Personal", task: "Tax filing", deadline: iso(12), progress: 25, color: "#5bbf8a" },
    { id: uid(), category: "Work", task: "Client handoff docs", deadline: iso(1), progress: 80, color: "#6f8fef" },
    { id: uid(), category: "Learning", task: "Finish React course", deadline: iso(20), progress: 45, color: "#b88ae0" }];

  })(),
  links: [
  { id: uid(), label: "Notion", url: "https://www.notion.so" },
  { id: uid(), label: "Google Calendar", url: "https://calendar.google.com" },
  { id: uid(), label: "Gmail", url: "https://mail.google.com" },
  { id: uid(), label: "GitHub", url: "https://github.com" },
  { id: uid(), label: "Drive", url: "https://drive.google.com" },
  { id: uid(), label: "Bloomberg", url: "https://www.bloomberg.com" }],

  news: [
  { id: uid(), tag: "Markets", headline: "Markets — live coverage & movers", source: "Bloomberg", time: "Live", url: "https://www.bloomberg.com/markets" },
  { id: uid(), tag: "Economy", headline: "Fed, rates & the latest economic data", source: "Reuters", time: "Live", url: "https://www.reuters.com/markets/" },
  { id: uid(), tag: "Earnings", headline: "Earnings, tech & company news", source: "CNBC", time: "Live", url: "https://www.cnbc.com/markets/" },
  { id: uid(), tag: "Crypto", headline: "Bitcoin, ETH & crypto markets", source: "CoinDesk", time: "Live", url: "https://www.coindesk.com/markets/" },
  { id: uid(), tag: "Macro", headline: "Commodities, oil & global macro", source: "FT", time: "Live", url: "https://www.ft.com/markets" }],

  ticker: [
  { sym: "SPX", price: "5,431.20", change: 0.42 },
  { sym: "NDX", price: "19,210.4", change: 0.88 },
  { sym: "DJI", price: "38,905.7", change: -0.15 },
  { sym: "AAPL", price: "214.30", change: 1.21 },
  { sym: "NVDA", price: "131.88", change: 2.640 },
  { sym: "TSLA", price: "182.47", change: -0.93 },
  { sym: "BTC", price: "71,240", change: 0.55 },
  { sym: "ETH", price: "3,612", change: -1.10 }],

  notes: "• Pick up dry cleaning\n• Call mom this weekend\n• Idea: automate weekly report\n",
  docs: [
  { id: uid(), title: "Welcome — read me", color: "#6f8fef", updated: Date.now(),
    html: "<h1>Documents</h1><p>This is your scratch space for the kind of quick notes you used to keep in throwaway Word files.</p><ul><li><b>Edit</b> right here — it autosaves in your browser.</li><li><b>Save to laptop</b> writes a real Word-openable <b>.doc</b> to a folder you pick.</li><li>Each doc shows as an <b>icon</b> on this tab.</li></ul><p>Delete this whenever you like.</p>" }],
  finance: {
    currency: "SGD",
    budgets: {},
    bills: [
      { id: uid(), label: "Apartment rent", amount: 1400, day: 2, cur: "SGD" },
      { id: uid(), label: "Streaming + cloud", amount: 54, day: 9, cur: "SGD" },
      { id: uid(), label: "Electricity", amount: 96.7, day: 11, cur: "SGD" }
    ],
    entries: (() => {
      const y = new Date().getFullYear();
      const d = (m, day) => `${y}-${String(m).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
      return [
        { id: uid(), date: d(6, 1),  type: "income",  category: "Income",        desc: "Monthly salary",     method: "Bank", amount: 5200, notes: "" },
        { id: uid(), date: d(6, 2),  type: "expense", category: "Rent",          desc: "Apartment rent",     method: "Bank", amount: 1400, notes: "" },
        { id: uid(), date: d(6, 3),  type: "expense", category: "Groceries",     desc: "Weekly groceries",   method: "Card", amount: 182.4, notes: "" },
        { id: uid(), date: d(6, 5),  type: "expense", category: "Food & Dining", desc: "Lunch w/ team",      method: "Card", amount: 38.9, notes: "" },
        { id: uid(), date: d(6, 7),  type: "expense", category: "Transport",     desc: "Petrol",             method: "Card", amount: 120, notes: "" },
        { id: uid(), date: d(6, 9),  type: "expense", category: "Subscriptions", desc: "Streaming + cloud",  method: "Card", amount: 54, notes: "" },
        { id: uid(), date: d(6, 11), type: "expense", category: "Utilities",     desc: "Electricity",        method: "Bank", amount: 96.7, notes: "" }];
    })()
  },
  gcalUrl: parseEmbed(MY_CALENDAR),
  bg: { type: "theme", color: "#0b0d11", image: null },
  gcalMode: "MONTH",
  inboxes: [
  { id: uid(), label: "Gmail · Primary", provider: "gmail", acct: 0 },
  { id: uid(), label: "Gmail · Two", provider: "gmail", acct: 1 },
  { id: uid(), label: "Gmail · Three", provider: "gmail", acct: 2 },
  { id: uid(), label: "Gmail · Four", provider: "gmail", acct: 3 },
  { id: uid(), label: "Outlook · Personal", provider: "outlook", acct: "live" },
  { id: uid(), label: "Outlook · Work", provider: "outlook", acct: "office" }]

};

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return SEED;
    const parsed = JSON.parse(raw);
    const merged = { ...SEED, ...parsed, profile: { ...SEED.profile, ...(parsed.profile || {}) } };
    // migration: old sample headlines linked to stale searches — swap to live finance sites
    if (Array.isArray(merged.news)) {
      merged.news = merged.news.map(n => ({ url: "", ...n }));
      if (merged.news.length && merged.news.every(n => !n.url)) merged.news = SEED.news;
    }
    if (!Array.isArray(merged.docs)) merged.docs = SEED.docs;
    if (!merged.finance || !Array.isArray(merged.finance.entries)) merged.finance = SEED.finance;
    if (!Array.isArray(merged.finance.bills)) merged.finance.bills = [];
    if (!merged.finance.budgets || typeof merged.finance.budgets !== "object") merged.finance.budgets = {};
    // migration: legacy global "RM" → "MYR" currency code, and per-currency budget keys
    if (merged.finance.currency === "RM") merged.finance.currency = "MYR";
    {
      const dft = merged.finance.currency || "SGD";
      const b = merged.finance.budgets, sep = "\u241F";
      let migrated = false;
      Object.keys(b).forEach(k => { if (!k.includes(sep)) { b[k + sep + dft] = b[k]; delete b[k]; migrated = true; } });
      if (migrated) merged.finance.budgets = { ...b };
    }
    if (!merged.bg) merged.bg = SEED.bg;
    // baked-in calendar fills in when nothing is connected yet
    if (MY_CALENDAR && !merged.gcalUrl) merged.gcalUrl = parseEmbed(MY_CALENDAR);
    return merged;
  } catch (e) {return SEED;}
}

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "layout": "bento",
  "accent": "#6f8fef",
  "density": "comfy"
} /*EDITMODE-END*/;

function useStore() {
  const [data, setData] = useState(loadStore);
  useEffect(() => {
    const id = setTimeout(() => {try {localStorage.setItem(STORE_KEY, JSON.stringify(data));} catch (e) {}}, 200);
    return () => clearTimeout(id);
  }, [data]);
  const setKey = useCallback((key, updater) => {
    setData((prev) => ({ ...prev, [key]: typeof updater === "function" ? updater(prev[key]) : updater }));
  }, []);
  return [data, setKey];
}

/* ---- Clock ---- */
function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {const id = setInterval(() => setNow(new Date()), 1000);return () => clearInterval(id);}, []);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const date = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return (
    <div className="clock">
      <div className="time">{hh}:{mm}<span className="sec">:{ss}</span></div>
      <div className="date">{date}</div>
    </div>);

}

function greetWord() {
  const h = new Date().getHours();
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/* ---- Profile avatar ---- */
function Avatar({ profile, setProfile }) {
  const fileRef = useRef(null);
  const onFile = (e) => {
    const f = e.target.files[0];if (!f) return;
    const r = new FileReader();
    r.onload = () => setProfile((p) => ({ ...p, photo: r.result }));
    r.readAsDataURL(f);
  };
  const initials = (profile.name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="avatar-wrap" onClick={() => fileRef.current?.click()} title="Click to change photo">
      <div className="avatar">{profile.photo ? <img src={profile.photo} alt="me" /> : initials}</div>
      <div className="avatar-edit">Change<br />photo</div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
    </div>);

}

/* ---- App ---- */
function BgControls({ bg, setBg }) {
  const fileRef = useRef(null);
  const b = bg || { type: "theme" };
  const onFile = (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    const r = new FileReader();
    r.onload = () => setBg((prev) => ({ ...(prev || {}), type: "image", image: r.result }));
    r.readAsDataURL(f);
  };
  return (
    <>
      <TweakRadio label="Style" value={b.type || "theme"} options={["theme", "color", "image"]}
        onChange={(v) => setBg((prev) => ({ ...(prev || {}), type: v }))} />
      {b.type === "color" &&
        <TweakColor label="Color" value={b.color || "#0b0d11"}
          options={["#0b0d11", "#0e1217", "#12161d", "#0d1418", "#161019", "#1a1410"]}
          onChange={(v) => setBg((prev) => ({ ...(prev || {}), type: "color", color: v }))} />}
      {b.type === "image" &&
        <div className="twk-row">
          <div style={{ display: "flex", gap: 6 }}>
            <button className="twk-btn secondary" style={{ flex: 1 }} onClick={() => fileRef.current?.click()}>{b.image ? "Replace image…" : "Upload image…"}</button>
            {b.image && <button className="twk-btn secondary" onClick={() => setBg((prev) => ({ ...(prev || {}), image: null }))}>Clear</button>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
        </div>}
    </>);

}

function BackgroundModal({ bg, setBg, onClose }) {
  const b = bg || { type: "theme" };
  const fileRef = useRef(null);
  const BG_COLORS = ["#0b0d11", "#0e1217", "#12161d", "#0d1418", "#161019", "#1a1410", "#10120a", "#0a0a0a"];
  const onFile = (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    const r = new FileReader();
    r.onload = () => setBg((prev) => ({ ...(prev || {}), type: "image", image: r.result }));
    r.readAsDataURL(f);
  };
  return (
    <Modal title="Background & theme" onClose={onClose} footer={<button className="btn primary" onClick={onClose}>Done</button>}>
      <div className="field"><label>Style</label>
        <div className="seg" style={{ alignSelf: "flex-start" }}>
          {["theme", "color", "image"].map((s) => (
            <button key={s} className={"seg-btn" + (((b.type || "theme") === s) ? " on" : "")} onClick={() => setBg((prev) => ({ ...(prev || {}), type: s }))}>{s[0].toUpperCase() + s.slice(1)}</button>
          ))}
        </div>
      </div>
      {(b.type || "theme") === "theme" && <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-dim)" }}>Using the default dark theme.</p>}
      {b.type === "color" && <div className="field"><label>Colour</label>
        <div className="swatches" style={{ flexWrap: "wrap", gap: 9 }}>
          {BG_COLORS.map((c) => <button key={c} className={"swatch" + ((b.color === c) ? " on" : "")} style={{ background: c, width: 32, height: 32 }} onClick={() => setBg((prev) => ({ ...(prev || {}), type: "color", color: c }))} />)}
        </div></div>}
      {b.type === "image" && <div className="field"><label>Image</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="btn" onClick={() => fileRef.current?.click()}>{b.image ? "Replace image…" : "Choose image…"}</button>
          {b.image && <button className="btn ghost" style={{ color: "var(--danger)" }} onClick={() => setBg((prev) => ({ ...(prev || {}), image: null }))}>Remove</button>}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
        </div>
        {b.image && <div className="bg-preview" style={{ backgroundImage: `url("${b.image}")` }} />}
        <span style={{ fontSize: 11, color: "var(--text-faint)" }}>The image is dimmed slightly so text stays readable.</span></div>}
    </Modal>);

}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [data, setKey] = useStore();
  const [editMode, setEditMode] = useState(false);
  const [bgOpen, setBgOpen] = useState(false);
  const [tab, setTab] = useState(() => { try { return localStorage.getItem("kahlok-tab") || "dashboard"; } catch (e) { return "dashboard"; } });
  useEffect(() => { try { localStorage.setItem("kahlok-tab", tab); } catch (e) {} }, [tab]);

  useEffect(() => {document.documentElement.style.setProperty("--accent", t.accent);}, [t.accent]);

  useEffect(() => {
    const b = data.bg || {};
    const body = document.body;
    if (b.type === "color" && b.color) {
      body.style.background = b.color;
      body.style.backgroundAttachment = "fixed";
    } else if (b.type === "image" && b.image) {
      body.style.background = `linear-gradient(rgba(8,10,14,.74), rgba(8,10,14,.84)), url("${b.image}") center / cover no-repeat fixed`;
    } else {
      body.style.background = "";
      body.style.backgroundAttachment = "";
    }
  }, [data.bg]);

  const cls = `app-root layout-${t.layout} density-${t.density}` + (editMode ? " editing" : "") + ` tab-${tab}`;

  return (
    <div className={cls}>
      <div className="app">
        <header className="topbar">
          <Avatar profile={data.profile} setProfile={(u) => setKey("profile", u)} />
          <div className="greeting">
            <span className="hello">{greetWord()}, <span className="name">{data.profile.name}</span></span>
            <span className="sub">{summary(data)}</span>
            <Clock />
          </div>
          <span className="topbar-spacer" />
          <div className="topbar-right">
            <div className="topbar-controls">
              <button className="theme-btn" onClick={() => setBgOpen(true)} title="Background & theme"><Icons.palette size={17} /></button>
              {tab === "dashboard" && <button className={"editmode-btn" + (editMode ? " on" : "")} onClick={() => setEditMode((v) => !v)}>
                <span className="dot" /> {editMode ? "Done editing" : "Edit mode"}
              </button>}
            </div>
            <InboxBar inboxes={data.inboxes} setInboxes={(u) => setKey("inboxes", u)} editMode={editMode} />
            <QuickLinksBar links={data.links} setLinks={(u) => setKey("links", u)} editMode={editMode} />
          </div>
        </header>

        <nav className="tabs">
          <button className={"tab" + (tab === "dashboard" ? " on" : "")} onClick={() => setTab("dashboard")}>
            <Icons.target size={15}/> Dashboard
          </button>
          <button className={"tab" + (tab === "docs" ? " on" : "")} onClick={() => setTab("docs")}>
            <Icons.note size={15}/> Documents
            {data.docs.length > 0 && <span className="tab-count">{data.docs.length}</span>}
          </button>
          <button className={"tab" + (tab === "finance" ? " on" : "")} onClick={() => setTab("finance")}>
            <Icons.flag size={15}/> Finance
          </button>
        </nav>

        {tab === "dashboard" ? (
          <div className="grid">
            <div className="area-gcal"><GCalWidget gcalUrl={data.gcalUrl} setGcalUrl={(u) => setKey("gcalUrl", u)} mode={data.gcalMode} setMode={(u) => setKey("gcalMode", u)} /></div>
            <div className="area-tasks"><TasksWidget tasks={data.tasks} setTasks={(u) => setKey("tasks", u)} editMode={editMode} /></div>
            <div className="area-dead"><DeadlinesWidget deadlines={data.deadlines} setDeadlines={(u) => setKey("deadlines", u)} /></div>
            <div className="area-news"><NewsWidget news={data.news} setNews={(u) => setKey("news", u)} ticker={data.ticker} setTicker={(u) => setKey("ticker", u)} editMode={editMode} /></div>
            <div className="area-notes"><NotesWidget notes={data.notes} setNotes={(u) => setKey("notes", u)} /></div>
          </div>
        ) : tab === "docs" ? (
          <DocsTab docs={data.docs} setDocs={(u) => setKey("docs", u)} />
        ) : (
          <FinanceTab finance={data.finance} setFinance={(u) => setKey("finance", u)} />
        )}
      </div>

      <datalist id="cat-list">{Array.from(new Set(data.deadlines.map((d) => d.category).filter(Boolean))).map((c) => <option key={c} value={c} />)}</datalist>

      {bgOpen && <BackgroundModal bg={data.bg} setBg={(u) => setKey("bg", u)} onClose={() => setBgOpen(false)} />}

      <TweaksPanel>
        <TweakSection label="Layout" />
        <TweakRadio label="Arrangement" value={t.layout} options={["bento", "sidebar", "columns"]} onChange={(v) => setTweak("layout", v)} />
        <TweakRadio label="Density" value={t.density} options={["compact", "regular", "comfy"]} onChange={(v) => setTweak("density", v)} />
        <TweakSection label="Accent" />
        <TweakColor label="Highlight color" value={t.accent}
        options={["#6f8fef", "#5bbf8a", "#e0b36b", "#d98a8a", "#b88ae0", "#6fcfe0"]} onChange={(v) => setTweak("accent", v)} />
        <TweakSection label="Background" />
        <BgControls bg={data.bg} setBg={(u) => setKey("bg", u)} />
        <TweakSection label="Data" />
        <TweakButton label="Reset to sample data" onClick={() => {if (confirm("Reset everything to the original sample data? Your changes will be lost.")) {localStorage.removeItem(STORE_KEY);location.reload();}}} />
      </TweaksPanel>
    </div>);

}

function summary(data) {
  const pend = data.tasks.filter((t) => !t.done).length;
  const dueSoon = data.deadlines.filter((d) => {const du = daysUntil(d.deadline);return du != null && du >= 0 && du <= 3 && d.progress < 100;}).length;
  const bits = [];
  bits.push(`${pend} task${pend !== 1 ? "s" : ""} pending`);
  if (dueSoon) bits.push(`${dueSoon} deadline${dueSoon !== 1 ? "s" : ""} due soon`);else
  bits.push("deadlines on track");
  return bits.join("  ·  ");
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);