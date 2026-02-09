import { randomInt } from './rng';
import { CardDef, GameState, PlayerState, PropertyDef, PropertyState, TileDef } from './types';

export const START_BONUS = 200;
export const BAIL_COST = 50;

export const CARD_DECK: CardDef[] = [
  {
    id: 'card_gain_100',
    label: 'Prime de quartier: +100',
    effect: 'GAIN_CASH',
    amount: 100
  },
  {
    id: 'card_pay_60',
    label: 'Amende urbaine: -60',
    effect: 'PAY_CASH',
    amount: 60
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
    id: 'prop_old_town',
    name: 'Old Town',
    price: 120,
    baseRent: 20,
    upgradeCost: 80,
    maxLevel: 3
  },
  {
    id: 'prop_river_side',
    name: 'River Side',
    price: 160,
    baseRent: 28,
    upgradeCost: 90,
    maxLevel: 3
  },
  {
    id: 'prop_station_north',
    name: 'Station North',
    price: 200,
    baseRent: 34,
    upgradeCost: 110,
    maxLevel: 3
  },
  {
    id: 'prop_market_square',
    name: 'Market Square',
    price: 220,
    baseRent: 38,
    upgradeCost: 120,
    maxLevel: 3
  },
  {
    id: 'prop_city_hall',
    name: 'City Hall',
    price: 260,
    baseRent: 44,
    upgradeCost: 130,
    maxLevel: 3
  }
];

export const BOARD_TILES: TileDef[] = [
  { id: 'start', index: 0, name: 'Depart', type: 'START' },
  {
    id: 'tile_old_town',
    index: 1,
    name: 'Old Town',
    type: 'PROPERTY',
    property: PROPERTY_DEFINITIONS[0]
  },
  { id: 'tile_card_1', index: 2, name: 'Carte', type: 'CARD' },
  {
    id: 'tile_river_side',
    index: 3,
    name: 'River Side',
    type: 'PROPERTY',
    property: PROPERTY_DEFINITIONS[1]
  },
  { id: 'tile_tax_1', index: 4, name: 'Taxe', type: 'TAX', taxAmount: 75 },
  { id: 'tile_jail', index: 5, name: 'Prison', type: 'JAIL' },
  {
    id: 'tile_station_north',
    index: 6,
    name: 'Station North',
    type: 'PROPERTY',
    property: PROPERTY_DEFINITIONS[2]
  },
  { id: 'tile_card_2', index: 7, name: 'Carte', type: 'CARD' },
  {
    id: 'tile_market_square',
    index: 8,
    name: 'Market Square',
    type: 'PROPERTY',
    property: PROPERTY_DEFINITIONS[3]
  },
  { id: 'tile_free_parking', index: 9, name: 'Parking', type: 'FREE_PARKING' },
  { id: 'tile_go_to_jail', index: 10, name: 'Allez en prison', type: 'GO_TO_JAIL' },
  {
    id: 'tile_city_hall',
    index: 11,
    name: 'City Hall',
    type: 'PROPERTY',
    property: PROPERTY_DEFINITIONS[4]
  }
];

const JAIL_INDEX = BOARD_TILES.findIndex((tile) => tile.type === 'JAIL');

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
  return property.baseRent + property.baseRent * level;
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

  if (tile.type === 'CARD') {
    drawAndApplyCard(state, player);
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
