import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';

export async function waitForVisit(page) {
  await page.waitForFunction(() => {
    const state = document.querySelector('#status');
    return state.hidden || state.textContent.startsWith('Impossible de charger la vallée');
  }, undefined, { timeout: 80_000 });
  assert(await page.locator('#status').isHidden(), await page.locator('#status').textContent());
  assert(await page.locator('#controls').isVisible());
  assert(await page.getByRole('button', { name: 'Retour au parvis' }).isEnabled());
}

const readPose = (page) => page.locator('#scene').evaluate(scene => scene.readPlayerPose());

Given('un affichage de recette sans rendu continu', async function () {
  await this.page.addInitScript(() => {
    window.__IWSDK_RENDER_MODE = 'on-demand';
  });
});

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
  const spawn = await this.page.evaluate(async () => (await (await fetch('/assets/spawn.json')).json()).position);
  this.initialPose = await readPose(this.page);
  assert(this.initialPose.position.every((coordinate, index) => Math.abs(coordinate - spawn[index]) < .07),
    'Le joueur doit apparaître au centre du parvis');
  await this.page.keyboard.down('ArrowUp');
  try {
    this.movedPose = await advanceUntil(this.page, 2, this.initialPose.position[2] - .5, -1);
  } finally {
    await this.page.keyboard.up('ArrowUp');
  }
});

Then('le joueur avance vers le sentier', function () {
  const [startX, , startZ] = this.initialPose.position;
  const [movedX, , movedZ] = this.movedPose.position;
  assert(movedZ < startZ - .5 && Math.abs(movedX - startX) < .25,
    'Le joueur doit avancer vers le sentier dans l’axe de départ');
});

When('je clique sur « Retour au parvis »', async function () {
  await this.page.getByRole('button', { name: 'Retour au parvis' }).click();
});

Then('je retrouve la vue d’arrivée', async function () {
  const restored = await readPose(this.page);
  assert(restored.position.every((coordinate, index) => Math.abs(coordinate - this.initialPose.position[index]) < .07),
    'Le retour doit restaurer le point de départ');
  assert(restored.forward.every((coordinate, index) => Math.abs(coordinate - this.initialPose.forward[index]) < .01),
    'Le retour doit restaurer l’orientation initiale');
});

Given('un départ sur le chemin qui mène au pont', async function () {
  await this.page.route('**/assets/spawn.json', route =>
    route.fulfill({ json: { position: [.48, .20, -5.45] } }));
});

function advanceUntil(page, axis, target, direction, delta = .05) {
  return page.locator('#scene').evaluate((scene, { axis, target, direction, delta }) => {
    let pose = scene.readPlayerPose();
    for (let frame = 0; frame < Math.ceil(8 / delta) && (pose.position[axis] - target) * direction < 0; frame++) {
      scene.stepVisit(delta);
      pose = scene.readPlayerPose();
      if (pose.position[1] < -.30) throw new Error('Le joueur est tombé dans le ravin');
    }
    return pose;
  }, { axis, target, direction, delta });
}

async function reachBank(page, key, target, direction) {
  await page.keyboard.down(key);
  try {
    return await advanceUntil(page, 0, target, direction);
  } finally {
    await page.keyboard.up(key);
  }
}

When('je traverse le pont jusqu’à l’autre rive', async function () {
  // With the default view facing north, moving right follows the bridge east.
  this.bankPose = await reachBank(this.page, 'ArrowRight', 16.9, 1);
});

Then('j’atteins la rive opposée', function () {
  const [x, y, z] = this.bankPose.position;
  assert(x >= 16.9 && y > -.30 && Math.abs(z + 5.45) < .20);
});

When('je retraverse le pont vers le sentier', async function () {
  this.bankPose = await reachBank(this.page, 'ArrowLeft', .65, -1);
});

Then('je retrouve la rive du parvis', function () {
  const [x, y, z] = this.bankPose.position;
  assert(x <= .65 && y > -.30 && Math.abs(z + 5.45) < .20);
});

const accessCases = {
  'le parvis côté sentier': { axis: 2, lower: 2.70, upper: 4.35, direction: -1, out: 'ArrowUp', back: 'ArrowDown' },
  'le parvis côté ouest': { axis: 0, lower: -9.10, upper: -7.3, direction: -1, out: 'ArrowLeft', back: 'ArrowRight' },
  'le belvédère des portails': { start: [1.7, 3.075, -18.1], axis: 2, lower: -14.73, upper: -17.2, direction: 1, out: 'ArrowDown', back: 'ArrowUp' },
  'la terrasse du chalet': { start: [-6.9, .905, -8.15], axis: 2, lower: -6.10, upper: -8.1, direction: 1, out: 'ArrowDown', back: 'ArrowUp' },
};

Given(/^un départ pour tester « (.+) »$/, async function (name) {
  this.access = accessCases[name];
  assert(this.access, `Accès inconnu dans le scénario · ${name}`);
  if (this.access.start) {
    await this.page.route('**/assets/spawn.json', route => route.fulfill({ json: { position: this.access.start } }));
  }
});

async function walkAt60Hz(page, key, axis, target, direction) {
  await page.keyboard.down(key);
  try {
    return await advanceUntil(page, axis, target, direction, 1 / 60);
  } finally {
    await page.keyboard.up(key);
  }
}

When('je quitte le dallage avec des pas de simulation à 60 images par seconde', async function () {
  const { out, axis, lower, direction } = this.access;
  this.plazaPose = await readPose(this.page);
  const pose = await walkAt60Hz(this.page, out, axis, lower, direction);
  assert((pose.position[axis] - lower) * direction >= 0, `La descente est bloquée à ${pose.position}`);
  assert(this.plazaPose.position[1] - pose.position[1] > .12, 'Le joueur doit quitter le dallage avant de remonter');
});

When('je reviens à pied sur le dallage', async function () {
  const { back, axis, upper, direction } = this.access;
  this.upperPose = await walkAt60Hz(this.page, back, axis, upper, -direction);
});

Then('je retrouve la surface de départ', function () {
  const { axis, upper, direction } = this.access;
  const { position } = this.upperPose;
  assert((position[axis] - upper) * -direction >= 0, `La remontée est bloquée à ${position}`);
  assert(Math.abs(position[1] - this.plazaPose.position[1]) < .08,
    `Le joueur doit retrouver la hauteur du dallage · ${position}`);
});
