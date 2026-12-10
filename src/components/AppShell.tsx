import { useState } from "react";
import { Bell, BookOpen, ChevronDown, Clock3, LayoutDashboard, Menu, MessageSquareText, Settings2, ShieldCheck, X } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Brand } from "./Brand";

const links = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/scanner", label: "Message scanner", icon: MessageSquareText },
  { to: "/app/history", label: "Analysis history", icon: Clock3 },
  { to: "/app/insights", label: "Security insights", icon: BookOpen },
  { to: "/app/settings", label: "Settings", icon: Settings2 },
];
const titles: Record<string, string> = { "/app": "Overview", "/app/scanner": "Message scanner", "/app/history": "Analysis history", "/app/insights": "Security insights", "/app/settings": "Settings" };

export function AppShell() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  return (
    <div className="app-layout">
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand"><Brand /><button className="icon-btn mobile-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={19} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><Icon size={18} /><span>{label}</span>{label === "Message scanner" && <span className="nav-shortcut">⌘ K</span>}</NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-icon"><ShieldCheck size={17} /></div><div><strong>Privacy first</strong><p>No local message history</p></div><ChevronDown size={14} /></div>
          <div className="profile-row"><div className="avatar">SG</div><div className="profile-copy"><strong>Guest workspace</strong><span>Free plan</span></div></div>
        </div>
      </aside>
      <main className="app-main">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{titles[location.pathname] || "Overview"}</strong></div>
          <div className="topbar-right"><span className="connection-pill"><i /> API on-demand</span><Link to="/app/history" className="icon-btn notification-btn" aria-label="View recent analyses"><Bell size={18} /></Link><div className="top-avatar">SG</div></div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}
