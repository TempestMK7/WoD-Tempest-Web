// WebSocket API ($connect, $disconnect, $default). The browser connects to
//   wss://<live endpoint>?room=<roomId>&token=<Cognito access token>
// (browsers cannot set headers on a WebSocket; the token may also be a guest
// pass). Members only; events are
// pushed by the HTTP API's handler through websocketBroadcaster.
import type { APIGatewayProxyResultV2, APIGatewayProxyWebsocketEventV2 } from 'aws-lambda';
import { deleteConnection, dynamoGamesRepo, putConnection } from './games-dynamo';
import { identify } from './identity';

type ConnectEvent = APIGatewayProxyWebsocketEventV2 & { queryStringParameters?: Record<string, string | undefined> };

const ID = /^[A-Za-z0-9-]{8,64}$/;

export async function handler(event: ConnectEvent): Promise<APIGatewayProxyResultV2> {
  const { routeKey, connectionId } = event.requestContext;
  try {
    if (routeKey === '$connect') {
      const roomId = event.queryStringParameters?.room ?? '';
      const token = event.queryStringParameters?.token ?? '';
      if (!ID.test(roomId) || !token) return { statusCode: 400 };
      const who = await identify(token);
      if (!who) return { statusCode: 401 };
      const userId = who.userId;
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
