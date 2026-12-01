import { Box3, Mesh, Vector3 } from 'three';
import type { Intersection, Object3D, Raycaster } from 'three';
import { MeshBVH } from 'three-mesh-bvh';

export function indexSelectionColliders(root: Object3D, interactiveFaces: Set<Object3D>) {
  const colliders: { mesh: Mesh; bounds: Box3 }[] = [];
  root.updateMatrixWorld(true);

  function visit(object: Object3D) {
    // Interactive faces are tested separately. Their video and hover overlays
    // are visual children and must not stop their own selection ray.
    if (!object.visible || interactiveFaces.has(object)) return;
    if (object instanceof Mesh && object.geometry.attributes.position) {
      const geometry = object.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      if (geometry.boundingBox && !geometry.boundingBox.isEmpty()) {
        const indices = geometry.index?.count ?? geometry.attributes.position.count;
        if (indices >= 768 && !geometry.boundsTree) {
          geometry.boundsTree = new MeshBVH(geometry, { indirect: true });
        }
        colliders.push({ mesh: object, bounds: geometry.boundingBox.clone().applyMatrix4(object.matrixWorld) });
      }
    }
    for (const child of object.children) visit(child);
  }
  visit(root);

  const edge = new Vector3();
  const results: Intersection[] = [];
  return (ray: Raycaster, distance: number) => {
    ray.far = distance;
    let closest: Intersection | undefined;
    for (const { mesh, bounds } of colliders) {
      if (!mesh.visible) continue;
      if (!bounds.containsPoint(ray.ray.origin) && (
        !ray.ray.intersectBox(bounds, edge) || edge.distanceToSquared(ray.ray.origin) > ray.far ** 2
      )) continue;
      results.length = 0;
      ray.intersectObject(mesh, false, results);
      if (results.length) {
        closest = results[0];
        ray.far = closest.distance;
      }
    }
    return closest;
  };
}
