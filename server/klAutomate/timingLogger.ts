export interface TimingLogEntry {
  reqId?: string;
  route?: string;
  phase: string;
  durationMs: number;
  status?: number | string;
  model?: string;
  code?: string;
  detail?: string;
}

/**
 * Emits a strictly sanitized single-line timing record.
 * Never pass prompts, tokens, API keys, emails, or metadata URLs here.
 */
export function logTiming(entry: TimingLogEntry): void {
  const safe: Record<string, string | number> = {
    phase: entry.phase,
    durationMs: Math.max(0, Math.round(entry.durationMs)),
  };
  if (entry.reqId) safe.reqId = entry.reqId.slice(0, 48);
  if (entry.route) safe.route = entry.route.slice(0, 80);
  if (entry.status !== undefined) safe.status = entry.status;
  if (entry.model) safe.model = entry.model.slice(0, 64);
  if (entry.code) safe.code = entry.code.slice(0, 48);
  if (entry.detail) safe.detail = entry.detail.replace(/[\r\n]+/g, ' ').slice(0, 140);
  console.log(`[KL-TIMING] ${JSON.stringify(safe)}`);
}

export class DeadlineExceededError extends Error {
  status = 504;
  code = 'TIMEOUT';
  constructor(message: string) {
    super(message);
    this.name = 'DeadlineExceededError';
  }
}

export async function withDeadline<T>(
  operation: Promise<T>,
  timeoutMs: number,
  message: string,
  signal?: AbortSignal,
): Promise<T> {
  if (signal?.aborted) {
    const cancelErr = new Error('Request cancelled.') as Error & { status?: number; code?: string };
    cancelErr.status = 499;
    cancelErr.code = 'CANCELLED';
    throw cancelErr;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new DeadlineExceededError(message));
        }, Math.max(100, timeoutMs));
        if (signal) {
          onAbort = () => {
            const cancelErr = new Error('Request cancelled.') as Error & { status?: number; code?: string };
            cancelErr.status = 499;
            cancelErr.code = 'CANCELLED';
            reject(cancelErr);
          };
          signal.addEventListener('abort', onAbort, { once: true });
        }
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    if (signal && onAbort) {
      signal.removeEventListener('abort', onAbort);
    }
  }
}
