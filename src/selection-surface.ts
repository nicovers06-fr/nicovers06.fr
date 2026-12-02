import type { Mesh, Vector2 } from 'three';

export type SelectionHand = 'left' | 'right';

export interface SelectionSurface {
  face: Mesh;
  actionAt(uv: Vector2): { index: number; activate?: (hand?: SelectionHand) => void } | undefined;
  highlight(index?: number): void;
}
