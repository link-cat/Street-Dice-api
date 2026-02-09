import { Difficulty, GameStatus, PlayerType, Prisma, PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { createInitialState } from '../src/game/initialState';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const gameCount = await prisma.game.count();
  if (gameCount > 0) {
    console.log('Seed skipped: database already contains games.');
    return;
  }

  const gameId = uuidv4();
  const humanPlayerId = uuidv4();
  const aiPlayerId = uuidv4();
  const difficulty: Difficulty = Difficulty.EASY;

  const state = createInitialState({
    gameId,
    humanPlayerId,
    aiPlayerId,
    difficulty
  });

  await prisma.$transaction(async (transaction) => {
    await transaction.game.create({
      data: {
        id: gameId,
        status: GameStatus.ACTIVE,
        difficulty,
        currentTurn: state.turn,
        currentState: state as unknown as Prisma.InputJsonValue
      }
    });

    await transaction.player.createMany({
      data: [
        {
          id: humanPlayerId,
          gameId,
          name: 'SeedPlayer',
          type: PlayerType.HUMAN,
          seat: 0
        },
        {
          id: aiPlayerId,
          gameId,
          name: 'SeedCPU',
          type: PlayerType.AI,
          seat: 1
        }
      ]
    });

    await transaction.eventLog.create({
      data: {
        id: uuidv4(),
        gameId,
        actorPlayerId: null,
        turn: 0,
        actionType: 'SEED_GAME_CREATED',
        payload: {
          note: 'Seeded solo game'
        } as Prisma.InputJsonValue
      }
    });
  });

  console.log(`Seed completed: game ${gameId}`);
}

void main()
  .catch((error) => {
    console.error('Seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
