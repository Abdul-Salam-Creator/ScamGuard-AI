import { ArrowUpRight, BadgeAlert, Banknote, Clock3, Fingerprint, Link2, LockKeyhole, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";

const insights = [
  { icon: Clock3, number: "01", title: "Urgency & pressure", tag: "EMOTIONAL PRESSURE", text: "Scammers create panic so you act before you think. Watch for threats of account closure, missed deliveries, or limited-time offers.", example: "“Act within 10 minutes or your account will be locked.”", tone: "amber" },
  { icon: Link2, number: "02", title: "Unexpected links", tag: "LINKS & DOMAINS", text: "A link can look familiar while leading somewhere else. Unexpected shortened links and lookalike domains deserve a closer look.", example: "Hover or inspect the address before opening a link.", tone: "red" },
  { icon: Banknote, number: "03", title: "Unusual payment requests", tag: "MONEY & PAYMENT", text: "Requests for gift cards, cryptocurrency, wire transfers, or unusual fees are difficult to reverse and frequently used in scams.", example: "“Pay this fee with a gift card to release your parcel.”", tone: "amber" },
  { icon: Fingerprint, number: "04", title: "Impersonation attempts", tag: "TRUST & IDENTITY", text: "Fraudsters may pose as banks, couriers, government agencies, or people you know. Verify the sender through a separate trusted channel.", example: "Use the official app or a number on your card — not the message.", tone: "red" },
  { icon: LockKeyhole, number: "05", title: "Requests for personal information", tag: "SENSITIVE DATA", text: "Legitimate organizations won't ask you to send your password, one-time code, or full payment details in an unexpected message.", example: "Never share a sign-in code, even with someone claiming to help.", tone: "red" },
];

export function Insights() {
  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="page-eyebrow"><span className="sample-tag">SAFETY GUIDE</span><span>STAY INFORMED</span></div><h1>Security insights</h1><p>Know the patterns scammers use — and the small steps that help you stay safe.</p></div><Link to="/app/scanner" className="button button-primary">Check a message <ArrowUpRight size={15} /></Link></div>
      <section className="insights-hero"><div className="insights-hero-icon"><ShieldAlert size={23} /></div><div><span>PAUSE. CHECK. VERIFY.</span><h2>Trust your instincts.<br />Verify the details.</h2><p>A message can seem convincing and still be fraudulent. Use these common warning signs as a reason to pause and check independently.</p></div><div className="insights-decoration"><ShieldAlert size={106} strokeWidth={0.75} /></div></section>
      <div className="insights-grid">{insights.map(({ icon: Icon, number, title, tag, text, example, tone }) => <article className="panel insight-card" key={number}><div className="insight-card-top"><div className={`insight-icon ${tone}`}><Icon size={19} /></div><span>{number}</span></div><div className="insight-tag">{tag}</div><h3>{title}</h3><p>{text}</p><div className="insight-example"><BadgeAlert size={15} /><span>{example}</span></div></article>)}</div>
      <section className="insights-reminder"><div><ShieldAlert size={19} /></div><p><strong>A scan is only a signal, not a guarantee.</strong> If anything feels off, don't reply or click. Contact the person or organization through a trusted channel you find independently.</p><Link to="/app/scanner">Analyze a message <ArrowUpRight size={14} /></Link></section>
    </div>
  );
}
