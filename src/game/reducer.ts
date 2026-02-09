import { GameAction } from './actions';
import { rollDice } from './rng';
import {
  BAIL_COST,
  START_BONUS,
  canUpgradeProperty,
  refreshGameStatus,
  resolveTile,
  upgradeProperty
} from './rules';
import { GameState, PlayerState } from './types';

export class GameRuleError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'GameRuleError';
  }
}

export function applyAction(state: GameState, action: GameAction): GameState {
  const next = structuredClone(state);

  assertRule(next.status === 'ACTIVE', 'GAME_FINISHED', 'Game is already finished');

  const activePlayer = getActivePlayer(next);

  if (action.type === 'ROLL') {
    assertRule(!activePlayer.bankrupt, 'PLAYER_BANKRUPT', 'Bankrupt player cannot roll');
    assertRule(!next.pendingDecision, 'DECISION_PENDING', 'Resolve pending decision first');
    assertRule(!activePlayer.inJail, 'PLAYER_IN_JAIL', 'Player is in jail');
    assertRule(!activePlayer.hasRolled, 'ALREADY_ROLLED', 'Player already rolled this turn');

    const roll = rollDice(next.rngSeed);
    next.rngSeed = roll.seed;
    next.lastDice = roll.dice;

    const movement = roll.dice[0] + roll.dice[1];
    const destination = activePlayer.position + movement;

    if (destination >= next.tiles.length) {
      activePlayer.cash += START_BONUS;
    }

    activePlayer.position = destination % next.tiles.length;
    activePlayer.hasRolled = true;

    resolveTile(next, activePlayer.id);
  }

  if (action.type === 'BUY') {
    assertRule(!activePlayer.bankrupt, 'PLAYER_BANKRUPT', 'Bankrupt player cannot buy');

    const pending = next.pendingDecision;
    assertRule(
      !!pending && pending.type === 'BUY_OFFER',
      'NO_BUY_OFFER',
      'No property available to buy'
    );
    assertRule(pending.playerId === activePlayer.id, 'NOT_YOUR_DECISION', 'Not your decision');
    assertRule(
      pending.propertyId === action.propertyId,
      'PROPERTY_MISMATCH',
      'Property does not match pending offer'
    );

    const property = next.properties[action.propertyId];
    assertRule(!!property, 'PROPERTY_NOT_FOUND', 'Property not found');
    assertRule(!property.ownerId, 'PROPERTY_ALREADY_OWNED', 'Property already owned');
    assertRule(activePlayer.cash >= pending.price, 'INSUFFICIENT_CASH', 'Not enough cash');

    activePlayer.cash -= pending.price;
    property.ownerId = activePlayer.id;
    next.pendingDecision = null;
  }

  if (action.type === 'UPGRADE') {
    assertRule(!activePlayer.bankrupt, 'PLAYER_BANKRUPT', 'Bankrupt player cannot upgrade');

    const upgradeCheck = canUpgradeProperty(next, activePlayer.id, action.propertyId);
    assertRule(
      upgradeCheck.allowed,
      upgradeCheck.code ?? 'UPGRADE_FORBIDDEN',
      upgradeCheck.message ?? 'Upgrade not allowed'
    );

    upgradeProperty(next, activePlayer.id, action.propertyId);
  }

  if (action.type === 'USE_CARD') {
    assertRule(activePlayer.inJail, 'NOT_IN_JAIL', 'Player is not in jail');

    const cardIndex = activePlayer.cards.findIndex(
      (card) =>
        card.effect === 'GET_OUT_OF_JAIL' &&
        (action.cardId === undefined || card.id === action.cardId)
    );

    assertRule(cardIndex >= 0, 'NO_VALID_CARD', 'No valid card available');

    activePlayer.cards.splice(cardIndex, 1);
    activePlayer.inJail = false;
    activePlayer.jailTurns = 0;
  }

  if (action.type === 'PAY_BAIL') {
    assertRule(activePlayer.inJail, 'NOT_IN_JAIL', 'Player is not in jail');
    assertRule(activePlayer.cash >= BAIL_COST, 'INSUFFICIENT_CASH', 'Not enough cash to pay bail');

    activePlayer.cash -= BAIL_COST;
    activePlayer.inJail = false;
    activePlayer.jailTurns = 0;
  }

  if (action.type === 'END_TURN') {
    if (
      next.pendingDecision?.type === 'BUY_OFFER' &&
      next.pendingDecision.playerId === activePlayer.id
    ) {
      next.pendingDecision = null;
    }

    const canSkipFromJail = activePlayer.inJail && activePlayer.jailTurns > 0;
    assertRule(
      activePlayer.hasRolled || canSkipFromJail || activePlayer.bankrupt,
      'MUST_ROLL_FIRST',
      'Player must roll before ending turn'
    );

    if (canSkipFromJail) {
      activePlayer.jailTurns = Math.max(0, activePlayer.jailTurns - 1);
      if (activePlayer.jailTurns === 0) {
        activePlayer.inJail = false;
      }
    }

    activePlayer.hasRolled = false;
    advanceTurn(next);
  }

  refreshGameStatus(next);
  next.version += 1;
  return next;
}

function advanceTurn(state: GameState): void {
  if (state.status !== 'ACTIVE') {
    return;
  }

  const activePlayers = state.players.filter((player) => !player.bankrupt);
  if (activePlayers.length <= 1) {
    refreshGameStatus(state);
    return;
  }

  const currentIndex = state.players.findIndex((player) => player.id === state.activePlayerId);
  for (let step = 1; step <= state.players.length; step += 1) {
    const candidate = state.players[(currentIndex + step) % state.players.length];
    if (!candidate.bankrupt) {
      state.activePlayerId = candidate.id;
      state.turn += 1;
      candidate.hasRolled = false;
      return;
    }
  }
}

function getActivePlayer(state: GameState): PlayerState {
  const player = state.players.find((candidate) => candidate.id === state.activePlayerId);
  if (!player) {
    throw new GameRuleError('ACTIVE_PLAYER_MISSING', 'Active player missing from state');
  }
  return player;
}

function assertRule(condition: boolean, code: string, message: string): asserts condition {
  if (!condition) {
    throw new GameRuleError(code, message);
  }
}
