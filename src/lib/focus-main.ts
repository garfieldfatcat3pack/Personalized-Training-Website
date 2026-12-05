// Browser action only: do not change the journal's hash navigation or storage.
export function focusMainContent() {
  const main = document.querySelector<HTMLElement>("main");
  main?.focus();
  main?.scrollIntoView({ block: "start", behavior: "instant" });
}