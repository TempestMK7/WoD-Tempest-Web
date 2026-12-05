// WebSocket API ($connect, $disconnect, $default). The browser connects to
//   wss://<live endpoint>?room=<roomId>&token=<Cognito access token>
// (browsers cannot set headers on a WebSocket). Members only; events are
// pushed by the HTTP API's handler through websocketBroadcaster.
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { APIGatewayProxyResultV2, APIGatewayProxyWebsocketEventV2 } from 'aws-lambda';
import { deleteConnection, dynamoGamesRepo, putConnection } from './games-dynamo';

const verifier = CognitoJwtVerifier.create({
  userPoolId: process.env.USER_POOL_ID ?? '',
  clientId: process.env.CLIENT_ID ?? '',
  tokenUse: 'access',
});

type ConnectEvent = APIGatewayProxyWebsocketEventV2 & { queryStringParameters?: Record<string, string | undefined> };

const ID = /^[A-Za-z0-9-]{8,64}$/;

export async function handler(event: ConnectEvent): Promise<APIGatewayProxyResultV2> {
  const { routeKey, connectionId } = event.requestContext;
  try {
    if (routeKey === '$connect') {
      const roomId = event.queryStringParameters?.room ?? '';
      const token = event.queryStringParameters?.token ?? '';
      if (!ID.test(roomId) || !token) return { statusCode: 400 };
      let userId: string;
      try {
        userId = (await verifier.verify(token)).sub;
      } catch {
        return { statusCode: 401 };
      }
      if (!(await dynamoGamesRepo.getMember(roomId, userId))) return { statusCode: 403 };
      await putConnection(roomId, userId, connectionId);
      return { statusCode: 200 };
    }
    if (routeKey === '$disconnect') {
      await deleteConnection(connectionId);
      return { statusCode: 200 };
    }
    // $default: keep-alive pings from the browser; nothing to do.
    return { statusCode: 200 };
  } catch (e) {
    console.error(e);
    return { statusCode: 500 };
  }
}
