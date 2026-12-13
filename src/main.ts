import { LocomotionEnvironment, SessionMode, World } from '@iwsdk/core';
import { Box3, BoxGeometry, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, MathUtils, Fog, Group, HemisphereLight, Mesh, Object3D, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { isMovementKey, loadSpawn, movementAxes } from './visit-input';
import { mountTouchJoystick } from './touch-joystick';
import { configureVrEntry } from './vr-entry';
import { mountProfileSign, profile } from './profile';
import { mountSelection } from './scene-selection';
import { mountKaraoke } from './karaoke';
import { mountMiniGolf } from './minigolf';
import { mountFlatGolfInput } from './flat-golf-input';
import { mountPortals } from './portals';
import { mountPortalTransition } from './portal-transition';
import { mountStatueZones } from './statue-zones';
import { mountGolfFlags } from './golf-flags';
import { mountRiver } from './river';
import { mountWaterfall } from './waterfall';
import { mountNatureAudio } from './nature-audio';
import { updateEntranceMap } from './entrance-map';
import './style.css';
import './header-actions';

const host = document.querySelector<HTMLElement>('#scene')!;
const status = document.querySelector<HTMLParagraphElement>('#status')!;
const controls = document.querySelector<HTMLParagraphElement>('#controls')!;
const enter = document.querySelector<HTMLButtonElement>('#enter')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;
const walkable = /^(Vallée|Sentier_du_parvis|Accès_au_chalet|Accès_au_pont|Terrasse_·_socle|Zone_One_Piece|Zone_Marvel|Chalet_·_(?:enveloppe|vitrages)|Green_·_trou)/u;

function walkableMesh(positions: number[], indices: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return new Mesh(geometry);
}

function sampleSurface(surface: Object3D) {
  const origin = new Vector3();
  const ray = new Raycaster(origin, new Vector3(0, -1, 0), 0, 4);
  return (x: number, z: number, ceiling: number) => {
    origin.set(x, ceiling, z);
    ray.ray.origin.copy(origin);
    return ray.intersectObject(surface, true)[0]?.point.y;
  };
}

function pavedFloor(dallage: Object3D, surroundings: Object3D) {
  // The paving has open joints. The collision surface spans those joints.
  const bounds = new Box3().setFromObject(dallage);
  const center = bounds.getCenter(new Vector3());
  const radius = Math.min(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z) / 2;
  const height = bounds.max.y - .018;
  const positions = [center.x, height, center.z];
  const indices: number[] = [];
  const segments = 64;
  for (let index = 0; index < segments; index++) {
    const angle = index / segments * Math.PI * 2;
    positions.push(center.x + Math.cos(angle) * radius, height, center.z + Math.sin(angle) * radius);
    indices.push(0, (index + 1) % segments + 1, index + 1);
  }
  // Blend the slab into nearby ground. Leave the sections above the ravine
  // or a retaining wall open so the apron cannot become a bridge over a drop.
  const ground = sampleSurface(surroundings);
  const apronWidth = .90;
  const outerRadius = radius + apronWidth;
  const joins: boolean[] = [];
  for (let index = 0; index < segments; index++) {
    const angle = index / segments * Math.PI * 2;
    const x = center.x + Math.cos(angle) * outerRadius;
    const z = center.z + Math.sin(angle) * outerRadius;
    const endpoint = ground(x, z, height + .08);
    joins.push(endpoint !== undefined && height - endpoint <= .66);
    positions.push(x, endpoint ?? height, z);
  }
  for (let index = 0; index < segments; index++) {
    const next = (index + 1) % segments;
    if (!joins[index] || !joins[next]) continue;
    const inside = index + 1;
    const insideNext = next + 1;
    indices.push(inside, insideNext, insideNext + segments, inside, insideNext + segments, inside + segments);
  }
  return walkableMesh(positions, indices);
}

function chaletDecks(terrain: Object3D) {
  const ground = sampleSurface(terrain);
  const positions: number[] = [];
  const indices: number[] = [];
  // Follow the footprint of the chalet deck and the adjoining karaoke stage.
  // Continuous floors cover the seams between the visible wooden planks.
  for (const { left, right, front, back, height, entry } of [
    { left: -13, right: -3.7, front: -7.4, back: -14.6, height: .87, entry: [-10.24, -4.36, -6.13] },
    { left: -15.5, right: -10.1, front: -5.9, back: -9.3, height: .74, entry: [-15.45, -10.13, -5.05] },
  ]) {
    const offset = positions.length / 3;
    positions.push(left, height, front, right, height, front, right, height, back, left, height, back);
    indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);

    // Cover the steps along the front entrance with a walkable slope.
    const [start, end, approach] = entry;
    const strip = positions.length / 3;
    for (let i = 0; i <= 4; i++) {
      const x = MathUtils.lerp(start, end, i / 4);
      positions.push(x, ground(x, approach, height) ?? height - .40, approach, x, height, front - .12);
    }
    for (let i = strip; i < strip + 8; i += 2) {
      indices.push(i, i + 2, i + 3, i, i + 3, i + 1);
    }
  }
  return walkableMesh(positions, indices);
}

function mountWaterfallBarrier(collision: Group, landscape: Group, terrain: Object3D) {
  const guide = landscape.getObjectByName('Cascade_·_surface_verticale_distincte');
  if (!guide) return;

  const falls = new Box3().setFromObject(guide);
  const centerX = (falls.min.x + falls.max.x) / 2;
  const bottom = falls.min.y - 3;
  const top = falls.max.y + 7;
  const west = centerX - 12;
  const east = centerX + 12;
  const front = falls.min.z + .9;
  const back = Math.min(front, new Box3().setFromObject(terrain).min.z);
  const thickness = .18;

  function addWall(x: number, z: number, width: number, depth: number) {
    const wall = new Mesh(new BoxGeometry(width, top - bottom, depth));
    wall.name = 'Collision des accès arrière de la cascade';
    wall.position.set(x, (bottom + top) / 2, z);
    collision.add(wall);
  }

  // The returns join the northern map boundary so the ends cannot be bypassed.
  addWall(centerX, front, east - west + thickness, thickness);
  for (const edge of [west, east]) {
    addWall(edge, (front + back) / 2, thickness, front - back + thickness);
  }
}

function mountCollision(world: World, landscape: Group, spawn: Vector3) {
  const collision = new Group();
  collision.name = 'Surfaces de locomotion';
  collision.visible = false;
  landscape.updateMatrixWorld(true);
  const plaza = landscape.getObjectByName('Parvis_circulaire_pavé');
  const terrace = landscape.getObjectByName('Terrasse_des_portails_·_dallage');
  const terrain = landscape.getObjectByName('Vallée_·_relief,_berges_et_ravin');
  const stairs = landscape.getObjectByName('Collision_escalier_terrasse');
  const bridge = landscape.getObjectByName('Collision_tablier_passerelle');
  if (!plaza || !terrace || !terrain || !(stairs instanceof Mesh) || !(bridge instanceof Mesh)) {
    throw new Error('Dallage, accès à la terrasse ou passerelle absent du modèle');
  }
  for (const surface of [stairs, bridge]) {
    surface.visible = false;
    const collider = new Mesh(surface.geometry);
    collider.matrixAutoUpdate = false;
    collider.matrix.copy(surface.matrixWorld);
    collision.add(collider);
  }
  landscape.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    let owner: Object3D = object;
    while (owner.parent && owner.parent !== landscape && !walkable.test(owner.name)) {
      owner = owner.parent;
    }
    if (!walkable.test(owner.name)) return;
    const collider = new Mesh(object.geometry);
    collider.matrixAutoUpdate = false;
    collider.matrix.copy(object.matrixWorld);
    collision.add(collider);
  });
  collision.updateMatrixWorld(true);
  const plazaFloor = pavedFloor(plaza, collision);
  const terraceFloor = pavedFloor(terrace, collision);
  collision.add(plazaFloor, terraceFloor, chaletDecks(terrain));
  mountWaterfallBarrier(collision, landscape, terrain);
  collision.updateMatrixWorld(true);
  const down = new Raycaster(spawn.clone().add(new Vector3(0, .25, 0)), new Vector3(0, -1, 0), 0, .55);
  if (!down.intersectObject(collision, true).length) {
    throw new Error('Le point de départ doit être au-dessus du sol du parvis.');
  }
  const environment = world.createTransformEntity(collision).addComponent(LocomotionEnvironment);
  return { collision, environment, startsOnPlaza: down.intersectObject(plazaFloor).length > 0 };
}

const desktopEyeHeight = 1.65;
const footClearance = .035;
const autoStepHeight = .60;
const autoStepReach = .38;
const maxDrop = .76;

function browserMovement(world: World, collision: Group, joystick: ReturnType<typeof mountTouchJoystick>) {
  const pressed = new Set<string>();
  window.addEventListener('keydown', (event) => {
    if (isMovementKey(event.code) && !world.renderer.xr.isPresenting) {
      event.preventDefault();
      pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => pressed.delete(event.code));
  window.addEventListener('blur', () => pressed.clear());
  world.renderer.xr.addEventListener('sessionstart', () => pressed.clear());

  const ray = new Raycaster();
  const down = new Vector3(0, -1, 0);
  const up = new Vector3(0, 1, 0);
  const forward = new Vector3();
  const rightward = new Vector3();
  const direction = new Vector3();
  const origin = new Vector3();
  const next = new Vector3();
  const ahead = new Vector3();
  const floorHeightAt = (position: Vector3) => {
    origin.copy(position).addScaledVector(up, autoStepHeight);
    ray.set(origin, down);
    ray.far = autoStepHeight + maxDrop;
    const hit = ray.intersectObject(collision, true)[0];
    return hit ? hit.point.y + footClearance : undefined;
  };
  let cameraLag = 0;

  const reset = () => {
    cameraLag = 0;
    joystick.reset();
  };
  const move = (delta: number) => {
    if (world.renderer.xr.isPresenting) return;
    cameraLag = MathUtils.damp(cameraLag, 0, 19, delta);
    world.camera.position.y = desktopEyeHeight - cameraLag;
    const [touchX, touchZ] = joystick.readAxes();
    const [x, z] = pressed.size ? movementAxes(pressed) : [touchX, touchZ];
    const strength = Math.min(1, Math.hypot(x, z));
    if (!strength) return;
    world.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    rightward.crossVectors(forward, up);
    direction.copy(forward).multiplyScalar(z).addScaledVector(rightward, x).normalize();
    const stride = 3.2 * delta * strength;
    origin.copy(world.player.position).addScaledVector(up, .72);
    ray.set(origin, direction);
    ray.far = stride + .28;
    if (ray.intersectObject(collision, true).length) return;
    next.copy(world.player.position).addScaledVector(direction, stride);
    const floor = floorHeightAt(next);
    if (floor === undefined) return;
    next.y = floor;

    // A capsule reaches a riser before its center does. Look ahead for
    // clearance, but lift only vertically so slopes never extend the stride.
    ahead.copy(world.player.position).addScaledVector(direction, stride + autoStepReach);
    const landing = floorHeightAt(ahead);
    if (landing !== undefined && landing - floor > .20
        && landing - world.player.position.y >= -.04
        && landing - world.player.position.y <= autoStepHeight) {
      origin.copy(world.player.position).addScaledVector(up, .72);
      ray.set(origin, direction);
      ray.far = stride + autoStepReach;
      if (!ray.intersectObject(collision, true).length) {
        next.y = landing;
      }
    }

    const rise = next.y - world.player.position.y;
    if (rise > autoStepHeight) return;
    if (rise > .10) {
      // Lift the feet immediately and ease the view up over the next frames.
      cameraLag = Math.min(autoStepHeight, cameraLag + rise);
      world.camera.position.y = desktopEyeHeight - cameraLag;
    }
    world.setAuthoredPlayerPosition(next);
  };
  return { move, reset };
}

function browserLook(world: World, joystick: ReturnType<typeof mountTouchJoystick>, startsOnPlaza: boolean) {
  const canvas = world.renderer.domElement;
  // Face the arch from the plaza. Other starting locations face north.
  const entranceYaw = startsOnPlaza ? -.266 : 0;
  const entrancePitch = startsOnPlaza ? .055 : -.12;
  let yaw = entranceYaw;
  let pitch = entrancePitch;
  function apply() {
    world.camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  function rotate(horizontal: number, vertical: number) {
    yaw -= horizontal;
    pitch = Math.max(-1.43, Math.min(1.43, pitch + vertical));
    apply();
  }
  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'mouse' && event.button === 0
        && !world.renderer.xr.isPresenting && document.pointerLockElement !== canvas) {
      void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
    }
  });
  document.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== canvas || world.renderer.xr.isPresenting) return;
    rotate(event.movementX * .0023, -event.movementY * .0023);
  });
  return {
    move(delta: number) {
      if (world.renderer.xr.isPresenting) return;
      const [horizontal, vertical] = joystick.readAxes();
      if (horizontal || vertical) rotate(horizontal * 1.85 * delta, vertical * 1.35 * delta);
    },
    reset() {
      joystick.reset();
      yaw = entranceYaw;
      pitch = entrancePitch;
      if (!world.renderer.xr.isPresenting) {
        world.camera.position.set(0, desktopEyeHeight, 0);
        apply();
      }
    },
  };
}

async function loadScenery(loaders: (() => Promise<void>)[]) {
  // Let the first interactive frame paint before decoding optional models.
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  for (const load of loaders) {
    await new Promise<void>(resolve => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 1000 });
      else setTimeout(resolve, 0);
    });
    await load();
  }
}

async function start() {
  const started = performance.now();
  const position = await loadSpawn(asset('spawn.json'));
  const spawn = new Vector3(...position);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const landscapeStart = performance.now();
  const { scene: landscape } = await loader.loadAsync(asset('vallee.glb'));
  performance.measure('vallée : chargement du modèle', { start: landscapeStart, end: performance.now() });
  updateEntranceMap(landscape);
  const world = await World.create(host, {
    xr: { sessionMode: SessionMode.ImmersiveVR, offer: 'none' },
    render: { fov: 65, near: .06, far: 220, camera: { position: [0, desktopEyeHeight, 0] } },
    features: { locomotion: { initialPlayerPosition: position, useWorker: false, enableJumping: false } },
  });

  // The E2E runner opts into WebGL drawing only for the rendering scenarios.
  // Input, camera and the IWSDK collision simulation still run on every frame.
  const simulateOnly = import.meta.env.MODE === 'e2e'
    && (window as Window & { __E2E_DRAW_SCENE?: boolean }).__E2E_DRAW_SCENE === false;
  if (import.meta.env.MODE === 'e2e') {
    world.renderer.setPixelRatio(.75);
    if (simulateOnly) world.renderer.render = () => {};
  }

  // A stall during shader compilation or tab suspension must not become a
  // single large integration step in the IWSDK locomotion system.
  const update = world.update.bind(world);
  world.update = (delta, elapsed) => update(Math.min(delta, 1 / 60), elapsed);
  world.scene.background = new Color('#b9cdda');
  world.scene.fog = new Fog('#b9cdda', 37, 110);
  const sky = new HemisphereLight('#d1e7fb', '#71604b', 1.75);
  const sun = new DirectionalLight('#ffe1b4', 2.35);
  sun.position.set(-13, 22, 11);
  world.scene.add(sky, sun);
  const profileSign = mountProfileSign(landscape, spawn);
  const karaoke = mountKaraoke(landscape, asset('karaoke-local/'));
  const golfModels = await new GLTFLoader().loadAsync(asset('mini-golf.glb')).catch(error => {
    console.warn('Impossible de charger le matériel de mini-golf.', error);
  });
  const golf = golfModels && mountMiniGolf(world, landscape, golfModels.scene);
  const updateRiver = mountRiver(landscape);
  const updateGolfFlags = mountGolfFlags(landscape);
  const waterfall = mountWaterfall(landscape, loader, asset('cascade-ecume.glb'));
  const natureAudio = mountNatureAudio(landscape, asset);
  const loadStatues = mountStatueZones(landscape, asset);
  world.createTransformEntity(landscape);
  const collisionStart = performance.now();
  const { collision, environment, startsOnPlaza } = mountCollision(world, landscape, spawn);
  const transition = mountPortalTransition(world.scene, natureAudio.playPortalCue);
  const portals = mountPortals(landscape, asset, transition.begin);
  // Wait for the locomotor to register the ground before placing the player.
  const deadline = performance.now() + 15_000;
  while (!environment.getValue(LocomotionEnvironment, '_initialized')) {
    if (performance.now() > deadline) throw new Error('Le sol de la vallée n’a pas pu être initialisé.');
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  }

  performance.measure('vallée : collisions locomotion', { start: collisionStart, end: performance.now() });
  const canvas = world.renderer.domElement;
  const moveBase = document.querySelector<HTMLElement>('#move-joystick')!;
  const lookBase = document.querySelector<HTMLElement>('#look-joystick')!;
  const moveJoystick = mountTouchJoystick(canvas, moveBase, moveBase.querySelector('.joystick-thumb')!, 'left');
  const lookJoystick = mountTouchJoystick(canvas, lookBase, lookBase.querySelector('.joystick-thumb')!, 'right');
  const selectionStart = performance.now();
  const selection = mountSelection(canvas, world.camera, landscape, [profileSign, karaoke, ...portals.surfaces, ...(golf?.surfaces ?? [])].filter(surface => surface !== undefined), world.renderer.xr, world.player);
  performance.measure('vallée : index de sélection', { start: selectionStart, end: performance.now() });
  const updateGolfInput = golf && mountFlatGolfInput(canvas, golf, selection.hasFlatTarget);
  const movement = browserMovement(world, collision, moveJoystick);
  const look = browserLook(world, lookJoystick, startsOnPlaza);
  const returnToPlaza = () => {
    portals.resetTraversal();
    world.setAuthoredPlayerPosition(spawn);
    world.player.rotation.y = 0;
    movement.reset();
    look.reset();
  };
  if (!simulateOnly) {
    const compileStart = performance.now();
    await world.renderer.compileAsync(world.scene, world.camera);
    performance.measure('vallée : compilation des shaders', { start: compileStart, end: performance.now() });
  }
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  returnToPlaza();
  const microphoneListener = new Vector3();
  const updateVisit = (delta: number, elapsed: number) => {
    updateRiver?.(elapsed);
    updateGolfFlags(elapsed);
    waterfall?.update(elapsed);
    update(Math.min(delta, 1 / 60), elapsed);
    if (transition.update()) return;
    look.move(Math.min(delta, .05));
    movement.move(Math.min(delta, .05));
    const viewer = world.renderer.xr.isPresenting ? world.player.head : world.camera;
    portals.checkTraversal(viewer);
    natureAudio.update(viewer);
    selection.update();
    golf?.update(delta, elapsed);
    updateGolfInput?.();
    karaoke?.updateMicrophone(world.player.getWorldPosition(microphoneListener));
  };
  world.update = updateVisit;
  reset.addEventListener('click', returnToPlaza);
  world.renderer.xr.addEventListener('sessionend', portals.resetTraversal);
  world.renderer.xr.addEventListener('sessionstart', () => {
    profile.open = false;
    returnToPlaza();
  });
  reset.disabled = false;
  status.hidden = true;
  controls.hidden = false;
  if (import.meta.env.MODE === 'e2e') {
    let manualFrames = false;
    world.update = (delta, elapsed) => {
      if (!manualFrames) updateVisit(delta, elapsed);
    };
    Object.defineProperties(host, {
      readVisitTriangleCount: { value: () => world.renderer.info.render.triangles },
      useManualVisitFrames: { value: () => { manualFrames = true; } },
      readPlayerPose: { value: () => ({
        position: world.player.position.toArray(),
        forward: world.camera.getWorldDirection(new Vector3()).toArray(),
      }) },
      stepVisit: { value: (delta = .05) => updateVisit(delta, performance.now() / 1000) },
    });
  }
  host.dataset.ready = 'true';
  performance.measure('vallée : parvis jouable', { start: started, end: performance.now() });
  void loadScenery(waterfall ? [...loadStatues, waterfall.loadSpray] : loadStatues);

  await configureVrEntry(world, enter, status);
}

start().catch((error: unknown) => {
  console.error(error);
  status.textContent = `Impossible de charger la vallée · ${error instanceof Error ? error.message : String(error)}`;
  status.hidden = false;
});
