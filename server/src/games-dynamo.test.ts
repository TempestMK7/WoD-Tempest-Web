// @vitest-environment node
import { GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { doc, dynamoGamesRepo } from './games-dynamo';

const room = { roomId: 'room-0001', name: 'Chicago by Night', hostId: 'host', hostName: 'ST', createdAt: 1 };
const member = { gsi1pk: 'USER#p1', roomId: 'room-0001', roomName: 'Chicago by Night', role: 'player', joinedAt: 2 };

/** Answers reads with stored items, the way DynamoDB holds them. */
function stored(members: Record<string, unknown>[]) {
  return vi.spyOn(doc, 'send').mockImplementation((async (command: unknown) => {
    if (command instanceof GetCommand) return { Item: { pk: 'ROOM#room-0001', sk: 'META', ...room } };
    if (command instanceof QueryCommand) return { Items: members };
    throw new Error('Unexpected command');
  }) as never);
}

afterEach(() => vi.restoreAllMocks());

describe('rooms in DynamoDB', () => {
  it("keeps the host's name on the room", async () => {
    stored([]);
    expect(await dynamoGamesRepo.getRoom('room-0001')).toEqual(room);
  });

  it("finds the host's name for members saved without it, and only then", async () => {
    const send = stored([member]);
    expect((await dynamoGamesRepo.myRooms('p1'))[0].hostName).toBe('ST');
    send.mockRestore();
    const again = stored([{ ...member, hostName: 'Saved name' }]);
    expect((await dynamoGamesRepo.myRooms('p1'))[0].hostName).toBe('Saved name');
    expect(again).toHaveBeenCalledTimes(1);
  });
});
