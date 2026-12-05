// Keep only the occurrence time, never a thrown value, message, stack or cause.
export const SERVER_ERROR_NOTICE = "Training Journal could not serve this page.";
let lastCapturedAt: number | undefined;
const TTL_MS = 5_000;

function record() {
  lastCapturedAt = Date.now();
}
export function describeError(_error: unknown): string {
  return SERVER_ERROR_NOTICE;
}

// Cover framework logs too, including strings and objects alongside an Error.
export function installDataFreeErrorLogging(logger: Pick<Console, "error">) {
  const original = logger.error;
  logger.error = (..._args: unknown[]) => {
    record();
    original.call(logger, SERVER_ERROR_NOTICE);
  };
  return () => { logger.error = original; };
}

installDataFreeErrorLogging(console);

if (typeof globalThis.addEventListener === "function") {
  globalThis.addEventListener("error", record);
  globalThis.addEventListener("unhandledrejection", record);
}

export function consumeLastCapturedError(): string | undefined {
  const at = lastCapturedAt;
  lastCapturedAt = undefined;
  return at !== undefined && Date.now() - at <= TTL_MS ? SERVER_ERROR_NOTICE : undefined;
}
