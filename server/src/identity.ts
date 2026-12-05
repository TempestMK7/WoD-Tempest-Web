// Who is calling: a signed-in player (Cognito access token) or a guest (guest pass).
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { isGuestToken, verifyGuest } from './guest';

let secret: Promise<string> | null = null;

/** The key guest passes are signed with (a generated Secrets Manager secret), cached per container. */
export function guestSecret(): Promise<string> {
  secret ??= new SecretsManagerClient({})
    .send(new GetSecretValueCommand({ SecretId: process.env.GUEST_SECRET_ARN ?? '' }))
    .then((r) => {
      if (!r.SecretString) throw new Error('guest secret is empty');
      return r.SecretString;
    })
    .catch((e) => {
      secret = null;
      throw e;
    });
  return secret;
}

let verifier: ReturnType<typeof CognitoJwtVerifier.create<{ userPoolId: string; clientId: string; tokenUse: 'access' }>> | null = null;

/** The caller's id (Cognito sub or guest_...) and whether it is a guest, or null if the token is not valid. */
export async function identify(token: string): Promise<{ userId: string; guest: boolean } | null> {
  if (!token) return null;
  if (isGuestToken(token)) {
    const id = verifyGuest(await guestSecret(), token);
    return id ? { userId: id, guest: true } : null;
  }
  verifier ??= CognitoJwtVerifier.create({ userPoolId: process.env.USER_POOL_ID ?? '', clientId: process.env.CLIENT_ID ?? '', tokenUse: 'access' });
  try {
    return { userId: (await verifier.verify(token)).sub, guest: false };
  } catch {
    return null;
  }
}
