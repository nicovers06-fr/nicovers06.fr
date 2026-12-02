import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { waitForVisit } from './visite.mjs';

const starts = {
  'Monopoly City': [-1.955, 3.057, -23.21],
  Nocturne: [1.7, 3.057, -25.32],
  'Chess XR': [5.355, 3.057, -23.21],
};

Given(/^je me tiens devant le portail (.+)$/, async function (portal) {
  await this.page.route('**/assets/spawn.json', route => route.fulfill({ json: { position: starts[portal] } }));
  await this.page.exposeFunction('recordPortalTransition', () => { this.transitionVisible = true; });
  await this.page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const panel = document.querySelector('#portal-transition');
    if (!panel) return;
    new MutationObserver(() => {
      if (!panel.hidden) void globalThis.recordPortalTransition();
    }).observe(panel, { attributeFilter: ['hidden'] });
  }));
  await this.page.route(/^https:\/\/(?:monopoly-xr\.nicovers06\.fr|chess-xr\.nicovers06\.fr|vrchat\.com)\//,
    route => route.fulfill({ status: 200, body: 'Destination du portail' }));
  await this.page.goto('/');
  await waitForVisit(this.page);
  assert(await this.page.locator('#scene').isVisible());
});

When('je traverse le portail', async function () {
  await this.page.keyboard.down('ArrowUp');
});

Then(/^je suis redirigé vers (https:\/\/\S+)$/, async function (destination) {
  try {
    await this.page.waitForURL(destination, { timeout: 10_000 });
    assert(this.transitionVisible, 'Le chargement doit être visible au départ de la navigation');
  } finally {
    await this.page.keyboard.up('ArrowUp');
  }
});

When('je traverse le portail en avançant dans mon espace VR', async function () {
  await this.page.waitForFunction(() => {
    const xr = globalThis.testXR?.at(-1);
    return xr?.mode === 'immersive-vr' && xr.frames;
  }, undefined, { timeout: 70_000 });
  await this.page.evaluate(() => {
    const device = globalThis.testXRDevice;
    const session = globalThis.testXR.at(-1).session;
    let frames = 0;
    function advance() {
      if (++frames > 24) return;
      device.position.z -= .05;
      session.requestAnimationFrame(advance);
    }
    session.requestAnimationFrame(advance);
  });
});
