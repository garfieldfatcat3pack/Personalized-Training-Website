import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, Upload, Trash2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { ACCEPTANCE_KEY, JOURNAL_KEY, createBackup, deleteJournalData, hasCurrentAcceptance, readAcceptance, replaceJournal, validateBackup } from "../lib/journal-data";
import { downloadBackup } from "../lib/download-backup";
import { PageHeader } from "../components/page-header";

export const Route = createFileRoute("/your-data")({
  head: () => ({ meta: [
    { title: "Training Journal · Your data" },
    { name: "description", content: "Export a local backup, import your journal or delete records from this browser." },
    { property: "og:title", content: "Training Journal · Your data" },
    { property: "og:description", content: "Manage your browser-only training records without sending them to a server." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: YourData,
});

function YourData() {
  const [hasData, setHasData] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [acceptanceText, setAcceptanceText] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<{ raw: string; name: string } | null>(null);
  const [confirmation, setConfirmation] = useState<"import" | "delete" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const refresh = () => {
    try {
      setHasData(localStorage.getItem(JOURNAL_KEY) !== null);
      setAccepted(hasCurrentAcceptance(localStorage));
      const acceptance = readAcceptance(localStorage);
      setAcceptanceText(acceptance ? `${acceptance.acceptedAt} · Terms ${acceptance.termsVersion}` : "No acceptance saved.");
    } catch { setError("Browser storage is unavailable. No records have been changed."); }
  };
  useEffect(() => {
    refresh();
    const onStorage = (event: StorageEvent) => { if (event.key === JOURNAL_KEY || event.key === ACCEPTANCE_KEY || event.key === null) refresh(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => { if (confirmation) dialog.current?.showModal(); else dialog.current?.close(); }, [confirmation]);

  return (
    <>
      <PageHeader />
      <main className="data-page" id="main" tabIndex={-1}>
        <Link to="/log">← Journal</Link>
        <h1>Your data</h1>
        <p>Your training records stay in this browser. Backups contain unencrypted training data; keep them somewhere private. There is no automatic expiry or online restore.</p>

        {message && <p role="status">{message}</p>}
        <section className="data-section" aria-labelledby="export-title">
          <h2 id="export-title">Back up your journal</h2>
          <p>The JSON file includes all journal records and the notice acceptance saved in this browser. Record-tab custom exercises, favorites, hidden exercises, names and rep counting profiles are not included in this backup yet.</p>
          <Button variant="journalOutline" disabled={!hasData && !accepted} onClick={() => {
            setError(""); setMessage("");
            try { const now = new Date(); downloadBackup(createBackup(localStorage, now), `training-journal-backup-${now.toISOString().slice(0, 10)}.json`); }
            catch { setError("The backup could not be created. Your records have not been changed."); }
          }}><Download aria-hidden="true" /> Export backup</Button>
        </section>
        <section className="data-section" aria-labelledby="import-title">
          <h2 id="import-title">Restore a backup</h2>
          <p>Import replaces the journal in this browser, rather than merging it. Your current notice acceptance stays unchanged.</p>
          {!accepted && <p><Link to="/log">Open the journal</Link> to accept the notice before importing.</p>}
          <label htmlFor="backup-file">Backup JSON file</label>
          <input id="backup-file" aria-invalid={!!error} aria-describedby={error ? "backup-error" : undefined} ref={fileInput} type="file" accept=".json,application/json" disabled={!accepted} onChange={() => { setPending(null); setError(""); }} />
          {error && <p id="backup-error" className="error" role="alert">{error}</p>}
          <Button variant="journalOutline" disabled={!accepted} onClick={async () => {
            setError(""); setMessage("");
            const file = fileInput.current?.files?.[0];
            if (!file) { setError("Choose a backup JSON file first."); fileInput.current?.focus(); return; }
            try { const raw = validateBackup(await file.text()); setPending({ raw, name: file.name }); setConfirmation("import"); }
            catch { setError("This is not a valid Training Journal backup. Nothing has been changed."); fileInput.current?.focus(); }
          }}><Upload aria-hidden="true" /> Import backup</Button>
        </section>
        <section className="data-section" aria-labelledby="delete-title">
          <h2 id="delete-title">Delete from this device</h2>
          <p>This removes the journal, notice acceptance, custom exercises and Record-tab choices from this browser only. It does not delete backup files or records in another browser or device.</p>
          <Button className="data-delete" variant="journalOutline" onClick={() => { setError(""); setConfirmation("delete"); }}><Trash2 aria-hidden="true" /> Delete all my data on this device</Button>
        </section>
        <section className="data-section" aria-labelledby="acceptance-title"><h2 id="acceptance-title">Notice acceptance</h2><p>{acceptanceText}</p></section>
      </main>
      <dialog className="data-dialog" ref={dialog} aria-labelledby="data-confirm-title" aria-describedby="data-confirm-description" onCancel={() => { setConfirmation(null); setPending(null); }}>
        <h2 id="data-confirm-title">{confirmation === "import" ? "Replace your existing journal?" : "Delete all journal data?"}</h2>
        <p id="data-confirm-description">{confirmation === "import" ? `The backup ${pending?.name ?? ""} will replace all journal records in this browser. Export a backup first if you want to keep the current records.` : "Your training records, notice acceptance, custom exercises and Record-tab choices will be permanently removed from this browser. Export a backup first for your workouts; exercise choices are not included in backups yet."}</p>
        <div className="actions">
          <Button autoFocus variant="journalOutline" onClick={() => { setConfirmation(null); setPending(null); }}>Cancel</Button>
          <Button variant="journal" onClick={() => {
            try {
              if (confirmation === "import" && pending) { replaceJournal(localStorage, pending.raw); setMessage("Backup imported. Open the journal to see your restored records."); }
              else if (confirmation === "delete") { deleteJournalData(localStorage); setMessage("All journal data has been deleted from this browser."); }
              setConfirmation(null); setPending(null); if (fileInput.current) fileInput.current.value = ""; refresh();
            } catch { setConfirmation(null); setPending(null); setError("Browser storage could not complete this action. Check your storage settings and try again."); refresh(); }
          }}>{confirmation === "import" ? "Replace journal" : "Delete permanently"}</Button>
        </div>
      </dialog>
    </>
  );
}
