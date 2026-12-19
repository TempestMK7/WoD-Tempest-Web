// @vitest-environment node
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dynamoGamesRepo, websocketBroadcaster } from './games-dynamo';
import { handler } from './handler';

const save = () =>
  handler({
    rawPath: '/characters/char-0001',
    body: JSON.stringify({ version: 1, data: { Name: 'Lucien', CharacterType: 1 } }),
    requestContext: { http: { method: 'PUT' }, authorizer: { jwt: { claims: { sub: 'p1' } } } },
  } as never);

function setup() {
  vi.spyOn(DynamoDBDocumentClient.prototype, 'send').mockImplementation((async (c: unknown) => {
    if (c instanceof GetCommand || c instanceof PutCommand) return {};
    throw new Error('Unexpected command');
  }) as never);
  vi.spyOn(dynamoGamesRepo, 'myRooms').mockResolvedValue([{ roomId: 'room-0001', name: 'Chicago', role: 'player', hostName: 'ST', joinedAt: 1 }]);
  vi.spyOn(dynamoGamesRepo, 'getMember').mockResolvedValue({
    roomId: 'room-0001', userId: 'p1', displayName: 'Pat', role: 'player', characterId: 'char-0001', characterName: 'Lucien', joinedAt: 1,
  });
  return vi.spyOn(websocketBroadcaster, 'send').mockResolvedValue();
}

afterEach(() => vi.restoreAllMocks());

describe('saving a character', () => {
  it('tells the room it is played in', async () => {
    const send = setup();
    expect((await save()).statusCode).toBe(200);
    expect(send).toHaveBeenCalledWith('room-0001', { type: 'sheet', userId: 'p1' });
  });

  it('still succeeds when the room cannot be told', async () => {
    setup().mockRejectedValue(new Error('no connection'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await save()).statusCode).toBe(200);
  });
});
