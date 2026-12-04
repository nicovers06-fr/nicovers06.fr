import {
  AnimationMixer, Box3, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh,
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

function clearWaterfallTree(landscape: Group, center: number, lip: number) {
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
    // Remove only triangles belonging to the tree rooted in the cascade.
    const inFalls = new Uint8Array(position.count);
    for (let vertex = 0; vertex < position.count; vertex++) {
      point.fromBufferAttribute(position, vertex).applyMatrix4(object.matrixWorld);
      inFalls[vertex] = Number(point.x > center - 1.18 && point.x < center + 1.77
        && point.z > lip - 1.50 && point.z < lip + 1.72);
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

export function mountWaterfall(landscape: Group, loader: GLTFLoader, sprayUrl: string) {
  const guide = landscape.getObjectByName('Cascade_·_surface_verticale_distincte');
  if (!guide) return;
  const bounds = new Box3().setFromObject(guide, true);
  guide.visible = false;
  const center = (bounds.min.x + bounds.max.x) / 2;
  const lip = bounds.min.z;
  const waterLevel = bounds.min.y;
  clearWaterfallTree(landscape, center, lip);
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

  // The head of the sheet runs over the rock, then curls down and splays at impact.
  const profile = [
    [-2.06, 3.51, 1.16], [-1.76, 3.66, 1.26], [-1.40, 3.75, 1.34], [-1.02, 3.73, 1.41],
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
