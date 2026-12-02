import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Given, Then, When } from '@cucumber/cucumber';

const emulator = await readFile(new URL('../../../node_modules/iwer/build/iwer.min.js', import.meta.url), 'utf8');

Given('un Quest 3 émulé', async function () {
  await this.page.addInitScript({
    content: emulator + ';(' + (() => {
      const device = new globalThis.IWER.XRDevice(globalThis.IWER.metaQuest3);
      device.installRuntime({ forceInstall: true });
      globalThis.testXRDevice = device;
      const request = navigator.xr.requestSession.bind(navigator.xr);
      const sessions = [];
      globalThis.testXR = sessions;
      navigator.xr.requestSession = async (mode, options) => {
        const session = await request(mode, options);
        const record = { mode, session, ended: false, frames: 0 };
        sessions.push(record);
        session.addEventListener('end', () => { record.ended = true; }, { once: true });
        session.requestAnimationFrame(() => { record.frames++; });
        return session;
      };
    }).toString() + ')();',
  });
});

When('j’entre en VR', async function () {
  // The next step waits for the XR frame. Entering VR does not navigate.
  await this.page.getByRole('button', { name: 'Entrer en VR' }).click({ noWaitAfter: true });
});

async function waitForSession(page, count) {
  await page.waitForFunction(expected => {
    const latest = globalThis.testXR?.at(-1);
    const status = document.querySelector('#status');
    const button = document.querySelector('#enter');
    return globalThis.testXR?.length === expected
      && latest.mode === 'immersive-vr' && latest.frames && !latest.ended
      && (latest.session.renderState.baseLayer || latest.session.renderState.layers?.length)
      && status.hidden && button.disabled && button.textContent === 'Entrer en VR';
  }, count, { timeout: 70_000 });
}

Then('une session VR immersive s’ouvre', async function () {
  await waitForSession(this.page, 1);
  assert(await this.page.locator('#reticle').isHidden());
});

When('je quitte la session VR', async function () {
  await this.page.evaluate(() => globalThis.testXR.at(-1).session.end());
  await this.page.waitForFunction(() => globalThis.testXR.at(-1).ended);
  await this.page.locator('#reticle').waitFor({ state: 'visible' });
});

Then('une nouvelle session VR immersive s’ouvre', async function () {
  await waitForSession(this.page, 2);
  assert(await this.page.locator('#reticle').isHidden());
  assert(await this.page.evaluate(() => globalThis.testXR[0].ended));
});

When('le navigateur refuse l’ouverture de la VR', async function () {
  await this.page.evaluate(() => {
    navigator.xr.requestSession = async () => { throw new DOMException('Demande refusée', 'NotAllowedError'); };
  });
  await this.page.getByRole('button', { name: 'Entrer en VR' }).click();
});

Then('un message s’affiche et je peux réessayer', async function () {
  await this.page.getByText('Impossible de démarrer la VR. Réessaie depuis la vue normale.').waitFor();
  assert(await this.page.getByRole('button', { name: 'Entrer en VR' }).isEnabled());
  assert(await this.page.getByRole('button', { name: 'Retour au parvis' }).isEnabled());
});
