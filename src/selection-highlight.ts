import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';

export function createSelectionHighlight(face: Mesh, canvas: HTMLCanvasElement) {
  face.geometry.computeBoundingBox();
  const { min, max } = face.geometry.boundingBox!;
  const width = max.x - min.x;
  const height = max.y - min.y;
  const overlay = new Mesh(new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ color: 0xc3eb9e, transparent: true, opacity: .25, depthWrite: false }));
  // Keep the tint above transparent panels when viewed from an angle.
  overlay.renderOrder = face.renderOrder + 1;
  overlay.visible = false;
  face.add(overlay);

  let previous: { x: number; y: number; width: number; height: number } | undefined;
  return (rect?: { x: number; y: number; width: number; height: number }) => {
    overlay.visible = rect !== undefined;
    if (rect?.x === previous?.x && rect?.y === previous?.y && rect?.width === previous?.width
      && rect?.height === previous?.height) return;
    previous = rect;
    if (!rect) return;
    overlay.scale.set(rect.width * width / canvas.width, rect.height * height / canvas.height, 1);
    overlay.position.set(
      min.x + (rect.x + rect.width / 2) * width / canvas.width,
      max.y - (rect.y + rect.height / 2) * height / canvas.height,
      max.z + .002,
    );
  };
}
