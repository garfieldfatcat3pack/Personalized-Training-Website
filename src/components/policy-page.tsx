import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function PolicyPage({ title, children, contents, draft = false }: {
  title: string;
  children: ReactNode;
  contents?: readonly { id: string; label: string }[];
  draft?: boolean;
}) {
  return (
    <>
      {draft && <div hidden dangerouslySetInnerHTML={{ __html: "<!-- Draft written with AI help. Have a qualified lawyer review before launch. -->" }} />}
      <a className="skip" href="#policy-main">Skip to content</a>
      <main className="data-page policy-page" id="policy-main" tabIndex={-1}>
        <Link to="/log">← Journal</Link>
        <h1>{title}</h1>
        <p className="muted">{draft ? "Effective December 5, 2026" : "Version: 2026-12-05"}</p>
        {contents && <nav className="policy-contents" aria-label="Contents"><h2>Contents</h2><ol>{contents.map(item => <li key={item.id}><a href={`#${item.id}`}>{item.label}</a></li>)}</ol></nav>}
        {children}
      </main>
    </>
  );
}