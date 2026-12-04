import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { startTrainingJournal } from "../lib/training-journal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Training Journal · Program Demo" },
      { name: "description", content: "Try a 24-week strength program journal with fictional workouts." },
      { property: "og:title", content: "Training Journal · Program Demo" },
      { property: "og:description", content: "Try a 24-week strength program journal with fictional workouts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => {
    startTrainingJournal();
  }, []);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <aside className="rail">
        <a className="brand" href="#today">
          <img src="/icon.png" width={40} height={40} alt="" />
          <span>Training Journal<small>PROGRAM DEMO</small></span>
        </a>
        <nav aria-label="Main navigation" id="navigation"></nav>
        <footer>
          <span className="status-indicator"></span>
          <div>
            <strong id="storage-status" role="status">Demo data</strong>
            <small>Fictional workouts</small>
          </div>
        </footer>
      </aside>
      <main id="main" tabIndex={-1}></main>
      <dialog id="dialog" aria-labelledby="dialog-title"></dialog>
      <div className="toast" id="notice" role="status" hidden></div>
    </>
  );
}
