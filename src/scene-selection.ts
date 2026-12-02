import { Camera, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D, Raycaster, Vector2, Vector3 } from 'three';
import type { WebXRManager } from 'three';
import { indexSelectionColliders } from './selection-colliders';
import type { SelectionSurface } from './selection-surface';

const reach = 3;

export function mountSelection(
  canvas: HTMLCanvasElement,
  camera: Camera,
  landscape: Group,
  surfaces: SelectionSurface[],
  xr: WebXRManager,
  xrOrigin: Group,
) {
  const reticle = document.querySelector<HTMLElement>('#reticle')!;
  const ray = new Raycaster(undefined, undefined, 0, reach);
  ray.firstHitOnly = true;
  const center = new Vector2();

  const byFace = new Map<Object3D, SelectionSurface>(surfaces.map(surface => [surface.face, surface]));
  const faces = [...byFace.keys()];
  const occluder = indexSelectionColliders(landscape, new Set(faces));
  const beamGeometry = new CylinderGeometry(.0018, .0028, 1, 6)
    .translate(0, .5, 0).rotateX(-Math.PI / 2);
  function createBeam(hand: string) {
    const mesh = new Mesh(beamGeometry, new MeshBasicMaterial({ color: 0xfff9e7, depthWrite: false }));
    mesh.name = `Rayon VR · ${hand}`;
    mesh.visible = false;
    landscape.add(mesh);
    return mesh;
  }
  const beams = { left: createBeam('gauche'), right: createBeam('droite') };
  const beamVector = new Vector3();
  const negativeZ = new Vector3(0, 0, -1);
  function hideBeams() {
    beams.left.visible = false;
    beams.right.visible = false;
  }
  function highlight(hit?: ReturnType<typeof target>) {
    for (const surface of surfaces) {
      surface.highlight(hit?.surface === surface ? hit.index : undefined);
    }
  }

  function target(beam?: ReturnType<typeof createBeam>) {
    ray.far = reach;
    const hit = ray.intersectObjects(faces, false)[0];
    const surface = hit && byFace.get(hit.object);
    const action = hit?.uv && surface?.actionAt(hit.uv);
    if (!action && !beam) return;
    const blocker = occluder(ray, hit ? Math.max(0, hit.distance - .001) : reach);
    if (beam) {
      const nearest = blocker ?? hit;
      beam.visible = nearest !== undefined;
      if (nearest) {
        landscape.worldToLocal(beam.position.copy(ray.ray.origin));
        landscape.worldToLocal(beamVector.copy(nearest.point)).sub(beam.position);
        beam.scale.z = beamVector.length();
        beam.quaternion.setFromUnitVectors(negativeZ, beamVector.normalize());
        beam.material.color.set(action?.activate && !blocker ? 0xb6e582 : 0xfff9e7);
      }
    }
    if (!blocker && surface && action) return { surface, ...action };
  }

  function flatTarget() {
    if (xr.isPresenting) return;
    camera.updateWorldMatrix(true, false);
    ray.setFromCamera(center, camera);
    return target();
  }

  const controllerMatrix = new Matrix4();
  function controllerTarget(frame: XRFrame, source: XRInputSource, beam?: ReturnType<typeof createBeam>) {
    if (source.targetRayMode !== 'tracked-pointer' || !source.gamepad || source.hand) return;
    const space = xr.getReferenceSpace();
    const pose = space && frame.getPose(source.targetRaySpace, space);
    if (!pose) return;
    xrOrigin.updateWorldMatrix(true, false);
    controllerMatrix.fromArray(pose.transform.matrix).premultiply(xrOrigin.matrixWorld);
    ray.ray.origin.setFromMatrixPosition(controllerMatrix);
    ray.ray.direction.copy(negativeZ).transformDirection(controllerMatrix);
    return target(beam);
  }

  let press: { id: number; x: number; y: number } | undefined;
  canvas.addEventListener('pointerdown', (event) => {
    if (xr.isPresenting || !event.isPrimary || (event.pointerType === 'mouse' && document.pointerLockElement !== canvas)) {
      press = undefined;
    } else if (event.button === 0) {
      press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' && press?.id === event.pointerId
      && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 4) press = undefined;
  });
  const clearPress = () => { press = undefined; };
  canvas.addEventListener('pointercancel', clearPress);
  window.addEventListener('blur', clearPress);
  canvas.addEventListener('pointerup', (event) => {
    const start = press;
    clearPress();
    if (event.defaultPrevented || !start || start.id !== event.pointerId || event.button !== 0
      || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) return;
    flatTarget()?.activate?.();
  });

  const onSelect = (event: XRInputSourceEvent) => {
    if (!xr.isPresenting) return;
    const { handedness } = event.inputSource;
    controllerTarget(event.frame, event.inputSource)?.activate?.(
      handedness === 'left' || handedness === 'right' ? handedness : undefined,
    );
  };
  let session: XRSession | null = null;
  let nextCheck = 0;
  xr.addEventListener('sessionstart', () => {
    session = xr.getSession();
    session?.addEventListener('select', onSelect);
    clearPress();
    nextCheck = 0;
    reticle.hidden = true;
    reticle.classList.remove('is-targeting');
    highlight();
  });
  xr.addEventListener('sessionend', () => {
    session?.removeEventListener('select', onSelect);
    session = null;
    reticle.hidden = false;
    hideBeams();
    nextCheck = 0;
    highlight();
  });
  function update() {
    if (!xr.isPresenting && reticle.hidden) reticle.hidden = false;
    if (xr.isPresenting) {
      hideBeams();
      const frame = xr.getFrame();
      let hit: ReturnType<typeof target>;
      if (frame && session) {
        for (const source of session.inputSources) {
          const hand = source.handedness;
          if (hand !== 'left' && hand !== 'right') continue;
          const targetHit = controllerTarget(frame, source, beams[hand]);
          hit ??= targetHit;
        }
      }
      highlight(hit);
      return;
    }
    const now = performance.now();
    if (now < nextCheck) return;
    nextCheck = now + 100;
    const link = flatTarget();
    reticle.classList.toggle('is-targeting', Boolean(link?.activate));
    highlight(link);
  }
  return { update, hasFlatTarget: () => Boolean(flatTarget()?.activate) };
}
