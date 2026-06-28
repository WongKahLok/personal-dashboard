/* extras.jsx — News + ticker, Quick links, Notes scratchpad */

/* ---------------- NEWS + TICKER ---------------- */
/* Always-current source pages. Clicking a headline opens live coverage of that topic. */
const LIVE_SOURCES = [
  { name: "Bloomberg", url: "https://www.bloomberg.com/markets" },
  { name: "Reuters", url: "https://www.reuters.com/markets/" },
  { name: "CNBC", url: "https://www.cnbc.com/markets/" },
  { name: "FT", url: "https://www.ft.com/markets" },
  { name: "CoinDesk", url: "https://www.coindesk.com/markets/" },
];
// map a source name to its live finance page so clicks always land on real, current news
const SOURCE_URL = {
  "bloomberg": "https://www.bloomberg.com/markets",
  "reuters": "https://www.reuters.com/markets/",
  "cnbc": "https://www.cnbc.com/markets/",
  "ft": "https://www.ft.com/markets",
  "financial times": "https://www.ft.com/markets",
  "coindesk": "https://www.coindesk.com/markets/",
  "yahoo finance": "https://finance.yahoo.com/",
  "yahoo": "https://finance.yahoo.com/",
  "marketwatch": "https://www.marketwatch.com/markets",
  "wsj": "https://www.wsj.com/news/markets",
  "the wall street journal": "https://www.wsj.com/news/markets",
  "cnn": "https://www.cnn.com/business",
  "investing.com": "https://www.investing.com/news/",
};
const newsUrl = (n) => n.url || SOURCE_URL[(n.source || "").trim().toLowerCase()] || "https://finance.yahoo.com/";

function NewsWidget({ news, setNews, ticker, setTicker, editMode }) {
  const [editing, setEditing] = useState(null);
  const [editTicker, setEditTicker] = useState(false);

  const save = (item) => {
    setNews(prev => prev.some(p => p.id === item.id) ? prev.map(p => p.id===item.id?item:p) : [item, ...prev]);
    setEditing(null);
  };
  const del = (id) => setNews(prev => prev.filter(p => p.id !== id));

  return (
    <Card title="Finance & News" icon="news"
      action={editMode && <button className="add-pill" onClick={() => setEditing({ id: uid(), headline: "", source: "", time: "now", tag: "Markets", url: "", _new: true })}><Icons.plus size={13}/> Headline</button>}>
      {/* ticker */}
      <div className="ticker">
        <div className="ticker-track">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i} className="tk">
              <b>{t.sym}</b> {t.price}
              <em className={t.change >= 0 ? "up" : "down"}>{t.change >= 0 ? "▲" : "▼"} {Math.abs(t.change).toFixed(2)}%</em>
            </span>
          ))}
        </div>
        {editMode && <button className="ticker-edit icon-btn" onClick={() => setEditTicker(true)}><Icons.pencil size={13}/></button>}
      </div>

      {/* live source launcher — always-current pages */}
      <div className="news-sources">
        <span className="news-sources-lbl">Live</span>
        {LIVE_SOURCES.map(s => (
          <a key={s.name} className="news-src" href={s.url} target="_blank" rel="noopener">{s.name}</a>
        ))}
      </div>

      <div className="news-list">
        {news.map(n => (
          <article key={n.id} className="news-item">
            <span className="news-tag">{n.tag}</span>
            <div className="news-main">
              <a className="news-head" href={newsUrl(n)} target="_blank" rel="noopener">{n.headline}<Icons.ext size={11} className="news-head-ext" /></a>
              <span className="news-meta">{n.source}{n.source && n.time ? " · " : ""}{n.time}{!n.url ? " · live site" : ""}</span>
            </div>
            {editMode && <span className="news-actions">
              <button className="icon-btn" onClick={() => setEditing(n)}><Icons.pencil size={13}/></button>
              <button className="icon-btn danger" onClick={() => del(n.id)}><Icons.trash size={13}/></button>
            </span>}
          </article>
        ))}
        {news.length === 0 && <div className="empty">No headlines. Turn on Edit Mode to add some.</div>}
      </div>

      {editing && <NewsForm item={editing} onSave={save} onClose={() => setEditing(null)}
        onDelete={editing._new ? null : () => { del(editing.id); setEditing(null); }} />}
      {editTicker && <TickerForm ticker={ticker} setTicker={setTicker} onClose={() => setEditTicker(false)} />}
    </Card>
  );
}

function NewsForm({ item, onSave, onClose, onDelete }) {
  const [headline, setHeadline] = useState(item.headline);
  const [source, setSource] = useState(item.source);
  const [time, setTime] = useState(item.time);
  const [tag, setTag] = useState(item.tag);
  const [url, setUrl] = useState(item.url || "");
  const norm = (u) => !u.trim() ? "" : /^https?:\/\//.test(u) ? u.trim() : "https://" + u.trim();
  const ok = headline.trim().length > 0;
  return (
    <Modal title={item._new ? "Add headline" : "Edit headline"} onClose={onClose}
      footer={<>
        {onDelete && <button className="btn ghost" style={{marginRight:"auto",color:"var(--danger)"}} onClick={onDelete}>Delete</button>}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={() => ok && onSave({ id:item.id, headline:headline.trim(), source:source.trim(), time:time.trim(), tag:tag.trim()||"News", url:norm(url) })}>Save</button>
      </>}>
      <div className="field"><label>Headline</label>
        <textarea className="textarea" rows="2" autoFocus value={headline} onChange={e => setHeadline(e.target.value)} placeholder="e.g. Fed holds rates steady…" /></div>
      <div className="field"><label>Link (optional — opens when clicked)</label>
        <input className="input" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://… (leave blank to open a live news search)" /></div>
      <div className="row2">
        <div className="field"><label>Source</label><input className="input" value={source} onChange={e => setSource(e.target.value)} placeholder="Bloomberg" /></div>
        <div className="field"><label>Tag</label><input className="input" value={tag} onChange={e => setTag(e.target.value)} placeholder="Markets" /></div>
      </div>
      <div className="field"><label>When</label><input className="input" value={time} onChange={e => setTime(e.target.value)} placeholder="2h ago" /></div>
    </Modal>
  );
}

function TickerForm({ ticker, setTicker, onClose }) {
  const [rows, setRows] = useState(ticker.map(t => ({ ...t })));
  const upd = (i, k, v) => setRows(r => r.map((row,idx) => idx===i ? { ...row, [k]: v } : row));
  const add = () => setRows(r => [...r, { sym: "", price: "", change: 0 }]);
  const rm = (i) => setRows(r => r.filter((_,idx) => idx!==i));
  return (
    <Modal title="Edit market ticker" onClose={onClose}
      footer={<>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={() => { setTicker(rows.filter(r => r.sym.trim()).map(r => ({ sym: r.sym.trim().toUpperCase(), price: String(r.price), change: +r.change || 0 }))); onClose(); }}>Save</button>
      </>}>
      <div className="tk-edit-list">
        {rows.map((r,i) => (
          <div key={i} className="tk-edit-row">
            <input className="input" style={{width:"72px"}} value={r.sym} onChange={e => upd(i,"sym",e.target.value)} placeholder="SYM" />
            <input className="input" style={{flex:1}} value={r.price} onChange={e => upd(i,"price",e.target.value)} placeholder="Price" />
            <input className="input" type="number" step="0.01" style={{width:"82px"}} value={r.change} onChange={e => upd(i,"change",e.target.value)} placeholder="%" />
            <button className="icon-btn danger" onClick={() => rm(i)}><Icons.trash size={14}/></button>
          </div>
        ))}
      </div>
      <button className="add-pill" style={{alignSelf:"flex-start"}} onClick={add}><Icons.plus size={13}/> Add row</button>
    </Modal>
  );
}

/* ---------------- QUICK LINKS ---------------- */
function LinksWidget({ links, setLinks, editMode }) {
  const [editing, setEditing] = useState(null);
  const save = (item) => {
    setLinks(prev => prev.some(p => p.id === item.id) ? prev.map(p => p.id===item.id?item:p) : [...prev, item]);
    setEditing(null);
  };
  const del = (id) => setLinks(prev => prev.filter(p => p.id !== id));

  return (
    <Card title="Quick Links" icon="link" count={links.length}
      action={editMode && <button className="add-pill" onClick={() => setEditing({ id: uid(), label: "", url: "https://", _new: true })}><Icons.plus size={13}/> Link</button>}>
      <div className="link-grid">
        {links.map(l => {
          let host = ""; try { host = new URL(l.url).hostname; } catch(e) {}
          const letter = (l.label || host || "?").trim()[0]?.toUpperCase() || "?";
          return (
            <a key={l.id} className="link-tile" href={editMode ? undefined : l.url} target="_blank" rel="noopener"
               onClick={e => { if (editMode) { e.preventDefault(); setEditing(l); } }}>
              <span className="link-ico">
                <span className="link-letter" style={{ background: `color-mix(in oklch, ${COLORS[letter.charCodeAt(0)%COLORS.length]} 30%, transparent)`, color: COLORS[letter.charCodeAt(0)%COLORS.length] }}>{letter}</span>
                {host ? <img className="link-fav" src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`} alt="" loading="lazy"
                  onLoad={e => e.target.classList.add("show")} onError={e => e.target.remove()} /> : null}
              </span>
              <span className="link-label">{l.label || host}</span>
              {editMode ? <span className="link-edit"><Icons.pencil size={12}/></span> : <span className="link-ext"><Icons.ext size={12}/></span>}
            </a>
          );
        })}
        {links.length === 0 && <div className="empty" style={{gridColumn:"1/-1"}}>No links. Turn on Edit Mode to add shortcuts.</div>}
      </div>
      {editing && <LinkForm item={editing} onSave={save} onClose={() => setEditing(null)}
        onDelete={editing._new ? null : () => { del(editing.id); setEditing(null); }} />}
    </Card>
  );
}

function LinkForm({ item, onSave, onClose, onDelete }) {
  const [label, setLabel] = useState(item.label);
  const [url, setUrl] = useState(item.url);
  const norm = (u) => /^https?:\/\//.test(u) ? u : "https://" + u;
  const ok = url.trim() && url.trim() !== "https://";
  return (
    <Modal title={item._new ? "Add link" : "Edit link"} onClose={onClose}
      footer={<>
        {onDelete && <button className="btn ghost" style={{marginRight:"auto",color:"var(--danger)"}} onClick={onDelete}>Delete</button>}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={() => ok && onSave({ id:item.id, label:label.trim(), url:norm(url.trim()) })}>Save</button>
      </>}>
      <div className="field"><label>URL</label>
        <input className="input" autoFocus value={url} onChange={e => setUrl(e.target.value)} placeholder="notion.so" /></div>
      <div className="field"><label>Label (optional)</label>
        <input className="input" value={label} onChange={e => setLabel(e.target.value)} placeholder="Notion" /></div>
    </Modal>
  );
}

/* ---------------- QUICK LINKS BAR (topbar) ---------------- */
function QuickLinksBar({ links, setLinks, editMode }) {
  const [editing, setEditing] = useState(null);
  const visible = links.slice(0, 8);
  const canAdd = links.length < 8;

  const save = (item) => {
    setLinks(prev => {
      if (prev.some(p => p.id === item.id)) return prev.map(p => p.id === item.id ? item : p);
      if (prev.length >= 8) return prev;
      return [...prev, item];
    });
    setEditing(null);
  };
  const del = (id) => setLinks(prev => prev.filter(p => p.id !== id));

  return (
    <div className="ql-bar">
      <span className="ql-bar-label"><Icons.link size={13}/> Quick links</span>
      <div className="ql-chips">
      {visible.map(l => {
        let host = ""; try { host = new URL(l.url).hostname; } catch(e) {}
        const letter = (l.label || host || "?").trim()[0]?.toUpperCase() || "?";
        const color = COLORS[letter.charCodeAt(0) % COLORS.length];
        return (
          <a key={l.id} className="ql-chip" href={editMode ? undefined : l.url} target="_blank" rel="noopener"
            title={l.label || host}
            onClick={e => { if (editMode) { e.preventDefault(); setEditing(l); } }}>
            <span className="ql-ic" style={{ background: `color-mix(in oklch, ${color} 20%, transparent)`, borderColor: `color-mix(in oklch, ${color} 36%, transparent)` }}>
              <span className="ql-letter" style={{ color }}>{letter}</span>
              {host && <img className="ql-fav" src={`https://www.google.com/s2/favicons?domain=${host}&sz=32`} alt="" loading="lazy"
                onLoad={e => e.target.classList.add("show")} onError={e => e.target.remove()} />}
            </span>
          </a>
        );
      })}
      {editMode && canAdd && (
        <button className="ql-chip" title={`Add link (${visible.length}/8)`}
          onClick={() => setEditing({ id: uid(), label: "", url: "https://", _new: true })}>
          <span className="ql-ic ql-add"><Icons.plus size={15}/></span>
        </button>
      )}
      </div>
      {editing && <LinkForm item={editing} onSave={save} onClose={() => setEditing(null)}
        onDelete={editing._new ? null : () => { del(editing.id); setEditing(null); }} />}
    </div>
  );
}

/* ---------------- NOTES ---------------- */
function NotesWidget({ notes, setNotes }) {
  return (
    <Card title="Scratchpad" icon="note">
      <textarea className="notes-area" value={notes} onChange={e => setNotes(e.target.value)}
        placeholder="Jot anything — ideas, numbers, a quick list. Saves automatically." />
    </Card>
  );
}

Object.assign(window, { NewsWidget, LinksWidget, NotesWidget, QuickLinksBar });
