import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Target, CalendarDays, Dumbbell } from "lucide-react";
import { PageHeader } from "../components/page-header";
import { JournalNotice } from "../components/journal-notice";
import { Button } from "../components/ui/button";
import { GOALS, buildGoalPlan, phaseFor, isRecoveryWeek, saveNewGoalPlan } from "../lib/goal-plan";
import { hasCurrentAcceptance, JOURNAL_KEY, ACCEPTANCE_KEY, type Program } from "../lib/journal-data";

export const Route = createFileRoute("/plan")({
  head: () => ({ meta: [
    { title: "Training Journal · Build your training plan" },
    { name: "description", content: "Choose a training goal, schedule and equipment. Review a 12-, 18- or 24-week preset plan that stays in your own browser." },
    { property: "og:title", content: "Training Journal · Build your training plan" },
    { property: "og:description", content: "Goal-matched workouts for body recomposition, bench strength, powerlifting or athletic power, saved only on your device." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: GoalPicker,
});

function GoalPicker() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Program["goal"] | "">("");
  const [days, setDays] = useState<Program["days"]>(3);
  const [weeks, setWeeks] = useState<Program["weeks"]>(18);
  const [equipment, setEquipment] = useState<Program["equipment"]>("gym");
  const [readiness, setReadiness] = useState<Program["readiness"]>("consistent");
  const [startDate, setStartDate] = useState("");
  const [today, setToday] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [existing, setExisting] = useState(false);
  const [checking, setChecking] = useState(true);
  const [showNotice, setShowNotice] = useState(false);
  const [previewWeek, setPreviewWeek] = useState(1);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    setStartDate(localDate); setToday(localDate);
    const check = () => {
      try { setAccepted(hasCurrentAcceptance(localStorage)); setExisting(localStorage.getItem(JOURNAL_KEY) !== null); }
      catch { setError("Browser storage is unavailable. You can preview a plan, but cannot save it here."); }
      setChecking(false);
    };
    check();
    const storageChanged = (event: StorageEvent) => { if (event.key === JOURNAL_KEY || event.key === ACCEPTANCE_KEY || event.key === null) check(); };
    window.addEventListener("storage", storageChanged);
    return () => window.removeEventListener("storage", storageChanged);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); if (!showNotice) heading.current?.focus({ preventScroll: true }); }, [step, showNotice]);
  const barbellGoal = goal === "bench" || goal === "powerlifting";
  const input: Program | null = goal && startDate ? { goal, days, weeks, equipment: barbellGoal ? "gym" : equipment, readiness, startDate } : null;
  const plan = step === 3 && input ? buildGoalPlan(input) : null;
  const submitPlan = () => {
    if (!input) return;
    try {
      saveNewGoalPlan(localStorage, input);
      void navigate({ to: "/log", hash: "program/1" });
    } catch {
      try { setExisting(localStorage.getItem(JOURNAL_KEY) !== null); } catch { /* Fixed message below. */ }
      setError("The plan could not be saved. Check browser storage and current notice acceptance. Existing records have not been changed.");
    }
  };
  if (showNotice) return <JournalNotice submitLabel="Accept notice & return to my plan" onAccepted={() => { setAccepted(true); setShowNotice(false); }} />;
  return <><PageHeader /><main id="main" tabIndex={-1} className="data-page goal-page">
    <p className="landing-eyebrow"><Target size={18} aria-hidden="true" /> YOUR NEXT TRAINING BLOCK</p>
    <h1 ref={heading} tabIndex={-1}>{step === 3 ? "Your training plan" : "Build your plan"}</h1>
    <ol className="quiz-progress" aria-label="Plan setup progress">{["Goal", "Schedule", "Training setup", "Your plan"].map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined}><span>{i + 1}</span>{label}</li>)}</ol>
    {step < 3 ? <form className="quiz-form" onSubmit={event => { event.preventDefault(); setError(""); setStep(value => value + 1); }}>
      {step === 0 && <fieldset className="quiz-fieldset"><legend>What is your main training goal?</legend><div className="goal-options">{Object.entries(GOALS).map(([key, value]) => <label className="goal-option" key={key}><input type="radio" name="goal" value={key} checked={goal === key} required onChange={() => setGoal(key as Program["goal"])} /><span><strong>{value.title}</strong><span>{value.summary}</span></span></label>)}</div><p className="muted">For adults who already know the lifts and can plan their own training. These are goal-matched presets, not an assessment by a personal trainer.</p></fieldset>}
      {step === 1 && <div className="quiz-fields"><fieldset className="quiz-fieldset"><legend>Training days per week</legend><div className="quiz-choices">{([3, 4] as const).map(value => <label key={value}><input type="radio" name="days" checked={days === value} onChange={() => setDays(value)} /><span>{value} days</span></label>)}</div></fieldset><fieldset className="quiz-fieldset"><legend>Plan length</legend><div className="quiz-choices">{([12, 18, 24] as const).map(value => <label key={value}><input type="radio" name="weeks" checked={weeks === value} onChange={() => setWeeks(value)} /><span>{value} weeks</span></label>)}</div><p className="muted">Length changes the time spent in each phase, not a guaranteed result or a higher starting intensity.</p></fieldset><label>First training day<input type="date" required min={today} max="2099-12-31" value={startDate} onChange={event => setStartDate(event.target.value)} /></label><p className="muted">Three days: day 1, 3 and 5. Four days: day 1, 2, 4 and 5. Adjust individual dates in your log around recovery, practices and games.</p></div>}
      {step === 2 && <div className="quiz-fields"><fieldset className="quiz-fieldset"><legend>Available equipment</legend>{barbellGoal ? <p>A barbell, plates, rack with safeties, bench with a spotter or safeties, dumbbells and cable row are required for this goal. If unavailable, go back and choose another goal.</p> : <div className="goal-options"><label className="goal-option"><input type="radio" name="equipment" checked={equipment === "gym"} onChange={() => setEquipment("gym")} /><span><strong>Full gym</strong><span>Barbell, rack with safeties, bench with a spotter or safeties, dumbbells and cable row.</span></span></label><label className="goal-option"><input type="radio" name="equipment" checked={equipment === "dumbbells"} onChange={() => setEquipment("dumbbells")} /><span><strong>Dumbbells & open space</strong><span>Dumbbells, floor space and a clear, nonslip area for athletic jumps.</span></span></label></div>}</fieldset><fieldset className="quiz-fieldset"><legend>Current training rhythm</legend><div className="goal-options"><label className="goal-option"><input type="radio" name="readiness" checked={readiness === "consistent"} onChange={() => setReadiness("consistent")} /><span><strong>Training consistently</strong><span>I already perform these exercises with controlled technique.</span></span></label><label className="goal-option"><input type="radio" name="readiness" checked={readiness === "returning"} onChange={() => setReadiness("returning")} /><span><strong>Returning after a break</strong><span>Fewer sets throughout the foundation phase.</span></span></label></div></fieldset><p className="fitness-warning">If the movements are unfamiliar, get instruction from a qualified coach before using the plan. This quiz does not assess injuries, health conditions or readiness for exercise. <Link to="/terms" hash="fitness-disclaimer">Read the fitness disclaimer</Link>.</p></div>}
      <div className="actions quiz-actions">{step > 0 && <Button type="button" variant="journalOutline" onClick={() => setStep(value => value - 1)}><ArrowLeft aria-hidden="true" /> Back</Button>}<Button type="submit" variant="journal" disabled={step === 0 && !goal}>{step === 2 ? "See my plan" : "Continue"}<ArrowRight aria-hidden="true" /></Button></div>
    </form> : plan && input && <>
      <section className="plan-summary"><h2>{GOALS[input.goal].title}</h2><p>{GOALS[input.goal].summary}</p><div className="plan-facts"><span><CalendarDays aria-hidden="true" />{input.weeks} weeks · {input.days} days a week</span><span><Dumbbell aria-hidden="true" />{input.equipment === "gym" ? "Full gym" : "Dumbbells & open space"}</span></div><p>{GOALS[input.goal].advice}</p></section>
      <section className="data-section"><h2>Your progression</h2><div className="plan-phases">{["Foundation", "Build", "Consolidate"].map(phase => { const phaseWeeks = Array.from({ length: weeks }, (_, i) => i + 1).filter(w => phaseFor(w, weeks) === phase); return <div key={phase}><h3>{phase}</h3><p>Weeks {phaseWeeks[0]}–{phaseWeeks.at(-1)}</p></div>; })}</div><p>Start with a comfortable load and about 2–3 repetitions left in reserve. Warm up before working sets. Rest 2–3 minutes for compound lifts and jumps, and 1–2 minutes for accessories. Reps per side apply to single-leg and single-arm work; record dumbbell weight per dumbbell in pounds.</p><p>When every working set is controlled and still leaves 2–3 repetitions in reserve, consider the smallest available load increase next time. Otherwise keep or reduce the weight. Do not add weight to jumps. Every fourth week and the final week reduce sets to two; returning lifters also use two sets throughout Foundation.</p><p>Review progress at the end of each phase. Extend or adjust the plan if needed; no duration guarantees a physique, strength, speed or competition outcome.</p></section>
      <section className="data-section"><div className="section-head"><h2>Scheduled workouts</h2><div className="plan-week-control"><label htmlFor="preview-week">Preview week</label><select id="preview-week" value={previewWeek} onChange={event => setPreviewWeek(Number(event.target.value))}>{Array.from({ length: weeks }, (_, i) => <option key={i} value={i + 1}>Week {i + 1} · {phaseFor(i + 1, weeks)}{isRecoveryWeek(i + 1, weeks) ? " · Lower volume" : ""}</option>)}</select></div></div><div className="plan-workouts">{plan.sessions.filter(s => s.week === previewWeek).map(s => <article key={s.id}><p className="muted">{s.date}</p><h3>{s.title}</h3><ul>{s.plan.map(m => <li key={m.id}><span>{m.name}</span><strong>{m.target.sets} × {m.target.reps}</strong></li>)}</ul></article>)}</div></section>
      <section className="data-section"><h2>Keep this plan in your log</h2><p>Your selected goal, setup and workouts stay only in this browser. No account, online transfer or new storage key. Export backups from Your data.</p>{existing ? <><p className="fitness-warning">You already have a journal here. Your existing records have not been replaced. You can preview this plan, but cannot save a new plan over your journal. If you choose to start over, export a backup in Your data before using its separate delete control.</p><div className="actions"><Button asChild variant="journal"><Link to="/log">Open existing log</Link></Button><Button asChild variant="journalOutline"><Link to="/your-data">Your data</Link></Button></div></> : <Button variant="journal" disabled={checking} onClick={() => accepted ? submitPlan() : setShowNotice(true)}>{accepted ? "Save plan & open my log" : "Review notice before saving"}<ArrowRight aria-hidden="true" /></Button>}
        <Button className="quiz-edit" variant="journalOutline" onClick={() => { setStep(0); setPreviewWeek(1); setError(""); }}><ArrowLeft aria-hidden="true" /> Edit answers</Button>
      </section>
    </>}
    {error && <p className="error" role="alert">{error}</p>}
  </main></>;
}