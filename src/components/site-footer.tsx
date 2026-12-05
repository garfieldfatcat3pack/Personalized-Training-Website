import { ContactEmail } from "./contact-email";
import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>© 2026 TODO(owner): legal business name</span>
      <span><ContactEmail /></span>
      <Link to="/contact">Contact</Link>
      <Link to="/privacy">Privacy Policy</Link>
      <Link to="/health-data-privacy">Consumer Health Data Privacy Policy</Link>
      <Link to="/terms">Terms of Service</Link>
      <Link to="/refunds">Refund Policy</Link>
      <Link to="/cookies">Cookie Policy</Link>
      <Link to="/accessibility">Accessibility Statement</Link>
    </footer>
  );
}