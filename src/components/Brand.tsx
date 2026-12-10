import { Shield } from "lucide-react";
import { Link } from "react-router-dom";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="brand" aria-label="ScamGuard home">
      <span className="brand-mark"><Shield size={20} strokeWidth={2.2} /><span /></span>
      {!compact && <span className="brand-name">scam<span>guard</span></span>}
    </Link>
  );
}
