/* tasks.jsx — pending task reminders, inline add/edit/delete/check, with time-of-day */

const PRIO = { high: { label: "High", color: "var(--danger)" }, med: { label: "Med", color: "var(--warn)" }, low: { label: "Low", color: "var(--text-faint)" } };

function fmtTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ap = h < 12 ? "am" : "pm";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return hh + (m ? ":" + String(m).padStart(2, "0") : "") + ap;
}
function dueLabel(due, time) {
  const du = daysUntil(due);
  let base = "";
  if (due) base = du < 0 ? `${-du}d late` : du === 0 ? "Today" : du === 1 ? "Tomorrow" : fmtDate(due);
  if (due && time) return base + " · " + fmtTime(time);
  if (time) return fmtTime(time);
  return base;
}

function TasksWidget({ tasks, setTasks, editMode }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [prio, setPrio] = useState("med");
  const [due, setDue] = useState("");
  const [time, setTime] = useState("");
  const [edit, setEdit] = useState(null); // { id, text, prio, due, time }

  const pending = tasks.filter(t => !t.done);
  const done = tasks.filter(t => t.done);

  const add = () => {
    if (!draft.trim()) return;
    setTasks(prev => [...prev, { id: uid(), text: draft.trim(), done: false, prio, due, time }]);
    setDraft(""); setPrio("med"); setDue(""); setTime(""); setAdding(false);
  };
  const toggle = (id) => setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const del = (id) => setTasks(prev => prev.filter(t => t.id !== id));
  const update = (id, patch) => setTasks(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
  const commitEdit = () => { if (edit) { update(edit.id, { text: edit.text.trim() || "Untitled", prio: edit.prio, due: edit.due, time: edit.time }); setEdit(null); } };

  const order = { high: 0, med: 1, low: 2 };
  const sorted = [...pending].sort((a, b) => {
    const da = daysUntil(a.due), db = daysUntil(b.due);
    if (a.due && b.due && da !== db) return da - db;
    if (a.due && b.due && da === db) return (a.time || "99").localeCompare(b.time || "99");
    if (a.due && !b.due) return -1; if (!a.due && b.due) return 1;
    return order[a.prio] - order[b.prio];
  });

  return (
    <Card title="Tasks" icon="check" count={pending.length}
      action={<button className="add-pill" onClick={() => setAdding(a => !a)}><Icons.plus size={13}/> Task</button>}>
      {adding && (
        <div className="task-add">
          <input className="input" autoFocus placeholder="What needs doing?" value={draft}
            onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key==="Enter") add(); if (e.key==="Escape") setAdding(false); }} />
          <div className="task-add-row">
            <select className="select" value={prio} onChange={e => setPrio(e.target.value)} style={{width:"auto"}}>
              <option value="high">High</option><option value="med">Medium</option><option value="low">Low</option>
            </select>
            <div style={{flex:1,minWidth:0}}><DatePicker value={due} onChange={setDue} placeholder="Due date" /></div>
            <div style={{width:110,flexShrink:0}}><TimePicker value={time} onChange={setTime} /></div>
            <button className="btn primary sm" onClick={add}>Add</button>
          </div>
        </div>
      )}

      {pending.length === 0 && !adding && <div className="empty"><span className="big">✓</span>All clear. Nothing pending.</div>}

      <ul className="task-list">
        {sorted.map(t => {
          const du = daysUntil(t.due);
          const overdue = t.due && du < 0;
          const soon = t.due && du >= 0 && du <= 2;
          if (edit && edit.id === t.id) {
            return (
              <li key={t.id} className="task-item editing-task">
                <div className="task-edit">
                  <input className="input" autoFocus value={edit.text}
                    onChange={e => setEdit({ ...edit, text: e.target.value })}
                    onKeyDown={e => { if (e.key==="Enter") commitEdit(); if (e.key==="Escape") setEdit(null); }} />
                  <div className="task-edit-row">
                    <select className="select" value={edit.prio} onChange={e => setEdit({ ...edit, prio: e.target.value })} style={{width:"auto"}}>
                      <option value="high">High</option><option value="med">Medium</option><option value="low">Low</option>
                    </select>
                    <div style={{flex:1,minWidth:0}}><DatePicker value={edit.due||""} onChange={v => setEdit({...edit,due:v})} placeholder="Due date" /></div>
                    <div style={{width:110,flexShrink:0}}><TimePicker value={edit.time||""} onChange={v => setEdit({...edit,time:v})} /></div>
                    <button className="btn primary sm" onClick={commitEdit}>Save</button>
                  </div>
                </div>
              </li>
            );
          }
          const label = dueLabel(t.due, t.time);
          return (
            <li key={t.id} className="task-item">
              <button className="checkbox" onClick={() => toggle(t.id)} aria-label="complete" />
              <span className="prio-dot" style={{ background: PRIO[t.prio].color }} title={PRIO[t.prio].label} />
              <span className="task-text" onDoubleClick={() => setEdit({ id: t.id, text: t.text, prio: t.prio, due: t.due || "", time: t.time || "" })}>{t.text}</span>
              {label && <span className={"task-due" + (overdue ? " overdue" : soon ? " soon" : "")}>
                {t.time && <Icons.clock size={10} style={{ marginRight: 3, verticalAlign: "-1px" }} />}{label}
              </span>}
              <span className="task-actions">
                <button className="icon-btn" onClick={() => setEdit({ id: t.id, text: t.text, prio: t.prio, due: t.due || "", time: t.time || "" })}><Icons.pencil size={13}/></button>
                <button className="icon-btn danger" onClick={() => del(t.id)}><Icons.trash size={13}/></button>
              </span>
            </li>
          );
        })}
      </ul>

      {done.length > 0 && (
        <div className="task-done-wrap">
          <div className="mini-label">Completed · {done.length}</div>
          <ul className="task-list done">
            {done.slice(-4).reverse().map(t => (
              <li key={t.id} className="task-item is-done">
                <button className="checkbox checked" onClick={() => toggle(t.id)}><Icons.check size={12}/></button>
                <span className="task-text">{t.text}</span>
                <span className="task-actions"><button className="icon-btn danger" onClick={() => del(t.id)}><Icons.trash size={13}/></button></span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

Object.assign(window, { TasksWidget });
