import { ArrowDownRight, ArrowRight, ArrowUpRight, MessageSquareText, Plus, Shield, ShieldAlert, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "../components/Badge";
import { formatTime, sampleHistory } from "../data";

const activity = [{ day: "Mon", count: 18 }, { day: "Tue", count: 24 }, { day: "Wed", count: 16 }, { day: "Thu", count: 32 }, { day: "Fri", count: 26 }, { day: "Sat", count: 39 }, { day: "Sun", count: 31 }];
const distribution = [{ name: "Safe", value: 58, color: "#16a36a" }, { name: "Suspicious", value: 28, color: "#e50914" }, { name: "Uncertain", value: 14, color: "#f59e0b" }];
const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "2-digit", year: "numeric" }).format(new Date()).toUpperCase();
const stats = [
  { label: "Messages analyzed", value: "1,284", delta: "+12.8%", icon: MessageSquareText, tone: "red" },
  { label: "Safe messages", value: "916", delta: "71.3% of total", icon: ShieldCheck, tone: "green" },
  { label: "Suspicious", value: "284", delta: "22.1% of total", icon: ShieldAlert, tone: "red" },
  { label: "Uncertain", value: "84", delta: "6.5% of total", icon: TriangleAlert, tone: "amber" },
];

export function Dashboard() {
  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="page-eyebrow"><span className="sample-tag">SAMPLE DATA</span><span>{today}</span></div><h1>Your security overview</h1><p>A clear view of your message analysis activity.</p></div><Link to="/app/scanner" className="button button-primary"><Plus size={17} /> Quick scan</Link></div>
      <div className="sample-banner"><Sparkles size={15} /><span>You're viewing sample data. Your real analyses will appear here after you scan a message.</span><Link to="/app/scanner">Start a scan <ArrowRight size={14} /></Link></div>
      <div className="stats-grid">{stats.map(({ label, value, delta, icon: Icon, tone }) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={17} /></span></div><div className="stat-value">{value}</div><div className="stat-bottom"><span className="stat-delta"><ArrowUpRight size={14} />{delta}</span><span>vs. last 7 days</span></div></article>)}</div>
      <div className="dashboard-grid">
        <section className="panel activity-panel"><div className="panel-heading"><div><h2>Analysis activity</h2><p>Messages analyzed over the last 7 days</p></div><button className="period-button">Last 7 days <ArrowDownRight size={14} /></button></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={activity} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#29292c" vertical={false} /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#77777f", fontSize: 11 }} dy={12} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#77777f", fontSize: 11 }} /><Tooltip contentStyle={{ background: "#19191c", border: "1px solid #303035", borderRadius: 10, color: "#fff" }} /><Line type="monotone" dataKey="count" stroke="#e50914" strokeWidth={2.5} dot={{ fill: "#e50914", stroke: "#201012", strokeWidth: 4, r: 4 }} activeDot={{ r: 6 }} /></LineChart></ResponsiveContainer></div><div className="chart-footnote"><span><i className="legend-dot red-dot" /> Messages analyzed</span><span>156 total this week</span></div></section>
        <section className="panel distribution-panel"><div className="panel-heading"><div><h2>Risk distribution</h2><p>Classification breakdown</p></div></div><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={distribution} innerRadius={66} outerRadius={88} paddingAngle={4} dataKey="value" stroke="none">{distribution.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={{ background: "#19191c", border: "1px solid #303035", borderRadius: 10, color: "#fff" }} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>1,284</strong><span>Total scans</span></div></div><div className="distribution-legend">{distribution.map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><b>{item.value}%</b></div>)}</div></section>
      </div>
      <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent analyses</h2><p>Your latest message assessments</p></div><Link to="/app/history" className="text-link">View history <ArrowRight size={15} /></Link></div><div className="table-scroll"><table className="analysis-table"><thead><tr><th>RESULT</th><th>SOURCE</th><th>CONFIDENCE</th><th>ANALYZED</th><th></th></tr></thead><tbody>{sampleHistory.slice(0, 4).map((item) => <tr key={item.id}><td><Badge value={item.classification} /></td><td><span className="source-cell"><MessageSquareText size={15} />{item.source}</span></td><td>{item.confidence}%</td><td className="muted-cell">{formatTime(item.createdAt)}</td><td><Link to="/app/history" className="icon-btn row-arrow" aria-label="View analysis history"><ArrowUpRight size={15} /></Link></td></tr>)}</tbody></table></div><div className="panel-table-note"><Shield size={14} /> Sample activity only — no message content is stored.</div></section>
      <section className="quick-tip"><div className="tip-icon"><Shield size={19} /></div><div><span>SCAMGUARD TIP</span><p>A genuine organization will never pressure you to act immediately or share your password.</p></div><Link to="/app/insights">More safety tips <ArrowRight size={14} /></Link></section>
    </div>
  );
}
