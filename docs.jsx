/* docs.jsx — Documents tab: icon grid + rich-text editor that saves real
   Word-openable files to a location you choose (File System Access API,
   with a download fallback for browsers that don't support it). */

/* ---------- file building ---------- */
function escAttr(s) { return String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c])); }

function buildBlob(title, html, fmt) {
  const safeTitle = escAttr(title || "Untitled");
  if (fmt === "txt") {
    const tmp = document.createElement("div");
    tmp.innerHTML = html || "";
    // turn block elements into line breaks before reading text
    tmp.querySelectorAll("p,div,h1,h2,h3,li,br").forEach(el => el.insertAdjacentText("afterend", "\n"));
    const text = (tmp.textContent || "").replace(/\n{3,}/g, "\n\n").trim() + "\n";
    return { blob: new Blob([text], { type: "text/plain" }), ext: ".txt" };
  }
  const style = "body{font-family:Calibri,'Segoe UI',Arial,sans-serif;font-size:11pt;line-height:1.5;color:#111;max-width:7in;}"
    + "h1{font-size:20pt;margin:0 0 8pt;}h2{font-size:15pt;margin:14pt 0 6pt;}"
    + "blockquote{border-left:3px solid #bbb;margin:8pt 0;padding:2pt 0 2pt 14pt;color:#555;}"
    + "ul,ol{margin:6pt 0 6pt 22pt;}a{color:#2a5db0;}";
  const doc = "<html xmlns:o='urn:schemas-microsoft-com:office:office' "
    + "xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>"
    + "<head><meta charset='utf-8'><title>" + safeTitle + "</title>"
    + "<style>" + style + "</style></head><body>" + (html || "") + "</body></html>";
  if (fmt === "html")
    return { blob: new Blob([doc], { type: "text/html" }), ext: ".html" };
  // Word — prepend BOM so Word reads UTF-8 cleanly
  return { blob: new Blob(["\ufeff", doc], { type: "application/msword" }), ext: ".doc" };
}

const FS_OK = typeof window !== "undefined" && "showSaveFilePicker" in window;

function plainText(html, n = 140) {
  const tmp = document.createElement("div");
  tmp.innerHTML = html || "";
  // keep a gap between block elements so words don't run together
  tmp.querySelectorAll("p,div,h1,h2,h3,li,br,blockquote").forEach(el => el.insertAdjacentText("afterend", " "));
  const t = (tmp.textContent || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n) + "…" : t;
}
function words(html) {
  const t = plainText(html, 1e9);
  return t ? t.split(/\s+/).length : 0;
}
function relTime(ts) {
  if (!ts) return "—";
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s/60) + "m ago";
  if (s < 86400) return Math.floor(s/3600) + "h ago";
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/* ---------- Documents tab ---------- */
function DocsTab({ docs, setDocs }) {
  const [openId, setOpenId] = useState(null);
  const importRef = useRef(null);

  const create = () => {
    const d = { id: uid(), title: "Untitled document", html: "", updated: Date.now(), color: COLORS[docs.length % COLORS.length] };
    setDocs(prev => [d, ...prev]);
    setOpenId(d.id);
  };
  const update = (doc) => setDocs(prev => prev.map(d => d.id === doc.id ? doc : d));
  const del = (id) => { setDocs(prev => prev.filter(d => d.id !== id)); if (openId === id) setOpenId(null); };

  const onImport = (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const raw = String(r.result || "");
      let html;
      if (/\.html?$|\.doc$/i.test(f.name) || /<\/?[a-z][\s\S]*>/i.test(raw)) {
        const m = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        html = m ? m[1] : raw;
      } else {
        html = raw.split(/\n/).map(l => "<p>" + escAttr(l) + "</p>").join("");
      }
      const d = { id: uid(), title: f.name.replace(/\.[^.]+$/, ""), html, updated: Date.now(), color: COLORS[docs.length % COLORS.length] };
      setDocs(prev => [d, ...prev]);
      setOpenId(d.id);
    };
    r.readAsText(f);
  };

  const open = docs.find(d => d.id === openId);
  if (open) return <DocEditor key={open.id} doc={open} onChange={update} onClose={() => setOpenId(null)} onDelete={() => del(open.id)} />;

  return (
    <div className="docs-tab">
      <div className="docs-bar">
        <div className="docs-bar-info">
          <h2 className="docs-title">Documents</h2>
          <span className="docs-sub">{docs.length} file{docs.length !== 1 ? "s" : ""} · stored in this browser, saved to your laptop on demand</span>
        </div>
        <div className="docs-bar-actions">
          <button className="btn" onClick={() => importRef.current?.click()}><Icons.up size={14}/> Import</button>
          <input ref={importRef} type="file" accept=".doc,.html,.htm,.txt,.md" hidden onChange={onImport} />
          <button className="btn primary" onClick={create}><Icons.plus size={14}/> New document</button>
        </div>
      </div>

      {docs.length === 0 ? (
        <div className="docs-empty">
          <span className="docs-empty-ic"><Icons.note size={30}/></span>
          <p className="docs-empty-title">No documents yet</p>
          <p className="docs-empty-sub">Create a doc for quick notes, drafts or anything you'd normally throw in a Word file. Edit it here, then save a real <b>.doc</b> to your laptop whenever you want a copy.</p>
          <button className="btn primary" onClick={create}><Icons.plus size={14}/> New document</button>
        </div>
      ) : (
        <div className="docs-grid">
          <button className="doc-new" onClick={create}>
            <span className="doc-new-plus"><Icons.plus size={22}/></span>
            <span>New document</span>
          </button>
          {docs.map(d => (
            <div key={d.id} className="doc-card" onClick={() => setOpenId(d.id)}>
              <div className="doc-thumb" style={{ "--doc-c": d.color || COLORS[0] }}>
                <span className="doc-corner" />
                <div className="doc-lines">{plainText(d.html, 220) || <span className="doc-blank">Empty document</span>}</div>
                <span className="doc-ext">DOC</span>
              </div>
              <div className="doc-meta">
                <span className="doc-name">{d.title || "Untitled"}</span>
                <span className="doc-when">{words(d.html)} words · {relTime(d.updated)}</span>
              </div>
              <button className="doc-del icon-btn danger" title="Delete"
                onClick={(e) => { e.stopPropagation(); if (confirm("Delete \"" + (d.title||"Untitled") + "\"? This removes it from the dashboard (any saved laptop copy is kept).")) del(d.id); }}>
                <Icons.trash size={14}/>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Editor ---------- */
const TOOLS = [
  { cmd: "bold", label: "B", title: "Bold", style: { fontWeight: 800 } },
  { cmd: "italic", label: "I", title: "Italic", style: { fontStyle: "italic" } },
  { cmd: "underline", label: "U", title: "Underline", style: { textDecoration: "underline" } },
  { sep: true },
  { block: "H1", label: "H1", title: "Heading" },
  { block: "H2", label: "H2", title: "Subheading" },
  { block: "P", label: "¶", title: "Body text" },
  { sep: true },
  { cmd: "insertUnorderedList", label: "•", title: "Bulleted list" },
  { cmd: "insertOrderedList", label: "1.", title: "Numbered list" },
  { block: "BLOCKQUOTE", label: "❝", title: "Quote" },
  { sep: true },
  { cmd: "removeFormat", label: "⌫", title: "Clear formatting" },
];

function DocEditor({ doc, onChange, onClose, onDelete }) {
  const bodyRef = useRef(null);
  const [title, setTitle] = useState(doc.title === "Untitled document" ? "" : doc.title);
  const [savedAt, setSavedAt] = useState(null);
  const [fmt, setFmt] = useState("doc");
  const [count, setCount] = useState({ w: words(doc.html), c: plainText(doc.html, 1e9).length });
  const [fsBlocked, setFsBlocked] = useState(false);
  const handleRef = useRef(null);     // FileSystemFileHandle for this session
  const saveTimer = useRef(null);
  const titleRef = useRef(title);
  titleRef.current = title;

  // Refs so flush never captures a stale closure — always holds the latest doc & callback
  const docRef = useRef(doc);
  const onChangeRef = useRef(onChange);
  docRef.current = doc;
  onChangeRef.current = onChange;
  const liveHtmlRef = useRef(doc.html || ""); // kept current by scheduleSave on every keystroke

  // init contenteditable once
  useEffect(() => { if (bodyRef.current) bodyRef.current.innerHTML = doc.html || ""; }, []);

  // Stable flush — zero deps, reads only from refs so it is never stale
  const flush = useCallback(() => {
    const html = bodyRef.current ? bodyRef.current.innerHTML : liveHtmlRef.current;
    liveHtmlRef.current = html;
    onChangeRef.current({ ...docRef.current, title: titleRef.current.trim() || "Untitled document", html, updated: Date.now() });
  }, []); // intentionally empty — uses refs

  const scheduleSave = useCallback(() => {
    if (bodyRef.current) {
      liveHtmlRef.current = bodyRef.current.innerHTML;
      setCount({ w: words(liveHtmlRef.current), c: plainText(liveHtmlRef.current, 1e9).length });
    }
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 400);
  }, [flush]);

  useEffect(() => () => { clearTimeout(saveTimer.current); flush(); }, []); // save on unmount — flush reads from refs

  const exec = (t) => {
    bodyRef.current?.focus();
    if (t.block) document.execCommand("formatBlock", false, t.block);
    else document.execCommand(t.cmd, false, null);
    scheduleSave();
  };

  const link = () => {
    const url = prompt("Link URL:", "https://");
    if (url) { bodyRef.current?.focus(); document.execCommand("createLink", false, url); scheduleSave(); }
  };

  const saveToLaptop = async (saveAs) => {
    flush();
    const { blob, ext } = buildBlob(titleRef.current, bodyRef.current?.innerHTML ?? liveHtmlRef.current, fmt);
    const fname = (titleRef.current.trim() || "Untitled") + ext;
    if (FS_OK) {
      try {
        let handle = (!saveAs && handleRef.current) || null;
        if (!handle) {
          handle = await window.showSaveFilePicker({
            suggestedName: fname,
            types: [{ description: fmt === "txt" ? "Text" : fmt === "html" ? "Web page" : "Word document",
                      accept: { [blob.type]: [ext] } }],
          });
          handleRef.current = handle;
        }
        const w = await handle.createWritable();
        await w.write(blob); await w.close();
        setSavedAt(Date.now());
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;   // user cancelled the picker
        setFsBlocked(true);   // SecurityError → blocked here (embedded preview); fall through to download
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setSavedAt(Date.now());
  };

  // Cmd/Ctrl+S
  useEffect(() => {
    const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveToLaptop(false); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [fmt]);

  return (
    <div className="doc-editor">
      <div className="doc-edit-top">
        <button className="btn ghost" onClick={() => { flush(); onClose(); }}><Icons.chevL size={15}/> All documents</button>
        <span style={{ flex: 1 }} />
        <span className="doc-savestate">{savedAt ? <><Icons.check size={13}/> Saved to laptop · {relTime(savedAt)}</> : "Autosaved in browser"}</span>
        <select className="select doc-fmt" value={fmt} onChange={e => setFmt(e.target.value)} title="File type">
          <option value="doc">Word (.doc)</option>
          <option value="html">Web page (.html)</option>
          <option value="txt">Plain text (.txt)</option>
        </select>
        <button className="btn" onClick={() => saveToLaptop(true)} title="Choose a new location">Save as…</button>
        <button className="btn primary" onClick={() => saveToLaptop(false)}><Icons.down size={14}/> Save to laptop</button>
      </div>

      <div className="doc-sheet">
        <input className="doc-titlein" placeholder="Untitled document" value={title}
          onChange={e => { setTitle(e.target.value); scheduleSave(); }} />

        <div className="doc-toolbar">
          {TOOLS.map((t, i) => t.sep
            ? <span key={i} className="doc-tsep" />
            : <button key={i} className="doc-tool" title={t.title} style={t.style}
                onMouseDown={e => { e.preventDefault(); exec(t); }}>{t.label}</button>)}
          <button className="doc-tool" title="Insert link" onMouseDown={e => { e.preventDefault(); link(); }}>🔗</button>
        </div>

        <div ref={bodyRef} className="doc-body" contentEditable suppressContentEditableWarning
          onInput={scheduleSave} data-placeholder="Start writing…" />

        <div className="doc-foot">
          <span>{count.w} word{count.w !== 1 ? "s" : ""} · {count.c} characters</span>
          <span style={{ flex: 1 }} />
          <button className="btn ghost" style={{ color: "var(--danger)" }}
            onClick={() => { if (confirm("Delete this document?")) onDelete(); }}><Icons.trash size={13}/> Delete</button>
        </div>
      </div>

      {!FS_OK && <p className="doc-fsnote">Tip: this browser will save via its download folder. For “choose exact folder” saving, open the dashboard in Chrome or Edge.</p>}
      {fsBlocked && <p className="doc-fsnote">Folder picking was blocked in this embedded preview, so the file went to your <b>Downloads</b> folder. Open the dashboard in its own Chrome/Edge tab to choose the exact location.</p>}
    </div>
  );
}

Object.assign(window, { DocsTab });
