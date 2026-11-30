import { LocomotionEnvironment, SessionMode, World } from '@iwsdk/core';
import { Box3, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Fog, Group, HemisphereLight, Mesh, Object3D, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { isMovementKey, loadSpawn, movementAxes } from './visit-input';
import './style.css';

const host = document.querySelector<HTMLElement>('#scene')!;
const status = document.querySelector<HTMLParagraphElement>('#status')!;
const controls = document.querySelector<HTMLParagraphElement>('#controls')!;
const enter = document.querySelector<HTMLButtonElement>('#enter')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;
const walkable = /^(Vallée|Sentier_du_parvis|Accès_au_chalet|Accès_au_pont|Terrasse_du_chalet|Terrasse_·_socle|Chalet_·_enveloppe|Green_·_trou)/u;

function pavedFloor(dallage: Object3D) {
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
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return new Mesh(geometry);
}

function mountCollision(world: World, landscape: Group, spawn: Vector3) {
  const collision = new Group();
  collision.name = 'Surfaces de locomotion';
  collision.visible = false;
  landscape.updateMatrixWorld(true);
  const plaza = landscape.getObjectByName('Parvis_circulaire_pavé');
  const terrace = landscape.getObjectByName('Terrasse_des_portails_·_dallage');
  const stairs = landscape.getObjectByName('Collision_escalier_terrasse');
  const bridge = landscape.getObjectByName('Collision_tablier_passerelle');
  if (!plaza || !terrace || !(stairs instanceof Mesh) || !(bridge instanceof Mesh)) {
    throw new Error('Dallage, accès à la terrasse ou passerelle absent du modèle');
  }
  collision.add(pavedFloor(plaza), pavedFloor(terrace));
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
  const down = new Raycaster(spawn.clone().add(new Vector3(0, .25, 0)), new Vector3(0, -1, 0), 0, .55);
  if (!down.intersectObject(collision, true).length) {
    throw new Error('Le point de départ doit être au-dessus du sol du parvis.');
  }
  const environment = world.createTransformEntity(collision).addComponent(LocomotionEnvironment);
  return { collision, environment };
}

function desktopMovement(world: World, collision: Group) {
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

  return (delta: number) => {
    if (world.renderer.xr.isPresenting || !pressed.size) return;
    const [x, z] = movementAxes(pressed);
    if (!x && !z) return;
    world.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    rightward.crossVectors(forward, up);
    direction.copy(forward).multiplyScalar(z).addScaledVector(rightward, x).normalize();
    const stride = 3.2 * delta;
    origin.copy(world.player.position).addScaledVector(up, .72);
    ray.set(origin, direction);
    ray.far = stride + .28;
    if (ray.intersectObject(collision, true).length) return;
    next.copy(world.player.position).addScaledVector(direction, stride);
    origin.copy(next).addScaledVector(up, .46);
    ray.set(origin, down);
    ray.far = 1.22;
    const ground = ray.intersectObject(collision, true)[0];
    if (ground) {
      next.y = ground.point.y + .035;
      world.setAuthoredPlayerPosition(next);
    }
  };
}

function desktopLook(world: World) {
  const canvas = world.renderer.domElement;
  const height = 1.65;
  let yaw = 0;
  let pitch = -.12;
  function apply() {
    world.camera.position.set(0, height, 0);
    world.camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  canvas.addEventListener('click', () => {
    if (!world.renderer.xr.isPresenting && document.pointerLockElement !== canvas) {
      void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
    }
  });
  document.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== canvas || world.renderer.xr.isPresenting) return;
    yaw -= event.movementX * .0023;
    pitch = Math.max(-1.43, Math.min(1.43, pitch - event.movementY * .0023));
    apply();
  });
  return () => {
    yaw = 0;
    pitch = -.12;
    if (!world.renderer.xr.isPresenting) apply();
  };
}

async function start() {
  const position = await loadSpawn(asset('spawn.json'));
  const spawn = new Vector3(...position);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: landscape } = await loader.loadAsync(asset('vallee.glb'));
  const world = await World.create(host, {
    xr: { sessionMode: SessionMode.ImmersiveVR, offer: 'none' },
    render: { fov: 65, near: .06, far: 220, camera: { position: [0, 1.65, 0] } },
    features: { locomotion: { initialPlayerPosition: position, useWorker: false, enableJumping: false } },
  });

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
  world.createTransformEntity(landscape);
  const { collision, environment } = mountCollision(world, landscape, spawn);
  // Wait for the locomotor to register the ground before placing the player.
  const deadline = performance.now() + 15_000;
  while (!environment.getValue(LocomotionEnvironment, '_initialized')) {
    if (performance.now() > deadline) throw new Error('Le sol de la vallée n’a pas pu être initialisé.');
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  }

  const resetLook = desktopLook(world);
  const returnToPlaza = () => {
    world.setAuthoredPlayerPosition(spawn);
    world.player.rotation.y = 0;
    resetLook();
  };
  await world.renderer.compileAsync(world.scene, world.camera);
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  returnToPlaza();
  const moveDesktop = desktopMovement(world, collision);
  world.update = (delta, elapsed) => {
    update(Math.min(delta, 1 / 60), elapsed);
    moveDesktop(Math.min(delta, .05));
  };
  reset.addEventListener('click', returnToPlaza);
  world.renderer.xr.addEventListener('sessionstart', returnToPlaza);
  reset.disabled = false;
  status.hidden = true;
  controls.hidden = false;
  if (import.meta.env.MODE === 'e2e') {
    Object.defineProperties(host, {
      readPlayerPose: { value: () => ({
        position: world.player.position.toArray(),
        forward: world.camera.getWorldDirection(new Vector3()).toArray(),
      }) },
      stepVisit: { value: () => world.update(.05, performance.now() / 1000) },
    });
  }
  host.dataset.ready = 'true';

  const supportsVR = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false);
  if (supportsVR) {
    enter.disabled = false;
    enter.addEventListener('click', () => {
      if (document.pointerLockElement) document.exitPointerLock();
      world.launchXR();
    });
  } else {
    enter.title = 'Disponible dans un navigateur WebXR compatible, en HTTPS.';
  }
}

start().catch((error: unknown) => {
  console.error(error);
  status.textContent = `Impossible de charger la vallée · ${error instanceof Error ? error.message : String(error)}`;
  status.hidden = false;
});
