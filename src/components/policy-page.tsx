import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function PolicyPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#policy-main">Skip to content</a>
      <main className="data-page policy-page" id="policy-main" tabIndex={-1}>
        <Link to="/log">← Journal</Link>
        <h1>{title}</h1>
        <p className="muted">Version: 2026-12-05</p>
        {children}
      </main>
    </>
  );
}