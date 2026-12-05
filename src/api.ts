// Calls to the WoD Tempest API with the player's access token.
/** Anything that can give a bearer token: a Google sign-in or a guest pass. */
export interface TokenSource {
  accessToken(): Promise<string | null>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
  get isConflict() {
    return this.status === 409;
  }
  get needsSignIn() {
    return this.status === 401;
  }
}

export async function apiCall<T>(apiUrl: string, auth: TokenSource, method: string, path: string, body?: unknown): Promise<T> {
  const token = await auth.accessToken();
  if (!token) throw new ApiError('Your sign-in has expired. Please sign in again.', 401);
  let r: Response;
  try {
    r = await fetch(`${apiUrl}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0);
  }
  if (r.status === 204) return undefined as T;
  const json = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new ApiError(json.error ?? `The server said ${r.status}.`, r.status);
  return json;
}
