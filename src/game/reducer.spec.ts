import { createInitialState } from './initialState';
import { applyAction, GameRuleError } from './reducer';
import { GameState } from './types';

const GAME_ID = '11111111-1111-1111-1111-111111111111';
const HUMAN_ID = '22222222-2222-2222-2222-222222222222';
const AI_ID = '33333333-3333-3333-3333-333333333333';

function buildState(): GameState {
  const state = createInitialState({
    gameId: GAME_ID,
    humanPlayerId: HUMAN_ID,
    aiPlayerId: AI_ID,
    difficulty: 'EASY'
  });

  state.rngSeed = 42;
  return state;
}

describe('applyAction', () => {
  it('handles BUY and updates owner + cash', () => {
    const state = buildState();
    const property = state.tiles[1].property;
    const propertyId = property?.id;

    if (!propertyId || !property) {
      throw new Error('Test setup failed: property tile missing');
    }

    const humanBefore = state.players.find((player) => player.id === HUMAN_ID);
    if (!humanBefore || !property) {
      throw new Error('Test setup failed: human player or property missing');
    }

    state.pendingDecision = {
      type: 'BUY_OFFER',
      playerId: HUMAN_ID,
      propertyId,
      price: property.price
    };

    const next = applyAction(state, {
      type: 'BUY',
      propertyId
    });

    expect(next.properties[propertyId].ownerId).toBe(HUMAN_ID);
    expect(next.players.find((player) => player.id === HUMAN_ID)?.cash).toBe(humanBefore.cash - property.price);
    expect(next.pendingDecision).toBeNull();
  });

  it('advances turn on END_TURN', () => {
    const state = buildState();
    const human = state.players.find((player) => player.id === HUMAN_ID);

    if (!human) {
      throw new Error('Test setup failed: human player missing');
    }

    human.hasRolled = true;

    const next = applyAction(state, { type: 'END_TURN' });

    expect(next.turn).toBe(1);
    expect(next.activePlayerId).toBe(AI_ID);
  });

  it('rejects ROLL while a buy decision is pending', () => {
    const state = buildState();
    const property = state.tiles[1].property;
    const propertyId = property?.id;

    if (!propertyId || !property) {
      throw new Error('Test setup failed: property tile missing');
    }

    state.pendingDecision = {
      type: 'BUY_OFFER',
      playerId: HUMAN_ID,
      propertyId,
      price: property.price
    };

    expect(() => applyAction(state, { type: 'ROLL' })).toThrow(GameRuleError);

    try {
      applyAction(state, { type: 'ROLL' });
    } catch (error) {
      expect((error as GameRuleError).code).toBe('DECISION_PENDING');
    }
  });

  it('allows PAY_BAIL to free jailed player', () => {
    const state = buildState();
    const human = state.players.find((player) => player.id === HUMAN_ID);

    if (!human) {
      throw new Error('Test setup failed: human player missing');
    }

    human.inJail = true;
    human.jailTurns = 2;
    human.cash = 500;

    const next = applyAction(state, { type: 'PAY_BAIL' });

    const updated = next.players.find((player) => player.id === HUMAN_ID);
    expect(updated?.inJail).toBe(false);
    expect(updated?.jailTurns).toBe(0);
    expect(updated?.cash).toBe(360);
  });
});
