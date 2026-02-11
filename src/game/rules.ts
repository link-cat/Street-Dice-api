import { randomInt } from './rng';
import { CardDef, GameState, PlayerState, PropertyDef, PropertyState, TileDef } from './types';

export const START_BONUS = 120;
export const BAIL_COST = 140;
export const TONTINE_REWARD = 150;

export const CARD_DECK: CardDef[] = [
  {
    id: 'card_gain_140',
    label: 'Marche plein: +140',
    effect: 'GAIN_CASH',
    amount: 140
  },
  {
    id: 'card_pay_120',
    label: 'Coupure ENEO: -120',
    effect: 'PAY_CASH',
    amount: 120
  },
  {
    id: 'card_go_start',
    label: 'Retour a la case depart',
    effect: 'MOVE_TO_START'
  },
  {
    id: 'card_jail_free',
    label: 'Sortie de prison',
    effect: 'GET_OUT_OF_JAIL'
  }
];

const PROPERTY_DEFINITIONS: PropertyDef[] = [
  {
    id: 'new-bell',
    name: 'New-Bell (Dla)',
    price: 180,
    baseRent: 18,
    upgradeCost: 120,
    maxLevel: 3
  },
  {
    id: 'mokolo',
    name: 'Mokolo (Yde)',
    price: 200,
    baseRent: 20,
    upgradeCost: 120,
    maxLevel: 3
  },
  {
    id: 'deido',
    name: 'Deido (Dla)',
    price: 220,
    baseRent: 22,
    upgradeCost: 120,
    maxLevel: 3
  },
  {
    id: 'bonaberi',
    name: 'Bonaberi (Dla)',
    price: 260,
    baseRent: 26,
    upgradeCost: 120,
    maxLevel: 3
  },
  {
    id: 'biyem-assi',
    name: 'Biyem-Assi (Yde)',
    price: 280,
    baseRent: 28,
    upgradeCost: 120,
    maxLevel: 3
  },
  {
    id: 'makepe',
    name: 'Makepe (Dla)',
    price: 300,
    baseRent: 30,
    upgradeCost: 120,
    maxLevel: 3
  },
  {
    id: 'bali',
    name: 'Bali (Dla)',
    price: 360,
    baseRent: 36,
    upgradeCost: 160,
    maxLevel: 3
  },
  {
    id: 'mvog-ada',
    name: 'Mvog-Ada (Yde)',
    price: 380,
    baseRent: 38,
    upgradeCost: 160,
    maxLevel: 3
  },
  {
    id: 'akwa',
    name: 'Akwa (Dla)',
    price: 420,
    baseRent: 42,
    upgradeCost: 160,
    maxLevel: 3
  },
  {
    id: 'bonamoussadi',
    name: 'Bonamoussadi (Dla)',
    price: 480,
    baseRent: 48,
    upgradeCost: 160,
    maxLevel: 3
  },
  {
    id: 'essos',
    name: 'Essos (Yde)',
    price: 520,
    baseRent: 52,
    upgradeCost: 160,
    maxLevel: 3
  },
  {
    id: 'tsinga',
    name: 'Tsinga (Yde)',
    price: 560,
    baseRent: 56,
    upgradeCost: 160,
    maxLevel: 3
  },
  {
    id: 'bastos',
    name: 'Bastos (Yde)',
    price: 700,
    baseRent: 70,
    upgradeCost: 300,
    maxLevel: 3
  },
  {
    id: 'bonapriso',
    name: 'Bonapriso (Dla)',
    price: 760,
    baseRent: 76,
    upgradeCost: 300,
    maxLevel: 3
  }
];

export const BOARD_TILES: TileDef[] = [
  { id: 'start', index: 0, name: 'Depart', type: 'START' },
  { id: 'new-bell', index: 1, name: 'New-Bell (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[0] },
  { id: 'street-1', index: 2, name: 'Street', type: 'STREET_CARD' },
  { id: 'mokolo', index: 3, name: 'Mokolo (Yde)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[1] },
  { id: 'transport-1', index: 4, name: 'Carrefour / Embouteillage', type: 'TRANSPORT' },
  { id: 'deido', index: 5, name: 'Deido (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[2] },
  { id: 'tax-1', index: 6, name: 'Charges (scolarite/loyer)', type: 'TAX', taxAmount: 120 },
  { id: 'bonaberi', index: 7, name: 'Bonaberi (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[3] },
  { id: 'street-2', index: 8, name: 'Street', type: 'STREET_CARD' },
  { id: 'biyem-assi', index: 9, name: 'Biyem-Assi (Yde)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[4] },
  { id: 'transport-2', index: 10, name: 'Moto-taxi', type: 'TRANSPORT' },
  { id: 'makepe', index: 11, name: 'Makepe (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[5] },
  { id: 'tontine-1', index: 12, name: 'Tontine', type: 'TONTINE' },
  { id: 'bali', index: 13, name: 'Bali (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[6] },
  { id: 'street-3', index: 14, name: 'Street', type: 'STREET_CARD' },
  { id: 'mvog-ada', index: 15, name: 'Mvog-Ada (Yde)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[7] },
  { id: 'transport-3', index: 16, name: 'Taxi', type: 'TRANSPORT' },
  { id: 'akwa', index: 17, name: 'Akwa (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[8] },
  { id: 'tax-2', index: 18, name: 'Impots/Amende', type: 'TAX', taxAmount: 180 },
  { id: 'bonamoussadi', index: 19, name: 'Bonamoussadi (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[9] },
  { id: 'street-4', index: 20, name: 'Street', type: 'STREET_CARD' },
  { id: 'essos', index: 21, name: 'Essos (Yde)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[10] },
  { id: 'transport-4', index: 22, name: 'Rond-point / controle', type: 'TRANSPORT' },
  { id: 'tsinga', index: 23, name: 'Tsinga (Yde)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[11] },
  { id: 'tontine-2', index: 24, name: 'Tontine', type: 'TONTINE' },
  { id: 'bastos', index: 25, name: 'Bastos (Yde)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[12] },
  { id: 'police', index: 26, name: 'Commissariat', type: 'POLICE' },
  { id: 'bonapriso', index: 27, name: 'Bonapriso (Dla)', type: 'PROPERTY', property: PROPERTY_DEFINITIONS[13] }
];

const JAIL_INDEX = BOARD_TILES.findIndex((tile) => tile.type === 'POLICE' || tile.type === 'JAIL');

export interface UpgradeCheckResult {
  allowed: boolean;
  cost?: number;
  code?: string;
  message?: string;
}

export function buildInitialProperties(tiles: TileDef[]): Record<string, PropertyState> {
  return tiles.reduce<Record<string, PropertyState>>((properties, tile) => {
    if (tile.property) {
      properties[tile.property.id] = {
        propertyId: tile.property.id,
        ownerId: null,
        level: 0
      };
    }
    return properties;
  }, {});
}

export function calculateRent(property: PropertyDef, level: number): number {
  const multiplier = [1, 1.5, 2, 2.7][Math.max(0, Math.min(level, 3))] ?? 1;
  return Math.round(property.baseRent * multiplier);
}

export function resolveTile(state: GameState, playerId: string): void {
  const player = getPlayerOrThrow(state, playerId);
  const tile = state.tiles[player.position];

  if (!tile) {
    return;
  }

  if (tile.type === 'PROPERTY' && tile.property) {
    const propertyState = state.properties[tile.property.id];

    if (!propertyState) {
      return;
    }

    if (!propertyState.ownerId) {
      state.pendingDecision = {
        type: 'BUY_OFFER',
        playerId,
        propertyId: tile.property.id,
        price: tile.property.price
      };
      return;
    }

    if (propertyState.ownerId !== playerId) {
      const rent = calculateRent(tile.property, propertyState.level);
      player.cash -= rent;

      const owner = state.players.find((candidate) => candidate.id === propertyState.ownerId);
      if (owner && !owner.bankrupt) {
        owner.cash += rent;
      }

      applyBankruptcyIfNeeded(state, player);
    }

    return;
  }

  if (tile.type === 'TAX') {
    player.cash -= tile.taxAmount ?? 0;
    applyBankruptcyIfNeeded(state, player);
    return;
  }

  if (tile.type === 'CARD' || tile.type === 'STREET_CARD') {
    drawAndApplyCard(state, player);
    return;
  }

  if (tile.type === 'TONTINE') {
    player.cash += TONTINE_REWARD;
    return;
  }

  if (tile.type === 'POLICE') {
    player.inJail = true;
    player.jailTurns = 1;
    state.pendingDecision = null;
    return;
  }

  if (tile.type === 'GO_TO_JAIL' && JAIL_INDEX >= 0) {
    player.position = JAIL_INDEX;
    player.inJail = true;
    player.jailTurns = 2;
    state.pendingDecision = null;
    return;
  }
}

export function canUpgradeProperty(
  state: GameState,
  playerId: string,
  propertyId: string
): UpgradeCheckResult {
  const player = state.players.find((candidate) => candidate.id === playerId);
  if (!player) {
    return {
      allowed: false,
      code: 'PLAYER_NOT_FOUND',
      message: 'Player not found'
    };
  }

  const property = state.properties[propertyId];
  if (!property) {
    return {
      allowed: false,
      code: 'PROPERTY_NOT_FOUND',
      message: 'Unknown property'
    };
  }

  if (property.ownerId !== playerId) {
    return {
      allowed: false,
      code: 'NOT_OWNER',
      message: 'Player does not own this property'
    };
  }

  const definition = findPropertyDefinition(state, propertyId);
  if (!definition) {
    return {
      allowed: false,
      code: 'PROPERTY_DEF_MISSING',
      message: 'Missing property definition'
    };
  }

  if (property.level >= definition.maxLevel) {
    return {
      allowed: false,
      code: 'MAX_LEVEL',
      message: 'Property already maxed'
    };
  }

  const cost = definition.upgradeCost;
  if (player.cash < cost) {
    return {
      allowed: false,
      code: 'INSUFFICIENT_CASH',
      message: 'Not enough cash for upgrade',
      cost
    };
  }

  return {
    allowed: true,
    cost
  };
}

export function upgradeProperty(state: GameState, playerId: string, propertyId: string): void {
  const result = canUpgradeProperty(state, playerId, propertyId);
  if (!result.allowed || result.cost === undefined) {
    return;
  }

  const property = state.properties[propertyId];
  const player = getPlayerOrThrow(state, playerId);

  property.level += 1;
  player.cash -= result.cost;
}

export function refreshGameStatus(state: GameState): void {
  const activePlayers = state.players.filter((player) => !player.bankrupt);

  if (activePlayers.length <= 1) {
    state.status = 'FINISHED';
    state.winnerId = activePlayers.length === 1 ? activePlayers[0].id : null;
    state.pendingDecision = null;
  }
}

function drawAndApplyCard(state: GameState, player: PlayerState): void {
  const drawn = randomInt(state.rngSeed, 0, CARD_DECK.length);
  state.rngSeed = drawn.seed;
  const card = CARD_DECK[drawn.value];

  if (card.effect === 'GAIN_CASH') {
    player.cash += card.amount ?? 0;
    return;
  }

  if (card.effect === 'PAY_CASH') {
    player.cash -= card.amount ?? 0;
    applyBankruptcyIfNeeded(state, player);
    return;
  }

  if (card.effect === 'MOVE_TO_START') {
    if (player.position !== 0) {
      player.cash += START_BONUS;
    }
    player.position = 0;
    return;
  }

  if (card.effect === 'GET_OUT_OF_JAIL') {
    player.cards.push(card);
  }
}

function applyBankruptcyIfNeeded(state: GameState, player: PlayerState): void {
  if (player.cash >= 0) {
    return;
  }

  player.bankrupt = true;
  player.cash = 0;
  player.inJail = false;
  player.jailTurns = 0;
  player.cards = [];

  for (const propertyState of Object.values(state.properties)) {
    if (propertyState.ownerId === player.id) {
      propertyState.ownerId = null;
      propertyState.level = 0;
    }
  }

  if (state.pendingDecision?.playerId === player.id) {
    state.pendingDecision = null;
  }

  refreshGameStatus(state);
}

function findPropertyDefinition(state: GameState, propertyId: string): PropertyDef | undefined {
  for (const tile of state.tiles) {
    if (tile.property?.id === propertyId) {
      return tile.property;
    }
  }
  return undefined;
}

function getPlayerOrThrow(state: GameState, playerId: string): PlayerState {
  const player = state.players.find((candidate) => candidate.id === playerId);
  if (!player) {
    throw new Error(`Player not found: ${playerId}`);
  }
  return player;
}
