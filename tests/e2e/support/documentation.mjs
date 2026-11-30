import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';

Given('j’ouvre l’index de la documentation', async function () {
  await this.page.setViewportSize({ width: 1200, height: 800 });
  await this.page.goto('/docs/');
  await this.page.getByRole('heading', { name: 'Documentation de Portfolio XR' }).waitFor();
});

When('je suis le lien de la spécification de la visite vers l’ADR sur le spawn', async function () {
  const main = this.page.getByRole('main');
  await main.getByRole('link', { name: 'Visite et locomotion' }).click();
  await main.getByRole('link', { name: 'ADR sur le spawn et les collisions' }).click();
  assert.equal(await this.page.locator('nav [aria-current="page"]').count(), 1);
  assert.match(await this.page.locator('nav [aria-current="page"]').textContent(), /ADR 0003/);
});

Then('le diagramme d’initialisation est visible', async function () {
  const image = this.page.getByRole('img', { name: 'Initialisation du spawn' });
  await image.waitFor({ state: 'visible' });
  assert(await image.evaluate(element => element.complete && element.naturalWidth > 0));
  assert(await this.page.getByRole('button', { name: 'Recentrer' }).isVisible());
});

When('j’utilise les boutons et la molette du diagramme', async function () {
  const page = this.page;
  const zoom = page.locator('[data-zoom]');
  await page.getByRole('button', { name: 'Zoomer', exact: true }).click();
  assert.equal(await zoom.textContent(), '125 %');
  await page.getByRole('button', { name: 'Dézoomer' }).click();
  assert.equal(await zoom.textContent(), '100 %');

  const view = page.getByRole('region', { name: 'Initialisation du spawn' });
  await view.scrollIntoViewIfNeeded();
  const bounds = await view.boundingBox();
  assert(bounds);
  await page.mouse.move(bounds.x + bounds.width * .4, bounds.y + bounds.height * .4);
  await page.mouse.wheel(0, -120);
});

Then('le pourcentage de zoom suit les commandes', async function () {
  await this.page.waitForFunction(() => document.querySelector('[data-zoom]').value === '114 %');
});

When('je déplace le diagramme à la souris puis au clavier', async function () {
  const page = this.page;
  const view = page.getByRole('region', { name: 'Initialisation du spawn' });
  const image = view.getByRole('img');
  const transform = () => image.evaluate(element => element.style.transform);
  const baseline = await transform();
  const bounds = await view.boundingBox();
  assert(bounds);
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 35, y + 25, { steps: 4 });
  await page.mouse.up();
  const dragged = await transform();
  assert.notEqual(dragged, baseline);
  await page.mouse.move(x, y);
  assert.equal(await transform(), dragged);
  await view.focus();
  await view.press('ArrowRight');
  assert.notEqual(await transform(), dragged);
  await view.press('Home');
  assert.equal(await transform(), 'translate(0px, 0px) scale(1)');
  await view.press('+');
  assert.equal(await page.locator('[data-zoom]').textContent(), '125 %');
  await view.press('-');
  assert.equal(await page.locator('[data-zoom]').textContent(), '100 %');
  await view.press('ArrowDown');
  assert.notEqual(await transform(), 'translate(0px, 0px) scale(1)');
  await page.getByRole('button', { name: 'Recentrer' }).click();
});

Then('je peux le recentrer à 100 %', async function () {
  assert.equal(await this.page.locator('[data-zoom]').textContent(), '100 %');
  const image = this.page.getByRole('img', { name: 'Initialisation du spawn' });
  assert.equal(await image.evaluate(element => element.style.transform), 'translate(0px, 0px) scale(1)');
});

When('j’ouvre directement l’ADR dans une fenêtre étroite', async function () {
  await this.page.setViewportSize({ width: 375, height: 680 });
  await this.page.goto('/docs/adrs/0003-spawn-et-collisions.html');
  await this.page.getByRole('heading', { name: 'ADR 0003 · Spawn et surfaces de locomotion' }).waitFor();
});

When('je retourne à l’index puis à la visite', async function () {
  await this.page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Documentation de Portfolio XR' }).click();
  await this.page.getByRole('link', { name: /Ouvrir la visite/ }).click();
});
