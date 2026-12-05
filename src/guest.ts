// Playing as a guest: no Google account. The server hands out a signed guest
// pass (POST /guest) that lets the guest join game rooms; characters stay in
// this browser and can be downloaded as files.
const KEY = 'wodtempest.guest.v1';

interface GuestSession {
  token: string;
  guestId: string;
  expiresAt: number;
  name: string;
}

export class GuestAuth {
  private constructor(
    private apiUrl: string,
    private session: GuestSession,
  ) {}

  static load(apiUrl: string): GuestAuth | null {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as GuestSession | null;
      if (!s?.token || !s.name) return null;
      return new GuestAuth(apiUrl, s);
    } catch {
      return null;
    }
  }

  static async start(apiUrl: string, name: string): Promise<GuestAuth> {
    const g = new GuestAuth(apiUrl, { token: '', guestId: '', expiresAt: 0, name: name.trim().slice(0, 60) });
    await g.renew();
    return g;
  }

  private async renew() {
    let r: Response;
    try {
      r = await fetch(`${this.apiUrl}/guest`, { method: 'POST' });
    } catch {
      throw new Error('Could not reach the server. Check your connection.');
    }
    if (!r.ok) throw new Error(`Could not start a guest session (${r.status}).`);
    const t = (await r.json()) as { token: string; guestId: string; expiresAt: number };
    this.session = { ...this.session, ...t };
    localStorage.setItem(KEY, JSON.stringify(this.session));
  }

  get id() {
    return this.session.guestId;
  }

  get name() {
    return this.session.name;
  }

  setName(name: string) {
    this.session = { ...this.session, name: name.trim().slice(0, 60) || this.session.name };
    localStorage.setItem(KEY, JSON.stringify(this.session));
  }

  /** The guest pass. An expired one is replaced (that is a new guest to the server). */
  async accessToken(): Promise<string | null> {
    if (this.session.expiresAt - Date.now() < 60_000) {
      try {
        await this.renew();
      } catch {
        return null;
      }
    }
    return this.session.token;
  }

  /** Stop being a guest here (characters in this browser are kept). */
  end() {
    localStorage.removeItem(KEY);
  }
}
