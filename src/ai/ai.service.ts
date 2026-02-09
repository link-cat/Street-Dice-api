import { Injectable } from '@nestjs/common';
import { GameAction } from '../game/actions';
import { BAIL_COST } from '../game/rules';
import { GameState, PlayerState, PropertyDef } from '../game/types';

@Injectable()
export class AiService {
  decideAction(state: GameState): GameAction | null {
    if (state.status !== 'ACTIVE') {
      return null;
    }

    const activePlayer = state.players.find((player) => player.id === state.activePlayerId);
    if (!activePlayer || activePlayer.kind !== 'AI') {
      return null;
    }

    if (activePlayer.bankrupt) {
      return { type: 'END_TURN' };
    }

    if (
      state.pendingDecision?.type === 'BUY_OFFER' &&
      state.pendingDecision.playerId === activePlayer.id
    ) {
      if (state.pendingDecision.price <= activePlayer.cash * 0.45) {
        return {
          type: 'BUY',
          propertyId: state.pendingDecision.propertyId
        };
      }
      return { type: 'END_TURN' };
    }

    if (activePlayer.inJail) {
      const getOutCard = activePlayer.cards.find((card) => card.effect === 'GET_OUT_OF_JAIL');
      if (getOutCard) {
        return {
          type: 'USE_CARD',
          cardId: getOutCard.id
        };
      }

      if (activePlayer.cash > BAIL_COST + 120) {
        return { type: 'PAY_BAIL' };
      }

      return { type: 'END_TURN' };
    }

    if (!activePlayer.hasRolled) {
      return { type: 'ROLL' };
    }

    const upgradeTarget = findUpgradeTarget(state, activePlayer);
    if (upgradeTarget) {
      return {
        type: 'UPGRADE',
        propertyId: upgradeTarget.id
      };
    }

    return { type: 'END_TURN' };
  }
}

function findUpgradeTarget(state: GameState, player: PlayerState): PropertyDef | null {
  let best: PropertyDef | null = null;

  for (const property of Object.values(state.properties)) {
    if (property.ownerId !== player.id) {
      continue;
    }

    const definition = findDefinition(state, property.propertyId);
    if (!definition) {
      continue;
    }

    if (property.level >= definition.maxLevel) {
      continue;
    }

    if (player.cash <= definition.upgradeCost + 180) {
      continue;
    }

    if (!best || definition.upgradeCost < best.upgradeCost) {
      best = definition;
    }
  }

  return best;
}

function findDefinition(state: GameState, propertyId: string): PropertyDef | undefined {
  for (const tile of state.tiles) {
    if (tile.property?.id === propertyId) {
      return tile.property;
    }
  }
  return undefined;
}
