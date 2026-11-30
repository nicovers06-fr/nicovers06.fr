import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { waitForVisit } from './visite.mjs';

const anchor = { x: 150, y: 270, id: 1 };
const slide = { x: 280, y: 140, id: 1 };
const readPose = (page) => page.locator('#scene').evaluate(scene => scene.readPlayerPose().position);
const advance = (page, frames) => page.locator('#scene').evaluate((scene, frames) => {
  for (let i = 0; i < frames; i++) scene.stepVisit(1 / 60);
  return scene.readPlayerPose().position;
}, frames);

Given('j’ouvre la visite sur mobile', async function () {
  await this.page.goto('/');
  await waitForVisit(this.page);
  assert(await this.page.getByText('Touchez la scène puis faites glisser pour vous déplacer.').isVisible());
});

When('je touche la scène sans glisser', async function () {
  this.touch = await this.context.newCDPSession(this.page);
  assert(await this.page.locator('#joystick').isHidden());
  await this.page.touchscreen.tap(anchor.x, anchor.y);
  assert(await this.page.locator('#joystick').isHidden());
  this.start = await readPose(this.page);
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [anchor] });
});

Then('le joystick reste invisible', async function () {
  assert(await this.page.locator('#joystick').isHidden());
  const [x, , z] = await advance(this.page, 8);
  assert(Math.hypot(x - this.start[0], z - this.start[2]) < .05);
});

When('je fais glisser mon doigt au-delà du cercle du joystick', async function () {
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [slide] });
});

Then('le joystick est centré sur mon point de départ et son bouton reste dans le cercle', async function () {
  const baseLocator = this.page.locator('#joystick');
  await baseLocator.waitFor({ state: 'visible' });
  const base = await baseLocator.boundingBox();
  const thumb = await baseLocator.locator('.joystick-thumb').boundingBox();
  assert(base && thumb);
  const x = base.x + base.width / 2;
  const y = base.y + base.height / 2;
  const dx = thumb.x + thumb.width / 2 - x;
  const dy = thumb.y + thumb.height / 2 - y;
  assert(Math.abs(x - anchor.x) < 1 && Math.abs(y - anchor.y) < 1);
  assert(base.width === 120 && base.height === 120);
  assert(dx > 0 && dy < 0 && Math.hypot(dx, dy) > 30);
  assert(Math.hypot(dx, dy) + thumb.width / 2 <= base.width / 2);
});

Then('le joueur se déplace dans la direction du geste', async function () {
  const [x, , z] = await advance(this.page, 18);
  assert(x > this.start[0] + .30 && z < this.start[2] - .30, `Déplacement obtenu · ${x}, ${z}`);
});

When('je relâche le joystick', async function () {
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
});

Then('le joystick disparaît et le joueur s’arrête', async function () {
  await this.page.locator('#joystick').waitFor({ state: 'hidden' });
  const before = await readPose(this.page);
  const after = await advance(this.page, 18);
  assert(Math.hypot(after[0] - before[0], after[2] - before[2]) < .05);
});
