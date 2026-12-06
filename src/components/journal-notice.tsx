import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "./ui/button";
import { acceptNotice, TERMS_VERSION } from "../lib/journal-data";
import { PageHeader } from "./page-header";

export function JournalNotice({ onAccepted, submitLabel = "Start my log" }: { onAccepted: () => void; submitLabel?: string }) {
  const [adult, setAdult] = useState(false);
  const [agrees, setAgrees] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
    <PageHeader />
    <main className="journal-notice data-page" id="main" tabIndex={-1}>
      <h1>Your training log</h1>
      <p>Your training log is saved only in this browser on this device. TODO(owner): legal business name can't see it, back it up or restore it. Anyone who uses this browser can see it, and clearing your browser data deletes it, so export a backup regularly.</p>
      <p className="fitness-warning"><strong>Not medical advice:</strong> talk to a doctor before starting or changing training; stop and get help for pain, dizziness, chest pain or shortness of breath. <Link to="/terms" hash="fitness-disclaimer" target="_blank" rel="noopener noreferrer">Read the fitness disclaimer (opens in a new tab)</Link>.</p>
      <form onSubmit={event => {
        event.preventDefault();
        try { acceptNotice(localStorage, adult, agrees); onAccepted(); }
        catch { setError("Your browser could not save your acceptance. Allow this site's browser storage, then try again. Your existing records have not been changed."); }
      }}>
        <label className="notice-checkbox"><input type="checkbox" required checked={adult} onChange={event => setAdult(event.target.checked)} /><span>I am 18 or older (required).</span></label>
        <label className="notice-checkbox"><input type="checkbox" required checked={agrees} onChange={event => setAgrees(event.target.checked)} /><span>I agree to the <Link to="/terms" target="_blank" rel="noopener noreferrer">Terms of Service (opens in a new tab)</Link> and have read the <Link to="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy (opens in a new tab)</Link> (required).</span></label>
        <Button type="submit" variant="journal" disabled={!adult || !agrees}>{submitLabel}</Button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <p className="muted">Terms version: {TERMS_VERSION}</p>
      <Link to="/your-data">Your data</Link>
      <Link to="/">← Home</Link>
    </main>
    </>
  );
}