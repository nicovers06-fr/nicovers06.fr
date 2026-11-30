import type { World } from '@iwsdk/core';

export async function configureVrEntry(world: World, button: HTMLButtonElement, status: HTMLElement) {
  const supportsVR = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false);
  if (!supportsVR) {
    button.title = 'Disponible dans un navigateur WebXR compatible, en HTTPS.';
    return;
  }

  const { renderer, scene } = world;
  // IWSDK enables multiview by default. Use a pass per eye to avoid the
  // multiview-specific shaders and framebuffer path on Quest.
  const hasExtension = renderer.extensions.has.bind(renderer.extensions);
  renderer.extensions.has = (name) => name !== 'OCULUS_multiview' && hasExtension(name);
  renderer.xr.setFramebufferScaleFactor(.75);

  let firstFrameDeadline: number | undefined;
  const waitingForFrame = () => firstFrameDeadline !== undefined;
  function finish(message?: string) {
    window.clearTimeout(firstFrameDeadline);
    firstFrameDeadline = undefined;
    button.textContent = 'Entrer en VR';
    button.disabled = renderer.xr.isPresenting;
    status.hidden = !message;
    if (message) status.textContent = message;
  }

  const afterRender = scene.onAfterRender;
  scene.onAfterRender = function (...args) {
    afterRender.apply(this, args);
    if (!waitingForFrame()) return;
    if (renderer.xr.isPresenting) {
      if (renderer.xr.getCamera().cameras.length === 2 && renderer.info.render.triangles > 0) {
        finish();
      }
    } else if (!world.sessionRequestPending) {
      finish('Impossible de démarrer la VR. Réessaie depuis la vue normale.');
    }
  };

  renderer.xr.addEventListener('sessionend', () => {
    if (waitingForFrame()) {
      finish('La session VR s’est fermée avant la première image.');
    } else {
      button.disabled = false;
    }
  });

  button.disabled = false;
  button.addEventListener('click', () => {
    if (waitingForFrame() || renderer.xr.isPresenting) return;
    if (document.pointerLockElement) document.exitPointerLock();
    button.disabled = true;
    button.textContent = 'Ouverture de la VR…';
    status.textContent = 'Préparation de la première image VR…';
    status.hidden = false;
    firstFrameDeadline = window.setTimeout(() => {
      finish('La première image VR n’a pas pu être affichée. Réessaie depuis la vue normale.');
      void renderer.xr.getSession()?.end().catch(console.error);
    }, 40_000);
    world.launchXR();
  });
}
