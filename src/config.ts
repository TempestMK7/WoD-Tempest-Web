// Runtime settings. The deploy writes /config.json next to the site (see
// infra/lib/web-stack.ts), so one build works for every stage. Without it the
// app runs in local mode: characters are kept in this browser only.

export interface AppConfig {
  /** Base URL of the character API, e.g. https://api.wodtempest.com */
  apiUrl: string;
  /** Cognito sign-in host, e.g. https://wodtempest-prod.auth.us-east-1.amazoncognito.com */
  authUrl: string;
  /** Cognito app client id (public: the sign-in uses PKCE, no secret). */
  clientId: string;
  /** WebSocket URL for live game rooms (wss://...). */
  liveUrl: string | null;
}

export async function loadConfig(): Promise<AppConfig | null> {
  try {
    const r = await fetch('/config.json', { cache: 'no-store' });
    if (!r.ok) return null;
    const c = (await r.json()) as Partial<AppConfig>;
    if (!c.apiUrl || !c.authUrl || !c.clientId) return null;
    return {
      apiUrl: c.apiUrl.replace(/\/+$/, ''),
      authUrl: c.authUrl.replace(/\/+$/, ''),
      clientId: c.clientId,
      liveUrl: c.liveUrl ? c.liveUrl.replace(/\/+$/, '') : null,
    };
  } catch {
    return null;
  }
}
