import { Injectable, NotFoundException } from '@nestjs/common';
import { Difficulty, GameStatus, PlayerType, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service';
import { GameAction } from './actions';
import { createInitialState } from './initialState';
import { applyAction } from './reducer';
import { DifficultyLevel, GameState } from './types';

export interface CreatedSoloGame {
  gameId: string;
  humanPlayerId: string;
  aiPlayerId: string;
  state: GameState;
}

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}

  async createSoloGame(difficulty: DifficultyLevel): Promise<CreatedSoloGame> {
    const gameId = uuidv4();
    const humanPlayerId = uuidv4();
    const aiPlayerId = uuidv4();

    const initialState = createInitialState({
      gameId,
      humanPlayerId,
      aiPlayerId,
      difficulty
    });

    await this.prisma.$transaction(async (transaction) => {
      await transaction.game.create({
        data: {
          id: gameId,
          status: GameStatus.ACTIVE,
          difficulty: difficulty as Difficulty,
          currentTurn: initialState.turn,
          currentState: initialState as unknown as Prisma.InputJsonValue
        }
      });

      await transaction.player.createMany({
        data: [
          {
            id: humanPlayerId,
            gameId,
            name: 'Player',
            type: PlayerType.HUMAN,
            seat: 0
          },
          {
            id: aiPlayerId,
            gameId,
            name: 'CPU',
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
          actionType: 'GAME_CREATED',
          payload: { difficulty } as Prisma.InputJsonValue
        }
      });
    });

    return {
      gameId,
      humanPlayerId,
      aiPlayerId,
      state: initialState
    };
  }

  async dispatchAction(gameId: string, action: GameAction): Promise<GameState> {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId }
    });

    if (!game) {
      throw new NotFoundException('Game not found');
    }

    const currentState = this.ensureGameState(game.currentState);
    const actorPlayerId = currentState.activePlayerId;
    const nextState = applyAction(currentState, action);

    await this.prisma.$transaction(async (transaction) => {
      await transaction.game.update({
        where: { id: gameId },
        data: {
          currentTurn: nextState.turn,
          status: toPrismaStatus(nextState.status),
          currentState: nextState as unknown as Prisma.InputJsonValue
        }
      });

      await transaction.eventLog.create({
        data: {
          id: uuidv4(),
          gameId,
          actorPlayerId,
          turn: nextState.turn,
          actionType: action.type,
          payload: action as unknown as Prisma.InputJsonValue
        }
      });

      if (nextState.version > 0 && nextState.version % 5 === 0) {
        await transaction.snapshot.create({
          data: {
            id: uuidv4(),
            gameId,
            version: nextState.version,
            state: nextState as unknown as Prisma.InputJsonValue
          }
        });
      }
    });

    return nextState;
  }

  async getCurrentState(gameId: string): Promise<GameState | null> {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId }
    });

    if (!game) {
      return null;
    }

    return this.ensureGameState(game.currentState);
  }

  async findHumanPlayerId(gameId: string): Promise<string | null> {
    const player = await this.prisma.player.findFirst({
      where: {
        gameId,
        type: PlayerType.HUMAN
      },
      orderBy: {
        seat: 'asc'
      }
    });

    return player?.id ?? null;
  }

  async getGameDebug(gameId: string) {
    return this.prisma.game.findUnique({
      where: { id: gameId },
      include: {
        players: {
          orderBy: {
            seat: 'asc'
          }
        },
        events: {
          orderBy: {
            createdAt: 'desc'
          },
          take: 50
        },
        snapshots: {
          orderBy: {
            version: 'desc'
          },
          take: 10
        }
      }
    });
  }

  private ensureGameState(value: Prisma.JsonValue): GameState {
    if (!isJsonObject(value) || typeof value.id !== 'string') {
      throw new Error('Stored game state is invalid');
    }

    return value as unknown as GameState;
  }
}

function isJsonObject(value: Prisma.JsonValue): value is Prisma.JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toPrismaStatus(status: GameState['status']): GameStatus {
  if (status === 'ACTIVE') {
    return GameStatus.ACTIVE;
  }
  return GameStatus.FINISHED;
}
