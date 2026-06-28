/* gcal.jsx — embedded live Google Calendar view */

function parseEmbed(input) {
  if (!input) return "";
  let s = input.trim();
  const m = s.match(/src=["']([^"']+)["']/i);     // full <iframe ...> pasted
  if (m) return m[1].replace(/&amp;/g, "&");
  if (/^https?:\/\//i.test(s)) return s;           // raw url
  if (/@|calendar\.google\.com/.test(s) || s.includes("group.calendar")) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    return `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(s)}&ctz=${encodeURIComponent(tz)}`;
  }
  return s;
}

function withMode(url, mode) {
  try { const u = new URL(url); u.searchParams.set("mode", mode); u.searchParams.set("showTitle", "0"); return u.toString(); }
  catch (e) { return url; }
}

const GCAL_MODES = [["MONTH", "Month"], ["WEEK", "Week"], ["AGENDA", "Agenda"]];

function gcalAccountBase(acct) { return `https://calendar.google.com/calendar/u/${acct ?? 0}`; }

function GCalWidget({ gcalUrl, setGcalUrl, mode, setMode }) {
  const [form, setForm] = useState(false);
  const [add, setAdd] = useState(false);
  const url = gcalUrl || "";

  return (
    <Card title="Google Calendar" icon="calendar"
      action={url
        ? <div className="gcal-actions">
            <div className="seg">
              {GCAL_MODES.map(([val, lbl]) => (
                <button key={val} className={"seg-btn" + (mode === val ? " on" : "")} onClick={() => setMode(val)}>{lbl}</button>
              ))}
            </div>
            <button className="btn primary sm" onClick={() => setAdd(true)}><Icons.plus size={13}/> Event</button>
            <a className="btn ghost sm" href={gcalAccountBase(0) + "/r"} target="_blank" rel="noopener"><Icons.ext size={13}/> Open</a>
            <button className="icon-btn" title="Change calendar" onClick={() => setForm(true)}><Icons.pencil size={14}/></button>
          </div>
        : null}>
      {url ? (
        <div className="gcal-frame">
          <iframe src={withMode(url, mode || "MONTH")} title="Google Calendar" frameBorder="0" scrolling="no" />
        </div>
      ) : (
        <div className="gcal-empty">
          <div className="gcal-empty-ic"><Icons.calendar size={30} /></div>
          <p className="gcal-empty-title">Your live Google Calendar</p>
          <div className="gcal-steps">
            <div className="gcal-step"><span className="gcal-n">1</span><span>Open <b>Google Calendar → Settings</b></span></div>
            <div className="gcal-step"><span className="gcal-n">2</span><span>Pick your calendar → <b>Integrate calendar</b></span></div>
            <div className="gcal-step"><span className="gcal-n">3</span><span>Copy the <b>Embed code</b> (or public URL)</span></div>
          </div>
          <button className="btn primary" onClick={() => setForm(true)}><Icons.plus size={14}/> Connect calendar</button>
          <p className="gcal-note">The embedded view is read-only (Google’s rule). To <b>add or edit</b> events, use the <b>＋ Event</b> button once connected — it opens Google’s event editor, pre-filled, and saves to your real calendar.</p>
        </div>
      )}
      {form && <GCalForm current={url} onSave={(u) => { setGcalUrl(u); setForm(false); }} onClose={() => setForm(false)} onClear={() => { setGcalUrl(""); setForm(false); }} />}
      {add && <GCalAddForm onClose={() => setAdd(false)} />}
    </Card>
  );
}

function GCalForm({ current, onSave, onClose, onClear }) {
  const [raw, setRaw] = useState(current);
  const preview = parseEmbed(raw);
  const ok = preview && /^https?:\/\//i.test(preview);
  return (
    <Modal title="Connect Google Calendar" onClose={onClose}
      footer={<>
        {current && <button className="btn ghost" style={{marginRight:"auto",color:"var(--danger)"}} onClick={onClear}>Disconnect</button>}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={() => ok && onSave(preview)}>Save</button>
      </>}>
      <div className="field">
        <label>Embed code, public URL, or calendar address</label>
        <textarea className="textarea" rows="4" autoFocus value={raw} onChange={e => setRaw(e.target.value)}
          placeholder={'Paste the <iframe …> embed code from Google Calendar settings,\nor a calendar address like yourname@gmail.com'} />
      </div>
      {raw && (ok
        ? <p className="gcal-ok">✓ Looks good — your calendar will load below once saved.</p>
        : <p className="gcal-bad">Couldn’t read a calendar from that. Paste the full embed code or a calendar address.</p>)}
      <p className="gcal-help">Tip: in Google Calendar, the embed lives under <b>Settings → [your calendar] → Integrate calendar → Embed code</b>. Your calendar must be set to “public” (or shared) for it to display.</p>
    </Modal>
  );
}

function GCalAddForm({ onClose }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayISO());
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [allDay, setAllDay] = useState(false);
  const [details, setDetails] = useState("");
  const [acct, setAcct] = useState(0);
  const ok = title.trim().length > 0;

  const buildUrl = () => {
    const ymd = date.replace(/-/g, "");
    let dates;
    if (allDay) {
      const d = new Date(date + "T00:00:00"); d.setDate(d.getDate() + 1);
      const next = d.toISOString().slice(0, 10).replace(/-/g, "");
      dates = `${ymd}/${next}`;
    } else {
      const s = start.replace(":", "") + "00";
      let e = (end || start).replace(":", "") + "00";
      if (!end || end <= start) { // default +1h
        const [h, m] = start.split(":").map(Number);
        const eh = String((h + 1) % 24).padStart(2, "0");
        e = eh + String(m).padStart(2, "0") + "00";
      }
      dates = `${ymd}T${s}/${ymd}T${e}`;
    }
    const p = new URLSearchParams({ action: "TEMPLATE", text: title.trim(), dates });
    if (details.trim()) p.set("details", details.trim());
    return `https://calendar.google.com/calendar/u/${acct}/r/eventedit?${p.toString()}`;
  };

  const create = () => { if (!ok) return; window.open(buildUrl(), "_blank", "noopener"); onClose(); };

  return (
    <Modal title="Add event to Google Calendar" onClose={onClose}
      footer={<>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={create}><Icons.ext size={14}/> Open in Google</button>
      </>}>
      <div className="field"><label>Title</label>
        <input className="input" autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Coffee with Sam" /></div>
      <div className="row2">
        <div className="field"><label>Date</label><DatePicker value={date} onChange={v => setDate(v || todayISO())} /></div>
        <div className="field"><label>Google account</label>
          <select className="select" value={acct} onChange={e => setAcct(+e.target.value)}>
            <option value={0}>1st (u/0)</option><option value={1}>2nd (u/1)</option>
            <option value={2}>3rd (u/2)</option><option value={3}>4th (u/3)</option>
          </select></div>
      </div>
      {!allDay && (
        <div className="row2">
          <div className="field"><label>Start</label><TimePicker value={start} onChange={setStart} /></div>
          <div className="field"><label>End</label><TimePicker value={end} onChange={setEnd} /></div>
        </div>
      )}
      <label className="gcal-allday"><input type="checkbox" checked={allDay} onChange={e => setAllDay(e.target.checked)} /> All-day event</label>
      <div className="field"><label>Notes (optional)</label>
        <textarea className="textarea" rows="2" value={details} onChange={e => setDetails(e.target.value)} placeholder="Anything to remember…" /></div>
      <p className="gcal-help">Opens Google Calendar in a new tab with these details filled in — just hit <b>Save</b> there and it lands in your real calendar. Refresh to see it appear above.</p>
    </Modal>
  );
}

Object.assign(window, { GCalWidget });
