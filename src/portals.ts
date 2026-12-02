import { createPortalInfo, portalInfo } from './portal-info';
import type { SelectionSurface } from './selection-surface';
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Matrix4, Mesh,
  Object3D, Raycaster, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector3,
} from 'three';

// Cross-sections of the opening in the frame's local coordinates.
const opening = [
  [-1, .516], [-.42, .516], [-.27, .510], [-.12, .494], [.03, .468],
  [.18, .431], [.33, .379], [.43, .333], [.53, .272], [.58, .231],
  [.63, .179], [.68, .099], [.69, .074], [.695, .055], [.7, .024], [.701, 0],
];

function aperture() {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  opening.forEach(([height, halfWidth], row) => {
    positions.push(-halfWidth, height, 0, halfWidth, height, 0);
    uvs.push(0, (height + 1) / 1.701, 1, (height + 1) / 1.701);
    if (row === 0) return;
    const i = row * 2;
    indices.push(i - 2, i - 1, i, i - 1, i + 1, i);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

export function mountPortals(landscape: Object3D, asset: (name: string) => string, navigate: (url: string, tint: number) => void) {
  const surfaces: SelectionSurface[] = [];
  const links = new Map<Object3D, { url: string; tint: number }>();
  const textures = new TextureLoader();
  const geometry = aperture();
  const destinations = [
    { frame: '01', image: 'monopoly', tint: 0xffae66, url: 'https://monopoly-xr.nicovers06.fr/' },
    { frame: '02', image: 'nocturne', tint: 0xc499ff, url: 'https://vrchat.com/home/launch?worldId=wrld_abf7035e-e7f8-45ef-a96b-b5c4cfc91c00' },
    { frame: '03', image: 'chess', tint: 0x80d6ff, url: 'https://chess-xr.nicovers06.fr/' },
  ] as const;

  for (const { frame, image, tint, url } of destinations) {
    const arch = landscape.getObjectByName(`Portail_${frame}_·_cadre_ouvert`);
    if (!arch) continue;
    arch.updateWorldMatrix(true, false);
    const screen = new Mesh(geometry, new ShaderMaterial({
      side: DoubleSide,
      uniforms: {
        destination: { value: null },
        worldToPortal: { value: new Matrix4().copy(arch.matrixWorld).invert() },
        time: { value: 0 },
        tint: { value: new Color(tint) },
      },
      vertexShader: `
        varying vec3 portalPoint;
        varying vec2 openingUV;
        void main() {
          portalPoint = position;
          openingUV = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D destination;
        uniform mat4 worldToPortal;
        uniform float time;
        uniform vec3 tint;
        varying vec3 portalPoint;
        varying vec2 openingUV;
        void main() {
          vec3 localEye = (worldToPortal * vec4(cameraPosition, 1.0)).xyz;
          vec3 ray = portalPoint - localEye;
          vec2 offset = clamp(ray.xy / max(abs(ray.z), 0.55) * 0.10, -0.10, 0.10);
          vec2 imageUV = vec2(portalPoint.x / 1.032 + 0.5, openingUV.y);
          vec2 waves = vec2(
            sin(imageUV.y * 22.0 + time * 1.55 + sin(imageUV.x * 11.0 - time)),
            cos(imageUV.x * 20.0 - time * 1.35 + sin(imageUV.y * 9.0 + time))
          );
          vec2 sampleUV = (imageUV - 0.5) * 0.75 + 0.5 + offset + waves * 0.008;
          vec3 viewColor = texture2D(destination, sampleUV).rgb;
          float edge = min(min(openingUV.x, 1.0 - openingUV.x), min(openingUV.y, 1.0 - openingUV.y));
          float rim = 1.0 - smoothstep(0.0, 0.09, edge);
          float shimmer = 0.5 + 0.5 * sin(imageUV.y * 15.0 + imageUV.x * 8.0 - time * 1.8);
          gl_FragColor = vec4(mix(viewColor, tint, rim * (0.50 + shimmer * 0.23)) + tint * shimmer * 0.035, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    screen.name = `Surface_portail_${image}`;
    screen.visible = false;
    screen.onBeforeRender = () => {
      screen.material.uniforms.time.value = performance.now() / 1000;
    };
    arch.add(screen);
    links.set(screen, { url, tint });
    const info = createPortalInfo(portalInfo[image], asset);
    if (info) {
      arch.add(info.panel);
      surfaces.push({
        face: screen,
        actionAt: () => screen.visible ? { index: 0 } : undefined,
        highlight: index => info.show(index === 0),
      });
    }
    textures.load(asset(`portals/${image}.webp`), texture => {
      texture.colorSpace = SRGBColorSpace;
      screen.material.uniforms.destination.value = texture;
      screen.visible = true;
    });
  }
  const openings = [...links.keys()];
  const travel = new Raycaster();
  const previous = new Vector3();
  const current = new Vector3();
  const direction = new Vector3();
  let tracking = false;
  let navigating = false;

  function resetTraversal() {
    tracking = false;
    navigating = false;
  }

  window.addEventListener('pageshow', resetTraversal);

  function checkTraversal(viewer: Object3D) {
    if (navigating) return;
    viewer.getWorldPosition(current);
    if (tracking) {
      // Test the whole movement segment against the shaped opening.
      direction.subVectors(current, previous);
      const distance = direction.length();
      if (distance > 0) {
        travel.set(previous, direction.multiplyScalar(1 / distance));
        travel.far = distance;
        const hit = travel.intersectObjects(openings, false)[0];
        const destination = hit && links.get(hit.object);
        if (destination) {
          navigating = true;
          navigate(destination.url, destination.tint);
          return;
        }
      }
    }
    previous.copy(current);
    tracking = true;
  }

  return { surfaces, checkTraversal, resetTraversal };
}
