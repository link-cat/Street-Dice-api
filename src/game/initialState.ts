import { seedFromString } from './rng';
import { BOARD_TILES, buildInitialProperties } from './rules';
import { DifficultyLevel, GameState, PlayerState } from './types';

export interface InitialStateParams {
  gameId: string;
  humanPlayerId: string;
  aiPlayerId: string;
  difficulty: DifficultyLevel;
}

export function createInitialState(params: InitialStateParams): GameState {
  const startingCash = startingCashByDifficulty(params.difficulty);

  const players: PlayerState[] = [
    {
      id: params.humanPlayerId,
      name: 'Player',
      kind: 'HUMAN',
      position: 0,
      cash: startingCash,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      hasRolled: false,
      cards: []
    },
    {
      id: params.aiPlayerId,
      name: 'CPU',
      kind: 'AI',
      position: 0,
      cash: startingCash,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      hasRolled: false,
      cards: []
    }
  ];

  return {
    id: params.gameId,
    difficulty: params.difficulty,
    status: 'ACTIVE',
    turn: 0,
    activePlayerId: params.humanPlayerId,
    players,
    tiles: BOARD_TILES,
    properties: buildInitialProperties(BOARD_TILES),
    pendingDecision: null,
    winnerId: null,
    lastDice: null,
    rngSeed: seedFromString(params.gameId),
    version: 0
  };
}

function startingCashByDifficulty(difficulty: DifficultyLevel): number {
  if (difficulty === 'EASY') {
    return 1700;
  }

  if (difficulty === 'NORMAL') {
    return 1500;
  }

  return 1300;
}
