import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronRight, Fingerprint, LockKeyhole, MessageSquareText, ScanLine, Shield, ShieldAlert, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";
import { ThemeToggle } from "../components/ThemeToggle";

const featureCards = [
  { icon: ScanLine, title: "Clarity, not guesswork", text: "Get a clear assessment of suspicious messages, with the reasoning behind every result." },
  { icon: Fingerprint, title: "Spot the signals", text: "Surface pressure tactics, unusual links, and other common indicators in seconds." },
  { icon: LockKeyhole, title: "Private by design", text: "Your message is analyzed on demand. Local history stores the result, never the message text." },
];

export function Landing() {
  return (
    <div className="landing">
      <nav className="landing-nav"><Brand /><div className="landing-links"><a href="#how-it-works">How it works</a><a href="#why-scamguard">Why ScamGuard</a></div><div className="landing-nav-actions"><ThemeToggle /><Link to="/app" className="nav-cta">Open dashboard <ArrowUpRight size={15} /></Link></div></nav>
      <section className="hero-section">
        <div className="hero-grid" />
        <div className="hero-content">
          <motion.div className="eyebrow" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><span className="eyebrow-dot" /> YOUR DIGITAL FIRST LINE OF DEFENSE</motion.div>
          <motion.h1 initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>Stay ahead of<br />digital <span>scams.</span></motion.h1>
          <p className="hero-copy">Analyze suspicious messages, detect potential fraud indicators, and understand digital threats with intelligent AI-powered analysis.</p>
          <div className="hero-actions"><Link to="/app" className="button button-primary">Get started <ArrowRight size={16} /></Link><Link to="/app/scanner" className="button button-secondary"><ScanLine size={16} /> Analyze a message</Link></div>
          <div className="hero-note"><span className="avatars"><i>✓</i><i>✓</i><i>✓</i></span><span>Made for peace of mind</span><b>·</b><span>No local message storage</span></div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="art-glow" />
          <motion.div className="shield-visual" animate={{ y: [0, -9, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}><div className="shield-ring"><Shield size={92} strokeWidth={1.15} /><span className="shield-check"><Check size={30} strokeWidth={2.5} /></span></div></motion.div>
          <div className="floating-card card-threat"><div className="float-icon danger"><ShieldAlert size={16} /></div><div><strong>Threat detected</strong><span>Urgency & suspicious link</span></div><i className="live-dot" /></div>
          <div className="floating-card card-status"><div className="float-icon secure"><LockKeyhole size={15} /></div><div><strong>Local history protected</strong><span>Message text isn't retained here</span></div></div>
          <div className="scan-line" />
        </div>
        <div className="hero-bottom"><span>INTELLIGENCE FOR YOUR INBOX</span><a href="#how-it-works">SCROLL TO EXPLORE <ArrowDown size={14} /></a><span>BUILT WITH PRIVACY IN MIND</span></div>
      </section>
      <section className="trust-strip"><span>AN EXTRA MOMENT OF CLARITY</span><div><Shield size={17} /> SMS messages</div><div><MessageSquareText size={17} /> WhatsApp chats</div><div><Sparkles size={16} /> AI-assisted insights</div></section>
      <section className="section features-section" id="why-scamguard"><div className="section-heading"><span className="section-kicker">A SMARTER WAY TO STAY SAFE</span><h2>Confidence in every<br />conversation.</h2><p>Scams are getting harder to spot. Your first line of defense shouldn't be.</p></div><div className="feature-grid">{featureCards.map(({ icon: Icon, title, text }, index) => <motion.article className="feature-card" key={title} initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }}><div className="feature-icon"><Icon size={20} /></div><span className="feature-number">0{index + 1}</span><h3>{title}</h3><p>{text}</p><ChevronRight size={17} className="feature-arrow" /></motion.article>)}</div></section>
      <section className="section how-section" id="how-it-works"><div className="how-intro"><span className="section-kicker">SIMPLE BY DESIGN</span><h2>Three steps.<br />More peace of mind.</h2><p>Know what to look for before you tap, reply, or send.</p><Link to="/app/scanner" className="text-link">Try the message scanner <ArrowRight size={15} /></Link></div><div className="steps">{[{ n: "01", title: "Bring the message", copy: "Paste a suspicious SMS or WhatsApp message into the scanner." }, { n: "02", title: "Get an assessment", copy: "Our analysis looks for familiar patterns and potential warning signs." }, { n: "03", title: "Choose with clarity", copy: "Review the result and explanation. When unsure, verify independently." }].map((step) => <div className="step" key={step.n}><span>{step.n}</span><div><h3>{step.title}</h3><p>{step.copy}</p></div><ArrowUpRight size={17} /></div>)}</div></section>
      <section className="privacy-banner"><div className="privacy-glow" /><div className="privacy-icon"><LockKeyhole size={21} /></div><div><span className="section-kicker">YOUR PRIVACY ISN'T AN AFTERTHOUGHT</span><h2>Local history stays lean.<br /><span>Your trust comes first.</span></h2><p>Analysis history keeps only the result and timestamp — never the message itself. Scanned text is sent to the configured analysis backend only when you choose to scan.</p></div><Link to="/app/settings" className="button button-secondary">Explore privacy settings <ArrowUpRight size={15} /></Link></section>
      <section className="closing-cta"><span className="section-kicker">A LITTLE MORE CERTAINTY GOES A LONG WAY</span><h2>Wondering if it's real?</h2><p>Take a closer look before you take action.</p><Link to="/app/scanner" className="button button-primary">Analyze a message <ArrowRight size={16} /></Link></section>
      <footer className="landing-footer"><Brand /><span>© {new Date().getFullYear()} ScamGuard. Stay sharp out there.</span><div><a href="#how-it-works">How it works</a><Link to="/app/insights">Security insights</Link><Link to="/app/settings">Privacy</Link></div></footer>
    </div>
  );
}
