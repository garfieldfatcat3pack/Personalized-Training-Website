import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { startTrainingJournal } from "../lib/training-journal";
import journalMark from "../assets/journal-mark.svg.asset.json";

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
  useEffect(() => startTrainingJournal(), []);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <aside className="rail">
        <a className="brand" href="#today">
          <img src={journalMark.url} width={40} height={40} alt="" />
          <span>Training Journal<small>PROGRAM DEMO</small></span>
        </a>
        <Link className="journal-home" to="/">← Home</Link>
        <nav aria-label="Main navigation" id="navigation"></nav>
        <footer>
          <span className="status-indicator"></span>
          <div><strong id="storage-status" role="status">Demo data</strong><small>Fictional workouts</small></div>
        </footer>
      </aside>
      <main id="main" tabIndex={-1}></main>
      <dialog id="dialog" aria-labelledby="dialog-title"></dialog>
      <div className="toast" id="notice" role="status" hidden></div>
    </>
  );
}