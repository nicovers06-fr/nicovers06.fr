import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { canHole, puttVelocity } from '../../src/minigolf-physics';

describe('Mini-golf VR', () => {
  it('détecte le passage de la tête du putter entre deux images', () => {
    const velocity = puttVelocity(new Vector3(-.12, 0, 0), new Vector3(.12, 0, 0), new Vector3(), 1 / 60);
    expect(velocity?.toArray()).toEqual([5, 0, 0]);
  });

  it('ignore une frappe trop haute et un déplacement brutal du joueur', () => {
    expect(puttVelocity(new Vector3(-.1, .2, 0), new Vector3(.1, .2, 0), new Vector3(), .02)).toBeUndefined();
    expect(puttVelocity(new Vector3(-1, 0, 0), new Vector3(1, 0, 0), new Vector3(), .02)).toBeUndefined();
  });

  it('ne rentre la balle que si elle passe assez près et assez lentement', () => {
    expect(canHole(.04, .6)).toBe(true);
    expect(canHole(.04, 2)).toBe(false);
    expect(canHole(.12, .6)).toBe(false);
  });
});

describe('Puissance du mini-golf en mode flat', () => {
  it('monte pendant l’appui et plafonne à pleine puissance', async () => {
    const { flatGolfPower } = await import('../../src/flat-golf-input');
    expect(flatGolfPower(0)).toBe(0);
    expect(flatGolfPower(600)).toBe(.5);
    expect(flatGolfPower(1200)).toBe(1);
    expect(flatGolfPower(3000)).toBe(1);
  });
});
