// Google sign-in through Cognito's hosted pages: OAuth authorization code flow
// with PKCE. Cognito sends the player straight to Google (identity_provider=Google).
import type { AppConfig } from './config';

const SESSION_KEY = 'wodtempest.session.v1';
const PENDING_KEY = 'wodtempest.signin.v1';

interface Session {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  /** ms since epoch when the access token stops working */
  expiresAt: number;
}

export interface Player {
  id: string;
  email: string;
  name: string;
}

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(len = 48): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return b64url(bytes);
}

async function challengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(digest));
}

function decodeJwt(token: string): Record<string, unknown> {
  const part = token.split('.')[1] ?? '';
  const bin = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

const redirectUri = () => `${window.location.origin}/`;

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(s: Session | null) {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
}

async function tokenRequest(config: AppConfig, params: Record<string, string>): Promise<Session> {
  const r = await fetch(`${config.authUrl}/oauth2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.clientId, ...params }),
  });
  if (!r.ok) throw new Error(`Sign-in failed (${r.status}).`);
  const t = (await r.json()) as { access_token: string; id_token: string; refresh_token?: string; expires_in: number };
  return {
    accessToken: t.access_token,
    idToken: t.id_token,
    refreshToken: t.refresh_token ?? params.refresh_token ?? '',
    expiresAt: Date.now() + t.expires_in * 1000,
  };
}

export class Auth {
  private refreshing: Promise<Session | null> | null = null;

  constructor(private config: AppConfig) {}

  /** Sends the browser to Google (via Cognito). */
  async signIn(): Promise<void> {
    const verifier = randomString();
    const state = randomString(24);
    // Remember where the player was (e.g. an invite link #/room/...) to come back to it.
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, state, hash: window.location.hash }));
    const url = new URL(`${this.config.authUrl}/oauth2/authorize`);
    url.search = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: redirectUri(),
      identity_provider: 'Google',
      scope: 'openid email profile',
      state,
      code_challenge_method: 'S256',
      code_challenge: await challengeFor(verifier),
    }).toString();
    window.location.assign(url.toString());
  }

  /** Finishes a sign-in if the page was opened by Cognito's redirect. Returns an error message, if any. */
  async completeSignIn(): Promise<string | null> {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const error = params.get('error_description') ?? params.get('error');
    if (!code && !error) return null;
    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null') as { verifier: string; state: string; hash?: string } | null;
    sessionStorage.removeItem(PENDING_KEY);
    window.history.replaceState(null, '', window.location.pathname + (pending?.hash || window.location.hash));
    if (error) return `Sign-in was cancelled or refused: ${error}`;
    if (!pending || pending.state !== params.get('state')) return 'Sign-in could not be checked. Please try again.';
    try {
      writeSession(
        await tokenRequest(this.config, {
          grant_type: 'authorization_code',
          code: code!,
          redirect_uri: redirectUri(),
          code_verifier: pending.verifier,
        }),
      );
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : 'Sign-in failed.';
    }
  }

  player(): Player | null {
    const s = readSession();
    if (!s) return null;
    try {
      const claims = decodeJwt(s.idToken);
      return {
        id: String(claims.sub ?? ''),
        email: String(claims.email ?? ''),
        name: String(claims.name ?? claims.email ?? 'Player'),
      };
    } catch {
      return null;
    }
  }

  /** A valid access token, refreshed if needed; null when the player must sign in again. */
  async accessToken(): Promise<string | null> {
    const s = readSession();
    if (!s) return null;
    if (s.expiresAt - Date.now() > 60_000) return s.accessToken;
    if (!s.refreshToken) return null;
    this.refreshing ??= tokenRequest(this.config, { grant_type: 'refresh_token', refresh_token: s.refreshToken })
      .then((fresh) => {
        writeSession(fresh);
        return fresh;
      })
      .catch(() => {
        writeSession(null);
        return null;
      })
      .finally(() => {
        this.refreshing = null;
      });
    return (await this.refreshing)?.accessToken ?? null;
  }

  /** Forgets the session here and ends it at Cognito. */
  signOut(): void {
    writeSession(null);
    const url = new URL(`${this.config.authUrl}/logout`);
    url.search = new URLSearchParams({ client_id: this.config.clientId, logout_uri: redirectUri() }).toString();
    window.location.assign(url.toString());
  }
}
