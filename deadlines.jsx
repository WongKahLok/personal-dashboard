/* deadlines.jsx — deadline progress tracker (category · task · deadline · progress) */

function DeadlinesWidget({ deadlines, setDeadlines }) {
  const [editing, setEditing] = useState(null); // object or null
  const [filter, setFilter] = useState("All");

  const cats = ["All", ...Array.from(new Set(deadlines.map(d => d.category).filter(Boolean)))];
  const list = [...deadlines]
    .filter(d => filter === "All" || d.category === filter)
    .sort((a,b) => (a.deadline||"9999").localeCompare(b.deadline||"9999"));

  const save = (item) => {
    setDeadlines(prev => prev.some(p => p.id === item.id) ? prev.map(p => p.id === item.id ? item : p) : [...prev, item]);
    setEditing(null);
  };
  const del = (id) => setDeadlines(prev => prev.filter(p => p.id !== id));
  const setProgress = (id, v) => setDeadlines(prev => prev.map(p => p.id === id ? { ...p, progress: v } : p));

  return (
    <Card title="Deadlines" icon="target" count={deadlines.length}
      action={<button className="add-pill" onClick={() => setEditing({ id: uid(), category: "", task: "", deadline: todayISO(), progress: 0, color: COLORS[1], _new: true })}><Icons.plus size={13}/> Track</button>}>
      {cats.length > 1 && (
        <div className="chip-row">
          {cats.map(c => <button key={c} className={"chip" + (c===filter?" on":"")} onClick={() => setFilter(c)}>{c}</button>)}
        </div>
      )}

      {list.length === 0 && <div className="empty"><span className="big">◎</span>No deadlines tracked yet.</div>}

      <div className="dl-list">
        {list.map(d => {
          const du = daysUntil(d.deadline);
          const urgent = du != null && du <= 3 && d.progress < 100;
          const passed = du != null && du < 0 && d.progress < 100;
          return (
            <div key={d.id} className="dl-item">
              <div className="dl-top">
                {d.category && <span className="dl-cat" style={{ color: d.color, background: `color-mix(in oklch, ${d.color} 16%, transparent)` }}>{d.category}</span>}
                <span className="dl-task">{d.task}</span>
                <span className="head-spacer" />
                <span className={"dl-when" + (passed ? " overdue" : urgent ? " soon" : "")}>
                  {d.progress >= 100 ? "Done" : passed ? `${-du}d over` : du === 0 ? "Due today" : `${du}d left`}
                </span>
                <button className="icon-btn" onClick={() => setEditing(d)}><Icons.pencil size={13}/></button>
                <button className="icon-btn danger" onClick={() => del(d.id)}><Icons.trash size={13}/></button>
              </div>
              <div className="dl-bar-row">
                <div className="dl-bar"><div className="dl-fill" style={{ width: d.progress + "%", background: d.color }} /></div>
                <span className="dl-pct">{d.progress}%</span>
              </div>
              <input className="dl-range" type="range" min="0" max="100" step="5" value={d.progress}
                style={{ accentColor: d.color }} onChange={e => setProgress(d.id, +e.target.value)} />
            </div>
          );
        })}
      </div>

      {editing && <DeadlineForm item={editing} onSave={save} onClose={() => setEditing(null)}
        onDelete={editing._new ? null : () => { del(editing.id); setEditing(null); }} />}
    </Card>
  );
}

function DeadlineForm({ item, onSave, onClose, onDelete }) {
  const [category, setCategory] = useState(item.category);
  const [task, setTask] = useState(item.task);
  const [deadline, setDeadline] = useState(item.deadline);
  const [progress, setProgress] = useState(item.progress);
  const [color, setColor] = useState(item.color);
  const ok = task.trim().length > 0;
  return (
    <Modal title={item._new ? "Track a deadline" : "Edit deadline"} onClose={onClose}
      footer={<>
        {onDelete && <button className="btn ghost" style={{marginRight:"auto",color:"var(--danger)"}} onClick={onDelete}>Delete</button>}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={() => ok && onSave({ id: item.id, category: category.trim(), task: task.trim(), deadline, progress, color })}>Save</button>
      </>}>
      <div className="field"><label>Task</label>
        <input className="input" autoFocus value={task} onChange={e => setTask(e.target.value)} placeholder="e.g. Finish Q3 report" /></div>
      <div className="row2">
        <div className="field"><label>Category</label>
          <input className="input" value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. Work, School" list="cat-list" /></div>
        <div className="field"><label>Deadline</label>
          <DatePicker value={deadline} onChange={v => setDeadline(v || todayISO())} /></div>
      </div>
      <div className="field"><label>Progress · {progress}%</label>
        <input type="range" min="0" max="100" step="5" value={progress} onChange={e => setProgress(+e.target.value)} style={{accentColor:color}} /></div>
      <div className="field"><label>Color</label>
        <div className="swatches">{COLORS.map(c => <button key={c} className={"swatch"+(c===color?" on":"")} style={{background:c}} onClick={() => setColor(c)} />)}</div></div>
    </Modal>
  );
}

Object.assign(window, { DeadlinesWidget });
