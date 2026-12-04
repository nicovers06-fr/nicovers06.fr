import {
  AnimationMixer, Box3, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, MathUtils, Mesh, Raycaster,
  ShaderMaterial, UniformsLib, UniformsUtils, Vector3,
} from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const vertexShader = `
  varying vec2 waterUV;
  #include <fog_pars_vertex>
  void main() {
    waterUV = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

function clearWaterfallTrees(landscape: Group, center: number, lip: number) {
  const forest = landscape.getObjectByName('Forêt_alpine_sculptée');
  forest?.updateWorldMatrix(true, true);
  const point = new Vector3();
  forest?.traverse(object => {
    if (!(object instanceof Mesh) || !object.geometry.index) return;
    const geometry = object.geometry;
    const index = geometry.index!;
    const position = geometry.getAttribute('position');
    const keep: number[] = [];
    // The exported forest batches its trunks and foliage by material.
    // Clear the waterfall itself and the opening on the far bank.
    const inFalls = new Uint8Array(position.count);
    for (let vertex = 0; vertex < position.count; vertex++) {
      point.fromBufferAttribute(position, vertex).applyMatrix4(object.matrixWorld);
      const atLip = point.x > center - 1.18 && point.x < center + 1.77
        && point.z > lip - 1.50 && point.z < lip + 1.72;
      const acrossRiver = point.x > center + .9 && point.x < center + 9.0
        && point.z > lip + .5 && point.z < lip + 9.2;
      inFalls[vertex] = Number(atLip || acrossRiver);
    }
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      if (!(inFalls[a] && inFalls[b] && inFalls[c])) keep.push(a, b, c);
    }
    if (keep.length === index.count) return;
    object.geometry = geometry.clone();
    object.geometry.setIndex(keep);
  });
}

function openWaterfallViews(landscape: Group, center: number, lip: number, originalLip: number) {
  function reshape(name: string, adjust: (point: Vector3) => void) {
    const group = landscape.getObjectByName(name);
    group?.updateWorldMatrix(true, true);
    group?.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const original = object.geometry.getAttribute('position');
      const positions = new Float32Array(original.count * 3);
      const inverse = object.matrixWorld.clone().invert();
      const point = new Vector3();
      const worldPoint = new Vector3();
      let changed = false;
      for (let i = 0; i < original.count; i++) {
        point.fromBufferAttribute(original, i);
        worldPoint.copy(point).applyMatrix4(object.matrixWorld);
        const { y, z } = worldPoint;
        adjust(worldPoint);
        if (worldPoint.y !== y || worldPoint.z !== z) {
          point.copy(worldPoint).applyMatrix4(inverse);
          changed = true;
        }
        point.toArray(positions, i * 3);
      }
      if (!changed) return;
      const geometry = object.geometry.clone();
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
      geometry.deleteAttribute('normal');
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      object.geometry = geometry;
    });
  }

  // Set the rock face behind the water while retaining its connected edges.
  reshape('Escarpement_derrière_le_sanctuaire', point => {
    const opening = 1 - MathUtils.smoothstep(Math.abs(point.x - center), 1.9, 3.8);
    const overhang = .7 * MathUtils.smoothstep(point.y, 3.65, 4.6);
    const setback = Math.max(0, point.z - (lip - 2.15 + overhang));
    point.z -= .9 * opening * setback;
  });

  // Recess the entire old rock lip into the cliff. Moving only the lower
  // vertices leaves the tips of individual rocks hanging over the former drop.
  reshape('Amont_·_falaise_de_la_cascade', point => {
    const width = 1 - MathUtils.smoothstep(Math.abs(point.x - center), 1.9, 3.2);
    const overhang = .43 * MathUtils.smoothstep(point.y, 3.65, 4.65);
    const setback = Math.max(0, point.z - (lip - 2.45 + overhang));
    point.z -= .96 * width * setback;
  });

  // Lower the foreground outcrops into the bank to open the view from the east.
  reshape('Affleurements_et_rochers_érodés', point => {
    const width = 1 - MathUtils.smoothstep(Math.abs(point.x - (center + 4.65)), 1.65, 3.1);
    const depth = 1 - MathUtils.smoothstep(Math.abs(point.z - (originalLip + 5.2)), 2, 4);
    point.y -= 2.8 * width * depth;
  });
}

function removeLooseArchRocks(arch: Group, eastEdge: number) {
  arch.updateWorldMatrix(true, true);
  // Material seams duplicate vertices. Weld matching positions across the
  // exported meshes to distinguish the main arch from detached rock blocks.
  const vertices = new Map<string, number>();
  const components: { parent: number; minX: number }[] = [];
  function root(id: number) {
    while (components[id].parent !== id) {
      components[id].parent = components[components[id].parent].parent;
      id = components[id].parent;
    }
    return id;
  }
  function join(a: number, b: number) {
    const first = root(a), second = root(b);
    if (first === second) return;
    components[first].parent = second;
    components[second].minX = Math.min(components[first].minX, components[second].minX);
  }

  const point = new Vector3();
  const meshes: { mesh: Mesh; ids: number[] }[] = [];
  arch.traverse(mesh => {
    if (!(mesh instanceof Mesh) || !mesh.geometry.index) return;
    const position = mesh.geometry.getAttribute('position');
    const ids: number[] = [];
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      const key = `${Math.round(point.x * 10000)}/${Math.round(point.y * 10000)}/${Math.round(point.z * 10000)}`;
      let id = vertices.get(key);
      if (id === undefined) {
        id = components.length;
        vertices.set(key, id);
        components.push({ parent: id, minX: point.x });
      }
      ids.push(id);
    }
    const index = mesh.geometry.index;
    for (let i = 0; i < index.count; i += 3) {
      const first = ids[index.getX(i)];
      join(first, ids[index.getX(i + 1)]);
      join(first, ids[index.getX(i + 2)]);
    }
    meshes.push({ mesh, ids });
  });

  for (const { mesh, ids } of meshes) {
    const index = mesh.geometry.index!;
    const keep: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const first = index.getX(i);
      if (components[root(ids[first])].minX < eastEdge) {
        keep.push(first, index.getX(i + 1), index.getX(i + 2));
      }
    }
    if (keep.length === index.count) continue;
    mesh.geometry = mesh.geometry.clone();
    mesh.geometry.setIndex(keep);
  }
}

function anchorRockArch(landscape: Group, center: number, lip: number) {
  const arch = landscape.getObjectByName('Grand_arc_rocheux_·_ouverture_libre');
  const terrain = landscape.getObjectByName('Vallée_·_relief,_berges_et_ravin');
  const rock = arch?.children.find(child => child instanceof Mesh && child.material.name === 'Schiste violet');
  if (!(arch instanceof Group) || !(rock instanceof Mesh) || !terrain) return;
  removeLooseArchRocks(arch, center - .9);

  // Continue the eastern foot of the arch down into the bank, on the side of the water sheet.
  const x = center + 1.36;
  const z = lip + 3.55;
  terrain.updateWorldMatrix(true, true);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 20);
  const outline = [[-.98, -.28], [-.57, -.86], [.36, -.91], [.96, -.31],
    [.86, .51], [.22, .89], [-.66, .72]];
  const footRadius = 1.36;
  const footOffset = .19;
  const footDepth = .1;
  const base = Math.min(...outline.map(([dx, dz]) => {
    ray.ray.origin.set(x + footOffset + dx * footRadius, 9, z + footDepth + dz * footRadius);
    return ray.intersectObject(terrain, true)[0]?.point.y ?? -3;
  })) - .22;
  const rings = [
    { y: base, radius: footRadius, offset: footOffset, depth: footDepth },
    { y: -.34, radius: 1.12, offset: .20, depth: .07 },
    { y: 1.65, radius: .93, offset: -.08, depth: .17 },
    { y: 3.14, radius: .80, offset: .11, depth: -.11 },
    { y: 4.65, radius: .69, offset: .16, depth: -.16 },
  ];
  const points: number[] = [];
  const faces: number[] = [];
  rings.forEach(({ y, radius, offset, depth }, row) => {
    outline.forEach(([dx, dz], column) => {
      const relief = row === 0 ? 0 : .21 * Math.sin(row * 2.2 + column * 2.8);
      points.push(x + radius * dx + offset, y + relief, z + radius * dz + depth);
      if (!row) return;
      const below = (row - 1) * outline.length;
      const next = (column + 1) % outline.length;
      const a = below + column, b = below + next;
      const c = a + outline.length, d = b + outline.length;
      faces.push(a, c, b, b, c, d);
    });
  });
  const top = points.length / 3 - outline.length;
  for (let i = 1; i < outline.length - 1; i++) faces.push(top, top + i + 1, top + i);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setIndex(faces);
  const faceted = geometry.toNonIndexed();
  geometry.dispose();
  faceted.computeVertexNormals();
  const support = new Mesh(faceted, rock.material);
  support.name = 'Grand arc · appui rocheux côté cascade';
  landscape.add(support);
}

export function mountWaterfall(landscape: Group, loader: GLTFLoader, sprayUrl: string) {
  const guide = landscape.getObjectByName('Cascade_·_surface_verticale_distincte');
  if (!guide) return;
  const bounds = new Box3().setFromObject(guide, true);
  guide.visible = false;
  const center = (bounds.min.x + bounds.max.x) / 2;
  const originalLip = bounds.min.z;
  const recession = .72;
  const lip = originalLip - recession;
  guide.position.z -= recession;
  const waterLevel = bounds.min.y;
  clearWaterfallTrees(landscape, center, originalLip);
  openWaterfallViews(landscape, center, lip, originalLip);
  anchorRockArch(landscape, center, originalLip);
  const time = { value: 0 };
  const blue = new Color('#4e98a7');
  const white = new Color('#e3f7f5');

  function material(fragment: string, transparent = false) {
    return new ShaderMaterial({
      vertexShader,
      fragmentShader: `
        varying vec2 waterUV;
        uniform float time;
        uniform vec3 blue;
        uniform vec3 white;
        #include <fog_pars_fragment>
        void main() {
          ${fragment}
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
      uniforms: { ...UniformsUtils.clone(UniformsLib.fog), time, blue: { value: blue }, white: { value: white } },
      fog: true,
      side: DoubleSide,
      transparent,
      depthWrite: !transparent,
    });
  }

  // The channel begins inside the rock, then widens, curls down and splays at impact.
  const profile = [
    [-4.25, 3.66, .72], [-3.35, 3.54, .92], [-2.60, 3.50, 1.06], [-2.06, 3.51, 1.16], [-1.76, 3.66, 1.26], [-1.40, 3.75, 1.34], [-1.02, 3.73, 1.41],
    [-.71, 3.61, 1.48], [-.46, 3.41, 1.53], [-.28, 3.11, 1.55], [-.14, 2.67, 1.56],
    [-.03, 1.84, 1.58], [.08, .85, 1.62], [.21, -.15, 1.70], [.40, -1.01, 1.83], [.58, waterLevel + .03, 1.96],
  ];
  const positions: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const columns = 14;
  let length = 0;
  let total = 0;
  for (let i = 1; i < profile.length; i++) {
    total += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]);
  }
  profile.forEach(([z, height, halfWidth], row) => {
    if (row > 0) length += Math.hypot(z - profile[row - 1][0], height - profile[row - 1][1]);
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const ridge = Math.sin(u * 30 + row * .46) * .075 + Math.cos(u * 53) * .032;
      positions.push(center + (u * 2 - 1) * halfWidth, height, lip + z + ridge);
      uv.push(u, length / total);
      if (row && column) {
        const a = row * (columns + 1) + column;
        const b = a - columns - 1;
        indices.push(b - 1, a - 1, b, b, a - 1, a);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);

  const sheet = new Mesh(geometry, material(`
    float x = waterUV.x;
    float fall = waterUV.y;
    float stream = sin(x * 91.0 + 1.2 * sin(fall * 8.0) + fall * 3.0);
    float threads = smoothstep(0.13, 0.88, stream);
    float travel = sqrt(fall + 0.10) * 47.0 - time * 12.0;
    float rush = sin(travel + x * 44.0 + stream * 0.7);
    float spray = sin(travel * 1.7 - x * 78.0);
    float brokenWhite = smoothstep(0.22, 0.86, rush * 0.68 + spray * 0.32);
    float churn = smoothstep(0.73, 1.0, fall);
    float brightness = 0.25 + threads * 0.36 + brokenWhite * 0.22 + churn * 0.24;
    gl_FragColor = vec4(mix(blue, white, brightness), 1.0);
  `));
  sheet.name = 'Cascade · nappe courbe';
  landscape.add(sheet);

  const pool = new BufferGeometry();
  const front = lip + .2;
  const back = lip + 3.7;
  const poolRadius = 2.45;
  pool.setAttribute('position', new Float32BufferAttribute([
    center - poolRadius, waterLevel + .045, front,
    center + poolRadius, waterLevel + .045, front,
    center + poolRadius, waterLevel + .045, back,
    center - poolRadius, waterLevel + .045, back,
  ], 3));
  pool.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  pool.setIndex([0, 2, 1, 0, 3, 2]);
  const foam = new Mesh(pool, material(`
    vec2 p = vec2(waterUV.x * 2.0 - 1.0, waterUV.y);
    float radius = length(vec2(p.x, (p.y - 0.24) * 1.44));
    float textureA = sin(p.x * 34.0 + sin(p.y * 19.0 - time * 3.6)) * sin(p.y * 46.0 - time * 5.2);
    float textureB = sin(p.x * 57.0 - p.y * 34.0 + time * 4.1);
    float patches = smoothstep(-0.15, 0.72, textureA * 0.68 + textureB * 0.32);
    float ring = smoothstep(0.53, 0.98, sin(radius * 29.0 - time * 7.0 + textureA * 0.8));
    float edge = 1.0 - smoothstep(0.54, 0.96, radius + textureA * 0.065);
    float core = 1.0 - smoothstep(0.07, 0.49, radius);
    float alpha = edge * clamp(0.15 + patches * 0.44 + ring * 0.2 + core * 0.48, 0.0, 0.97);
    gl_FragColor = vec4(mix(blue, white, 0.6 + patches * 0.4), alpha);
  `, true));
  foam.name = 'Cascade · bassin d’écume';
  landscape.add(foam);

  let sprayMixer: AnimationMixer | undefined;
  let sprayDuration = 1;
  async function loadSpray() {
    try {
      const { scene: spray, animations } = await loader.loadAsync(sprayUrl);
      spray.name = 'Cascade · gerbes en relief';
      spray.position.set(center, waterLevel + .045, lip + .58);
      spray.scale.z = -1;
      landscape.add(spray);
      if (!animations.length) return;
      sprayDuration = animations[0].duration;
      sprayMixer = new AnimationMixer(spray);
      sprayMixer.clipAction(animations[0]).play();
    } catch (error) {
      console.warn('Impossible de charger les gerbes de la cascade.', error);
    }
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function update(elapsed: number) {
    const clock = reducedMotion.matches ? 0 : elapsed;
    time.value = clock % 2048;
    sprayMixer?.setTime(clock % sprayDuration);
  }
  return { update, loadSpray };
}
