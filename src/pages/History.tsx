import { useMemo, useState } from "react";
import { Clock3, MessageSquareText, Search, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "../components/Badge";
import { formatTime, readHistory } from "../data";
import type { Classification, HistoryItem, ToastMessage } from "../types";

type Filter = "ALL" | Classification;

export function History({ notify }: { notify: (message: string, type?: ToastMessage["type"]) => void }) {
  const [items, setItems] = useState<HistoryItem[]>(readHistory);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const filtered = useMemo(() => items.filter((item) => (filter === "ALL" || item.classification === filter) && item.source.toLowerCase().includes(query.toLowerCase())), [items, filter, query]);

  function clearHistory() {
    if (!items.length) return;
    localStorage.removeItem("scamguard-history");
    setItems([]);
    notify("Analysis history cleared.", "success");
  }

  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="page-eyebrow"><span className="live-indicator" /> STORED ON THIS DEVICE ONLY</div><h1>Analysis history</h1><p>Review your past results. Message content is never saved.</p></div><button className="button button-secondary" onClick={clearHistory} disabled={!items.length}><Trash2 size={15} /> Clear history</button></div>
      <div className="privacy-inline"><ShieldCheck size={17} /><span><strong>Privacy by default.</strong> History stores only the result, confidence, source, and timestamp — never the message text.</span></div>
      <section className="panel history-panel">
        <div className="history-toolbar"><label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by source..." aria-label="Search analysis history" /></label><div className="filter-buttons" aria-label="Filter by classification">{(["ALL", "SAFE", "SUSPICIOUS", "UNCERTAIN"] as Filter[]).map((value) => <button key={value} onClick={() => setFilter(value)} className={filter === value ? "active" : ""}>{value === "ALL" ? "All results" : value.charAt(0) + value.slice(1).toLowerCase()}</button>)}</div></div>
        {filtered.length ? <div className="table-scroll"><table className="analysis-table history-table"><thead><tr><th>RESULT</th><th>SOURCE</th><th>CONFIDENCE</th><th>DATE & TIME</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><Badge value={item.classification} /></td><td><span className="source-cell"><MessageSquareText size={15} />{item.source}</span></td><td>{item.confidence === null ? "—" : `${item.confidence}%`}</td><td className="muted-cell">{formatTime(item.createdAt)}</td></tr>)}</tbody></table></div> : <div className="empty-state"><div><Clock3 size={22} /></div><h3>{items.length ? "No matching analyses" : "Nothing here yet"}</h3><p>{items.length ? "Try a different search or result filter." : "Messages you analyze will show up here. We save the outcome, never the message."}</p></div>}
        <div className="panel-table-note"><ShieldCheck size={14} /> {items.length} {items.length === 1 ? "analysis" : "analyses"} saved on this device</div>
      </section>
    </div>
  );
}
