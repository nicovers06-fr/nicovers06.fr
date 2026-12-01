import { Camera, Group, Matrix4, Raycaster, Vector2 } from 'three';
import type { WebXRManager } from 'three';
import type { mountProfileSign } from './profile';

const reach = 3;

export function mountSelection(
  canvas: HTMLCanvasElement,
  camera: Camera,
  landscape: Group,
  sign: ReturnType<typeof mountProfileSign>,
  xr: WebXRManager,
  xrOrigin: Group,
) {
  const reticle = document.querySelector<HTMLElement>('#reticle')!;
  const ray = new Raycaster(undefined, undefined, 0, reach);
  const center = new Vector2();

  function target() {
    if (!sign) return;
    ray.far = reach;
    const hit = ray.intersectObject(sign.face, false)[0];
    const link = hit?.uv && sign.linkAt(hit.uv);
    if (!link) return;
    // Only geometry nearer than the clickable surface can occlude it.
    ray.far = hit.distance - .001;
    if (ray.intersectObject(landscape, true).length) return;
    return link;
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

  function openLink(link: ReturnType<typeof target>) {
    if (link) window.open(link.href, '_blank', 'noopener,noreferrer');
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
    if (!start || start.id !== event.pointerId || event.button !== 0
      || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) return;
    openLink(flatTarget());
  });

  const onSelect = (event: XRInputSourceEvent) => {
    if (xr.isPresenting) openLink(controllerTarget(event.frame, event.inputSource));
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
    sign?.highlight();
  });
  xr.addEventListener('sessionend', () => {
    session?.removeEventListener('select', onSelect);
    session = null;
    reticle.hidden = false;
    nextCheck = 0;
    sign?.highlight();
  });
  return () => {
    if (!xr.isPresenting && reticle.hidden) reticle.hidden = false;
    const now = performance.now();
    if (now < nextCheck) return;
    nextCheck = now + 100;
    if (xr.isPresenting) {
      const frame = xr.getFrame();
      let index: number | undefined;
      if (frame && session) {
        for (const source of session.inputSources) {
          index = controllerTarget(frame, source)?.index;
          if (index !== undefined) break;
        }
      }
      sign?.highlight(index);
      return;
    }
    const link = flatTarget();
    reticle.classList.toggle('is-targeting', Boolean(link));
    sign?.highlight(link?.index);
  };
}
