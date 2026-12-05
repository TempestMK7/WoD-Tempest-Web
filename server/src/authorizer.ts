// HTTP API Lambda authorizer for the game-room routes: accepts a Google sign-in
// (Cognito access token) or a guest pass. Character routes keep the plain JWT
// authorizer, so guests cannot store characters on the server.
import type { APIGatewayRequestAuthorizerEventV2, APIGatewaySimpleAuthorizerWithContextResult } from 'aws-lambda';
import { identify } from './identity';

export async function handler(
  event: APIGatewayRequestAuthorizerEventV2,
): Promise<APIGatewaySimpleAuthorizerWithContextResult<{ sub: string; guest: boolean }>> {
  const header = event.headers?.authorization ?? event.headers?.Authorization ?? '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  try {
    const who = await identify(token);
    if (who) return { isAuthorized: true, context: { sub: who.userId, guest: who.guest } };
  } catch (e) {
    console.error(e);
  }
  return { isAuthorized: false, context: { sub: '', guest: false } };
}
