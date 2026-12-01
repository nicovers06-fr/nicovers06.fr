import { describe, expect, it } from 'vitest';
import { microphoneGain } from '../../src/karaoke-microphone';

describe('Retour micro du karaoké', () => {
  it('coupe le retour à partir de quatre mètres', () => {
    expect(microphoneGain(4)).toBe(0);
    expect(microphoneGain(20)).toBe(0);
  });

  it('augmente progressivement le volume en se rapprochant du micro', () => {
    const distances = [4, 3.9, 3, 2, 1, 0];
    const gains = distances.map(microphoneGain);
    expect(gains.every((gain, i) => i === 0 || gain > gains[i - 1])).toBe(true);
    expect(gains.at(-1)).toBeCloseTo(1.35);
  });
});
