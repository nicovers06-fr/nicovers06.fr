import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { PNG } from 'pngjs';

export async function waitForVisit(page) {
  await page.waitForFunction(() => {
    const state = document.querySelector('#status');
    return state.hidden || state.textContent.startsWith('Impossible de charger la vallée');
  }, undefined, { timeout: 80_000 });
  assert(await page.locator('#status').isHidden(), await page.locator('#status').textContent());
  assert(await page.locator('#controls').isVisible());
  assert(await page.getByRole('button', { name: 'Retour au parvis' }).isEnabled());
}

async function viewOfValley(page) {
  const bounds = await page.locator('#scene canvas').boundingBox();
  assert(bounds, 'La scène doit être visible');
  return PNG.sync.read(await page.screenshot({
    timeout: 65_000,
    clip: {
      x: Math.floor(bounds.width * .27),
      y: Math.floor(bounds.height * .27),
      width: Math.floor(bounds.width * .46),
      height: Math.floor(bounds.height * .51),
    },
  }));
}

function changedPixels(first, second) {
  assert.equal(first.width, second.width);
  assert.equal(first.height, second.height);
  let changes = 0;
  for (let i = 0; i < first.data.length; i += 4) {
    const distance = Math.max(...[0, 1, 2].map(channel => Math.abs(first.data[i + channel] - second.data[i + channel])));
    if (distance > 24) changes++;
  }
  return changes / (first.width * first.height);
}

Given('la VR immersive est indisponible', async function () {
  await this.page.addInitScript(() => Object.defineProperty(navigator, 'xr', {
    configurable: true,
    value: undefined,
  }));
});

Given('la vallée ne peut pas être chargée', async function () {
  await this.page.route('**/assets/vallee.glb', route => route.fulfill({ status: 503 }));
});

When('j’ouvre la page d’accueil', async function () {
  await this.page.goto('/');
});

Given('j’ouvre la visite sur ordinateur', async function () {
  await this.page.goto('/');
  await waitForVisit(this.page);
});

Then('la scène est utilisable et le bouton VR est désactivé', async function () {
  await waitForVisit(this.page);
  assert(await this.page.getByRole('button', { name: 'Entrer en VR' }).isDisabled());
});

Then('la visite indique que la vallée est indisponible', async function () {
  await this.page.getByText(/^Impossible de charger la vallée/).waitFor();
  assert(await this.page.getByRole('button', { name: 'Retour au parvis' }).isDisabled());
});

When('je rétablis la vallée et rouvre la visite', async function () {
  await this.page.unroute('**/assets/vallee.glb');
  await this.page.reload();
});

Then('la scène est utilisable sur ordinateur', async function () {
  await waitForVisit(this.page);
});

When('j’avance depuis le parvis', async function () {
  this.initialView = await viewOfValley(this.page);
  await this.page.keyboard.down('ArrowUp');
  try {
    for (let frame = 0; frame < 8; frame++) {
      this.movedView = await viewOfValley(this.page);
      if (changedPixels(this.initialView, this.movedView) > .15) break;
    }
  } finally {
    await this.page.keyboard.up('ArrowUp');
  }
});

Then('le paysage se rapproche à l’écran', function () {
  assert(changedPixels(this.initialView, this.movedView) > .15, 'La marche doit modifier visiblement la vue initiale');
});

When('je clique sur « Retour au parvis »', async function () {
  await this.page.getByRole('button', { name: 'Retour au parvis' }).click();
});

Then('je retrouve la vue d’arrivée', async function () {
  const restored = await viewOfValley(this.page);
  assert(changedPixels(this.initialView, restored) < .10, 'Le retour doit restaurer le cadrage initial');
});
