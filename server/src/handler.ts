// Lambda entry point behind the HTTP API (payload format 2.0, JWT authorizer).
import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { type CharacterRepo, type CharacterSummary, type StoredCharacter, handle } from './characters';
import { dynamoGamesRepo, websocketBroadcaster } from './games-dynamo';
import { type SheetSource, handleRooms } from './rooms';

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

export async function handler(event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    const req = {
      method: event.requestContext.http.method,
      path: event.rawPath,
      userId: event.requestContext.authorizer?.jwt?.claims?.sub as string | undefined,
      body: event.body && event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body,
      query: event.queryStringParameters,
    };
    const res = req.path.startsWith('/rooms')
      ? await handleRooms(req, { repo: dynamoGamesRepo, sheets, broadcast: websocketBroadcaster })
      : await handle(req, dynamoRepo);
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
