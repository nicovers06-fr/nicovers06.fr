import { describe, expect, it } from 'vitest';
import { joystickOffset } from '../../src/touch-joystick';

describe('Joystick tactile', () => {
  it('ignore les petits mouvements au moment du toucher', () => {
    expect(joystickOffset(0, 0)).toEqual({ x: 0, y: 0, strength: 0 });
    expect(joystickOffset(2, -2).strength).toBe(0);
  });

  it('conserve la direction et augmente progressivement la vitesse', () => {
    expect(joystickOffset(0, -20)).toEqual({ x: 0, y: -20, strength: .5 });
  });

  it.each([[200, 0], [-200, 0], [0, -200], [150, 200]])(
    'borne le bouton à 36 pixels du centre pour un geste (%i, %i)',
    (dx, dy) => {
      const { x, y, strength } = joystickOffset(dx, dy);
      expect(Math.hypot(x, y)).toBeCloseTo(36);
      expect(x * dy - y * dx).toBeCloseTo(0);
      expect(strength).toBe(1);
    },
  );
});
