export type Coordinates = [number, number, number];

export async function loadSpawn(url: string): Promise<Coordinates> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Position de départ · HTTP ${response.status}`);
  const payload: unknown = await response.json();
  const position = payload && typeof payload === 'object' && 'position' in payload
    ? payload.position
    : undefined;
  if (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) {
    throw new Error('Position de départ invalide');
  }
  return position as Coordinates;
}

const directions = new Map<string, [number, number]>([
  ['KeyW', [0, 1]], ['ArrowUp', [0, 1]],
  ['KeyS', [0, -1]], ['ArrowDown', [0, -1]],
  ['KeyA', [-1, 0]], ['ArrowLeft', [-1, 0]],
  ['KeyD', [1, 0]], ['ArrowRight', [1, 0]],
]);

export function isMovementKey(code: string) {
  return directions.has(code);
}

export function movementAxes(keys: Iterable<string>): [number, number] {
  let lateral = 0;
  let forward = 0;
  for (const key of keys) {
    const direction = directions.get(key);
    if (!direction) continue;
    lateral += direction[0];
    forward += direction[1];
  }
  return [lateral, forward];
}
