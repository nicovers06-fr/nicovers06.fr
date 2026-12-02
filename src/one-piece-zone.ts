import {
  Box3, BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Matrix4, Mesh,
  MeshStandardMaterial, Raycaster, Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const center = new Vector3(21.3, .31, 7.8);
const radius = 3.2;

function surface(positions: number[], indices: number[], material: MeshStandardMaterial) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new Mesh(geometry, material);
}

export function extendRiver(landscape: Group) {
  const river = landscape.getObjectByName('Eau_·_surface_plane_pour_shader');
  river?.updateWorldMatrix(true, true);
  river?.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry.clone();
    const source = geometry.getAttribute('position');
    const inverse = new Matrix4().copy(object.matrixWorld).invert();
    const point = new Vector3();
    const vertices: number[] = [];
    for (let i = 0; i < source.count; i++) {
      point.fromBufferAttribute(source, i).applyMatrix4(object.matrixWorld);
      if (point.z > 20.95) point.z = 29;
      if (point.z < -31.95) point.z = -46;
      vertices.push(...point.applyMatrix4(inverse).toArray());
    }
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    object.geometry = geometry;
  });
}

export function mountOnePieceZone(landscape: Group, asset: (name: string) => string) {
  const terrain = landscape.getObjectByName('Vallée_·_relief,_berges_et_ravin');
  if (!terrain) return;
  terrain.updateWorldMatrix(true, true);
  const ground = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 10);
  function height(x: number, z: number) {
    ground.ray.origin.set(x, 5, z);
    return ground.intersectObject(terrain!, true)[0]?.point.y ?? 0;
  }

  const zone = new Group();
  zone.name = 'Zone_One_Piece';
  landscape.add(zone);
  const paving = new MeshStandardMaterial({ color: '#b09776', roughness: 1 });
  const border = new MeshStandardMaterial({ color: '#655448', roughness: 1 });
  const gold = new MeshStandardMaterial({ color: '#cba360', roughness: .8 });

  const plazaPoints = center.toArray();
  const pavement: number[] = [];
  const count = 64;
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count;
    plazaPoints.push(center.x + radius * Math.cos(angle), center.y, center.z + radius * Math.sin(angle));
    pavement.push(0, (i + 1) % count + 1, i + 1);
  }
  zone.add(surface(plazaPoints, pavement, paving));

  function ring(inner: number, outer: number, y: number, bottom: boolean, material: MeshStandardMaterial) {
    const points: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i < count; i++) {
      const t = i * Math.PI * 2 / count;
      const x = center.x + outer * Math.cos(t);
      const z = center.z + outer * Math.sin(t);
      points.push(center.x + inner * Math.cos(t), y, center.z + inner * Math.sin(t));
      points.push(x, bottom ? height(x, z) - .08 : y, z);
      const a = i * 2;
      const b = (a + 2) % (count * 2);
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
    zone.add(surface(points, faces, material));
  }
  ring(radius, radius, center.y, true, border);
  ring(2.78, 2.92, center.y + .008, false, border);
  ring(2.85, 2.89, center.y + .016, false, gold);

  const route = new CatmullRomCurve3([
    new Vector3(15.1, 0, -4.66), new Vector3(16.2, 0, -4.1),
    new Vector3(17.6, 0, -2.8), new Vector3(19.9, 0, .8),
    new Vector3(center.x, 0, center.z - radius + .45),
  ]);
  const path: number[] = [];
  const triangles: number[] = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const point = route.getPointAt(t);
    const tangent = route.getTangentAt(t);
    for (const edge of [-1, 1]) {
      const offset = edge * (.89 + .08 * Math.sin(t * 16));
      const px = point.x + tangent.z * offset;
      const z = point.z - tangent.x * offset;
      const localGround = height(px, z) + .045;
      const join = Math.max(0, (t - .86) / .14);
      path.push(px, localGround + (center.y - localGround) * join, z);
    }
    if (i > 0) {
      const a = i * 2;
      triangles.push(a - 2, a, a - 1, a - 1, a, a + 1);
    }
  }
  zone.add(surface(path, triangles, new MeshStandardMaterial({ color: '#ab8055', roughness: 1 })));

  // The detailed statue loads independently of the walkable scene.
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(asset('luffy-gear-5-web.glb'), ({ scene: statue }) => {
    statue.name = 'Luffy_Gear_5';
    statue.rotation.y = Math.PI / 2;
    const bounds = new Box3().setFromObject(statue, true);
    const size = bounds.getSize(new Vector3());
    if (size.y <= 0) return;
    const scale = 3.5 / size.y;
    statue.scale.setScalar(scale);
    const middle = bounds.getCenter(new Vector3());
    statue.position.set(center.x - middle.x * scale, center.y - bounds.min.y * scale, center.z - middle.z * scale);
    landscape.add(statue);
  }, undefined, error => console.warn('Impossible de charger la statue de Luffy.', error));
}
