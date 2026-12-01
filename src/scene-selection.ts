import { Camera, Group, Matrix4, Object3D, Raycaster, Vector2 } from 'three';
import type { WebXRManager } from 'three';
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
  const center = new Vector2();

  const byFace = new Map<Object3D, SelectionSurface>(surfaces.map(surface => [surface.face, surface]));
  const faces = [...byFace.keys()];
  function highlight(hit?: ReturnType<typeof target>) {
    for (const surface of surfaces) {
      surface.highlight(hit?.surface === surface ? hit.index : undefined);
    }
  }

  function target() {
    ray.far = reach;
    const hit = ray.intersectObjects(faces, false)[0];
    const surface = hit && byFace.get(hit.object);
    const action = hit?.uv && surface?.actionAt(hit.uv);
    if (!action) return;
    ray.far = hit.distance - .001;
    if (ray.intersectObject(landscape, true).length) return;
    return { surface, ...action };
  }

  function flatTarget() {
    if (xr.isPresenting) return;
    camera.updateWorldMatrix(true, false);
    ray.setFromCamera(center, camera);
    return target();
  }

  const controllerMatrix = new Matrix4();
  function controllerTarget(frame: XRFrame, source: XRInputSource) {
    if (source.targetRayMode !== 'tracked-pointer' || !source.gamepad || source.hand) return;
    const space = xr.getReferenceSpace();
    const pose = space && frame.getPose(source.targetRaySpace, space);
    if (!pose) return;
    xrOrigin.updateWorldMatrix(true, false);
    controllerMatrix.fromArray(pose.transform.matrix).premultiply(xrOrigin.matrixWorld);
    ray.ray.origin.setFromMatrixPosition(controllerMatrix);
    ray.ray.direction.set(0, 0, -1).transformDirection(controllerMatrix);
    return target();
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
    flatTarget()?.activate();
  });

  const onSelect = (event: XRInputSourceEvent) => {
    if (!xr.isPresenting) return;
    const { handedness } = event.inputSource;
    controllerTarget(event.frame, event.inputSource)?.activate(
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
    nextCheck = 0;
    highlight();
  });
  function update() {
    if (!xr.isPresenting && reticle.hidden) reticle.hidden = false;
    const now = performance.now();
    if (now < nextCheck) return;
    nextCheck = now + 100;
    if (xr.isPresenting) {
      const frame = xr.getFrame();
      let hit: ReturnType<typeof target>;
      if (frame && session) {
        for (const source of session.inputSources) {
          hit = controllerTarget(frame, source);
          if (hit) break;
        }
      }
      highlight(hit);
      return;
    }
    const link = flatTarget();
    reticle.classList.toggle('is-targeting', Boolean(link));
    highlight(link);
  }
  return { update, hasFlatTarget: () => Boolean(flatTarget()) };
}
