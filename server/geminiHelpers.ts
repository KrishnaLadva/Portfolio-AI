export interface ParsedGeminiError {
  status: number;
  message: string;
  code?: string;
}

function tryExtractNestedErrorObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (parsed && typeof parsed.error === 'object' && parsed.error !== null) {
      return parsed.error as Record<string, unknown>;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseGeminiErrorDetails(error: unknown): ParsedGeminiError {
  const rawMessage = error instanceof Error ? error.message : String(error ?? 'Unexpected AI error.');
  if (rawMessage.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'AI features are not configured yet because GEMINI_API_KEY is missing.',
      code: 'MISSING_API_KEY',
    };
  }

  let statusCode = 500;
  let apiStatus = '';
  let detailMessage = rawMessage;

  if (error && typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    if (typeof obj.status === 'number') {
      statusCode = obj.status;
    } else if (typeof obj.code === 'number') {
      statusCode = obj.code;
    }
    if (typeof obj.status === 'string') {
      apiStatus = obj.status;
    }
  }

  const nested = tryExtractNestedErrorObject(rawMessage);
  if (nested) {
    if (typeof nested.code === 'number') {
      statusCode = nested.code;
    }
    if (typeof nested.status === 'string') {
      apiStatus = nested.status;
    }
    if (typeof nested.message === 'string' && nested.message.trim()) {
      detailMessage = nested.message.trim();
    }
  }

  const normalized = `${apiStatus} ${detailMessage}`.toUpperCase();

  if (statusCode === 503 || normalized.includes('UNAVAILABLE') || normalized.includes('HIGH DEMAND')) {
    return {
      status: 503,
      code: 'UNAVAILABLE',
      message: 'The AI service is temporarily experiencing high demand. Please try again in a moment.',
    };
  }

  if (statusCode === 429 || normalized.includes('RESOURCE_EXHAUSTED') || normalized.includes('QUOTA')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'AI request limit reached temporarily. Please wait a moment and try again.',
    };
  }

  if (
    statusCode === 403 ||
    normalized.includes('PERMISSION_DENIED') ||
    normalized.includes('API_KEY_INVALID')
  ) {
    return {
      status: statusCode === 400 ? 400 : 403,
      code: normalized.includes('API_KEY_INVALID') ? 'API_KEY_INVALID' : 'PERMISSION_DENIED',
      message: 'AI service key permissions need attention. Please verify GEMINI_API_KEY in Secrets.',
    };
  }

  if (statusCode === 404 || normalized.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: 'The configured AI model was not found or is currently unavailable.',
    };
  }

  if (statusCode >= 400 && statusCode < 600) {
    return {
      status: statusCode,
      code: apiStatus || undefined,
      message: detailMessage || 'Unable to complete the AI request right now.',
    };
  }

  return {
    status: 500,
    code: apiStatus || undefined,
    message: detailMessage || 'Unexpected error while reaching the AI service.',
  };
}

export function isRetryableGeminiError(error: unknown): boolean {
  if (error && typeof error === 'object') {
    const obj = error as { code?: unknown; status?: unknown; name?: unknown };
    if (
      obj.code === 'TIMEOUT' ||
      obj.code === 'CANCELLED' ||
      obj.code === 'MISSING_API_KEY' ||
      obj.name === 'AbortError' ||
      obj.status === 499 ||
      obj.status === 504
    ) {
      return false;
    }
  }
  const parsed = parseGeminiErrorDetails(error);
  if (parsed.code === 'MISSING_API_KEY' || parsed.code === 'API_KEY_INVALID' || parsed.code === 'PERMISSION_DENIED') {
    return false;
  }
  if (parsed.status === 503 || parsed.status === 429 || parsed.status === 502) {
    return true;
  }
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('socket hang up')
  );
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function withGeminiRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 450;
  const sleep = options.sleep ?? defaultSleep;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt >= maxRetries || !isRetryableGeminiError(error)) {
        throw error;
      }
      const delayMs = baseDelayMs * Math.pow(2, attempt);
      await sleep(delayMs);
    }
  }
  throw lastError;
}

export function parseGeminiJsonPayload<T = Record<string, unknown>>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('The AI model returned an empty response. Please try again.');
  }

  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced) as T;
  } catch {
    throw new Error('The AI model returned an unexpected format. Please try again.');
  }
}
