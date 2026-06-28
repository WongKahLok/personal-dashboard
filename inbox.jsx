/* inbox.jsx — quick-launch tiles for Gmail / Outlook accounts (opens each in a new tab) */

function inboxUrl(item) {
  if (item.provider === "gmail") {
    // routing by the actual address is reliable across account order / login state;
    // AccountChooser lands on that mailbox (or prompts a login for it).
    if (item.email) return `https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(item.email)}&continue=${encodeURIComponent("https://mail.google.com/mail/")}`;
    return `https://mail.google.com/mail/u/${item.acct ?? 0}/`;
  }
  if (item.email) return (item.acct === "office"
    ? "https://outlook.office.com/mail/" : "https://outlook.live.com/mail/") + "?login_hint=" + encodeURIComponent(item.email);
  return item.acct === "office" ? "https://outlook.office.com/mail/" : "https://outlook.live.com/mail/";
}
const PROVIDERS = {
  gmail:   { name: "Gmail",   color: "#e0726b" },
  outlook: { name: "Outlook", color: "#5b9dff" },
};

function InboxWidget({ inboxes, setInboxes, editMode }) {
  const [editing, setEditing] = useState(null);
  const save = (item) => {
    setInboxes(prev => prev.some(p => p.id === item.id) ? prev.map(p => p.id === item.id ? item : p) : [...prev, item]);
    setEditing(null);
  };
  const del = (id) => setInboxes(prev => prev.filter(p => p.id !== id));

  return (
    <Card title="Inboxes" icon="mail" count={inboxes.length}
      action={editMode && <button className="add-pill" onClick={() => setEditing({ id: uid(), label: "", provider: "gmail", acct: 0, _new: true })}><Icons.plus size={13}/> Account</button>}>
      <div className="inbox-list">
        {inboxes.map(m => {
          const p = PROVIDERS[m.provider] || PROVIDERS.gmail;
          const hint = m.email ? m.email : (m.provider === "gmail" ? `mail.google.com · u/${m.acct ?? 0}` : (m.acct === "office" ? "outlook.office.com" : "outlook.live.com"));
          return (
            <a key={m.id} className="inbox-row" href={editMode ? undefined : inboxUrl(m)} target="_blank" rel="noopener"
               onClick={e => { if (editMode) { e.preventDefault(); setEditing(m); } }}>
              <span className="inbox-ic" style={{ color: p.color, background: `color-mix(in oklch, ${p.color} 16%, transparent)` }}><Icons.mail size={17} /></span>
              <span className="inbox-main">
                <span className="inbox-label">{m.label || p.name}</span>
                <span className="inbox-hint">{hint}</span>
              </span>
              {editMode ? <span className="inbox-act"><Icons.pencil size={13}/></span> : <span className="inbox-act"><Icons.ext size={13}/></span>}
            </a>
          );
        })}
        {inboxes.length === 0 && <div className="empty">No accounts. Turn on Edit Mode to add inboxes.</div>}
      </div>
      <p className="inbox-note">Tip: Gmail tabs open by sign-in order (u/0 = first account you logged into). If one opens the wrong account, switch the order or edit it in Edit Mode.</p>
      {editing && <InboxForm item={editing} onSave={save} onClose={() => setEditing(null)}
        onDelete={editing._new ? null : () => { del(editing.id); setEditing(null); }} />}
    </Card>
  );
}

/* ---- compact header launcher ---- */
function InboxBar({ inboxes, setInboxes, editMode }) {
  const [editing, setEditing] = useState(null);
  const save = (item) => {
    setInboxes(prev => prev.some(p => p.id === item.id) ? prev.map(p => p.id === item.id ? item : p) : [...prev, item]);
    setEditing(null);
  };
  const del = (id) => setInboxes(prev => prev.filter(p => p.id !== id));

  const shown = editMode ? inboxes : inboxes.slice(0, 1);
  let gmailN = 0;
  return (
    <div className="inbox-bar">
      <span className="inbox-bar-label"><Icons.mail size={14}/> Inboxes</span>
      <div className="inbox-chips">
        {shown.map((m, idx) => {
          const p = PROVIDERS[m.provider] || PROVIDERS.gmail;
          const badge = m.email ? m.email.trim()[0].toUpperCase() : (m.provider === "gmail" ? String((gmailN++) + 1) : (m.acct === "office" ? "W" : "P"));
          return (
            <a key={m.id} className="inbox-chip" href={editMode ? undefined : inboxUrl(m)} target="_blank" rel="noopener"
               title={(m.label || p.name) + " — " + inboxUrl(m)}
               onClick={e => { if (editMode) { e.preventDefault(); setEditing(m); } }}>
              <span className="inbox-chip-ic" style={{ color: p.color, background: `color-mix(in oklch, ${p.color} 18%, transparent)`, borderColor: `color-mix(in oklch, ${p.color} 40%, transparent)` }}>
                {idx === 0 ? (
                  <><Icons.mail size={16} /><span className="inbox-chip-badge" style={{ background: p.color }}>{badge}</span></>
                ) : (
                  <span className="inbox-chip-initial" style={{ color: p.color }}>{badge}</span>
                )}
              </span>
            </a>
          );
        })}
        {editMode && <button className="inbox-chip add" title="Add inbox"
          onClick={() => setEditing({ id: uid(), label: "", provider: "gmail", acct: 0, _new: true })}>
          <span className="inbox-chip-ic"><Icons.plus size={16} /></span>
        </button>}
      </div>
      {editing && <InboxForm item={editing} onSave={save} onClose={() => setEditing(null)}
        onDelete={editing._new ? null : () => { del(editing.id); setEditing(null); }} />}
    </div>
  );
}

function InboxForm({ item, onSave, onClose, onDelete }) {
  const [label, setLabel] = useState(item.label);
  const [provider, setProvider] = useState(item.provider);
  const [acct, setAcct] = useState(item.acct);
  const [email, setEmail] = useState(item.email || "");
  // keep acct valid when switching provider
  const onProvider = (v) => { setProvider(v); setAcct(v === "gmail" ? 0 : "live"); };
  const ok = true;
  return (
    <Modal title={item._new ? "Add inbox" : "Edit inbox"} onClose={onClose}
      footer={<>
        {onDelete && <button className="btn ghost" style={{marginRight:"auto",color:"var(--danger)"}} onClick={onDelete}>Remove</button>}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={() => onSave({ id: item.id, label: label.trim(), provider, acct, email: email.trim() })}>Save</button>
      </>}>
      <div className="field"><label>Label</label>
        <input className="input" autoFocus value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Work Gmail, Personal Outlook" /></div>
      <div className="field"><label>Email address <span style={{textTransform:"none",color:"var(--accent)",fontWeight:600}}>— recommended for a valid link</span></label>
        <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@gmail.com" />
        <span style={{fontSize:11,color:"var(--text-faint)"}}>With your address the link opens the right mailbox directly. Leave blank to fall back to sign-in order.</span></div>
      <div className="field"><label>Provider</label>
        <select className="select" value={provider} onChange={e => onProvider(e.target.value)}>
          <option value="gmail">Gmail</option><option value="outlook">Outlook</option>
        </select></div>
      {provider === "gmail" ? (
        <div className="field"><label>If no email — which signed-in Gmail</label>
          <select className="select" value={acct} onChange={e => setAcct(+e.target.value)}>
            <option value={0}>1st account (u/0)</option>
            <option value={1}>2nd account (u/1)</option>
            <option value={2}>3rd account (u/2)</option>
            <option value={3}>4th account (u/3)</option>
            <option value={4}>5th account (u/4)</option>
          </select></div>
      ) : (
        <div className="field"><label>Outlook type</label>
          <select className="select" value={acct} onChange={e => setAcct(e.target.value)}>
            <option value="live">Personal (outlook.com / Hotmail)</option>
            <option value="office">Work / School (Microsoft 365)</option>
          </select></div>
      )}
    </Modal>
  );
}

Object.assign(window, { InboxWidget, InboxBar });
