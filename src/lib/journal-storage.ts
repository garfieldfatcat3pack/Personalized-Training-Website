// Read-only detection: keep the imported journal's storage key and schema intact.
export function hasSavedTraining(storage: Pick<Storage, "getItem">): boolean {
  try {
    const raw = storage.getItem("training-program-demo-browser-v1");
    if (!raw) return false;
    const saved: unknown = JSON.parse(raw);
    return typeof saved === "object" && saved !== null &&
      "version" in saved && saved.version === 1 &&
      "sessions" in saved && Array.isArray(saved.sessions) &&
      (saved.sessions.length === 72 || ("program" in saved && saved.program !== null && typeof saved.program === "object" && saved.sessions.length > 0));
  } catch {
    return false;
  }
}