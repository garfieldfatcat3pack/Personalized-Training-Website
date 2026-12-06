import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { startTrainingJournal } from "../lib/training-journal";
import journalMark from "../assets/journal-mark.svg.asset.json";
import { hasCurrentAcceptance, JOURNAL_KEY, ACCEPTANCE_KEY } from "../lib/journal-data";
import { JournalNotice } from "../components/journal-notice";

export const Route = createFileRoute("/log")({
  head: () => ({
    meta: [
      { title: "Training Journal · My log" },
      { name: "description", content: "Record sets and movement notes, move planned sessions and review your workout history. Saved in your own browser." },
      { property: "og:title", content: "Training Journal · My log" },
      { property: "og:description", content: "Record workouts and review your history, with training data saved in your own browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrainingLog,
});

function TrainingLog() {
  const [accepted, setAccepted] = useState<boolean | null>(null);
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    const checkAcceptance = () => { try { setAccepted(hasCurrentAcceptance(localStorage)); } catch { setAccepted(false); } };
    checkAcceptance();
    const onStorage = (event: StorageEvent) => {
      if (event.key === ACCEPTANCE_KEY || event.key === JOURNAL_KEY || event.key === null) {
        checkAcceptance();
        setGeneration(value => value + 1);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => { if (accepted) return startTrainingJournal(); return undefined; }, [accepted, generation]);
  if (accepted === null) return <main className="data-page" id="main" tabIndex={-1}><h1>Your training log</h1><p role="status">Opening your journal…</p></main>;
  if (!accepted) return <JournalNotice onAccepted={() => setAccepted(true)} />;
  return (
    <>
      <header className="rail">
        <a className="brand" href="#today">
          <img src={journalMark.url} width={40} height={40} alt="" />
          <span>Training Journal<small>PROGRAM DEMO</small></span>
        </a>
        <Link className="journal-home" to="/">← Home</Link>
        <Link className="journal-data-link" to="/your-data">Your data</Link>
        <Link className="journal-data-link" to="/plan">Build a plan</Link>
        <nav aria-label="Main navigation" id="navigation"></nav>
        <div className="rail-status">
          <span className="status-indicator"></span>
          <div><strong id="storage-status" role="status">Demo data</strong><small id="program-kind">Fictional workouts</small></div>
        </div>
      </header>
      <main id="main" tabIndex={-1}></main>
      <dialog id="dialog" aria-labelledby="dialog-title"></dialog>
      <div className="toast" id="notice" role="status" aria-live="polite" aria-atomic="true"></div>
    </>
  );
}