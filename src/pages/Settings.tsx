import { useEffect, useState } from "react";
import { Check, ExternalLink, LockKeyhole, Server, ShieldCheck, SlidersHorizontal, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../api";
import type { ToastMessage } from "../types";

export function Settings({ notify }: { notify: (message: string, type?: ToastMessage["type"]) => void }) {
  const [retainHistory, setRetainHistory] = useState(() => localStorage.getItem("scamguard-retain-history") !== "false");
  const [theme, setTheme] = useState(() => localStorage.getItem("scamguard-theme") || "dark");
  const [apiStatus, setApiStatus] = useState<"unknown" | "online" | "offline">(() => {
    const saved = localStorage.getItem("scamguard-api-status");
    return saved === "online" || saved === "offline" ? saved : "unknown";
  });

  useEffect(() => {
    localStorage.setItem("scamguard-retain-history", String(retainHistory));
    if (!retainHistory) localStorage.removeItem("scamguard-history");
  }, [retainHistory]);

  useEffect(() => {
    document.documentElement.classList.toggle("theme-light", theme === "light");
  }, [theme]);

  useEffect(() => {
    function updateStatus() {
      const saved = localStorage.getItem("scamguard-api-status");
      setApiStatus(saved === "online" || saved === "offline" ? saved : "unknown");
    }
    window.addEventListener("storage", updateStatus);
    window.addEventListener("scamguard-api-status", updateStatus);
    return () => {
      window.removeEventListener("storage", updateStatus);
      window.removeEventListener("scamguard-api-status", updateStatus);
    };
  }, []);

  function changeTheme(value: string) {
    setTheme(value);
    localStorage.setItem("scamguard-theme", value);
    document.documentElement.classList.toggle("theme-light", value === "light");
    notify(`${value === "dark" ? "Dark" : "Light"} theme enabled.`, "success");
  }

  function clearAllData() {
    localStorage.removeItem("scamguard-history");
    localStorage.removeItem("scamguard-retain-history");
    setRetainHistory(true);
    notify("Local analysis history cleared.", "success");
  }

  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="page-eyebrow"><span className="live-indicator" /> PERSONALIZE YOUR WORKSPACE</div><h1>Settings</h1><p>Manage your experience, privacy, and local data.</p></div></div>
      <div className="settings-layout">
        <div className="settings-main">
          <section className="panel settings-section"><div className="settings-section-title"><div className="settings-title-icon"><SlidersHorizontal size={17} /></div><div><h2>Appearance</h2><p>Choose how ScamGuard looks on this device.</p></div></div><div className="setting-row"><div><strong>Theme preference</strong><span>Choose your preferred appearance.</span></div><select value={theme} onChange={(event) => changeTheme(event.target.value)} aria-label="Theme preference"><option value="dark">Dark</option><option value="light">Light</option></select></div></section>
          <section className="panel settings-section"><div className="settings-section-title"><div className="settings-title-icon"><LockKeyhole size={17} /></div><div><h2>Privacy & data</h2><p>Your messages are analyzed, never added to history.</p></div></div><div className="setting-row"><div><strong>Keep analysis history</strong><span>Store only result, confidence, source, and time locally.</span></div><button role="switch" aria-checked={retainHistory} className={`toggle ${retainHistory ? "on" : ""}`} onClick={() => { setRetainHistory(!retainHistory); notify(!retainHistory ? "Local history enabled." : "Local history disabled and cleared.", "success"); }}><span /></button></div><div className="setting-row"><div><strong>Message retention</strong><span>Message content is never stored in analysis history.</span></div><span className="setting-value"><Check size={14} /> Never stored</span></div><div className="setting-row"><div><strong>Clear local data</strong><span>Remove all ScamGuard analysis history from this device.</span></div><button className="button button-secondary button-small" onClick={clearAllData}><Trash2 size={14} /> Clear data</button></div></section>
          <section className="panel settings-section"><div className="settings-section-title"><div className="settings-title-icon"><Server size={17} /></div><div><h2>Backend connection</h2><p>Analysis service endpoint and connection status.</p></div></div><div className="setting-row"><div><strong>Analysis API</strong><span>{API_BASE_URL}/analyze</span></div><span className={`api-status status-${apiStatus}`}><i />{apiStatus === "unknown" ? "Not checked" : apiStatus === "online" ? "Connected" : "Unavailable"}</span></div><div className="connection-note">Connection is checked when you submit a message for analysis. No background health checks are performed.</div></section>
        </div>
        <aside className="settings-aside"><div className="panel settings-privacy-card"><div className="settings-privacy-icon"><ShieldCheck size={22} /></div><span className="section-kicker">PRIVACY BY DESIGN</span><h3>You're in control.</h3><p>Message text is sent to the configured analysis backend only when you choose to scan. History is kept on your device and contains no message content. Backend retention depends on its configuration.</p><Link to="/app/history">View your history <ExternalLink size={14} /></Link></div><div className="panel about-card"><span className="section-kicker">ABOUT SCAMGUARD</span><div><span>Version</span><strong>1.0.0</strong></div><div><span>Analysis mode</span><strong>On-demand</strong></div><div><span>Theme</span><strong>{theme.charAt(0).toUpperCase() + theme.slice(1)}</strong></div></div></aside>
      </div>
    </div>
  );
}
