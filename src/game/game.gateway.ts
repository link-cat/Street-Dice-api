import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer
} from '@nestjs/websockets';
import { Logger, NotFoundException } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { ZodError } from 'zod';
import { AiService } from '../ai/ai.service';
import { GameAction, gameActionEnvelopeSchema, gameJoinSchema, soloCreateSchema } from './actions';
import { GameRuleError } from './reducer';
import { GameService } from './game.service';

interface SocketContext {
  gameId: string;
  playerId: string | null;
}

@WebSocketGateway({
  namespace: '/game',
  cors: {
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    credentials: true
  }
})
export class GameGateway implements OnGatewayDisconnect {
  private readonly logger = new Logger(GameGateway.name);
  private readonly actionCooldownMs = 150;
  private readonly socketContexts = new Map<string, SocketContext>();
  private readonly lastActionAt = new Map<string, number>();
  private readonly aiTimers = new Map<string, NodeJS.Timeout>();

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly gameService: GameService,
    private readonly aiService: AiService
  ) {}

  handleDisconnect(socket: Socket): void {
    this.socketContexts.delete(socket.id);
    this.lastActionAt.delete(socket.id);
  }

  @SubscribeMessage('solo:create')
  async handleSoloCreate(
    @MessageBody() payload: unknown,
    @ConnectedSocket() socket: Socket
  ): Promise<void> {
    try {
      const parsed = soloCreateSchema.parse(payload ?? {});
      const created = await this.gameService.createSoloGame(parsed.difficulty);

      this.socketContexts.set(socket.id, {
        gameId: created.gameId,
        playerId: created.humanPlayerId
      });

      await socket.join(created.gameId);
      this.server.to(created.gameId).emit('game:state', { state: created.state });
    } catch (error) {
      this.emitSocketError(socket, error);
    }
  }

  @SubscribeMessage('game:join')
  async handleGameJoin(
    @MessageBody() payload: unknown,
    @ConnectedSocket() socket: Socket
  ): Promise<void> {
    try {
      const parsed = gameJoinSchema.parse(payload);
      const state = await this.gameService.getCurrentState(parsed.gameId);
      if (!state) {
        throw new NotFoundException('Game not found');
      }

      await socket.join(parsed.gameId);

      const humanPlayerId = await this.gameService.findHumanPlayerId(parsed.gameId);
      this.socketContexts.set(socket.id, {
        gameId: parsed.gameId,
        playerId: humanPlayerId
      });

      socket.emit('game:state', { state });
      void this.scheduleAiTurn(parsed.gameId);
    } catch (error) {
      this.emitSocketError(socket, error);
    }
  }

  @SubscribeMessage('game:action')
  async handleGameAction(
    @MessageBody() payload: unknown,
    @ConnectedSocket() socket: Socket
  ): Promise<void> {
    try {
      if (!this.allowSocketAction(socket)) {
        this.emitSocketError(socket, {
          code: 'RATE_LIMITED',
          message: 'Too many actions; please slow down'
        });
        return;
      }

      const parsed = gameActionEnvelopeSchema.parse(payload);
      const context = this.socketContexts.get(socket.id);

      if (!context || context.gameId !== parsed.gameId || !context.playerId) {
        this.emitSocketError(socket, {
          code: 'PLAYER_CONTEXT_MISSING',
          message: 'Join the game first before sending actions'
        });
        return;
      }

      const state = await this.gameService.getCurrentState(parsed.gameId);
      if (!state) {
        throw new NotFoundException('Game not found');
      }

      if (state.activePlayerId !== context.playerId) {
        this.emitSocketError(socket, {
          code: 'NOT_YOUR_TURN',
          message: 'Action rejected: not your turn'
        });
        return;
      }

      await socket.join(parsed.gameId);
      const nextState = await this.gameService.dispatchAction(parsed.gameId, parsed.action);

      this.server.to(parsed.gameId).emit('game:state', { state: nextState });
      void this.scheduleAiTurn(parsed.gameId);
    } catch (error) {
      this.emitSocketError(socket, error);
    }
  }

  private allowSocketAction(socket: Socket): boolean {
    const now = Date.now();
    const previous = this.lastActionAt.get(socket.id) ?? 0;

    if (now - previous < this.actionCooldownMs) {
      return false;
    }

    this.lastActionAt.set(socket.id, now);
    return true;
  }

  private async scheduleAiTurn(gameId: string): Promise<void> {
    if (this.aiTimers.has(gameId)) {
      return;
    }

    const state = await this.gameService.getCurrentState(gameId);
    if (!state || state.status !== 'ACTIVE') {
      return;
    }

    const activePlayer = state.players.find((player) => player.id === state.activePlayerId);
    if (!activePlayer || activePlayer.kind !== 'AI') {
      return;
    }

    const delay = randomDelay(300, 800);
    const timer = setTimeout(() => {
      this.aiTimers.delete(gameId);
      void this.processAiTurn(gameId);
    }, delay);

    this.aiTimers.set(gameId, timer);
  }

  private async processAiTurn(gameId: string): Promise<void> {
    const state = await this.gameService.getCurrentState(gameId);
    if (!state || state.status !== 'ACTIVE') {
      return;
    }

    const activePlayer = state.players.find((player) => player.id === state.activePlayerId);
    if (!activePlayer || activePlayer.kind !== 'AI') {
      return;
    }

    const action = this.aiService.decideAction(state) ?? ({ type: 'END_TURN' } as GameAction);

    try {
      const nextState = await this.gameService.dispatchAction(gameId, action);
      this.server.to(gameId).emit('game:state', { state: nextState });
      await this.scheduleAiTurn(gameId);
    } catch (error) {
      this.logger.warn(`AI action failed for game ${gameId}: ${toMessage(error)}`);
      const fallbackState = await this.forceAiEndTurn(gameId);
      if (fallbackState) {
        this.server.to(gameId).emit('game:state', { state: fallbackState });
        await this.scheduleAiTurn(gameId);
      }
    }
  }

  private async forceAiEndTurn(gameId: string) {
    try {
      return await this.gameService.dispatchAction(gameId, { type: 'END_TURN' });
    } catch {
      return null;
    }
  }

  private emitSocketError(socket: Socket, error: unknown): void {
    const normalized = normalizeError(error);
    socket.emit('game:error', normalized);
  }
}

function normalizeError(error: unknown): { code: string; message: string } {
  if (error instanceof GameRuleError) {
    return {
      code: error.code,
      message: error.message
    };
  }

  if (error instanceof ZodError) {
    return {
      code: 'INVALID_PAYLOAD',
      message: error.issues.map((issue) => issue.message).join('; ')
    };
  }

  if (error instanceof NotFoundException) {
    return {
      code: 'GAME_NOT_FOUND',
      message: 'Game not found'
    };
  }

  if (isErrorShape(error)) {
    return error;
  }

  return {
    code: 'INTERNAL_ERROR',
    message: 'Unexpected server error'
  };
}

function isErrorShape(error: unknown): error is { code: string; message: string } {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const record = error as Record<string, unknown>;
  return typeof record.code === 'string' && typeof record.message === 'string';
}

function randomDelay(minMs: number, maxMs: number): number {
  return minMs + Math.floor(Math.random() * (maxMs - minMs + 1));
}

function toMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
