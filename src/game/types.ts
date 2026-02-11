export type DifficultyLevel = 'EASY' | 'NORMAL' | 'HARD';

export type GameLifecycleStatus = 'ACTIVE' | 'FINISHED';

export type PlayerKind = 'HUMAN' | 'AI';

export type TileType =
  | 'START'
  | 'PROPERTY'
  | 'TAX'
  | 'CARD'
  | 'STREET_CARD'
  | 'TRANSPORT'
  | 'TONTINE'
  | 'POLICE'
  | 'JAIL'
  | 'GO_TO_JAIL'
  | 'FREE_PARKING';

export type CardEffect = 'GAIN_CASH' | 'PAY_CASH' | 'MOVE_TO_START' | 'GET_OUT_OF_JAIL';

export interface CardDef {
  id: string;
  label: string;
  effect: CardEffect;
  amount?: number;
}

export interface PropertyDef {
  id: string;
  name: string;
  price: number;
  baseRent: number;
  upgradeCost: number;
  maxLevel: number;
}

export interface TileDef {
  id: string;
  index: number;
  name: string;
  type: TileType;
  property?: PropertyDef;
  taxAmount?: number;
}

export interface PropertyState {
  propertyId: string;
  ownerId: string | null;
  level: number;
}

export interface PlayerState {
  id: string;
  name: string;
  kind: PlayerKind;
  position: number;
  cash: number;
  inJail: boolean;
  jailTurns: number;
  bankrupt: boolean;
  hasRolled: boolean;
  cards: CardDef[];
}

export interface PendingBuyDecision {
  type: 'BUY_OFFER';
  playerId: string;
  propertyId: string;
  price: number;
}

export type PendingDecision = PendingBuyDecision;

export interface GameState {
  id: string;
  difficulty: DifficultyLevel;
  status: GameLifecycleStatus;
  turn: number;
  activePlayerId: string;
  players: PlayerState[];
  tiles: TileDef[];
  properties: Record<string, PropertyState>;
  pendingDecision: PendingDecision | null;
  winnerId: string | null;
  lastDice: [number, number] | null;
  rngSeed: number;
  version: number;
}
