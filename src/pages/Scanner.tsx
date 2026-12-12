import { useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, CircleHelp, ClipboardCheck, Download, FileText, LoaderCircle, LockKeyhole, MessageSquareText, RotateCcw, ScanLine, Shield, ShieldAlert, Sparkles, Trash2, X } from "lucide-react";
import { analyzeMessage } from "../api";
import { Badge } from "../components/Badge";
import { saveHistory } from "../data";
import { downloadAnalysisReport } from "../reportPdf";
import type { AnalysisResult, SourceType, ToastMessage } from "../types";

const examples = [
  { label: "Urgent delivery fee", source: "SMS" as SourceType, message: "Your parcel is on hold. Pay a small redelivery fee now: parcel-track.example.invalid" },
  { label: "Bank alert", source: "SMS" as SourceType, message: "ALERT: Unusual activity detected. Verify your account immediately to avoid suspension: secure-login.example.invalid" },
  { label: "Prize message", source: "WhatsApp" as SourceType, message: "Congratulations! You have been selected to receive a reward. Send your details to claim it today." },
];

export function Scanner({ notify }: { notify: (message: string, type?: ToastMessage["type"]) => void }) {
  const [message, setMessage] = useState("");
  const [source, setSource] = useState<SourceType>("SMS");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [historySaved, setHistorySaved] = useState(false);
  const [analyzedAt, setAnalyzedAt] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (!text) {
      setError("Enter a message to analyze.");
      return;
    }
    if (text.length < 5) {
      setError("Please enter a little more of the message for a useful assessment.");
      return;
    }
    setError("");
    setResult(null);
    setHistorySaved(false);
    const scanTimestamp = new Date().toISOString();
    setAnalyzedAt(scanTimestamp);
    setLoading(true);
    try {
      const analysis = await analyzeMessage(text);
      setResult(analysis);
      try {
        if (localStorage.getItem("scamguard-retain-history") !== "false") {
          saveHistory({ id: crypto.randomUUID(), classification: analysis.classification, confidence: analysis.confidence, source, createdAt: scanTimestamp });
          setHistorySaved(true);
        }
      } catch {
        notify("Analysis completed, but local history isn't available on this device.", "error");
      }
      notify(analysis.classification === "UNCERTAIN" ? "Analysis complete — please verify independently." : "Message analysis complete.", analysis.classification === "UNCERTAIN" ? "info" : "success");
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "The analysis could not be completed.";
      setError(reason);
      notify(reason, "error");
    } finally {
      setLoading(false);
    }
  }

  function loadExample(example: typeof examples[number]) {
    setMessage(example.message);
    setSource(example.source);
    setResult(null);
    setError("");
    setHistorySaved(false);
    setAnalyzedAt("");
  }

  function clear() {
    setMessage("");
    setResult(null);
    setError("");
    setHistorySaved(false);
    setAnalyzedAt("");
  }

  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="page-eyebrow"><span className="live-indicator" /> PRIVATE MESSAGE ANALYSIS</div><h1>Message scanner</h1><p>Paste a message to check for common scam indicators.</p></div></div>
      <div className="scanner-layout">
        <div className="scanner-main">
          <form className="panel scanner-form" onSubmit={submit} noValidate>
            <div className="scanner-form-header"><div className="scanner-form-icon"><ScanLine size={19} /></div><div><h2>Analyze a message</h2><p>Message text is sent to the analysis API only when you scan.</p></div><div className="encrypted-label"><LockKeyhole size={13} /> ON-DEMAND</div></div>
            <div className="source-select"><span>MESSAGE SOURCE</span><div className="source-options"><button type="button" className={source === "SMS" ? "selected" : ""} onClick={() => setSource("SMS")}><MessageSquareText size={15} /> SMS</button><button type="button" className={source === "WhatsApp" ? "selected" : ""} onClick={() => setSource("WhatsApp")}><MessageSquareText size={15} /> WhatsApp</button></div></div>
            <label htmlFor="message-input" className="sr-only">Message to analyze</label>
            <textarea id="message-input" className={`message-input ${error && !message.trim() ? "input-error" : ""}`} value={message} onChange={(event) => { setMessage(event.target.value); setError(""); }} placeholder="Paste the message you're unsure about here..." maxLength={5000} disabled={loading} />
            <div className="input-meta"><span className={message.length > 4500 ? "char-warning" : ""}>{message.length} / 5,000 characters</span><div className="input-actions"><button type="button" className="clear-button" onClick={clear} disabled={!message && !result}><Trash2 size={14} /> Clear</button><span className="meta-separator" /><span><LockKeyhole size={12} /> Not saved locally</span></div></div>
            {error && <div className="inline-error" role="alert"><AlertTriangle size={15} />{error}</div>}
            <button type="submit" className="button button-primary analyze-button" disabled={loading || !message.trim()}>{loading ? <><LoaderCircle size={16} className="spin" /> Analyzing message...</> : <><ScanLine size={16} /> Analyze message <ArrowRight size={16} /></>}</button>
            {loading && <div className="loading-progress"><span /></div>}
            <p className="disclaimer"><Shield size={13} /> For awareness only. If external classification or explanations are enabled, a redacted message is sent to the configured provider. Verify independently.</p>
          </form>
          <div className="examples-block"><div className="examples-heading"><span>NEED AN EXAMPLE?</span><span>Sample messages</span></div><div className="example-chips">{examples.map((example) => <button key={example.label} onClick={() => loadExample(example)}>{example.label}<ArrowRight size={13} /></button>)}</div></div>
        </div>
        <aside className="scanner-aside">
          {result ? <ResultCard result={result} message={message} source={source} analyzedAt={analyzedAt} historySaved={historySaved} onReset={clear} notify={notify} /> : <div className="panel result-placeholder"><div className="placeholder-art"><div className="placeholder-orbit" /><div className="placeholder-shield"><Shield size={38} /></div><span className="placeholder-spark spark-one">✦</span><span className="placeholder-spark spark-two">✧</span></div><span className="section-kicker">YOUR ANALYSIS</span><h3>Insight, not anxiety.</h3><p>Run a scan to see an assessment, confidence level, explanation, and any detected indicators.</p><div className="placeholder-divider" /><div className="placeholder-points"><span><CheckCircle2 size={14} /> Clear, explainable results</span><span><LockKeyhole size={14} /> Message content not retained</span><span><CircleHelp size={14} /> Uncertain means verify</span></div></div>}
          <div className="panel safety-note"><div><Shield size={17} /><strong>Stay one step ahead</strong></div><p>Never share verification codes, passwords, or payment details with someone who contacted you unexpectedly.</p></div>
        </aside>
      </div>
    </div>
  );
}

function ResultCard({
  result,
  message,
  source,
  analyzedAt,
  historySaved,
  onReset,
  notify,
}: {
  result: AnalysisResult;
  message: string;
  source: SourceType;
  analyzedAt: string;
  historySaved: boolean;
  onReset: () => void;
  notify: (message: string, type?: ToastMessage["type"]) => void;
}) {
  const [reportOpen, setReportOpen] = useState(false);
  const isSafe = result.classification === "SAFE";
  const isSuspicious = result.classification === "SUSPICIOUS";
  const Icon = isSafe ? CheckCircle2 : isSuspicious ? ShieldAlert : CircleHelp;
  const heading = isSafe ? "No clear warning signs" : isSuspicious ? "Potential scam detected" : "Unable to confidently assess";

  function downloadReport() {
    downloadAnalysisReport({ result, message, source, analyzedAt });
    notify("PDF report downloaded.", "success");
  }

  return (
    <>
      <div className={`panel result-card result-${result.classification.toLowerCase()}`}>
        <div className="result-topline"><span>ANALYSIS RESULT</span><button className="result-retry" onClick={onReset}><RotateCcw size={14} /> New scan</button></div>
        <div className="result-status"><div className="result-status-icon"><Icon size={23} /></div><div><Badge value={result.classification} /><h3>{heading}</h3></div></div>
        {(result.confidence !== null || result.confidenceLevel !== null) && <div className="confidence-block"><div><span>Confidence</span><strong>{result.confidence !== null ? `${result.confidence}%` : result.confidenceLevel === "unknown" ? "Unknown" : result.confidenceLevel ? result.confidenceLevel.charAt(0).toUpperCase() + result.confidenceLevel.slice(1) : "Not provided"}</strong></div>{result.confidence !== null && <div className="confidence-track"><span style={{ width: `${result.confidence}%` }} /></div>}</div>}
        <div className="result-explanation"><h4><Sparkles size={15} /> What this means</h4><p>{result.explanation}</p></div>
        <div className="result-explanation"><h4><MessageSquareText size={15} /> Assistant reply</h4><p>{result.reply}</p></div>
        <div className="result-indicators"><h4><ClipboardCheck size={15} /> Detected indicators <span>{result.indicators.length}</span></h4>{result.indicators.length ? <ul>{result.indicators.map((indicator, index) => <li key={`${indicator}-${index}`}><i />{indicator}</li>)}</ul> : <p className="no-indicators">{isSafe ? "No indicators were returned by the analysis service." : "No specific indicators were returned. This doesn't confirm the message is safe."}</p>}</div>
        {result.classification === "UNCERTAIN" && <div className="uncertain-callout"><AlertTriangle size={15} /><span>When in doubt, contact the organization using a number or website you find independently.</span></div>}
        <div className="result-actions"><button type="button" className="button button-secondary report-button" onClick={() => setReportOpen(true)}><FileText size={15} /> View report</button><button type="button" className="button button-primary report-download" onClick={downloadReport}><Download size={15} /> Download PDF</button></div>
        <p className="result-footnote"><LockKeyhole size={12} /> {historySaved ? "Result metadata saved locally. Message text wasn't saved in local history." : "Message text wasn't saved locally. This result isn't in your history."}</p>
        {result.externalProcessing && <p className="external-processing-note">A redacted message was processed by the configured external provider for classification or explanation.</p>}
      </div>
      {reportOpen && (
        <div className="report-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setReportOpen(false); }}>
          <section className="report-modal" role="dialog" aria-modal="true" aria-labelledby="report-title">
            <div className="report-modal-header"><div><span className="section-kicker">SCAMGUARD ANALYSIS</span><h2 id="report-title">Detailed report</h2></div><button type="button" className="report-close" aria-label="Close report" onClick={() => setReportOpen(false)}><X size={18} /></button></div>
            <div className={`report-summary report-${result.classification.toLowerCase()}`}>
              <div><Badge value={result.classification} /><h3>{heading}</h3></div>
              <strong>{result.confidence !== null ? `${result.confidence}% confidence` : "Confidence unavailable"}</strong>
            </div>
            <dl className="report-details"><div><dt>Source</dt><dd>{source}</dd></div><div><dt>Analyzed</dt><dd>{analyzedAt ? new Date(analyzedAt).toLocaleString() : "Just now"}</dd></div></dl>
            <div className="report-section"><h3>What this means</h3><p>{result.explanation}</p></div>
            <div className="report-section"><h3>Recommended response</h3><p>{result.reply}</p></div>
            <div className="report-section"><h3>Detected indicators ({result.indicators.length})</h3>{result.indicators.length ? <ul>{result.indicators.map((indicator, index) => <li key={`${indicator}-${index}`}>{indicator}</li>)}</ul> : <p>No specific indicators were returned by the analysis service.</p>}</div>
            <div className="report-section report-message"><h3>Analyzed message</h3><p>{message}</p></div>
            <div className="report-disclaimer"><Shield size={15} /><p>This report is for awareness only and is not a definitive scam determination. Verify unexpected requests independently.</p></div>
            <div className="report-modal-actions"><button type="button" className="button button-secondary" onClick={() => setReportOpen(false)}>Close</button><button type="button" className="button button-primary" onClick={downloadReport}><Download size={15} /> Download PDF</button></div>
          </section>
        </div>
      )}
    </>
  );
}
