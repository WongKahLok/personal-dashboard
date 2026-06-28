/* finance.jsx — Finance tab: live expense/income tracker that syncs to a real
   multi-sheet .xlsx (one sheet per year, live totals). Uses SheetJS (XLSX).
   Each entry/bill/budget carries its own currency; categories + totals are
   grouped per currency. */

const CATS = ["Food & Dining", "Groceries", "Transport", "Rent", "Utilities", "Shopping",
  "Entertainment", "Health", "Education", "Travel", "Subscriptions", "Income", "Other"];
const PAY_METHODS = ["Cash", "Card", "Bank Transfer", "E-wallet", "Cheque", "Other"];
const CUR_KNOWN = ["SGD", "MYR", "USD", "EUR", "GBP", "CNY", "JPY"];
const CAT_COLOR = (c) => COLORS[Math.abs([...c].reduce((a, ch) => a + ch.charCodeAt(0), 0)) % COLORS.length];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;

function fin(currency, n) {
  const v = (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency + " " + v;
}
const yearOf = (iso) => +(iso || "").slice(0, 4);
const monthOf = (iso) => +(iso || "0000-01").slice(5, 7) - 1;
const curOf = (e, dft) => e.cur || dft;
const bkey = (cat, cur) => cat + "\u241F" + cur;   // budget key: category + currency

/* sum a list of {amount,cur} into { CUR: total } */
function sumByCur(list, dft) {
  const m = {};
  list.forEach(e => { const c = curOf(e, dft); m[c] = (m[c] || 0) + (+e.amount || 0); });
  return m;
}
/* render a { CUR: total } map as "SGD 12.00 · MYR 8.00" */
function fmtMulti(map, dft) {
  const ks = Object.keys(map).filter(k => map[k]);
  if (!ks.length) return fin(dft, 0);
  return ks.sort().map(k => fin(k, map[k])).join("  ·  ");
}

/* ---------- currency picker (known list + custom) ---------- */
function CurSelect({ value, onChange, width = 86 }) {
  const isCustom = !!value && !CUR_KNOWN.includes(value);
  const [custom, setCustom] = useState(isCustom);
  useEffect(() => { if (!CUR_KNOWN.includes(value) && value) setCustom(true); }, [value]);
  if (custom) {
    return (
      <input className="input cur-input" placeholder="CUR" value={value || ""} maxLength={4} autoFocus
        style={{ width, textTransform: "uppercase" }}
        onChange={e => onChange(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
        onBlur={() => { if (!value) { onChange("SGD"); setCustom(false); } }} />
    );
  }
  return (
    <select className="select" style={{ width }} value={value}
      onChange={e => { if (e.target.value === "__custom") { setCustom(true); onChange(""); } else onChange(e.target.value); }}>
      {CUR_KNOWN.map(c => <option key={c} value={c}>{c}</option>)}
      <option value="__custom">Other…</option>
    </select>
  );
}

/* ---------- Excel workbook ---------- */
function buildWorkbook(entries, dft) {
  const wb = XLSX.utils.book_new();
  const years = Array.from(new Set(entries.map(e => yearOf(e.date)))).sort();
  if (!years.length) years.push(new Date().getFullYear());

  years.forEach(yr => {
    const rows = entries.filter(e => yearOf(e.date) === yr).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const header = ["Date", "Type", "Category", "Description", "Payment", "Currency", "Amount", "Notes"];
    const aoa = [header];
    rows.forEach(e => aoa.push([e.date, cap(e.type || "expense"), e.category, e.desc || "", e.method || "", curOf(e, dft), Number(e.amount) || 0, e.notes || ""]));
    const dataLast = rows.length + 1;

    const curs = Array.from(new Set(rows.map(e => curOf(e, dft))));
    aoa.push([]);
    const sumRefs = [];
    curs.forEach(cu => {
      aoa.push(["", "", "", `Total expenses (${cu})`, "", "", 0, ""]); sumRefs.push({ kind: "exp", cu, row: aoa.length });
      aoa.push(["", "", "", `Total income (${cu})`, "", "", 0, ""]); sumRefs.push({ kind: "inc", cu, row: aoa.length });
      aoa.push(["", "", "", `Net (${cu})`, "", "", 0, ""]); sumRefs.push({ kind: "net", cu, row: aoa.length });
    });
    aoa.push([]);
    aoa.push(["By category (per currency)", "", "", "", "", "", "", ""]);
    const catPairs = [];
    rows.filter(e => (e.type || "expense") === "expense").forEach(e => {
      const cu = curOf(e, dft), k = e.category + "||" + cu;
      if (!catPairs.find(p => p.k === k)) catPairs.push({ k, cat: e.category, cu });
    });
    const catRow0 = aoa.length + 1;
    catPairs.forEach(p => aoa.push([`${p.cat} (${p.cu})`, "", "", "", "", "", 0, ""]));

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = [{ wch: 12 }, { wch: 9 }, { wch: 16 }, { wch: 24 }, { wch: 12 }, { wch: 9 }, { wch: 13 }, { wch: 20 }];
    const amtRng = dataLast >= 2 ? `G2:G${dataLast}` : "G2:G2";
    const typeRng = dataLast >= 2 ? `B2:B${dataLast}` : "B2:B2";
    const curRng = dataLast >= 2 ? `F2:F${dataLast}` : "F2:F2";
    const catRng = dataLast >= 2 ? `C2:C${dataLast}` : "C2:C2";
    sumRefs.forEach(sr => {
      if (sr.kind === "exp") ws["G" + sr.row] = { t: "n", f: `SUMIFS(${amtRng},${typeRng},"Expense",${curRng},"${sr.cu}")` };
      else if (sr.kind === "inc") ws["G" + sr.row] = { t: "n", f: `SUMIFS(${amtRng},${typeRng},"Income",${curRng},"${sr.cu}")` };
      else ws["G" + sr.row] = { t: "n", f: `G${sr.row - 1}-G${sr.row - 2}` };
    });
    catPairs.forEach((p, i) => {
      ws["G" + (catRow0 + i)] = { t: "n", f: `SUMIFS(${amtRng},${typeRng},"Expense",${catRng},"${String(p.cat).replace(/"/g,'""')}",${curRng},"${p.cu}")` };
    });
    XLSX.utils.book_append_sheet(wb, ws, String(yr));
  });
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  return new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

/* ---------- Finance tab ---------- */
function FinanceTab({ finance, setFinance }) {
  const dft = finance.currency || "SGD";          // default currency for new entries + trend chart
  const entries = finance.entries || [];
  const thisYear = new Date().getFullYear();
  const years = Array.from(new Set([thisYear, ...entries.map(e => yearOf(e.date))])).filter(Boolean).sort((a, b) => b - a);
  const [year, setYear] = useState(thisYear);
  const [editItem, setEditItem] = useState(null);
  const handleRef = useRef(null);
  const [sync, setSync] = useState(() => {
    try { const n = localStorage.getItem("kahlok-fin-excel-name"); return { name: null, at: null, err: null, lastFile: n || null }; }
    catch(e) { return { name: null, at: null, err: null, lastFile: null }; }
  });
  const timer = useRef(null);

  const set = (updater) => setFinance(prev => ({ ...prev, entries: typeof updater === "function" ? updater(prev.entries || []) : updater }));
  const add = (e) => set(prev => [...prev, { ...e, id: uid() }]);
  const update = (e) => set(prev => prev.map(p => p.id === e.id ? e : p));
  const del = (id) => set(prev => prev.filter(p => p.id !== id));
  const budgets = finance.budgets || {};
  const setBudgets = (updater) => setFinance(prev => ({ ...prev, budgets: typeof updater === "function" ? updater(prev.budgets || {}) : updater }));
  const bills = finance.bills || [];
  const setBills = (updater) => setFinance(prev => ({ ...prev, bills: typeof updater === "function" ? updater(prev.bills || []) : updater }));

  const yr = year && years.includes(year) ? year : years[0];
  const rows = entries.filter(e => yearOf(e.date) === yr).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const isExp = (e) => (e.type || "expense") === "expense";
  const thisMonth = new Date().getMonth();

  // per-currency totals for the summary cards
  const spentByCur = sumByCur(rows.filter(isExp), dft);
  const incByCur   = sumByCur(rows.filter(e => !isExp(e)), dft);
  const monthByCur = sumByCur(rows.filter(e => isExp(e) && monthOf(e.date) === thisMonth && yearOf(e.date) === thisYear), dft);
  const curUnion = Array.from(new Set([...Object.keys(spentByCur), ...Object.keys(incByCur)]));
  const netLines = (curUnion.length ? curUnion : [dft]).sort()
    .map(c => [c, (incByCur[c] || 0) - (spentByCur[c] || 0)]);
  const lines = (map) => { const ks = Object.keys(map).filter(k => map[k]); return ks.length ? ks.sort().map(k => [k, map[k]]) : [[dft, 0]]; };

  // category × currency
  const catMap = {};
  rows.filter(isExp).forEach(e => {
    const cu = curOf(e, dft), k = e.category + "||" + cu;
    if (!catMap[k]) catMap[k] = { cat: e.category, cur: cu, total: 0 };
    catMap[k].total += (+e.amount || 0);
  });
  const catList = Object.values(catMap).sort((a, b) => b.total - a.total);

  // monthly trend — default currency only (mixing currencies in one bar is meaningless)
  const monthly = MONTHS.map((_, m) => rows.filter(e => isExp(e) && monthOf(e.date) === m && curOf(e, dft) === dft).reduce((s, e) => s + (+e.amount || 0), 0));
  const monthMax = Math.max(1, ...monthly);

  // group rows by month
  const groups = [];
  rows.forEach(e => {
    const m = monthOf(e.date);
    let g = groups.find(x => x.m === m);
    if (!g) { g = { m, items: [] }; groups.push(g); }
    g.items.push(e);
  });

  const deleteYear = (y) => {
    const n = entries.filter(e => yearOf(e.date) === y).length;
    if (!window.confirm(`Delete the ${y} tab and its ${n} entr${n === 1 ? "y" : "ies"}? This can’t be undone.`)) return;
    set(prev => prev.filter(e => yearOf(e.date) !== y));
    setYear(thisYear);
  };

  /* ---- excel sync ---- */
  const writeHandle = useCallback(async () => {
    if (!handleRef.current) return;
    try {
      const blob = buildWorkbook(entries, dft);
      const w = await handleRef.current.createWritable();
      await w.write(blob); await w.close();
      setSync(s => ({ ...s, at: Date.now(), err: null }));
    } catch (e) { setSync(s => ({ ...s, err: "Lost access — click Sync again." })); handleRef.current = null; }
  }, [entries, dft]);

  useEffect(() => {
    if (!handleRef.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(writeHandle, 600);
    return () => clearTimeout(timer.current);
  }, [entries, writeHandle]);

  const linkExcel = async () => {
    if (!("showSaveFilePicker" in window)) return exportExcel();
    try {
      const h = await window.showSaveFilePicker({
        suggestedName: "Expenses.xlsx",
        types: [{ description: "Excel workbook", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }],
      });
      handleRef.current = h;
      try { localStorage.setItem("kahlok-fin-excel-name", h.name); } catch(e) {}
      setSync({ name: h.name, at: null, err: null, lastFile: h.name });
      writeHandle();
    } catch (e) {
      if (e && e.name === "AbortError") return;
      exportExcel();
      setSync({ name: null, at: Date.now(), err: "Folder picking blocked here — exported to Downloads. Open in a Chrome/Edge tab to live-sync." });
    }
  };
  const exportExcel = () => {
    const blob = buildWorkbook(entries, dft);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "Expenses.xlsx";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setSync(s => ({ ...s, at: Date.now() }));
  };

  return (
    <div className="fin-tab">
      <div className="fin-bar">
        <div className="fin-years">
          {years.map(y => (
            <span key={y} className={"fin-year-wrap" + (y === yr ? " on" : "")}>
              <button className={"fin-year" + (y === yr ? " on" : "")} onClick={() => setYear(y)}>{y}</button>
              {years.length > 1 && <button className="fin-year-x" title={`Delete ${y}`} onClick={() => deleteYear(y)}><Icons.x size={11}/></button>}
            </span>
          ))}
          <button className="fin-year add" title="Add a year"
            onClick={() => { const v = prompt("Add a year:", String((years[0] || thisYear) + 1)); const n = parseInt(v, 10); if (n) { add({ date: n + "-01-01", type: "expense", category: "Other", desc: "(opening)", amount: 0, method: "", cur: dft, notes: "" }); setYear(n); } }}>
            <Icons.plus size={13}/>
          </button>
        </div>
        <div className="fin-default-cur">
          <span className="fin-default-l">Default</span>
          <div className="fin-currency-toggle">
            {["SGD","MYR"].map(c => (
              <button key={c} className={"fin-cur-btn" + (dft === c ? " on" : "")}
                onClick={() => setFinance(prev => ({ ...prev, currency: c }))}>{c}</button>
            ))}
          </div>
        </div>
        <span style={{ flex: 1 }} />
        <div className="fin-sync">
          {sync.name && <span className="fin-sync-state">{sync.err ? <span className="fin-err">{sync.err}</span> : <><Icons.check size={13}/> Synced to {sync.name}{sync.at ? " · " + new Date(sync.at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}) : ""}</>}</span>}
          {!sync.name && sync.err && <span className="fin-err">{sync.err}</span>}
          {sync.lastFile && !sync.name && !sync.err && (
            <span className="fin-sync-hint">Last file: <b>{sync.lastFile}</b> — <button className="btn-inline" onClick={linkExcel}>Reconnect ↗</button></span>
          )}
          <button className="btn" onClick={exportExcel}><Icons.down size={14}/> Export .xlsx</button>
          <button className="btn primary" onClick={linkExcel}>{handleRef.current ? "Re-sync now" : sync.lastFile ? "Re-link Excel" : "Sync to Excel"}</button>
        </div>
      </div>

      <div className="fin-cards">
        <div className="fin-card"><span className="fin-card-l">Spent · {yr}</span>
          <div className="fin-card-multi">{lines(spentByCur).map(([c, v]) => <span key={c} className="fin-card-v">{fin(c, v)}</span>)}</div></div>
        <div className="fin-card"><span className="fin-card-l">Income · {yr}</span>
          <div className="fin-card-multi">{lines(incByCur).map(([c, v]) => <span key={c} className="fin-card-v pos">{fin(c, v)}</span>)}</div></div>
        <div className="fin-card"><span className="fin-card-l">Net · {yr}</span>
          <div className="fin-card-multi">{netLines.map(([c, v]) => <span key={c} className={"fin-card-v " + (v >= 0 ? "pos" : "neg")}>{fin(c, v)}</span>)}</div></div>
        <div className="fin-card"><span className="fin-card-l">This month</span>
          <div className="fin-card-multi">{lines(monthByCur).map(([c, v]) => <span key={c} className="fin-card-v">{fin(c, v)}</span>)}</div></div>
      </div>

      <div className="fin-main">
        <div className="fin-ledger">
          <QuickAdd defaultCur={dft} onAdd={add} />
          {rows.length === 0 && <div className="empty" style={{ padding: "40px 10px" }}>No entries for {yr}. Add your first above.</div>}
          {groups.map(g => (
            <div key={g.m} className="fin-month">
              <div className="fin-month-h"><span>{MONTHS[g.m]} {yr}</span><span className="fin-month-t">{fmtMulti(sumByCur(g.items.filter(isExp), dft), dft)}</span></div>
              <table className="fin-table"><tbody>
                {g.items.map(e => (
                  <tr key={e.id} className="fin-row">
                    <td className="fin-date">{String(monthOf(e.date) + 1).padStart(2,"0")}/{(e.date||"").slice(8,10)}</td>
                    <td><span className="fin-cat" style={{ "--c": CAT_COLOR(e.category) }}>{e.category}</span></td>
                    <td className="fin-desc">{e.desc || "—"}{e.notes && <span className="fin-note">{e.notes}</span>}</td>
                    <td className="fin-method">{e.method}</td>
                    <td className={"fin-amt " + (isExp(e) ? "" : "pos")}>{isExp(e) ? "" : "+"}{fin(curOf(e, dft), e.amount)}</td>
                    <td className="fin-acts">
                      <button className="icon-btn" onClick={() => setEditItem(e)}><Icons.pencil size={13}/></button>
                      <button className="icon-btn danger" onClick={() => del(e.id)}><Icons.trash size={13}/></button>
                    </td>
                  </tr>
                ))}
              </tbody></table>
            </div>
          ))}
        </div>

        <aside className="fin-side">
          <RecurringBills defaultCur={dft} bills={bills} setBills={setBills} />
          <div className="fin-panel">
            <div className="mini-label" style={{ margin: "0 0 12px" }}>Spending by category</div>
            <CategoryBudgets dft={dft} catList={catList} budgets={budgets} setBudgets={setBudgets} />
          </div>
          <div className="fin-panel">
            <div className="mini-label" style={{ margin: "0 0 12px", display: "flex", justifyContent: "space-between" }}>
              <span>Monthly trend</span><span style={{ color: "var(--text-faint)" }}>{dft}</span>
            </div>
            <div className="fin-trend">
              {monthly.map((v, m) => (
                <div key={m} className="fin-trend-col" title={MONTHS[m] + ": " + fin(dft, v)}>
                  <div className="fin-trend-bar-wrap"><span className="fin-trend-bar" style={{ height: (v / monthMax * 100) + "%", opacity: m === thisMonth && yr === thisYear ? 1 : .55 }} /></div>
                  <span className="fin-trend-m">{MONTHS[m][0]}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <p className="fin-foot">Everything is stored in this browser and stays the source of truth. Each entry keeps its own currency, so totals and categories are grouped per currency. <b>Sync to Excel</b> writes a real workbook — one sheet per year, a Currency column, and live per-currency totals — to a file you choose (Chrome/Edge). Other browsers use <b>Export</b>.</p>

      {editItem && <EntryModal item={editItem} dft={dft} onSave={(e) => { update(e); setEditItem(null); }} onClose={() => setEditItem(null)} onDelete={() => { del(editItem.id); setEditItem(null); }} />}
    </div>
  );
}

/* ---------- per-category budgets (grouped by category × currency) ---------- */
function CategoryBudgets({ dft, catList, budgets, setBudgets }) {
  const [editing, setEditing] = useState(null);   // bkey being edited
  const [val, setVal] = useState("");
  const commit = (key) => { setBudgets(prev => ({ ...prev, [key]: Math.max(0, +val || 0) })); setEditing(null); };

  const maxByCur = {};
  catList.forEach(({ cur, total }) => { maxByCur[cur] = Math.max(maxByCur[cur] || 1, total); });
  const spentByCur = {}, budByCur = {};
  catList.forEach(({ cat, cur, total }) => {
    spentByCur[cur] = (spentByCur[cur] || 0) + total;
    const b = +budgets[bkey(cat, cur)] || 0;
    if (b) budByCur[cur] = (budByCur[cur] || 0) + b;
  });
  const totalCurs = Object.keys(spentByCur).sort();

  if (catList.length === 0) return <div className="empty" style={{ padding: "16px 4px" }}>No spending yet.</div>;
  return (
    <>
      {catList.map(({ cat, cur, total }) => {
        const key = bkey(cat, cur);
        const b = +budgets[key] || 0;
        const pct = b > 0 ? Math.min(100, total / b * 100) : 0;
        const level = b > 0 ? (pct >= 100 ? "over" : pct >= 80 ? "warn" : "ok") : "none";
        return (
          <div key={key} className="fin-catbar">
            <div className="fin-catbar-top">
              <span className="fin-catbar-name">
                <span className="fin-cat sm" style={{ "--c": CAT_COLOR(cat) }}>{cat}</span>
                <span className="fin-cur-tag">{cur}</span>
              </span>
              <span className="fin-catbar-v">{fin(cur, total)}</span>
            </div>
            <div className="fin-catbar-budget">
              {editing === key ? (
                <span className="fin-catbud-edit">
                  <span style={{ fontSize: 11, color: "var(--text-faint)" }}>{cur}</span>
                  <input className="input" type="number" min="0" step="10" value={val} autoFocus
                    style={{ width: 76, padding: "2px 6px", fontSize: 12 }}
                    onChange={e => setVal(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") commit(key); if (e.key === "Escape") setEditing(null); }}
                    onBlur={() => commit(key)} />
                </span>
              ) : (
                <button className="fin-catbud-btn" onClick={() => { setEditing(key); setVal(String(budgets[key] || "")); }} title="Set budget">
                  {b > 0 ? <><span className="fin-catbud-label">budget {fin(cur, b)}</span><Icons.pencil size={10}/></> : <span className="fin-catbud-set">+ set budget</span>}
                </button>
              )}
              {b > 0 && <span className={"fin-catbud-pct " + level}>{Math.round(pct)}%</span>}
            </div>
            <div className="fin-catbar-track">
              {b > 0
                ? <span className={"fin-catbar-fill " + level} style={{ width: Math.min(100, pct) + "%" }} />
                : <span style={{ width: (total / (maxByCur[cur] || 1) * 100) + "%", background: CAT_COLOR(cat), display: "block", height: "100%", borderRadius: "99px" }} />}
            </div>
          </div>
        );
      })}
      <div className="fin-catbar-total">
        <span>Total spent</span>
        <span className="fin-catbar-total-v">
          {totalCurs.map(c => (
            <span key={c} className="fin-total-line">{fin(c, spentByCur[c])}{budByCur[c] ? <span className="sep">/ {fin(c, budByCur[c])}</span> : null}</span>
          ))}
        </span>
      </div>
    </>
  );
}

/* ---------- recurring bills note column ---------- */
function RecurringBills({ defaultCur, bills, setBills }) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("");
  const [cur, setCur] = useState(defaultCur);
  useEffect(() => { setCur(defaultCur); }, [defaultCur]);
  const addBill = () => {
    if (!label.trim()) return;
    setBills(prev => [...prev, { id: uid(), label: label.trim(), amount: +amount || 0, day: +day || null, cur }]);
    setLabel(""); setAmount(""); setDay("");
  };
  const removeBill = (id) => setBills(prev => prev.filter(b => b.id !== id));
  const today = new Date().getDate();
  const soon = (d) => d && ((d - today + 31) % 31) <= 7;

  return (
    <div className="fin-panel">
      <div className="mini-label" style={{ margin: "0 0 4px", display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span>Recurring bills</span>{bills.length > 0 && <span style={{ color: "var(--text-dim)", fontWeight: 600, textAlign: "right" }}>{fmtMulti(sumByCur(bills, defaultCur), defaultCur)}/mo</span>}
      </div>
      <div className="fin-bills">
        {bills.length === 0 && <div className="empty" style={{ padding: "10px 4px" }}>Note your recurring bills below.</div>}
        {bills.map(b => (
          <div key={b.id} className={"fin-bill" + (soon(b.day) ? " due-soon" : "")}>
            <span className="fin-bill-label">{b.label}{b.day ? <span className="fin-bill-day">{soon(b.day) ? "due " : ""}day {b.day}</span> : null}</span>
            <span className="fin-bill-amt">{b.amount ? fin(b.cur || defaultCur, b.amount) : "—"}</span>
            <button className="icon-btn danger" onClick={() => removeBill(b.id)}><Icons.trash size={12}/></button>
          </div>
        ))}
      </div>
      <div className="fin-bill-add">
        <input className="input" placeholder="Bill name" value={label} onChange={e => setLabel(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addBill(); }} />
        <CurSelect value={cur} onChange={setCur} width={72} />
        <input className="input" type="number" min="0" step="0.01" placeholder="Amt" value={amount} onChange={e => setAmount(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addBill(); }} style={{ width: 64 }} />
        <input className="input" type="number" min="1" max="31" placeholder="Day" value={day} onChange={e => setDay(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addBill(); }} style={{ width: 52 }} title="Day of month due" />
        <button className="icon-btn add" onClick={addBill} title="Add bill"><Icons.plus size={14}/></button>
      </div>
    </div>
  );
}

/* ---------- quick add row ---------- */
function QuickAdd({ defaultCur, onAdd }) {
  const blank = () => ({ date: todayISO(), type: "expense", category: "Food & Dining", desc: "", method: "Cash", cur: defaultCur, amount: "", notes: "" });
  const [d, setD] = useState(blank);
  const [otherCat, setOtherCat] = useState("");
  useEffect(() => { setD(s => CUR_KNOWN.includes(s.cur) || s.cur ? s : { ...s, cur: defaultCur }); }, [defaultCur]);
  const usingOther = d.category === "Other";
  const submit = () => {
    if (!(+d.amount > 0)) return;
    const category = usingOther ? (otherCat.trim() || "Other") : d.category;
    onAdd({ ...d, category, amount: +d.amount });
    setD({ ...blank(), date: d.date, type: d.type, category: d.category, method: d.method, cur: d.cur });
    setOtherCat("");
  };
  return (
    <div className="fin-add">
      <DatePicker value={d.date} onChange={v => setD({ ...d, date: v || todayISO() })} />
      <select className="select" value={d.type} onChange={e => setD({ ...d, type: e.target.value, category: e.target.value === "income" ? "Income" : "Food & Dining" })} title="Type">
        <option value="expense">Expense</option><option value="income">Income</option>
      </select>
      <select className="select" value={d.category} onChange={e => setD({ ...d, category: e.target.value })}>
        {CATS.map(c => <option key={c} value={c}>{c}</option>)}
      </select>
      {usingOther && <input className="input" placeholder="Custom category" value={otherCat} autoFocus
        onChange={e => setOtherCat(e.target.value)} onKeyDown={e => { if (e.key === "Enter") submit(); }} style={{ width: 130 }} />}
      <input className="input fin-add-desc" placeholder="Description" value={d.desc} onChange={e => setD({ ...d, desc: e.target.value })}
        onKeyDown={e => { if (e.key === "Enter") submit(); }} />
      <select className="select" value={d.method} onChange={e => setD({ ...d, method: e.target.value })} title="Payment method" style={{ width: 124 }}>
        {PAY_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <CurSelect value={d.cur} onChange={v => setD({ ...d, cur: v })} width={78} />
      <input className="input fin-amt-num" type="number" step="0.01" min="0" placeholder="0.00" value={d.amount}
        onChange={e => setD({ ...d, amount: e.target.value })} onKeyDown={e => { if (e.key === "Enter") submit(); }} />
      <button className="btn primary" onClick={submit}><Icons.plus size={14}/> Add</button>
    </div>
  );
}

/* ---------- edit modal ---------- */
function EntryModal({ item, dft, onSave, onClose, onDelete }) {
  const [e, setE] = useState({ ...item });
  const ok = +e.amount > 0;
  return (
    <Modal title="Edit entry" onClose={onClose}
      footer={<>
        <button className="btn ghost" style={{ marginRight: "auto", color: "var(--danger)" }} onClick={onDelete}>Delete</button>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={() => ok && onSave({ ...e, amount: +e.amount })}>Save</button>
      </>}>
      <div className="row2">
        <div className="field"><label>Date</label><DatePicker value={e.date} onChange={v => setE({ ...e, date: v || todayISO() })} /></div>
        <div className="field"><label>Type</label><select className="select" value={e.type || "expense"} onChange={ev => setE({ ...e, type: ev.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select></div>
      </div>
      <div className="row2">
        <div className="field"><label>Category</label>
          <select className="select" value={CATS.includes(e.category) ? e.category : "Other"}
            onChange={ev => setE({ ...e, category: ev.target.value === "Other" ? "" : ev.target.value })}>
            {CATS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {!CATS.includes(e.category) && <input className="input" style={{ marginTop: 6 }} placeholder="Custom category" value={e.category} autoFocus onChange={ev => setE({ ...e, category: ev.target.value })} />}
        </div>
        <div className="field"><label>Amount</label>
          <div style={{ display: "flex", gap: 6 }}>
            <CurSelect value={e.cur || dft} onChange={v => setE({ ...e, cur: v })} width={84} />
            <input type="number" step="0.01" min="0" className="input" style={{ flex: 1 }} value={e.amount} onChange={ev => setE({ ...e, amount: ev.target.value })} />
          </div>
        </div>
      </div>
      <div className="field"><label>Description</label><input className="input" value={e.desc || ""} onChange={ev => setE({ ...e, desc: ev.target.value })} /></div>
      <div className="row2">
        <div className="field"><label>Payment</label>
          <select className="select" value={PAY_METHODS.includes(e.method) ? e.method : (e.method ? "Other" : "Cash")}
            onChange={ev => setE({ ...e, method: ev.target.value })}>
            {PAY_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="field"><label>Notes</label><input className="input" value={e.notes || ""} onChange={ev => setE({ ...e, notes: ev.target.value })} /></div>
      </div>
    </Modal>
  );
}

/* ---------- Finance mini widget (dashboard card) ---------- */
function FinanceMiniWidget({ finance }) {
  const dft = finance.currency || "SGD";
  const entries = finance.entries || [];
  const now = new Date();
  const ty = now.getFullYear(), tm = now.getMonth();
  const isExp = e => (e.type || "expense") === "expense";
  const inMonth = (e, y, m) => +(e.date||"").slice(0,4)===y && +(e.date||"0000-01").slice(5,7)-1===m;

  const mRows = entries.filter(e => inMonth(e, ty, tm) && curOf(e, dft) === dft);
  const mExp  = mRows.filter(isExp).reduce((s,e) => s+(+e.amount||0), 0);
  const mInc  = mRows.filter(e => !isExp(e)).reduce((s,e) => s+(+e.amount||0), 0);
  const net   = mInc - mExp;
  const savRate = mInc > 0 ? Math.round(net / mInc * 100) : null;

  const catTot = {};
  mRows.filter(isExp).forEach(e => { catTot[e.category] = (catTot[e.category]||0) + (+e.amount||0); });
  const topCat = Object.entries(catTot).sort((a,b) => b[1]-a[1])[0];

  const last3 = [2,1,0].map(i => {
    let y=ty, m=tm-i; if(m<0){y--;m+=12;}
    return { m, label: MONTHS[m], val: entries.filter(e=>inMonth(e,y,m)&&isExp(e)&&curOf(e,dft)===dft).reduce((s,e)=>s+(+e.amount||0),0) };
  });
  const maxV = Math.max(1, ...last3.map(x=>x.val));

  return (
    <Card title="Finance" icon="flag">
      <div className="finmini-row">
        <div className="finmini-stat">
          <span className="finmini-lbl">Spent · {MONTHS[tm]}</span>
          <span className="finmini-val">{fin(dft, mExp)}</span>
        </div>
        {mInc > 0 && (
          <div className="finmini-stat">
            <span className="finmini-lbl">Net</span>
            <span className={"finmini-val " + (net>=0?"pos":"neg")}>{net>=0?"+":""}{fin(dft, net)}</span>
          </div>
        )}
        {savRate !== null && (
          <div className="finmini-stat">
            <span className="finmini-lbl">Savings</span>
            <span className={"finmini-val " + (savRate>=0?"pos":"neg")}>{savRate}%</span>
          </div>
        )}
      </div>
      {topCat && (
        <div className="finmini-topcat">
          <span className="finmini-lbl">Top spend</span>
          <div className="finmini-catrow">
            <span className="fin-cat sm" style={{ "--c": CAT_COLOR(topCat[0]) }}>{topCat[0]}</span>
            <span className="finmini-catamt">{fin(dft, topCat[1])}</span>
          </div>
        </div>
      )}
      <div className="finmini-bars">
        {last3.map((x,i) => (
          <div key={i} className="finmini-col" title={`${x.label}: ${fin(dft, x.val)}`}>
            <div className="finmini-bar-wrap">
              <div className="finmini-bar" style={{ height: x.val>0?(x.val/maxV*100)+"%":"3px", opacity: i===2?1:0.5 }} />
            </div>
            <span className="finmini-m">{x.label[0]}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

Object.assign(window, { FinanceTab, FinanceMiniWidget });
