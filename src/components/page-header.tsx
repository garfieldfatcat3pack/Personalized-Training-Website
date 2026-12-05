import { Link } from "@tanstack/react-router";
import journalMark from "../assets/journal-mark.svg.asset.json";

export function PageHeader() {
  return <header className="landing-header">
    <Link className="brand" to="/"><img src={journalMark.url} width={40} height={40} alt="" /><span>Training Journal</span></Link>
    <nav aria-label="Site navigation"><Link to="/log">Open my log</Link></nav>
  </header>;
}
