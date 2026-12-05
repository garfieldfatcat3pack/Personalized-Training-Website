import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, ListFilter, NotebookPen } from "lucide-react";
import { Button } from "../components/ui/button";
import { hasSavedTraining } from "../lib/journal-storage";
import journalImage from "../assets/journal-program.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Training Journal · See your training clearly" },
      { name: "description", content: "Move planned workouts, record sets and notes, and search your training history. Your records stay in your own browser." },
      { property: "og:title", content: "Training Journal · See your training clearly" },
      { property: "og:description", content: "Plan your sessions, record your work and revisit your training history in one browser-only journal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [returning, setReturning] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const features = useRef<HTMLUListElement>(null);
  useEffect(() => {
    try { setReturning(hasSavedTraining(localStorage)); } catch { /* Storage can be disabled. */ }
    const section = hero.current;
    const list = features.current;
    if (!section || !list) return;
    const items = Array.from(list.children);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 768px)");
    const observer = new IntersectionObserver(entries => {
      if (desktop.matches && !reduced.matches) return;
      entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add("is-visible"); });
    }, { threshold: 0.6 });
    items.forEach(item => observer.observe(item));
    const reveal = () => {
      if (reduced.matches) {
        items.forEach(item => item.classList.add("is-visible"));
      } else if (desktop.matches) {
        const travel = Math.max(1, section.offsetHeight - window.innerHeight * 0.82);
        const progress = Math.max(0, -section.getBoundingClientRect().top / travel);
        items.forEach((item, index) => item.classList.toggle("is-visible", progress >= 0.08 + index * 0.38));
      } else {
        items.forEach(item => {
          const rect = item.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.95) item.classList.add("is-visible");
        });
      }
    };
    window.addEventListener("scroll", reveal, { passive: true });
    window.addEventListener("resize", reveal);
    reduced.addEventListener("change", reveal);
    reveal();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", reveal);
      window.removeEventListener("resize", reveal);
      reduced.removeEventListener("change", reveal);
    };
  }, []);
  return (
    <div className="landing">
      <a className="skip" href="#landing-main">Skip to content</a>
      {returning && <div className="returning-bar"><Button asChild variant="journalOutline"><Link to="/log">Continue to your log <ArrowRight aria-hidden="true" /></Link></Button></div>}
      <header className="landing-header">
        <Link className="brand" to="/"><img src="/icon.png" width={40} height={40} alt="" /><span>Training Journal</span></Link>
        <nav aria-label="Site navigation"><Link to="/log">Open my log <ArrowRight aria-hidden="true" size={18} /></Link></nav>
      </header>
      <main className="landing-main" id="landing-main" tabIndex={-1}>
        <section className="landing-hero-track" ref={hero} aria-labelledby="landing-title">
          <div className="landing-hero-pin">
            <div className="landing-copy">
              <p className="landing-eyebrow">For athletes who write their own programs</p>
              <h1 id="landing-title">You know how to train.<br />Now see it all.</h1>
              <p className="landing-description">Move planned workouts to another date, record your sets and movement notes, and find past sessions in a searchable training history.</p>
              <div className="landing-actions">
                <Button asChild variant="journal"><Link to="/log">Start your training log <ArrowRight aria-hidden="true" /></Link></Button>
                <Button asChild variant="journalOutline"><a href="#how-it-works" onClick={event => {
                  event.preventDefault();
                  const target = document.getElementById("how-it-works");
                  target?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
                  target?.focus({ preventScroll: true });
                }}>See how it works <span aria-hidden="true">↓</span></a></Button>
              </div>
              <p className="landing-storage">Your records stay in this browser. No account needed.</p>
              <ul className="landing-features" ref={features}>
                <li><span>Plan</span><p>Move a session to another date. Preview movement swaps.</p></li>
                <li><span>Track</span><p>Record sets and notes. Find completed workouts with history filters.</p></li>
              </ul>
            </div>
            <div className="landing-preview-strip" aria-hidden="true"><img src={journalImage.url} alt="" width={768} height={857} /></div>
          </div>
        </section>
        <section className="landing-how" id="how-it-works" tabIndex={-1} aria-labelledby="how-title">
          <div className="landing-section-heading"><p className="landing-eyebrow">From planned to recorded</p><h2 id="how-title">How it works</h2></div>
          <div className="landing-steps">
            <article><CalendarDays aria-hidden="true" /><span className="landing-step-number">01 / PLAN</span><h3>Make the session fit.</h3><p>Browse the existing 24-week program. Open a planned workout to move its date or preview a movement swap.</p></article>
            <article><NotebookPen aria-hidden="true" /><span className="landing-step-number">02 / RECORD</span><h3>Keep the details.</h3><p>Start a workout, enter weight and reps, mark completed sets and leave movement notes. Entries save as you type.</p></article>
            <article><ListFilter aria-hidden="true" /><span className="landing-step-number">03 / REVIEW</span><h3>Look back at the work.</h3><p>Search completed sessions by name or movement. Filter by block and week, then open a workout to review or correct its results.</p></article>
          </div>
          <figure className="landing-journal-figure"><figcaption>The journal / Sample program</figcaption><img src={journalImage.url} alt="The journal's 24-week program with training blocks, week selection and planned workout sessions." width={768} height={857} loading="lazy" /></figure>
          <div className="landing-bottom-action"><Button asChild variant="journal"><Link to="/log">Open my log <ArrowRight aria-hidden="true" /></Link></Button><p>Starts with sample workouts in the existing program.</p></div>
        </section>
      </main>
      <footer className="landing-footer"><span>Training Journal</span><span>Saved on your device, in your browser.</span></footer>
    </div>
  );
}
