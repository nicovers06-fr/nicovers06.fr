import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';

const fixtures = {
  'l’escalier du belvédère': { position: [1.7, .69, -10.65] },
  'la vitre du chalet': { position: [-7.3, .905, -8.3], limit: 9.26 },
  'le côté ouest de la cascade': { position: [-3, .46, -27], limit: 29.33, minimumApproach: 28.7 },
  'le côté est de la cascade': { position: [14, .88, -27], limit: 29.33, minimumApproach: 28.7 },
  'le pied des montagnes': { position: [17, .211, -41.3], limit: 43.1 },
};

Given(/^un départ devant « (.+) »$/, async function (name) {
  this.terrain = fixtures[name];
  assert(this.terrain);
  await this.page.route('**/assets/spawn.json', route => route.fulfill({ json: { position: this.terrain.position } }));
});

async function forwardTrace(page, maxFrames, destination) {
  await page.locator('#scene').evaluate(scene => scene.useManualVisitFrames());
  await page.keyboard.down('ArrowUp');
  try {
    return await page.locator('#scene').evaluate((scene, { maxFrames, destination }) => {
      const start = scene.readPlayerPose().position;
      let position = start;
      let maxStride = 0;
      let minHeight = start[1];
      for (let frame = 0; frame < maxFrames && -position[2] < destination; frame++) {
        scene.stepVisit(1 / 60);
        const next = scene.readPlayerPose().position;
        maxStride = Math.max(maxStride, Math.hypot(next[0] - position[0], next[2] - position[2]));
        minHeight = Math.min(minHeight, next[1]);
        position = next;
      }
      return { position, start, maxStride, minHeight };
    }, { maxFrames, destination });
  } finally {
    await page.keyboard.up('ArrowUp');
  }
}

When('je monte les marches en avançant normalement', async function () {
  this.trace = await forwardTrace(this.page, 190, 17.1);
});

Then('je retrouve le dallage sans bond en avant', function () {
  assert(this.trace.position[2] <= -17.1 && this.trace.position[1] > 3, `Le joueur doit atteindre la terrasse · ${this.trace.position}`);
  assert(this.trace.maxStride <= .095, `Un pas horizontal dépasse la vitesse de marche · ${this.trace.maxStride}`);
});

When('je maintiens la commande pour avancer vers l’obstacle', async function () {
  this.trace = await forwardTrace(this.page, 95, this.terrain.limit + 1);
});

Then('je reste de ce côté sans traverser ni tomber', function () {
  const { position, start, minHeight } = this.trace;
  assert(position[2] < start[2] - .12, `Le joueur doit pouvoir s’approcher · ${position}`);
  assert(-position[2] < this.terrain.limit + .03, `Le joueur a traversé l’obstacle · ${position}`);
  if (this.terrain.minimumApproach !== undefined) {
    assert(-position[2] >= this.terrain.minimumApproach, `Le joueur doit atteindre la limite de la cascade · ${position}`);
  }
  assert(minHeight > -.5, `Le joueur a perdu le sol · ${minHeight}`);
});
