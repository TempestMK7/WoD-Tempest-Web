// Lambda entry point behind the HTTP API (payload format 2.0, JWT authorizer).
import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { type CharacterRepo, type CharacterSummary, type StoredCharacter, handle } from './characters';
import { dynamoGamesRepo, websocketBroadcaster } from './games-dynamo';
import { issueGuest } from './guest';
import { guestSecret } from './identity';
import { type SheetSource, announceSheetSaved, handleRooms } from './rooms';

const TABLE = process.env.TABLE_NAME ?? '';
const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const SUMMARY_FIELDS = ['characterId', 'name', 'characterType', 'mainClass', 'version', 'createdAt', 'updatedAt'];

export const dynamoRepo: CharacterRepo = {
  async list(userId) {
    const out: CharacterSummary[] = [];
    let start: Record<string, unknown> | undefined;
    do {
      const r = await doc.send(
        new QueryCommand({
          TableName: TABLE,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: { ':u': userId },
          ProjectionExpression: SUMMARY_FIELDS.map((_, i) => `#f${i}`).join(', '),
          ExpressionAttributeNames: Object.fromEntries(SUMMARY_FIELDS.map((f, i) => [`#f${i}`, f])),
          ExclusiveStartKey: start,
        }),
      );
      out.push(...((r.Items ?? []) as CharacterSummary[]));
      start = r.LastEvaluatedKey;
    } while (start);
    return out;
  },
  async count(userId) {
    let total = 0;
    let start: Record<string, unknown> | undefined;
    do {
      const r = await doc.send(
        new QueryCommand({
          TableName: TABLE,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: { ':u': userId },
          Select: 'COUNT',
          ExclusiveStartKey: start,
        }),
      );
      total += r.Count ?? 0;
      start = r.LastEvaluatedKey;
    } while (start);
    return total;
  },
  async get(userId, characterId) {
    const r = await doc.send(new GetCommand({ TableName: TABLE, Key: { userId, characterId }, ConsistentRead: true }));
    return (r.Item as StoredCharacter | undefined) ?? null;
  },
  async put(item, expectedVersion) {
    try {
      await doc.send(
        new PutCommand({
          TableName: TABLE,
          Item: item,
          ...(expectedVersion === 0
            ? { ConditionExpression: 'attribute_not_exists(userId)' }
            : { ConditionExpression: 'version = :v', ExpressionAttributeValues: { ':v': expectedVersion } }),
        }),
      );
      return true;
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return false;
      throw e;
    }
  },
  async remove(userId, characterId) {
    await doc.send(new DeleteCommand({ TableName: TABLE, Key: { userId, characterId } }));
  },
};

/** Characters as the rooms see them (to join with one, and for the host to view sheets). */
const sheets: SheetSource = {
  async get(userId, characterId) {
    const item = await dynamoRepo.get(userId, characterId);
    return item ? { name: item.name, data: JSON.parse(item.data) } : null;
  },
};

const json = (statusCode: number, body: unknown): APIGatewayProxyStructuredResultV2 => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
});

/** Character routes use the JWT authorizer; room routes the Lambda authorizer (signed in or guest). */
type Authorizer = { jwt?: { claims?: Record<string, unknown> }; lambda?: { sub?: string } };

export async function handler(event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    // A guest pass for players who don't sign in (no authorizer on this route).
    if (event.rawPath === '/guest' && event.requestContext.http.method === 'POST') {
      return json(200, issueGuest(await guestSecret()));
    }
    const auth = event.requestContext.authorizer as unknown as Authorizer | undefined;
    const req = {
      method: event.requestContext.http.method,
      path: event.rawPath,
      userId: (auth?.jwt?.claims?.sub as string | undefined) ?? auth?.lambda?.sub ?? undefined,
      body: event.body && event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body,
      query: event.queryStringParameters,
    };
    const res = req.path.startsWith('/rooms')
      ? await handleRooms(req, { repo: dynamoGamesRepo, sheets, broadcast: websocketBroadcaster })
      : await handle(req, dynamoRepo);
    if (req.userId && req.method === 'PUT' && req.path.startsWith('/characters/') && res.status === 200) {
      try {
        await announceSheetSaved(req.userId, req.path.split('/')[2], { repo: dynamoGamesRepo, broadcast: websocketBroadcaster });
      } catch (e) {
        console.warn('could not announce a saved sheet', e); // the save itself went through
      }
    }
    return {
      statusCode: res.status,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      body: res.body === undefined ? '' : JSON.stringify(res.body),
    };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ error: 'Something went wrong. Try again.' }) };
  }
}
