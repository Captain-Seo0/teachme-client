import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';

import { supabase } from './supabase';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly details?: unknown,
    /** Server error code, e.g. "invalid_query" (from `{ error: { code, message } }`). */
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ErrorBody = { error?: { code?: string; message?: string } | string };

/**
 * Call a Supabase Edge Function. Throws ApiError on any failure.
 * Only call endpoints defined in teachme-server docs/api-spec.md.
 */
export async function callFunction<TResponse, TBody = unknown>(
  name: string,
  body?: TBody,
  /** GET requests put their query string in `name`, e.g. "feed?tab=popular". */
  method: 'GET' | 'POST' = 'POST',
): Promise<TResponse> {
  const { data, error } = await supabase.functions.invoke<TResponse>(name, {
    method,
    body: method === 'GET' ? undefined : (body as Record<string, unknown> | undefined),
  });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      const details: ErrorBody | undefined = await error.context.json().catch(() => undefined);
      const serverError = details?.error;
      const message =
        typeof serverError === 'string' ? serverError : (serverError?.message ?? error.message);
      const code = typeof serverError === 'object' ? serverError?.code : undefined;
      throw new ApiError(message, error.context.status, details, code);
    }
    if (error instanceof FunctionsRelayError || error instanceof FunctionsFetchError) {
      throw new ApiError(`Network error while calling "${name}"`, undefined, error);
    }
    throw new ApiError(error.message, undefined, error);
  }

  return data as TResponse;
}

/** Uploads take longer than normal calls. */
const FORM_TIMEOUT_MS = 30_000;

/**
 * POST multipart/form-data to an Edge Function with plain fetch.
 * `supabase.functions.invoke` cannot send React Native file parts (`{ uri, name, type }`):
 * it throws "Unsupported FormDataPart implementation". Throws ApiError like `callFunction`.
 */
export async function callFunctionForm<TResponse>(path: string, form: FormData): Promise<TResponse> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new ApiError('Not signed in', 401, undefined, 'unauthorized');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FORM_TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/${path}`, {
        method: 'POST',
        // No Content-Type: fetch sets multipart/form-data with the boundary.
        headers: { Authorization: `Bearer ${token}`, apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '' },
        body: form,
        signal: controller.signal,
      });
    } catch (e) {
      // Only a TypeError (network) or AbortError (timeout) is a network failure: no status, so callers show the
      // network message. Anything else (e.g. an unsupported FormData part) keeps its own message.
      const name = (e as { name?: string } | null)?.name;
      if (name === 'TypeError' || name === 'AbortError') {
        throw new ApiError(`Network error while calling "${path}"`, undefined, e);
      }
      throw new ApiError(e instanceof Error ? e.message : String(e), undefined, e, 'request_failed');
    }

    if (!response.ok) {
      const details: ErrorBody | undefined = await response.json().catch(() => undefined);
      const serverError = details?.error;
      const message =
        typeof serverError === 'string' ? serverError : (serverError?.message ?? `HTTP ${response.status}`);
      const code = typeof serverError === 'object' ? serverError?.code : undefined;
      throw new ApiError(message, response.status, details, code);
    }
    return (await response.json()) as TResponse;
  } finally {
    clearTimeout(timer);
  }
}
