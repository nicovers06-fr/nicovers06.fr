import type { Mesh, Vector2 } from 'three';

export interface SelectionSurface {
  face: Mesh;
  actionAt(uv: Vector2): { index: number; activate: () => void } | undefined;
  highlight(index?: number): void;
}
