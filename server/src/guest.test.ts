import { describe, expect, it } from 'vitest';
import { GUEST_TTL_S, isGuestId, issueGuest, verifyGuest } from './guest';

const SECRET = 'test-secret-that-is-long-enough';

describe('guest passes', () => {
  it('issues a pass that verifies to the same guest', () => {
    const g = issueGuest(SECRET, 1_000_000);
    expect(isGuestId(g.guestId)).toBe(true);
    expect(verifyGuest(SECRET, g.token, 1_000_000)).toBe(g.guestId);
    expect(g.expiresAt).toBe(1_000_000 - (1_000_000 % 1000) + GUEST_TTL_S * 1000);
  });

  it('rejects a pass signed with another secret, tampered or expired', () => {
    const g = issueGuest(SECRET, 0);
    expect(verifyGuest('other-secret', g.token, 0)).toBeNull();
    const [p, body, sig] = g.token.split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'guest_someone-else', exp: 9e9 })).toString('base64url');
    expect(verifyGuest(SECRET, `${p}.${forged}.${sig}`, 0)).toBeNull();
    expect(verifyGuest(SECRET, `${p}.${body}.x${sig.slice(1)}`, 0)).toBeNull();
    expect(verifyGuest(SECRET, g.token, (GUEST_TTL_S + 1) * 1000)).toBeNull();
    expect(verifyGuest(SECRET, 'not-a-token', 0)).toBeNull();
    expect(verifyGuest(SECRET, 'eyJhbGciOi.x.y', 0)).toBeNull();
  });
});
