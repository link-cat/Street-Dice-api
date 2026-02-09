export interface RandomValue {
  value: number;
  seed: number;
}

export interface DiceRoll {
  dice: [number, number];
  seed: number;
}

export function nextRandom(seed: number): RandomValue {
  const nextSeed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return {
    value: nextSeed / 4294967296,
    seed: nextSeed
  };
}

export function randomInt(seed: number, min: number, maxExclusive: number): RandomValue {
  if (maxExclusive <= min) {
    throw new Error('maxExclusive must be greater than min');
  }

  const random = nextRandom(seed);
  const span = maxExclusive - min;
  return {
    value: min + Math.floor(random.value * span),
    seed: random.seed
  };
}

export function rollDice(seed: number): DiceRoll {
  const first = randomInt(seed, 1, 7);
  const second = randomInt(first.seed, 1, 7);

  return {
    dice: [first.value, second.value],
    seed: second.seed
  };
}

export function seedFromString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
