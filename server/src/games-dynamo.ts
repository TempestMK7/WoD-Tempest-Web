// DynamoDB storage for rooms, plus delivery of room events over the WebSocket API.
//
// Games table (pk, sk; GSI byUser on gsi1pk/gsi1sk; TTL attribute expiresAt):
//   ROOM#<id>  META            the room
//   ROOM#<id>  MEMBER#<user>   a member   (gsi1pk USER#<user>, gsi1sk ROOM#<id>)
//   ROOM#<id>  MSG#<msgId>     a message
//   ROOM#<id>  CONN#<connId>   an open WebSocket of a member
//   CONN#<id>  META            which room/user a WebSocket belongs to (for $disconnect)
import { ApiGatewayManagementApiClient, GoneException, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi';
import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { BatchWriteCommand, DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { Broadcaster, GamesRepo, Member, Message, MyRoom, Room, RoomEvent } from './rooms';

const TABLE = process.env.GAMES_TABLE ?? '';
export const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });

/** WebSockets close after at most 2 hours; their records expire a little later. */
const CONNECTION_TTL_S = 3 * 3600;

const roomPk = (id: string) => `ROOM#${id}`;

function strip<T>(item: Record<string, unknown> | undefined): T | null {
  if (!item) return null;
  const { pk: _p, sk: _s, gsi1pk: _g1, gsi1sk: _g2, roomName: _rn, hostName: _hn, expiresAt: _e, ...rest } = item;
  return rest as T;
}

async function queryAll(params: ConstructorParameters<typeof QueryCommand>[0]): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    const r = await doc.send(new QueryCommand({ ...params, ExclusiveStartKey: start }));
    out.push(...((r.Items ?? []) as Record<string, unknown>[]));
    start = r.LastEvaluatedKey;
  } while (start);
  return out;
}

async function deleteKeys(keys: { pk: string; sk: string }[]): Promise<void> {
  for (let i = 0; i < keys.length; i += 25) {
    let requests = keys.slice(i, i + 25).map((Key) => ({ DeleteRequest: { Key } }));
    for (let attempt = 0; requests.length && attempt < 5; attempt++) {
      const r = await doc.send(new BatchWriteCommand({ RequestItems: { [TABLE]: requests } }));
      requests = (r.UnprocessedItems?.[TABLE] ?? []) as typeof requests;
      if (requests.length) await new Promise((res) => setTimeout(res, 100 * 2 ** attempt));
    }
  }
}

export async function putConnection(roomId: string, userId: string, connectionId: string): Promise<void> {
  const expiresAt = Math.floor(Date.now() / 1000) + CONNECTION_TTL_S;
  await doc.send(new PutCommand({ TableName: TABLE, Item: { pk: roomPk(roomId), sk: `CONN#${connectionId}`, userId, connectionId, expiresAt } }));
  await doc.send(new PutCommand({ TableName: TABLE, Item: { pk: `CONN#${connectionId}`, sk: 'META', roomId, userId, expiresAt } }));
}

export async function deleteConnection(connectionId: string, roomId?: string): Promise<void> {
  let room = roomId;
  if (!room) {
    const r = await doc.send(new GetCommand({ TableName: TABLE, Key: { pk: `CONN#${connectionId}`, sk: 'META' } }));
    room = r.Item?.roomId as string | undefined;
  }
  const keys = [{ pk: `CONN#${connectionId}`, sk: 'META' }];
  if (room) keys.push({ pk: roomPk(room), sk: `CONN#${connectionId}` });
  await deleteKeys(keys);
}

async function connectionsOf(roomId: string): Promise<{ connectionId: string; userId: string }[]> {
  const items = await queryAll({
    TableName: TABLE,
    KeyConditionExpression: 'pk = :p AND begins_with(sk, :c)',
    ExpressionAttributeValues: { ':p': roomPk(roomId), ':c': 'CONN#' },
  });
  return items.map((i) => ({ connectionId: i.connectionId as string, userId: i.userId as string }));
}

export const dynamoGamesRepo: GamesRepo = {
  async getRoom(roomId) {
    const r = await doc.send(new GetCommand({ TableName: TABLE, Key: { pk: roomPk(roomId), sk: 'META' } }));
    const room = strip<Room>(r.Item);
    // strip drops hostName, which on member items is only a copy for myRooms; on the room it is the real one.
    return room && { ...room, hostName: r.Item?.hostName as string };
  },
  async putRoom(room) {
    await doc.send(new PutCommand({ TableName: TABLE, Item: { pk: roomPk(room.roomId), sk: 'META', ...room } }));
  },
  async setRoomExperience(roomId, experience) {
    try {
      await doc.send(
        new UpdateCommand({
          TableName: TABLE,
          Key: { pk: roomPk(roomId), sk: 'META' },
          UpdateExpression: 'SET experience = :x',
          ConditionExpression: 'attribute_exists(pk)',
          ExpressionAttributeValues: { ':x': experience },
        }),
      );
      return true;
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return false;
      throw e;
    }
  },
  async deleteRoom(roomId) {
    const items = await queryAll({
      TableName: TABLE,
      KeyConditionExpression: 'pk = :p',
      ExpressionAttributeValues: { ':p': roomPk(roomId) },
      ProjectionExpression: 'pk, sk, connectionId',
    });
    const keys = items.map((i) => ({ pk: i.pk as string, sk: i.sk as string }));
    for (const i of items) if (i.connectionId) keys.push({ pk: `CONN#${i.connectionId}`, sk: 'META' });
    await deleteKeys(keys);
  },
  async countHosted(userId) {
    return (await this.myRooms(userId)).filter((r) => r.role === 'host').length;
  },
  async myRooms(userId) {
    const items = await queryAll({
      TableName: TABLE,
      IndexName: 'byUser',
      KeyConditionExpression: 'gsi1pk = :u',
      ExpressionAttributeValues: { ':u': `USER#${userId}` },
    });
    return Promise.all(
      items.map(
        async (i): Promise<MyRoom> => ({
          roomId: i.roomId as string,
          name: i.roomName as string,
          role: i.role as MyRoom['role'],
          // Members who joined before getRoom returned the host's name were saved without it.
          hostName: (i.hostName as string | undefined) ?? (await this.getRoom(i.roomId as string))?.hostName ?? '',
          joinedAt: i.joinedAt as number,
        }),
      ),
    );
  },
  async getMember(roomId, userId) {
    // Consistent: the host fetches a guest's sheet (kept here) right after hearing it was saved.
    const r = await doc.send(new GetCommand({ TableName: TABLE, Key: { pk: roomPk(roomId), sk: `MEMBER#${userId}` }, ConsistentRead: true }));
    return strip<Member>(r.Item);
  },
  async putMember(member, roomName, hostName) {
    await doc.send(
      new PutCommand({
        TableName: TABLE,
        Item: {
          pk: roomPk(member.roomId),
          sk: `MEMBER#${member.userId}`,
          gsi1pk: `USER#${member.userId}`,
          gsi1sk: roomPk(member.roomId),
          roomName,
          hostName,
          ...member,
        },
      }),
    );
  },
  async deleteMember(roomId, userId) {
    await doc.send(new DeleteCommand({ TableName: TABLE, Key: { pk: roomPk(roomId), sk: `MEMBER#${userId}` } }));
    // A removed player stops getting the room's messages at once.
    const conns = (await connectionsOf(roomId)).filter((c) => c.userId === userId);
    await deleteKeys(conns.flatMap((c) => [{ pk: roomPk(roomId), sk: `CONN#${c.connectionId}` }, { pk: `CONN#${c.connectionId}`, sk: 'META' }]));
  },
  async listMembers(roomId) {
    const items = await queryAll({
      TableName: TABLE,
      KeyConditionExpression: 'pk = :p AND begins_with(sk, :m)',
      ExpressionAttributeValues: { ':p': roomPk(roomId), ':m': 'MEMBER#' },
    });
    return items.map((i) => strip<Member>(i)!).sort((a, b) => a.joinedAt - b.joinedAt);
  },
  async putMessage(message) {
    await doc.send(new PutCommand({ TableName: TABLE, Item: { pk: roomPk(message.roomId), sk: `MSG#${message.messageId}`, ...message } }));
  },
  async getMessage(roomId, messageId) {
    const r = await doc.send(new GetCommand({ TableName: TABLE, Key: { pk: roomPk(roomId), sk: `MSG#${messageId}` } }));
    return strip<Message>(r.Item);
  },
  async listMessages(roomId, limit, before) {
    const r = await doc.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: before ? 'pk = :p AND sk BETWEEN :lo AND :hi' : 'pk = :p AND begins_with(sk, :m)',
        ExpressionAttributeValues: before ? { ':p': roomPk(roomId), ':lo': 'MSG#', ':hi': `MSG#${before}` } : { ':p': roomPk(roomId), ':m': 'MSG#' },
        ScanIndexForward: false,
        Limit: limit + (before ? 1 : 0),
      }),
    );
    return ((r.Items ?? []) as Record<string, unknown>[]).map((i) => strip<Message>(i)!).filter((m) => m.messageId !== before).slice(0, limit);
  },
  async markWillpowerUsed(roomId, messageId) {
    try {
      await doc.send(
        new UpdateCommand({
          TableName: TABLE,
          Key: { pk: roomPk(roomId), sk: `MSG#${messageId}` },
          UpdateExpression: 'SET willpowerUsed = :t',
          ConditionExpression: 'attribute_exists(pk) AND (attribute_not_exists(willpowerUsed) OR willpowerUsed = :f)',
          ExpressionAttributeValues: { ':t': true, ':f': false },
        }),
      );
      return true;
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return false;
      throw e;
    }
  },
};

let management: ApiGatewayManagementApiClient | null = null;

export const websocketBroadcaster: Broadcaster = {
  async send(roomId: string, event: RoomEvent) {
    const endpoint = process.env.WS_MANAGEMENT_URL;
    if (!endpoint) return;
    management ??= new ApiGatewayManagementApiClient({ endpoint });
    const data = new TextEncoder().encode(JSON.stringify(event));
    const conns = await connectionsOf(roomId);
    await Promise.all(
      conns.map(async (c) => {
        try {
          await management!.send(new PostToConnectionCommand({ ConnectionId: c.connectionId, Data: data }));
        } catch (e) {
          if (e instanceof GoneException) await deleteConnection(c.connectionId, roomId);
          else console.warn('post to connection failed', c.connectionId, e);
        }
      }),
    );
  },
};
