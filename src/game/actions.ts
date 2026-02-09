import { z } from 'zod';
import { DifficultyLevel } from './types';

export type RollAction = {
  type: 'ROLL';
};

export type BuyAction = {
  type: 'BUY';
  propertyId: string;
};

export type UpgradeAction = {
  type: 'UPGRADE';
  propertyId: string;
};

export type EndTurnAction = {
  type: 'END_TURN';
};

export type UseCardAction = {
  type: 'USE_CARD';
  cardId?: string;
};

export type PayBailAction = {
  type: 'PAY_BAIL';
};

export type GameAction =
  | RollAction
  | BuyAction
  | UpgradeAction
  | EndTurnAction
  | UseCardAction
  | PayBailAction;

export const difficultySchema = z.enum(['EASY', 'NORMAL', 'HARD']);

export const soloCreateSchema = z
  .object({
    difficulty: difficultySchema.optional()
  })
  .transform((value): { difficulty: DifficultyLevel } => ({
    difficulty: value.difficulty ?? 'EASY'
  }));

export const gameActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ROLL') }),
  z.object({ type: z.literal('BUY'), propertyId: z.string().min(1) }),
  z.object({ type: z.literal('UPGRADE'), propertyId: z.string().min(1) }),
  z.object({ type: z.literal('END_TURN') }),
  z.object({ type: z.literal('USE_CARD'), cardId: z.string().min(1).optional() }),
  z.object({ type: z.literal('PAY_BAIL') })
]);

export const gameActionEnvelopeSchema = z.object({
  gameId: z.string().uuid(),
  action: gameActionSchema
});

export const gameJoinSchema = z.object({
  gameId: z.string().uuid()
});

export type GameActionEnvelope = z.infer<typeof gameActionEnvelopeSchema>;
