import { createSelectionHighlight } from './selection-highlight';
import {
  Box3, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, Matrix3, Mesh, MeshBasicMaterial,
  PlaneGeometry, Raycaster, SRGBColorSpace, Vector3,
} from 'three';
import type { Object3D } from 'three';
import type { World } from '@iwsdk/core';
import type { SelectionHand, SelectionSurface } from './selection-surface';
import { ballRadius, canHole, puttVelocity } from './minigolf-physics';

interface Hole {
  green: Object3D;
  obstacles: Object3D[];
  tee: Vector3;
  cup: Vector3;
  strokes: number;
  completed: boolean;
  surface: SelectionSurface;
  draw(): void;
}

const holesData = [
  { x: -8.13, z: -3.32, boardZ: -2.05 },
  { x: -10.14, z: -.64, boardZ: .68 },
  { x: -8.64, z: 2.03, boardZ: 3.25 },
];

export function mountMiniGolf(world: World, landscape: Group, models: Group) {
  const putter = models.getObjectByName('Putter');
  const ball = models.getObjectByName('Balle');
  const strikingPoint = putter?.getObjectByName('PointDeFrappe');
  if (!putter || !ball || !strikingPoint) return;
  landscape.updateMatrixWorld(true);
  ball.visible = false;
  putter.visible = false;
  landscape.add(ball);
  const xr = world.renderer.xr;
  const verticalRay = new Raycaster(undefined, undefined, 0, 12);
  const sideRay = new Raycaster();
  const down = new Vector3(0, -1, 0);
  const samplePosition = new Vector3();
  const normalMatrix = new Matrix3();
  function ground(object: Object3D, x: number, z: number) {
    verticalRay.set(samplePosition.set(x, 6, z), down);
    return verticalRay.intersectObject(object, true)[0];
  }

  const playArea = new Box3();
  const playerPosition = new Vector3();
  function inPlayArea() {
    const listener = xr.isPresenting ? world.player.head : world.player;
    listener.getWorldPosition(playerPosition);
    return playerPosition.x >= playArea.min.x && playerPosition.x <= playArea.max.x
      && playerPosition.z >= playArea.min.z && playerPosition.z <= playArea.max.z;
  }

  let active: Hole | undefined;
  let attempt = 0;
  let hand: SelectionHand | undefined;
  let previousStrike: Vector3 | undefined;
  let lastStrokeTime = -Infinity;
  let sinking = 0;
  const velocity = new Vector3();
  const strike = new Vector3();
  const candidate = new Vector3();
  const normal = new Vector3();
  const direction = new Vector3();
  const rollAxis = new Vector3();

  function start(hole: Hole, controller?: SelectionHand) {
    if (xr.isPresenting !== Boolean(controller) || !inPlayArea()) return;
    const previousHole = active;
    active = hole;
    attempt++;
    hand = controller;
    if (hand) world.player.gripSpaces[hand].add(putter!);
    previousStrike = undefined;
    sinking = 0;
    velocity.set(0, 0, 0);
    ball!.position.copy(hole.tee);
    ball!.quaternion.identity();
    ball!.visible = true;
    if (hole.completed || previousHole !== hole) hole.strokes = 0;
    hole.completed = false;
    previousHole?.draw();
    hole.draw();
  }

  function disc(x: number, y: number, z: number, radius: number, color: number, green?: Object3D) {
    const point = new Vector3();
    function height(dx: number, dz: number) {
      if (!green) return 0;
      landscape.localToWorld(point.set(x + dx, y, z + dz));
      const hit = ground(green, point.x, point.z);
      return hit ? landscape.worldToLocal(hit.point).y - y : 0;
    }
    const points = [0, height(0, 0), 0];
    const indices = [];
    for (let i = 0; i < 32; i++) {
      const angle = -i * Math.PI / 16;
      const dx = Math.cos(angle) * radius;
      const dz = Math.sin(angle) * radius;
      points.push(dx, height(dx, dz), dz);
      indices.push(0, i + 1, (i + 1) % 32 + 1);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.setIndex(indices);
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    landscape.add(mesh);
    return mesh;
  }

  const terrain = landscape.getObjectByName('Vallée_·_relief,_berges_et_ravin');
  const postMaterial = new MeshBasicMaterial({ color: 0x67432e });
  const holes: Hole[] = [];
  holesData.forEach(({ x, z, boardZ }, i) => {
    const id = `0${i + 1}`;
    const green = landscape.getObjectByName(`Green_·_trou_${id}`);
    const flag = landscape.getObjectByName(`Drapeau_·_trou_${id}`);
    const rim = landscape.getObjectByName(`Margelle_·_trou_${id}`);
    const arch = landscape.getObjectByName(`Obstacle_voûté_·_trou_${id}`);
    if (!green || !flag || !rim) return;
    const teeGround = ground(green, x, z);
    // Meshopt may move the flag node origin. The iron base is the authored cup centre.
    const bases: Mesh[] = [];
    flag.traverse(object => {
      if (object instanceof Mesh && !Array.isArray(object.material)
        && object.material.name === 'Fer patiné') bases.push(object);
    });
    if (!bases.length) return;
    const footprint = new Box3();
    for (const base of bases) footprint.expandByObject(base);
    const cup = footprint.getCenter(new Vector3());
    const cupGround = ground(green, cup.x, cup.z);
    if (!teeGround || !cupGround) return;
    for (const base of bases) base.removeFromParent();

    const cupSurface = landscape.worldToLocal(cupGround.point.clone()).y;
    cup.y = cupGround.point.y + ballRadius;
    const tee = new Vector3(x, teeGround.point.y + ballRadius, z);
    landscape.worldToLocal(tee);
    landscape.worldToLocal(cup);
    disc(cup.x, cupSurface, cup.z, .123, 0xe9e3cb, green).translateY(.005);
    const opening = disc(cup.x, cupSurface, cup.z, .105, 0x202827, green);
    opening.name = `Mini-golf · trou ${id}`;
    opening.translateY(.007);
    disc(tee.x, tee.y - ballRadius + .006, tee.z, .058, 0xd9c378);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const face = new Mesh(new PlaneGeometry(.90, .45), new MeshBasicMaterial({ map: texture }));
    face.name = `Mini-golf · commande du trou ${id}`;
    const boardX = x + .3;
    const floor = (terrain && ground(terrain, boardX, boardZ)?.point.y) ?? tee.y - ballRadius;
    face.position.set(boardX, floor + .77, boardZ);
    face.rotation.y = Math.PI / 2;
    landscape.add(face);
    const post = new Mesh(new PlaneGeometry(.09, .64), postMaterial);
    post.position.set(boardX - .02, floor + .31, boardZ);
    post.rotation.y = Math.PI / 2;
    landscape.add(post);
    const hover = createSelectionHighlight(face, canvas);
    function draw() {
      ctx.fillStyle = '#24392e';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#d7bd85';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 504, 248);
      ctx.fillStyle = '#f6eedb';
      ctx.font = 'bold 42px system-ui';
      ctx.fillText(`Mini-golf · Trou ${i + 1}`, 28, 62);
      ctx.font = '28px system-ui';
      ctx.fillText(hole.completed ? `Trou réussi · ${hole.strokes} coup(s)`
        : active === hole ? `${hole.strokes} coup(s)` : 'Vise le bouton pour jouer', 28, 113);
      ctx.fillStyle = '#435e50';
      ctx.fillRect(26, 142, 460, 84);
      ctx.fillStyle = '#f6eedb';
      ctx.font = 'bold 32px system-ui';
      const label = hole.completed ? 'Rejouer' : active === hole ? 'Replacer la balle'
        : xr.isPresenting ? 'Prendre le putter' : 'Jouer';
      ctx.fillText(label, 45, 196);
      texture.needsUpdate = true;
    }
    const hole: Hole = {
      green, obstacles: arch ? [rim, arch] : [rim], tee, cup, strokes: 0, completed: false, draw,
      surface: {
        face,
        actionAt({ x, y }) {
          if (!inPlayArea() || x < .05 || x > .95 || y < .117 || y > .445) return;
          return { index: 0, activate: controller => start(hole, controller) };
        },
        highlight(index) {
          hover(index === 0 ? { x: 26, y: 142, width: 460, height: 84 } : undefined);
        },
      },
    };
    holes.push(hole);
    playArea.expandByObject(green).expandByObject(face);
    draw();
  });

  playArea.expandByScalar(1.7);

  function resetBall() {
    if (!active) return;
    ball!.position.copy(active.tee);
    velocity.set(0, 0, 0);
  }

  function advanceBall(hole: Hole, dt: number) {
    if (!ball) return;
    const position = ball.position;
    if (sinking > 0) {
      sinking -= dt;
      position.y -= dt * .55;
      if (sinking <= 0) ball.visible = false;
      return;
    }
    if (hole.completed || velocity.lengthSq() === 0) return;
    const surface = ground(hole.green, position.x, position.z);
    if (!surface) { resetBall(); return; }
    if (surface.normal) {
      normal.copy(surface.normal).applyNormalMatrix(normalMatrix.getNormalMatrix(surface.object.matrixWorld));
      velocity.x += normal.x * 2.0 * dt;
      velocity.z += normal.z * 2.0 * dt;
    }
    const speed = velocity.length();
    const travel = Math.max(0, speed * dt);
    if (!travel) return;
    direction.copy(velocity).normalize();
    sideRay.set(position, direction);
    sideRay.far = travel + ballRadius;
    const collision = sideRay.intersectObjects(hole.obstacles, true)[0];
    if (collision) {
      candidate.copy(position).addScaledVector(direction, Math.max(0, collision.distance - ballRadius - .002));
      if (collision.normal) {
        normal.copy(collision.normal).applyNormalMatrix(normalMatrix.getNormalMatrix(collision.object.matrixWorld)).setY(0).normalize();
        if (normal.lengthSq() > .5) velocity.reflect(normal);
        else velocity.negate();
      } else velocity.negate();
      velocity.multiplyScalar(.68);
    } else candidate.copy(position).addScaledVector(direction, travel);

    const next = ground(hole.green, candidate.x, candidate.z);
    if (!next) {
      velocity.multiplyScalar(-.65);
      return;
    }
    position.set(candidate.x, next.point.y + ballRadius, candidate.z);
    rollAxis.set(direction.z, 0, -direction.x);
    ball.rotateOnWorldAxis(rollAxis, Math.min(travel, .06) / ballRadius);
    const distance = Math.hypot(position.x - hole.cup.x, position.z - hole.cup.z);
    if (canHole(distance, speed)) {
      position.copy(hole.cup);
      velocity.set(0, 0, 0);
      hole.completed = true;
      sinking = .23;
      hole.draw();
      return;
    }
    const remaining = velocity.length() * Math.exp(-.60 * dt) - .36 * dt;
    if (remaining < .045) velocity.set(0, 0, 0);
    else velocity.setLength(remaining);
  }

  function resetGame(clearScores = false) {
    putter!.removeFromParent();
    putter!.visible = false;
    ball!.visible = false;
    previousStrike = undefined;
    active = undefined;
    hand = undefined;
    velocity.set(0, 0, 0);
    sinking = 0;
    lastStrokeTime = -Infinity;
    attempt++;
    for (const hole of holes) {
      if (clearScores) {
        hole.strokes = 0;
        hole.completed = false;
      }
      hole.draw();
    }
  }
  xr.addEventListener('sessionstart', () => resetGame());
  xr.addEventListener('sessionend', () => resetGame());
  function flatState() {
    if (xr.isPresenting || !active || !inPlayArea()) return 'inactive';
    if (active.completed) return 'complete';
    if (velocity.lengthSq() > 0) return 'rolling';
    world.player.getWorldPosition(playerPosition);
    landscape.worldToLocal(playerPosition);
    return Math.hypot(playerPosition.x - ball!.position.x, playerPosition.z - ball!.position.z) <= 2.2
      ? 'ready' : 'far';
  }

  return {
    surfaces: holes.map(hole => hole.surface),
    flatState,
    get attempt() { return attempt; },
    shootFlat(power: number) {
      if (flatState() !== 'ready' || !active) return false;
      world.camera.getWorldDirection(direction).setY(0);
      if (direction.lengthSq() < .0001) return false;
      velocity.copy(direction).setLength(.35 + 4.65 * power);
      active.strokes++;
      active.draw();
      return true;
    },
    update(delta: number, elapsed: number) {
      if (!inPlayArea()) {
        if (active || holes.some(hole => hole.strokes > 0 || hole.completed)) resetGame(true);
        return;
      }
      if (!active) return;
      if (xr.isPresenting && hand) {
        const controller = [...(xr.getSession()?.inputSources ?? [])].find(source =>
          source.handedness === hand && source.gripSpace && source.gamepad && !source.hand);
        const frame = xr.getFrame();
        const referenceSpace = xr.getReferenceSpace();
        const pose = controller?.gripSpace && frame && referenceSpace && frame.getPose(controller.gripSpace, referenceSpace);
        putter.visible = Boolean(pose);
        if (pose) {
          strikingPoint.getWorldPosition(strike);
          landscape.worldToLocal(strike);
          if (!active.completed && previousStrike && elapsed - lastStrokeTime > .24) {
            const impulse = puttVelocity(previousStrike, strike, ball.position, delta);
            if (impulse) {
              velocity.copy(impulse);
              lastStrokeTime = elapsed;
              active.strokes++;
              active.draw();
            }
          }
          (previousStrike ??= new Vector3()).copy(strike);
        } else previousStrike = undefined;
      }
      const step = Math.min(delta, .05);
      const count = Math.max(1, Math.ceil(step * 120));
      for (let i = 0; i < count; i++) advanceBall(active, step / count);
    },
  };
}
