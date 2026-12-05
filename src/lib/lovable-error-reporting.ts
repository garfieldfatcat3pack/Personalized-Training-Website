declare global {
  interface Window {
    __lovableReportRuntimeError?: (payload: {
      message: string;
      stack?: string;
      filename?: string;
    }) => void;
  }
}

export function reportLovableError() {
  if (typeof window === "undefined") return;
  // Only a fixed, data-free diagnostic reaches the editor hook. Never serialize
  // thrown values, training records, user input, or custom analytics events.
  window.__lovableReportRuntimeError?.({
    message: "Training Journal could not display this page.",
    filename: window.location.pathname,
  });
}
