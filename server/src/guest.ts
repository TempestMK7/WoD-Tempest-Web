// Guest passes: players who don't sign in get a token signed by the server.
//   g1.<base64url payload>.<base64url HMAC-SHA256 of "g1.<payload>">
// The payload is { sub: "guest_<uuid>", exp: <seconds> }. A guest can join game
// rooms but cannot host them or keep characters on the server.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export const GUEST_PREFIX = 'guest_';
/** How long a guest pass lasts. A new one is a new guest (rooms joined before are lost). */
export const GUEST_TTL_S = 90 * 24 * 3600;

const b64url = (b: Buffer) => b.toString('base64url');

function sign(secret: string, data: string): string {
  return b64url(createHmac('sha256', secret).update(data).digest());
}

export function issueGuest(secret: string, nowMs = Date.now()): { token: string; guestId: string; expiresAt: number } {
  const guestId = `${GUEST_PREFIX}${randomUUID()}`;
  const exp = Math.floor(nowMs / 1000) + GUEST_TTL_S;
  const body = `g1.${b64url(Buffer.from(JSON.stringify({ sub: guestId, exp })))}`;
  return { token: `${body}.${sign(secret, body)}`, guestId, expiresAt: exp * 1000 };
}

/** The guest id, or null if the token is not a valid, unexpired guest pass. */
export function verifyGuest(secret: string, token: string, nowMs = Date.now()): string | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'g1') return null;
  const body = `${parts[0]}.${parts[1]}`;
  const expected = Buffer.from(sign(secret, body));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as { sub?: unknown; exp?: unknown };
    if (typeof payload.sub !== 'string' || !payload.sub.startsWith(GUEST_PREFIX)) return null;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= nowMs) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export function isGuestToken(token: string): boolean {
  return token.startsWith('g1.');
}

export function isGuestId(userId: string): boolean {
  return userId.startsWith(GUEST_PREFIX);
}
