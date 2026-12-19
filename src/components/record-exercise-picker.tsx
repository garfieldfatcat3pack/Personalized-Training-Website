import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { EyeOff, RotateCcw, Star, Check } from "lucide-react";
import { Button } from "./ui/button";
import { RecordCamera } from "./record-camera";
import { CUSTOM_EXERCISES_KEY, EXERCISES, findExercise } from "../lib/exercise-catalog";
import {
  RECORDER_EXERCISES_KEY, MOVEMENT_PROFILES, createRecorderExercise,
  listRecorderExercises, rankRecorderExercises, readExercisePreferences,
  updateRecorderExercise, writeExercisePreferences,
  type ExercisePreferences, type MovementProfile, type RecorderExercise,
} from "../lib/recorder-exercises";

const safeMessages = [
  "Saved exercise choices could not be opened. Nothing has been changed.",
  "Accept the current journal notice before saving exercise choices.",
  "Enter an exercise name of 1 to 80 characters.",
  "That exercise name already exists, including hidden exercises.",
  "That exercise already exists. Check the list and hidden exercises.",
];
function fixedError(error: unknown): string {
  return error instanceof Error && safeMessages.includes(error.message) ? error.message : "Exercise choices could not be saved in this browser. Nothing has been changed.";
}

// Barbell lifts offer "Tap to track bar": catalog barbell lifts, or a custom lift given a barbell movement profile.
function isBarbell(e: RecorderExercise): boolean {
  return e.custom ? ["bench", "squat", "deadlift", "row"].includes(e.profile) : !!EXERCISES.find(c => c.id === e.id)?.barPath;
}

function RecordExercisePicker({ today }: { today: string[] }) {
  const [preferences, setPreferences] = useState<ExercisePreferences | null>(null);
  const [exercises, setExercises] = useState<RecorderExercise[]>([]);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customProfile, setCustomProfile] = useState<MovementProfile>("manual");
  const [rename, setRename] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const selected = exercises.find(e => e.id === preferences?.selectedId && !e.hidden);

  function refresh(next: ExercisePreferences) {
    const items = listRecorderExercises(localStorage, next);
    setPreferences(next); setExercises(items);
    setRename(items.find(e => e.id === next.selectedId)?.name ?? "");
  }
  useEffect(() => {
    const load = () => {
      try { refresh(readExercisePreferences(localStorage)); setError(""); }
      catch (issue) { setError(fixedError(issue)); setPreferences(null); }
    };
    load();
    const onStorage = (event: StorageEvent) => {
      if (event.key === RECORDER_EXERCISES_KEY || event.key === CUSTOM_EXERCISES_KEY || event.key === null) load();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function commit(action: () => ExercisePreferences, message: string) {
    try { const next = action(); refresh(next); setError(""); setStatus(message); return true; }
    catch (issue) { setError(fixedError(issue)); setStatus(""); return false; }
  }
  function choose(exercise: RecorderExercise) {
    commit(() => {
      const next = { ...readExercisePreferences(localStorage), selectedId: exercise.id };
      writeExercisePreferences(localStorage, next); return next;
    }, `${exercise.name} selected.`);
  }
  function update(exercise: RecorderExercise, patch: Parameters<typeof updateRecorderExercise>[2], message: string) {
    return commit(() => updateRecorderExercise(localStorage, exercise.id, patch), message);
  }
  const items = rankRecorderExercises(exercises, query, today, hidden);
  const todayIds = new Set(today.map(name => findExercise(name)?.id));
  const profiles = MOVEMENT_PROFILES.map(p => <option key={p.id} value={p.id}>{p.name}</option>);
  return <section className="record-picker stack section-gap" aria-labelledby="pick-title">
    <div className="section-head"><h2 id="pick-title">Choose an exercise</h2>
      <div className="actions" role="group" aria-label="Exercise lists">
        <Button variant="journalOutline" aria-pressed={!hidden} onClick={() => { setHidden(false); setStatus(""); }}>Exercises</Button>
        <Button variant="journalOutline" aria-pressed={hidden} onClick={() => { setHidden(true); setStatus(""); }}>Hidden ({exercises.filter(e => e.hidden).length})</Button>
      </div>
    </div>
    <label htmlFor="record-search">Search exercises</label>
    <input id="record-search" ref={searchRef} type="search" autoComplete="off" value={query} onChange={event => setQuery(event.target.value)} />
    <p className="muted aside-label" role="status">{items.length} matching {items.length === 1 ? "exercise" : "exercises"}</p>
    <p className="error" role="alert">{error}</p>
    <ul className="record-list">
      {items.map(e => <li key={e.id} className="record-item">
        {hidden ? <span className="record-item-name">{e.name}</span> : <Button variant="journalOutline" className="record-pick" aria-pressed={selected?.id === e.id} disabled={!preferences} onClick={() => choose(e)}>
          <span>{e.name}<small>{[todayIds.has(e.id) || today.some(name => name.toLowerCase() === e.name.toLowerCase()) ? "Today" : "", e.custom ? "Custom" : ""].filter(Boolean).join(" · ")}</small></span>
          {selected?.id === e.id && <Check aria-hidden="true" />}
        </Button>}
        {hidden ? <Button variant="journalOutline" size="icon" title={`Restore ${e.name}`} aria-label={`Restore ${e.name}`} disabled={!preferences} onClick={() => update(e, { hidden: false }, `${e.name} restored.`)}><RotateCcw /></Button>
          : <Button variant="journalOutline" size="icon" title={`${e.favorite ? "Unfavorite" : "Favorite"} ${e.name}`} aria-label={`${e.favorite ? "Unfavorite" : "Favorite"} ${e.name}`} aria-pressed={e.favorite} disabled={!preferences} onClick={() => update(e, { favorite: !e.favorite }, e.favorite ? "Favorite removed." : "Favorite saved.")}><Star fill={e.favorite ? "currentColor" : "none"} /></Button>}
      </li>)}
    </ul>
    {!items.length && <p className="muted">{hidden ? "No matching hidden exercises." : "No matching exercise."}</p>}
    <div className="record-details stack">
      <h2>{selected ? selected.name : "No exercise selected"}</h2>
      {selected && <>
        <form className="stack" noValidate onSubmit={event => { event.preventDefault(); update(selected, { name: rename }, "Exercise renamed. Older workout entries are unchanged."); }}>
          <label htmlFor="record-rename">Exercise name</label>
          <input id="record-rename" maxLength={80} value={rename} onChange={event => setRename(event.target.value)} />
          <div className="actions"><Button type="submit" variant="journalOutline">Save name</Button>
            <Button type="button" variant="journalOutline" onClick={() => { if (update(selected, { hidden: true }, "Exercise hidden. Older workout entries are unchanged.")) searchRef.current?.focus(); }}><EyeOff />Hide exercise</Button></div>
        </form>
        <label htmlFor="record-profile">Rep counting profile</label>
        <select id="record-profile" value={selected.profile} onChange={event => update(selected, { profile: event.target.value as MovementProfile }, "Rep counting profile saved.")}>{profiles}</select>
        <p className="muted aside-label">{selected.profile === "manual" ? "Manual reps selected. No automatic counter." : selected.profile === "push-up" ? "Standard push-up estimates are available during a filmed set with body tracking enabled." : selected.profile === "bench" ? "Bench-press estimates are available during a filmed set with body tracking enabled, including a custom paused-bench variant. Tap to track bar can support the estimate." : "This movement profile has no automatic counter yet."}</p>
      </>}
    </div>
    <form className="record-add stack" noValidate onSubmit={event => {
      event.preventDefault();
      if (commit(() => createRecorderExercise(localStorage, customName, customProfile), "Exercise added and selected.")) { setCustomName(""); setQuery(""); setHidden(false); setCustomProfile("manual"); searchRef.current?.focus(); }
    }}>
      <h2>Add an exercise</h2>
      <label htmlFor="record-custom-name">Custom exercise name</label>
      <input id="record-custom-name" maxLength={80} value={customName} onChange={event => setCustomName(event.target.value)} autoComplete="off" />
      <label htmlFor="record-custom-profile">Rep counting profile for this exercise</label>
      <select id="record-custom-profile" value={customProfile} onChange={event => setCustomProfile(event.target.value as MovementProfile)}>{profiles}</select>
      <Button type="submit" variant="journalOutline" disabled={!preferences}>Add custom exercise</Button>
    </form>
    <p role="status" aria-live="polite" aria-atomic="true">{status}</p>
    {selected ? <RecordCamera key={`${selected.id}-${selected.profile}`} exerciseName={selected.name} profile={selected.profile} barbell={isBarbell(selected)} /> : <p className="muted record-camera">Choose an exercise to film a set.</p>}
  </section>;
}

export function mountRecordExercisePicker(element: HTMLElement, today: string[]): () => void {
  const root = createRoot(element);
  root.render(<RecordExercisePicker today={today} />);
  return () => root.unmount();
}