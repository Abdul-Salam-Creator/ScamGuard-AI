import { ArrowDownRight, ArrowRight, ArrowUpRight, MessageSquareText, Plus, Shield, ShieldAlert, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "../components/Badge";
import { ThemeToggle } from "../components/ThemeToggle";
import { formatTime, readHistory, sampleHistory } from "../data";
import type { HistoryItem } from "../types";

const sampleActivity = [{ day: "Mon", count: 18 }, { day: "Tue", count: 24 }, { day: "Wed", count: 16 }, { day: "Thu", count: 32 }, { day: "Fri", count: 26 }, { day: "Sat", count: 39 }, { day: "Sun", count: 31 }];
const sampleDistribution = [{ name: "Safe", value: 58, color: "#16a36a" }, { name: "Suspicious", value: 28, color: "#e50914" }, { name: "Uncertain", value: 14, color: "#f59e0b" }];
const sampleStats = [
  { label: "Messages analyzed", value: "1,284", delta: "+12.8%", icon: MessageSquareText, tone: "red" },
  { label: "Safe messages", value: "916", delta: "71.3% of total", icon: ShieldCheck, tone: "green" },
  { label: "Suspicious", value: "284", delta: "22.1% of total", icon: ShieldAlert, tone: "red" },
  { label: "Uncertain", value: "84", delta: "6.5% of total", icon: TriangleAlert, tone: "amber" },
];

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function getActivity(history: HistoryItem[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - 6 + index);
    return {
      date,
      key: dateKey(date),
      day: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date),
    };
  });
  const counts = new Map(days.map(({ key }) => [key, 0]));

  for (const item of history) {
    const analyzedAt = new Date(item.createdAt);
    if (!Number.isFinite(analyzedAt.getTime())) continue;
    const key = dateKey(analyzedAt);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return days.map(({ day, key }) => ({ day, count: counts.get(key) ?? 0 }));
}

export function Dashboard() {
  const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "2-digit", year: "numeric" }).format(new Date()).toUpperCase();
  const history = readHistory();
  const showingRealHistory = history.length > 0;
  const recentHistory = (showingRealHistory ? history : sampleHistory).slice(0, 4);
  const counts = {
    SAFE: history.filter((item) => item.classification === "SAFE").length,
    SUSPICIOUS: history.filter((item) => item.classification === "SUSPICIOUS").length,
    UNCERTAIN: history.filter((item) => item.classification === "UNCERTAIN").length,
  };
  const percentage = (count: number) => `${Math.round((count / history.length) * 100)}% of saved scans`;
  const stats = showingRealHistory
    ? [
      { label: "Messages analyzed", value: history.length.toLocaleString(), delta: "Saved on this device", icon: MessageSquareText, tone: "red" },
      { label: "Safe messages", value: counts.SAFE.toLocaleString(), delta: percentage(counts.SAFE), icon: ShieldCheck, tone: "green" },
      { label: "Suspicious", value: counts.SUSPICIOUS.toLocaleString(), delta: percentage(counts.SUSPICIOUS), icon: ShieldAlert, tone: "red" },
      { label: "Uncertain", value: counts.UNCERTAIN.toLocaleString(), delta: percentage(counts.UNCERTAIN), icon: TriangleAlert, tone: "amber" },
    ]
    : sampleStats;
  const activity = showingRealHistory ? getActivity(history) : sampleActivity;
  const activityTotal = activity.reduce((sum, item) => sum + item.count, 0);
  const distribution = showingRealHistory
    ? [
      { name: "Safe", value: counts.SAFE, color: "#16a36a" },
      { name: "Suspicious", value: counts.SUSPICIOUS, color: "#e50914" },
      { name: "Uncertain", value: counts.UNCERTAIN, color: "#f59e0b" },
    ]
    : sampleDistribution;
  const totalScans = showingRealHistory ? history.length : 1284;

  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="page-eyebrow"><span className="sample-tag">{showingRealHistory ? "YOUR DATA" : "SAMPLE DATA"}</span><span>{today}</span></div><h1>Your security overview</h1><p>A clear view of your message analysis activity.</p></div><div className="page-heading-actions"><ThemeToggle /><Link to="/app/scanner" className="button button-primary"><Plus size={17} /> Quick scan</Link></div></div>
      <div className="sample-banner"><Sparkles size={15} /><span>{showingRealHistory ? `${history.length} saved scan${history.length === 1 ? "" : "s"} shown. Totals and charts use results stored on this device.` : "You're viewing sample data. Your real analyses will appear here after you scan a message."}</span><Link to={showingRealHistory ? "/app/history" : "/app/scanner"}>{showingRealHistory ? "View history" : "Start a scan"} <ArrowRight size={14} /></Link></div>
      <div className="stats-grid">{stats.map(({ label, value, delta, icon: Icon, tone }) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={17} /></span></div><div className="stat-value">{value}</div><div className="stat-bottom"><span className="stat-delta">{!showingRealHistory && <ArrowUpRight size={14} />}{delta}</span><span>{showingRealHistory ? "saved analyses" : "vs. last 7 days"}</span></div></article>)}</div>
      <div className="dashboard-grid">
        <section className="panel activity-panel"><div className="panel-heading"><div><h2>Analysis activity</h2><p>Messages analyzed over the last 7 days</p></div><button className="period-button">Last 7 days <ArrowDownRight size={14} /></button></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={activity} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} dy={12} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} /><Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--text)" }} /><Line type="monotone" dataKey="count" stroke="#e50914" strokeWidth={2.5} dot={{ fill: "#e50914", stroke: "#201012", strokeWidth: 4, r: 4 }} activeDot={{ r: 6 }} /></LineChart></ResponsiveContainer></div><div className="chart-footnote"><span><i className="legend-dot red-dot" /> Messages analyzed</span><span>{showingRealHistory ? `${activityTotal} saved in the last 7 days` : "156 total this week"}</span></div></section>
        <section className="panel distribution-panel"><div className="panel-heading"><div><h2>Risk distribution</h2><p>Classification breakdown</p></div></div><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={distribution} innerRadius={66} outerRadius={88} paddingAngle={4} dataKey="value" stroke="none">{distribution.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={{ background: "#19191c", border: "1px solid #303035", borderRadius: 10, color: "#fff" }} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{totalScans.toLocaleString()}</strong><span>Total scans</span></div></div><div className="distribution-legend">{distribution.map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><b>{showingRealHistory ? `${Math.round((item.value / totalScans) * 100)}%` : `${item.value}%`}</b></div>)}</div></section>
      </div>
      <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent analyses</h2><p>Your latest message assessments</p></div><Link to="/app/history" className="text-link">View history <ArrowRight size={15} /></Link></div><div className="table-scroll"><table className="analysis-table"><thead><tr><th>RESULT</th><th>SOURCE</th><th>CONFIDENCE</th><th>ANALYZED</th><th></th></tr></thead><tbody>{recentHistory.map((item) => <tr key={item.id}><td><Badge value={item.classification} /></td><td><span className="source-cell"><MessageSquareText size={15} />{item.source}</span></td><td>{item.confidence === null ? "—" : `${item.confidence}%`}</td><td className="muted-cell">{formatTime(item.createdAt)}</td><td><Link to="/app/history" className="icon-btn row-arrow" aria-label="View analysis history"><ArrowUpRight size={15} /></Link></td></tr>)}</tbody></table></div><div className="panel-table-note"><Shield size={14} /> {showingRealHistory ? "Your latest scan results are stored on this device only. Message content is not saved." : "Sample activity only — no message content is stored."}</div></section>
      <section className="quick-tip"><div className="tip-icon"><Shield size={19} /></div><div><span>SCAMGUARD TIP</span><p>A genuine organization will never pressure you to act immediately or share your password.</p></div><Link to="/app/insights">More safety tips <ArrowRight size={14} /></Link></section>
    </div>
  );
}
