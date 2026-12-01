import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { waitForVisit } from './visite.mjs';

const anchor = { x: 125, y: 270, id: 1 };
const slide = { x: 253, y: 140, id: 1 };
const lookAnchor = { x: 240, y: 394, id: 2 };
const lookSlide = { x: 348, y: 290, id: 2 };
const move = '#move-joystick';
const look = '#look-joystick';
const pose = (page) => page.locator('#scene').evaluate(scene => scene.readPlayerPose());
const readPose = (page) => page.locator('#scene').evaluate(scene => scene.readPlayerPose().position);
const advance = (page, frames) => page.locator('#scene').evaluate((scene, frames) => {
  for (let i = 0; i < frames; i++) scene.stepVisit(1 / 60);
  return scene.readPlayerPose().position;
}, frames);

Given('j’ouvre la visite sur mobile', async function () {
  await this.page.addInitScript(() => Object.defineProperty(navigator, 'xr', {
    configurable: true,
    value: { isSessionSupported: async (mode) => mode === 'immersive-ar' },
  }));
  await this.page.goto('/');
  await waitForVisit(this.page);
  assert(await this.page.locator('#enter').isHidden());
  await this.page.locator('#scene').evaluate(scene => scene.useManualVisitFrames());
  assert(await this.page.getByText('Glissez à gauche pour vous déplacer, à droite pour regarder. Touchez pour interagir.').isVisible());
});

When('je touche la scène sans glisser', async function () {
  this.touch = await this.context.newCDPSession(this.page);
  assert(await this.page.locator(move).isHidden());
  await this.page.touchscreen.tap(anchor.x, anchor.y);
  assert(await this.page.locator(move).isHidden());
  this.start = await readPose(this.page);
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [anchor] });
});

Then('le joystick reste invisible', async function () {
  assert(await this.page.locator(move).isHidden());
  const [x, , z] = await advance(this.page, 8);
  assert(Math.hypot(x - this.start[0], z - this.start[2]) < .05);
});

When('je fais glisser mon doigt au-delà du cercle du joystick', async function () {
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [slide] });
});

Then('le joystick est centré sur mon point de départ et son bouton reste dans le cercle', async function () {
  const baseLocator = this.page.locator(move);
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
  assert(await this.page.locator(look).isHidden());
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
  await this.page.locator(move).waitFor({ state: 'hidden' });
  const before = await readPose(this.page);
  const after = await advance(this.page, 18);
  assert(Math.hypot(after[0] - before[0], after[2] - before[2]) < .05);
});

When('je glisse depuis la droite vers le haut et la droite', async function () {
  this.touch = await this.context.newCDPSession(this.page);
  this.beforeLook = await pose(this.page);
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [lookAnchor] });
  assert(await this.page.locator(look).isHidden());
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [lookSlide] });
});

Then('seul le joystick droit apparaît et oriente le regard vers la droite et le haut', async function () {
  const control = this.page.locator(look);
  await control.waitFor({ state: 'visible' });
  const bounds = await control.boundingBox();
  assert(bounds && Math.abs(bounds.x + bounds.width / 2 - lookAnchor.x) < 1
    && Math.abs(bounds.y + bounds.height / 2 - lookAnchor.y) < 1);
  assert(await this.page.locator(move).isHidden());
  await advance(this.page, 14);
  this.lookedUp = await pose(this.page);
  assert(this.lookedUp.forward[0] > this.beforeLook.forward[0] + .12);
  assert(this.lookedUp.forward[1] > this.beforeLook.forward[1] + .12);
  assert(Math.hypot(
    this.lookedUp.position[0] - this.beforeLook.position[0],
    this.lookedUp.position[2] - this.beforeLook.position[2],
  ) < .06);
});

When('je glisse dans le sens opposé et franchis le milieu sans relâcher', async function () {
  await this.touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: 135, y: 491, id: lookAnchor.id }],
  });
  await this.page.waitForFunction(() => {
    const thumb = document.querySelector('#look-joystick .joystick-thumb');
    const offset = new DOMMatrix(getComputedStyle(thumb).transform);
    return offset.m41 < 0 && offset.m42 > 0;
  });
});

Then('la caméra tourne vers la gauche et baisse le regard', async function () {
  assert(await this.page.locator(look).isVisible());
  assert(await this.page.locator(move).isHidden());
  await advance(this.page, 18);
  const current = await pose(this.page);
  assert(current.forward[0] < this.lookedUp.forward[0] - .12);
  assert(current.forward[1] < this.lookedUp.forward[1] - .12);
});

When('j’active les deux joysticks avec deux doigts', async function () {
  this.touch = await this.context.newCDPSession(this.page);
  this.beforeLook = await pose(this.page);
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [anchor, lookAnchor] });
  await this.touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...anchor, y: slide.y }, lookSlide] });
});

Then('je peux avancer et orienter le regard en même temps', async function () {
  await this.page.locator(move).waitFor({ state: 'visible' });
  await this.page.locator(look).waitFor({ state: 'visible' });
  await advance(this.page, 16);
  const current = await pose(this.page);
  assert(current.position[2] < this.beforeLook.position[2] - .30);
  assert(current.forward[0] > this.beforeLook.forward[0] + .12);
  assert(current.forward[1] > this.beforeLook.forward[1] + .12);
});

Then('les deux joysticks disparaissent et les commandes s’arrêtent', async function () {
  await this.page.locator(move).waitFor({ state: 'hidden' });
  await this.page.locator(look).waitFor({ state: 'hidden' });
  const before = await pose(this.page);
  await advance(this.page, 16);
  const after = await pose(this.page);
  assert(Math.hypot(after.position[0] - before.position[0], after.position[2] - before.position[2]) < .06);
  assert(before.forward.every((value, i) => Math.abs(value - after.forward[i]) < .001));
});
