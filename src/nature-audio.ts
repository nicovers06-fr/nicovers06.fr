import { Box3, Group, Mesh, Object3D, Quaternion, Vector3 } from 'three';

const preferenceKey = 'vallee-nature-audio';
let enabled = true;
try { enabled = localStorage.getItem(preferenceKey) !== 'muted'; } catch { /* Storage is optional. */ }
const preferenceListeners = new Set<() => void>();

export const natureAudioPreference = {
  get enabled() { return enabled; },
  get label() { return enabled ? "Couper l’ambiance sonore" : "Activer l’ambiance sonore"; },
  toggle() {
    enabled = !enabled;
    try { localStorage.setItem(preferenceKey, enabled ? 'enabled' : 'muted'); } catch { /* Keep the setting for this visit. */ }
    preferenceListeners.forEach(listener => listener());
  },
  onChange(listener: () => void) {
    preferenceListeners.add(listener);
  },
};

type WaterSound = { gain: GainNode; pan: PannerNode };

function riverSections(landscape: Group) {
  const sections = new Map<number, { left: number; right: number; y: number }>();
  const point = new Vector3();
  const river = landscape.getObjectByName('Eau_·_surface_plane_pour_shader');
  river?.updateWorldMatrix(true, true);
  river?.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const positions = object.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
      const z = Math.round(point.z * 100) / 100;
      const section = sections.get(z);
      if (section) {
        section.left = Math.min(section.left, point.x);
        section.right = Math.max(section.right, point.x);
      } else {
        sections.set(z, { left: point.x, right: point.x, y: point.y });
      }
    }
  });
  return [...sections].sort(([a], [b]) => a - b);
}

function attenuate(distance: number, fullGainDistance: number, silentDistance: number) {
  const t = Math.max(0, Math.min(1, (distance - fullGainDistance) / (silentDistance - fullGainDistance)));
  return 1 - t * t * (3 - 2 * t);
}

export function mountNatureAudio(landscape: Group, asset: (name: string) => string) {
  const sections = riverSections(landscape);
  const waterfall = landscape.getObjectByName('Cascade_·_surface_verticale_distincte');
  const waterfallBounds = waterfall && new Box3().setFromObject(waterfall, true);
  const waterfallOrigin = waterfallBounds?.getCenter(new Vector3());
  if (waterfallOrigin && waterfallBounds) {
    waterfallOrigin.y = waterfallBounds.min.y + .6;
    waterfallOrigin.z += .6;
  }

  type AmbientCue = {
    file: string;
    volume: number;
    interval: [number, number];
    next: number;
    buffer?: AudioBuffer;
  };
  const cues: AmbientCue[] = [
    { file: 'brise', volume: .36, interval: [21, 48], next: 0 },
    { file: 'oiseaux', volume: .24, interval: [13, 37], next: 0 },
  ];

  let context: AudioContext | undefined;
  let output: GainNode;
  let riverSound: WaterSound | undefined;
  let waterfallSound: WaterSound | undefined;
  let nextUpdate = 0;
  let started = false;
  let portalCue: AudioBuffer | undefined;

  async function load(ctx: AudioContext, path: string) {
    const response = await fetch(asset(path));
    if (!response.ok) throw new Error(`Son indisponible · ${path}`);
    return ctx.decodeAudioData(await response.arrayBuffer());
  }

  async function waterLoop(ctx: AudioContext, file: string) {
    const buffer = await load(ctx, `ambiance/${file}.wav`);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const pan = ctx.createPanner();
    pan.panningModel = 'equalpower';
    pan.rolloffFactor = 0;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(pan).connect(gain).connect(output);
    source.start();
    return { gain, pan };
  }

  function unlock() {
    if (!window.AudioContext || (started && context?.state === 'running')) return;
    try {
      context ??= new AudioContext();
      const ctx = context;
      void ctx.resume().then(() => {
        if (ctx.state !== 'running' || started) return;
        started = true;
        output = ctx.createGain();
        output.gain.value = enabled ? .78 : 0;
        output.connect(ctx.destination);
        void load(ctx, 'portails/teleportation.wav').then(buffer => { portalCue = buffer; }).catch(() => {});
        const reportError = (error: unknown) => console.warn('Impossible de charger une ambiance de la vallée.', error);
        if (sections.length) void waterLoop(ctx, 'riviere').then(sound => { riverSound = sound; }).catch(reportError);
        if (waterfallOrigin) void waterLoop(ctx, 'cascade').then(sound => { waterfallSound = sound; }).catch(reportError);
        for (const [index, cue] of cues.entries()) {
          void load(ctx, `ambiance/${cue.file}.wav`).then(buffer => {
            cue.buffer = buffer;
            cue.next = ctx.currentTime + 4 + index * 6 + Math.random() * 6;
          }).catch(reportError);
        }
      }).catch(() => {});
    } catch { /* Audio may be unavailable in the browser. */ }
  }

  natureAudioPreference.onChange(() => {
    if (context && started) {
      output.gain.setTargetAtTime(enabled ? .78 : 0, context.currentTime, .035);
    }
    if (enabled) unlock();
  });

  for (const event of ['pointerdown', 'pointerup', 'keydown', 'click'] as const) {
    document.addEventListener(event, unlock, { capture: true, passive: true });
  }

  const listenerPosition = new Vector3();
  const orientation = new Quaternion();
  const forward = new Vector3();
  const up = new Vector3();
  const riverOrigin = new Vector3();

  function setPosition(target: PannerNode | AudioListener, point: Vector3, now: number) {
    target.positionX.setTargetAtTime(point.x, now, .045);
    target.positionY.setTargetAtTime(point.y, now, .045);
    target.positionZ.setTargetAtTime(point.z, now, .045);
  }

  function playPortalCue(onEnded: () => void) {
    if (!context || context.state !== 'running' || !portalCue) return;
    const source = context.createBufferSource();
    source.buffer = portalCue;
    source.connect(context.destination);
    source.onended = () => {
      source.disconnect();
      onEnded();
    };
    source.start();
    return () => {
      source.onended = null;
      source.stop();
      source.disconnect();
    };
  }

  function update(viewer: Object3D) {
    const ctx = context;
    if (!started || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now < nextUpdate) return;
    nextUpdate = now + .085;

    viewer.getWorldPosition(listenerPosition);
    viewer.getWorldQuaternion(orientation);
    forward.set(0, 0, -1).applyQuaternion(orientation);
    up.set(0, 1, 0).applyQuaternion(orientation);
    const listener = ctx.listener;
    setPosition(listener, listenerPosition, now);
    listener.forwardX.setTargetAtTime(forward.x, now, .045);
    listener.forwardY.setTargetAtTime(forward.y, now, .045);
    listener.forwardZ.setTargetAtTime(forward.z, now, .045);
    listener.upX.setTargetAtTime(up.x, now, .045);
    listener.upY.setTargetAtTime(up.y, now, .045);
    listener.upZ.setTargetAtTime(up.z, now, .045);

    if (riverSound) {
      const firstZ = sections[0][0];
      const lastZ = sections[sections.length - 1][0];
      const z = Math.max(firstZ, Math.min(lastZ, listenerPosition.z));
      const upper = sections.findIndex(([end]) => end >= z);
      const [end, b] = sections[upper];
      const [start, a] = sections[Math.max(0, upper - 1)];
      const t = end > start ? (z - start) / (end - start) : 0;
      const left = a.left + (b.left - a.left) * t;
      const right = a.right + (b.right - a.right) * t;
      const x = Math.max(left, Math.min(right, listenerPosition.x));
      riverOrigin.set(x, a.y, z);
      setPosition(riverSound.pan, riverOrigin, now);
      const distance = listenerPosition.distanceTo(riverOrigin);
      riverSound.gain.gain.setTargetAtTime(.47 * attenuate(distance, 1.5, 11), now, .12);
    }

    if (waterfallSound && waterfallOrigin) {
      setPosition(waterfallSound.pan, waterfallOrigin, now);
      const distance = listenerPosition.distanceTo(waterfallOrigin);
      waterfallSound.gain.gain.setTargetAtTime(.70 * attenuate(distance, 2, 13), now, .12);
    }

    for (const cue of cues) {
      if (!cue.buffer || now < cue.next) continue;
      const source = ctx.createBufferSource();
      source.buffer = cue.buffer;
      source.playbackRate.value = .88 + Math.random() * .24;
      const gain = ctx.createGain();
      gain.gain.value = cue.volume * (.7 + Math.random() * .3);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * .55;
      source.connect(gain).connect(pan).connect(output);
      source.onended = () => { source.disconnect(); gain.disconnect(); pan.disconnect(); };
      source.start(now);
      cue.next = now + cue.buffer.duration + cue.interval[0] + Math.random() * (cue.interval[1] - cue.interval[0]);
    }
  }

  return { update, playPortalCue };
}
