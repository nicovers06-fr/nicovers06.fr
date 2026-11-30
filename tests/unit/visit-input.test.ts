import { afterEach, describe, expect, it, vi } from 'vitest';
import { isMovementKey, loadSpawn, movementAxes } from '../../src/visit-input';

function respond(body: unknown, status = 200) {
  return vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe('Position de départ', () => {
  it('lit les trois coordonnées du parvis dans leur ordre', async () => {
    respond({ position: [-1.8, .3679, 10] });
    await expect(loadSpawn('/assets/spawn.json')).resolves.toEqual([-1.8, .3679, 10]);
    expect(fetch).toHaveBeenCalledWith('/assets/spawn.json');
  });

  it('signale une ressource indisponible avec le statut reçu', async () => {
    respond({ position: [0, 0, 0] }, 404);
    await expect(loadSpawn('/assets/spawn.json')).rejects.toThrow('HTTP 404');
  });

  it.each([
    { payload: null },
    { payload: {} },
    { payload: { position: [1, 2] } },
    { payload: { position: [1, 2, 3, 4] } },
    { payload: { position: ['1', 2, 3] } },
    { payload: { position: [1, Infinity, 3] } },
  ])('rejette une configuration invalide ($payload)', async ({ payload }) => {
    respond(payload);
    await expect(loadSpawn('/assets/spawn.json')).rejects.toThrow('Position de départ invalide');
  });
});

describe('Commandes de déplacement', () => {
  it.each([
    ['KeyW', 'ArrowUp', [0, 1]],
    ['KeyS', 'ArrowDown', [0, -1]],
    ['KeyA', 'ArrowLeft', [-1, 0]],
    ['KeyD', 'ArrowRight', [1, 0]],
  ])('associe %s et %s à la même direction', (letter, arrow, expected) => {
    expect(isMovementKey(letter)).toBe(true);
    expect(movementAxes([letter])).toEqual(expected);
    expect(movementAxes([arrow])).toEqual(expected);
  });

  it('combine les directions et neutralise les directions opposées', () => {
    expect(movementAxes(['ArrowUp', 'KeyD'])).toEqual([1, 1]);
    expect(movementAxes(['KeyW', 'ArrowDown', 'KeyA', 'ArrowRight'])).toEqual([0, 0]);
  });

  it('laisse les autres touches à leur usage habituel', () => {
    expect(isMovementKey('Escape')).toBe(false);
    expect(isMovementKey('constructor')).toBe(false);
    expect(movementAxes(['Escape', 'Tab'])).toEqual([0, 0]);
    expect(movementAxes([])).toEqual([0, 0]);
  });
});
